/**
 * Reclamos: vendedor asignado, su supervisor y la solución comercial (dic-2026).
 *
 * - Al crear un reclamo es obligatorio elegir el vendedor del cliente (quien lo
 *   registra puede ser un técnico u otra persona). El supervisor sale del que el
 *   vendedor tiene registrado y se puede cambiar por otro de la lista.
 * - Cuando el reclamo se cierra (a mano o al subir la resolución el área) se les
 *   avisa a los dos que falta la solución comercial.
 * - La solución comercial la escriben el vendedor, el supervisor o un admin.
 */
import { db } from '../db';
import { salespeopleUsers, reclamosGenerales, notifications } from '@shared/schema';
import { and, eq, inArray } from 'drizzle-orm';
import { sendPushForNotification } from '../push';

// Supervisores que se pueden elegir en un reclamo: los de rol supervisor (Lucas,
// Daniel, Patricio) y Paolo, que es admin y no tiene vendedores a cargo.
const SUPERVISORES_EXTRA_IDS = ['95f5c846-0d7d-45ef-ba7a-c5248e561515']; // Paolo Chaparro

export interface OpcionesVendedorSupervisor {
  vendedores: Array<{ id: string; nombre: string; supervisorId: string | null }>;
  supervisores: Array<{ id: string; nombre: string }>;
}

export async function opcionesVendedorSupervisor(): Promise<OpcionesVendedorSupervisor> {
  const filas = await db
    .select({
      id: salespeopleUsers.id,
      nombre: salespeopleUsers.salespersonName,
      role: salespeopleUsers.role,
      supervisorId: salespeopleUsers.supervisorId,
      isActive: salespeopleUsers.isActive,
    })
    .from(salespeopleUsers)
    .where(inArray(salespeopleUsers.role, ['salesperson', 'supervisor', 'admin']));

  const activos = filas.filter((f) => f.isActive !== false);
  const supervisores = activos
    .filter((f) => f.role === 'supervisor' || SUPERVISORES_EXTRA_IDS.includes(f.id))
    .map((f) => ({ id: f.id, nombre: f.nombre }));
  const idsSupervisores = new Set(supervisores.map((s) => s.id));
  const vendedores = activos
    .filter((f) => f.role === 'salesperson')
    .map((f) => ({
      id: f.id,
      nombre: f.nombre,
      // Solo se propone si es uno de la lista; si no, se elige a mano.
      supervisorId: f.supervisorId && idsSupervisores.has(f.supervisorId) ? f.supervisorId : null,
    }));

  const porNombre = (a: { nombre: string }, b: { nombre: string }) => a.nombre.localeCompare(b.nombre, 'es');
  return { vendedores: vendedores.sort(porNombre), supervisores: supervisores.sort(porNombre) };
}

/**
 * Valida lo que mandó el formulario y devuelve los cuatro campos a guardar.
 * Lanza un Error con mensaje para la persona si falta algo.
 */
export async function resolverVendedorSupervisor(vendedorAsignadoId: unknown, supervisorId: unknown) {
  if (typeof vendedorAsignadoId !== 'string' || !vendedorAsignadoId) {
    throw new Error('Debes asignar un vendedor al reclamo');
  }
  const { vendedores, supervisores } = await opcionesVendedorSupervisor();
  const vendedor = vendedores.find((v) => v.id === vendedorAsignadoId);
  if (!vendedor) throw new Error('El vendedor elegido no existe o no está activo');

  const idSupervisor = typeof supervisorId === 'string' && supervisorId ? supervisorId : vendedor.supervisorId;
  const supervisor = idSupervisor ? supervisores.find((s) => s.id === idSupervisor) : undefined;
  if (!supervisor) throw new Error('Debes elegir el supervisor del vendedor');

  return {
    vendedorAsignadoId: vendedor.id,
    vendedorAsignadoName: vendedor.nombre,
    supervisorId: supervisor.id,
    supervisorName: supervisor.nombre,
  };
}

/**
 * Avisa al vendedor y al supervisor que el reclamo se cerró y falta su solución
 * comercial. Mejor esfuerzo: si falla, el cierre igual quedó.
 */
export async function avisarCierreParaSolucionComercial(reclamo: any, quienCerroId?: string) {
  try {
    if (!reclamo || reclamo.solucionComercial) return;
    const destinatarios = Array.from(new Set(
      [reclamo.vendedorAsignadoId, reclamo.supervisorId].filter((id): id is string => !!id && id !== quienCerroId),
    ));
    if (destinatarios.length === 0) return;

    const numero = reclamo.numeroTrazabilidad ? `N° ${reclamo.numeroTrazabilidad}` : '';
    const titulo = `Reclamo ${numero} cerrado: falta tu solución comercial`.replace(/\s+/g, ' ');
    const texto = `El reclamo del cliente ${reclamo.clientName} se cerró. Revisa la resolución y responde la solución comercial en el sistema.`;
    const actionUrl = `/reclamos-generales?reclamo=${reclamo.id}`;

    await db.insert(notifications).values(destinatarios.map((userId) => ({
      userId,
      targetType: 'personal',
      type: 'reclamo_solucion_comercial',
      title: titulo,
      message: texto,
      priority: 'alta',
      relatedReclamoId: reclamo.id,
      actionUrl,
      createdBy: 'system',
      createdByName: 'Sistema - Reclamos',
    })));
    for (const userId of destinatarios) {
      sendPushForNotification({ targetType: 'personal', targetUserId: userId, title: titulo, message: texto, actionUrl, priority: 'alta' })
        .catch((err: any) => console.error('[push] Error enviando push:', err?.message));
    }
  } catch (err: any) {
    console.error('[reclamos] no se pudo avisar la solución comercial pendiente:', err?.message);
  }
}

/** Quién puede escribir la solución comercial: el vendedor, el supervisor o un admin. */
export function puedeResponderSolucionComercial(reclamo: any, user: any) {
  if (!reclamo || !user) return false;
  return user.role === 'admin' || user.id === reclamo.vendedorAsignadoId || user.id === reclamo.supervisorId;
}

export async function guardarSolucionComercial(reclamoId: string, texto: string, autor: { id: string; nombre: string }) {
  const [actualizado] = await db
    .update(reclamosGenerales)
    .set({
      solucionComercial: texto,
      solucionComercialUsuarioId: autor.id,
      solucionComercialUsuarioName: autor.nombre,
      fechaSolucionComercial: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(reclamosGenerales.id, reclamoId)))
    .returning();
  return actualizado;
}
