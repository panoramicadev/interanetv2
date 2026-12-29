// Trae al mapa los clientes del Panel de Trabajo (CRM) y la venta de 90 días: tablas mapa.cartera y
// mapa.clientes_activos. Lee directo de la intranet (server/mapa-fuentes.ts, que se conecta con usarFuentes).
import { pool, q } from "./db.js";
import { rutNum } from "./seed.js";

let fuentes = null;
export const usarFuentes = (f) => { fuentes = f; };
const VENDEDORES = [
  { nombre: "Israel Sanhueza", ini: "I", crm: "fad9462a-6c0f-4da6-9cd0-3a3a7ba52479", erp: "ISRAEL SANHUEZA TORO" },
  { nombre: "Mauricio Chaparro", ini: "M", crm: "73ad845a-2e32-45f5-9212-94d6c4e03cdc", erp: "MAURICIO CHAPARRO MELO" },
  { nombre: "Héctor Urizar", ini: "H", crm: "e39b87bb-462c-4ad0-b68d-012f5ed6d314", erp: "HECTOR URIZAR DONOSO" },
  { nombre: "Lucas Chaparro", ini: "L", crm: "4d2f919e-882f-400f-982e-e5d732028ae4", erp: "LUCAS SEBASTIAN CHAPARRO ALCOH" },
];
const REGION = { "ñuble": "nuble", "biobío": "biobio", "la araucanía": "araucania", "los ríos": "los-rios", "los lagos": "los-lagos" };
const CMEN = {
  TEM: "Temuco", SPP: "San Pedro de la Paz", CON: "Concepción", TAL: "Talcahuano", HAL: "Hualpén", LAU: "Lautaro",
  ANG: "Angol", CUA: "Curarrehue", FRU: "Frutillar", LAN: "Los Ángeles", VIL: "Villarrica", PUC: "Pucón", CHI: "Chillán",
  OSO: "Osorno", VAL: "Valdivia", PMO: "Puerto Montt", COR: "Coronel", CHG: "Chiguayante", PLC: "Padre Las Casas",
};
const MIN_VENTA_ERP = 500_000;
const norm = (s) => String(s ?? "").toUpperCase().replace(/\s+/g, " ").trim();
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }

let corriendo = null;
export function sincronizar() {
  if (!corriendo) corriendo = _sincronizar().finally(() => { corriendo = null; });
  return corriendo;
}

async function _sincronizar() {
  if (!fuentes) return { ok: false, error: "La sincronización no está conectada." };
  const t0 = Date.now();
  const ahora = new Date().toISOString();
  try {
    const { rows: existentes } = await q("select id, comuna, region_id, lat, lng, nombre, fuente, cliente_erp, rut from mapa.cartera");
    const { rows: comunas } = await q("select nombre, region_id, lat, lng from mapa.comunas");
    const prev = new Map(existentes.map((r) => [r.id, r]));
    const rutErp = new Map(existentes.filter((r) => r.fuente === "erp" && r.rut).map((r) => [norm(r.nombre), r.rut]));
    const comunaErp = new Map(existentes.filter((r) => r.fuente === "erp" && r.comuna).map((r) => [norm(r.nombre), r.comuna]));
    const com = new Map(comunas.map((c) => [c.nombre.toLowerCase(), c]));
    const ubicar = (id, comuna) => {
      const c = comuna ? com.get(comuna.toLowerCase()) : null;
      if (!c) return { lat: null, lng: null, region_id: null };
      return { lat: c.lat + (hash(id + "a") - 0.5) * 0.03, lng: c.lng + (hash(id + "b") - 0.5) * 0.04, region_id: c.region_id };
    };

    const res = await Promise.all(VENDEDORES.map(async (v) => {
      const [leads, top] = await Promise.all([fuentes.clientesEnSeguimiento(v.crm), fuentes.topClientes90({ vendedor: v.erp })]);
      return { v, leads, top };
    }));

    const filas = [];
    for (const { v, leads } of res) {
      for (const l of leads) {
        const reg = REGION[String(l.regionCanonica || "").toLowerCase()];
        if (!reg || l.active === false) continue;
        const id = "crm-" + String(l.id).slice(0, 8);
        const p = prev.get(id);
        const comuna = p?.comuna ?? l.comunaCanonica; // respeta correcciones manuales
        const pos = p?.lat != null ? { lat: p.lat, lng: p.lng } : ubicar(id, comuna);
        filas.push({ id, fuente: "crm", vendedor: v.nombre, nombre: l.nombre, empresa: l.empresa, comuna, region_id: p?.region_id ?? reg,
          lat: pos.lat, lng: pos.lng, estado: l.estado, prioridad: l.prioridad, notas: l.notas, contacto: l.contactoEncargado,
          ultimo_contacto: l.ultimoContacto ? String(l.ultimoContacto).slice(0, 10) : null,
          cliente_erp: p ? p.cliente_erp : null, venta_90d: null, transacciones: null, rut: rutNum(l.rut) || p?.rut || null });
      }
    }
    const nuevosErp = [];
    for (const { v, top } of res) {
      for (const c of top) {
        if (Number(c.totalSales) < MIN_VENTA_ERP) continue;
        const id = `erp-${v.ini}-${slug(c.clientName)}`;
        const p = prev.get(id);
        const comuna = p?.comuna ?? comunaErp.get(norm(c.clientName)) ?? null;
        const pos = p?.lat != null ? { lat: p.lat, lng: p.lng, region_id: p.region_id } : ubicar(id, comuna);
        const fila = { id, fuente: "erp", vendedor: v.nombre, nombre: c.clientName, empresa: c.clientName, comuna, region_id: pos.region_id,
          lat: pos.lat, lng: pos.lng, estado: "comprando", prioridad: null, notas: null, contacto: null, ultimo_contacto: null,
          cliente_erp: c.clientName, venta_90d: Math.round(c.totalSales), transacciones: c.transactionCount, rut: p?.rut ?? rutErp.get(norm(c.clientName)) ?? null };
        filas.push(fila);
        if ((!p && !comuna) || !fila.rut) nuevosErp.push(fila);
      }
    }
    for (const f of nuevosErp.slice(0, 20)) {
      try {
        const c = await fuentes.buscarCliente(f.nombre);
        if (c?.rten && !f.rut) f.rut = rutNum(c.rten + "-0");
        const comuna = c?.cmen ? CMEN[String(c.cmen).toUpperCase()] : undefined;
        if (comuna && f.lat == null) Object.assign(f, { comuna }, ubicar(f.id, comuna));
      } catch { /* sin datos extra */ }
    }

    const items = await fuentes.topClientes90({ segmento: "CONSTRUCCION" });
    if (!filas.length) throw new Error("No llegó ningún cliente; se conservan los anteriores");
    const rutPorNombre = new Map(filas.filter((f) => f.fuente === "erp" && f.rut).map((f) => [norm(f.nombre), f.rut]));
    const vendPorNombre = new Map(filas.filter((f) => f.fuente === "erp").map((f) => [norm(f.nombre), f.vendedor]));

    const cli = await pool.connect();
    let borrados = 0;
    try {
      await cli.query("begin");
      const cols = ["id","fuente","vendedor","nombre","empresa","comuna","region_id","lat","lng","estado","prioridad","notas","contacto","ultimo_contacto","cliente_erp","venta_90d","transacciones","rut"];
      for (const f of filas) {
        await cli.query(
          `insert into mapa.cartera (${cols.join(",")}, actualizado) values (${cols.map((_, i) => "$" + (i + 1)).join(",")}, now())
           on conflict (id) do update set ${cols.slice(1).map((c) => `${c}=excluded.${c}`).join(",")}, actualizado=now()`,
          cols.map((c) => f[c] ?? null));
      }
      const ids = filas.map((f) => f.id);
      const del = await cli.query("delete from mapa.cartera where not (id = any($1))", [ids]);
      borrados = del.rowCount;
      if (items.length) {
        for (const c of items) {
          await cli.query(
            `insert into mapa.clientes_activos (nombre, venta_90d, transacciones, segmento, actualizado, vendedor, rut) values ($1,$2,$3,'CONSTRUCCION',current_date,$4,$5)
             on conflict (nombre) do update set venta_90d=excluded.venta_90d, transacciones=excluded.transacciones, actualizado=current_date, vendedor=excluded.vendedor, rut=coalesce(excluded.rut, clientes_activos.rut)`,
            [c.clientName, Math.round(c.totalSales), c.transactionCount, vendPorNombre.get(norm(c.clientName)) ?? null, rutPorNombre.get(norm(c.clientName)) ?? null]);
        }
        await cli.query("delete from mapa.clientes_activos where not (nombre = any($1))", [items.map((c) => c.clientName)]);
      }
      await cli.query("commit");
    } catch (e) { await cli.query("rollback"); throw e; } finally { cli.release(); }

    const resumen = { crm: filas.filter((f) => f.fuente === "crm").length, erp: filas.filter((f) => f.fuente === "erp").length, borrados, ms: Date.now() - t0 };
    await q("insert into mapa.sync_estado(id,ultimo,ok,mensaje) values (1,$1,true,$2) on conflict (id) do update set ultimo=$1, ok=true, mensaje=$2", [ahora, JSON.stringify(resumen)]);
    return { ok: true, ...resumen, ultimo: ahora };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await q("insert into mapa.sync_estado(id,ultimo,ok,mensaje) values (1,now(),false,$1) on conflict (id) do update set ultimo=now(), ok=false, mensaje=$1", [msg]).catch(() => {});
    return { ok: false, error: msg };
  }
}
