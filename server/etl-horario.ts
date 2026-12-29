/**
 * Horario de las cargas automáticas desde Random (hora de Chile).
 *
 * Ventas, guías de despacho y notas de venta: cada una hora, de 8:00 a 18:00,
 * ambas incluidas. Entre las 18:00 y las 8:00 no corren.
 * Clientes y costos: a las 10:00, 14:00 y 18:00.
 */
export const HORA_INICIO = 8;
export const HORA_FIN = 18;
export const HORAS_MAESTROS = [10, 14, 18];

export const HORAS_DOCUMENTOS = Array.from(
  { length: HORA_FIN - HORA_INICIO + 1 },
  (_, i) => HORA_INICIO + i,
);

/** Qué cargas tocan en la corrida programada de esta hora. */
export function cargasDeLaHora(hora: number) {
  return {
    documentos: HORAS_DOCUMENTOS.includes(hora),
    maestros: HORAS_MAESTROS.includes(hora),
  };
}

/**
 * Qué cargas tocan al arrancar el servidor. Clientes y costos se cargan
 * siempre; los documentos, solo entre las 8:00 y las 18:59, para no perder la
 * carga de cierre si el arranque cae justo a las 18:00.
 */
export function cargasDelArranque(hora: number) {
  return { documentos: HORAS_DOCUMENTOS.includes(hora), maestros: true };
}

/** Próxima hora programada, contando desde la hora actual. */
export function proximaCarga(hora: number): number {
  return HORAS_DOCUMENTOS.find((h) => h > hora) ?? HORA_INICIO;
}
