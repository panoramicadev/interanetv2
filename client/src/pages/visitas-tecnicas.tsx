import { useState, useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "wouter";
import { YearMonthSelector, type YearMonthSelection } from "@/components/dashboard/year-month-selector";
import { gastosDatesFromSelection } from "@/contexts/FilterContext";
import TarjetaKpi from "@/components/dashboard/kpi-simple-card";
import { ICONO_CHIP, ICONO_CHIP_ICONO } from "@/lib/icono-chip";
import { Wrench as WrenchIcon, FlaskConical } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { 
  Plus, 
  FileText, 
  BarChart3, 
  Calendar,
  MapPin,
  User,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  X,
  PackagePlus,
  Camera,
  Building2,
  Edit,
  Trash2,
  Loader2,
  Bell,
  CheckCircle,
  Users,
  Package,
  TrendingUp,
  PenLine,
  Download,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Info,
  Image as ImageIcon
} from "lucide-react";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { SignaturePad } from "@/components/ui/signature-pad";
import { Document, Page, Text, View, StyleSheet, pdf, Image } from '@react-pdf/renderer';
import type { Obra, InsertObra } from "@shared/schema";

// Estilos para el PDF de visita técnica
const pdfStyles = StyleSheet.create({
  page: {
    padding: 30,
    fontFamily: 'Helvetica',
    fontSize: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#2563eb',
    paddingBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e40af',
  },
  subtitle: {
    fontSize: 10,
    color: '#6b7280',
    marginTop: 4,
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    backgroundColor: '#f3f4f6',
    padding: 6,
    marginBottom: 8,
    color: '#374151',
  },
  row: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  label: {
    width: 120,
    fontWeight: 'bold',
    color: '#4b5563',
  },
  value: {
    flex: 1,
    color: '#111827',
  },
  signatureContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 15,
  },
  signatureBox: {
    width: '45%',
    alignItems: 'center',
  },
  signatureLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#374151',
  },
  signatureName: {
    fontSize: 10,
    marginBottom: 5,
    color: '#111827',
  },
  signatureImage: {
    width: 150,
    height: 60,
    border: '1px solid #d1d5db',
  },
  signatureLine: {
    width: 150,
    height: 1,
    backgroundColor: '#9ca3af',
    marginTop: 10,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    textAlign: 'center',
    fontSize: 8,
    color: '#9ca3af',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 10,
  },
  productRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingVertical: 4,
  },
  productName: {
    flex: 2,
  },
  productDetail: {
    flex: 1,
    textAlign: 'center',
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 9,
  },
  badgeSuccess: {
    backgroundColor: '#dcfce7',
    color: '#166534',
  },
  badgeWarning: {
    backgroundColor: '#fef9c3',
    color: '#854d0e',
  },
});

interface VisitaResumen {
  id: string;
  nombreObra: string;
  fechaVisita: string;
  tecnico: string;
  cliente: string;
  estado: 'borrador' | 'completada';
  productosEvaluados: number;
  reclamosTotal: number;
}

interface EstadisticasVisitas {
  totalVisitas: number;
  visitasCompletadas: number;
  visitasBorrador: number;
  aplicacionesCorrectas: number;
  aplicacionesDeficientes: number;
  reclamosPendientes: number;
  promedioProgreso: number;
}

interface EstadisticasMensuales {
  visitasPorMes: Array<{ mes: string; completadas: number; pendientes: number; total: number }>;
  obrasActivas: number;
  totalTecnicos: number;
  productosEvaluadosTotal: number;
  reclamosResueltosUltimoMes: number;
  visitasUltimos30Dias: number;
}

interface Client {
  id: string;
  nokoen: string;
  koen: string;
}

interface Product {
  id: string;
  kopr: string;
  name: string;
  ud02pr: string;
}

interface SelectedProduct {
  productId: string;
  sku: string;
  name: string;
  formato: string;
}

interface ObraWithClient extends Obra {
  clienteNombre?: string;
}

interface NotificacionesReclamos {
  nuevosReclamos: number;
  nuevasResoluciones: number;
  reclamosMasRecientes: { id: string; numeroReclamo: string; clientName: string; createdAt: string }[];
  resolucionesMasRecientes: { id: string; numeroReclamo: string; clientName: string; resolvedAt: string }[];
}

interface ProductoEvaluacion {
  aplicacion?: string;
  tipoSuperficie?: string;
  ambiente?: string;
  condicionesClimaticas?: string;
  dilucion?: string;
  observacionesTecnicas?: string;
  preparacionSuperficie?: string;
  rendimiento?: string;
  adherencia?: string;
  anomalias?: string;
  accionesRecomendadas?: string;
  imagenesUrls?: string[];
}

interface ProductoEvaluado {
  id: string;
  productId?: string;
  sku?: string;
  name?: string;
  productoManual?: string;
  formato?: string;
  color?: string;
  lote?: string;
  porcentajeAvance?: string;
  evaluacion?: ProductoEvaluacion;
}

interface VisitaDetalle {
  id: string;
  nombreObra: string;
  direccionObra: string;
  tecnicoId: string;
  tecnico?: string;
  clienteId?: string;
  cliente?: string;
  clienteManual?: string;
  recepcionistaNombre?: string;
  recepcionistaCargo?: string;
  estado: string;
  aplicacionGeneral?: string;
  tipoSuperficie?: string;
  ambiente?: string;
  condicionesClimaticas?: string;
  dilucion?: string;
  observacionesGenerales?: string;
  comentarios?: string;
  firmaTecnicoNombre?: string;
  firmaTecnicoData?: string;
  firmaRecepcionistaData?: string;
  fechaFirma?: string;
  createdAt?: string;
  productos?: ProductoEvaluado[];
}

// Tipo para evidencias
interface Evidencia {
  id: string;
  urlArchivo: string;
  nombreArchivo?: string;
  descripcion?: string;
  tipoEvidencia?: string;
}

// Componente PDF para la visita técnica - Incluye TODA la información
const VisitaPDFDocument = ({ visita, evidencias = [] }: { visita: VisitaDetalle; evidencias?: Evidencia[] }) => (
  <Document>
    <Page size="A4" style={pdfStyles.page}>
      {/* Header */}
      <View style={pdfStyles.header}>
        <View>
          <Text style={pdfStyles.title}>Informe de Visita Técnica</Text>
          <Text style={pdfStyles.subtitle}>Pinturas Panorámica</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={pdfStyles.subtitle}>
            Fecha: {visita.createdAt ? new Date(visita.createdAt).toLocaleDateString('es-CL') : '-'}
          </Text>
          <Text style={[pdfStyles.badge, visita.estado === 'completada' ? pdfStyles.badgeSuccess : pdfStyles.badgeWarning]}>
            {visita.estado === 'completada' ? 'Completada' : 'Borrador'}
          </Text>
        </View>
      </View>

      {/* Información General */}
      <View style={pdfStyles.section}>
        <Text style={pdfStyles.sectionTitle}>Información General</Text>
        <View style={pdfStyles.row}>
          <Text style={pdfStyles.label}>Nombre Obra:</Text>
          <Text style={pdfStyles.value}>{visita.nombreObra || '-'}</Text>
        </View>
        <View style={pdfStyles.row}>
          <Text style={pdfStyles.label}>Dirección:</Text>
          <Text style={pdfStyles.value}>{visita.direccionObra || '-'}</Text>
        </View>
        <View style={pdfStyles.row}>
          <Text style={pdfStyles.label}>Cliente:</Text>
          <Text style={pdfStyles.value}>{visita.cliente || visita.clienteManual || '-'}</Text>
        </View>
        <View style={pdfStyles.row}>
          <Text style={pdfStyles.label}>Técnico:</Text>
          <Text style={pdfStyles.value}>{visita.tecnico || '-'}</Text>
        </View>
        {visita.recepcionistaNombre && (
          <View style={pdfStyles.row}>
            <Text style={pdfStyles.label}>Recepcionista:</Text>
            <Text style={pdfStyles.value}>{visita.recepcionistaNombre} {visita.recepcionistaCargo ? `(${visita.recepcionistaCargo})` : ''}</Text>
          </View>
        )}
      </View>

      {/* Evaluación General */}
      <View style={pdfStyles.section}>
        <Text style={pdfStyles.sectionTitle}>Evaluación General</Text>
        <View style={pdfStyles.row}>
          <Text style={pdfStyles.label}>Aplicación:</Text>
          <Text style={pdfStyles.value}>{visita.aplicacionGeneral === 'correcta' ? 'Correcta' : visita.aplicacionGeneral === 'deficiente' ? 'Deficiente' : '-'}</Text>
        </View>
        <View style={pdfStyles.row}>
          <Text style={pdfStyles.label}>Tipo Superficie:</Text>
          <Text style={pdfStyles.value}>{visita.tipoSuperficie || '-'}</Text>
        </View>
        <View style={pdfStyles.row}>
          <Text style={pdfStyles.label}>Ambiente:</Text>
          <Text style={pdfStyles.value}>{visita.ambiente === 'interior' ? 'Interior' : visita.ambiente === 'exterior' ? 'Exterior' : '-'}</Text>
        </View>
        <View style={pdfStyles.row}>
          <Text style={pdfStyles.label}>Condiciones Climáticas:</Text>
          <Text style={pdfStyles.value}>{visita.condicionesClimaticas || '-'}</Text>
        </View>
        <View style={pdfStyles.row}>
          <Text style={pdfStyles.label}>Dilución:</Text>
          <Text style={pdfStyles.value}>{visita.dilucion || '-'}</Text>
        </View>
      </View>

      {/* Productos Evaluados */}
      {visita.productos && visita.productos.length > 0 && (
        <View style={pdfStyles.section}>
          <Text style={pdfStyles.sectionTitle}>Productos Evaluados ({visita.productos.length})</Text>
          {visita.productos.map((producto, index) => (
            <View key={producto.id} style={{ marginBottom: 12, paddingBottom: 10, borderBottomWidth: index < (visita.productos?.length || 0) - 1 ? 1 : 0, borderBottomColor: '#e5e7eb' }}>
              <Text style={{ fontWeight: 'bold', fontSize: 11, marginBottom: 4, color: '#1e40af' }}>
                {index + 1}. {producto.name || producto.productoManual || 'Producto sin nombre'}
              </Text>
              <View style={{ marginLeft: 10 }}>
                <View style={pdfStyles.row}>
                  <Text style={pdfStyles.label}>SKU:</Text>
                  <Text style={pdfStyles.value}>{producto.sku || '-'}</Text>
                </View>
                <View style={pdfStyles.row}>
                  <Text style={pdfStyles.label}>Formato:</Text>
                  <Text style={pdfStyles.value}>{producto.formato || '-'}</Text>
                </View>
                {producto.lote && (
                  <View style={pdfStyles.row}>
                    <Text style={pdfStyles.label}>Lote:</Text>
                    <Text style={pdfStyles.value}>{producto.lote}</Text>
                  </View>
                )}
                {producto.color && (
                  <View style={pdfStyles.row}>
                    <Text style={pdfStyles.label}>Color:</Text>
                    <Text style={pdfStyles.value}>{producto.color}</Text>
                  </View>
                )}
                
                {/* Evaluación del producto */}
                {producto.evaluacion && (
                  <View style={{ marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: '#f3f4f6' }}>
                    <Text style={{ fontWeight: 'bold', fontSize: 9, color: '#4b5563', marginBottom: 4 }}>Evaluación Técnica:</Text>
                    {producto.evaluacion.aplicacion && (
                      <View style={pdfStyles.row}>
                        <Text style={pdfStyles.label}>Aplicación:</Text>
                        <Text style={pdfStyles.value}>{producto.evaluacion.aplicacion === 'correcta' ? 'Correcta' : 'Deficiente'}</Text>
                      </View>
                    )}
                    {producto.evaluacion.adherencia && (
                      <View style={pdfStyles.row}>
                        <Text style={pdfStyles.label}>Adherencia:</Text>
                        <Text style={pdfStyles.value}>{producto.evaluacion.adherencia}</Text>
                      </View>
                    )}
                    {producto.evaluacion.tipoSuperficie && (
                      <View style={pdfStyles.row}>
                        <Text style={pdfStyles.label}>Superficie:</Text>
                        <Text style={pdfStyles.value}>{producto.evaluacion.tipoSuperficie}</Text>
                      </View>
                    )}
                    {producto.evaluacion.preparacionSuperficie && (
                      <View style={pdfStyles.row}>
                        <Text style={pdfStyles.label}>Preparación:</Text>
                        <Text style={pdfStyles.value}>{producto.evaluacion.preparacionSuperficie}</Text>
                      </View>
                    )}
                    {producto.evaluacion.rendimiento && (
                      <View style={pdfStyles.row}>
                        <Text style={pdfStyles.label}>Rendimiento:</Text>
                        <Text style={pdfStyles.value}>{producto.evaluacion.rendimiento}</Text>
                      </View>
                    )}
                    {producto.evaluacion.dilucion && (
                      <View style={pdfStyles.row}>
                        <Text style={pdfStyles.label}>Dilución:</Text>
                        <Text style={pdfStyles.value}>{producto.evaluacion.dilucion}</Text>
                      </View>
                    )}
                    {producto.evaluacion.anomalias && (
                      <View style={pdfStyles.row}>
                        <Text style={pdfStyles.label}>Anomalías:</Text>
                        <Text style={pdfStyles.value}>{producto.evaluacion.anomalias}</Text>
                      </View>
                    )}
                    {producto.evaluacion.accionesRecomendadas && (
                      <View style={pdfStyles.row}>
                        <Text style={pdfStyles.label}>Acciones:</Text>
                        <Text style={pdfStyles.value}>{producto.evaluacion.accionesRecomendadas}</Text>
                      </View>
                    )}
                    {producto.evaluacion.observacionesTecnicas && (
                      <View style={{ marginTop: 4 }}>
                        <Text style={{ fontWeight: 'bold', fontSize: 9, color: '#4b5563' }}>Observaciones:</Text>
                        <Text style={{ fontSize: 9, marginTop: 2 }}>{producto.evaluacion.observacionesTecnicas}</Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Observaciones Generales */}
      {(visita.observacionesGenerales || visita.comentarios) && (
        <View style={pdfStyles.section}>
          <Text style={pdfStyles.sectionTitle}>Observaciones Generales</Text>
          {visita.observacionesGenerales && (
            <Text style={{ marginBottom: 8, fontSize: 10 }}>{visita.observacionesGenerales}</Text>
          )}
          {visita.comentarios && (
            <Text style={{ fontSize: 10 }}>{visita.comentarios}</Text>
          )}
        </View>
      )}

      {/* Firmas */}
      {(visita.firmaTecnicoData || visita.firmaRecepcionistaData) && (
        <View style={pdfStyles.signatureContainer}>
          <View style={pdfStyles.signatureBox}>
            <Text style={pdfStyles.signatureLabel}>Técnico</Text>
            {visita.firmaTecnicoNombre && (
              <Text style={pdfStyles.signatureName}>{visita.firmaTecnicoNombre}</Text>
            )}
            {visita.firmaTecnicoData && (
              <Image src={visita.firmaTecnicoData} style={pdfStyles.signatureImage} />
            )}
            {!visita.firmaTecnicoData && <View style={pdfStyles.signatureLine} />}
          </View>
          <View style={pdfStyles.signatureBox}>
            <Text style={pdfStyles.signatureLabel}>Recepcionista</Text>
            {visita.recepcionistaNombre && (
              <Text style={pdfStyles.signatureName}>{visita.recepcionistaNombre}</Text>
            )}
            {visita.firmaRecepcionistaData && (
              <Image src={visita.firmaRecepcionistaData} style={pdfStyles.signatureImage} />
            )}
            {!visita.firmaRecepcionistaData && <View style={pdfStyles.signatureLine} />}
          </View>
        </View>
      )}

      {/* Fecha de firma */}
      {visita.fechaFirma && (
        <View style={{ marginTop: 10, alignItems: 'center' }}>
          <Text style={{ fontSize: 9, color: '#6b7280' }}>
            Firmado el: {new Date(visita.fechaFirma).toLocaleString('es-CL')}
          </Text>
        </View>
      )}

      {/* Footer */}
      <Text style={pdfStyles.footer}>
        Documento generado automáticamente - Pinturas Panorámica © {new Date().getFullYear()}
      </Text>
    </Page>

    {/* Página adicional para fotos generales de la visita */}
    {evidencias && evidencias.length > 0 && (
      <Page size="A4" style={pdfStyles.page}>
        <View style={pdfStyles.header}>
          <View>
            <Text style={pdfStyles.title}>Fotos de la Visita</Text>
            <Text style={pdfStyles.subtitle}>Visita: {visita.nombreObra}</Text>
          </View>
        </View>

        <View style={pdfStyles.section}>
          <Text style={{ fontWeight: 'bold', fontSize: 11, marginBottom: 8, color: '#1e40af' }}>
            Evidencias Fotográficas ({evidencias.length})
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {evidencias.map((evidencia, imgIndex) => (
              <View key={evidencia.id} style={{ marginBottom: 8 }}>
                <Image 
                  src={evidencia.urlArchivo} 
                  style={{ width: 150, height: 150, objectFit: 'cover' }} 
                />
                {evidencia.descripcion && (
                  <Text style={{ fontSize: 8, textAlign: 'center', maxWidth: 150 }}>{evidencia.descripcion}</Text>
                )}
              </View>
            ))}
          </View>
        </View>

        <Text style={pdfStyles.footer}>
          Documento generado automáticamente - Pinturas Panorámica © {new Date().getFullYear()}
        </Text>
      </Page>
    )}

    {/* Página adicional para imágenes de productos si hay alguna */}
    {visita.productos && visita.productos.some(p => p.evaluacion?.imagenesUrls && p.evaluacion.imagenesUrls.length > 0) && (
      <Page size="A4" style={pdfStyles.page}>
        <View style={pdfStyles.header}>
          <View>
            <Text style={pdfStyles.title}>Evidencias de Productos</Text>
            <Text style={pdfStyles.subtitle}>Visita: {visita.nombreObra}</Text>
          </View>
        </View>

        {visita.productos.filter(p => p.evaluacion?.imagenesUrls && p.evaluacion.imagenesUrls.length > 0).map((producto) => (
          <View key={`img-${producto.id}`} style={pdfStyles.section}>
            <Text style={{ fontWeight: 'bold', fontSize: 11, marginBottom: 8, color: '#1e40af' }}>
              {producto.name || producto.productoManual || 'Producto'}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {producto.evaluacion?.imagenesUrls?.map((url, imgIndex) => (
                <Image 
                  key={imgIndex} 
                  src={url} 
                  style={{ width: 150, height: 150, objectFit: 'cover', marginBottom: 8 }} 
                />
              ))}
            </View>
          </View>
        ))}

        <Text style={pdfStyles.footer}>
          Documento generado automáticamente - Pinturas Panorámica © {new Date().getFullYear()}
        </Text>
      </Page>
    )}
  </Document>
);

// ---- Bloques de presentación del modal de detalle ----

/** Sección con título e icono opcional, pensada para leerse bien en móvil */
const DetailSection = ({
  title,
  icon: Icon,
  action,
  children,
}: {
  title: string;
  icon?: any;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <section className="rounded-xl border bg-card shadow-sm">
    <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold sm:text-base">
        {Icon && <Icon className="h-4 w-4 text-primary shrink-0" />}
        <span className="truncate">{title}</span>
      </h3>
      {action}
    </div>
    <div className="p-3 sm:p-4">{children}</div>
  </section>
);

/**
 * En el tema claro `--destructive` es el mismo naranjo que `--primary`, así que
 * "correcta" y "deficiente" se veían idénticas: se fuerzan verde y rojo.
 */
const aplicacionBadgeClass = (aplicacion?: string) =>
  aplicacion === 'correcta'
    ? 'border-transparent bg-green-600 text-white hover:bg-green-600'
    : 'border-transparent bg-red-600 text-white hover:bg-red-600';

/** Par etiqueta / valor. Se apila en móvil y nunca desborda el ancho */
const DetailField = ({
  label,
  value,
  icon: Icon,
  className = "",
}: {
  label: string;
  value: ReactNode;
  icon?: any;
  className?: string;
}) => (
  <div className={`min-w-0 rounded-lg border bg-muted/70 px-2.5 py-2 ${className}`}>
    <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
      {Icon && <Icon className="h-3 w-3 shrink-0" />}
      <span className="truncate">{label}</span>
    </p>
    <div className="mt-0.5 break-words text-sm font-medium leading-snug">{value}</div>
  </div>
);

export default function VisitasTecnicasPage() {
  return <VisitasTecnicasContent />;
}

const TAB_POR_RUTA: Record<string, string> = {
  "/visitas-tecnicas/visitas": "listado",
  "/visitas-tecnicas/obras": "obras",
};
const RUTA_POR_TAB: Record<string, string> = {
  dashboard: "/visitas-tecnicas",
  listado: "/visitas-tecnicas/visitas",
  obras: "/visitas-tecnicas/obras",
};
const TITULO_POR_TAB: Record<string, string> = {
  dashboard: "Visitas Técnicas",
  listado: "Visitas",
  obras: "Obras",
};

/**
 * Contenido reutilizable de Visitas Técnicas.
 * Se usa como página standalone (ruta /visitas-tecnicas, que sigue activa aunque
 * el módulo ya no aparezca en el sidebar) y embebido como pestaña del Panel de
 * Trabajo en el área Construcción (tareas.tsx). Con `embedded` se omiten el
 * contenedor de página y el encabezado, que ya los aporta el panel.
 */
export function VisitasTecnicasContent({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Verificar permisos de acceso
  if (!user || (user.role !== 'admin' && user.role !== 'tecnico_obra' && (user.role !== 'supervisor' && user.role !== 'encargado_area') && user.role !== 'laboratorio' && user.role !== 'jefe_planta')) {
    return (
      <div className="container mx-auto p-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <p className="text-center text-muted-foreground">
            No tiene permisos para acceder a esta página.
          </p>
        </div>
      </div>
    );
  }
  
  // Fuera del Panel de Trabajo la pestaña sale de la ruta: /visitas-tecnicas es el
  // dashboard, /visitas-tecnicas/visitas el listado y /visitas-tecnicas/obras las obras.
  // El técnico de obra las tiene como módulos sueltos en su sidebar (sin la barra de
  // pestañas); el resto de los roles conserva las pestañas, que también navegan.
  const [location, navigate] = useLocation();
  const [tabEmbebido, setTabEmbebido] = useState("dashboard");
  const activeTab = embedded ? tabEmbebido : (TAB_POR_RUTA[location] ?? "dashboard");
  const setActiveTab = (tab: string) =>
    embedded ? setTabEmbebido(tab) : navigate(RUTA_POR_TAB[tab] ?? "/visitas-tecnicas");
  const modulosSueltos = !embedded && user.role === "tecnico_obra";
  const [searchTerm, setSearchTerm] = useState("");
  const [filterEstado, setFilterEstado] = useState<string>("all");
  // Período del dashboard con el mismo selector que usan los vendedores (año / mes / días).
  // Sin elección = histórico completo.
  const [periodoSel, setPeriodoSel] = useState<YearMonthSelection | null>(null);
  const rangoPeriodo = periodoSel ? gastosDatesFromSelection(periodoSel) : null;
  const [showNewVisitModal, setShowNewVisitModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(null);
  // Visor de imágenes (lightbox) del detalle de visita
  const [lightbox, setLightbox] = useState<{ images: string[]; index: number } | null>(null);

  // Teclado del visor: flechas para navegar y Escape solo cierra el visor
  // (en captura, para que el modal de detalle que está detrás no se cierre también).
  const lightboxOpen = !!lightbox;
  useEffect(() => {
    if (!lightboxOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLightbox(null);
        return;
      }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      setLightbox((prev) => {
        if (!prev) return prev;
        const delta = e.key === 'ArrowLeft' ? -1 : 1;
        return { ...prev, index: (prev.index + delta + prev.images.length) % prev.images.length };
      });
    };
    document.addEventListener('keydown', handler, true);
    return () => document.removeEventListener('keydown', handler, true);
  }, [lightboxOpen]);
  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editVisitData, setEditVisitData] = useState<any>(null);
  
  const canEditVisit = user?.role === 'admin' || user?.role === 'tecnico_obra';
  
  // Estados para modal de firma
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [signatureVisitId, setSignatureVisitId] = useState<string | null>(null);
  const [firmaTecnicoNombre, setFirmaTecnicoNombre] = useState("");
  const [firmaTecnicoData, setFirmaTecnicoData] = useState<string | null>(null);
  const [firmaRecepcionistaNombre, setFirmaRecepcionistaNombre] = useState("");
  const [firmaRecepcionistaData, setFirmaRecepcionistaData] = useState<string | null>(null);
  
  // Estados para el flujo de creación de visita
  const [visitStep, setVisitStep] = useState<'basic' | 'products' | 'evaluation' | 'observations'>('basic');
  const [visitData, setVisitData] = useState({
    clienteId: '',
    clienteName: '',
    obraId: '',
    nombreObra: '',
    direccionObra: '',
    recepcionistaNombre: '',
    recepcionistaCargo: '',
    observacionesGenerales: '',
  });
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [customProductName, setCustomProductName] = useState("");
  const [customProductSku, setCustomProductSku] = useState("");
  const [clientSearchTerm, setClientSearchTerm] = useState("");
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const clientDropdownRef = useRef<HTMLDivElement>(null);
  const [productEvaluations, setProductEvaluations] = useState<Record<string, any>>({});
  const [currentProductIndex, setCurrentProductIndex] = useState(0);

  // Estados para gestión de obras
  const [searchObras, setSearchObras] = useState("");
  const [selectedClienteIdObras, setSelectedClienteIdObras] = useState<string>("all");
  const [selectedEstadoObras, setSelectedEstadoObras] = useState<string>("all");
  const [showNewObraDialog, setShowNewObraDialog] = useState(false);
  const [editingObra, setEditingObra] = useState<Obra | null>(null);
  const [showDeleteObraDialog, setShowDeleteObraDialog] = useState(false);
  const [obraToDelete, setObraToDelete] = useState<Obra | null>(null);
  const [clientSearchObras, setClientSearchObras] = useState("");
  const [showClientDropdownObras, setShowClientDropdownObras] = useState(false);
  const [selectedClientNameObras, setSelectedClientNameObras] = useState("");
  const clientDropdownObrasRef = useRef<HTMLDivElement>(null);
  const [formDataObra, setFormDataObra] = useState<Partial<InsertObra>>({
    clienteId: "",
    nombre: "",
    direccion: "",
    descripcion: "",
    estado: "activa",
    fechaInicio: undefined,
    fechaEstimadaFin: undefined,
  });

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (clientDropdownRef.current && !clientDropdownRef.current.contains(event.target as Node)) {
        setShowClientDropdown(false);
      }
    };

    if (showClientDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showClientDropdown]);

  // Close client dropdown for obras when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (clientDropdownObrasRef.current && !clientDropdownObrasRef.current.contains(event.target as Node)) {
        setShowClientDropdownObras(false);
      }
    };

    if (showClientDropdownObras) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showClientDropdownObras]);

  const handleNewVisit = () => {
    setEditingVisitId(null);
    setShowNewVisitModal(true);
    setVisitStep('basic');
    setVisitData({
      clienteId: '',
      clienteName: '',
      obraId: '',
      nombreObra: '',
      direccionObra: '',
      recepcionistaNombre: '',
      recepcionistaCargo: '',
      observacionesGenerales: '',
    });
    setSelectedProducts([]);
    setProductSearchTerm("");
    setClientSearchTerm("");
    setShowClientDropdown(false);
    setProductEvaluations({});
  };

  const handleEditVisit = async (visitaId: string) => {
    try {
      const response = await apiRequest(`/api/visitas-tecnicas/${visitaId}`);
      const visita = await response.json();
      
      setEditingVisitId(visitaId);
      setEditVisitData(visita);
      setShowEditModal(true);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "No se pudo cargar la visita para editar",
        variant: "destructive",
      });
    }
  };
  
  const handleCloseModal = () => {
    setShowNewVisitModal(false);
    setVisitStep('basic');
    setClientSearchTerm("");
    setShowClientDropdown(false);
    setEditingVisitId(null);
  };
  
  // Helper para actualizar los datos de evaluación de un producto
  const updateProductEvaluation = (productId: string, field: string, value: any) => {
    setProductEvaluations(prev => ({
      ...prev,
      [productId]: {
        ...(prev[productId] || {}),
        [field]: value
      }
    }));
  };

  // Query para buscar clientes (AJAX search)
  const { data: clientSearchResults = [], isLoading: searchingClients } = useQuery<Client[]>({
    queryKey: ['/api/clients/search', clientSearchTerm],
    queryFn: async () => {
      if (!clientSearchTerm || clientSearchTerm.length < 3) {
        return [];
      }
      const response = await apiRequest(`/api/clients/search?q=${encodeURIComponent(clientSearchTerm)}`);
      return response.json();
    },
    enabled: showNewVisitModal && clientSearchTerm.length >= 3,
  });

  // Query para obtener obras del cliente seleccionado
  const { data: clientObras = [] } = useQuery<Obra[]>({
    queryKey: ['/api/obras', visitData.clienteId],
    queryFn: async () => {
      if (!visitData.clienteId) return [];
      const response = await apiRequest(`/api/obras?clienteId=${visitData.clienteId}`);
      return response.json();
    },
    enabled: showNewVisitModal && !!visitData.clienteId,
  });

  // Query para obtener la lista de productos
  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['/api/products/list'],
    enabled: showNewVisitModal && visitStep === 'products',
  });

  const filteredProducts = products.filter(p => 
    productSearchTerm === '' ||
    p.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
    p.kopr.toLowerCase().includes(productSearchTerm.toLowerCase())
  );

  const handleProductToggle = (product: Product, checked: boolean) => {
    if (checked) {
      setSelectedProducts(prev => [...prev, {
        productId: product.id,
        sku: product.kopr,
        name: product.name,
        formato: product.ud02pr || 'N/A'
      }]);
    } else {
      setSelectedProducts(prev => prev.filter(p => 
        p.productId !== product.id && p.sku !== product.kopr
      ));
    }
  };

  const handleRemoveProduct = (productId: string) => {
    setSelectedProducts(prev => prev.filter(p => p.productId !== productId));
  };

  const handleAddCustomProduct = () => {
    if (!customProductName.trim()) return;
    
    const customProduct: SelectedProduct = {
      productId: `custom-${Date.now()}`,
      sku: customProductSku.trim() || 'PERSONALIZADO',
      name: customProductName.trim(),
      formato: 'N/A'
    };
    
    setSelectedProducts(prev => [...prev, customProduct]);
    setCustomProductName('');
    setCustomProductSku('');
  };

  const createVisitMutation = useMutation({
    mutationFn: async (data: any) => {
      if (editingVisitId) {
        return await apiRequest(`/api/visitas-tecnicas/${editingVisitId}`, {
          method: 'PUT',
          data: data,
        });
      }
      return await apiRequest('/api/visitas-tecnicas', {
        method: 'POST',
        data: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/visitas-tecnicas/listado'] });
      queryClient.invalidateQueries({ queryKey: ['/api/visitas-tecnicas/estadisticas'] });
      toast({
        title: editingVisitId ? "Visita actualizada" : "Visita creada",
        description: editingVisitId ? "La visita técnica ha sido actualizada correctamente" : "La visita técnica ha sido creada correctamente",
      });
      handleCloseModal();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo guardar la visita",
        variant: "destructive",
      });
    },
  });

  // Mutation para guardar firmas
  const saveSignaturesMutation = useMutation({
    mutationFn: async (data: { 
      visitaId: string; 
      firmaTecnicoNombre: string;
      firmaTecnicoData: string | null;
      firmaRecepcionistaNombre: string;
      firmaRecepcionistaData: string | null;
    }) => {
      return await apiRequest(`/api/visitas-tecnicas/${data.visitaId}/firmas`, {
        method: 'POST',
        data: {
          firmaTecnicoNombre: data.firmaTecnicoNombre,
          firmaTecnicoData: data.firmaTecnicoData,
          firmaRecepcionistaNombre: data.firmaRecepcionistaNombre,
          firmaRecepcionistaData: data.firmaRecepcionistaData,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/visitas-tecnicas/listado'] });
      toast({
        title: "Firmas guardadas",
        description: "La visita ha sido firmada correctamente",
      });
      handleCloseSignatureModal();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudieron guardar las firmas",
        variant: "destructive",
      });
    },
  });

  const handleOpenSignatureModal = (visitaId: string) => {
    setSignatureVisitId(visitaId);
    setFirmaTecnicoNombre("");
    setFirmaTecnicoData(null);
    setFirmaRecepcionistaNombre("");
    setFirmaRecepcionistaData(null);
    setShowSignatureModal(true);
  };

  const handleCloseSignatureModal = () => {
    setShowSignatureModal(false);
    setSignatureVisitId(null);
    setFirmaTecnicoNombre("");
    setFirmaTecnicoData(null);
    setFirmaRecepcionistaNombre("");
    setFirmaRecepcionistaData(null);
  };

  const handleSaveSignatures = () => {
    if (!signatureVisitId) return;
    
    if (!firmaTecnicoNombre.trim()) {
      toast({
        title: "Error",
        description: "Debe ingresar el nombre del técnico",
        variant: "destructive",
      });
      return;
    }
    
    if (!firmaRecepcionistaNombre.trim()) {
      toast({
        title: "Error",
        description: "Debe ingresar el nombre del recepcionista",
        variant: "destructive",
      });
      return;
    }
    
    if (!firmaTecnicoData) {
      toast({
        title: "Error",
        description: "Debe agregar la firma del técnico",
        variant: "destructive",
      });
      return;
    }
    
    if (!firmaRecepcionistaData) {
      toast({
        title: "Error",
        description: "Debe agregar la firma del recepcionista",
        variant: "destructive",
      });
      return;
    }

    saveSignaturesMutation.mutate({
      visitaId: signatureVisitId,
      firmaTecnicoNombre,
      firmaTecnicoData,
      firmaRecepcionistaNombre,
      firmaRecepcionistaData,
    });
  };

  // Función para descargar PDF de visita
  const handleDownloadPDF = async (visitaId: string) => {
    try {
      toast({
        title: "Generando PDF",
        description: "Por favor espere...",
      });

      // Obtener detalles de la visita y evidencias en paralelo
      const [visitaResponse, evidenciasResponse] = await Promise.all([
        apiRequest(`/api/visitas-tecnicas/${visitaId}`),
        fetch(`/api/visitas-tecnicas/${visitaId}/evidencias`, { credentials: 'include' })
      ]);
      
      const visita = await visitaResponse.json();
      let evidencias: Evidencia[] = [];
      if (evidenciasResponse.ok) {
        evidencias = await evidenciasResponse.json();
      }
      
      // Generar PDF con evidencias
      const pdfBlob = await pdf(<VisitaPDFDocument visita={visita} evidencias={evidencias} />).toBlob();
      const url = URL.createObjectURL(pdfBlob);
      
      // Descargar
      const a = document.createElement('a');
      a.href = url;
      a.download = `Visita_Tecnica_${visita.nombreObra.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "PDF descargado",
        description: "El informe se ha descargado correctamente",
      });
    } catch (error: any) {
      console.error('Error al generar PDF:', error);
      toast({
        title: "Error",
        description: "No se pudo generar el PDF",
        variant: "destructive",
      });
    }
  };

  // Query para estadísticas del dashboard
  const { data: estadisticas, isLoading: loadingStats } = useQuery<EstadisticasVisitas>({
    queryKey: ['/api/visitas-tecnicas/estadisticas', rangoPeriodo?.diaDesde ?? 'all', rangoPeriodo?.diaHasta ?? 'all'],
    queryFn: async () => {
      const response = await apiRequest(
        rangoPeriodo
          ? `/api/visitas-tecnicas/estadisticas/all?desde=${rangoPeriodo.diaDesde}&hasta=${rangoPeriodo.diaHasta}`
          : '/api/visitas-tecnicas/estadisticas/all',
      );
      return response.json();
    },
    enabled: activeTab === 'dashboard',
  });

  // Reclamos para el bloque "Reclamos" del dashboard (antes, pestaña Estadísticas de
  // Reclamos). Mismo listado y mismas cuentas que hacía esa pestaña.
  const { data: reclamosDashboard, isLoading: loadingReclamos } = useQuery<Array<{
    estado: string;
    derivadoLaboratorio?: boolean | null;
    fechaRespuestaLaboratorio?: string | null;
    fechaEnvioLaboratorio?: string | null;
    fechaRegistro?: string | null;
  }>>({
    queryKey: ['/api/reclamos-generales'],
    enabled: activeTab === 'dashboard',
  });
  const resumenReclamos = (() => {
    const lista = reclamosDashboard ?? [];
    const dia = 24 * 60 * 60 * 1000;
    // SLA vencido: derivado a laboratorio, sin respuesta y con más de 3 días desde el envío.
    const slaVencido = lista.filter((r) => {
      if (r.estado === 'cerrado' || r.estado === 'resuelto' || !r.derivadoLaboratorio || r.fechaRespuestaLaboratorio) return false;
      const desde = r.fechaEnvioLaboratorio || r.fechaRegistro;
      return !!desde && Math.floor((Date.now() - new Date(desde).getTime()) / dia) > 3;
    }).length;
    return {
      total: lista.length,
      abiertos: lista.filter((r) => r.estado !== 'cerrado' && r.estado !== 'resuelto').length, // 'resuelto' = Cerrado (nov-2026)
      enLaboratorio: lista.filter((r) => r.estado === 'en_laboratorio').length,
      slaVencido,
    };
  })();
  const cifraReclamos = (v: number) => (loadingReclamos ? "…" : String(v));

  // Query para estadísticas mensuales (gráfico de barras)
  const { data: estadisticasMensuales, isLoading: loadingMensual } = useQuery<EstadisticasMensuales>({
    queryKey: ['/api/visitas-tecnicas/estadisticas-mensuales'],
    queryFn: async () => {
      const response = await apiRequest('/api/visitas-tecnicas/estadisticas-mensuales');
      return response.json();
    },
    enabled: activeTab === 'dashboard',
  });

  // Query para notificaciones de reclamos (últimas 24 horas)
  const { data: notificaciones } = useQuery<NotificacionesReclamos>({
    queryKey: ['/api/reclamos-generales/notificaciones'],
    queryFn: async () => {
      const response = await apiRequest('/api/reclamos-generales/notificaciones');
      return response.json();
    },
    refetchInterval: 60000,
  });

  // Query para listado de visitas
  const { data: visitas, isLoading: loadingVisitas } = useQuery<VisitaResumen[]>({
    queryKey: ['/api/visitas-tecnicas/listado', searchTerm, filterEstado],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (filterEstado && filterEstado !== 'all') params.append('estado', filterEstado);
      
      const queryString = params.toString();
      const url = `/api/visitas-tecnicas/listado${queryString ? `?${queryString}` : ''}`;
      
      const response = await apiRequest(url);
      return response.json();
    },
    enabled: activeTab === 'listado',
  });

  // Query para obtener detalles completos de una visita
  const { data: visitaDetalle, isLoading: loadingDetalle } = useQuery<any>({
    queryKey: ['/api/visitas-tecnicas', selectedVisitId],
    queryFn: async () => {
      if (!selectedVisitId) return null;
      const response = await apiRequest(`/api/visitas-tecnicas/${selectedVisitId}`);
      return response.json();
    },
    enabled: !!selectedVisitId && showDetailModal,
  });

  // Query para obtener evidencias/fotos de una visita (para el modal de detalle)
  const { data: visitaEvidencias = [] } = useQuery<any[]>({
    queryKey: ['/api/visitas-tecnicas', selectedVisitId, 'evidencias'],
    queryFn: async () => {
      if (!selectedVisitId) return [];
      const response = await fetch(`/api/visitas-tecnicas/${selectedVisitId}/evidencias`, { credentials: 'include' });
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!selectedVisitId && showDetailModal,
  });

  // Queries y mutations para obras
  const { data: obrasData = [], isLoading: loadingObras } = useQuery<ObraWithClient[]>({
    queryKey: ['/api/obras', selectedClienteIdObras],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedClienteIdObras && selectedClienteIdObras !== 'all') {
        params.append('clienteId', selectedClienteIdObras);
      }
      const queryString = params.toString();
      const url = `/api/obras${queryString ? `?${queryString}` : ''}`;
      const response = await apiRequest(url);
      const obrasData = await response.json();
      
      const clientsResponse = await apiRequest('/api/clients/simple');
      const clients = await clientsResponse.json();
      
      return obrasData.map((obra: Obra) => {
        const client = clients.find((c: Client) => c.id === obra.clienteId);
        return {
          ...obra,
          clienteNombre: client?.nokoen || 'Cliente no encontrado'
        };
      });
    },
    enabled: activeTab === 'obras',
  });

  const { data: clientsForObras = [] } = useQuery<Client[]>({
    queryKey: ['/api/clients/search', clientSearchObras],
    queryFn: async () => {
      if (!clientSearchObras || clientSearchObras.length < 3) {
        return [];
      }
      const response = await apiRequest(`/api/clients/search?q=${encodeURIComponent(clientSearchObras)}`);
      return response.json();
    },
    enabled: activeTab === 'obras' && clientSearchObras.length >= 3,
  });

  const createObraMutation = useMutation({
    mutationFn: async (data: InsertObra) => {
      const response = await apiRequest('/api/obras', {
        method: 'POST',
        data,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/obras'] });
      handleCloseObraDialog();
      toast({
        title: "Obra creada",
        description: "La obra se ha creado exitosamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo crear la obra",
        variant: "destructive"
      });
    }
  });

  const updateObraMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertObra> }) => {
      const response = await apiRequest(`/api/obras/${id}`, {
        method: 'PUT',
        data,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/obras'] });
      handleCloseObraDialog();
      toast({
        title: "Obra actualizada",
        description: "La obra se ha actualizado exitosamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar la obra",
        variant: "destructive"
      });
    }
  });

  const deleteObraMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest(`/api/obras/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/obras'] });
      setShowDeleteObraDialog(false);
      setObraToDelete(null);
      toast({
        title: "Obra eliminada",
        description: "La obra se ha eliminado exitosamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo eliminar la obra",
        variant: "destructive"
      });
    }
  });

  const formatDate = (dateString: string) => {
    // Las columnas `date` llegan como 'YYYY-MM-DD' y se parsean como UTC:
    // sin el mediodía se mostrarían un día antes en Chile (UTC-4).
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateString) ? `${dateString}T12:00:00` : dateString;
    return new Date(normalized).toLocaleDateString('es-CL', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'completada':
        return <Badge variant="default" className="bg-green-500"><CheckCircle2 className="w-3 h-3 mr-1" />Completada</Badge>;
      case 'borrador':
        return <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />Borrador</Badge>;
      default:
        return <Badge variant="secondary">{estado}</Badge>;
    }
  };

  const estadoObraBadgeVariant = (estado: string) => {
    switch (estado) {
      case "activa":
        return "default";
      case "completada":
        return "secondary";
      case "cancelada":
        return "destructive";
      default:
        return "outline";
    }
  };

  // Handlers para obras
  const handleOpenNewObraDialog = () => {
    setEditingObra(null);
    setFormDataObra({
      clienteId: "",
      nombre: "",
      direccion: "",
      descripcion: "",
      estado: "activa",
      fechaInicio: undefined,
      fechaEstimadaFin: undefined,
    });
    setShowNewObraDialog(true);
  };

  const handleOpenEditObraDialog = (obra: Obra) => {
    setEditingObra(obra);
    setFormDataObra({
      clienteId: obra.clienteId,
      nombre: obra.nombre,
      direccion: obra.direccion,
      descripcion: obra.descripcion || "",
      estado: obra.estado,
      fechaInicio: obra.fechaInicio || undefined,
      fechaEstimadaFin: obra.fechaEstimadaFin || undefined,
    });
    
    // Set the selected client name for display
    const selectedClient = clientsForObras.find(c => c.id === obra.clienteId);
    if (selectedClient) {
      setSelectedClientNameObras(selectedClient.nokoen);
    }
    
    setShowNewObraDialog(true);
  };

  const handleCloseObraDialog = () => {
    setShowNewObraDialog(false);
    setEditingObra(null);
    setClientSearchObras("");
    setShowClientDropdownObras(false);
    setSelectedClientNameObras("");
    setFormDataObra({
      clienteId: "",
      nombre: "",
      direccion: "",
      descripcion: "",
      estado: "activa",
      fechaInicio: undefined,
      fechaEstimadaFin: undefined,
    });
  };

  const handleSubmitObra = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formDataObra.clienteId) {
      toast({
        title: "Error",
        description: "Debes seleccionar un cliente",
        variant: "destructive"
      });
      return;
    }
    
    if (!formDataObra.nombre) {
      toast({
        title: "Error",
        description: "El nombre de la obra es requerido",
        variant: "destructive"
      });
      return;
    }
    
    if (!formDataObra.direccion) {
      toast({
        title: "Error",
        description: "La dirección es requerida",
        variant: "destructive"
      });
      return;
    }

    const submitData: InsertObra = {
      clienteId: formDataObra.clienteId,
      nombre: formDataObra.nombre,
      direccion: formDataObra.direccion,
      descripcion: formDataObra.descripcion,
      estado: formDataObra.estado || "activa",
      fechaInicio: formDataObra.fechaInicio,
      fechaEstimadaFin: formDataObra.fechaEstimadaFin,
    };

    if (editingObra) {
      updateObraMutation.mutate({ id: editingObra.id, data: submitData });
    } else {
      createObraMutation.mutate(submitData);
    }
  };

  const handleDeleteObraClick = (obra: Obra) => {
    setObraToDelete(obra);
    setShowDeleteObraDialog(true);
  };

  const handleConfirmDeleteObra = () => {
    if (obraToDelete) {
      deleteObraMutation.mutate(obraToDelete.id);
    }
  };

  // Filter obras
  const filteredObras = obrasData.filter((obra) => {
    const matchesSearch = 
      searchObras === "" ||
      obra.nombre.toLowerCase().includes(searchObras.toLowerCase()) ||
      obra.direccion.toLowerCase().includes(searchObras.toLowerCase()) ||
      (obra.clienteNombre && obra.clienteNombre.toLowerCase().includes(searchObras.toLowerCase()));
    
    const matchesCliente = 
      selectedClienteIdObras === "all" || obra.clienteId === selectedClienteIdObras;
    
    const matchesEstado = 
      selectedEstadoObras === "all" || obra.estado === selectedEstadoObras;

    return matchesSearch && matchesCliente && matchesEstado;
  });

  const BOTON_CTA =
    "w-full justify-start rounded-2xl bg-gradient-to-r from-[#fd6301] to-[#fd6301] hover:from-[#e35400] hover:to-[#e35400] text-white shadow-md shadow-orange-500/25 transition-all";
  const BOTON_SECUNDARIO =
    "w-full justify-start rounded-2xl border-slate-200 dark:border-slate-700 hover:border-orange-200 hover:text-[#fd6301]";
  const PANEL = "rounded-2xl border border-slate-200/70 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900";
  const cargando = (valor: number | undefined) => (loadingStats ? "…" : String(valor ?? 0));

  const DashboardContent = () => (
    <div className="space-y-6">
      {/* Acciones Rápidas - Primero en móvil */}
      <Card className={`lg:hidden ${PANEL}`}>
        <CardContent className="space-y-3 p-4">
          <Button className={BOTON_CTA} onClick={handleNewVisit} data-testid="button-nueva-visita">
            <Plus className="w-4 h-4 mr-2" />
            Nueva Visita Técnica
          </Button>
          <Button variant="outline" className={BOTON_SECUNDARIO} data-testid="button-exportar-reportes">
            <FileText className="w-4 h-4 mr-2" />
            Exportar Reportes
          </Button>
        </CardContent>
      </Card>

      {/* Indicadores principales: misma tarjeta que el resto de los dashboards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <TarjetaKpi
          titulo="Total Visitas"
          valor={cargando(estadisticas?.totalVisitas)}
          icono={Calendar}
          variacionEtiqueta={loadingStats ? "…" : `${estadisticas?.visitasCompletadas ?? 0} completadas`}
          testId="stat-total-visitas"
        />
        <TarjetaKpi
          titulo="Aplicaciones Correctas"
          valor={cargando(estadisticas?.aplicacionesCorrectas)}
          icono={CheckCircle2}
          variacionEtiqueta="Productos aplicados correctamente"
          testId="stat-aplicaciones-correctas"
        />
        <TarjetaKpi
          titulo="Aplicaciones Deficientes"
          valor={cargando(estadisticas?.aplicacionesDeficientes)}
          icono={AlertTriangle}
          variacionEtiqueta="Requieren atención técnica"
          testId="stat-aplicaciones-deficientes"
        />
        <TarjetaKpi
          titulo="Reclamos Pendientes"
          valor={cargando(estadisticas?.reclamosPendientes)}
          icono={AlertTriangle}
          variacionEtiqueta="Requieren seguimiento"
          testId="stat-reclamos-pendientes"
        />
      </div>

      {/* Reclamos (venía de la pestaña Estadísticas del módulo Reclamos) */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Reclamos</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <TarjetaKpi titulo="Total Reclamos" valor={cifraReclamos(resumenReclamos.total)} icono={AlertTriangle} testId="stat-reclamos-total" />
          <TarjetaKpi titulo="Abiertos" valor={cifraReclamos(resumenReclamos.abiertos)} icono={Clock} testId="stat-reclamos-abiertos" />
          <TarjetaKpi titulo="En Laboratorio" valor={cifraReclamos(resumenReclamos.enLaboratorio)} icono={FlaskConical} testId="stat-reclamos-laboratorio" />
          <TarjetaKpi
            titulo="SLA Vencido"
            valor={cifraReclamos(resumenReclamos.slaVencido)}
            icono={AlertTriangle}
            variacionEtiqueta="Más de 3 días sin respuesta de laboratorio"
            testId="stat-reclamos-sla"
          />
        </div>
      </div>

      {/* Gráfico de barras y progreso */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className={PANEL}>
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-slate-800 dark:text-slate-100">
              <div className={ICONO_CHIP}>
                <BarChart3 className={ICONO_CHIP_ICONO} />
              </div>
              Visitas por Mes
            </CardTitle>
            <CardDescription>
              Visitas completadas vs pendientes (últimos 6 meses)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingMensual ? (
              <div className="h-64 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#fd6301]" />
              </div>
            ) : estadisticasMensuales?.visitasPorMes && estadisticasMensuales.visitasPorMes.length > 0 ? (
              <div className="h-64">
                <Bar
                  data={{
                    labels: estadisticasMensuales.visitasPorMes.map(m => m.mes),
                    datasets: [
                      {
                        label: 'Completadas',
                        data: estadisticasMensuales.visitasPorMes.map(m => m.completadas),
                        backgroundColor: '#fd6301',
                        borderRadius: 6,
                      },
                      {
                        label: 'Pendientes',
                        data: estadisticasMensuales.visitasPorMes.map(m => m.pendientes),
                        backgroundColor: '#94a3b8',
                        borderRadius: 6,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'top' as const,
                        labels: { usePointStyle: true, boxWidth: 8, color: 'rgba(100,116,139,0.9)' },
                      },
                    },
                    scales: {
                      x: {
                        stacked: false,
                        grid: { display: false },
                        border: { display: false },
                        ticks: { color: 'rgba(100,116,139,0.9)' },
                      },
                      y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(148,163,184,0.16)' },
                        border: { display: false },
                        ticks: { stepSize: 1, color: 'rgba(100,116,139,0.9)' },
                      },
                    },
                  }}
                  data-testid="chart-visitas-mensuales"
                />
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-400">
                Sin datos de visitas
              </div>
            )}
          </CardContent>
        </Card>

        <Card className={PANEL}>
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-slate-800 dark:text-slate-100">
              <div className={ICONO_CHIP}>
                <Building2 className={ICONO_CHIP_ICONO} />
              </div>
              Progreso Promedio
            </CardTitle>
            <CardDescription>
              Porcentaje promedio de avance en obras visitadas
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <div className="text-3xl font-bold mb-2 text-gray-900 dark:text-white" data-testid="stat-progreso-promedio">
                {loadingStats ? "…" : `${estadisticas?.promedioProgreso ?? 0}%`}
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-[#fd6301] to-[#e35400] h-3 rounded-full transition-all"
                  style={{ width: `${Math.min(estadisticas?.promedioProgreso ?? 0, 100)}%` }}
                ></div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200/70 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-500 dark:text-gray-400">Reclamos Resueltos (último mes)</span>
                <span className="font-semibold text-[#fd6301]" data-testid="stat-reclamos-resueltos">
                  {loadingMensual ? "…" : estadisticasMensuales?.reclamosResueltosUltimoMes ?? 0}
                </span>
              </div>
            </div>

            <div className="hidden lg:block space-y-3 pt-4 border-t border-slate-200/70 dark:border-slate-800">
              <Button className={BOTON_CTA} onClick={handleNewVisit} data-testid="button-nueva-visita-desktop">
                <Plus className="w-4 h-4 mr-2" />
                Nueva Visita Técnica
              </Button>
              <Button variant="outline" className={BOTON_SECUNDARIO} data-testid="button-exportar-reportes-desktop">
                <FileText className="w-4 h-4 mr-2" />
                Exportar Reportes
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const ListadoContent = () => (
    <div className="space-y-6">
      {/* Encabezado del listado */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className={ICONO_CHIP}>
            <FileText className={ICONO_CHIP_ICONO} />
          </div>
          <div className="min-w-0">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Listado de Visitas</h2>
            <p className="hidden sm:block text-muted-foreground">Gestiona y revisa todas las visitas técnicas</p>
          </div>
        </div>
        <Button onClick={handleNewVisit} className={`${BOTON_CTA} w-full sm:w-auto justify-center h-10 px-4 font-semibold`} data-testid="button-crear-visita">
          <Plus className="w-4 h-4 mr-2" />
          Nueva Visita
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#fd6301] h-4 w-4" />
          <Input
            placeholder="Buscar por nombre de obra..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-11 rounded-2xl border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm focus-visible:border-[#fd6301] focus-visible:ring-orange-500/20"
            data-testid="input-search-obra"
          />
        </div>
        <Select value={filterEstado} onValueChange={setFilterEstado}>
          <SelectTrigger className="w-full sm:w-52 h-11 rounded-2xl border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm font-semibold text-sm text-slate-700 dark:text-slate-200 hover:border-orange-200 focus:ring-orange-500/20" data-testid="select-filter-estado">
            <SelectValue placeholder="Filtrar por estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="borrador">Borrador</SelectItem>
            <SelectItem value="completada">Completadas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Lista de visitas. Sin brillo: los botones naranjos se repiten fila por fila. */}
      <div className="space-y-3" data-sin-brillo>
        {loadingVisitas ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className={`animate-pulse ${PANEL}`}>
                <CardContent className="p-6">
                  <div className="h-6 bg-gray-200 rounded mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : visitas && visitas.length > 0 ? (
          visitas.map((visita) => (
            <Card key={visita.id} className={`${PANEL} hover:border-orange-200 hover:shadow-md transition-all`} data-testid={`card-visita-${visita.id}`}>
              <CardContent className="p-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-base text-slate-800 dark:text-slate-100 truncate" data-testid={`text-obra-${visita.id}`}>
                        {visita.nombreObra}
                      </h3>
                      {getEstadoBadge(visita.estado)}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mb-2">
                      <span className="inline-flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                        <Calendar className="w-3.5 h-3.5 text-[#fd6301]" />
                        <span data-testid={`text-fecha-${visita.id}`}>
                          {new Date(visita.fechaVisita).toLocaleDateString('es-CL')}
                        </span>
                      </span>
                      {/* Sin el técnico (pedido oct-2026: casi siempre decía "Sin asignar") y la
                          empresa sin el RUT de adelante y completa, sin recortar. */}
                      <span className="inline-flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                        <Building2 className="w-3.5 h-3.5 text-[#fd6301] flex-shrink-0" />
                        <span data-testid={`text-cliente-${visita.id}`}>
                          {(visita.cliente || "").replace(/^[\d.]+-[\dkK]\s*-\s*/, "")}
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge variant="secondary" className="font-normal rounded-full bg-orange-50 text-[#fd6301] dark:bg-orange-950/30 border-0" data-testid={`text-productos-${visita.id}`}>
                        <Package className="w-3 h-3 mr-1" />
                        {visita.productosEvaluados} productos
                      </Badge>
                      {visita.reclamosTotal > 0 && (
                        <Badge variant="destructive" className="font-normal" data-testid={`text-reclamos-${visita.id}`}>
                          {visita.reclamosTotal} reclamos
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap lg:flex-nowrap gap-2">
                    <Button
                      size="sm"
                      className="rounded-2xl bg-[#fd6301] hover:bg-[#e35400] text-white shadow-sm shadow-[#fd6301]/25"
                      onClick={() => handleOpenSignatureModal(visita.id)}
                      data-testid={`button-firmar-${visita.id}`}
                    >
                      <PenLine className="w-4 h-4 mr-1" />
                      Firmar
                    </Button>
                    {canEditVisit && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-2xl border-slate-200 dark:border-slate-700 hover:border-orange-200 hover:text-[#fd6301]"
                        onClick={() => handleEditVisit(visita.id)}
                        data-testid={`button-editar-${visita.id}`}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Editar
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-2xl hover:bg-orange-50 hover:text-[#fd6301] dark:hover:bg-orange-950/30"
                      onClick={() => {
                        setSelectedVisitId(visita.id);
                        setShowDetailModal(true);
                      }}
                      data-testid={`button-ver-${visita.id}`}
                    >
                      Ver Detalle
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-2xl hover:bg-orange-50 hover:text-[#fd6301] dark:hover:bg-orange-950/30"
                      onClick={() => handleDownloadPDF(visita.id)}
                      data-testid={`button-pdf-${visita.id}`}
                    >
                      <Download className="w-4 h-4 mr-1" />
                      PDF
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className={PANEL}>
            <CardContent className="p-8 text-center">
              <div className={`${ICONO_CHIP} inline-flex mb-4`}>
                <MapPin className={ICONO_CHIP_ICONO} />
              </div>
              <h3 className="text-lg font-medium mb-2">No hay visitas técnicas</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm || filterEstado !== 'all' 
                  ? 'No se encontraron visitas que coincidan con los filtros aplicados.'
                  : 'Comienza creando tu primera visita técnica.'
                }
              </p>
              <Button onClick={handleNewVisit} className={`${BOTON_CTA} w-auto justify-center`} data-testid="button-primera-visita">
                <Plus className="w-4 h-4 mr-2" />
                Nueva Visita Técnica
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );

  return (
    <div className={embedded ? "" : "min-h-screen bg-background"}>
      <div className={embedded ? "space-y-6" : "container mx-auto p-6 space-y-6"}>
        {/* Header principal — embebido en el Panel de Trabajo lo aporta el panel. En el
            módulo suelto "Visitas" del técnico tampoco va: el listado trae su propio
            encabezado y los dos seguidos repetían lo mismo. */}
        {!embedded && !(modulosSueltos && activeTab === "listado") && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className={ICONO_CHIP}>
                <WrenchIcon className={ICONO_CHIP_ICONO} />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100">
                  {modulosSueltos ? (TITULO_POR_TAB[activeTab] ?? "Visitas Técnicas") : "Visitas Técnicas"}
                </h1>
                <p className="hidden sm:block text-muted-foreground">
                  Sistema de inspecciones técnicas para evaluación de productos
                </p>
              </div>
            </div>

            {/* Selector de período: mismo lugar y mismo control que el panel del vendedor.
                Solo filtra el dashboard, así que solo se muestra ahí. */}
            {activeTab === "dashboard" && (
              <YearMonthSelector value={periodoSel} onChange={setPeriodoSel} placeholder="Histórico (Todo)" />
            )}
          </div>
        )}

        {/* Banner sutil de notificaciones */}
        {notificaciones && (notificaciones.nuevosReclamos > 0 || notificaciones.nuevasResoluciones > 0) && (
          <div className="flex flex-wrap items-center gap-3 p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg text-sm">
            <Bell className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
            <div className="flex flex-wrap items-center gap-3">
              {notificaciones.nuevosReclamos > 0 && (
                <span className="flex items-center gap-1.5 text-blue-700 dark:text-blue-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span className="font-medium">{notificaciones.nuevosReclamos}</span>
                  <span>nuevo{notificaciones.nuevosReclamos !== 1 ? 's' : ''} reclamo{notificaciones.nuevosReclamos !== 1 ? 's' : ''}</span>
                </span>
              )}
              {notificaciones.nuevosReclamos > 0 && notificaciones.nuevasResoluciones > 0 && (
                <span className="text-blue-400 dark:text-blue-600">|</span>
              )}
              {notificaciones.nuevasResoluciones > 0 && (
                <span className="flex items-center gap-1.5 text-green-700 dark:text-green-300">
                  <CheckCircle className="h-3.5 w-3.5" />
                  <span className="font-medium">{notificaciones.nuevasResoluciones}</span>
                  <span>resolu{notificaciones.nuevasResoluciones !== 1 ? 'ciones' : 'ción'}</span>
                </span>
              )}
              <span className="text-blue-500 dark:text-blue-400 text-xs">(últimas 24h)</span>
            </div>
          </div>
        )}

        {/* Tabs principales */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className={modulosSueltos ? "hidden" : "grid w-full grid-cols-3"}>
            <TabsTrigger value="dashboard" data-testid="tab-dashboard">
              <BarChart3 className="w-4 h-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="listado" data-testid="tab-listado">
              <FileText className="w-4 h-4 mr-2" />
              Visitas
            </TabsTrigger>
            <TabsTrigger value="obras" data-testid="tab-obras">
              <Building2 className="w-4 h-4 mr-2" />
              Obras
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-6">
            <DashboardContent />
          </TabsContent>

          <TabsContent value="listado" className="mt-6">
            <ListadoContent />
          </TabsContent>

          <TabsContent value="obras" className="mt-6">
            <div className="space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold">Gestión de Obras</h2>
                  <p className="text-muted-foreground">
                    Administra proyectos y obras asignadas a clientes
                  </p>
                </div>
                <Button onClick={handleOpenNewObraDialog} data-testid="button-nueva-obra">
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Obra
                </Button>
              </div>

              {/* Filters */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Filtros</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Search */}
                    <div className="space-y-2">
                      <Label>Buscar</Label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Buscar por nombre, dirección o cliente..."
                          value={searchObras}
                          onChange={(e) => setSearchObras(e.target.value)}
                          className="pl-10"
                          data-testid="input-search-obras"
                        />
                      </div>
                    </div>

                    {/* Cliente filter */}
                    <div className="space-y-2">
                      <Label>Cliente</Label>
                      <Select value={selectedClienteIdObras} onValueChange={setSelectedClienteIdObras}>
                        <SelectTrigger data-testid="select-cliente-filter">
                          <SelectValue placeholder="Todos los clientes" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos los clientes</SelectItem>
                          {clientsForObras.map((client) => (
                            <SelectItem key={client.id} value={client.id}>
                              {client.nokoen}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Estado filter */}
                    <div className="space-y-2">
                      <Label>Estado</Label>
                      <Select value={selectedEstadoObras} onValueChange={setSelectedEstadoObras}>
                        <SelectTrigger data-testid="select-estado-filter">
                          <SelectValue placeholder="Todos los estados" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos los estados</SelectItem>
                          <SelectItem value="activa">Activa</SelectItem>
                          <SelectItem value="completada">Completada</SelectItem>
                          <SelectItem value="cancelada">Cancelada</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Clear filters */}
                  {(searchObras || selectedClienteIdObras !== "all" || selectedEstadoObras !== "all") && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchObras("");
                        setSelectedClienteIdObras("all");
                        setSelectedEstadoObras("all");
                      }}
                      data-testid="button-clear-filters"
                    >
                      <X className="w-4 h-4 mr-2" />
                      Limpiar filtros
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Obras table */}
              <Card>
                <CardContent className="p-0">
                  {loadingObras ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : filteredObras.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No hay obras</h3>
                      <p className="text-muted-foreground mb-4">
                        {searchObras || selectedClienteIdObras !== "all" || selectedEstadoObras !== "all"
                          ? "No se encontraron obras con los filtros aplicados."
                          : "Comienza creando tu primera obra."}
                      </p>
                      <Button onClick={handleOpenNewObraDialog} data-testid="button-primera-obra">
                        <Plus className="w-4 h-4 mr-2" />
                        Nueva Obra
                      </Button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Nombre</TableHead>
                            <TableHead>Cliente</TableHead>
                            <TableHead>Dirección</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead>Fecha Inicio</TableHead>
                            <TableHead>Fecha Fin Estimada</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredObras.map((obra) => (
                            <TableRow key={obra.id} data-testid={`row-obra-${obra.id}`}>
                              <TableCell className="font-medium">{obra.nombre}</TableCell>
                              <TableCell>{obra.clienteNombre}</TableCell>
                              <TableCell className="max-w-xs truncate">{obra.direccion}</TableCell>
                              <TableCell>
                                <Badge variant={estadoObraBadgeVariant(obra.estado)} data-testid={`badge-estado-${obra.id}`}>
                                  {obra.estado}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {obra.fechaInicio ? new Date(obra.fechaInicio).toLocaleDateString('es-CL') : '-'}
                              </TableCell>
                              <TableCell>
                                {obra.fechaEstimadaFin ? new Date(obra.fechaEstimadaFin).toLocaleDateString('es-CL') : '-'}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleOpenEditObraDialog(obra)}
                                    data-testid={`button-edit-${obra.id}`}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleDeleteObraClick(obra)}
                                    data-testid={`button-delete-${obra.id}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="reportes" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Reportes Consolidados</CardTitle>
                <CardDescription>
                  Genera reportes detallados de visitas técnicas y análisis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium mb-2">Módulo en desarrollo</h3>
                  <p className="text-muted-foreground">
                    Los reportes consolidados estarán disponibles próximamente
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal para nueva visita técnica - Paso 1: Datos básicos */}
      {visitStep === 'basic' && (
        <Dialog open={showNewVisitModal} onOpenChange={handleCloseModal}>
          <DialogContent
            /* z-[70]: el sidebar es fixed z-[60] y tapaba el modal */
            overlayClassName="z-[70]"
            className="z-[70] w-screen h-screen max-w-none max-h-none overflow-y-auto m-0 rounded-none"
          >
            <DialogHeader>
              <DialogTitle className="text-base sm:text-lg">Nueva Visita Técnica - Datos Básicos</DialogTitle>
              <DialogDescription className="text-sm">
                Paso 1 de 3: Información general de la visita
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="space-y-2 relative" ref={clientDropdownRef}>
                <label className="text-sm font-medium">Cliente *</label>
                <div className="relative">
                  <Input
                    placeholder="Escribe para buscar cliente..."
                    value={visitData.clienteName || clientSearchTerm}
                    onChange={(e) => {
                      const value = e.target.value;
                      setClientSearchTerm(value);
                      setShowClientDropdown(true);
                      if (!value) {
                        setVisitData(prev => ({ ...prev, clienteId: '', clienteName: '' }));
                      }
                    }}
                    onFocus={() => {
                      if (clientSearchTerm.length >= 3) {
                        setShowClientDropdown(true);
                      }
                    }}
                    data-testid="input-search-cliente"
                    className="pr-10"
                  />
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
                <p className="text-xs text-muted-foreground">
                  Escribe al menos 3 caracteres para buscar
                </p>
                
                {showClientDropdown && clientSearchTerm.length >= 3 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-64 overflow-y-auto">
                    {searchingClients ? (
                      <div className="p-3 text-sm text-gray-500 text-center">
                        Buscando...
                      </div>
                    ) : clientSearchResults.length === 0 ? (
                      <div className="p-3 text-sm text-gray-500 text-center">
                        No se encontraron clientes
                      </div>
                    ) : (
                      clientSearchResults.map((client) => (
                        <button
                          key={client.id}
                          type="button"
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 transition-colors text-sm"
                          onClick={() => {
                            setVisitData(prev => ({ 
                              ...prev, 
                              clienteId: client.id,
                              clienteName: client.nokoen 
                            }));
                            setClientSearchTerm('');
                            setShowClientDropdown(false);
                          }}
                          data-testid={`option-cliente-${client.id}`}
                        >
                          {client.nokoen}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Técnico Asignado</label>
                <Input 
                  value={user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : user?.email || ''} 
                  disabled
                  className="bg-gray-50"
                  data-testid="input-tecnico"
                />
                <p className="text-xs text-muted-foreground">
                  Automáticamente asignado al usuario actual
                </p>
              </div>
              
              {/* Selector de Obra o entrada manual */}
              {visitData.clienteId && clientObras.length > 0 ? (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Seleccionar Obra</label>
                  <Select
                    value={visitData.obraId}
                    onValueChange={(value) => {
                      if (value === 'manual') {
                        setVisitData(prev => ({ 
                          ...prev, 
                          obraId: '',
                          nombreObra: '',
                          direccionObra: ''
                        }));
                      } else {
                        const obra = clientObras.find(o => o.id === value);
                        if (obra) {
                          setVisitData(prev => ({ 
                            ...prev, 
                            obraId: obra.id,
                            nombreObra: obra.nombre,
                            direccionObra: obra.direccion
                          }));
                        }
                      }
                    }}
                  >
                    <SelectTrigger data-testid="select-obra">
                      <SelectValue placeholder="Selecciona una obra del cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Ingresar manualmente</SelectItem>
                      {clientObras.map((obra) => (
                        <SelectItem key={obra.id} value={obra.id}>
                          {obra.nombre} - {obra.estado}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    O selecciona "Ingresar manualmente" para crear una nueva obra
                  </p>
                </div>
              ) : null}

              <div className="space-y-2">
                <label className="text-sm font-medium">Nombre de la Obra *</label>
                <Input 
                  placeholder="Ej: Edificio Las Condes 2025" 
                  value={visitData.nombreObra}
                  onChange={(e) => setVisitData(prev => ({ ...prev, nombreObra: e.target.value }))}
                  data-testid="input-nombre-obra"
                  disabled={!!visitData.obraId}
                />
                <p className="text-xs text-muted-foreground">
                  {visitData.obraId ? 'Auto-completado desde obra seleccionada' : 'Cada cliente puede tener múltiples obras'}
                </p>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Dirección de la Obra *</label>
                <Input 
                  placeholder="Dirección completa de la obra" 
                  value={visitData.direccionObra}
                  onChange={(e) => setVisitData(prev => ({ ...prev, direccionObra: e.target.value }))}
                  data-testid="input-direccion"
                  disabled={!!visitData.obraId}
                />
                {visitData.obraId && (
                  <p className="text-xs text-muted-foreground">
                    Auto-completado desde obra seleccionada
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Recepcionista (Persona)</label>
                  <Input 
                    placeholder="Nombre de la persona que recibió la visita" 
                    value={visitData.recepcionistaNombre}
                    onChange={(e) => setVisitData(prev => ({ ...prev, recepcionistaNombre: e.target.value }))}
                    data-testid="input-recepcionista-nombre"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Cargo del Recepcionista</label>
                  <Input 
                    placeholder="Ej: Maestro Mayor, Jefe de Obra" 
                    value={visitData.recepcionistaCargo}
                    onChange={(e) => setVisitData(prev => ({ ...prev, recepcionistaCargo: e.target.value }))}
                    data-testid="input-recepcionista-cargo"
                  />
                </div>
              </div>
              
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3 pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={handleCloseModal} 
                  data-testid="button-cancelar"
                  className="w-full sm:w-auto"
                >
                  Cancelar
                </Button>
                <Button 
                  onClick={() => setVisitStep('products')} 
                  disabled={!visitData.clienteId || !visitData.nombreObra || !visitData.direccionObra}
                  data-testid="button-siguiente"
                  className="w-full sm:w-auto"
                >
                  <span className="hidden sm:inline">Siguiente: Seleccionar Productos</span>
                  <span className="sm:hidden">Siguiente</span>
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal para nueva visita técnica - Paso 2: Selección de productos */}
      {visitStep === 'products' && (
        <Dialog open={showNewVisitModal} onOpenChange={handleCloseModal}>
          <DialogContent
            /* z-[70]: el sidebar es fixed z-[60] y tapaba el modal */
            overlayClassName="z-[70]"
            className="z-[70] w-screen h-screen max-w-none max-h-none overflow-hidden flex flex-col p-0 m-0 rounded-none"
          >
            <div className="px-6 pt-6">
              <DialogHeader>
                <DialogTitle className="text-base sm:text-lg">Nueva Visita Técnica - Selección de Productos</DialogTitle>
                <DialogDescription className="text-sm">
                  Paso 2 de 3: Selecciona los productos que se evaluarán en la visita
                </DialogDescription>
              </DialogHeader>
            </div>

            {/* Búsqueda de productos - Fija arriba */}
            {/* Versión Desktop - Vista tradicional */}
            <div className="hidden sm:block px-6 pt-4 pb-2 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Buscar Productos del Catálogo</label>
                <Input
                  placeholder="Buscar por SKU o nombre de producto..."
                  value={productSearchTerm}
                  onChange={(e) => setProductSearchTerm(e.target.value)}
                  data-testid="input-buscar-producto"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">O Agregar Producto Personalizado</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    placeholder="SKU (opcional)"
                    value={customProductSku}
                    onChange={(e) => setCustomProductSku(e.target.value)}
                    data-testid="input-producto-sku"
                  />
                  <Input
                    placeholder="Ej: Esmalte Sintético Rojo Ferrari"
                    value={customProductName}
                    onChange={(e) => setCustomProductName(e.target.value)}
                    data-testid="input-producto-personalizado"
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    onClick={handleAddCustomProduct}
                    disabled={!customProductName.trim()}
                    data-testid="button-agregar-personalizado"
                    className="w-full sm:w-auto"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Agregar Producto Personalizado
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Productos personalizados no están en el catálogo
                </p>
              </div>
            </div>

            {/* Versión Móvil - Con pestañas */}
            <div className="sm:hidden px-6 pt-4 pb-2">
              <Tabs defaultValue="catalogo" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="catalogo">Catálogo</TabsTrigger>
                  <TabsTrigger value="personalizado">Personalizado</TabsTrigger>
                </TabsList>
                
                <TabsContent value="catalogo" className="space-y-2 mt-4">
                  <label className="text-sm font-medium">Buscar Productos</label>
                  <Input
                    placeholder="Buscar por SKU o nombre..."
                    value={productSearchTerm}
                    onChange={(e) => setProductSearchTerm(e.target.value)}
                    data-testid="input-buscar-producto-mobile"
                  />
                </TabsContent>
                
                <TabsContent value="personalizado" className="space-y-3 mt-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">SKU (opcional)</label>
                    <Input
                      placeholder="SKU (opcional)"
                      value={customProductSku}
                      onChange={(e) => setCustomProductSku(e.target.value)}
                      data-testid="input-producto-sku-mobile"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Nombre del Producto</label>
                    <Input
                      placeholder="Ej: Esmalte Sintético Rojo Ferrari"
                      value={customProductName}
                      onChange={(e) => setCustomProductName(e.target.value)}
                      data-testid="input-producto-personalizado-mobile"
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={handleAddCustomProduct}
                    disabled={!customProductName.trim()}
                    data-testid="button-agregar-personalizado-mobile"
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Agregar Producto
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    No está en el catálogo
                  </p>
                </TabsContent>
              </Tabs>
            </div>
            
            <div className="flex-1 overflow-y-auto px-6">
              <div className="space-y-4 py-4">
                {/* Productos seleccionados */}
                {selectedProducts.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Productos Seleccionados ({selectedProducts.length})</label>
                    <ScrollArea className="h-24 border rounded-md p-2">
                      <div className="flex flex-wrap gap-2">
                        {selectedProducts.map((product) => {
                          const isCustom = product.productId.startsWith('custom-');
                          return (
                            <Badge 
                              key={product.productId} 
                              variant={isCustom ? "default" : "secondary"} 
                              className="gap-1"
                            >
                              {isCustom && <span className="mr-1">✨</span>}
                              {product.sku} - {product.name.substring(0, 30)}{product.name.length > 30 ? '...' : ''}
                              <button
                                onClick={() => handleRemoveProduct(product.productId)}
                                className="ml-1 hover:text-destructive"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </div>
                )}

                {/* Lista de productos */}
                <ScrollArea className="h-[300px] border rounded-md">
                  <div className="p-4 space-y-2">
                    {filteredProducts.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <PackagePlus className="mx-auto h-12 w-12 mb-2 opacity-50" />
                        <p>No se encontraron productos</p>
                      </div>
                    ) : (
                      filteredProducts.map((product) => {
                        const isSelected = selectedProducts.some(p => 
                          p.productId === product.id || p.sku === product.kopr
                        );
                        return (
                          <div
                            key={product.id}
                            className="flex items-start space-x-3 p-3 rounded-lg hover:bg-accent cursor-pointer"
                            onClick={() => {
                              handleProductToggle(product, !isSelected);
                            }}
                          >
                            <Checkbox
                              checked={isSelected}
                              className="mt-1 pointer-events-none"
                              data-testid={`checkbox-product-${product.id}`}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline" className="font-mono text-xs">{product.kopr}</Badge>
                                <Badge variant="secondary" className="text-xs">{product.ud02pr || 'N/A'}</Badge>
                              </div>
                              <p className="text-sm font-medium">{product.name}</p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </ScrollArea>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:justify-between gap-2 sm:gap-3 p-6 border-t bg-background">
              <Button 
                variant="outline" 
                onClick={() => setVisitStep('basic')} 
                data-testid="button-atras"
                className="w-full sm:w-auto"
              >
                Atrás
              </Button>
              <Button 
                onClick={() => {
                  setCurrentProductIndex(0);
                  setVisitStep('evaluation');
                }} 
                disabled={selectedProducts.length === 0}
                data-testid="button-crear-evaluacion"
                className="w-full sm:w-auto"
              >
                <span className="hidden sm:inline">Continuar a Evaluación ({selectedProducts.length})</span>
                <span className="sm:hidden">Continuar ({selectedProducts.length})</span>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal para nueva visita técnica - Paso 3: Evaluación */}
      {visitStep === 'evaluation' && selectedProducts[currentProductIndex] && (
        <Dialog open={showNewVisitModal} onOpenChange={handleCloseModal}>
          <DialogContent
            /* z-[70]: el sidebar es fixed z-[60] y tapaba el modal */
            overlayClassName="z-[70]"
            className="z-[70] w-screen h-screen max-w-none max-h-none overflow-hidden flex flex-col m-0 rounded-none p-0"
          >
            {/* Cabecera compacta */}
            <div className="px-4 py-2 border-b bg-muted/30 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold truncate">Evaluación de Productos</h3>
                  <p className="text-xs text-muted-foreground">Producto {currentProductIndex + 1} de {selectedProducts.length}</p>
                </div>
              </div>
            </div>
            
            {/* Área de formulario expandida */}
            <div className="flex-1 overflow-y-auto px-4 py-3">
              {(() => {
                const product = selectedProducts[currentProductIndex];
                const index = currentProductIndex;
                return (
                  <div key={product.productId} className="space-y-4">
                    {/* Header del producto compacto */}
                    <div className="bg-primary text-primary-foreground rounded-lg p-3">
                      <h4 className="text-sm font-semibold leading-tight mb-1">{product.name}</h4>
                      <div className="flex gap-2 flex-wrap text-xs opacity-90">
                        <span>SKU: {product.sku}</span>
                        <span>•</span>
                        <span>Formato: {product.formato}</span>
                      </div>
                    </div>

                    {/* Formulario de evaluación */}
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Color</label>
                          <Input 
                            placeholder="Color del producto" 
                            data-testid={`input-color-${index}`}
                            value={productEvaluations[product.productId]?.color || ''}
                            onChange={(e) => updateProductEvaluation(product.productId, 'color', e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Lote</label>
                          <Input 
                            placeholder="Número de lote" 
                            data-testid={`input-lote-${index}`}
                            value={productEvaluations[product.productId]?.lote || ''}
                            onChange={(e) => updateProductEvaluation(product.productId, 'lote', e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Fecha de Llegada</label>
                          <Input 
                            type="date" 
                            data-testid={`input-fecha-llegada-${index}`}
                            value={productEvaluations[product.productId]?.fechaLlegada || ''}
                            onChange={(e) => updateProductEvaluation(product.productId, 'fechaLlegada', e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">% Avance</label>
                          <Input 
                            type="number" 
                            min="0" 
                            max="100" 
                            placeholder="Porcentaje de avance" 
                            data-testid={`input-avance-${index}`}
                            value={productEvaluations[product.productId]?.avance || ''}
                            onChange={(e) => updateProductEvaluation(product.productId, 'avance', e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Condiciones Climáticas</label>
                          <Input 
                            placeholder="Ej: Soleado, 20°C" 
                            data-testid={`input-clima-${index}`}
                            value={productEvaluations[product.productId]?.clima || ''}
                            onChange={(e) => updateProductEvaluation(product.productId, 'clima', e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">% Dilución</label>
                          <Input 
                            type="number" 
                            min="0" 
                            max="100" 
                            placeholder="Porcentaje de dilución" 
                            data-testid={`input-dilucion-${index}`}
                            value={productEvaluations[product.productId]?.dilucion || ''}
                            onChange={(e) => updateProductEvaluation(product.productId, 'dilucion', e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="border-t pt-3 space-y-3">
                        <h4 className="font-medium text-sm">Evaluación Técnica</h4>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Aplicación</label>
                          <Select 
                            value={productEvaluations[product.productId]?.aplicacion || ''}
                            onValueChange={(value) => updateProductEvaluation(product.productId, 'aplicacion', value)}
                          >
                            <SelectTrigger data-testid={`select-aplicacion-${index}`}>
                              <SelectValue placeholder="Seleccionar evaluación" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="correcta">Correcta</SelectItem>
                              <SelectItem value="deficiente">Deficiente</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {productEvaluations[product.productId]?.aplicacion === 'deficiente' && (
                          <div className="space-y-2 bg-red-50 p-3 rounded-lg border border-red-200">
                            <label className="text-sm font-medium text-red-900">Evidencia de Deficiencia *</label>
                            <Input 
                              placeholder="Describir el problema encontrado..." 
                              data-testid={`input-evidencia-${index}`}
                              className="bg-white"
                              value={productEvaluations[product.productId]?.evidenciaDeficiencia || ''}
                              onChange={(e) => updateProductEvaluation(product.productId, 'evidenciaDeficiencia', e.target.value)}
                            />
                          </div>
                        )}

                        <div className="space-y-2">
                          <label className="text-sm font-medium">Observaciones Técnicas</label>
                          <Input 
                            placeholder="Observaciones sobre el producto..." 
                            data-testid={`input-observaciones-${index}`}
                            value={productEvaluations[product.productId]?.observaciones || ''}
                            onChange={(e) => updateProductEvaluation(product.productId, 'observaciones', e.target.value)}
                          />
                        </div>

                        <div className="space-y-2 border-t pt-3">
                          <label className="text-sm font-medium flex items-center gap-2">
                            <Camera className="w-4 h-4" />
                            Evidencia Fotográfica (Máx. 5 fotos)
                          </label>
                          <Input 
                            type="file" 
                            accept="image/*" 
                            multiple 
                            data-testid={`input-fotos-${index}`}
                            className="cursor-pointer"
                            onChange={async (e) => {
                              const files = e.target.files;
                              if (files && files.length > 5) {
                                alert('Solo puedes subir máximo 5 fotos');
                                e.target.value = '';
                                return;
                              }
                              
                              if (files && files.length > 0) {
                                const imageUrls: string[] = [];
                                
                                for (let i = 0; i < files.length; i++) {
                                  const file = files[i];
                                  const reader = new FileReader();
                                  
                                  await new Promise((resolve) => {
                                    reader.onloadend = () => {
                                      imageUrls.push(reader.result as string);
                                      resolve(null);
                                    };
                                    reader.readAsDataURL(file);
                                  });
                                }
                                
                                updateProductEvaluation(product.productId, 'imagenes', imageUrls);
                              }
                            }}
                          />
                          <p className="text-xs text-muted-foreground">
                            Formatos permitidos: JPG, PNG, HEIC. Máximo 5 imágenes por producto.
                          </p>
                          {productEvaluations[product.productId]?.imagenes && productEvaluations[product.productId]?.imagenes.length > 0 && (
                            <div className="flex gap-2 flex-wrap mt-2">
                              {productEvaluations[product.productId]?.imagenes.map((url: string, imgIdx: number) => (
                                <div key={imgIdx} className="relative w-20 h-20">
                                  <img 
                                    src={url} 
                                    alt={`Foto ${imgIdx + 1}`} 
                                    className="w-full h-full object-cover rounded border"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer con botones - compacto */}
            <div className="flex flex-col sm:flex-row sm:justify-between gap-2 sm:gap-3 px-4 py-3 border-t bg-background shrink-0">
              <Button 
                variant="outline" 
                onClick={() => {
                  if (currentProductIndex === 0) {
                    setVisitStep('products');
                  } else {
                    setCurrentProductIndex(currentProductIndex - 1);
                  }
                }}
                data-testid="button-atras-evaluacion"
                className="w-full sm:w-auto"
              >
                Atrás
              </Button>
              <Button 
                onClick={() => {
                  // Si no es el último producto, avanzar al siguiente
                  if (currentProductIndex < selectedProducts.length - 1) {
                    setCurrentProductIndex(currentProductIndex + 1);
                  } else {
                    // Es el último producto, ir a observaciones
                    setVisitStep('observations');
                  }
                }}
                data-testid="button-finalizar"
                className="w-full sm:w-auto"
              >
                {currentProductIndex < selectedProducts.length - 1 
                  ? 'Guardar y Continuar' 
                  : 'Continuar a Observaciones'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog para Observaciones Generales (Paso 4) */}
      {visitStep === 'observations' && (
        <Dialog open={showNewVisitModal} onOpenChange={setShowNewVisitModal}>
          <DialogContent
            /* z-[70]: el sidebar es fixed z-[60] y tapaba el modal */
            overlayClassName="z-[70]"
            className="z-[70] w-screen h-screen max-w-none max-h-none overflow-y-auto m-0 rounded-none"
          >
            <DialogHeader>
              <DialogTitle className="text-base sm:text-lg">Paso 4: Observaciones Generales</DialogTitle>
              <DialogDescription className="text-sm">
                Agrega comentarios generales sobre toda la visita técnica
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Observaciones Generales <span className="text-muted-foreground">(opcional)</span>
                </label>
                <Textarea 
                  placeholder="Comentarios generales sobre toda la visita técnica, conclusiones finales, recomendaciones..."
                  value={visitData.observacionesGenerales || ''}
                  onChange={(e) => setVisitData(prev => ({ ...prev, observacionesGenerales: e.target.value }))}
                  data-testid="textarea-observaciones-generales"
                  rows={6}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  Estas observaciones se aplicarán a toda la visita técnica
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:justify-between gap-2 sm:gap-3 pt-4 border-t mt-4">
              <Button 
                variant="outline" 
                onClick={() => {
                  setVisitStep('evaluation');
                  setCurrentProductIndex(selectedProducts.length - 1);
                }}
                data-testid="button-atras-observaciones"
                className="w-full sm:w-auto"
              >
                Atrás
              </Button>
              <Button 
                onClick={() => {
                  if (!user?.id) {
                    alert('Error: Usuario no autenticado');
                    return;
                  }
                  
                  // Combinar productos seleccionados con sus evaluaciones
                  const productosConEvaluacion = selectedProducts.map(product => ({
                    ...product,
                    evaluacion: productEvaluations[product.productId] || {}
                  }));
                  
                  // Crear la visita con todos los datos
                  const visitCompleteData = {
                    ...visitData,
                    tecnicoId: user.id,
                    productos: productosConEvaluacion,
                    estado: 'completada'
                  };
                  
                  console.log('Enviando visita técnica:', visitCompleteData);
                  createVisitMutation.mutate(visitCompleteData);
                }}
                disabled={createVisitMutation.isPending}
                data-testid="button-crear-visita"
                className="w-full sm:w-auto"
              >
                {createVisitMutation.isPending ? 'Creando...' : 'Crear Visita Técnica'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog para ver detalles de visita */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent
          hideCloseButton
          /* z-[70]: el sidebar es fixed z-[60] y tapaba el modal */
          overlayClassName="z-[70]"
          className="z-[70] flex w-full max-w-3xl flex-col gap-0 overflow-hidden rounded-none border-0 p-0 left-0 top-0 h-[100dvh] max-h-[100dvh] translate-x-0 translate-y-0 sm:left-[50%] sm:top-[50%] sm:h-auto sm:max-h-[90dvh] sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-xl sm:border"
          data-testid="modal-detalle-visita"
        >
          {/* Encabezado fijo */}
          <DialogHeader className="shrink-0 space-y-0 border-b bg-background px-3 py-3 text-left sm:px-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate text-base font-semibold sm:text-lg" data-testid="text-detalle-titulo">
                  {visitaDetalle?.nombreObra || 'Detalle de Visita Técnica'}
                </DialogTitle>
                <DialogDescription className="truncate text-xs sm:text-sm">
                  {visitaDetalle
                    ? `Inspección técnica${visitaDetalle.createdAt ? ` del ${formatDate(visitaDetalle.createdAt)}` : ''}`
                    : 'Información completa de la inspección técnica realizada'}
                </DialogDescription>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {selectedVisitId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => handleDownloadPDF(selectedVisitId)}
                    title="Descargar PDF"
                    data-testid="button-detalle-pdf"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                )}
                <DialogClose asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9" data-testid="button-detalle-cerrar">
                    <X className="h-5 w-5" />
                    <span className="sr-only">Cerrar</span>
                  </Button>
                </DialogClose>
              </div>
            </div>
          </DialogHeader>

          {/* Cuerpo scrolleable */}
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-muted/30 p-3 sm:space-y-4 sm:p-4">
            {loadingDetalle ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-xl border bg-card p-4">
                    <div className="mb-3 h-4 w-1/3 animate-pulse rounded bg-muted"></div>
                    <div className="mb-2 h-3 w-3/4 animate-pulse rounded bg-muted"></div>
                    <div className="h-3 w-1/2 animate-pulse rounded bg-muted"></div>
                  </div>
                ))}
              </div>
            ) : visitaDetalle ? (
              <>
                {/* Información general */}
                <DetailSection title="Información General" icon={Info}>
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    {getEstadoBadge(visitaDetalle.estado)}
                    {visitaDetalle.aplicacionGeneral && (
                      <Badge className={`capitalize ${aplicacionBadgeClass(visitaDetalle.aplicacionGeneral)}`}>
                        Aplicación {visitaDetalle.aplicacionGeneral}
                      </Badge>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <DetailField
                      icon={Building2}
                      label="Obra"
                      value={visitaDetalle.nombreObra || '-'}
                      className="col-span-2"
                    />
                    <DetailField
                      icon={MapPin}
                      label="Dirección"
                      value={visitaDetalle.direccionObra || '-'}
                      className="col-span-2"
                    />
                    {visitaDetalle.cliente && (
                      <DetailField icon={Users} label="Cliente" value={visitaDetalle.cliente} className="col-span-2" />
                    )}
                    {visitaDetalle.createdAt && (
                      <DetailField icon={Calendar} label="Fecha de visita" value={formatDate(visitaDetalle.createdAt)} />
                    )}
                    {visitaDetalle.recepcionistaNombre && (
                      <DetailField
                        icon={User}
                        label="Recepcionista"
                        value={
                          <>
                            {visitaDetalle.recepcionistaNombre}
                            {visitaDetalle.recepcionistaCargo && (
                              <span className="block text-xs font-normal text-muted-foreground">
                                {visitaDetalle.recepcionistaCargo}
                              </span>
                            )}
                          </>
                        }
                      />
                    )}
                    {visitaDetalle.tipoSuperficie && (
                      <DetailField label="Tipo de superficie" value={visitaDetalle.tipoSuperficie} />
                    )}
                    {visitaDetalle.ambiente && (
                      <DetailField label="Ambiente" value={<span className="capitalize">{visitaDetalle.ambiente}</span>} />
                    )}
                    {visitaDetalle.condicionesClimaticas && (
                      <DetailField label="Clima" value={<span className="capitalize">{visitaDetalle.condicionesClimaticas}</span>} />
                    )}
                    {visitaDetalle.dilucion && (
                      <DetailField label="Dilución" value={`${visitaDetalle.dilucion}%`} />
                    )}
                  </div>
                </DetailSection>

                {/* Observaciones Generales */}
                {(visitaDetalle.observacionesGenerales || visitaDetalle.comentarios) && (
                  <DetailSection title="Observaciones Generales" icon={FileText}>
                    <div className="space-y-3">
                      {visitaDetalle.observacionesGenerales && (
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                          {visitaDetalle.observacionesGenerales}
                        </p>
                      )}
                      {visitaDetalle.comentarios && (
                        <div className="rounded-lg bg-muted/50 px-2.5 py-2">
                          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                            Comentarios
                          </p>
                          <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed">
                            {visitaDetalle.comentarios}
                          </p>
                        </div>
                      )}
                    </div>
                  </DetailSection>
                )}

                {/* Fotos de la Visita */}
                {visitaEvidencias && visitaEvidencias.length > 0 && (
                  <DetailSection title={`Fotos de la Visita (${visitaEvidencias.length})`} icon={Camera}>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                      {visitaEvidencias.map((evidencia: any, idx: number) => (
                        <button
                          key={evidencia.id}
                          type="button"
                          onClick={() =>
                            setLightbox({
                              images: visitaEvidencias.map((e: any) => e.urlArchivo),
                              index: idx,
                            })
                          }
                          className="group relative aspect-square overflow-hidden rounded-lg border bg-muted focus:outline-none focus:ring-2 focus:ring-ring"
                          data-testid={`img-evidencia-${evidencia.id}`}
                        >
                          <img
                            src={evidencia.urlArchivo}
                            alt={evidencia.nombreArchivo || 'Foto de la visita'}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform group-hover:scale-105"
                          />
                          {evidencia.descripcion && (
                            <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1 py-0.5 text-left text-[10px] text-white">
                              {evidencia.descripcion}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </DetailSection>
                )}

                {/* Productos evaluados */}
                {visitaDetalle.productos && visitaDetalle.productos.length > 0 ? (
                  <DetailSection
                    title={`Productos Evaluados (${visitaDetalle.productos.length})`}
                    icon={Package}
                  >
                    <div className="space-y-3">
                      {visitaDetalle.productos.map((producto: any, index: number) => (
                        <article
                          key={index}
                          className="overflow-hidden rounded-lg border"
                          data-testid={`detalle-producto-${index}`}
                        >
                          <div className="flex flex-col gap-2 border-b bg-muted/40 p-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                            <div className="min-w-0">
                              <h4 className="break-words text-sm font-semibold sm:text-base">
                                {producto.name || producto.productoManual || 'Producto sin nombre'}
                              </h4>
                              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                                {producto.sku && <span>SKU: {producto.sku}</span>}
                                {producto.formato && <span>Formato: {producto.formato}</span>}
                              </div>
                            </div>
                            {producto.evaluacion?.aplicacion && (
                              <Badge
                                className={`w-fit shrink-0 capitalize ${aplicacionBadgeClass(producto.evaluacion.aplicacion)}`}
                              >
                                {producto.evaluacion.aplicacion}
                              </Badge>
                            )}
                          </div>

                          {producto.evaluacion && (
                            <div className="space-y-3 p-3">
                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {(producto.color || producto.evaluacion.color) && (
                                  <DetailField label="Color" value={producto.color || producto.evaluacion.color} />
                                )}
                                {(producto.lote || producto.evaluacion.lote) && (
                                  <DetailField label="Lote" value={producto.lote || producto.evaluacion.lote} />
                                )}
                                {(producto.fechaLlegada || producto.evaluacion.fechaLlegada) && (
                                  <DetailField
                                    label="Fecha llegada"
                                    value={formatDate(producto.fechaLlegada || producto.evaluacion.fechaLlegada)}
                                  />
                                )}
                                {(producto.avance || producto.evaluacion.avance) && (
                                  <DetailField
                                    label="Avance"
                                    value={`${Number(producto.avance ?? producto.evaluacion.avance)}%`}
                                  />
                                )}
                                {producto.m2Aplicados && (
                                  <DetailField label="m² aplicados" value={`${Number(producto.m2Aplicados)} m²`} />
                                )}
                                {producto.evaluacion.condicionesClimaticas && (
                                  <DetailField
                                    label="Clima"
                                    value={<span className="capitalize">{producto.evaluacion.condicionesClimaticas}</span>}
                                  />
                                )}
                                {producto.evaluacion.dilucion && (
                                  <DetailField label="Dilución" value={`${producto.evaluacion.dilucion}%`} />
                                )}
                                {producto.evaluacion.tipoSuperficie && (
                                  <DetailField label="Superficie" value={producto.evaluacion.tipoSuperficie} />
                                )}
                              </div>

                              {producto.evaluacion.anomalias && (
                                <div className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 dark:border-red-900/50 dark:bg-red-950/30">
                                  <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-red-700 dark:text-red-400">
                                    <AlertTriangle className="h-3 w-3 shrink-0" />
                                    Deficiencia
                                  </p>
                                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-snug">
                                    {producto.evaluacion.anomalias}
                                  </p>
                                </div>
                              )}

                              {producto.evaluacion.observacionesTecnicas && (
                                <div className="rounded-lg bg-muted/50 px-2.5 py-2">
                                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                    Observaciones técnicas
                                  </p>
                                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-snug">
                                    {producto.evaluacion.observacionesTecnicas}
                                  </p>
                                </div>
                              )}

                              {producto.evaluacion.imagenesUrls && producto.evaluacion.imagenesUrls.length > 0 && (
                                <div>
                                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                    <ImageIcon className="h-3 w-3" />
                                    Evidencia fotográfica ({producto.evaluacion.imagenesUrls.length})
                                  </p>
                                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                                    {producto.evaluacion.imagenesUrls.map((url: string, imgIdx: number) => (
                                      <button
                                        key={imgIdx}
                                        type="button"
                                        onClick={() =>
                                          setLightbox({ images: producto.evaluacion.imagenesUrls, index: imgIdx })
                                        }
                                        className="group relative aspect-square overflow-hidden rounded-lg border bg-muted focus:outline-none focus:ring-2 focus:ring-ring"
                                      >
                                        <img
                                          src={url}
                                          alt={`Evidencia ${imgIdx + 1}`}
                                          loading="lazy"
                                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                        />
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  </DetailSection>
                ) : (
                  <DetailSection title="Productos Evaluados" icon={Package}>
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      No hay productos evaluados en esta visita
                    </p>
                  </DetailSection>
                )}

                {/* Firmas */}
                {(visitaDetalle.firmaTecnicoData || visitaDetalle.firmaRecepcionistaData) && (
                  <DetailSection title="Firmas de Recepción" icon={ClipboardCheck}>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border p-2">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                          Técnico
                        </p>
                        {visitaDetalle.firmaTecnicoData ? (
                          <img
                            src={visitaDetalle.firmaTecnicoData}
                            alt="Firma del técnico"
                            className="mt-1 h-20 w-full object-contain"
                          />
                        ) : (
                          <div className="mt-1 h-20 border-b border-dashed" />
                        )}
                        <p className="mt-1 truncate text-xs">{visitaDetalle.firmaTecnicoNombre || '-'}</p>
                      </div>
                      <div className="rounded-lg border p-2">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                          Recepcionista
                        </p>
                        {visitaDetalle.firmaRecepcionistaData ? (
                          <img
                            src={visitaDetalle.firmaRecepcionistaData}
                            alt="Firma del recepcionista"
                            className="mt-1 h-20 w-full object-contain"
                          />
                        ) : (
                          <div className="mt-1 h-20 border-b border-dashed" />
                        )}
                        <p className="mt-1 truncate text-xs">{visitaDetalle.recepcionistaNombre || '-'}</p>
                      </div>
                    </div>
                    {visitaDetalle.fechaFirma && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Firmada el {formatDate(visitaDetalle.fechaFirma)}
                      </p>
                    )}
                  </DetailSection>
                )}
              </>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                <p>No se pudieron cargar los detalles de la visita</p>
              </div>
            )}
          </div>

          {/* Acciones fijas (móvil y desktop) */}
          <div className="shrink-0 border-t bg-background px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:px-4">
            <div className="flex gap-2">
              {selectedVisitId && (
                <Button
                  variant="outline"
                  className="flex-1 sm:flex-none"
                  onClick={() => handleDownloadPDF(selectedVisitId)}
                  data-testid="button-detalle-pdf-footer"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Descargar PDF
                </Button>
              )}
              <Button
                variant="secondary"
                className="flex-1 sm:ml-auto sm:flex-none"
                onClick={() => setShowDetailModal(false)}
              >
                Cerrar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Visor de imágenes a pantalla completa.
          Va en un portal propio y no en un <Dialog>: dos diálogos modales de Radix
          anidados se roban los eventos y un clic real cerraba ambos. */}
      {lightbox &&
        createPortal(
          <div
            className="pointer-events-auto fixed inset-0 z-[100] flex items-center justify-center bg-black"
            onClick={() => setLightbox(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Visor de imágenes"
            data-testid="lightbox-visita"
          >
            <img
              src={lightbox.images[lightbox.index]}
              alt={`Evidencia ${lightbox.index + 1}`}
              className="max-h-[calc(100dvh-7rem)] max-w-[95vw] object-contain"
              onClick={(e) => e.stopPropagation()}
            />

            <div className="absolute left-3 top-3 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
              {lightbox.index + 1} / {lightbox.images.length}
            </div>

            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute right-3 top-3 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
              aria-label="Cerrar visor"
            >
              <X className="h-5 w-5" />
            </button>

            {lightbox.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox((prev) =>
                      prev
                        ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
                        : prev
                    );
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
                  aria-label="Imagen anterior"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox((prev) =>
                      prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : prev
                    );
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
                  aria-label="Imagen siguiente"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}

            <a
              href={lightbox.images[lightbox.index]}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-4 py-2 text-xs text-white hover:bg-white/25"
            >
              Abrir original
            </a>
          </div>,
          document.body
        )}

      {/* Dialog para crear/editar obras */}
      <Dialog open={showNewObraDialog} onOpenChange={handleCloseObraDialog}>
        <DialogContent
          /* z-[70]: el sidebar es fixed z-[60] y tapaba el modal */
          overlayClassName="z-[70]"
          className="z-[70] w-screen h-screen max-w-none max-h-none overflow-y-auto m-0 rounded-none"
        >
          <DialogHeader>
            <DialogTitle>
              {editingObra ? "Editar Obra" : "Nueva Obra"}
            </DialogTitle>
            <DialogDescription>
              {editingObra
                ? "Modifica los datos de la obra"
                : "Completa la información para crear una nueva obra"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitObra} className="space-y-4">
            {/* Cliente */}
            <div className="space-y-2 relative" ref={clientDropdownObrasRef}>
              <label className="text-sm font-medium">Cliente *</label>
              <div className="relative">
                <Input
                  placeholder="Escribe para buscar cliente..."
                  value={selectedClientNameObras || clientSearchObras}
                  onChange={(e) => {
                    const value = e.target.value;
                    setClientSearchObras(value);
                    setShowClientDropdownObras(true);
                    if (!value) {
                      setSelectedClientNameObras("");
                      setFormDataObra({ ...formDataObra, clienteId: "" });
                    }
                  }}
                  onFocus={() => {
                    if (clientSearchObras.length >= 3) {
                      setShowClientDropdownObras(true);
                    }
                  }}
                  data-testid="input-search-cliente-obras"
                  className="pr-10"
                  required
                />
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              </div>
              <p className="text-xs text-muted-foreground">
                Escribe al menos 3 caracteres para buscar
              </p>
              
              {showClientDropdownObras && clientSearchObras.length >= 3 && (
                <div className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-64 overflow-y-auto">
                  {clientsForObras.length > 0 ? (
                    clientsForObras.map((client) => (
                      <button
                        key={client.id}
                        type="button"
                        className="w-full text-left px-3 py-2 hover:bg-gray-100 transition-colors text-sm"
                        onClick={() => {
                          setFormDataObra({ ...formDataObra, clienteId: client.id });
                          setSelectedClientNameObras(client.nokoen);
                          setClientSearchObras("");
                          setShowClientDropdownObras(false);
                        }}
                        data-testid={`client-option-${client.id}`}
                      >
                        {client.nokoen}
                      </button>
                    ))
                  ) : (
                    <div className="p-3 text-sm text-gray-500 text-center">
                      No se encontraron clientes
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Nombre */}
            <div className="space-y-2">
              <Label htmlFor="nombre">
                Nombre de la Obra <span className="text-destructive">*</span>
              </Label>
              <Input
                id="nombre"
                value={formDataObra.nombre}
                onChange={(e) => setFormDataObra({ ...formDataObra, nombre: e.target.value })}
                placeholder="Ej: Edificio Las Condes"
                required
                data-testid="input-nombre"
              />
            </div>

            {/* Dirección */}
            <div className="space-y-2">
              <Label htmlFor="direccion">
                Dirección <span className="text-destructive">*</span>
              </Label>
              <Input
                id="direccion"
                value={formDataObra.direccion}
                onChange={(e) => setFormDataObra({ ...formDataObra, direccion: e.target.value })}
                placeholder="Ej: Av. Providencia 123, Santiago"
                required
                data-testid="input-direccion"
              />
            </div>

            {/* Descripción */}
            <div className="space-y-2">
              <Label htmlFor="descripcion">Descripción</Label>
              <Textarea
                id="descripcion"
                value={formDataObra.descripcion || ""}
                onChange={(e) => setFormDataObra({ ...formDataObra, descripcion: e.target.value })}
                placeholder="Descripción opcional de la obra..."
                rows={3}
                data-testid="textarea-descripcion"
              />
            </div>

            {/* Estado */}
            <div className="space-y-2">
              <Label htmlFor="estado">Estado</Label>
              <Select
                value={formDataObra.estado}
                onValueChange={(value: "activa" | "completada" | "cancelada") =>
                  setFormDataObra({ ...formDataObra, estado: value })
                }
              >
                <SelectTrigger id="estado" data-testid="select-estado">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="activa">Activa</SelectItem>
                  <SelectItem value="completada">Completada</SelectItem>
                  <SelectItem value="cancelada">Cancelada</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Fecha Inicio */}
              <div className="space-y-2">
                <Label htmlFor="fechaInicio">Fecha de Inicio</Label>
                <Input
                  id="fechaInicio"
                  type="date"
                  value={formDataObra.fechaInicio || ""}
                  onChange={(e) => setFormDataObra({ ...formDataObra, fechaInicio: e.target.value || undefined })}
                  data-testid="input-fecha-inicio"
                />
              </div>

              {/* Fecha Fin Estimada */}
              <div className="space-y-2">
                <Label htmlFor="fechaEstimadaFin">Fecha Fin Estimada</Label>
                <Input
                  id="fechaEstimadaFin"
                  type="date"
                  value={formDataObra.fechaEstimadaFin || ""}
                  onChange={(e) =>
                    setFormDataObra({ ...formDataObra, fechaEstimadaFin: e.target.value || undefined })
                  }
                  data-testid="input-fecha-fin"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseObraDialog}
                data-testid="button-cancel"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={createObraMutation.isPending || updateObraMutation.isPending}
                data-testid="button-submit"
              >
                {(createObraMutation.isPending || updateObraMutation.isPending) && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                {editingObra ? "Actualizar" : "Crear Obra"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteObraDialog} onOpenChange={setShowDeleteObraDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Eliminación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar la obra "{obraToDelete?.nombre}"? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteObraDialog(false);
                setObraToDelete(null);
              }}
              data-testid="button-cancel-delete"
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDeleteObra}
              disabled={deleteObraMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteObraMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Firmas */}
      <Dialog open={showSignatureModal} onOpenChange={setShowSignatureModal}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PenLine className="w-5 h-5" />
              Firmar Visita Técnica
            </DialogTitle>
            <DialogDescription>
              Complete los datos y firmas para registrar la recepción de la visita técnica
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Firma del Técnico */}
            <div className="space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <User className="w-4 h-4" />
                Técnico que realiza la visita
              </h3>
              <div className="space-y-2">
                <Label htmlFor="firmaTecnicoNombre">Nombre completo</Label>
                <Input
                  id="firmaTecnicoNombre"
                  placeholder="Ingrese el nombre del técnico"
                  value={firmaTecnicoNombre}
                  onChange={(e) => setFirmaTecnicoNombre(e.target.value)}
                  data-testid="input-firma-tecnico-nombre"
                />
              </div>
              <div className="space-y-2">
                <Label>Firma del técnico</Label>
                <SignaturePad
                  onSignatureChange={setFirmaTecnicoData}
                  width={400}
                  height={150}
                />
              </div>
            </div>

            {/* Separador */}
            <div className="border-t pt-4" />

            {/* Firma del Recepcionista */}
            <div className="space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <User className="w-4 h-4" />
                Persona que recepciona la obra
              </h3>
              <div className="space-y-2">
                <Label htmlFor="firmaRecepcionistaNombre">Nombre completo</Label>
                <Input
                  id="firmaRecepcionistaNombre"
                  placeholder="Ingrese el nombre del recepcionista"
                  value={firmaRecepcionistaNombre}
                  onChange={(e) => setFirmaRecepcionistaNombre(e.target.value)}
                  data-testid="input-firma-recepcionista-nombre"
                />
              </div>
              <div className="space-y-2">
                <Label>Firma del recepcionista</Label>
                <SignaturePad
                  onSignatureChange={setFirmaRecepcionistaData}
                  width={400}
                  height={150}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={handleCloseSignatureModal}
              data-testid="button-cancel-signature"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveSignatures}
              disabled={saveSignaturesMutation.isPending}
              data-testid="button-save-signature"
            >
              {saveSignaturesMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Guardar Firmas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Edición Dedicado */}
      <Dialog open={showEditModal} onOpenChange={(open) => {
        if (!open) {
          setShowEditModal(false);
          setEditVisitData(null);
          setEditingVisitId(null);
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="w-5 h-5" />
              Editar Visita Técnica
            </DialogTitle>
            <DialogDescription>
              Modifique los datos necesarios de la visita técnica
            </DialogDescription>
          </DialogHeader>
          
          {editVisitData && (
            <EditVisitContent 
              visita={editVisitData} 
              onSave={async (updatedData) => {
                try {
                  await apiRequest(`/api/visitas-tecnicas/${editingVisitId}`, {
                    method: 'PUT',
                    data: updatedData,
                  });
                  toast({
                    title: "Visita actualizada",
                    description: "La visita técnica ha sido actualizada correctamente",
                  });
                  queryClient.invalidateQueries({ queryKey: ['/api/visitas-tecnicas'] });
                  setShowEditModal(false);
                  setEditVisitData(null);
                  setEditingVisitId(null);
                } catch (error: any) {
                  toast({
                    title: "Error",
                    description: "No se pudo actualizar la visita",
                    variant: "destructive",
                  });
                }
              }}
              onCancel={() => {
                setShowEditModal(false);
                setEditVisitData(null);
                setEditingVisitId(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Componente para el contenido del modal de edición
function EditVisitContent({ visita, onSave, onCancel }: { 
  visita: any; 
  onSave: (data: any) => Promise<void>; 
  onCancel: () => void;
}) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [editData, setEditData] = useState({
    nombreObra: visita.nombreObra || '',
    direccionObra: visita.direccionObra || '',
    recepcionistaNombre: visita.recepcionistaNombre || '',
    recepcionistaCargo: visita.recepcionistaCargo || '',
    observacionesGenerales: visita.observacionesGenerales || '',
  });
  
  const [existingPhotos, setExistingPhotos] = useState<any[]>([]);
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [photosToDelete, setPhotosToDelete] = useState<string[]>([]);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  
  // Estado para productos editables
  const [editableProducts, setEditableProducts] = useState<any[]>(() => {
    return (visita.productos || []).map((p: any) => ({
      ...p,
      evaluacion: p.evaluacion || {}
    }));
  });
  
  const updateProductEvaluation = (productId: string, field: string, value: any) => {
    setEditableProducts(prev => prev.map(p => {
      if (p.id === productId) {
        return {
          ...p,
          evaluacion: {
            ...p.evaluacion,
            [field]: value
          }
        };
      }
      return p;
    }));
  };
  
  useEffect(() => {
    if (visita.id) {
      fetch(`/api/visitas-tecnicas/${visita.id}/evidencias`, { credentials: 'include' })
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setExistingPhotos(data);
          }
        })
        .catch(err => console.error('Error loading photos:', err));
    }
  }, [visita.id]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      if (!file.type.startsWith('image/')) {
        toast({ title: "Error", description: `${file.name} no es una imagen válida`, variant: "destructive" });
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: "Error", description: `${file.name} es muy grande (máx 10MB)`, variant: "destructive" });
        return false;
      }
      return true;
    });
    setNewPhotos(prev => [...prev, ...validFiles]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeNewPhoto = (index: number) => {
    setNewPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const markPhotoForDeletion = (photoId: string) => {
    setPhotosToDelete(prev => [...prev, photoId]);
  };

  const unmarkPhotoForDeletion = (photoId: string) => {
    setPhotosToDelete(prev => prev.filter(id => id !== photoId));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      for (const photoId of photosToDelete) {
        try {
          await apiRequest(`/api/visitas-tecnicas/evidencias/${photoId}`, { method: 'DELETE' });
        } catch (err) {
          console.error('Error deleting photo:', err);
        }
      }
      
      for (const file of newPhotos) {
        try {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('tipo', 'general');
          const response = await fetch(`/api/visitas-tecnicas/${visita.id}/evidencias`, {
            method: 'POST',
            body: formData,
            credentials: 'include'
          });
          if (!response.ok) {
            throw new Error('Upload failed');
          }
        } catch (err) {
          console.error('Error uploading photo:', err);
          toast({ title: "Error", description: `No se pudo subir ${file.name}`, variant: "destructive" });
        }
      }
      
      // Guardar cambios de evaluaciones de productos
      for (const producto of editableProducts) {
        if (producto.evaluacion && producto.id) {
          try {
            await apiRequest(`/api/visitas-tecnicas/evaluaciones/${producto.id}`, {
              method: 'PATCH',
              body: JSON.stringify(producto.evaluacion),
              headers: { 'Content-Type': 'application/json' }
            });
          } catch (err) {
            console.error('Error updating product evaluation:', err);
          }
        }
      }
      
      await onSave({
        ...visita,
        ...editData,
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const getEvaluationImages = (evaluacion: any): string[] => {
    if (!evaluacion) return [];
    return evaluacion.imagenesUrls || evaluacion.imagenes || evaluacion.evidencias || [];
  };
  
  const visibleExistingPhotos = existingPhotos.filter(p => !photosToDelete.includes(p.id));

  return (
    <div className="space-y-6 py-4">
      {/* Información General (Solo lectura) */}
      <div className="space-y-4">
        <h3 className="font-semibold text-sm flex items-center gap-2 text-muted-foreground">
          <Building2 className="w-4 h-4" />
          Información de la Visita
        </h3>
        <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
          <div>
            <span className="text-xs text-muted-foreground">Cliente</span>
            <p className="font-medium">{visita.cliente || 'Sin cliente'}</p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">Fecha</span>
            <p className="font-medium">{visita.fecha ? new Date(visita.fecha).toLocaleDateString('es-CL') : 'Sin fecha'}</p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">Estado</span>
            <Badge variant={visita.estado === 'completada' ? 'default' : 'secondary'}>
              {visita.estado || 'pendiente'}
            </Badge>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">Tipo</span>
            <p className="font-medium">{visita.tipoVisita || 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* Campos Editables */}
      <div className="space-y-4">
        <h3 className="font-semibold text-sm">Datos de la Obra</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="edit-nombreObra">Nombre de la Obra</Label>
            <Input
              id="edit-nombreObra"
              value={editData.nombreObra}
              onChange={(e) => setEditData(prev => ({ ...prev, nombreObra: e.target.value }))}
              data-testid="input-edit-nombre-obra"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-direccionObra">Dirección</Label>
            <Input
              id="edit-direccionObra"
              value={editData.direccionObra}
              onChange={(e) => setEditData(prev => ({ ...prev, direccionObra: e.target.value }))}
              data-testid="input-edit-direccion-obra"
            />
          </div>
        </div>
      </div>

      {/* Recepcionista */}
      <div className="space-y-4">
        <h3 className="font-semibold text-sm">Datos del Recepcionista</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="edit-recepcionistaNombre">Nombre</Label>
            <Input
              id="edit-recepcionistaNombre"
              value={editData.recepcionistaNombre}
              onChange={(e) => setEditData(prev => ({ ...prev, recepcionistaNombre: e.target.value }))}
              data-testid="input-edit-recepcionista-nombre"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-recepcionistaCargo">Cargo</Label>
            <Input
              id="edit-recepcionistaCargo"
              value={editData.recepcionistaCargo}
              onChange={(e) => setEditData(prev => ({ ...prev, recepcionistaCargo: e.target.value }))}
              data-testid="input-edit-recepcionista-cargo"
            />
          </div>
        </div>
      </div>

      {/* Fotos de la Visita */}
      <div className="space-y-4">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Camera className="w-4 h-4" />
          Fotos de la Visita ({visibleExistingPhotos.length + newPhotos.length})
        </h3>
        
        {(photosToDelete.length > 0 || newPhotos.length > 0) && (
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-xs text-amber-700 dark:text-amber-300">
            <strong>Nota:</strong> Los cambios en las fotos se aplicarán solo cuando presiones "Guardar Cambios".
          </div>
        )}
        
        {/* Fotos existentes */}
        {visibleExistingPhotos.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Fotos guardadas:</p>
            <div className="grid grid-cols-4 gap-2">
              {visibleExistingPhotos.map((photo: any) => (
                <div key={photo.id} className="relative group">
                  <img
                    src={photo.urlArchivo}
                    alt={photo.nombreArchivo || 'Foto'}
                    className="w-full h-20 object-cover rounded border cursor-pointer hover:opacity-90"
                    onClick={() => setPreviewPhoto(photo.urlArchivo)}
                  />
                  <button
                    type="button"
                    onClick={() => markPhotoForDeletion(photo.id)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Fotos marcadas para eliminar */}
        {photosToDelete.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-red-500">Fotos a eliminar al guardar:</p>
            <div className="flex gap-2 flex-wrap">
              {existingPhotos.filter(p => photosToDelete.includes(p.id)).map((photo: any) => (
                <div key={photo.id} className="relative">
                  <img
                    src={photo.urlArchivo}
                    alt={photo.nombreArchivo || 'Foto'}
                    className="w-16 h-16 object-cover rounded border opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => unmarkPhotoForDeletion(photo.id)}
                    className="absolute inset-0 flex items-center justify-center bg-black/30 text-white text-xs"
                  >
                    Restaurar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Fotos nuevas pendientes */}
        {newPhotos.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-green-600">Nuevas fotos a subir:</p>
            <div className="grid grid-cols-4 gap-2">
              {newPhotos.map((file, idx) => (
                <div key={idx} className="relative group">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="w-full h-20 object-cover rounded border"
                  />
                  <button
                    type="button"
                    onClick={() => removeNewPhoto(idx)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-0.5 truncate">
                    {file.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Input para agregar fotos */}
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Plus className="w-4 h-4 mr-1" />
            Agregar Fotos
          </Button>
          <span className="text-xs text-muted-foreground">
            JPG, PNG, WebP (máx. 10MB)
          </span>
        </div>
      </div>

      {/* Preview modal */}
      {previewPhoto && (
        <div 
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <img
            src={previewPhoto}
            alt="Vista previa"
            className="max-w-full max-h-full object-contain rounded"
          />
          <button
            onClick={() => setPreviewPhoto(null)}
            className="absolute top-4 right-4 text-white bg-black/50 rounded-full p-2"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      )}

      {/* Productos Evaluados (Editables) */}
      {editableProducts && editableProducts.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Package className="w-4 h-4" />
            Productos Evaluados ({editableProducts.length})
          </h3>
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {editableProducts.map((producto: any, idx: number) => (
              <div key={producto.id || idx} className="p-3 border rounded-lg bg-background">
                <div 
                  className="flex items-start justify-between cursor-pointer"
                  onClick={() => setExpandedProductId(expandedProductId === producto.id ? null : producto.id)}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {producto.sku && <Badge variant="outline" className="font-mono text-xs">{producto.sku}</Badge>}
                      <Badge variant="secondary" className="text-xs">{producto.formato || 'N/A'}</Badge>
                      {producto.isCustomProduct && <Badge variant="default" className="text-xs">Personalizado</Badge>}
                    </div>
                    <p className="font-medium text-sm">{producto.name || producto.productoManual || 'Producto sin nombre'}</p>
                  </div>
                  <Button variant="ghost" size="sm">
                    {expandedProductId === producto.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </Button>
                </div>
                
                {/* Evaluación Editable - Expandible */}
                {expandedProductId === producto.id && (
                  <div className="mt-3 pt-3 border-t space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Aplicación</Label>
                        <Select
                          value={producto.evaluacion?.aplicacion || ''}
                          onValueChange={(value) => updateProductEvaluation(producto.id, 'aplicacion', value)}
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="Seleccionar" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="correcta">Correcta</SelectItem>
                            <SelectItem value="incorrecta">Incorrecta</SelectItem>
                            <SelectItem value="parcial">Parcial</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-1">
                        <Label className="text-xs">Clima</Label>
                        <Select
                          value={producto.evaluacion?.condicionesClimaticas || ''}
                          onValueChange={(value) => updateProductEvaluation(producto.id, 'condicionesClimaticas', value)}
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="Seleccionar" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="soleado">Soleado</SelectItem>
                            <SelectItem value="nublado">Nublado</SelectItem>
                            <SelectItem value="lluvioso">Lluvioso</SelectItem>
                            <SelectItem value="viento">Con viento</SelectItem>
                            <SelectItem value="humedo">Húmedo</SelectItem>
                            <SelectItem value="test">Test</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <Label className="text-xs">Observaciones Técnicas</Label>
                      <Textarea
                        value={producto.evaluacion?.observacionesTecnicas || ''}
                        onChange={(e) => updateProductEvaluation(producto.id, 'observacionesTecnicas', e.target.value)}
                        rows={2}
                        className="text-sm"
                        placeholder="Ingrese observaciones técnicas..."
                      />
                    </div>
                    
                    {/* Imágenes existentes */}
                    {(() => {
                      const images = getEvaluationImages(producto.evaluacion);
                      return images.length > 0 ? (
                        <div className="mt-2">
                          <Label className="text-xs">Fotos ({images.length})</Label>
                          <div className="flex gap-2 flex-wrap mt-1">
                            {images.map((url: string, imgIdx: number) => (
                              <img 
                                key={imgIdx} 
                                src={url} 
                                alt={`Foto ${imgIdx + 1}`}
                                className="w-16 h-16 object-cover rounded border cursor-pointer hover:opacity-80"
                                onClick={() => setPreviewPhoto(url)}
                              />
                            ))}
                          </div>
                        </div>
                      ) : null;
                    })()}
                  </div>
                )}
                
                {/* Resumen cuando está colapsado */}
                {expandedProductId !== producto.id && producto.evaluacion && (
                  <div className="mt-2 pt-2 border-t text-xs text-muted-foreground">
                    {producto.evaluacion.aplicacion && (
                      <span className="mr-3">Aplicación: {producto.evaluacion.aplicacion}</span>
                    )}
                    {producto.evaluacion.condicionesClimaticas && (
                      <span>Clima: {producto.evaluacion.condicionesClimaticas}</span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Observaciones Generales */}
      <div className="space-y-2">
        <Label htmlFor="edit-observaciones">Observaciones Generales</Label>
        <Textarea
          id="edit-observaciones"
          value={editData.observacionesGenerales}
          onChange={(e) => setEditData(prev => ({ ...prev, observacionesGenerales: e.target.value }))}
          rows={4}
          data-testid="input-edit-observaciones"
        />
      </div>

      {/* Botones */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button variant="outline" onClick={onCancel} data-testid="button-cancel-edit">
          Cancelar
        </Button>
        <Button onClick={handleSave} disabled={isSaving} data-testid="button-save-edit">
          {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Guardar Cambios
        </Button>
      </div>
    </div>
  );
}