// Desplegable de región del Mapa de Mercado (Construcción, Ferretería e Industrial).
// Mismo diseño que el selector "Vista" del Dashboard de la intranet.
window.SelectorRegion = (caja, alElegir) => {
  const PIN = '<svg class="rgPin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>';
  const FLECHA = '<svg class="rgFlecha" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const CHECK = '<svg class="rgCheck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  caja.innerHTML = `${PIN}<span class="rgEt" id="rgEt">Región:</span><div class="rgCampo"><button type="button" class="rgBtn" id="rgBtn" aria-haspopup="listbox" aria-expanded="false" aria-controls="rgLista" aria-labelledby="rgEt rgBtn"></button><div class="rgLista" id="rgLista" role="listbox" aria-labelledby="rgEt" hidden></div></div>`;
  const btn = caja.querySelector(".rgBtn"), lista = caja.querySelector(".rgLista");
  const ops = () => [...lista.children];
  const cerrar = (foco) => { lista.hidden = true; btn.setAttribute("aria-expanded", "false"); if (foco) btn.focus(); };
  const abrir = () => {
    if (btn.disabled) return;
    lista.hidden = false; btn.setAttribute("aria-expanded", "true");
    (ops().find((o) => o.getAttribute("aria-selected") === "true") || ops()[0])?.focus();
  };
  btn.addEventListener("click", () => (lista.hidden ? abrir() : cerrar()));
  btn.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); abrir(); } });
  lista.addEventListener("click", (e) => { const o = e.target.closest("[data-r]"); if (!o) return; cerrar(true); alElegir(o.dataset.r); });
  lista.addEventListener("keydown", (e) => {
    const o = ops(), i = o.indexOf(document.activeElement);
    const ir = { ArrowDown: Math.min(i + 1, o.length - 1), ArrowUp: Math.max(i - 1, 0), Home: 0, End: o.length - 1 }[e.key];
    if (ir !== undefined) { e.preventDefault(); o[ir]?.focus(); }
    else if (e.key === "Escape") { e.preventDefault(); cerrar(true); }
    else if (e.key === "Tab") cerrar();
  });
  document.addEventListener("pointerdown", (e) => { if (!caja.contains(e.target)) cerrar(); });

  // opciones: [{ id, nombre, detalle }]. Se vuelve a pintar con cada actualización de datos, aunque la lista esté abierta.
  return (opciones, actual) => {
    const foco = lista.contains(document.activeElement) ? document.activeElement.dataset.r : null;
    const texto = (t) => { const s = document.createElement("span"); s.textContent = t; return s; };
    const elegida = opciones.find((o) => o.id === actual) || opciones[0];
    btn.innerHTML = FLECHA;
    btn.prepend(texto(elegida?.nombre || ""));
    btn.disabled = opciones.length < 2; // con una sola región no hay nada que elegir
    lista.replaceChildren(...opciones.map((o) => {
      const b = document.createElement("button"), n = document.createElement("small");
      b.type = "button"; b.dataset.r = o.id; b.tabIndex = -1;
      b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(o === elegida));
      b.innerHTML = CHECK; n.textContent = o.detalle; b.append(texto(o.nombre), n);
      return b;
    }));
    if (foco !== null) ops().find((o) => o.dataset.r === foco)?.focus();
  };
};
