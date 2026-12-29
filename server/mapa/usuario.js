// Quién entra al Mapa de Mercado y qué ve. La sesión es la de la intranet; acá solo se suman las
// regiones y el nombre de vendedor que cada persona tiene asignados en el mapa.
import { q } from "./db.js";
import { SEGMENTOS, regionesDe } from "./ferreteria.js";

export async function usuarioDe(d) {
  const email = String(d?.email || "").trim().toLowerCase();
  if (!email) return null;
  const { rows } = await q("select email, nombre, admin, regiones, vendedor, segmento, admin_ferreteria from mapa.usuarios where email=$1", [email]);
  const base = rows[0] || { email, nombre: d.nombre || email, regiones: null, vendedor: null, admin: false, admin_ferreteria: false };
  // Administrador de la intranet: los tres mapas
  if (d.admin === true) return { ...base, admin: true, segmento: "construccion" };
  // Supervisores y vendedores: solo el segmento que tienen en la intranet, aunque acá tengan otro.
  // Quien ya tiene usuario en el mapa conserva sus regiones; sin usuario, ve todas las de su segmento.
  const seg = d.segmento;
  if (seg !== "construccion" && !SEGMENTOS.includes(seg)) return null;
  const adminAca = !!base.admin && seg === "construccion";
  return { ...base, segmento: seg, regiones: base.regiones || regionesDe(seg),
    admin: adminAca, soloSegmento: adminAca,
    admin_ferreteria: !!base.admin_ferreteria && base.segmento === seg };
}
