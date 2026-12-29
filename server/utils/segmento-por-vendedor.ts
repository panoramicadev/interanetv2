/**
 * Vendedores cuyas ventas van siempre a un segmento, sea cual sea el del cliente.
 *
 * El segmento de una venta es, por defecto, el del cliente en el ERP (MAEEN.RUEN).
 * Caso Pablo Rossi (código PRB, "PABLO ROSSI BOVE"): desde enero de 2027 todo lo
 * que vende en Panorámica suma en PANORAMICA STORE, que es donde está su meta,
 * aunque le venda a un cliente de Construcción o de Ferreterías.
 *
 * Qué cambia: solo el segmento de la VENTA. La ficha del cliente conserva el suyo,
 * y lo que otro vendedor le venda a ese mismo cliente también.
 *
 * El vendedor es el de la línea (KOFULIDO), el mismo con el que se cuentan las
 * ventas de cada persona, y se compara por código porque el nombre se puede editar.
 *
 * Es idempotente y corre al arrancar el server y al final de cada uno de los tres
 * ETL, porque una recarga vuelve a traer el segmento del cliente desde el ERP. Para
 * deshacer una regla basta con quitarla: la siguiente carga restaura el segmento.
 */

import { sql, type SQL } from 'drizzle-orm';
import { db } from '../db';

interface ReglaSegmentoVendedor {
  /** Código del vendedor en Random (TABFU.KOFU). */
  codigo: string;
  /** Segmento tal como viene del ERP (TABRU.NOKORU). */
  segmento: string;
  /** Primera fecha de documento a la que aplica, YYYY-MM-DD. */
  desde: string;
}

export const REGLAS_SEGMENTO_VENDEDOR: ReglaSegmentoVendedor[] = [
  { codigo: 'PRB', segmento: 'PANORAMICA STORE', desde: '2027-01-01' }, // Pablo Rossi
];

/** Las tablas de hechos y la columna donde cada una guarda el segmento del cliente. */
const TABLAS = [
  { tabla: 'ventas.fact_ventas', columna: 'noruen' },
  { tabla: 'nvv.fact_nvv', columna: 'nombre_segmento_cliente' },
  { tabla: 'gdv.fact_gdv', columna: 'noruen' },
] as const;

/** Segmento fijo que le toca a un documento por su vendedor, o null si va el del cliente. */
export function segmentoPorVendedor(codigo: string | null | undefined, fecha: string | null | undefined): string | null {
  const c = (codigo ?? '').trim().toUpperCase();
  const f = (fecha ?? '').slice(0, 10);
  if (!c || !f) return null;
  return REGLAS_SEGMENTO_VENDEDOR.find((r) => r.codigo === c && f >= r.desde)?.segmento ?? null;
}

/** El UPDATE de una regla sobre una tabla. `tabla` y `columna` son nombres internos, nunca datos de usuario. */
export function sqlImputarSegmento(tabla: string, columna: string, regla: ReglaSegmentoVendedor): SQL {
  return sql`
    UPDATE ${sql.raw(tabla)}
    SET ${sql.raw(columna)} = ${regla.segmento}
    WHERE upper(btrim(kofulido)) = ${regla.codigo}
      AND feemdo >= ${regla.desde}::date
      AND ${sql.raw(columna)} IS DISTINCT FROM ${regla.segmento}
  `;
}

export async function imputarSegmentoPorVendedor(): Promise<void> {
  for (const { tabla, columna } of TABLAS) {
    for (const regla of REGLAS_SEGMENTO_VENDEDOR) {
      try {
        const r = await db.execute(sqlImputarSegmento(tabla, columna, regla));
        const filas = (r as any).rowCount ?? 0;
        if (filas > 0) console.log(`   🏷️  ${tabla}: ${filas} línea(s) de ${regla.codigo} pasan a ${regla.segmento}`);
      } catch (e: any) {
        // Una tabla que no existe todavía no puede voltear el ETL completo.
        console.warn(`   ⚠️  No se pudo imputar el segmento por vendedor en ${tabla}: ${e?.message || e}`);
      }
    }
  }
}
