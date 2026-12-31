// Activación de la lista de precios 2027: corre sola, una única vez, al llegar el 1 de enero.
//
// Todo va en una transacción: o queda la lista completa o no cambia nada. No se borra ningún
// precio: la Lista Comercial de 2026 queda copiada en `price_list_respaldo_2026` y los ítems
// de Mix y MCT quedan guardados bajo los códigos LP02_2026 y LP03_2026, que ninguna pantalla
// muestra.
//
// Los precios NO van en el código (el repositorio es público): se cargan antes en la tabla
// `precios_2027_programados`, que tampoco muestra ninguna pantalla.
import { sql } from 'drizzle-orm';
import { db } from '../db';
import { invalidatePriceListCache } from '../price-list-resolver';
import { CODIGOS_REPETIDOS_2027, rigenPrecios2027 } from '@shared/precios-2027';

const MARCA = 'precios_2027_activados';
const REVISION_MS = 60_000;
/** Productos que trae la lista; si la tabla tiene otra cantidad, la carga quedó incompleta. */
const TOTAL_PRODUCTOS = 258;
/** Únicos productos que se esperan crear; cualquier otro que falte es señal de un problema. */
const PRODUCTOS_NUEVOS = new Set(['PCA921CASA056']);

const filas = (r: any): any[] => (Array.isArray(r) ? r : r?.rows || []);

/** Devuelve true si la lista 2027 quedó activa (ahora o en una pasada anterior). */
export async function activarPrecios2027(ahora: number = Date.now()): Promise<boolean> {
  if (!rigenPrecios2027(ahora)) return false;

  const activadaAhora = await db.transaction(async (tx) => {
    // Durante una publicación hay dos servidores vivos a la vez: solo uno puede activar.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${MARCA}))`);
    await tx.execute(sql`
      CREATE TABLE IF NOT EXISTS app_config (
        key VARCHAR PRIMARY KEY,
        value JSONB NOT NULL DEFAULT '{}',
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    if (filas(await tx.execute(sql`SELECT 1 FROM app_config WHERE key = ${MARCA}`)).length > 0) return false;

    if (!filas(await tx.execute(sql`SELECT to_regclass('precios_2027_programados') AS tabla`))[0]?.tabla) {
      throw new Error('los precios todavía no están cargados');
    }
    const precios = filas(await tx.execute(sql`
      SELECT codigo, producto, unidad, lista, desc10, desc10_5, desc10_5_3, minimo FROM precios_2027_programados
    `));
    if (precios.length !== TOTAL_PRODUCTOS) {
      throw new Error(`se esperaban ${TOTAL_PRODUCTOS} productos y hay ${precios.length}`);
    }

    const actuales = new Set(
      filas(await tx.execute(sql`SELECT UPPER(TRIM(codigo)) AS codigo FROM price_list`)).map((r) => r.codigo),
    );
    const faltan = precios.filter((p) => !actuales.has(p.codigo) && !PRODUCTOS_NUEVOS.has(p.codigo));
    if (faltan.length > 0) {
      throw new Error(`faltan productos en la Lista Comercial: ${faltan.map((p) => p.codigo).join(', ')}`);
    }

    await tx.execute(sql`CREATE TABLE price_list_respaldo_2026 AS SELECT * FROM price_list`);
    await tx.execute(sql`
      UPDATE custom_price_list_items SET list_code = list_code || '_2026' WHERE list_code IN ('LP02', 'LP03')
    `);

    for (const p of precios) {
      const { codigo, producto, unidad, lista, desc10, minimo } = p;
      if (actuales.has(codigo)) {
        await tx.execute(sql`
          UPDATE price_list
          SET lista = ${lista}, desc10 = ${desc10}, desc10_5 = ${p.desc10_5},
              desc10_5_3 = ${p.desc10_5_3}, minimo = ${minimo}, updated_at = NOW()
          WHERE UPPER(TRIM(codigo)) = ${codigo}
        `);
      } else {
        await tx.execute(sql`
          INSERT INTO price_list (codigo, producto, unidad, lista, desc10, desc10_5, desc10_5_3, minimo)
          VALUES (${codigo}, ${producto}, ${unidad}, ${lista}, ${desc10}, ${p.desc10_5}, ${p.desc10_5_3}, ${minimo})
        `);
      }
      // MCT usa los mismos precios que la Lista Mix.
      await tx.execute(sql`
        INSERT INTO custom_price_list_items (list_code, codigo, precio)
        VALUES ('LP02', ${codigo}, ${minimo}), ('LP03', ${codigo}, ${minimo})
      `);
    }

    // Panorámica Store deja de usarse; conserva sus precios.
    await tx.execute(sql`UPDATE custom_price_lists SET active = false, updated_at = NOW() WHERE code = 'LP04'`);
    for (const codigo of CODIGOS_REPETIDOS_2027) {
      await tx.execute(sql`
        UPDATE ecommerce_products SET activo = false, updated_at = NOW()
        WHERE price_list_id IN (SELECT id FROM price_list WHERE UPPER(TRIM(codigo)) = ${codigo})
      `);
    }

    const [control] = filas(await tx.execute(sql`
      SELECT COUNT(*) FILTER (WHERE i.list_code = 'LP02')::int AS mix,
             COUNT(*) FILTER (WHERE i.list_code = 'LP03')::int AS mct
      FROM custom_price_list_items i
      JOIN price_list p ON UPPER(TRIM(p.codigo)) = i.codigo AND p.minimo = i.precio
      WHERE i.list_code IN ('LP02', 'LP03')
    `));
    if (control?.mix !== TOTAL_PRODUCTOS || control?.mct !== TOTAL_PRODUCTOS) {
      throw new Error(`el control final no calza: ${JSON.stringify(control)}`);
    }

    await tx.execute(sql`
      INSERT INTO app_config (key, value)
      VALUES (${MARCA}, ${JSON.stringify({ activadaEn: new Date().toISOString(), productos: TOTAL_PRODUCTOS })}::jsonb)
    `);
    return true;
  });

  if (activadaAhora) {
    invalidatePriceListCache();
    console.log(`💲 Lista de precios 2027 activada: ${TOTAL_PRODUCTOS} productos`);
  }
  return true;
}

/** Revisa cada minuto hasta que la lista quede activa, y ahí se detiene. */
export function programarPrecios2027(): void {
  let ocupado = false;
  let lista = false;
  const revisar = async () => {
    if (ocupado || lista) return;
    ocupado = true;
    try {
      lista = await activarPrecios2027();
      if (lista) clearInterval(reloj);
    } catch (error: any) {
      console.error('[precios-2027] no se pudo activar la lista, se reintenta en un minuto:', error.message);
    } finally {
      ocupado = false;
    }
  };
  const reloj = setInterval(revisar, REVISION_MS);
  void revisar();
}
