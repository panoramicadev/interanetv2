// Mapa de Mercado (Construcción, Ferretería e Industrial): archivos y datos del módulo.
// Lo abre server/routes-mapa-obras.ts, que antes valida la sesión, el rol y el segmento.
import fs from "node:fs/promises";
import path from "node:path";
import { q, ETAPAS6 } from "./db.js";
import { usuarioDe } from "./usuario.js";
import { sincronizar } from "./sync.js";
import { apiFe, SEGMENTOS, REGIONES_TODAS } from "./ferreteria.js";
import { importarFe, importarObras, ubicarTodo } from "./importar.js";

// Ruta desde la raíz del proyecto: al publicar, el código queda en un solo archivo dentro de dist/
const SITE = path.join(process.cwd(), "server", "mapa", "site");

const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png" };
// Referrer-Policy: OpenStreetMap bloquea el fondo del mapa si no sabe qué sitio lo pide. Así hacia afuera
// va solo la dirección del sitio (sin la página). Con "same-origin" salía "Access blocked".
const SEGURIDAD = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "SAMEORIGIN" };

const OBRA_CAMPOS = ["proyecto","region_id","comuna","direccion","mandante","constructora","etapa","tipo","cliente_panoramica",
  "cliente_erp","estado_prospeccion","notas","lat","lng","ubicacion_aproximada","activa","presencia","financiamiento","programa","detenida"];

// ---------- utilidades ----------
function enviar(res, status, data, extra = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEGURIDAD, ...extra });
  res.end(JSON.stringify(data));
}
// La intranet ya leyó el cuerpo del pedido (express.json)
async function leerJson(req, max = 5_000_000) {
  if (Number(req.headers["content-length"] || 0) > max) throw new Error("Demasiado grande");
  return req.body && typeof req.body === "object" ? req.body : {};
}

// ---------- avisos en vivo (Server-Sent Events) ----------
const clientes = new Set();
function avisar(tipo, extra = {}) {
  for (const res of clientes) res.write(`event: cambio\ndata: ${JSON.stringify({ tipo, t: Date.now(), ...extra })}\n\n`);
}
setInterval(() => { for (const res of clientes) res.write(": ping\n\n"); }, 25_000).unref();

// ---------- sincronización ----------
export async function sincronizarYAvisar() {
  const r = await sincronizar();
  if (r.ok) avisar("cartera");
  return r;
}
async function ultimoSync() {
  const { rows } = await q("select ultimo, ok, mensaje from mapa.sync_estado where id=1");
  return rows[0] || null;
}

// ---------- API ----------
async function api(req, res, url, identidad) {
  const ruta = url.pathname;

  const u = await usuarioDe(identidad);
  if (!u) return enviar(res, 403, { error: "Tu usuario no tiene un mapa asignado." });
  const ve = (regionId) => u.admin || (u.regiones || []).includes(regionId);
  const obraVisible = async (id) => { const { rows } = await q("select region_id from mapa.obras where id=$1", [id]); return rows[0] && ve(rows[0].region_id) ? rows[0] : null; };

  if (ruta === "/api/yo") return enviar(res, 200, { email: u.email, nombre: u.nombre, admin: u.admin, regiones: u.regiones, vendedor: u.vendedor,
    segmento: u.admin && !u.soloSegmento ? "todos" : u.segmento, admin_ferreteria: !!(u.admin || u.admin_ferreteria) });

  // Administrador del mapa que en la intranet es supervisor de Construcción: solo ese mapa
  if (u.soloSegmento && ruta.startsWith("/api/fe/")) return enviar(res, 403, { error: "Tu usuario es de otro mapa." });

  // Carga masiva desde Excel, separada por segmento (la planilla se lee en el navegador; llegan las filas)
  if ((ruta === "/api/fe/importar" || ruta === "/api/obras/importar") && req.method === "POST") {
    const fe = ruta === "/api/fe/importar";
    const seg = u.admin ? (SEGMENTOS.includes(url.searchParams.get("seg")) ? url.searchParams.get("seg") : "ferreteria") : u.segmento;
    if (fe ? !(u.admin || (u.admin_ferreteria && SEGMENTOS.includes(seg))) : !u.admin) return enviar(res, 403, { error: "Solo el administrador del segmento puede hacer cargas masivas." });
    const b = await leerJson(req, 15_000_000);
    if (!Array.isArray(b.filas) || !b.filas.length) return enviar(res, 400, { error: "La planilla no trae filas." });
    if (b.filas.length > 5000) return enviar(res, 400, { error: "Máximo 5.000 filas por carga." });
    const r = fe ? await importarFe(b.filas, !!b.simular, u, seg) : await importarObras(b.filas, !!b.simular, u);
    if (!b.simular) {
      console.log(`Carga masiva ${fe ? seg : "construccion"} por ${u.email}: ${r.nuevos} nuevos, ${r.actualizados} actualizados, ${r.errores.length} filas con error`);
      if (fe) avisar("fe-locales", { seg }); else avisar("obras");
      ubicarTodo(avisar);
    }
    return enviar(res, 200, r);
  }

  // Mapas de Ferretería e Industrial: API propia. Sus usuarios no entran al mapa de Construcción.
  if (ruta.startsWith("/api/fe/")) return apiFe(req, res, url, u, { enviar, leerJson, avisar });
  if (!u.admin && u.segmento !== "construccion" && /^\/api\/(datos|obras|sync)/.test(ruta))
    return enviar(res, 403, { error: "Tu usuario es de otro mapa.", ir: "/" + u.segmento });

  if (ruta === "/api/datos") {
    const [r, o, c, k, s, m] = await Promise.all([
      q("select * from mapa.regiones where solo_segmentos is null order by orden"),
      q("select * from mapa.obras where activa order by proyecto"),
      q("select * from mapa.clientes_activos order by venta_90d desc nulls last"),
      q("select * from mapa.cartera order by venta_90d desc nulls last"),
      ultimoSync(),
      q("select obra_id, count(*)::int n, sum((tipo='visita')::int)::int visitas, max(creado) ultimo from mapa.mensajes group by obra_id"),
    ]);
    if (!u.admin) {
      const regs = new Set(u.regiones || []);
      const obs = o.rows.filter((x) => regs.has(x.region_id)), ids = new Set(obs.map((x) => String(x.id)));
      return enviar(res, 200, { regiones: r.rows.filter((x) => regs.has(x.id)), obras: obs, activos: [],
        cartera: k.rows.filter((x) => u.vendedor && x.vendedor === u.vendedor), sync: s, chats: m.rows.filter((x) => ids.has(String(x.obra_id))) });
    }
    return enviar(res, 200, { regiones: r.rows, obras: o.rows, activos: c.rows, cartera: k.rows, sync: s, chats: m.rows });
  }

  const soloAdmin = () => enviar(res, 403, { error: "Solo el administrador puede modificar las obras. Registra tu visita o escribe en el chat." });
  if (ruta === "/api/obras" && req.method === "POST") {
    const b = await leerJson(req);
    // Los vendedores pueden agregar obras nuevas, solo en sus regiones; editar obras existentes es solo del administrador
    if (!u.admin && !ve(b.region_id)) return enviar(res, 403, { error: "Solo puedes agregar obras en tus regiones." });
    if (b.etapa !== undefined && !ETAPAS6.includes(b.etapa)) return enviar(res, 400, { error: "Etapa inválida." });
    if (b.financiamiento !== undefined && b.financiamiento !== null && !["privado","publico"].includes(b.financiamiento)) return enviar(res, 400, { error: "Financiamiento inválido." });
    if (b.presencia !== undefined && !["auto","si","no"].includes(b.presencia)) return enviar(res, 400, { error: "Presencia inválida." });
    const cols = OBRA_CAMPOS.filter((c) => b[c] !== undefined);
    if (!b.proyecto || !b.region_id || !b.comuna) return enviar(res, 400, { error: "Faltan proyecto, región o comuna." });
    if (!b.etapa) { cols.push("etapa"); b.etapa = "1 · Permiso"; }
    if (!u.admin && !cols.includes("fuente")) { cols.push("fuente"); }
    if (!u.admin) b.fuente = `Agregada por ${u.nombre || u.email}`;
    const { rows } = await q(`insert into mapa.obras (${cols.join(",")}) values (${cols.map((_, i) => "$" + (i + 1)).join(",")}) returning *`, cols.map((c) => b[c]));
    avisar("obras");
    return enviar(res, 200, rows[0]);
  }
  const mObra = ruta.match(/^\/api\/obras\/(\d+)$/);
  if (mObra && req.method === "PATCH") {
    if (!u.admin) return soloAdmin();
    const b = await leerJson(req);
    if (b.etapa !== undefined && !ETAPAS6.includes(b.etapa)) return enviar(res, 400, { error: "Etapa inválida." });
    if (b.financiamiento !== undefined && b.financiamiento !== null && !["privado","publico"].includes(b.financiamiento)) return enviar(res, 400, { error: "Financiamiento inválido." });
    if (b.presencia !== undefined && !["auto","si","no"].includes(b.presencia)) return enviar(res, 400, { error: "Presencia inválida." });
    const cols = OBRA_CAMPOS.filter((c) => b[c] !== undefined);
    if (!cols.length) return enviar(res, 400, { error: "Nada que guardar." });
    const { rows } = await q(`update mapa.obras set ${cols.map((c, i) => `${c}=$${i + 2}`).join(",")}, updated_at=now() where id=$1 returning *`, [mObra[1], ...cols.map((c) => b[c])]);
    if (!rows[0]) return enviar(res, 404, { error: "No existe esa obra." });
    avisar("obras");
    return enviar(res, 200, rows[0]);
  }

  // ---------- chat por obra ----------
  const mChat = ruta.match(/^\/api\/obras\/(\d+)\/mensajes$/);
  if (mChat && !(await obraVisible(mChat[1]))) return enviar(res, 404, { error: "No existe esa obra." });
  if (mChat && req.method === "GET") {
    const { rows } = await q("select id, email, nombre, texto, creado, tipo, interaccion, contacto, fecha from mapa.mensajes where obra_id=$1 order by creado", [mChat[1]]);
    return enviar(res, 200, rows);
  }
  if (mChat && req.method === "POST") {
    const { texto } = await leerJson(req, 20_000);
    const t = String(texto || "").trim();
    if (!t) return enviar(res, 400, { error: "Escribe un mensaje." });
    if (t.length > 2000) return enviar(res, 400, { error: "Máximo 2.000 caracteres." });
    const { rows: ob } = await q("select 1 from mapa.obras where id=$1", [mChat[1]]);
    if (!ob.length) return enviar(res, 404, { error: "No existe esa obra." });
    const { rows } = await q("insert into mapa.mensajes (obra_id, email, nombre, texto) values ($1,$2,$3,$4) returning id, email, nombre, texto, creado, tipo",
      [mChat[1], u.email, u.nombre || u.email, t]);
    avisar("chat", { obra: Number(mChat[1]) });
    return enviar(res, 200, rows[0]);
  }
  // Registro de visita / interacción: lo pueden hacer todos los usuarios con acceso a la obra
  const mVis = ruta.match(/^\/api\/obras\/(\d+)\/visitas$/);
  if (mVis && req.method === "POST") {
    if (!(await obraVisible(mVis[1]))) return enviar(res, 404, { error: "No existe esa obra." });
    const b = await leerJson(req, 20_000);
    const TIPOS = ["Visita a obra", "Llamada", "Reunión", "Cotización enviada", "Muestra entregada", "Otro"];
    const inter = TIPOS.includes(b.interaccion) ? b.interaccion : "Visita a obra";
    const texto = String(b.texto || "").trim(), contacto = String(b.contacto || "").trim().slice(0, 200);
    const fecha = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || "") ? b.fecha : new Date().toISOString().slice(0, 10);
    if (!texto) return enviar(res, 400, { error: "Describe cómo fue la interacción." });
    if (texto.length > 3000) return enviar(res, 400, { error: "Máximo 3.000 caracteres." });
    const { rows } = await q(`insert into mapa.mensajes (obra_id, email, nombre, texto, tipo, interaccion, contacto, fecha)
      values ($1,$2,$3,$4,'visita',$5,$6,$7) returning *`, [mVis[1], u.email, u.nombre || u.email, texto, inter, contacto || null, fecha]);
    // El estado avanza solo hacia adelante: una visita deja la obra al menos en "Visitada"; una cotización, en "Cotizada"
    const nuevo = inter === "Cotización enviada" ? "Cotizada" : "Visitada";
    const orden = ["Pendiente", "", null, "Descartada"];
    await q(`update mapa.obras set estado_prospeccion=$2, updated_at=now() where id=$1 and (estado_prospeccion is null or estado_prospeccion = any($3)
             or ($2='Cotizada' and estado_prospeccion in ('Visitada','Contacto con constructora')))`, [mVis[1], nuevo, orden.filter(Boolean).concat([""])]);
    avisar("chat", { obra: Number(mVis[1]) });
    avisar("obras");
    return enviar(res, 200, rows[0]);
  }

  // ---------- usuarios ----------
  // Lucas (admin) administra a todos; Daniel (admin_ferreteria) solo a los usuarios del mapa de Ferretería.
  const gestor = u.admin || u.admin_ferreteria;
  // Lucas administra a todos; el administrador de un segmento (Daniel, Patricio), solo a los de su segmento
  const puedeGestionar = (t) => t && !t.admin && (u.admin || (u.segmento !== "construccion" && t.segmento === u.segmento && !t.admin_ferreteria));
  const sinTilde = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (ruta === "/api/usuarios") {
    if (!gestor) return enviar(res, 403, { error: "Solo el administrador puede ver o crear usuarios." });
    if (req.method === "GET") {
      const { rows } = await q(`select email, nombre, admin, creado, regiones, vendedor, segmento, admin_ferreteria from mapa.usuarios
        where $1 or segmento=$2 order by admin desc, admin_ferreteria desc, segmento, nombre`, [!!u.admin, u.segmento]);
      return enviar(res, 200, rows);
    }
    if (req.method === "POST") {
      const b = await leerJson(req);
      const email = String(b.email || "").trim().toLowerCase(), nombre = String(b.nombre || "").trim();
      const regs = (Array.isArray(b.regiones) ? b.regiones : []).filter((x) => REGIONES_TODAS.includes(x));
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return enviar(res, 400, { error: "Correo no válido." });
      if (!nombre) return enviar(res, 400, { error: "Falta el nombre." });
      if (!regs.length) return enviar(res, 400, { error: "Elige al menos una región." });
      const { rows: ex } = await q("select admin, segmento, admin_ferreteria from mapa.usuarios where email=$1", [email]);
      if (ex[0]?.admin) return enviar(res, 400, { error: "Ese correo es del administrador." });
      if (ex[0] && !puedeGestionar(ex[0])) return enviar(res, 403, { error: "Ese usuario no es de tu mapa." });
      const seg = u.admin ? (["construccion", ...SEGMENTOS].includes(b.segmento) ? b.segmento : (ex[0]?.segmento || "construccion")) : u.segmento;
      const vend = String(b.vendedor || "").trim() || (seg !== "construccion" ? sinTilde(nombre).toUpperCase() : null);
      await q(`insert into mapa.usuarios (email, nombre, admin, regiones, vendedor, segmento) values ($1,$2,false,$3,$4,$5)
               on conflict (email) do update set nombre=excluded.nombre, regiones=excluded.regiones, segmento=excluded.segmento,
               vendedor=coalesce(excluded.vendedor, usuarios.vendedor)`,
        [email, nombre, regs, vend, seg]);
      return enviar(res, 200, { ok: true });
    }
  }
  const objetivo = async (email) => (await q("select email, admin, segmento, admin_ferreteria from mapa.usuarios where email=$1", [email])).rows[0];
  const mUsr = ruta.match(/^\/api\/usuarios\/(.+)$/);
  if (mUsr && req.method === "DELETE") {
    if (!gestor) return enviar(res, 403, { error: "Solo el administrador." });
    const email = decodeURIComponent(mUsr[1]).toLowerCase();
    if (email === u.email) return enviar(res, 400, { error: "No puedes eliminar tu propio usuario." });
    if (!puedeGestionar(await objetivo(email))) return enviar(res, 403, { error: "No puedes quitar a ese usuario." });
    await q("delete from mapa.usuarios where email=$1 and not admin", [email]);
    return enviar(res, 200, { ok: true });
  }

  if (ruta === "/api/sync" && req.method === "POST" && !u.admin) return enviar(res, 200, { ok: true, omitido: true });
  if (ruta === "/api/sync" && req.method === "POST") {
    const force = url.searchParams.get("force") === "1";
    const s = await ultimoSync();
    if (!force && s?.ok && Date.now() - new Date(s.ultimo).getTime() < 60_000) return enviar(res, 200, { ok: true, omitido: true, ultimo: s.ultimo });
    return enviar(res, 200, await sincronizarYAvisar());
  }

  if (ruta === "/api/eventos") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    res.write(": conectado\n\n");
    clientes.add(res);
    res.on("close", () => clientes.delete(res));
    return;
  }

  return enviar(res, 404, { error: "No encontrado" });
}

// ---------- archivos de la app ----------
async function estatico(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (["/ferreteria", "/ferreteria/", "/industrial", "/industrial/"].includes(p)) p = "/ferreteria.html";
  else if (p === "/" || !path.extname(p)) p = "/index.html";
  const archivo = path.normalize(path.join(SITE, p));
  if (!archivo.startsWith(SITE)) { res.writeHead(403); return res.end(); }
  try {
    const data = await fs.readFile(archivo);
    const ext = path.extname(archivo);
    res.writeHead(200, { "Content-Type": TIPOS[ext] || "application/octet-stream",
      "Cache-Control": ext === ".html" ? "no-cache" : "private, max-age=3600", ...SEGURIDAD });
    res.end(data);
  } catch { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); res.end("No encontrado"); }
}

export async function atenderMapa(req, res, identidad) {
  const url = new URL(req.url, "http://x");
  try {
    if (url.pathname.startsWith("/api/")) return await api(req, res, url, identidad);
    return await estatico(req, res, url);
  } catch (e) {
    console.error("[MAPA]", e);
    if (!res.headersSent) enviar(res, 500, { error: "Error del servidor" });
  }
}

export const ubicarNuevos = () => ubicarTodo(avisar);
