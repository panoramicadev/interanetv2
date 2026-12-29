// Carga masiva desde Excel, una por segmento (Ferretería / Construcción).
// La planilla se lee en el navegador; el servidor primero muestra qué pasaría (vista previa) y después graba.
(() => {
  const SEG = {
    fe: {
      titulo: "Carga masiva · Ferretería", ruta: "/api/fe/importar?seg=ferreteria", hoja: "Ferreterias", archivo: "Plantilla carga Ferreteria Panoramica.xlsx",
      cols: ["ID", "Región", "Comuna", "Nombre", "Razón social", "Estado", "Gestión", "Vendedor(es)", "Venta 6 meses ($)", "Venta histórica ($)", "Cadena", "Dirección", "Teléfono", "Notas", "Latitud", "Longitud"],
      ejemplo: ["", "La Araucanía", "Temuco", "Ferretería El Roble", "COMERCIAL EL ROBLE SPA", "No estamos", "Pendiente", "PABLO SOTO", "", "", "", "Av. Alemania 0450", "+56 9 1234 5678", "Local nuevo, abrió en diciembre", "", ""],
      claves: ["region", "comuna", "nombre", "nombrecomercial", "razonsocial", "estado", "direccion", "vendedores", "id"],
      ayuda: [
        ["ID", "Déjalo vacío para un local nuevo. Si viene (por ejemplo, desde el Excel que descargas en ⚙), se actualiza ese local."],
        ["Región", "Ñuble, Biobío, La Araucanía, Los Ríos o Los Lagos. Obligatoria para locales nuevos."],
        ["Comuna", "Obligatoria. Con el nombre (o la razón social) y la comuna se reconoce un local que ya está en el mapa."],
        ["Nombre / Razón social", "Al menos uno de los dos."],
        ["Estado", "Cliente activo, Cliente perdido o No estamos. Vacío = No estamos (en los nuevos) o sin cambio."],
        ["Gestión", "Pendiente, Visitado, Cotizado, Ganado o Descartado."],
        ["Vendedor(es)", "Como en el ERP, separados por coma: PABLO SOTO, GUIDO MEIER."],
        ["Venta 6 meses / histórica", "En pesos, sin puntos o con puntos."],
        ["Dirección", "Calle y número: el local se ubica solo en el mapa. Sin número, queda en el centro de la comuna."],
        ["Latitud / Longitud", "Opcionales. Si vienen, el punto queda exactamente ahí."],
        ["Celdas vacías", "No borran nada: un local que ya existe solo cambia en las columnas que traen dato."],
        ["Fila de ejemplo", "Bórrala antes de cargar tu planilla."],
      ],
    },
    ind: {
      titulo: "Carga masiva · Industrial", ruta: "/api/fe/importar?seg=industrial", hoja: "Industrial", archivo: "Plantilla carga Industrial Panoramica.xlsx",
      cols: ["ID", "Región", "Comuna", "Nombre", "Razón social", "RUT", "Estado", "Gestión", "Área de negocio", "Producto principal", "Frecuencia de compra", "Sitio web", "Venta 6 meses ($)", "Venta histórica ($)", "Dirección", "Teléfono", "Notas", "Latitud", "Longitud"],
      ejemplo: ["", "Biobío", "Coronel", "", "EMPRESA EJEMPLO SPA", "76.123.456-7", "Prospecto", "Pendiente", "Casas prefabricadas", "Esmalte al agua 4 galones", "Mensual", "https://ejemplo.cl", "", "", "Los Ingenieros 951", "+56 9 1234 5678", "Contacto: Juan Pérez, jefe de compras", "", ""],
      claves: ["region", "comuna", "nombre", "razonsocial", "empresa", "cliente", "estado", "direccion", "rut", "id"],
      ayuda: [
        ["ID", "Déjalo vacío para una empresa nueva. Si viene (por ejemplo, desde el Excel que descargas en ⚙), se actualiza esa empresa."],
        ["Región", "Valparaíso, Región Metropolitana, Ñuble, Biobío, La Araucanía, Los Ríos o Los Lagos. Obligatoria para empresas nuevas."],
        ["Comuna", "Obligatoria. Con el nombre (o la razón social) y la comuna se reconoce una empresa que ya está en el mapa."],
        ["Nombre / Razón social", "Al menos uno de los dos. También sirven las columnas Cliente o Empresa."],
        ["Estado", "Cliente activo, Cliente perdido o Prospecto. Vacío = Prospecto (en las nuevas) o sin cambio."],
        ["Gestión", "Pendiente, Visitado, Cotizado, Ganado o Descartado."],
        ["Área de negocio, producto, frecuencia, sitio web, RUT", "Opcionales; se muestran en la ficha de la empresa."],
        ["Notas", "Comentarios o estado en el CRM (también sirve la columna Estado en CRM)."],
        ["Dirección", "Calle y número: la empresa se ubica sola en el mapa. Sin número, queda en el centro de la comuna."],
        ["Celdas vacías", "No borran nada: una empresa que ya existe solo cambia en las columnas que traen dato."],
        ["Fila de ejemplo", "Bórrala antes de cargar tu planilla."],
      ],
    },
    obras: {
      titulo: "Carga masiva · Construcción", ruta: "/api/obras/importar", hoja: "Obras", archivo: "Plantilla carga Construccion Panoramica.xlsx",
      cols: ["ID", "Región", "Comuna", "Proyecto", "Dirección", "Tipo", "Etapa", "Constructora", "Mandante / inmobiliaria", "Financiamiento", "Programa", "Estado prospección", "Presencia", "Cliente en la intranet", "Entrega estimada", "Notas", "Latitud", "Longitud"],
      ejemplo: ["", "Biobío", "Concepción", "Edificio Parque Lo Pequén", "Lo Pequén 1550", "Edificio", "Obra gruesa", "Constructora Ejemplo SpA", "Inmobiliaria Ejemplo", "Privado", "", "Pendiente", "", "", "2027-10", "", "", ""],
      claves: ["region", "comuna", "proyecto", "obra", "etapa", "constructora", "direccion", "id"],
      ayuda: [
        ["ID", "Déjalo vacío para una obra nueva. Si viene (por ejemplo, desde el Excel que descargas en ⚙), se actualiza esa obra."],
        ["Región", "Ñuble, Biobío, La Araucanía, Los Ríos o Los Lagos. Obligatoria para obras nuevas."],
        ["Comuna y Proyecto", "Obligatorios. Con el proyecto y la comuna se reconoce una obra que ya está en el mapa."],
        ["Tipo", "Edificio, Casas o Edificio de oficinas."],
        ["Etapa", "Permiso, Limpieza y demolición, Movimiento de tierra, Fundaciones, Obra gruesa o Terminaciones (o el número 1 a 6)."],
        ["Financiamiento / Programa", "Privado o Público; si es público, el programa: DS19, DS49, PDA…"],
        ["Estado prospección", "Pendiente, Visitada, Contacto, Cotizada, Ganada o Descartada."],
        ["Presencia", "Sí o No, si sabes que Panorámica está (o no) en la obra. Vacío = automático según compras."],
        ["Dirección", "Calle y número: la obra se ubica sola en el mapa. Sin número, queda en el centro de la comuna."],
        ["Celdas vacías", "No borran nada: una obra que ya existe solo cambia en las columnas que traen dato."],
        ["Fila de ejemplo", "Bórrala antes de cargar tu planilla."],
      ],
    },
  };
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const llave = (h) => String(h ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const xlsx = () => window.XLSX ? Promise.resolve() : new Promise((ok, mal) => { const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"; s.onload = ok; s.onerror = () => mal(new Error("No se pudo cargar el lector de Excel. Revisa tu conexión.")); document.head.appendChild(s); });
  async function api(ruta, body) {
    const r = await fetch(BASE + ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
    let d = null; try { d = await r.json(); } catch {}
    if (!r.ok) throw new Error(d?.error || "Error " + r.status);
    return d;
  }
  const css = document.createElement("style");
  css.textContent = `#cargaDlg{width:min(720px,94vw)}#cargaDlg .cBody{padding:18px;display:grid;gap:12px}
  #cargaDlg .drop{border:2px dashed #f1d6c2;background:#fff7f1;border-radius:14px;padding:18px;text-align:center;display:grid;gap:6px;cursor:pointer}
  #cargaDlg .drop.on{border-color:#fa8003;background:#fff0e3}#cargaDlg .drop b{font-size:15px}
  #cargaDlg .cRes{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
  #cargaDlg .cRes div{background:#f4f2ef;border-left:4px solid #fa8003;border-radius:10px;padding:8px 10px}
  #cargaDlg .cRes .num{font-size:28px;line-height:1;display:block}#cargaDlg .cRes span:last-child{font-size:12px;color:#6b6b6b}
  #cargaDlg .cRes .err{border-left-color:#d6342c}
  #cargaDlg .cList{max-height:200px;overflow:auto;font-size:13px;border:1px solid #e3ddd5;border-radius:10px;padding:6px 10px}
  #cargaDlg .cList div{padding:3px 0;border-bottom:1px solid #f1ede8}#cargaDlg .cList div:last-child{border:0}
  #cargaDlg .cList .f{display:inline-block;min-width:62px;color:#6b6b6b}
  #cargaDlg details summary{cursor:pointer;font-weight:600;font-size:14px}
  #cargaDlg table{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px}#cargaDlg td{padding:4px 6px;border-bottom:1px solid #eee;vertical-align:top}#cargaDlg td:first-child{font-weight:700;white-space:nowrap}`;
  document.head.appendChild(css);
  const dlg = document.createElement("dialog"); dlg.id = "cargaDlg";
  dlg.innerHTML = `<div class="cBody">
    <h2 id="cTit">Carga masiva</h2>
    <p class="meta" style="margin:0">Sube una planilla Excel (o CSV) con los puntos de este segmento. Los que ya están en el mapa se actualizan sin perder sus visitas ni su chat; los nuevos se agregan y se ubican solos. Antes de grabar verás qué va a cambiar.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn alt" id="cPlant">Descargar plantilla</button><span class="meta" style="align-self:center">También sirve el Excel que descargas en ⚙ → Descargar planilla: edítalo y vuelve a subirlo.</span></div>
    <label class="drop" id="cDrop"><b>Elige o arrastra tu planilla aquí</b><span class="meta">.xlsx, .xls o .csv · hasta 5.000 filas</span><input type="file" id="cFile" accept=".xlsx,.xls,.csv" hidden></label>
    <div id="cHoja" class="hide"><label class="meta">Hoja <select id="cHojaSel"></select></label></div>
    <p class="meta" id="cMsg" style="margin:0"></p>
    <div id="cPrev" class="hide"></div>
    <details><summary>Qué va en cada columna</summary><table id="cAyuda"></table></details>
    <div class="acts"><button type="button" class="btn alt" id="cCerrar">Cerrar</button><button type="button" class="btn hide" id="cOk">Cargar</button></div>
  </div>`;
  document.body.appendChild(dlg);
  let seg = null, libro = null, filas = [];
  const msg = (t) => { $("#cMsg").innerHTML = t || ""; };
  // Encuentra la fila de encabezados (las planillas a veces traen un título arriba)
  function filasDe(hoja) {
    const m = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: "", raw: true });
    const claves = new Set(SEG[seg].claves);
    let h = m.findIndex((r) => r.filter((c) => claves.has(llave(c))).length >= 2);
    if (h < 0) return { filas: [], h: -1 };
    const enc = m[h].map((c) => String(c).trim());
    const out = [];
    for (const r of m.slice(h + 1)) { if (!r.some((c) => String(c).trim() !== "")) continue; const o = {}; enc.forEach((k, i) => { if (k) o[k] = r[i]; }); out.push(o); }
    return { filas: out, h };
  }
  function elegirHoja(nombre) {
    const { filas: f, h } = filasDe(libro.Sheets[nombre]);
    filas = f; $("#cPrev").classList.add("hide"); $("#cOk").classList.add("hide");
    if (h < 0) return msg(`<b>No encontré los encabezados</b> en la hoja "${esc(nombre)}". La planilla necesita una fila con títulos como Región, Comuna y ${seg === "obras" ? "Proyecto" : "Nombre"}. Descarga la plantilla para ver el formato.`);
    if (!filas.length) return msg("La hoja no tiene filas con datos.");
    msg(`Leí <b>${filas.length}</b> filas de la hoja "${esc(nombre)}". Revisando qué cambia…`);
    simular();
  }
  async function simular() {
    let r; try { r = await api(SEG[seg].ruta, { filas, simular: true }); } catch (e) { return msg("No se pudo revisar: " + esc(e.message)); }
    const tot = r.nuevos + r.actualizados;
    msg(tot ? "Revisa el resumen y toca <b>Cargar</b> para grabar." : "No hay nada que cargar: " + (r.errores.length ? "revisa las filas con error." : "todo ya está igual en el mapa."));
    const lista = (arr, f) => arr.length ? `<div class="cList">${arr.map(f).join("")}</div>` : "";
    $("#cPrev").innerHTML = `<div class="cRes">
      <div><span class="num">${r.nuevos}</span><span>${{ fe: "ferreterías nuevas", ind: "empresas nuevas" }[seg] || "obras nuevas"}</span></div>
      <div><span class="num">${r.actualizados}</span><span>se actualizan</span></div>
      <div><span class="num">${r.sinCambio}</span><span>ya están iguales</span></div>
      <div class="${r.errores.length ? "err" : ""}"><span class="num">${r.errores.length}</span><span>filas con error (no se cargan)</span></div></div>
      ${r.errores.length ? `<p class="label" style="margin:10px 0 4px">Filas con error</p>${lista(r.errores.slice(0, 200), (e) => `<div><span class="f">Fila ${e.fila}</span>${esc(e.error)}</div>`)}` : ""}
      ${r.nuevos ? `<p class="label" style="margin:10px 0 4px">Nuevos (primeros ${r.ejemplosNuevos.length})</p>${lista(r.ejemplosNuevos, (e) => `<div><span class="f">Fila ${e.fila}</span><b>${esc(e.nombre)}</b> · ${esc(e.comuna || "")}</div>`)}` : ""}
      ${r.actualizados ? `<p class="label" style="margin:10px 0 4px">Se actualizan (primeros ${r.ejemplosActualizados.length})</p>${lista(r.ejemplosActualizados, (e) => `<div><span class="f">Fila ${e.fila}</span><b>${esc(e.nombre)}</b> · cambia: ${esc(e.campos.map(nombreCampo).join(", "))}</div>`)}` : ""}`;
    $("#cPrev").classList.remove("hide");
    $("#cOk").textContent = `Cargar ${tot} cambio${tot === 1 ? "" : "s"}`;
    $("#cOk").classList.toggle("hide", !tot);
  }
  const NC = { region_id: "región", comuna: "comuna", nombre: "nombre", razon_social: "razón social", estado: "estado", gestion: "gestión", venta_6m: "venta 6 meses", venta_hist: "venta histórica",
    vendedores: "vendedor", cadena: "cadena", direccion: "dirección", telefono: "teléfono", notas: "notas", fuente: "fuente", lat: "ubicación", lng: "ubicación", proyecto: "proyecto",
    constructora: "constructora", mandante: "mandante", etapa: "etapa", tipo: "tipo", financiamiento: "financiamiento", programa: "programa", estado_prospeccion: "prospección",
    cliente_erp: "cliente intranet", presencia: "presencia", fecha_entrega: "entrega",
    rut: "RUT", rubro: "área de negocio", producto: "producto", frecuencia: "frecuencia", web: "sitio web" };
  const nombreCampo = (c) => NC[c] || c;
  async function leerArchivo(file) {
    if (!file) return;
    msg("Leyendo " + esc(file.name) + "…");
    try { await xlsx(); } catch (e) { return msg(esc(e.message)); }
    try { libro = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: false }); } catch { return msg("No pude leer ese archivo. Guárdalo como .xlsx e inténtalo de nuevo."); }
    const hojas = libro.SheetNames;
    // Por defecto, la hoja con más filas que tenga encabezados reconocibles
    let mejor = hojas[0], max = -1;
    for (const h of hojas) { const { filas: f, h: i } = filasDe(libro.Sheets[h]); if (i >= 0 && f.length > max) { max = f.length; mejor = h; } }
    $("#cHojaSel").innerHTML = hojas.map((h) => `<option${h === mejor ? " selected" : ""}>${esc(h)}</option>`).join("");
    $("#cHoja").classList.toggle("hide", hojas.length < 2);
    elegirHoja(mejor);
  }
  $("#cFile").onchange = (e) => leerArchivo(e.target.files[0]);
  $("#cHojaSel").onchange = (e) => elegirHoja(e.target.value);
  const drop = $("#cDrop");
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("on"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("on"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("on"); leerArchivo(e.dataTransfer.files[0]); });
  $("#cCerrar").onclick = () => dlg.close();
  $("#cOk").onclick = async () => {
    const b = $("#cOk"); b.disabled = true; msg("Cargando…");
    try {
      const r = await api(SEG[seg].ruta, { filas, simular: false });
      dlg.close();
      window.dispatchEvent(new CustomEvent("carga-masiva", { detail: { seg, ...r } }));
      const t = `Carga lista: ${r.nuevos} nuevos y ${r.actualizados} actualizados.${r.nuevos ? " Los nuevos se van ubicando en el mapa en unos minutos." : ""}`;
      const el = document.getElementById("toast"); if (el) { el.textContent = t; el.classList.remove("hide"); setTimeout(() => el.classList.add("hide"), 6000); } else alert(t);
    } catch (e) { msg("No se cargó: " + esc(e.message)); }
    b.disabled = false;
  };
  $("#cPlant").onclick = async () => {
    try { await xlsx(); } catch (e) { return msg(esc(e.message)); }
    const s = SEG[seg];
    const ws = XLSX.utils.aoa_to_sheet([s.cols, s.ejemplo]);
    ws["!cols"] = s.cols.map((c) => ({ wch: Math.max(12, c.length + 4) }));
    const ins = XLSX.utils.aoa_to_sheet([["Columna", "Qué poner"], ...s.ayuda]);
    ins["!cols"] = [{ wch: 26 }, { wch: 110 }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, s.hoja); XLSX.utils.book_append_sheet(wb, ins, "Instrucciones");
    XLSX.writeFile(wb, s.archivo);
  };
  window.CargaMasiva = {
    abrir(segmento) {
      seg = segmento; libro = null; filas = [];
      $("#cTit").textContent = SEG[seg].titulo; $("#cFile").value = ""; msg("");
      $("#cPrev").classList.add("hide"); $("#cOk").classList.add("hide"); $("#cHoja").classList.add("hide");
      $("#cAyuda").innerHTML = SEG[seg].ayuda.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join("");
      dlg.showModal();
    },
  };
})();
