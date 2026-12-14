import { Document, Page, Text, View, Image, StyleSheet, pdf } from "@react-pdf/renderer";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { clienteDelReclamo } from "@/lib/reclamo-numero";

// PDF de un reclamo, para la opción "Descargar" del listado de Reclamos. Es el
// resumen que se le manda al cliente: no lleva nada interno (quién lo creó, el
// técnico, el informe técnico o de laboratorio, ni el historial con las notas
// del equipo). Sí lleva las fotos de evidencia con que se registró. Se carga con import() desde la página para no sumar @react-pdf
// al módulo de entrada.

export interface ReclamoPdfDatos {
  id: string;
  numeroTrazabilidad?: string | null;
  clientName?: string | null;
  clientRut?: string | null;
  clientEmail?: string | null;
  clientPhone?: string | null;
  clientAddress?: string | null;
  productName?: string | null;
  productSku?: string | null;
  lote?: string | null;
  motivo?: string | null;
  description?: string | null;
  estado?: string | null;
  vendedorName?: string | null;
  tecnicoName?: string | null;
  informeTecnico?: string | null;
  informeLaboratorio?: string | null;
  resolucionDescripcion?: string | null;
  resolucionUsuarioName?: string | null;
  fechaRegistro?: string | Date | null;
  fechaCierre?: string | Date | null;
  photos?: Array<{ photoUrl: string; description?: string | null }>;
  historial?: Array<{ estadoNuevo: string; userName: string; notas: string | null; createdAt: string }>;
}

const NARANJO = "#fd6301";

const estilos = StyleSheet.create({
  pagina: { padding: 36, fontSize: 10, fontFamily: "Helvetica", color: "#1e293b" },
  encabezado: { borderBottomWidth: 2, borderBottomColor: NARANJO, paddingBottom: 10, marginBottom: 16 },
  marca: { fontSize: 9, color: NARANJO, fontFamily: "Helvetica-Bold", letterSpacing: 1 },
  titulo: { fontSize: 18, fontFamily: "Helvetica-Bold", marginTop: 4 },
  subtitulo: { fontSize: 9, color: "#64748b", marginTop: 2 },
  seccion: { marginBottom: 14 },
  seccionTitulo: { fontSize: 11, fontFamily: "Helvetica-Bold", color: NARANJO, marginBottom: 6 },
  fila: { flexDirection: "row", marginBottom: 3 },
  etiqueta: { width: 120, color: "#64748b" },
  valor: { flex: 1 },
  parrafo: { lineHeight: 1.4 },
  fotos: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  foto: { width: "48.5%", marginBottom: 10 },
  fotoImagen: { width: "100%", height: 200, objectFit: "contain", backgroundColor: "#f1f5f9", borderRadius: 4 },
  fotoPie: { fontSize: 8, color: "#64748b", marginTop: 3 },
  pie: { position: "absolute", bottom: 24, left: 36, right: 36, fontSize: 8, color: "#94a3b8", textAlign: "center" },
});

const fecha = (v?: string | Date | null, patron = "dd MMM yyyy · HH:mm") =>
  v ? format(new Date(v), patron, { locale: es }) : "—";

function Fila({ etiqueta, valor }: { etiqueta: string; valor?: string | null }) {
  if (!valor) return null;
  return (
    <View style={estilos.fila}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <Text style={estilos.valor}>{valor}</Text>
    </View>
  );
}

type Foto = { src: string; description?: string | null };

function ReclamoPdf({ r, etiquetas, fotos }: { r: ReclamoPdfDatos; etiquetas: Etiquetas; fotos: Foto[] }) {
  const informe = r.resolucionDescripcion;
  const cliente = clienteDelReclamo(r);
  return (
    <Document title={`Reclamo ${r.numeroTrazabilidad ? `N° ${r.numeroTrazabilidad} ` : ""}${cliente.nombre}`}>
      <Page size="A4" style={estilos.pagina}>
        <View style={estilos.encabezado}>
          <Text style={estilos.marca}>PINTURAS PANORÁMICA</Text>
          <Text style={estilos.titulo}>Reclamo de Cliente{r.numeroTrazabilidad ? ` N° ${r.numeroTrazabilidad}` : ""}</Text>
          <Text style={estilos.subtitulo}>
            Registrado el {fecha(r.fechaRegistro)} · Estado: {etiquetas.estado(r.estado)}
          </Text>
        </View>

        <View style={estilos.seccion}>
          <Text style={estilos.seccionTitulo}>Cliente</Text>
          <Fila etiqueta="Nombre" valor={cliente.nombre} />
          <Fila etiqueta="RUT" valor={cliente.rut} />
          <Fila etiqueta="Correo" valor={r.clientEmail} />
          <Fila etiqueta="Teléfono" valor={r.clientPhone} />
          <Fila etiqueta="Dirección" valor={r.clientAddress} />
        </View>

        <View style={estilos.seccion}>
          <Text style={estilos.seccionTitulo}>Producto</Text>
          <Fila etiqueta="Producto" valor={r.productName} />
          <Fila etiqueta="SKU" valor={r.productSku} />
          <Fila etiqueta="Lote" valor={r.lote} />
          <Fila etiqueta="Motivo" valor={etiquetas.motivo(r.motivo)} />
        </View>

        <View style={estilos.seccion}>
          <Text style={estilos.seccionTitulo}>Descripción</Text>
          <Text style={estilos.parrafo}>{r.description || "—"}</Text>
        </View>

        {fotos.length > 0 ? (
          <View style={estilos.seccion}>
            <Text style={estilos.seccionTitulo}>Evidencia</Text>
            <View style={estilos.fotos}>
              {fotos.map((f, i) => (
                <View key={i} style={estilos.foto} wrap={false}>
                  <Image src={f.src} style={estilos.fotoImagen} />
                  {f.description ? <Text style={estilos.fotoPie}>{f.description}</Text> : null}
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {informe ? (
          <View style={estilos.seccion}>
            <Text style={estilos.seccionTitulo}>Resolución</Text>
            {r.fechaCierre ? <Fila etiqueta="Cierre" valor={fecha(r.fechaCierre)} /> : null}
            <Text style={estilos.parrafo}>{informe}</Text>
          </View>
        ) : null}

        <Text style={estilos.pie} fixed>
          Documento generado el {fecha(new Date())} · Pinturas Panorámica
        </Text>
      </Page>
    </Document>
  );
}

export interface Etiquetas {
  estado: (v?: string | null) => string;
  motivo: (v?: string | null) => string | null;
}

/**
 * Pasa una foto a JPEG de hasta 1400 px. El generador de PDF solo acepta JPEG y
 * PNG, y así una foto en otro formato (webp, heic convertido) también entra.
 * Si no se puede leer, se omite: mejor el PDF sin esa foto que sin PDF.
 */
function fotoEnJpeg(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const escala = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.naturalWidth * escala);
        canvas.height = Math.round(img.naturalHeight * escala);
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Arma el PDF del reclamo y lo descarga en el navegador. */
export async function descargarReclamoPdf(r: ReclamoPdfDatos, etiquetas: Etiquetas) {
  const fotos: Foto[] = [];
  for (const p of r.photos ?? []) {
    const src = p.photoUrl ? await fotoEnJpeg(p.photoUrl) : null;
    if (src) fotos.push({ src, description: p.description });
  }
  const blob = await pdf(<ReclamoPdf r={r} etiquetas={etiquetas} fotos={fotos} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  // El número lleva "/": en el nombre del archivo va con guiones (01-26-11-26).
  const numero = r.numeroTrazabilidad ? `${r.numeroTrazabilidad.replace(/\//g, "-")}-` : "";
  const nombre = (clienteDelReclamo(r).nombre || "cliente").replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ]+/g, "-").replace(/^-|-$/g, "");
  a.download = `reclamo-${numero}${nombre}-${fecha(r.fechaRegistro, "yyyy-MM-dd")}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Liberar el archivo en el mismo instante cancela la descarga en Safari: se
  // espera, como en las demás descargas de la intranet.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
