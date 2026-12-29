/**
 * Quién puede crear, editar y borrar metas de venta (dic-2026).
 *
 * Solo las dos cuentas que usa Paolo Chaparro: la personal y contacto@ (con la
 * que está conectado el asistente). El resto las sigue viendo
 * como siempre, pero no las cambia: tampoco otros administradores, supervisores
 * ni las API keys compartidas, que no identifican a una persona.
 *
 * Se compara por id de cuenta y no por correo, porque el correo se puede
 * editar desde Gestión de Usuarios.
 */
const CUENTAS_EDITAN_METAS = [
  '95f5c846-0d7d-45ef-ba7a-c5248e561515', // pandreschaparro@pinturaspanoramica.cl
  '1505210b-e017-4fed-8f47-0ce6055f8ae4', // contacto@pinturaspanoramica.cl
];

export const MENSAJE_METAS_SOLO_LECTURA = 'Solo Paolo Chaparro puede crear, editar o eliminar metas.';

export function puedeEditarMetas(user?: { id?: string | null } | null): boolean {
  return !!user?.id && CUENTAS_EDITAN_METAS.includes(user.id);
}
