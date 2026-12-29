// Carga masiva desde Excel (28-12-2026), separada por segmento:
//   Ferretería  → POST /api/fe/importar     (Lucas y el administrador de Ferretería)
//   Construcción → POST /api/obras/importar  (solo Lucas)
// La planilla se lee en el navegador y llega como filas { encabezado: valor }.
// Un punto que ya existe (mismo ID, o mismo nombre + comuna) se actualiza con las columnas que traen dato,
// sin tocar sus visitas ni su chat. Los que no existen se agregan y se ubican solos en el mapa.
// Con simular=true solo se calcula qué pasaría, sin grabar nada.
import { pool, q, ETAPAS6 } from "./db.js";
import { ubicarPendientes } from "./seed.js";
import { ubicarLocales, REGIONES, REGIONES_TODAS, regionesDe } from "./ferreteria.js";

// ---------- cola de ubicación (una consulta por segundo a OpenStreetMap, nunca dos procesos a la vez) ----------
let ubicando = false, otraVez = false;
export async function ubicarTodo(avisar) {
  if (ubicando) { otraVez = true; return; }
  ubicando = true;
  try {
    do {
      otraVez = false;
      await ubicarPendientes(avisar).catch((e) => console.error("Ubicación obras:", e.message));
      await ubicarLocales(avisar).catch((e) => console.error("Ubicación ferreterías:", e.message));
    } while (otraVez);
  } finally { ubicando = false; }
}

// ---------- lectura de valores ----------
const sinTilde = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const clave = (t) => sinTilde(t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const llave = (h) => clave(h).replace(/ /g, "");
const txt = (v) => { const s = String(v ?? "").trim(); return s && s !== "-" ? s : null; };
const num = (v) => { if (v == null || v === "") return null; if (typeof v === "number") return Math.round(v);
  const s = String(v).replace(/[$\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."); const n = Number(s); return Number.isFinite(n) ? Math.round(n) : null; };
const coord = (v) => { if (v == null || v === "") return null; const n = Number(String(v).replace(",", ".")); return Number.isFinite(n) ? n : null; };
const REG = { nuble: "nuble", biobio: "biobio", "bio bio": "biobio", araucania: "araucania", "la araucania": "araucania",
  "los rios": "los-rios", "los lagos": "los-lagos", "region de nuble": "nuble", "region del biobio": "biobio",
  "region de la araucania": "araucania", "region de los rios": "los-rios", "region de los lagos": "los-lagos",
  "xvi": "nuble", "viii": "biobio", "ix": "araucania", "xiv": "los-rios", "x": "los-lagos",
  valparaiso: "valparaiso", "region de valparaiso": "valparaiso", v: "valparaiso",
  metropolitana: "metropolitana", "region metropolitana": "metropolitana", "region metropolitana de santiago": "metropolitana", rm: "metropolitana", santiago: "metropolitana" };
const region = (v) => { const k = clave(v); return REGIONES_TODAS.includes(String(v || "").trim()) ? String(v).trim() : REG[k] || null; };

// Toma cada fila con sus encabezados y la traduce a nuestros campos, aceptando nombres de columna parecidos
function leer(fila, MAPA) {
  const o = {};
  for (const [h, v] of Object.entries(fila || {})) {
    const c = MAPA[llave(h)];
    if (c && (o[c] == null || o[c] === "")) o[c] = v;
  }
  return o;
}

// Solo cuenta como cambio lo que de verdad es distinto a lo que ya está en el mapa.
// Coordenadas: se ignoran si están a menos de ~10 m de las actuales (una planilla exportada y vuelta a cargar no las "fija").
function diferencias(d, actual) {
  const c = {};
  for (const [k, v] of Object.entries(d)) {
    if (v == null) continue;
    const a = actual[k];
    if (k === "lat" || k === "lng") continue;
    if (k === "telefono" && digitos(a) === digitos(v)) continue;
    if (typeof v === "number" ? Number(a) !== v : String(a ?? "") !== String(v)) c[k] = v;
  }
  if (d.lat != null && (actual.lat == null || Math.abs(actual.lat - d.lat) > 1e-4 || Math.abs(actual.lng - d.lng) > 1e-4)) { c.lat = d.lat; c.lng = d.lng; }
  return c;
}

const digitos = (t) => String(t ?? "").replace(/\D/g, "").replace(/^56/, "");
const telefono = (v) => { const s = txt(v); if (!s) return null; return /^\d{8,9}$/.test(s.replace(/\s/g, "")) ? "+56 " + s.replace(/\s/g, "") : s; };
// Varios locales con el mismo nombre en la misma comuna (duplicados del catastro): se elige el de la misma dirección, o el primero libre
function candidato(mapa, k, dir, usados) {
  const l = mapa.get(k) || [];
  return l.find((x) => !usados.has(x.id) && dir && clave(x.direccion) === clave(dir)) || l.find((x) => !usados.has(x.id)) || l[0] || null;
}
const agregar = (mapa, k, x) => mapa.set(k, [...(mapa.get(k) || []), x]);

// ---------- Ferretería ----------
const MAPA_FE = Object.fromEntries(Object.entries({
  id: ["id", "idlocal", "idmapa"],
  region: ["region"], comuna: ["comuna", "ciudad"],
  nombre: ["nombre", "nombrecomercial", "local", "ferreteria", "nombredellocal", "fantasia", "nombrefantasia"],
  razon_social: ["razonsocial", "clienteerp", "cliente", "razon", "empresa"],
  rut: ["rut", "rutcliente"], rubro: ["areadenegocio", "rubro", "giro", "area"], producto: ["productoprincipalquecompra", "productoprincipal", "producto"],
  frecuencia: ["frecuenciadecompra", "frecuencia"], web: ["sitioweb", "sitiowebfuenteverificable", "web", "paginaweb"],
  estado: ["estado", "estadocliente", "situacion"], gestion: ["gestion", "gestioncomercial"],
  venta_6m: ["venta6m", "venta6meses", "venta6m$", "venta6meses$", "venta", "venta6mesesclp"],
  venta_hist: ["ventahistorica", "ventahistoricaerp", "ventahistorica$", "ventahistoricaerp$"],
  vendedores: ["vendedor", "vendedores", "vendedores", "vendedor(es)", "vendedoreses"],
  cadena: ["cadena", "red"], direccion: ["direccion", "direcciondellocal"], telefono: ["telefono", "fono", "celular"],
  notas: ["notas", "observaciones", "comentarios", "nota", "estadoencrm"], fuente: ["fuente"],
  lat: ["latitud", "lat"], lng: ["longitud", "lng", "lon", "long"],
}).flatMap(([c, hs]) => hs.map((h) => [h.replace(/[^a-z0-9]/g, ""), c])));
const ESTADO_FE = (v) => { const k = clave(v); if (!k) return null;
  if (/perdid/.test(k)) return "perdido"; if (/^no\b|no estamos|prospect/.test(k)) return "no";
  if (/estamos|activo|cliente|^si\b/.test(k)) return "estamos"; return null; };
const GES_FE = { pendiente: "Pendiente", visitado: "Visitado", visitada: "Visitado", cotizado: "Cotizado", cotizada: "Cotizado", ganado: "Ganado", ganada: "Ganado", descartado: "Descartado", descartada: "Descartado" };

export async function importarFe(filas, simular, u, seg = "ferreteria") {
  const REGS = regionesDe(seg);
  const { rows: ex } = await q("select * from mapa.locales where activo and segmento=$1", [seg]);
  const porId = new Map(ex.map((l) => [String(l.id), l]));
  const porNombre = new Map(), porRazon = new Map();
  for (const l of ex) {
    if (l.nombre) agregar(porNombre, clave(l.nombre) + "|" + clave(l.comuna), l);
    if (l.razon_social) agregar(porRazon, clave(l.razon_social) + "|" + clave(l.comuna), l);
  }
  const plan = { nuevos: [], actualizados: [], errores: [], sinCambio: 0 };
  const vistos = new Set();
  filas.forEach((f, i) => {
    const n = i + 2; // fila de Excel (la 1 es el encabezado)
    const o = leer(f, MAPA_FE);
    if (!Object.values(o).some((v) => txt(v) != null)) return; // fila vacía
    const d = {
      region_id: o.region != null ? region(o.region) : undefined, comuna: txt(o.comuna), nombre: txt(o.nombre),
      razon_social: txt(o.razon_social), estado: o.estado != null && txt(o.estado) ? ESTADO_FE(o.estado) : undefined,
      gestion: txt(o.gestion) ? GES_FE[clave(o.gestion)] : undefined,
      venta_6m: num(o.venta_6m), venta_hist: num(o.venta_hist), vendedores: txt(o.vendedores) ? String(o.vendedores).trim().toUpperCase().replace(/\s*[;\/]\s*/g, ", ") : null,
      cadena: txt(o.cadena), direccion: txt(o.direccion), telefono: telefono(o.telefono), notas: txt(o.notas), fuente: txt(o.fuente),
      lat: coord(o.lat), lng: coord(o.lng),
      rut: txt(o.rut), rubro: txt(o.rubro), producto: txt(o.producto), frecuencia: txt(o.frecuencia), web: txt(o.web),
    };
    if (o.region != null && txt(o.region) && !d.region_id) return plan.errores.push({ fila: n, error: `Región no reconocida: "${o.region}"` });
    if (d.region_id && !REGS.includes(d.region_id)) return plan.errores.push({ fila: n, error: `Este mapa no incluye la región "${o.region}"` });
    if (d.estado === null) return plan.errores.push({ fila: n, error: `Estado no reconocido: "${o.estado}" (usa Cliente activo, Cliente perdido o No estamos)` });
    if (d.gestion === undefined && txt(o.gestion)) return plan.errores.push({ fila: n, error: `Gestión no reconocida: "${o.gestion}"` });
    if ((d.lat == null) !== (d.lng == null)) return plan.errores.push({ fila: n, error: "Viene latitud o longitud, pero no las dos" });
    if (d.lat != null && (d.lat > (seg === "industrial" ? -32 : -34) || d.lat < -45 || d.lng > -69.5 || d.lng < -76)) return plan.errores.push({ fila: n, error: "Latitud y longitud fuera de la zona del mapa" });
    const id = txt(o.id);
    let actual = id ? porId.get(String(Number(id))) : null;
    if (id && !actual) return plan.errores.push({ fila: n, error: `No existe un punto con ID ${id} en este mapa` });
    if (!actual && d.comuna) { const c = "|" + clave(d.comuna);
      actual = (d.nombre && (candidato(porNombre, clave(d.nombre) + c, d.direccion, vistos) || candidato(porRazon, clave(d.nombre) + c, d.direccion, vistos)))
        || (d.razon_social && (candidato(porRazon, clave(d.razon_social) + c, d.direccion, vistos) || candidato(porNombre, clave(d.razon_social) + c, d.direccion, vistos))) || null; }
    if (actual) {
      if (vistos.has(actual.id)) return plan.errores.push({ fila: n, error: `Repite un local que ya viene más arriba (${actual.nombre || actual.razon_social})` });
      vistos.add(actual.id);
      // Un "Nombre" que es solo la razón social escrita distinto (así sale en el Excel cuando el local no tiene nombre) no se graba
      if (d.nombre && !actual.nombre && clave(d.nombre) === clave(d.razon_social || actual.razon_social)) delete d.nombre;
      const cambios = diferencias(d, actual);
      if (!Object.keys(cambios).length) { plan.sinCambio++; return; }
      return plan.actualizados.push({ fila: n, id: actual.id, nombre: actual.nombre || actual.razon_social, cambios, comuna: actual.comuna, region_id: actual.region_id });
    }
    if (!d.nombre && !d.razon_social) return plan.errores.push({ fila: n, error: "Falta el nombre del local o la razón social" });
    if (!d.region_id) return plan.errores.push({ fila: n, error: "Falta la región" });
    if (!d.comuna) return plan.errores.push({ fila: n, error: "Falta la comuna" });
    const clv = clave(d.nombre || d.razon_social) + "|" + clave(d.comuna);
    if (vistos.has(clv)) return plan.errores.push({ fila: n, error: "Repite un local que ya viene más arriba" });
    vistos.add(clv);
    plan.nuevos.push({ fila: n, datos: { ...d, estado: d.estado || "no", gestion: d.gestion || "Pendiente" } });
  });
  if (simular) return resumen(plan);
  const cli = await pool.connect();
  try {
    await cli.query("begin");
    for (const a of plan.actualizados) {
      const cs = Object.keys(a.cambios);
      if (a.cambios.lat != null) { cs.push("ubicacion_aproximada"); a.cambios.ubicacion_aproximada = false; }
      // si cambia la dirección y no trae coordenadas, se vuelve a ubicar
      const reubicar = a.cambios.direccion && a.cambios.lat == null;
      await cli.query(`update mapa.locales set ${cs.map((c, i) => `${c}=$${i + 2}`).join(",")}${reubicar ? ", lat=null, lng=null, geo_intentos=0, geo=$" + (cs.length + 2) : ""}, updated_at=now() where id=$1`,
        [a.id, ...cs.map((c) => a.cambios[c]), ...(reubicar ? [geoFe(a.cambios.direccion, a.cambios.comuna || a.comuna, a.cambios.region_id || a.region_id)] : [])]);
    }
    for (const x of plan.nuevos) {
      const d = { ...x.datos, fuente: x.datos.fuente || `Carga masiva ${new Date().toISOString().slice(0, 10)} · ${u.nombre || u.email}` };
      const cs = Object.keys(d).filter((c) => d[c] != null);
      await cli.query(`insert into mapa.locales (${cs.join(",")}, geo, segmento) values (${cs.map((_, i) => "$" + (i + 1)).join(",")}, $${cs.length + 1}, $${cs.length + 2})`,
        [...cs.map((c) => d[c]), d.lat == null ? geoFe(d.direccion, d.comuna, d.region_id) : null, seg]);
    }
    await cli.query("commit");
  } catch (e) { await cli.query("rollback"); throw e; } finally { cli.release(); }
  return resumen(plan);
}
const RN = { valparaiso: "Valparaíso", metropolitana: "Región Metropolitana", nuble: "Ñuble", biobio: "Biobío", araucania: "La Araucanía", "los-rios": "Los Ríos", "los-lagos": "Los Lagos" };
function geoFe(dir, comuna, reg) {
  const r = RN[reg] || "";
  if (dir && /\d/.test(dir)) return [dir, comuna && !clave(dir).includes(clave(comuna)) ? comuna : null, r, "Chile"].filter(Boolean).join(", ");
  return comuna ? `~${comuna}, ${r}, Chile` : null;
}
function resumen(p) {
  return { nuevos: p.nuevos.length, actualizados: p.actualizados.length, sinCambio: p.sinCambio, errores: p.errores,
    ejemplosNuevos: p.nuevos.slice(0, 8).map((x) => ({ fila: x.fila, nombre: x.datos.nombre || x.datos.razon_social || x.datos.proyecto, comuna: x.datos.comuna })),
    ejemplosActualizados: p.actualizados.slice(0, 8).map((x) => ({ fila: x.fila, nombre: x.nombre, campos: Object.keys(x.cambios) })) };
}

// ---------- Construcción (obras) ----------
const MAPA_OB = Object.fromEntries(Object.entries({
  id: ["id", "idobra"], region: ["region"], comuna: ["comuna", "ciudad"],
  proyecto: ["proyecto", "obra", "nombreobra", "nombredelaobra", "nombredelproyecto", "nombre"],
  direccion: ["direccion", "direcciondelaobra"], constructora: ["constructora", "empresa", "cliente"],
  mandante: ["mandante", "inmobiliaria", "mandanteinmobiliaria"], etapa: ["etapa", "avance"], tipo: ["tipo", "tipodeobra"],
  financiamiento: ["financiamiento"], programa: ["programa"], estado_prospeccion: ["estadoprospeccion", "prospeccion", "estado"],
  cliente_erp: ["clienteenlaintranet", "clienteerp", "clienteintranet"], presencia: ["presencia"], presencia_aux: ["panoramicapresente", "clientepanoramica", "estamos"],
  notas: ["notas", "observaciones", "comentarios"], fuente: ["fuente"], fecha_entrega: ["entregaestimada", "fechaentrega", "entrega"],
  lat: ["latitud", "lat"], lng: ["longitud", "lng", "lon", "long"],
}).flatMap(([c, hs]) => hs.map((h) => [h, c])));
const ETAPA = (v) => { const k = clave(v); if (!k) return undefined;
  const m = k.match(/^([1-6])\b/); if (m) return ETAPAS6[+m[1] - 1];
  if (/permiso|adjudic|imiv/.test(k)) return ETAPAS6[0]; if (/limpieza|demolic|cierre/.test(k)) return ETAPAS6[1];
  if (/movimiento|tierra|excavac/.test(k)) return ETAPAS6[2]; if (/fundac|cimient/.test(k)) return ETAPAS6[3];
  if (/gruesa/.test(k)) return ETAPAS6[4]; if (/termin|pintura/.test(k)) return ETAPAS6[5]; return null; };
const TIPO = (v) => { const k = clave(v); if (!k) return undefined; if (/oficina/.test(k)) return "Edificio de oficinas"; if (/edific|depto|departamento/.test(k)) return "Edificio"; if (/casa|vivienda|loteo|condominio/.test(k)) return "Casas"; return "Por confirmar"; };
const PROSP = { pendiente: "Pendiente", visitada: "Visitada", visitado: "Visitada", contacto: "Contacto con constructora", "contacto con constructora": "Contacto con constructora", cotizada: "Cotizada", cotizado: "Cotizada", ganada: "Ganada", ganado: "Ganada", descartada: "Descartada", descartado: "Descartada" };
const FIN = (v) => { const k = clave(v); if (!k || /sin definir/.test(k)) return undefined; if (/public/.test(k)) return "publico"; if (/privad/.test(k)) return "privado"; return null; };
const PRES = (v) => { const k = clave(v); if (!k) return undefined; if (/^(si|s|estamos|presente)/.test(k)) return "si"; if (/^(no|n)\b/.test(k)) return "no"; if (/auto/.test(k)) return "auto"; return null; };

export async function importarObras(filas, simular, u) {
  const { rows: ex } = await q("select * from mapa.obras where activa");
  const porId = new Map(ex.map((o) => [String(o.id), o]));
  const porNombre = new Map(ex.map((o) => [clave(o.proyecto) + "|" + clave(o.comuna), o]));
  const plan = { nuevos: [], actualizados: [], errores: [], sinCambio: 0 };
  const vistos = new Set();
  filas.forEach((f, i) => {
    const n = i + 2;
    const o = leer(f, MAPA_OB);
    if (!Object.values(o).some((v) => txt(v) != null)) return;
    const fin = FIN(o.financiamiento), pres = PRES(o.presencia), presAux = PRES(o.presencia_aux);
    const progFin = (String(o.financiamiento || "").split("·")[1] || "").trim() || null;
    // "Estado" de la planilla de exportación es el estado de prospección; un "Sí/No" en esa columna se ignora
    const pro = txt(o.estado_prospeccion) ? PROSP[clave(o.estado_prospeccion)] : undefined;
    const d = {
      region_id: o.region != null && txt(o.region) ? region(o.region) : undefined, comuna: txt(o.comuna), proyecto: txt(o.proyecto),
      direccion: txt(o.direccion), constructora: txt(o.constructora), mandante: txt(o.mandante),
      etapa: ETAPA(o.etapa), tipo: TIPO(o.tipo), financiamiento: fin, programa: txt(o.programa) || (fin === "publico" ? progFin : null),
      estado_prospeccion: pro, cliente_erp: txt(o.cliente_erp), presencia: pres, notas: txt(o.notas), fuente: txt(o.fuente),
      fecha_entrega: txt(o.fecha_entrega), lat: coord(o.lat), lng: coord(o.lng),
    };
    if (o.region != null && txt(o.region) && !d.region_id) return plan.errores.push({ fila: n, error: `Región no reconocida: "${o.region}"` });
    if (d.etapa === null) return plan.errores.push({ fila: n, error: `Etapa no reconocida: "${o.etapa}" (usa Permiso, Limpieza y demolición, Movimiento de tierra, Fundaciones, Obra gruesa o Terminaciones)` });
    if (d.financiamiento === null) return plan.errores.push({ fila: n, error: `Financiamiento no reconocido: "${o.financiamiento}" (Privado o Público)` });
    if (d.presencia === null || presAux === null) return plan.errores.push({ fila: n, error: `"Panorámica presente" debe ser Sí o No: "${o.presencia ?? o.presencia_aux}"` });
    if (txt(o.estado_prospeccion) && !pro) return plan.errores.push({ fila: n, error: `Estado de prospección no reconocido: "${o.estado_prospeccion}"` });
    if ((d.lat == null) !== (d.lng == null)) return plan.errores.push({ fila: n, error: "Viene latitud o longitud, pero no las dos" });
    if (d.lat != null && (d.lat > -34 || d.lat < -45 || d.lng > -70 || d.lng < -76)) return plan.errores.push({ fila: n, error: "Latitud y longitud fuera del sur de Chile" });
    if (d.financiamiento === "privado") d.programa = d.programa || null;
    const id = txt(o.id);
    let actual = id ? porId.get(String(Number(id))) : null;
    if (id && !actual) return plan.errores.push({ fila: n, error: `No existe una obra con ID ${id}` });
    if (!actual && d.proyecto && d.comuna) actual = porNombre.get(clave(d.proyecto) + "|" + clave(d.comuna));
    if (actual) {
      if (vistos.has(actual.id)) return plan.errores.push({ fila: n, error: `Repite una obra que ya viene más arriba (${actual.proyecto})` });
      vistos.add(actual.id);
      // "Panorámica presente" del Excel exportado se calcula solo; al actualizar, la presencia cambia solo con una columna "Presencia"
      const cambios = diferencias(d, actual);
      if (!Object.keys(cambios).length) { plan.sinCambio++; return; }
      return plan.actualizados.push({ fila: n, id: actual.id, nombre: actual.proyecto, cambios, comuna: actual.comuna, region_id: actual.region_id });
    }
    if (!d.proyecto) return plan.errores.push({ fila: n, error: "Falta el nombre del proyecto" });
    if (!d.region_id) return plan.errores.push({ fila: n, error: "Falta la región" });
    if (!d.comuna) return plan.errores.push({ fila: n, error: "Falta la comuna" });
    const clv = clave(d.proyecto) + "|" + clave(d.comuna);
    if (vistos.has(clv)) return plan.errores.push({ fila: n, error: "Repite una obra que ya viene más arriba" });
    vistos.add(clv);
    plan.nuevos.push({ fila: n, datos: { ...d, presencia: d.presencia || presAux || undefined, etapa: d.etapa || ETAPAS6[0], tipo: d.tipo || "Por confirmar" } });
  });
  if (simular) return resumen(plan);
  const cli = await pool.connect();
  try {
    await cli.query("begin");
    for (const a of plan.actualizados) {
      const c = { ...a.cambios };
      if (c.lat != null) c.ubicacion_aproximada = false;
      if (c.presencia === "si" && c.cliente_erp) c.cliente_panoramica = "Sí – " + c.cliente_erp;
      const cs = Object.keys(c);
      await cli.query(`update mapa.obras set ${cs.map((k, i) => `${k}=$${i + 2}`).join(",")}, updated_at=now() where id=$1`, [a.id, ...cs.map((k) => c[k])]);
      if (c.direccion && c.lat == null) await cli.query(`insert into mapa.geo_pendiente (obra_id, consulta) select $1, $2 where (select lat from mapa.obras where id=$1) is null
        on conflict (obra_id) do update set consulta=$2, intentos=0`, [a.id, geoOb(c.direccion, c.comuna || a.comuna, c.region_id || a.region_id)]);
    }
    for (const x of plan.nuevos) {
      const d = { ...x.datos, fuente: x.datos.fuente || `Carga masiva ${new Date().toISOString().slice(0, 10)} · ${u.nombre || u.email}` };
      if (d.presencia === "si" && d.cliente_erp) d.cliente_panoramica = "Sí – " + d.cliente_erp;
      const cs = Object.keys(d).filter((k) => d[k] != null);
      const { rows } = await cli.query(`insert into mapa.obras (${cs.join(",")}) values (${cs.map((_, i) => "$" + (i + 1)).join(",")}) returning id`, cs.map((k) => d[k]));
      if (d.lat == null) await cli.query("insert into mapa.geo_pendiente (obra_id, consulta) values ($1,$2) on conflict (obra_id) do nothing",
        [rows[0].id, geoOb(d.direccion, d.comuna, d.region_id)]);
    }
    await cli.query("commit");
  } catch (e) { await cli.query("rollback"); throw e; } finally { cli.release(); }
  return resumen(plan);
}
function geoOb(dir, comuna, reg) {
  const r = RN[reg] || "";
  if (dir && /\d/.test(dir)) return [dir, comuna && !clave(dir).includes(clave(comuna)) ? comuna : null, r, "Chile"].filter(Boolean).join(", ");
  return `~${comuna || ""}, ${r}, Chile`;
}
