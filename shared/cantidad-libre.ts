/**
 * Quién puede cotizar cantidades fuera del múltiplo del envase en el Tomador
 * de Pedidos (dic-2026).
 *
 * Por regla el 1/4 Galón va de a 6 y el Galón de a 4. Cuando un cliente pide
 * otra cantidad (ej. 7 cuartos), estos usuarios la pueden dejar tal cual en el
 * presupuesto; el resto (vendedores de Ferreterías, Construcción, etc.) sigue
 * ajustado al múltiplo del formato.
 *
 *  - Administradores y supervisores.
 *  - Pablo Rossi (Pinturería del Sur), que entra con rol de vendedor.
 */
import { getFormatQuantityRules } from './format-utils';

const CORREOS_CANTIDAD_LIBRE = [
  'prossi@pintureriadelsur.com', // Pablo Rossi (Pinturería del Sur)
];

export function puedeCotizarCantidadLibre(user?: {
  role?: string | null;
  email?: string | null;
} | null): boolean {
  if (!user) return false;
  if (user.role === 'admin' || user.role === 'supervisor') return true;
  const email = String(user.email || '').trim().toLowerCase();
  return CORREOS_CANTIDAD_LIBRE.includes(email);
}

/** Ajusta una cantidad al múltiplo válido más cercano del formato (nunca bajo el mínimo). */
export function ajustarAMultiploDelFormato(qty: number, format: string | null | undefined): number {
  const { minQuantity, stepQuantity } = getFormatQuantityRules(format);
  return stepQuantity > 1
    ? Math.max(minQuantity, Math.round(qty / stepQuantity) * stepQuantity)
    : Math.max(minQuantity, qty);
}
