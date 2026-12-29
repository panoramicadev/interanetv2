// Planillas Excel con el diseño de las Brand Guidelines de Pinturas Panorámica (29-12-2026).
// Naranjo #FA8003, negro y blanco; texto #1D1D1B, secundario #6B6B6B, bloques #F4F2EF.
// Títulos condensados (Arial Narrow, el sustituto de Helvetica Neue Condensed que trae todo computador); texto en Arial.
// La fila de encabezados conserva los nombres de columna, así la misma planilla se puede volver a subir en "Carga masiva".
(() => {
  const NAR = "FFFA8003", NEG = "FF000000", BLA = "FFFFFFFF", TXT = "FF1D1D1B", GRIS = "FF6B6B6B", BLOQ = "FFF4F2EF", LINEA = "FFE3DDD5";
  const TIT = "Arial Narrow", CUE = "Arial";
  const fill = (c) => ({ type: "pattern", pattern: "solid", fgColor: { argb: c } });
  const cargar = () => window.ExcelJS ? Promise.resolve() : new Promise((ok, mal) => {
    const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";
    s.onload = ok; s.onerror = () => mal(new Error("No se pudo cargar el generador de Excel. Revisa tu conexión.")); document.head.appendChild(s);
  });
  let olaB64 = null;
  async function ola() {
    if (olaB64) return olaB64;
    const b = await (await fetch(BASE + "/ola.png")).blob();
    olaB64 = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.readAsDataURL(b); });
    return olaB64;
  }
  const FMT = { clp: '"$"#,##0;-"$"#,##0;"–"', num: "#,##0", pct: "0%", coord: "0.00000", id: "0" };

  // Encabezado de hoja: banda negra con la ola y el título, franja naranja, subtítulo y bloques de cifras
  function encabezado(wb, ws, nCols, { titulo, subtitulo, detalle, kpis }, imgId) {
    const ult = Math.max(nCols, 6);
    ws.mergeCells(1, 1, 1, ult);
    const t = ws.getCell(1, 1);
    t.value = { richText: [
      { text: "PANORÁMICA\n", font: { name: TIT, size: 10, bold: true, color: { argb: NAR } } },
      { text: titulo.toUpperCase(), font: { name: TIT, size: 20, bold: true, color: { argb: BLA } } } ] };
    t.alignment = { vertical: "middle", horizontal: "left", wrapText: true, indent: 9 };
    for (let c = 1; c <= ult; c++) ws.getCell(1, c).fill = fill(NEG);
    ws.getRow(1).height = 54;
    ws.addImage(imgId, { tl: { col: 0.15, row: 0.12 }, ext: { width: 50, height: 50 }, editAs: "absolute" });
    ws.mergeCells(2, 1, 2, ult); ws.getCell(2, 1).fill = fill(NAR); ws.getRow(2).height = 4;
    ws.mergeCells(3, 1, 3, ult);
    Object.assign(ws.getCell(3, 1), { value: subtitulo, font: { name: CUE, size: 11, bold: true, color: { argb: NAR } }, alignment: { vertical: "middle" } });
    ws.getRow(3).height = 22;
    ws.mergeCells(4, 1, 4, ult);
    Object.assign(ws.getCell(4, 1), { value: detalle || "", font: { name: CUE, size: 9, color: { argb: GRIS } }, alignment: { vertical: "top", wrapText: true } });
    ws.getRow(4).height = detalle && detalle.length > 140 ? 30 : 16;
    // Cifras clave: bloques gris claro con barra naranja a la izquierda
    const ancho = Math.max(1, Math.floor(ult / Math.max(1, (kpis || []).length)));
    (kpis || []).forEach(([valor, etiqueta], i) => {
      const c0 = 1 + i * ancho, c1 = i === kpis.length - 1 ? ult : c0 + ancho - 1;
      if (c1 > c0) ws.mergeCells(5, c0, 5, c1);
      const k = ws.getCell(5, c0);
      k.value = { richText: [ { text: String(valor) + "\n", font: { name: TIT, size: 16, bold: true, color: { argb: NEG } } },
        { text: etiqueta, font: { name: CUE, size: 9, color: { argb: GRIS } } } ] };
      k.alignment = { vertical: "middle", horizontal: "left", wrapText: true, indent: 1 };
      for (let c = c0; c <= c1; c++) { const x = ws.getCell(5, c); x.fill = fill(BLOQ); x.border = { top: { style: "thin", color: { argb: BLA } }, bottom: { style: "thin", color: { argb: BLA } } }; }
      ws.getCell(5, c0).border = { left: { style: "thick", color: { argb: NAR } } };
    });
    ws.getRow(5).height = kpis && kpis.length ? 40 : 4;
    ws.getRow(6).height = 8;
    return 7; // fila de encabezados de la tabla
  }

  // Tabla: encabezado negro con línea naranja, filas alternadas gris claro, formatos de moneda y número
  function tabla(ws, fila0, columnas, filas) {
    const h = ws.getRow(fila0);
    columnas.forEach((c, i) => {
      const x = h.getCell(i + 1);
      x.value = c.h;
      x.font = { name: TIT, size: 11, bold: true, color: { argb: BLA } };
      x.fill = fill(NEG);
      x.alignment = { vertical: "middle", horizontal: c.tipo && c.tipo !== "texto" && c.tipo !== "id" ? "right" : "left", wrapText: true };
      x.border = { bottom: { style: "medium", color: { argb: NAR } } };
      ws.getColumn(i + 1).width = c.w || Math.min(45, Math.max(c.h.length + 3, ...filas.slice(0, 300).map((r) => String(r[c.k] ?? "").length + 2)));
    });
    h.height = 30;
    filas.forEach((r, j) => {
      const row = ws.getRow(fila0 + 1 + j);
      columnas.forEach((c, i) => {
        const x = row.getCell(i + 1);
        let v = r[c.k];
        if (v === "" || v === undefined) v = null;
        if (v != null && ["clp", "num", "pct", "coord", "id"].includes(c.tipo)) { const n = Number(v); v = Number.isFinite(n) ? n : v; }
        x.value = v;
        if (FMT[c.tipo]) x.numFmt = FMT[c.tipo];
        const col = c.color ? c.color(r[c.k], r) : null;
        x.font = { name: CUE, size: 10, color: { argb: col || TXT }, bold: !!(col || c.negrita) };
        x.alignment = { vertical: "top", wrapText: !!c.envolver, horizontal: c.tipo && c.tipo !== "texto" && c.tipo !== "id" ? "right" : "left" };
        if (j % 2 === 1) x.fill = fill(BLOQ);
        x.border = { bottom: { style: "thin", color: { argb: LINEA } } };
      });
    });
    ws.autoFilter = { from: { row: fila0, column: 1 }, to: { row: fila0 + filas.length, column: columnas.length } };
    ws.views = [{ state: "frozen", ySplit: fila0, xSplit: 0, showGridLines: false }];
    ws.pageSetup = { orientation: "landscape", paperSize: 1, fitToPage: true, fitToWidth: 1, fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.2, footer: 0.3 }, printTitlesRow: `${fila0}:${fila0}` };
    ws.headerFooter = { oddFooter: '&L&"Arial,Bold"&8&K000000Pinturas Panorámica&"Arial,Regular"&K6B6B6B · Mapa de Mercado&R&"Arial,Regular"&8Página &P de &N' };
  }

  window.ExcelMarca = {
    FMT,
    /**
     * hojas: [{ nombre, titulo, subtitulo, detalle, kpis:[[valor, etiqueta]], columnas:[{h,k,w,tipo,color,envolver}], filas:[{}] }]
     */
    async descargar({ archivo, hojas }) {
      await cargar();
      const wb = new ExcelJS.Workbook();
      wb.creator = "Pinturas Panorámica"; wb.company = "Pinturas Panorámica"; wb.created = new Date();
      const imgId = wb.addImage({ base64: await ola(), extension: "png" });
      for (const hj of hojas) {
        const ws = wb.addWorksheet(hj.nombre, { properties: { tabColor: { argb: NAR } } });
        const f0 = encabezado(wb, ws, hj.columnas.length, hj, imgId);
        tabla(ws, f0, hj.columnas, hj.filas);
      }
      const buf = await wb.xlsx.writeBuffer();
      const url = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      const a = document.createElement("a"); a.href = url; a.download = archivo; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
    },
    // Colores de estado según la guía (texto en negrita del color de la marca)
    color: { naranjo: NAR, rojo: "FFD6342C", azul: "FF2563EB", verde: "FF0A8A1C", amarillo: "FFB37800", gris: GRIS },
  };
})();
