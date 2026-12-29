// Cargas de obras desde archivos (server/mapa/seed/*.json) y ubicación automática de direcciones.
// Cada archivo se aplica una sola vez (tabla semillas). Las filas con id existente se actualizan
// con los campos que traen; las nuevas se crean. "_geo" / "_geo2" son textos para ubicar en el mapa.
import fs from "node:fs/promises";
import path from "node:path";
import { pool, q } from "./db.js";

export const rutNum = (t) => { let x = String(t || "").replace(/[.\s]/g, ""); if (!x) return null; if (x.includes("-")) x = x.split("-")[0]; else if (x.length >= 9) x = x.slice(0, -1); x = x.replace(/\D/g, "").replace(/^0+/, ""); return x || null; };
const DIR = path.join(process.cwd(), "server", "mapa", "seed");
const JSONB = new Set(["contactos","etapas_fechas"]);
const val = (o, c) => (JSONB.has(c) && o[c] != null ? JSON.stringify(o[c]) : o[c]);
const COLS = ["id","region_id","comuna","proyecto","direccion","mandante","constructora","etapa","tipo","senal_etapa","fuente",
  "cliente_panoramica","estado_prospeccion","notas","lat","lng","ubicacion_aproximada","activa","cliente_erp","contactos","fecha_entrega","iconstruye_id","etapas_fechas","presencia","financiamiento","programa","detenida"];

export async function aplicarSemillas() {
  await q(`create table if not exists mapa.semillas (nombre text primary key, aplicada timestamptz default now(), filas int);
           create table if not exists mapa.geo_pendiente (obra_id bigint primary key, consulta text, consulta2 text, intentos int default 0)`);
  let archivos = [];
  try { archivos = (await fs.readdir(DIR)).filter((f) => f.endsWith(".json") && f !== "ruts.json").sort(); } catch { return; }
  for (const f of archivos) {
    const { rows } = await q("select 1 from mapa.semillas where nombre=$1", [f]);
    if (rows.length) continue;
    const data = JSON.parse(await fs.readFile(path.join(DIR, f), "utf8"));
    const cli = await pool.connect();
    try {
      await cli.query("begin");
      if (f.startsWith("activos-")) {
        // Foto de clientes de Construcción comprando (últimos 90 días) desde la intranet
        for (const a of data) await cli.query(
          `insert into mapa.clientes_activos (nombre, venta_90d, transacciones, segmento, actualizado, vendedor, rut) values ($1,$2,$3,'CONSTRUCCION',$4,$5,$6)
           on conflict (nombre) do update set venta_90d=excluded.venta_90d, transacciones=excluded.transacciones, actualizado=excluded.actualizado, vendedor=coalesce(excluded.vendedor, clientes_activos.vendedor), rut=coalesce(excluded.rut, clientes_activos.rut)`,
          [a.nombre, a.venta_90d, a.transacciones, a.actualizado, a.vendedor || null, a.rut || null]);
        await cli.query("delete from mapa.clientes_activos where not (nombre = any($1))", [data.map((a) => a.nombre)]);
        await cli.query("insert into mapa.semillas (nombre, filas) values ($1,$2)", [f, data.length]);
        await cli.query("commit");
        console.log(`Clientes activos actualizados: ${f} (${data.length})`);
        continue;
      }
      for (const o of data) {
        if (o._proyecto) {
          // Actualización buscando la obra por su nombre
          const cs = COLS.filter((c) => o[c] !== undefined && c !== "id");
          const r = await cli.query(`update mapa.obras set ${cs.map((c, i) => `${c}=$${i + 2}`).join(",")}, updated_at=now() where proyecto ilike $1`, [o._proyecto, ...cs.map((c) => val(o, c))]);
          console.log(`Semilla ${f}: "${o._proyecto}" → ${r.rowCount} obra(s) actualizada(s)`);
          continue;
        }
        const cs = COLS.filter((c) => o[c] !== undefined);
        const upd = cs.filter((c) => c !== "id");
        if (!o.region_id) {
          // Solo actualización de una obra que ya existe
          await cli.query(`update mapa.obras set ${upd.map((c, i) => `${c}=$${i + 2}`).join(",")}, updated_at=now() where id=$1`, [o.id, ...upd.map((c) => val(o, c))]);
        } else {
          await cli.query(
            `insert into mapa.obras (${cs.join(",")}) values (${cs.map((_, i) => "$" + (i + 1)).join(",")})
             on conflict (id) do update set ${upd.map((c) => `${c}=excluded.${c}`).join(",")}, updated_at=now()`,
            cs.map((c) => val(o, c)));
        }
        if (o._geo) await cli.query(
          "insert into mapa.geo_pendiente (obra_id, consulta, consulta2) values ($1,$2,$3) on conflict (obra_id) do update set consulta=$2, consulta2=$3, intentos=0",
          [o.id, o._geo, o._geo2 || null]);
      }
      await cli.query("select setval(pg_get_serial_sequence('mapa.obras','id'), greatest((select max(id) from mapa.obras), 1))");
      await cli.query("insert into mapa.semillas (nombre, filas) values ($1,$2)", [f, data.length]);
      await cli.query("commit");
      console.log(`Semilla aplicada: ${f} (${data.length} obras)`);
    } catch (e) { await cli.query("rollback"); console.error("Semilla falló", f, e.message); } finally { cli.release(); }
  }
}

// Ubica en el mapa las obras pendientes usando OpenStreetMap (1 consulta por segundo, según sus reglas de uso).
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export async function buscar(texto) {
  const url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=cl&q=" + encodeURIComponent(texto);
  const r = await fetch(url, { headers: { "User-Agent": "intranet-panoramica-mapa/1.0", "Accept-Language": "es" } });
  if (!r.ok) return null;
  const j = await r.json();
  return j[0] ? { lat: +j[0].lat, lng: +j[0].lon } : null;
}
export async function ubicarPendientes(avisar) {
  const { rows } = await q("select g.*, o.comuna from mapa.geo_pendiente g join mapa.obras o on o.id=g.obra_id where o.lat is null and g.intentos < 3 order by g.obra_id");
  let n = 0;
  for (const g of rows) {
    let pos = null, aprox = false;
    const soloCiudad = String(g.consulta || "").startsWith("~"); // "~Ciudad, Región": se ubica en la ciudad y se marca aproximada
    try { pos = await buscar(soloCiudad ? g.consulta.slice(1) : g.consulta); } catch {}
    if (pos && soloCiudad) { pos = { lat: pos.lat + (Math.random() - 0.5) * 0.02, lng: pos.lng + (Math.random() - 0.5) * 0.03 }; aprox = true; }
    await espera(1100);
    if (!pos) {
      const { rows: c } = await q("select lat, lng from mapa.comunas where lower(nombre)=lower($1)", [g.comuna]);
      if (c[0]) { pos = { lat: c[0].lat + (Math.random() - 0.5) * 0.02, lng: c[0].lng + (Math.random() - 0.5) * 0.03 }; aprox = true; }
    }
    if (pos) {
      await q("update mapa.obras set lat=$2, lng=$3, ubicacion_aproximada=$4, updated_at=now() where id=$1", [g.obra_id, pos.lat, pos.lng, aprox]);
      await q("delete from mapa.geo_pendiente where obra_id=$1", [g.obra_id]);
      n++;
      if (n % 10 === 0 && avisar) avisar("obras");
    } else {
      await q("update mapa.geo_pendiente set intentos=intentos+1 where obra_id=$1", [g.obra_id]);
    }
  }
  if (n && avisar) avisar("obras");
  if (rows.length) console.log(`Ubicación automática: ${n} de ${rows.length} obras ubicadas`);
}

// RUT de clientes y leads ya conocidos (el resto lo completa la sincronización con la intranet)
export async function aplicarRuts() {
  let d; try { d = JSON.parse(await fs.readFile(path.join(DIR, "ruts.json"), "utf8")); } catch { return; }
  for (const [nombre, rut] of Object.entries(d.erp || {})) {
    if (!rut) continue;
    await q("update mapa.cartera set rut=$2 where fuente='erp' and nombre=$1 and rut is null", [nombre, rut]);
    await q("update mapa.clientes_activos set rut=$2 where nombre=$1 and rut is null", [nombre, rut]);
  }
  for (const [id, rut] of Object.entries(d.crm || {})) await q("update mapa.cartera set rut=$2 where id=$1 and rut is null", [id, rut]);
}
