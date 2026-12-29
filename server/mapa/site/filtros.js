// Lo elegido en un filtro del Mapa de Mercado. Sin nada elegido se muestra todo; al elegir una o más
// opciones se muestran solo esas.
window.Eleccion = class {
  #k = new Set();
  has(k) { return !this.#k.size || this.#k.has(k); } // ¿se muestra?
  elegida(k) { return this.#k.has(k); } // ¿se ve marcada?
  alternar(k) { if (!this.#k.delete(k)) this.#k.add(k); }
  // Si una opción elegida ya no existe (por ejemplo, un vendedor que salió), se suelta para no dejar el mapa vacío
  conservar(ks) { for (const k of this.#k) if (!ks.includes(k)) this.#k.delete(k); }
};
