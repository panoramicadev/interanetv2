/**
 * Quién es el vendedor de un cliente, según Random.
 *
 * Las fichas traen el código del vendedor (`kofuen`, ej. "PSV"), pero
 * `assignedSalespersonUserId` está vacío en todas, así que ningún pedido del
 * Market sabía a quién avisar. El camino es código → nombre (como figura en las
 * ventas) → cuenta de la intranet.
 *
 * El nombre no siempre es idéntico: Random corta a 30 letras y algunas cuentas
 * usan nombre y un apellido. Si calza con más de una cuenta, no se adivina.
 */
import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../db';
import { salespeopleUsers } from '@shared/schema';

const palabras = (nombre: string) =>
  nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/[^A-Z]+/).filter(Boolean);

/** ¿El nombre de Random y el de la cuenta son la misma persona? */
export function mismoVendedor(nombreRandom: string, nombreCuenta: string): boolean {
  const random = palabras(nombreRandom);
  const cuenta = palabras(nombreCuenta);
  if (random.length < 2 || cuenta.length < 2 || random[0] !== cuenta[0]) return false;
  const cortado = nombreRandom.trim().length >= 29 ? random[random.length - 1] : null;
  return cuenta.every((p) => random.includes(p) || (!!cortado && cortado.length >= 3 && p.startsWith(cortado)));
}

export async function vendedorDeLaFicha(client: any | null | undefined): Promise<string | null> {
  if (client?.assignedSalespersonUserId) return client.assignedSalespersonUserId;
  const codigo = (client?.kofuen ?? '').trim();
  if (!codigo) return null;

  const filas = await db.execute(sql`
    SELECT nokofu FROM ventas.fact_ventas
    WHERE kofulido = ${codigo} AND nokofu IS NOT NULL LIMIT 1
  `);
  const nombre = (filas.rows[0] as any)?.nokofu as string | undefined;
  if (!nombre) return null;

  const cuentas = await db
    .select({ id: salespeopleUsers.id, nombre: salespeopleUsers.salespersonName })
    .from(salespeopleUsers)
    .where(and(
      eq(salespeopleUsers.isActive, true),
      inArray(salespeopleUsers.role, ['salesperson', 'supervisor', 'encargado_area']),
    ));
  const calzan = cuentas.filter((c) => mismoVendedor(nombre, c.nombre));
  return calzan.length === 1 ? calzan[0].id : null;
}
