// Traspaso único de los datos del mapa desde su base antigua a la de la intranet.
// Solo lee en la base antigua y solo escribe si acá todavía no hay datos. Todo o nada: si una tabla
// no queda con la misma cantidad de filas, no se guarda ninguna.
import pg from "pg";
import { pool, opcionesBase } from "./db.js";

// En orden: primero las tablas a las que apuntan las demás. Las sesiones y contraseñas antiguas no se traen.
const TABLAS = [["regiones", "id"], ["comunas", "nombre"], ["obras", "id"], ["cartera", "id"], ["clientes_activos", "nombre"],
  ["usuarios", "email"], ["sync_estado", "id"], ["mensajes", "id"], ["semillas", "nombre"], ["geo_pendiente", "obra_id"],
  ["locales", "id"], ["mensajes_locales", "id"]];
const CON_NUMERO = ["obras", "mensajes", "locales", "mensajes_locales"];

const columnas = async (cli, esquema, tabla) => (await cli.query(
  "select column_name from information_schema.columns where table_schema=$1 and table_name=$2 order by ordinal_position", [esquema, tabla])).rows.map((r) => r.column_name);

export async function estaVacio(cli = pool) {
  const { rows } = await cli.query("select not exists (select 1 from mapa.obras) and not exists (select 1 from mapa.locales) vacio");
  return rows[0].vacio;
}

export async function traerDatos(urlOrigen) {
  const origen = new pg.Client({ ...opcionesBase(urlOrigen), application_name: "mapa-traspaso" });
  await origen.connect();
  let cli;
  try {
    cli = await pool.connect();
    await origen.query("begin isolation level repeatable read read only");
    await cli.query("begin");
    // Si dos copias de la intranet arrancan a la vez, la segunda espera y ya no encuentra vacío
    await cli.query("select pg_advisory_xact_lock(hashtext('mapa-traspaso'))");
    if (!(await estaVacio(cli))) { await cli.query("rollback"); return null; }
    const conteo = {};
    for (const [tabla, llave] of TABLAS) {
      const antes = new Set(await columnas(origen, "public", tabla));
      if (!antes.size) throw new Error(`La base antigua no tiene la tabla ${tabla}`);
      const cs = (await columnas(cli, "mapa", tabla)).filter((c) => antes.has(c));
      const { rows: [o] } = await origen.query(`select count(*)::int n, coalesce(json_agg(t), '[]')::text filas from public.${tabla} t`);
      const lista = cs.map((c) => `"${c}"`).join(",");
      const r = await cli.query(`insert into mapa.${tabla} (${lista}) select ${lista} from json_populate_recordset(null::mapa.${tabla}, $1::json)
        on conflict ("${llave}") do update set ${cs.map((c) => `"${c}"=excluded."${c}"`).join(",")}`, [o.filas]);
      if (r.rowCount !== o.n) throw new Error(`${tabla}: había ${o.n} filas y llegaron ${r.rowCount}`);
      conteo[tabla] = o.n;
    }
    if (!conteo.obras && !conteo.locales) throw new Error("La base antigua está vacía");
    for (const t of CON_NUMERO)
      await cli.query(`select setval(pg_get_serial_sequence('mapa.${t}','id'), greatest((select max(id) from mapa.${t}), 1))`);
    await cli.query("commit");
    return conteo;
  } catch (e) {
    await cli?.query("rollback").catch(() => {});
    throw e;
  } finally {
    cli?.release();
    await origen.end().catch(() => {});
  }
}
