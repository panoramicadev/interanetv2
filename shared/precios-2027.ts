/**
 * Medianoche del 1 de enero de 2027 en Chile (horario de verano, UTC-3).
 * Desde ese momento rige la lista de precios 2027 y el Tomador parte en Lista Mix.
 */
export const INICIO_PRECIOS_2027 = Date.UTC(2027, 0, 1, 3, 0, 0);

export function rigenPrecios2027(ahora: number = Date.now()): boolean {
  return ahora >= INICIO_PRECIOS_2027;
}

/** Códigos repetidos: el mismo producto ya está con el código de la lista 2027. */
export const CODIGOS_REPETIDOS_2027 = ['PCA960ECOPPBL2'];
