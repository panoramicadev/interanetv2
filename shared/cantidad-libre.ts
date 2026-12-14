/**
 * Quién puede cotizar cantidades fuera del múltiplo del envase en el Tomador
 * de Pedidos (dic-2026).
 *
 * Por regla el 1/4 Galón va de a 6 y el Galón de a 4. Cuando un cliente pide
 * otra cantidad (ej. 7 cuartos), estos usuarios la pueden dejar tal cual en el
 * presupuesto; el resto sigue ajustado al múltiplo del formato.
 *
 *  - Administradores.
 *  - Pablo Rossi (Pinturería del Sur), Lucas Chaparro y Patricio Ghisellini.
 *  - Cualquiera del área de Construcción (`assigned_segment` con "construc").
 */
import { getFormatQuantityRules } from './format-utils';

const CORREOS_CANTIDAD_LIBRE = [
  'prossi@pintureriadelsur.com',     // Pablo Rossi
  'lchaparro@pinturaspanoramica.cl', // Lucas Chaparro
  'pghisellini@pinturaspanoramica.cl', // Patricio Ghisellini
];

export function puedeCotizarCantidadLibre(user?: {
  role?: string | null;
  email?: string | null;
  assignedSegment?: string | null;
} | null): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const email = String(user.email || '').trim().toLowerCase();
  if (CORREOS_CANTIDAD_LIBRE.includes(email)) return true;
  const area = String(user.assignedSegment || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return area.includes('construc');
}

/** Ajusta una cantidad al múltiplo válido más cercano del formato (nunca bajo el mínimo). */
export function ajustarAMultiploDelFormato(qty: number, format: string | null | undefined): number {
  const { minQuantity, stepQuantity } = getFormatQuantityRules(format);
  return stepQuantity > 1
    ? Math.max(minQuantity, Math.round(qty / stepQuantity) * stepQuantity)
    : Math.max(minQuantity, qty);
}
