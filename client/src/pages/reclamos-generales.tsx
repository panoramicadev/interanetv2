import { useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { useLocation, useSearch } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Plus, 
  FileText, 
  User,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  X,
  Camera,
  Loader2,
  Upload,
  Image as ImageIcon,
  Trash2,
  Eye,
  AlertCircle,
  Building2,
  XCircle,
  MoreVertical,
  Edit,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Download,
  ArrowLeft,
  FlaskConical,
  Factory,
  Wrench,
  MessageSquare,
  Handshake,
  UserCheck
} from "lucide-react";
import type { ReclamoGeneral, ReclamoGeneralPhoto } from "@shared/schema";
import { RECLAMOS_AREAS, AREA_LABELS, getAreaLabel, getRoleArea } from "@shared/reclamosAreas";
import { format } from "date-fns";
import { ICONO_CHIP, ICONO_CHIP_ICONO } from "@/lib/icono-chip";
import { ReclamoChat } from "@/components/reclamos/reclamo-chat";
import TarjetaKpi from "@/components/dashboard/kpi-simple-card";
import { YearMonthSelector, type YearMonthSelection } from "@/components/dashboard/year-month-selector";
import { gastosDatesFromSelection } from "@/contexts/FilterContext";
import { clienteDelReclamo, etiquetaNumeroReclamo } from "@/lib/reclamo-numero";
import { es } from "date-fns/locale";

interface Client {
  id: string;
  nokoen: string;
  koen: string;
}

interface ReclamoWithDetails extends ReclamoGeneral {
  photos: ReclamoGeneralPhoto[];
  historial: Array<{
    id: string;
    estadoAnterior: string | null;
    estadoNuevo: string;
    userName: string;
    notas: string | null;
    createdAt: string;
  }>;
}

// Quiénes cierran un reclamo (pedido oct-2026): el supervisor del área, el técnico
// de obra y el administrador. El servidor aplica la misma regla.
const ROLES_CIERRAN_RECLAMO = ['admin', 'supervisor', 'encargado_area', 'tecnico_obra'];

const MOTIVO_OPTIONS = [
  { value: 'etiquetado', label: 'Etiquetado', area: 'produccion' },
  { value: 'sellado', label: 'Sellado', area: 'produccion' },
  { value: 'llenado_envase', label: 'Llenado del envase', area: 'produccion' },
  { value: 'formato_envase', label: 'Formato de envase', area: 'produccion' },
  { value: 'calidad_producto', label: 'Calidad de producto', area: 'laboratorio' },
  { value: 'diferencia_color', label: 'Diferencia de color', area: 'laboratorio' },
  { value: 'pedido_incompleto', label: 'Pedido incompleto', area: 'logistica' },
  { value: 'producto_expirado', label: 'Producto expirado', area: 'logistica' },
  { value: 'estado_envase', label: 'Estado del envase no adecuado', area: 'logistica' },
  { value: 'producto_cambiado', label: 'Producto cambiado', area: 'logistica' },
  { value: 'mal_aplicacion', label: 'Mal aplicación', area: 'cliente' },
  { value: 'otro', label: 'Otro', area: null },
];

// Áreas que se eligen al registrar o validar un reclamo (oct-2026): solo estas cinco.
// Los reclamos antiguos con otras áreas (Aplicación, Materia Prima…) se siguen
// mostrando con su nombre a través de AREA_LABELS.
const AREA_ASIGNADA_OPTIONS = [
  { value: RECLAMOS_AREAS.LABORATORIO, label: AREA_LABELS[RECLAMOS_AREAS.LABORATORIO] },
  { value: RECLAMOS_AREAS.PRODUCCION, label: AREA_LABELS[RECLAMOS_AREAS.PRODUCCION] },
  { value: RECLAMOS_AREAS.LOGISTICA, label: AREA_LABELS[RECLAMOS_AREAS.LOGISTICA] },
  { value: RECLAMOS_AREAS.CLIENTE, label: AREA_LABELS[RECLAMOS_AREAS.CLIENTE] },
  { value: RECLAMOS_AREAS.COMERCIAL, label: AREA_LABELS[RECLAMOS_AREAS.COMERCIAL] },
];

// Prioridad/gravedad salió (nov-2026): ya no es un atributo de los reclamos. La columna
// sigue siendo obligatoria en la base, así que el formulario manda 'media' sin preguntar.

const TIPO_RECLAMO_OPTIONS = [
  { value: 'calidad_producto', label: 'Calidad de Producto' },
  { value: 'color', label: 'Color' },
  { value: 'tiempo_entrega', label: 'Tiempo de Entrega' },
  { value: 'cantidad_faltante', label: 'Cantidad Faltante' },
  { value: 'empaque_dañado', label: 'Empaque Dañado' },
  { value: 'producto_incorrecto', label: 'Producto Incorrecto' },
  { value: 'aplicacion', label: 'Aplicación' },
  { value: 'otro', label: 'Otro' },
];

const CATEGORIA_RESPONSABLE_OPTIONS = [
  { value: RECLAMOS_AREAS.PRODUCCION, label: AREA_LABELS[RECLAMOS_AREAS.PRODUCCION] },
  { value: RECLAMOS_AREAS.LABORATORIO, label: AREA_LABELS[RECLAMOS_AREAS.LABORATORIO] },
  { value: RECLAMOS_AREAS.LOGISTICA, label: AREA_LABELS[RECLAMOS_AREAS.LOGISTICA] },
  { value: RECLAMOS_AREAS.APLICACION, label: AREA_LABELS[RECLAMOS_AREAS.APLICACION] },
];

// La validación técnica deriva a las mismas cinco áreas del formulario.
const VALIDACION_AREA_OPTIONS = AREA_ASIGNADA_OPTIONS;

// Estados (nov-2026): gris al registrarse, naranjo de marca mientras se trabaja
// (cada área con su ícono), verde al resolverse y negro al cerrarse.
// Sin relleno de color (pedido del usuario): solo el texto y el borde llevan el tono,
// salvo Cerrado, que va en negro sólido con letra blanca.
const CHIP_EN_PROCESO = 'text-[#c2410c] ring-orange-200 dark:text-orange-300 dark:ring-orange-900';
const ESTADO_LABELS: Record<string, { label: string; color: string; icon: any }> = {
  'registrado': {
    label: 'Registrado',
    color: 'text-slate-600 ring-slate-200 dark:text-slate-300 dark:ring-slate-700',
    icon: FileText
  },
  'en_revision_tecnica': {
    label: 'En Revisión Técnica',
    color: CHIP_EN_PROCESO,
    icon: Wrench
  },
  'en_laboratorio': {
    label: 'En Laboratorio',
    color: CHIP_EN_PROCESO,
    icon: FlaskConical
  },
  'en_area_responsable': {
    label: 'En Área Responsable',
    color: CHIP_EN_PROCESO,
    icon: Building2
  },
  'en_produccion': {
    label: 'En Producción',
    color: CHIP_EN_PROCESO,
    icon: Factory
  },
  'cerrado': {
    label: 'Cerrado',
    color: 'bg-[#0a0a0a] text-white ring-[#0a0a0a] dark:bg-slate-100 dark:text-slate-900 dark:ring-slate-100',
    icon: CheckCheck
  },
};

/**
 * Resuelto y Cerrado son lo mismo (nov-2026): el reclamo queda cerrado al registrar la
 * solución. Los que se guardaron como 'resuelto' antes del cambio se muestran como Cerrado.
 */
const estadoVisible = (estado?: string | null) => (estado === 'resuelto' ? 'cerrado' : estado || '');
const estaCerrado = (estado?: string | null) => estadoVisible(estado) === 'cerrado';

/** Chip de estado: MAYÚSCULAS con ícono, como el EstadoChip de Rendición de Gastos. */
function EstadoReclamoChip({ estado, conIcono = true, sobreOscuro = false, testId }: { estado: string; conIcono?: boolean; sobreOscuro?: boolean; testId?: string }) {
  const e = ESTADO_LABELS[estadoVisible(estado)];
  if (!e) return null;
  const Icono = e.icon;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset ${sobreOscuro ? 'text-white ring-white/25' : e.color}`}
      data-testid={testId}
    >
      {conIcono && <Icono className="h-3 w-3" aria-hidden />}
      {e.label}
    </span>
  );
}

// Organizational roles constant
const organizationalRoles = ['produccion', 'logistica_bodega', 'planificacion', 'bodega_materias_primas', 'prevencion_riesgos'];

// Portal-based file picker that lives outside modal DOM tree
interface PortaledFilePickerProps {
  inputRef: React.RefObject<HTMLInputElement>;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  accept?: string;
  multiple?: boolean;
}

function PortaledFilePicker({ inputRef, onChange, accept = "image/*", multiple = true }: PortaledFilePickerProps) {
  return createPortal(
    <input
      ref={inputRef}
      type="file"
      accept={accept}
      multiple={multiple}
      onChange={onChange}
      className="hidden"
      style={{ display: 'none', position: 'absolute', left: '-9999px' }}
    />,
    document.body
  );
}

/** Busca por N° de reclamo (con o sin "N°"), nombre o RUT del cliente, y descripción. */
function coincideBusqueda(reclamo: ReclamoGeneral, termino: string): boolean {
  const t = termino.trim().toLowerCase().replace(/^n[°º]\s*/, "");
  if (!t) return true;
  const cliente = clienteDelReclamo(reclamo);
  return [reclamo.numeroTrazabilidad, cliente.nombre, cliente.rut, reclamo.description]
    .some((campo) => (campo || "").toLowerCase().includes(t));
}

type FiltroTarjeta = 'abiertos' | 'mensajes' | 'laboratorio' | 'sla' | 'cerrados' | null;

// Marca de la tarjeta de arriba que está filtrando la lista.
const TARJETA_ACTIVA = "ring-2 ring-[#fd6301] ring-offset-2 dark:ring-offset-slate-950";

export default function ReclamosGeneralesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [filterTab, setFilterTab] = useState(() => {
    // Initialize with "asignados-area" for area, laboratorio, jefe_planta, and organizational roles
    if (user?.role === 'laboratorio' || user?.role === 'jefe_planta' || user?.role?.startsWith('area_') || (user?.role && organizationalRoles.includes(user.role))) {
      return 'asignados-area';
    }
    return 'todos';
  });
  const [filtroTarjeta, setFiltroTarjeta] = useState<FiltroTarjeta>(null);
  // Período con el mismo selector del dashboard principal, solo por año y mes.
  // Sin elección = todo el histórico. Filtra por fecha de registro del reclamo.
  const [periodoSel, setPeriodoSel] = useState<YearMonthSelection | null>(null);
  // Vendedores y técnicos de obra no ven las tarjetas de indicadores.
  const muestraTarjetas = user?.role !== 'salesperson' && user?.role !== 'tecnico_obra';
  const [showNewReclamoModal, setShowNewReclamoModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCerrarModal, setShowCerrarModal] = useState(false);
  const [showResolucionLaboratorioModal, setShowResolucionLaboratorioModalRaw] = useState(false);
  const resolucionModalRef = useRef(false);
  
  const setShowResolucionLaboratorioModal = (value: boolean | ((prev: boolean) => boolean)) => {
    const newValue = typeof value === 'function' ? value(resolucionModalRef.current) : value;
    console.log('[DEBUG] setShowResolucionLaboratorioModal called:', newValue, new Error().stack?.split('\n').slice(1, 4).join(' | '));
    resolucionModalRef.current = newValue;
    setShowResolucionLaboratorioModalRaw(newValue);
  };
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ url: string; description?: string } | null>(null);
  const [showResolucionViewModal, setShowResolucionViewModal] = useState(false);
  
  // Refs to prevent modal closure when interacting with file upload areas
  const resolucionUploadContainerRef = useRef<HTMLDivElement>(null);
  const cerrarUploadContainerRef = useRef<HTMLDivElement>(null);
  const isFilePickerOpenRef = useRef(false);
  const [showValidacionTecnicaModal, setShowValidacionTecnicaModal] = useState(false);
  const [selectedReclamoId, setSelectedReclamoId] = useState<string | null>(null);
  const [resumenExpanded, setResumenExpanded] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [validacionProcede, setValidacionProcede] = useState<boolean | null>(null);
  const [validacionAreaResponsable, setValidacionAreaResponsable] = useState("");
  const [validacionNotas, setValidacionNotas] = useState("");
  const [informeResolutivo, setInformeResolutivo] = useState("");
  const [informeLaboratorio, setInformeLaboratorio] = useState("");
  const [categoriaResponsable, setCategoriaResponsable] = useState("");
  const [resolucionPhotos, setResolucionPhotos] = useState<File[]>([]);
  const [resolucionPreviewUrls, setResolucionPreviewUrls] = useState<string[]>([]);
  const [resolucionDocuments, setResolucionDocuments] = useState<File[]>([]);
  const [resolucionUploadProgress, setResolucionUploadProgress] = useState({ current: 0, total: 0 });
  const resolucionFileInputRef = useRef<HTMLInputElement>(null);
  const resolucionDocInputRef = useRef<HTMLInputElement>(null);
  const [cerrarPhotos, setCerrarPhotos] = useState<File[]>([]);
  const [cerrarPreviewUrls, setCerrarPreviewUrls] = useState<string[]>([]);
  const [cerrarUploadProgress, setCerrarUploadProgress] = useState({ current: 0, total: 0 });
  const cerrarFileInputRef = useRef<HTMLInputElement>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterEstado, setFilterEstado] = useState<string>("all");
  
  // Form states
  const [formData, setFormData] = useState({
    clientName: '',
    clientRut: '',
    clientEmail: '',
    clientPhone: '',
    clientAddress: '',
    productName: '',
    productSku: '',
    lote: '',
    motivo: '',
    areaAsignadaInicial: '',
    description: '',
    gravedad: 'media',
    vendedorAsignadoId: '',
    supervisorId: '',
  });
  
  // Asignar o cambiar vendedor de un reclamo que ya existe (abierto o cerrado).
  const [showAsignarVendedor, setShowAsignarVendedor] = useState(false);
  const [asignarVendedorForm, setAsignarVendedorForm] = useState({ vendedorAsignadoId: '', supervisorId: '' });

  // Vendedores y supervisores asignables (dic-2026). Al elegir el vendedor se
  // propone el supervisor que tiene registrado; se puede cambiar.
  const { data: opcionesVendedor } = useQuery<{
    vendedores: Array<{ id: string; nombre: string; supervisorId: string | null }>;
    supervisores: Array<{ id: string; nombre: string }>;
  }>({
    queryKey: ['/api/reclamos-generales/opciones-vendedor'],
    enabled: showNewReclamoModal || showAsignarVendedor,
    staleTime: 5 * 60 * 1000,
  });
  const vendedoresReclamo = opcionesVendedor?.vendedores ?? [];
  const supervisoresReclamo = opcionesVendedor?.supervisores ?? [];
  const elegirVendedor = (id: string) => {
    const v = vendedoresReclamo.find((x) => x.id === id);
    setFormData(prev => ({ ...prev, vendedorAsignadoId: id, supervisorId: v?.supervisorId || '' }));
  };
  // Si un vendedor abre un reclamo nuevo, queda propuesto él mismo.
  useEffect(() => {
    if (!showNewReclamoModal || isEditMode || formData.vendedorAsignadoId || !user?.id) return;
    const yo = vendedoresReclamo.find((v) => v.id === user.id);
    if (yo) setFormData(prev => ({ ...prev, vendedorAsignadoId: yo.id, supervisorId: yo.supervisorId || '' }));
  }, [showNewReclamoModal, isEditMode, vendedoresReclamo, user?.id]);

  const [clientSearchTerm, setClientSearchTerm] = useState("");
  const [debouncedClientSearchTerm, setDebouncedClientSearchTerm] = useState("");
  const [showClientDropdown, setShowClientDropdown] = useState(false);

  // Producto afectado: se busca entre los productos que aparecen en facturas. Si no
  // está, queda escrito a mano (el nombre que se tipeó, sin SKU).
  const [showProductoDropdown, setShowProductoDropdown] = useState(false);
  const [productoBusqueda, setProductoBusqueda] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setProductoBusqueda(formData.productName.trim()), 300);
    return () => clearTimeout(t);
  }, [formData.productName]);
  const { data: productosFacturados = [], isFetching: buscandoProductos } = useQuery<Array<{ name: string; code: string }>>({
    queryKey: ['/api/products/search', productoBusqueda],
    queryFn: async () => {
      const res = await fetch(`/api/products/search?q=${encodeURIComponent(productoBusqueda)}`, { credentials: 'include' });
      return res.ok ? res.json() : [];
    },
    enabled: showProductoDropdown && productoBusqueda.length >= 2,
    staleTime: 60_000,
  });
  const [manualClientEntry, setManualClientEntry] = useState(false);
  const clientDropdownRef = useRef<HTMLDivElement>(null);
  
  // Photo upload states
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Debounce client search term (same as tomador-pedidos)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedClientSearchTerm(clientSearchTerm);
    }, 300);
    
    return () => clearTimeout(timer);
  }, [clientSearchTerm]);

  // Reset resumen expanded state when modal closes or reclamo changes
  useEffect(() => {
    if (!showDetailModal || !selectedReclamoId) {
      setResumenExpanded(false);
    }
  }, [showDetailModal, selectedReclamoId]);

  // Compress image function
  const compressImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          // Resize if larger than 1920px
          const maxDimension = 1920;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = (height / width) * maxDimension;
              width = maxDimension;
            } else {
              width = (width / height) * maxDimension;
              height = maxDimension;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('No se pudo obtener contexto del canvas'));
            return;
          }
          
          ctx.drawImage(img, 0, 0, width, height);
          
          // Compress to JPEG with 0.8 quality
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          resolve(compressedDataUrl);
        };
        img.onerror = () => reject(new Error('Error al cargar imagen'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Error al leer archivo'));
      reader.readAsDataURL(file);
    });
  };

  // Get user's reclamos
  const { data: reclamos = [], isLoading: reclamosLoading } = useQuery<ReclamoGeneral[]>({
    queryKey: ['/api/reclamos-generales', 'vendedorId', user?.id, 'role', user?.role],
    queryFn: async () => {
      const params = new URLSearchParams();
      // Técnico de obra, laboratorio, admin, supervisor, jefe_planta y roles organizacionales ven todos los reclamos
      // Roles de área también ven todos para poder filtrar por su área
      //
      // El vendedor también: un reclamo de obra lo levanta quien esté en terreno,
      // pero el seguimiento lo hace el que atiende a la constructora, así que
      // limitarlo a los propios dejaba casos ciegos. Sus pestañas siguen
      // separando "Mis reclamos" de la cola completa.
      const rolesQueVenTodos = [
        'tecnico_obra',
        'laboratorio',
        'admin',
        'supervisor',
        'encargado_area',
        'salesperson',
        'jefe_planta',
        'produccion',
        'logistica_bodega',
        'planificacion',
        'bodega_materias_primas',
        'prevencion_riesgos'
      ];
      const esRolDeArea = user?.role?.startsWith('area_');
      
      if (user?.id && !rolesQueVenTodos.includes(user.role!) && !esRolDeArea) {
        params.append('vendedorId', user.id);
      }
      const url = `/api/reclamos-generales?${params.toString()}`;
      const response = await fetch(url, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al obtener reclamos');
      return response.json();
    },
    enabled: !!user && (
      user.role === 'salesperson' || 
      user.role === 'admin' || 
      (user.role === 'supervisor' || user.role === 'encargado_area') || 
      user.role === 'tecnico_obra' || 
      user.role === 'laboratorio' || 
      user.role === 'jefe_planta' ||
      user.role === 'produccion' ||
      user.role === 'logistica_bodega' ||
      user.role === 'planificacion' ||
      user.role === 'bodega_materias_primas' ||
      user.role === 'prevencion_riesgos' ||
      user.role?.startsWith('area_')
    ),
  });

  // Get reclamo details
  const { data: reclamoDetails, isLoading: detailsLoading} = useQuery<ReclamoWithDetails>({
    queryKey: ['/api/reclamos-generales', selectedReclamoId, 'details'],
    queryFn: async () => {
      const response = await fetch(`/api/reclamos-generales/${selectedReclamoId}/details`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al obtener detalles del reclamo');
      return response.json();
    },
    enabled: !!selectedReclamoId && typeof selectedReclamoId === 'string',
  });

  // Get resolución photos
  const { data: resolucionPhotosData = [], isLoading: resolucionPhotosLoading } = useQuery<any[]>({
    queryKey: ['/api/reclamos-generales', selectedReclamoId, 'resolucion-photos'],
    queryFn: async () => {
      const response = await fetch(`/api/reclamos-generales/${selectedReclamoId}/resolucion-photos`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al obtener fotos de resolución');
      return response.json();
    },
    enabled: !!selectedReclamoId && typeof selectedReclamoId === 'string' && showResolucionViewModal,
  });

  // Get clients for dropdown (same structure as tomador-pedidos)
  const { data: clientsData, isLoading: clientsLoading } = useQuery({
    queryKey: ['/api/clients', { search: debouncedClientSearchTerm }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (debouncedClientSearchTerm) params.set('search', debouncedClientSearchTerm);
      params.set('limit', '50'); // Limit results for performance
      params.set('offset', '0'); // Always start from first page
      
      const response = await fetch(`/api/clients?${params}`, { credentials: 'include' });
      if (!response.ok) {
        throw new Error('Failed to fetch clients');
      }
      return response.json() as Promise<{
        clients: Client[];
        totalCount: number;
        currentPage: number;
        totalPages: number;
      }>;
    },
    enabled: debouncedClientSearchTerm.length >= 2, // Only search when user has typed at least 2 characters
  });
  
  // Extract clients array from response (same as tomador-pedidos)
  const clients = clientsData?.clients || [];

  // Create reclamo mutation
  const createReclamoMutation = useMutation({
    mutationFn: async (data: any): Promise<ReclamoGeneral> => {
      const response = await apiRequest('/api/reclamos-generales', {
        method: 'POST',
        data: data,
      });
      return await response.json();
    },
    onSuccess: async (reclamo: ReclamoGeneral) => {
      console.log('Reclamo creado con ID:', reclamo.id);
      
      // Upload photos if any (using compressed previews)
      if (previewUrls.length > 0) {
        setUploadProgress({ current: 0, total: previewUrls.length });
        
        try {
          // Upload all photos - abort on first failure
          for (let i = 0; i < previewUrls.length; i++) {
            await apiRequest(`/api/reclamos-generales/${reclamo.id}/photos`, {
              method: 'POST',
              data: {
                photoUrl: previewUrls[i],
                description: selectedFiles[i]?.name || `Foto ${i + 1}`,
              },
            });
            setUploadProgress({ current: i + 1, total: previewUrls.length });
          }
          
          // All photos uploaded successfully
          queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
          toast({
            title: "Reclamo creado",
            description: `El reclamo ha sido registrado exitosamente con ${previewUrls.length} foto(s).`,
          });
          resetForm();
          setShowNewReclamoModal(false);
          setUploadProgress({ current: 0, total: 0 });
          
        } catch (error) {
          // Photo upload failed - rollback by deleting the reclamo
          setUploadProgress({ current: 0, total: 0 });
          console.error('Error uploading photos, rolling back reclamo:', error);
          
          try {
            // Delete the reclamo that was just created
            await apiRequest(`/api/reclamos-generales/${reclamo.id}`, {
              method: 'DELETE',
            });
            
            toast({
              title: "Error al crear reclamo",
              description: "No se pudieron subir las fotos. Por favor, intente nuevamente.",
              variant: "destructive",
            });
          } catch (deleteError) {
            console.error('Error deleting reclamo during rollback:', deleteError);
            toast({
              title: "Error crítico",
              description: "Hubo un problema al crear el reclamo. Por favor, contacte al administrador.",
              variant: "destructive",
            });
          }
          
          // Invalidate queries to refresh the list
          queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
        }
      }
    },
    onError: (error: any) => {
      setUploadProgress({ current: 0, total: 0 });
      toast({
        title: "Error",
        description: error.message || "No se pudo crear el reclamo",
        variant: "destructive",
      });
    },
  });

  // Update reclamo mutation
  const updateReclamoMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }): Promise<ReclamoGeneral> => {
      const response = await apiRequest(`/api/reclamos-generales/${id}`, {
        method: 'PATCH',
        data: data,
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
      toast({
        title: "Reclamo actualizado",
        description: "El reclamo ha sido actualizado exitosamente.",
      });
      resetForm();
      setShowNewReclamoModal(false);
      setIsEditMode(false);
      setSelectedReclamoId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el reclamo",
        variant: "destructive",
      });
    },
  });

  // Solución comercial (dic-2026): la responden el vendedor, el supervisor o un admin
  // una vez cerrado el reclamo.
  const [solucionComercialTexto, setSolucionComercialTexto] = useState("");
  const [editandoSolucionComercial, setEditandoSolucionComercial] = useState(false);
  useEffect(() => {
    setSolucionComercialTexto("");
    setEditandoSolucionComercial(false);
  }, [selectedReclamoId]);
  const solucionComercialMutation = useMutation({
    mutationFn: async ({ reclamoId, solucionComercial }: { reclamoId: string; solucionComercial: string }) => {
      const response = await apiRequest(`/api/reclamos-generales/${reclamoId}/solucion-comercial`, {
        method: 'POST',
        data: { solucionComercial },
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
      setSolucionComercialTexto("");
      setEditandoSolucionComercial(false);
      toast({ title: "Solución comercial guardada", description: "Quedó registrada en el reclamo." });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "No se pudo guardar la solución comercial",
        variant: "destructive",
      });
    },
  });

  const asignarVendedorMutation = useMutation({
    mutationFn: async ({ reclamoId, vendedorAsignadoId, supervisorId }: { reclamoId: string; vendedorAsignadoId: string; supervisorId: string }) => {
      const response = await apiRequest(`/api/reclamos-generales/${reclamoId}/vendedor`, {
        method: 'POST',
        data: { vendedorAsignadoId, supervisorId },
      });
      return await response.json();
    },
    onSuccess: (reclamo: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
      setShowAsignarVendedor(false);
      const cerrado = ['cerrado', 'resuelto'].includes(reclamo?.estado) && !reclamo?.solucionComercial;
      toast({
        title: "Vendedor asignado",
        description: cerrado
          ? "Se les avisó al vendedor y al supervisor que falta la solución comercial."
          : "Cuando se cierre el reclamo, se les avisará para la solución comercial.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "No se pudo asignar el vendedor",
        variant: "destructive",
      });
    },
  });

  // Cerrar reclamo mutation
  const cerrarReclamoMutation = useMutation({
    mutationFn: async ({ reclamoId, notas, photos }: { reclamoId: string; notas: string; photos: Array<{ photoUrl: string; description?: string }> }) => {
      const response = await apiRequest(`/api/reclamos-generales/${reclamoId}/cerrar`, {
        method: 'POST',
        data: { notas, photos },
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
      toast({
        title: "Reclamo cerrado",
        description: "El reclamo ha sido cerrado exitosamente.",
      });
      setShowCerrarModal(false);
      setInformeResolutivo("");
      setCerrarPhotos([]);
      setCerrarPreviewUrls([]);
      setCerrarUploadProgress({ current: 0, total: 0 });
      setSelectedReclamoId(null);
    },
    onError: (error) => {
      setCerrarUploadProgress({ current: 0, total: 0 });
      toast({
        title: "Error",
        description: (error as any)?.message || "No se pudo cerrar el reclamo",
        variant: "destructive",
      });
    },
  });

  // Subir resolución del laboratorio con evidencia
  const resolucionLaboratorioMutation = useMutation({
    mutationFn: async ({ reclamoId, informe, categoriaResponsable, photos, documents }: { 
      reclamoId: string; 
      informe: string; 
      categoriaResponsable?: string; 
      photos: Array<{ photoUrl: string; description?: string }>;
      documents?: Array<{ fileName: string; fileData: string; mimeType: string }>;
    }) => {
      const response = await apiRequest(`/api/reclamos-generales/${reclamoId}/resolucion-laboratorio`, {
        method: 'POST',
        data: { informe, categoriaResponsable, photos, documents },
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
      toast({
        title: "Resolución enviada",
        description: "La resolución del laboratorio ha sido registrada con éxito.",
      });
      setShowResolucionLaboratorioModal(false);
      setInformeLaboratorio("");
      setCategoriaResponsable("");
      setResolucionPhotos([]);
      setResolucionPreviewUrls([]);
      setResolucionDocuments([]);
      setResolucionUploadProgress({ current: 0, total: 0 });
      setSelectedReclamoId(null);
    },
    onError: (error) => {
      setResolucionUploadProgress({ current: 0, total: 0 });
      toast({
        title: "Error",
        description: (error as any)?.message || "No se pudo subir la resolución",
        variant: "destructive",
      });
    },
  });

  // Subir resolución del área responsable con evidencia
  const resolucionAreaMutation = useMutation({
    mutationFn: async ({ reclamoId, resolucionDescripcion, photos, documents }: { 
      reclamoId: string; 
      resolucionDescripcion: string; 
      photos: Array<{ photoUrl: string; description?: string }>;
      documents?: Array<{ fileName: string; fileData: string; mimeType: string }>;
    }) => {
      const response = await apiRequest(`/api/reclamos-generales/${reclamoId}/resolucion-area`, {
        method: 'POST',
        data: { resolucionDescripcion, photos, documents },
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
      toast({
        title: "Resolución enviada",
        description: "La resolución del área responsable ha sido registrada con éxito.",
      });
      setShowResolucionLaboratorioModal(false);
      setInformeLaboratorio("");
      setResolucionPhotos([]);
      setResolucionPreviewUrls([]);
      setResolucionDocuments([]);
      setResolucionUploadProgress({ current: 0, total: 0 });
      setSelectedReclamoId(null);
    },
    onError: (error) => {
      setResolucionUploadProgress({ current: 0, total: 0 });
      toast({
        title: "Error",
        description: (error as any)?.message || "No se pudo subir la resolución",
        variant: "destructive",
      });
    },
  });

  // Derivar a laboratorio mutation
  const derivarLaboratorioMutation = useMutation({
    mutationFn: async (reclamoId: string) => {
      const response = await apiRequest(`/api/reclamos-generales/${reclamoId}/derivar-laboratorio`, {
        method: 'POST',
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
      toast({
        title: "Reclamo derivado",
        description: "El reclamo ha sido derivado a laboratorio exitosamente.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo derivar el reclamo a laboratorio",
        variant: "destructive",
      });
    },
  });

  // Delete reclamo mutation (solo admin y tecnico_obra)
  const deleteReclamoMutation = useMutation({
    mutationFn: async (reclamoId: string) => {
      await apiRequest(`/api/reclamos-generales/${reclamoId}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
      toast({
        title: "Reclamo eliminado",
        description: "El reclamo ha sido eliminado exitosamente.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo eliminar el reclamo",
        variant: "destructive",
      });
    },
  });

  // Validar reclamo mutation (solo tecnico_obra)
  const validarReclamoMutation = useMutation({
    mutationFn: async ({ reclamoId, procede, areaResponsable, notas }: { 
      reclamoId: string; 
      procede: boolean; 
      areaResponsable?: string; 
      notas: string;
    }) => {
      const response = await apiRequest(`/api/reclamos-generales/${reclamoId}/validacion-tecnica`, {
        method: 'POST',
        data: { procede, areaResponsable, notas },
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reclamos-generales'] });
      toast({
        title: "Validación registrada",
        description: "La validación técnica ha sido registrada exitosamente.",
      });
      setShowValidacionTecnicaModal(false);
      setValidacionProcede(null);
      setValidacionAreaResponsable("");
      setValidacionNotas("");
      setSelectedReclamoId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo registrar la validación",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      clientName: '',
      clientRut: '',
      clientEmail: '',
      clientPhone: '',
      clientAddress: '',
      productName: '',
      productSku: '',
      lote: '',
      motivo: '',
      areaAsignadaInicial: '',
      description: '',
      gravedad: 'media',
      vendedorAsignadoId: '',
      supervisorId: '',
    });
    setClientSearchTerm('');
    setManualClientEntry(false);
    setSelectedFiles([]);
    setPreviewUrls([]);
    setUploadProgress({ current: 0, total: 0 });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length !== files.length) {
      toast({
        title: "Advertencia",
        description: "Solo se aceptan archivos de imagen",
        variant: "destructive",
      });
    }
    
    if (imageFiles.length === 0) return;
    
    // Compress and create preview URLs
    toast({
      title: "Procesando imágenes",
      description: `Comprimiendo ${imageFiles.length} imagen(es)...`,
    });
    
    const newFiles: File[] = [];
    const newPreviews: string[] = [];
    
    for (const file of imageFiles) {
      try {
        const compressedUrl = await compressImage(file);
        newFiles.push(file);
        newPreviews.push(compressedUrl);
      } catch (error) {
        console.error('Error comprimiendo imagen:', error);
        toast({
          title: "Error",
          description: `No se pudo procesar ${file.name}. Intente con otra imagen.`,
          variant: "destructive",
        });
      }
    }
    
    // Only add files that were successfully compressed
    if (newFiles.length > 0) {
      setSelectedFiles(prev => [...prev, ...newFiles]);
      setPreviewUrls(prev => [...prev, ...newPreviews]);
    }
    
    // Clear the file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  // Funciones para fotos de evidencia de resolución del laboratorio
  const handleResolucionFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('[DEBUG] handleResolucionFileSelect called, files:', e.target.files?.length);
    e.stopPropagation();
    const files = Array.from(e.target.files || []);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length !== files.length) {
      toast({
        title: "Advertencia",
        description: "Solo se aceptan archivos de imagen",
        variant: "destructive",
      });
    }
    
    if (imageFiles.length === 0) return;
    
    // Compress and create preview URLs
    toast({
      title: "Procesando imágenes",
      description: `Comprimiendo ${imageFiles.length} imagen(es)...`,
    });
    
    const newFiles: File[] = [];
    const newPreviews: string[] = [];
    
    for (const file of imageFiles) {
      try {
        const compressedUrl = await compressImage(file);
        newFiles.push(file);
        newPreviews.push(compressedUrl);
      } catch (error) {
        console.error('Error comprimiendo imagen:', error);
        toast({
          title: "Error",
          description: `No se pudo procesar ${file.name}. Intente con otra imagen.`,
          variant: "destructive",
        });
      }
    }
    
    // Only add files that were successfully compressed
    if (newFiles.length > 0) {
      setResolucionPhotos(prev => [...prev, ...newFiles]);
      setResolucionPreviewUrls(prev => [...prev, ...newPreviews]);
    }
    
    // Clear the file input
    if (resolucionFileInputRef.current) {
      resolucionFileInputRef.current.value = '';
    }
  };

  const removeResolucionFile = (index: number) => {
    setResolucionPhotos(prev => prev.filter((_, i) => i !== index));
    setResolucionPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  // Función para manejar selección de documentos
  const handleResolucionDocSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const files = Array.from(e.target.files || []);
    const validTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    
    const docFiles = files.filter(file => validTypes.includes(file.type));
    
    if (docFiles.length !== files.length) {
      toast({
        title: "Advertencia",
        description: "Solo se aceptan archivos PDF, Word o Excel",
        variant: "destructive",
      });
    }
    
    if (docFiles.length === 0) return;
    
    // Verificar tamaño máximo (10MB por archivo)
    const validSizeFiles = docFiles.filter(file => file.size <= 10 * 1024 * 1024);
    if (validSizeFiles.length !== docFiles.length) {
      toast({
        title: "Advertencia", 
        description: "Algunos archivos exceden el límite de 10MB",
        variant: "destructive",
      });
    }
    
    if (validSizeFiles.length > 0) {
      setResolucionDocuments(prev => [...prev, ...validSizeFiles]);
      toast({
        title: "Documentos agregados",
        description: `Se agregaron ${validSizeFiles.length} documento(s)`,
      });
    }
    
    // Clear the file input
    if (resolucionDocInputRef.current) {
      resolucionDocInputRef.current.value = '';
    }
  };

  const removeResolucionDoc = (index: number) => {
    setResolucionDocuments(prev => prev.filter((_, i) => i !== index));
  };

  // Funciones para fotos de evidencia al cerrar
  const handleCerrarFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation(); // Prevent modal from closing
    const files = Array.from(e.target.files || []);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length !== files.length) {
      toast({
        title: "Advertencia",
        description: "Solo se aceptan archivos de imagen",
        variant: "destructive",
      });
    }
    
    if (imageFiles.length === 0) return;
    
    // Compress and create preview URLs
    toast({
      title: "Procesando imágenes",
      description: `Comprimiendo ${imageFiles.length} imagen(es)...`,
    });
    
    const newFiles: File[] = [];
    const newPreviews: string[] = [];
    
    for (const file of imageFiles) {
      try {
        const compressedUrl = await compressImage(file);
        newFiles.push(file);
        newPreviews.push(compressedUrl);
      } catch (error) {
        console.error('Error comprimiendo imagen:', error);
        toast({
          title: "Error",
          description: `No se pudo procesar ${file.name}. Intente con otra imagen.`,
          variant: "destructive",
        });
      }
    }
    
    // Only add files that were successfully compressed
    if (newFiles.length > 0) {
      setCerrarPhotos(prev => [...prev, ...newFiles]);
      setCerrarPreviewUrls(prev => [...prev, ...newPreviews]);
    }
    
    // Clear the file input
    if (cerrarFileInputRef.current) {
      cerrarFileInputRef.current.value = '';
    }
  };

  const removeCerrarFile = (index: number) => {
    setCerrarPhotos(prev => prev.filter((_, i) => i !== index));
    setCerrarPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmitResolucion = async () => {
    if (!informeLaboratorio.trim()) {
      toast({
        title: "Error",
        description: "Debe ingresar el informe de resolución",
        variant: "destructive",
      });
      return;
    }

    // Verificar si es un rol de área o rol organizacional
    // Jefe de planta puede dar resolución a reclamos de producción
    const isAreaRole = user?.role?.startsWith('area_') || 
                       (user?.role && organizationalRoles.includes(user.role)) ||
                       user?.role === 'jefe_planta';
    
    // Solo validar categoriaResponsable para laboratorio
    if (user?.role === 'laboratorio' && !categoriaResponsable) {
      toast({
        title: "Error",
        description: "Debe seleccionar el área responsable",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedReclamoId) return;

    // Prepare photos array (optional - can be empty)
    const photos = resolucionPreviewUrls.map(photoUrl => ({
      photoUrl,
      description: isAreaRole ? "Evidencia de resolución del área responsable" : "Evidencia de resolución del laboratorio"
    }));

    // Convert documents to base64
    const documents: Array<{ fileName: string; fileData: string; mimeType: string }> = [];
    for (const doc of resolucionDocuments) {
      try {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(doc);
        });
        documents.push({
          fileName: doc.name,
          fileData: base64,
          mimeType: doc.type
        });
      } catch (error) {
        console.error('Error reading document:', error);
      }
    }

    if (isAreaRole) {
      // Usar el endpoint de área responsable
      resolucionAreaMutation.mutate({
        reclamoId: selectedReclamoId,
        resolucionDescripcion: informeLaboratorio,
        photos,
        documents
      });
    } else {
      // Usar el endpoint de laboratorio
      resolucionLaboratorioMutation.mutate({
        reclamoId: selectedReclamoId,
        informe: informeLaboratorio,
        categoriaResponsable,
        photos,
        documents
      });
    }
  };

  const handleSubmit = () => {
    if (!formData.clientName || !formData.productName || !formData.motivo || !formData.areaAsignadaInicial || !formData.description) {
      toast({
        title: "Error",
        description: "Por favor complete todos los campos requeridos",
        variant: "destructive",
      });
      return;
    }
    
    // Vendedor obligatorio (dic-2026): quien registra puede no ser el vendedor.
    if (!formData.vendedorAsignadoId || !formData.supervisorId) {
      toast({
        title: "Falta el vendedor",
        description: !formData.vendedorAsignadoId
          ? "Asigna el vendedor del cliente antes de guardar el reclamo"
          : "Elige el supervisor del vendedor",
        variant: "destructive",
      });
      return;
    }

    if (!isEditMode && previewUrls.length === 0) {
      toast({
        title: "Error",
        description: "Debe adjuntar al menos una foto del reclamo",
        variant: "destructive",
      });
      return;
    }
    
    // Verify all files were compressed successfully (only for new uploads)
    if (!isEditMode && previewUrls.length !== selectedFiles.length) {
      toast({
        title: "Error",
        description: "Algunas fotos no se procesaron correctamente. Por favor, elimínelas y vuelva a intentar.",
        variant: "destructive",
      });
      return;
    }

    const reclamoData = {
      clientName: formData.clientName,
      clientRut: formData.clientRut || null,
      clientEmail: formData.clientEmail || null,
      clientPhone: formData.clientPhone || null,
      clientAddress: formData.clientAddress || null,
      productName: formData.productName,
      productSku: formData.productSku || null,
      lote: formData.lote || null,
      motivo: formData.motivo,
      areaAsignadaInicial: formData.areaAsignadaInicial,
      description: formData.description,
      gravedad: formData.gravedad,
      vendedorAsignadoId: formData.vendedorAsignadoId,
      supervisorId: formData.supervisorId,
    };

    if (isEditMode && selectedReclamoId) {
      updateReclamoMutation.mutate({
        id: selectedReclamoId,
        data: reclamoData,
      });
    } else {
      createReclamoMutation.mutate({
        ...reclamoData,
        estado: 'registrado',
      });
    }
  };

  // Get user's area from role using shared taxonomy
  const getUserArea = () => {
    return getRoleArea(user?.role);
  };

  // Get available tabs based on user role
  const getAvailableTabs = () => {
    const tabs = [];

    // Tabs for area, laboratorio, and organizational roles
    const isAreaRole = user?.role === 'laboratorio' || 
                       user?.role?.startsWith('area_') || 
                       organizationalRoles.includes(user?.role || '');
    
    // No hay pestaña "Todos": la lista completa es lo que se ve sin ninguna
    // pestaña marcada (filterTab = 'todos'). Tocar la pestaña activa la desmarca.
    if (user?.role === 'jefe_planta') {
      tabs.push({ value: 'asignados-area', label: 'Asignados a Producción', icon: Building2 });
    } else if (isAreaRole) {
      tabs.push({ value: 'asignados-area', label: 'Asignados a Mi Área', icon: Building2 });
    } else if (!muestraTarjetas) {
      // Solo vendedores y técnicos de obra (sin tarjetas); quien ve las tarjetas
      // filtra con ellas.
      tabs.push({ value: 'mis-reclamos', label: 'Mis Reclamos', icon: User });
    }

    // Add "Pendientes Validación" only for tecnico_obra
    if (user?.role === 'tecnico_obra') {
      tabs.push({ value: 'pendientes-validacion', label: 'Pendientes Validación', icon: Clock });
    }

    // Quien ve las tarjetas filtra con ellas; el resto conserva estas pestañas.
    if (!muestraTarjetas) {
      tabs.push(
        { value: 'cerrados', label: 'Cerrados', icon: XCircle }
      );
    }

    return tabs;
  };

  // Filter reclamos based on selected tab
  const filterByTab = (reclamos: ReclamoGeneral[]) => {
    switch (filterTab) {
      case 'todos':
        return reclamos;
      
      case 'mis-reclamos':
        return reclamos.filter(r => r.vendedorId === user?.id);
      
      case 'pendientes-validacion':
        // Only for tecnico_obra: reclamos in "registrado" state
        return reclamos.filter(r => r.estado === 'registrado');
      
      case 'asignados-area':
        if (user?.role === 'laboratorio') {
          // Laboratorio: reclamos in "en_laboratorio" state OR assigned to laboratorio area in "en_area_responsable" state
          const userArea = getUserArea();
          return reclamos.filter(r => 
            r.estado === 'en_laboratorio' || 
            (r.areaResponsableActual === userArea && r.estado === 'en_area_responsable')
          );
        } else if (user?.role === 'jefe_planta' || user?.role === 'produccion' || user?.role === 'area_produccion') {
          return reclamos.filter(r => 
            r.estado === 'en_produccion' || 
            (r.areaResponsableActual === 'produccion' && r.estado === 'en_area_responsable')
          );
        } else if (user?.role?.startsWith('area_') || (user?.role && organizationalRoles.includes(user.role))) {
          const userArea = getUserArea();
          return reclamos.filter(r => 
            r.areaResponsableActual === userArea && r.estado === 'en_area_responsable'
          );
        }
        return [];
      
      case 'cerrados':
        return reclamos.filter(r => estaCerrado(r.estado));
      
      default:
        return reclamos;
    }
  };

  // Get count for a specific tab
  const getTabCount = (tabValue: string) => {
    const filterBySpecificTab = (reclamos: ReclamoGeneral[], tab: string) => {
      switch (tab) {
        case 'todos':
          return reclamos;
        
        case 'mis-reclamos':
          return reclamos.filter(r => r.vendedorId === user?.id);
        
        case 'pendientes-validacion':
          return reclamos.filter(r => r.estado === 'registrado');
        
        case 'asignados-area':
          if (user?.role === 'laboratorio') {
            const userArea = getUserArea();
            return reclamos.filter(r => 
              r.estado === 'en_laboratorio' || 
              (r.areaResponsableActual === userArea && r.estado === 'en_area_responsable')
            );
          } else if (user?.role?.startsWith('area_') || (user?.role && organizationalRoles.includes(user.role))) {
            const userArea = getUserArea();
            return reclamos.filter(r => 
              r.areaResponsableActual === userArea && r.estado === 'en_area_responsable'
            );
          }
          return [];
        
        case 'cerrados':
          return reclamos.filter(r => estaCerrado(r.estado));
        
        default:
          return reclamos;
      }
    };

    return filterBySpecificTab(reclamos.filter(reclamo => {
      const matchesSearch = coincideBusqueda(reclamo, searchTerm);
      const matchesEstado = filterEstado === 'all' || estadoVisible(reclamo.estado) === filterEstado;
      return matchesSearch && matchesEstado;
    }), tabValue).length;
  };

  const getDaysSinceRegistro = (fecha: string) => {
    const now = new Date();
    const registro = new Date(fecha);
    const diff = Math.floor((now.getTime() - registro.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const getSLAStatus = (reclamo: ReclamoGeneral) => {
    if (estaCerrado(reclamo.estado)) return null;
    
    if (reclamo.derivadoLaboratorio && !reclamo.fechaRespuestaLaboratorio) {
      const envioDate = reclamo.fechaEnvioLaboratorio || reclamo.fechaRegistro;
      const days = getDaysSinceRegistro(envioDate ? envioDate.toString() : '');
      if (days > 3) {
        return { type: 'danger', message: `SLA vencido: ${days} días sin respuesta de laboratorio` };
      } else if (days === 3) {
        return { type: 'warning', message: 'SLA por vencer: respuesta de laboratorio pendiente' };
      }
    }

    return null;
  };

  // Las tarjetas de arriba filtran la lista con el mismo criterio con que cuentan.
  const coincideTarjeta = (reclamo: ReclamoGeneral) => {
    switch (filtroTarjeta) {
      case 'abiertos':
        return !estaCerrado(reclamo.estado);
      case 'mensajes':
        return (mensajesSinLeer[reclamo.id] ?? 0) > 0;
      case 'laboratorio':
        return reclamo.estado === 'en_laboratorio';
      case 'sla':
        return getSLAStatus(reclamo)?.type === 'danger';
      case 'cerrados':
        return estaCerrado(reclamo.estado);
      default:
        return true;
    }
  };

  // Tocar una tarjeta la marca y suelta la pestaña; tocarla de nuevo (o "Total")
  // vuelve a la lista completa.
  const elegirTarjeta = (tarjeta: FiltroTarjeta) => {
    setFilterTab('todos');
    setFiltroTarjeta((prev) => (tarjeta === null || prev === tarjeta ? null : tarjeta));
  };

  // Mensajes sin leer de cada reclamo: la etiqueta roja de su tarjeta. Es la misma
  // consulta del punto del menú, así comparten lo ya cargado.
  const { data: mensajesSinLeerData } = useQuery<{ count: number; porReclamo: Record<string, number> }>({
    queryKey: ["/api/reclamos-generales/mensajes-sin-leer"],
    refetchInterval: 60000,
  });
  const mensajesSinLeer = mensajesSinLeerData?.porReclamo ?? {};

  // Los reclamos registrados dentro del período elegido: de aquí salen las
  // tarjetas y la lista, así el número de cada tarjeta calza con lo que filtra.
  const rangoPeriodo = periodoSel ? gastosDatesFromSelection(periodoSel) : null;
  const reclamosDelPeriodo = rangoPeriodo
    ? reclamos.filter((r) => {
        if (!r.createdAt) return false;
        const dia = format(new Date(r.createdAt), "yyyy-MM-dd");
        return dia >= rangoPeriodo.diaDesde && dia <= rangoPeriodo.diaHasta;
      })
    : reclamos;
  // Solo los de reclamos que esta persona ve en la lista, para que el número
  // coincida con lo que queda al tocar la tarjeta.
  const mensajesNoAbiertos = reclamosDelPeriodo.reduce((total, r) => total + (mensajesSinLeer[r.id] ?? 0), 0);

  // El aviso de un mensaje trae ?reclamo=<id>: se abre ese reclamo directo.
  const busqueda = useSearch();
  useEffect(() => {
    const id = new URLSearchParams(busqueda).get("reclamo");
    if (!id) return;
    setSelectedReclamoId(id);
    setShowDetailModal(true);
    window.scrollTo({ top: 0 });
    setLocation("/reclamos-generales", { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda]);

  const filteredReclamos = reclamosDelPeriodo.filter(reclamo => {
    // Apply tab-based filtering first
    const tabFiltered = filterByTab([reclamo]).length > 0;

    // Apply search and other filters
    const matchesSearch = coincideBusqueda(reclamo, searchTerm);
    const matchesEstado = filterEstado === 'all' || estadoVisible(reclamo.estado) === filterEstado;

    return tabFiltered && coincideTarjeta(reclamo) && matchesSearch && matchesEstado;
  })
    // Los que tienen mensajes sin leer van arriba del todo; el resto mantiene su orden.
    .map((reclamo, i) => ({ reclamo, i, nuevos: mensajesSinLeer[reclamo.id] ?? 0 }))
    .sort((a, b) => (b.nuevos > 0 ? 1 : 0) - (a.nuevos > 0 ? 1 : 0) || a.i - b.i)
    .map(({ reclamo }) => reclamo);

  const hasAccess = user && (
    user.role === 'salesperson' || 
    user.role === 'admin' || 
    (user.role === 'supervisor' || user.role === 'encargado_area') || 
    user.role === 'tecnico_obra' || 
    user.role === 'laboratorio' ||
    user.role === 'jefe_planta' ||
    user.role?.startsWith('area_') ||
    (user.role && organizationalRoles.includes(user.role))
  );

  if (!hasAccess) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <p className="text-center text-muted-foreground">
              No tiene permisos para acceder a esta página.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Diseño actual de la intranet (pestañas con subrayado negro, campos y tarjetas
  // rounded-2xl, naranjo de marca). Solo cambia el aspecto, no cómo funciona.
  const TAB_PRINCIPAL =
    "group inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-medium text-[#0a0a0a] dark:text-slate-200 hover:text-[#fd6301] dark:hover:text-white border-b-2 border-transparent bg-transparent -mb-px rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:font-semibold data-[state=active]:text-[#0a0a0a] data-[state=active]:border-[#0a0a0a] dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-white dark:data-[state=active]:border-slate-100 whitespace-nowrap shrink-0";
  const TABS_RIEL =
    "flex w-full justify-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden h-auto gap-1.5 bg-transparent dark:bg-transparent p-0 border-0 border-b border-slate-200 dark:border-slate-800 rounded-none";
  const CAMPO =
    "h-11 rounded-2xl border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm";
  const PANEL = "rounded-2xl border border-slate-200/70 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900";
  const CHIP_META = "inline-flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg";
  // Formulario de Nuevo/Editar Reclamo: bloques numerados, campos rounded-xl con
  // foco naranjo, y opciones cortas en chips que se eligen de un toque.
  const CAMPO_FORM =
    "rounded-xl bg-slate-50/60 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 focus-visible:border-[#fd6301] focus-visible:ring-orange-500/20";
  const BLOQUE_FORM = "rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4";
  const chipOpcion = (activo: boolean) =>
    `px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
      activo
        ? "bg-[#fd6301] border-[#fd6301] text-white shadow-sm shadow-[#fd6301]/25"
        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-orange-200 hover:text-[#fd6301]"
    }`;
  const tituloBloque = (n: number, texto: string) => (
    <div className="flex items-center gap-2.5">
      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#fd6301] text-xs font-bold text-white">{n}</span>
      <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{texto}</span>
    </div>
  );

  const abrirReclamo = (id: string) => {
    setSelectedReclamoId(id);
    setShowDetailModal(true);
    window.scrollTo({ top: 0 });
  };

  // PDF del reclamo. El generador se carga recién al pedirlo: pesa y no hace falta para listar.
  const descargarReclamo = async (id: string) => {
    try {
      toast({ title: "Generando PDF", description: "Por favor espere..." });
      const res = await fetch(`/api/reclamos-generales/${id}/details`, { credentials: 'include' });
      if (!res.ok) throw new Error('No se pudo obtener el reclamo');
      const datos = await res.json();
      const { descargarReclamoPdf } = await import("@/components/reclamos/reclamo-pdf");
      await descargarReclamoPdf(datos, {
        estado: (v) => (v && ESTADO_LABELS[estadoVisible(v)]?.label) || v || '—',
        motivo: (v) => MOTIVO_OPTIONS.find((m) => m.value === v)?.label || v || null,
      });
    } catch (error) {
      console.error('Error al generar PDF del reclamo:', error);
      toast({ title: "Error", description: "No se pudo generar el PDF", variant: "destructive" });
    }
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 space-y-6">
      {!showDetailModal && (<>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* Título sin ícono (nov-2026). La bajada explica las tarjetas: solo
            aparece para quien las ve. */}
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100">Reclamos de Clientes</h1>
          {muestraTarjetas && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400" data-testid="text-reclamos-bajada">
              Selecciona una de las tarjetas para filtrar.
            </p>
          )}
        </div>
        {(user?.role === 'salesperson' || user?.role === 'admin' || (user?.role === 'supervisor' || user?.role === 'encargado_area') || user?.role === 'tecnico_obra') && (
          <Button 
            onClick={() => setShowNewReclamoModal(true)}
            data-testid="button-create-reclamo"
            className="w-full sm:w-auto h-10 px-4 rounded-2xl font-semibold bg-gradient-to-r from-[#fd6301] to-[#fd6301] hover:from-[#e35400] hover:to-[#e35400] text-white shadow-md shadow-orange-500/25 transition-all"
          >
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Reclamo
          </Button>
        )}
      </div>

      {/* Una sola vista (nov-2026): los indicadores que vivían en la pestaña
          "Estadísticas" van arriba de la lista. Los ven los mismos que veían esa pestaña. */}
      <div className="space-y-6">
        {muestraTarjetas && (
          <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-3 sm:gap-4" data-testid="indicadores-reclamos">
            <TarjetaKpi titulo="Total Reclamos" valor={String(reclamosDelPeriodo.length)} icono={FileText} testId="kpi-reclamos-total" centrado
              onClick={() => elegirTarjeta(null)}
              className={filtroTarjeta === null && filterTab === 'todos' ? TARJETA_ACTIVA : ''} />
            <TarjetaKpi titulo="Abiertos" valor={String(reclamosDelPeriodo.filter(r => !estaCerrado(r.estado)).length)} icono={Clock} testId="kpi-reclamos-abiertos" centrado
              onClick={() => elegirTarjeta('abiertos')}
              className={filtroTarjeta === 'abiertos' ? TARJETA_ACTIVA : ''} />
            {/* Mensajes de la conversación que la persona todavía no abre, en los
                reclamos de esta lista. Se apaga al abrir cada reclamo. */}
            <TarjetaKpi titulo="Mensajes" valor={String(mensajesNoAbiertos)} icono={MessageSquare} testId="kpi-reclamos-mensajes" centrado
              onClick={() => elegirTarjeta('mensajes')}
              alerta={mensajesNoAbiertos > 0 ? 'Sin leer' : undefined}
              className={filtroTarjeta === 'mensajes' ? TARJETA_ACTIVA : ''} />
            <TarjetaKpi titulo="En Laboratorio" valor={String(reclamosDelPeriodo.filter(r => r.estado === 'en_laboratorio').length)} icono={FlaskConical} testId="kpi-reclamos-laboratorio" centrado
              onClick={() => elegirTarjeta('laboratorio')}
              className={filtroTarjeta === 'laboratorio' ? TARJETA_ACTIVA : ''} />
            <TarjetaKpi titulo="SLA Vencido" valor={String(reclamosDelPeriodo.filter(r => getSLAStatus(r)?.type === 'danger').length)} icono={AlertCircle} testId="kpi-reclamos-sla" centrado
              onClick={() => elegirTarjeta('sla')}
              className={filtroTarjeta === 'sla' ? TARJETA_ACTIVA : ''} />
            {/* Cerrados: ya tienen solución (Resuelto y Cerrado son lo mismo desde nov-2026). */}
            <TarjetaKpi titulo="Cerrados" valor={String(reclamosDelPeriodo.filter(r => estaCerrado(r.estado)).length)} icono={CheckCircle2} testId="kpi-reclamos-cerrados" centrado
              onClick={() => elegirTarjeta('cerrados')}
              className={filtroTarjeta === 'cerrados' ? TARJETA_ACTIVA : ''} />
          </div>
        )}

        <div className="space-y-4">
          {/* Filters - hidden for salesperson */}
          {user?.role !== 'salesperson' && (
          <div>
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2fr_1.2fr_1fr] gap-3">
                <div>
                  <Label className="sr-only">Buscar</Label>
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#fd6301]" />
                    <Input
                      placeholder="Buscar por N° de reclamo, cliente o descripción..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className={`pl-10 ${CAMPO} focus-visible:border-[#fd6301] focus-visible:ring-orange-500/20`}
                      data-testid="input-search-reclamos"
                    />
                  </div>
                </div>
                <div className="relative">
                  <Label className="sr-only">Período</Label>
                  <YearMonthSelector
                    value={periodoSel}
                    onChange={setPeriodoSel}
                    hideDays
                    placeholder="Período: todo"
                    triggerClassName={`w-full min-w-0 ${CAMPO} px-4 ${periodoSel ? 'pr-10' : ''} font-semibold text-sm text-slate-700 dark:text-slate-200 hover:border-orange-200 hover:bg-white dark:hover:bg-slate-900 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-[#fd6301]`}
                  />
                  {/* El selector no trae cómo volver a "todo": esta X lo deja sin período. */}
                  {periodoSel && (
                    <button
                      type="button"
                      onClick={() => setPeriodoSel(null)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                      title="Ver todo el período"
                      aria-label="Quitar el filtro de período"
                      data-testid="button-quitar-periodo"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div>
                  <Label className="sr-only">Estado</Label>
                  <Select value={filterEstado} onValueChange={setFilterEstado}>
                    <SelectTrigger data-testid="select-filter-estado" className={`${CAMPO} font-semibold text-sm text-slate-700 dark:text-slate-200 hover:border-orange-200 focus:ring-orange-500/20`}>
                      <SelectValue placeholder="Estado" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Estado</SelectItem>
                      {Object.entries(ESTADO_LABELS).map(([value, { label }]) => (
                        <SelectItem key={value} value={value}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>
          )}

          {/* Filtro por bandeja: mismo riel de subrayado, con el contador naranjo.
              Si al rol no le queda ninguna pestaña (filtra con las tarjetas), no se muestra. */}
          {getAvailableTabs().length > 0 && (
          <div>
            <Tabs
              value={filterTab}
              onValueChange={(v) => { setFiltroTarjeta(null); setFilterTab(v); }}
              className="w-full"
            >
              <TabsList className={TABS_RIEL}>
                {getAvailableTabs().map((tab) => {
                  const Icon = tab.icon;
                  const count = getTabCount(tab.value);
                  return (
                    <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      data-testid={`tab-filter-${tab.value}`}
                      className={TAB_PRINCIPAL}
                      // Con el mouse, la pestaña funciona como interruptor: tocar la
                      // activa vuelve a la lista completa. El teclado sigue por onValueChange.
                      onMouseDown={(e) => {
                        if (e.button !== 0 || e.ctrlKey) return;
                        e.preventDefault();
                        setFiltroTarjeta(null);
                        setFilterTab((prev) => (prev === tab.value ? 'todos' : tab.value));
                      }}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{tab.label}</span>
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-[#fd6301] text-white">
                        {count}
                      </span>
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>
          </div>
          )}

          {/* Reclamos list */}
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Lista de Reclamos</h2>
            <div>
              {reclamosLoading ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin text-[#fd6301]" />
                </div>
              ) : filteredReclamos.length === 0 ? (
                <div className={`${PANEL} p-8 text-center`}>
                  <div className={`${ICONO_CHIP} inline-flex mb-3`}>
                    <AlertTriangle className={ICONO_CHIP_ICONO} />
                  </div>
                  <p className="text-muted-foreground">No hay reclamos registrados</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReclamos.map((reclamo) => {
                    const slaStatus = getSLAStatus(reclamo);
                    const cliente = clienteDelReclamo(reclamo);
                    const numero = etiquetaNumeroReclamo(reclamo);
                    
                    return (
                      <Card
                        key={reclamo.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => abrirReclamo(reclamo.id)}
                        onKeyDown={(e) => { if (e.key === 'Enter') abrirReclamo(reclamo.id); }}
                        className={`${PANEL} cursor-pointer hover:border-orange-200 hover:shadow-md transition-all ${
                          (mensajesSinLeer[reclamo.id] ?? 0) > 0 ? '!border-l-4 !border-l-red-500 bg-red-50/40 dark:bg-red-950/20' : ''
                        }`}
                        data-testid={`button-view-reclamo-${reclamo.id}`}
                      >
                        <CardContent className="p-4">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-semibold text-slate-800 dark:text-slate-100" data-testid={`text-reclamo-cliente-${reclamo.id}`}>
                                  {numero && <span className="text-[#fd6301] tabular-nums" data-testid={`text-reclamo-numero-${reclamo.id}`}>{numero}</span>}
                                  {numero && <span className="text-slate-400"> · </span>}
                                  {cliente.nombre}
                                </h3>
                                <EstadoReclamoChip estado={reclamo.estado} testId={`badge-estado-${reclamo.id}`} />
                                {!reclamo.vendedorAsignadoId && (
                                  <span
                                    className="inline-flex items-center rounded-full border border-orange-300 bg-orange-50 dark:bg-orange-950/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#fd6301]"
                                    title="Este reclamo todavía no tiene vendedor asignado"
                                    data-testid={`badge-sin-vendedor-${reclamo.id}`}
                                  >
                                    Sin vendedor
                                  </span>
                                )}
                                {(mensajesSinLeer[reclamo.id] ?? 0) > 0 && (
                                  <span
                                    className="inline-flex items-center gap-1.5 rounded-full bg-red-500 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-[0_0_8px_rgba(239,68,68,0.5)]"
                                    title="Hay mensajes de la conversación que todavía no abres"
                                    data-testid={`badge-mensajes-nuevos-${reclamo.id}`}
                                  >
                                    {/* Punto que late: alerta de mensaje no leído */}
                                    <span className="relative flex h-2 w-2">
                                      <span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 animate-ping motion-reduce:animate-none" />
                                      <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                                    </span>
                                    <MessageSquare className="h-3 w-3" />
                                    {mensajesSinLeer[reclamo.id] === 1 ? "1 mensaje no leído" : `${mensajesSinLeer[reclamo.id]} mensajes no leídos`}
                                  </span>
                                )}
                              </div>
                              
                              
                              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                {/* Sin fecha ni RUT (nov-2026): la fecha ya va en el N° del reclamo, y el RUT queda en el detalle y el PDF. */}
                                {reclamo.productName && (
                                  <span className={CHIP_META}>Producto: {reclamo.productName}</span>
                                )}
                                {reclamo.vendedorName && (
                                  <span className={CHIP_META}>
                                    <User className="h-3.5 w-3.5 text-[#fd6301]" />
                                    Creado por: {reclamo.vendedorName}
                                  </span>
                                )}
                                {reclamo.tecnicoName && (
                                  <span className={CHIP_META}>
                                    <User className="h-3.5 w-3.5 text-[#fd6301]" />
                                    Técnico: {reclamo.tecnicoName}
                                  </span>
                                )}
                              </div>
                              
                              {slaStatus && (
                                <div className={`flex items-center gap-2 text-sm ${
                                  slaStatus.type === 'danger' ? 'text-red-600' : 'text-yellow-600'
                                }`}>
                                  <AlertTriangle className="h-4 w-4" />
                                  {slaStatus.message}
                                </div>
                              )}
                            </div>
                            
                            <div
                              className="flex gap-2 self-end sm:self-start"
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                            >

                              {/* Menú desplegable de acciones */}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="rounded-2xl hover:bg-orange-50 hover:text-[#fd6301] dark:hover:bg-orange-950/30" data-testid={`button-actions-${reclamo.id}`}>
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48" onClick={(e) => e.stopPropagation()}>
                                  <DropdownMenuItem
                                    onClick={() => descargarReclamo(reclamo.id)}
                                    data-testid={`menu-descargar-reclamo-${reclamo.id}`}
                                  >
                                    <Download className="h-4 w-4 mr-2" />
                                    Descargar
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  {/* Opciones para Técnico de Obra */}
                                  {user?.role === 'tecnico_obra' && reclamo.estado === 'registrado' && (
                                    <>
                                      <DropdownMenuItem
                                        onClick={() => {
                                          setSelectedReclamoId(reclamo.id);
                                          setShowValidacionTecnicaModal(true);
                                        }}
                                        data-testid={`menu-validar-reclamo-${reclamo.id}`}
                                      >
                                        <CheckCheck className="h-4 w-4 mr-2" />
                                        Validar
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                    </>
                                  )}

                                  {/* Opciones para Laboratorio, Producción y Áreas Responsables */}
                                  {((user?.role === 'laboratorio' && reclamo.estado === 'en_laboratorio') || 
                                    (user?.role?.startsWith('area_') && reclamo.estado === 'en_area_responsable') ||
                                    (organizationalRoles.includes(user?.role || '') && reclamo.estado === 'en_area_responsable') ||
                                    ((user?.role === 'jefe_planta' || user?.role === 'produccion' || user?.role === 'area_produccion') && reclamo.estado === 'en_produccion')) && (
                                    <>
                                      <DropdownMenuItem
                                        onClick={() => {
                                          setSelectedReclamoId(reclamo.id);
                                          if (reclamo.informeLaboratorio) {
                                            setShowDetailModal(true);
                                            setTimeout(() => setShowResolucionViewModal(true), 300);
                                          } else {
                                            // Navegar a página separada para evitar problema de cierre en móvil
                                            setLocation(`/reclamos/resolucion/${reclamo.id}`);
                                          }
                                        }}
                                        data-testid={`menu-resolucion-laboratorio-${reclamo.id}`}
                                      >
                                        {reclamo.informeLaboratorio ? (
                                          <>
                                            <Eye className="h-4 w-4 mr-2" />
                                            Ver Resolución
                                          </>
                                        ) : (
                                          <>
                                            <Upload className="h-4 w-4 mr-2" />
                                            Subir Resolución
                                          </>
                                        )}
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                    </>
                                  )}
                                  
                                  {/* Opción de Eliminar para Admin y Técnico */}
                                  {(user?.role === 'admin' || user?.role === 'tecnico_obra') && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        onClick={() => {
                                          if (window.confirm('¿Está seguro que desea eliminar este reclamo? Esta acción no se puede deshacer.')) {
                                            deleteReclamoMutation.mutate(reclamo.id);
                                          }
                                        }}
                                        disabled={deleteReclamoMutation.isPending}
                                        data-testid={`menu-delete-reclamo-${reclamo.id}`}
                                        className="text-red-600 focus:text-red-600"
                                      >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Eliminar
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      </>)}

      {/* Create/Edit Reclamo Dialog */}
      <Dialog open={showNewReclamoModal} onOpenChange={(open) => {
        setShowNewReclamoModal(open);
        if (!open) {
          setIsEditMode(false);
          setSelectedReclamoId(null);
        }
      }}>
        <DialogContent className="max-w-3xl max-h-[90vh] w-[95vw] sm:w-full overflow-hidden rounded-2xl" data-sin-brillo>
          <DialogHeader>
            <DialogTitle className="text-slate-800 dark:text-slate-100">{isEditMode ? 'Editar Reclamo' : 'Nuevo Reclamo de Cliente'}</DialogTitle>
            <DialogDescription>
              {isEditMode ? 'Modifique la información del reclamo' : 'Complete la información del reclamo y adjunte fotos'}
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="h-[calc(90vh-200px)] pr-4">
          <div className="space-y-4">
            {/* 1 · Cliente */}
            <div className={BLOQUE_FORM}>
              {tituloBloque(1, 'Cliente')}
            <div className="space-y-2">
              <Label htmlFor="cliente" className="sr-only">Cliente</Label>
              {!manualClientEntry ? (
                <div className="relative" ref={clientDropdownRef}>
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#fd6301] pointer-events-none" />
                  <Input
                    id="cliente"
                    className={`pl-9 h-11 ${CAMPO_FORM}`}
                    autoFocus={!isEditMode}
                    placeholder="Busca por nombre o RUT del cliente..."
                    value={clientSearchTerm}
                    onChange={(e) => {
                      setClientSearchTerm(e.target.value);
                      setShowClientDropdown(true);
                      setFormData(prev => ({ ...prev, clientName: '', clientRut: '' }));
                    }}
                    onFocus={() => setShowClientDropdown(true)}
                    data-testid="input-cliente"
                  />
                  {showClientDropdown && clients.length > 0 && (
                    <Card className="absolute z-50 w-full mt-1 max-h-60 overflow-y-auto shadow-lg rounded-xl border-slate-200">
                      <CardContent className="p-2">
                        {clients.map((client) => (
                          <div
                            key={client.id}
                            className="p-2.5 hover:bg-orange-50 dark:hover:bg-orange-950/30 cursor-pointer rounded-lg"
                            onClick={() => {
                              setFormData(prev => ({
                                ...prev,
                                clientName: client.nokoen,
                                clientRut: client.koen,
                              }));
                              setClientSearchTerm(client.nokoen);
                              setShowClientDropdown(false);
                            }}
                            data-testid={`option-cliente-${client.id}`}
                          >
                            <div className="font-medium">{client.nokoen}</div>
                            <div className="text-xs text-muted-foreground">{client.koen}</div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                  {showClientDropdown && clients.length === 0 && debouncedClientSearchTerm.length > 0 && (
                    <Card className="absolute z-50 w-full mt-1 shadow-lg rounded-xl border-slate-200">
                      <CardContent className="p-4 text-center">
                        <p className="text-sm text-muted-foreground mb-3">
                          No se encontraron clientes con ese nombre
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setManualClientEntry(true);
                            setFormData(prev => ({ ...prev, clientName: clientSearchTerm }));
                            setShowClientDropdown(false);
                          }}
                          data-testid="button-add-manual-client"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Agregar Cliente Manualmente
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900 rounded-xl p-3">
                    <span className="text-sm font-medium text-[#fd6301]">
                      Ingresando cliente manualmente
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setManualClientEntry(false);
                        setClientSearchTerm('');
                        setFormData(prev => ({ ...prev, clientName: '', clientRut: '' }));
                      }}
                      data-testid="button-cancel-manual-client"
                    >
                      <X className="h-4 w-4 mr-1" />
                      Buscar en base de datos
                    </Button>
                  </div>
                  <div>
                    <Label htmlFor="manual-client-name">Nombre del Cliente <span className="text-red-500">*</span></Label>
                    <Input
                      id="manual-client-name"
                      placeholder="Ingrese nombre del cliente"
                      className={CAMPO_FORM}
                      value={formData.clientName}
                      onChange={(e) => setFormData(prev => ({ ...prev, clientName: e.target.value }))}
                      data-testid="input-manual-client-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="manual-client-rut">RUT del Cliente</Label>
                    <Input
                      id="manual-client-rut"
                      placeholder="Ingrese RUT (opcional)"
                      className={CAMPO_FORM}
                      value={formData.clientRut}
                      onChange={(e) => setFormData(prev => ({ ...prev, clientRut: e.target.value }))}
                      data-testid="input-manual-client-rut"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Vendedor del cliente (obligatorio) y su supervisor */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Vendedor <span className="text-red-500">*</span></Label>
                <Select value={formData.vendedorAsignadoId} onValueChange={elegirVendedor}>
                  <SelectTrigger data-testid="select-vendedor-reclamo" className={`h-11 ${CAMPO_FORM}`}>
                    <SelectValue placeholder={opcionesVendedor ? "Elige el vendedor del cliente" : "Cargando vendedores..."} />
                  </SelectTrigger>
                  <SelectContent>
                    {vendedoresReclamo.map((v) => (
                      <SelectItem key={v.id} value={v.id}>{v.nombre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Supervisor <span className="text-red-500">*</span></Label>
                <Select
                  value={formData.supervisorId}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, supervisorId: value }))}
                  disabled={!formData.vendedorAsignadoId}
                >
                  <SelectTrigger data-testid="select-supervisor-reclamo" className={`h-11 ${CAMPO_FORM}`}>
                    <SelectValue placeholder={formData.vendedorAsignadoId ? "Elige el supervisor" : "Primero elige el vendedor"} />
                  </SelectTrigger>
                  <SelectContent>
                    {supervisoresReclamo.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.nombre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formData.vendedorAsignadoId && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {vendedoresReclamo.find(v => v.id === formData.vendedorAsignadoId)?.supervisorId
                      ? 'Es el supervisor que tiene registrado el vendedor. Puedes cambiarlo.'
                      : 'Este vendedor no tiene supervisor registrado: elígelo.'}
                  </p>
                )}
              </div>
            </div>
            </div>

            {/* 2 · Problema */}
            <div className={BLOQUE_FORM}>
              {tituloBloque(2, 'Problema')}

            {/* Motivo: al elegirlo se completa el área responsable */}
            <div className="space-y-2">
              <Label>Motivo del Reclamo <span className="text-red-500">*</span></Label>
              <div className="flex flex-wrap gap-2" role="radiogroup" data-testid="select-motivo">
                {MOTIVO_OPTIONS.map(({ value, label, area }) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={formData.motivo === value}
                    onClick={() => setFormData(prev => ({ ...prev, motivo: value, areaAsignadaInicial: area || '' }))}
                    className={chipOpcion(formData.motivo === value)}
                    data-testid={`option-motivo-${value}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Área Asignada Inicial */}
            <div className="space-y-2">
              <Label htmlFor="areaAsignadaInicial">Área Responsable Inicial <span className="text-red-500">*</span></Label>
              {formData.motivo && MOTIVO_OPTIONS.find(m => m.value === formData.motivo)?.area === formData.areaAsignadaInicial && formData.areaAsignadaInicial && (
                <p className="text-xs text-slate-500 dark:text-slate-400">Se completó según el motivo. Puedes cambiarla si corresponde a otra área.</p>
              )}
              <Select
                value={formData.areaAsignadaInicial}
                onValueChange={(value) => setFormData(prev => ({ ...prev, areaAsignadaInicial: value }))}
              >
                <SelectTrigger data-testid="select-area-asignada-inicial" className={`h-11 ${CAMPO_FORM}`}>
                  <SelectValue placeholder="Seleccione el área responsable" />
                </SelectTrigger>
                <SelectContent>
                  {AREA_ASIGNADA_OPTIONS.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Descripción */}
            <div className="space-y-2">
              <Label htmlFor="description">Descripción del Reclamo <span className="text-red-500">*</span></Label>
              <Textarea
                id="description"
                placeholder="Qué pasó, dónde y cuándo: obra, superficie, cómo se aplicó el producto..."
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={4}
                className={CAMPO_FORM}
                data-testid="textarea-description"
              />
              {/* El servidor pide al menos 10 caracteres: se avisa antes de enviar. */}
              <p className={`text-xs ${formData.description.trim().length < 10 ? 'text-slate-500 dark:text-slate-400' : 'text-emerald-600'}`}>
                {formData.description.trim().length < 10
                  ? `Faltan ${10 - formData.description.trim().length} caracteres (mínimo 10)`
                  : `${formData.description.trim().length} caracteres`}
              </p>
            </div>
            </div>

            {/* 3 · Producto */}
            <div className={BLOQUE_FORM}>
              {tituloBloque(3, 'Producto')}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="productName">Producto Afectado <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#fd6301] pointer-events-none" />
                  <Input
                    id="productName"
                    className={`pl-9 h-11 ${CAMPO_FORM}`}
                    placeholder="Busca en productos facturados..."
                    value={formData.productName}
                    autoComplete="off"
                    onChange={(e) => {
                      // Al escribir, el SKU elegido antes ya no corresponde.
                      setFormData(prev => ({ ...prev, productName: e.target.value, productSku: '' }));
                      setShowProductoDropdown(true);
                    }}
                    onFocus={() => setShowProductoDropdown(true)}
                    onBlur={() => setTimeout(() => setShowProductoDropdown(false), 150)}
                    data-testid="input-product-name"
                  />
                  {showProductoDropdown && productoBusqueda.length >= 2 && (
                    <div className="absolute z-50 left-0 right-0 md:right-auto md:w-[28rem] mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-1.5">
                      {buscandoProductos && productosFacturados.length === 0 ? (
                        <div className="flex items-center gap-2 p-2.5 text-sm text-slate-500">
                          <Loader2 className="h-4 w-4 animate-spin text-[#fd6301]" /> Buscando en facturas...
                        </div>
                      ) : productosFacturados.length > 0 ? (
                        productosFacturados.map((prod) => (
                          <button
                            key={`${prod.code}-${prod.name}`}
                            type="button"
                            // onMouseDown: alcanza a elegir antes del blur que cierra la lista.
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setFormData(prev => ({ ...prev, productName: prod.name, productSku: prod.code || '' }));
                              setShowProductoDropdown(false);
                            }}
                            className="w-full text-left p-2.5 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-950/30"
                            data-testid={`option-producto-${prod.code}`}
                          >
                            <div className="text-sm font-medium text-slate-800 dark:text-slate-100">{prod.name}</div>
                            {prod.code && <div className="text-xs text-muted-foreground">SKU {prod.code}</div>}
                          </button>
                        ))
                      ) : (
                        <div className="p-2.5 text-sm">
                          <p className="text-slate-600 dark:text-slate-300">No aparece en facturas.</p>
                          <button
                            type="button"
                            onMouseDown={(e) => { e.preventDefault(); setShowProductoDropdown(false); }}
                            className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#fd6301] hover:text-[#e35400]"
                            data-testid="button-producto-manual"
                          >
                            <Plus className="h-4 w-4" />
                            Usar "{formData.productName.trim()}" como producto manual
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {formData.productName && !formData.productSku && !showProductoDropdown && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">Ingresado a mano (no está en facturas).</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="lote">Lote</Label>
                <Input
                  id="lote"
                  className={`h-11 ${CAMPO_FORM}`}
                  placeholder="Número de lote"
                  value={formData.lote}
                  onChange={(e) => setFormData(prev => ({ ...prev, lote: e.target.value }))}
                  data-testid="input-lote"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="productSku">SKU</Label>
                <Input
                  id="productSku"
                  className={`h-11 ${CAMPO_FORM}`}
                  placeholder="SKU del producto"
                  value={formData.productSku}
                  onChange={(e) => setFormData(prev => ({ ...prev, productSku: e.target.value }))}
                  data-testid="input-product-sku"
                />
              </div>
            </div>

            </div>

            {/* 4 · Fotos (solo al crear) */}
            {!isEditMode && (
              <div className={BLOQUE_FORM}>
                {tituloBloque(4, 'Fotos')}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center hover:border-[#fd6301] hover:bg-orange-50/50 dark:hover:bg-orange-950/20 transition-all"
                  data-testid="button-upload-photos"
                >
                  <Upload className="h-6 w-6 mx-auto text-[#fd6301]" />
                  <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {previewUrls.length > 0 ? 'Agregar más fotos' : 'Toca para agregar fotos'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {previewUrls.length > 0
                      ? `${previewUrls.length} foto${previewUrls.length !== 1 ? 's' : ''} lista${previewUrls.length !== 1 ? 's' : ''}`
                      : 'Se requiere al menos una foto del reclamo'}
                  </p>
                </button>
                
                {previewUrls.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                    {previewUrls.map((url, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={url}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-32 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-1.5 right-1.5 h-7 w-7 rounded-lg sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                          onClick={() => removeFile(index)}
                          data-testid={`button-remove-photo-${index}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          </ScrollArea>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                resetForm();
                setShowNewReclamoModal(false);
                setIsEditMode(false);
                setSelectedReclamoId(null);
              }}
              data-testid="button-cancel-reclamo"
              className="rounded-2xl"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createReclamoMutation.isPending || updateReclamoMutation.isPending}
              data-testid="button-submit-reclamo"
              className="rounded-2xl bg-gradient-to-r from-[#fd6301] to-[#fd6301] hover:from-[#e35400] hover:to-[#e35400] text-white shadow-md shadow-orange-500/25 font-semibold"
            >
              {(createReclamoMutation.isPending || updateReclamoMutation.isPending) && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {uploadProgress.total > 0 ? (
                `Subiendo foto ${uploadProgress.current}/${uploadProgress.total}...`
              ) : (createReclamoMutation.isPending || updateReclamoMutation.isPending) ? (
                isEditMode ? 'Actualizando reclamo...' : 'Creando reclamo...'
              ) : (
                isEditMode ? 'Actualizar Reclamo' : 'Crear Reclamo'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog — Modern SaaS Style */}
      {showDetailModal && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setShowDetailModal(false)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-orange-200 hover:text-[#fd6301] transition-all"
            data-testid="button-volver-reclamos"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a Reclamos
          </button>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-4 items-start">
        <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 overflow-hidden">
          {detailsLoading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="h-8 w-8 animate-spin text-[#fd6301]" />
            </div>
          ) : reclamoDetails ? (
            <>
              {/* ── Header strip with gradient ── */}
              <div className="bg-[#0a0a0a] px-5 sm:px-6 py-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {etiquetaNumeroReclamo(reclamoDetails) && (
                      <p className="text-[#fd6301] font-semibold text-sm tabular-nums" data-testid="text-reclamo-numero-detalle">
                        {etiquetaNumeroReclamo(reclamoDetails)}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mb-1">
                      <h2 className="text-white font-semibold text-lg truncate">
                        {clienteDelReclamo(reclamoDetails).nombre}
                      </h2>
                    </div>
                    <p className="text-slate-300 text-xs">
                      {clienteDelReclamo(reclamoDetails).rut && <span>RUT {clienteDelReclamo(reclamoDetails).rut} · </span>}
                      {format(new Date(reclamoDetails.fechaRegistro || ''), "dd MMM yyyy · HH:mm", { locale: es })}
                      {reclamoDetails.vendedorName && <span> · por <span className="text-slate-200 font-medium">{reclamoDetails.vendedorName}</span></span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <EstadoReclamoChip estado={reclamoDetails.estado} sobreOscuro />
                  </div>
                </div>

                {/* Editar y Cerrar viven acá, con el reclamo abierto (pedido oct-2026): en el
                    listado solo quedan Descargar y las acciones de cada área. */}
                {((user?.role === 'tecnico_obra' && reclamoDetails.estado === 'registrado') ||
                  (!estaCerrado(reclamoDetails.estado) && ROLES_CIERRAN_RECLAMO.includes(user?.role || ''))) && (
                  <div className="mt-3 flex gap-2">
                    {user?.role === 'tecnico_obra' && reclamoDetails.estado === 'registrado' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setIsEditMode(true);
                          setFormData({
                            clientName: reclamoDetails.clientName,
                            clientRut: reclamoDetails.clientRut || '',
                            clientEmail: reclamoDetails.clientEmail || '',
                            clientPhone: reclamoDetails.clientPhone || '',
                            clientAddress: reclamoDetails.clientAddress || '',
                            productName: reclamoDetails.productName,
                            productSku: reclamoDetails.productSku || '',
                            lote: reclamoDetails.lote || '',
                            motivo: reclamoDetails.motivo || '',
                            areaAsignadaInicial: reclamoDetails.areaAsignadaInicial || '',
                            description: reclamoDetails.description,
                            gravedad: reclamoDetails.gravedad,
                            vendedorAsignadoId: reclamoDetails.vendedorAsignadoId || '',
                            supervisorId: reclamoDetails.supervisorId || '',
                          });
                          setShowDetailModal(false);
                          setShowNewReclamoModal(true);
                        }}
                        className="flex-1 text-xs font-medium rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20"
                        data-testid="button-editar-reclamo-modal"
                      >
                        <Edit className="h-3.5 w-3.5 mr-1.5" />
                        Editar
                      </Button>
                    )}
                    {!estaCerrado(reclamoDetails.estado) && ROLES_CIERRAN_RECLAMO.includes(user?.role || '') && (
                      <Button
                        size="sm"
                        onClick={() => setShowCerrarModal(true)}
                        className="flex-1 text-xs font-medium rounded-2xl bg-[#fd6301] hover:bg-[#e35400] text-white border-0"
                        data-testid="button-cerrar-reclamo-modal"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                        Cerrar reclamo
                      </Button>
                    )}
                  </div>
                )}

                {/* Vendedor y supervisor de un reclamo que ya existe, abierto o cerrado (dic-2026). */}
                {ROLES_CIERRAN_RECLAMO.includes(user?.role || '') && (
                  <div className="mt-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        setAsignarVendedorForm({
                          vendedorAsignadoId: reclamoDetails.vendedorAsignadoId || '',
                          supervisorId: reclamoDetails.supervisorId || '',
                        });
                        setShowAsignarVendedor(true);
                      }}
                      className={`w-full text-xs font-medium rounded-2xl border ${reclamoDetails.vendedorAsignadoId
                        ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                        : 'bg-white hover:bg-orange-50 text-[#fd6301] border-white'}`}
                      data-testid="button-asignar-vendedor"
                    >
                      <UserCheck className="h-3.5 w-3.5 mr-1.5" />
                      {reclamoDetails.vendedorAsignadoId ? 'Cambiar vendedor' : 'Asignar vendedor'}
                    </Button>
                  </div>
                )}

                {/* Action button strip */}
                {((user?.role === 'laboratorio' && reclamoDetails.estado === 'en_laboratorio') ||
                  ((user?.role?.startsWith('area_') || (user?.role && organizationalRoles.includes(user.role))) && reclamoDetails.estado === 'en_area_responsable') ||
                  ((user?.role === 'jefe_planta' || user?.role === 'produccion' || user?.role === 'area_produccion') && reclamoDetails.estado === 'en_produccion')) && (
                  <Button
                    onClick={() => {
                      if (reclamoDetails.informeLaboratorio) {
                        setShowResolucionViewModal(true);
                      } else {
                        setShowDetailModal(false);
                        setLocation(`/reclamos/resolucion/${reclamoDetails.id}`);
                      }
                    }}
                    size="sm"
                    className={`mt-3 w-full text-xs font-medium ${reclamoDetails.informeLaboratorio ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-indigo-500 hover:bg-indigo-600'} text-white border-0`}
                    data-testid="button-resolucion-laboratorio-modal"
                  >
                    {reclamoDetails.informeLaboratorio ? (
                      <><Eye className="h-3.5 w-3.5 mr-1.5" />Ver Resolución {user?.role === 'laboratorio' ? 'del Laboratorio' : 'del Área'}</>
                    ) : (
                      <><Upload className="h-3.5 w-3.5 mr-1.5" />Subir Resolución {user?.role === 'laboratorio' ? 'del Laboratorio' : 'del Área'}</>
                    )}
                  </Button>
                )}
              </div>

              {/* ── Body ── */}
              <div className="px-5 py-4 space-y-4">

                {/* Resolución banner (reclamo cerrado) */}
                {estaCerrado(reclamoDetails.estado) && 
                 (reclamoDetails.informeLaboratorio || reclamoDetails.resolucionDescripcion) && (
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/50 p-3.5">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">Resolución</span>
                      {reclamoDetails.resolucionUsuarioName && (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400">por {reclamoDetails.resolucionUsuarioName}</span>
                      )}
                      {reclamoDetails.categoriaResponsable && (
                        <Badge variant="outline" className="text-[10px] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 ml-auto">
                          {CATEGORIA_RESPONSABLE_OPTIONS.find(c => c.value === reclamoDetails.categoriaResponsable)?.label || reclamoDetails.categoriaResponsable}
                        </Badge>
                      )}
                    </div>
                    <p className={`text-sm text-emerald-900 dark:text-emerald-100 whitespace-pre-wrap ${!resumenExpanded && 'line-clamp-2'}`}>
                      {reclamoDetails.informeLaboratorio || reclamoDetails.resolucionDescripcion}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      {(reclamoDetails.informeLaboratorio || reclamoDetails.resolucionDescripcion || '').length > 100 && (
                        <button onClick={() => setResumenExpanded(!resumenExpanded)} className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center" data-testid="button-toggle-resumen">
                          {resumenExpanded ? <>Menos <ChevronUp className="h-3 w-3 ml-0.5" /></> : <>Más <ChevronDown className="h-3 w-3 ml-0.5" /></>}
                        </button>
                      )}
                      <button onClick={() => setShowResolucionViewModal(true)} className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center ml-auto" data-testid="button-ver-evidencia-resolucion">
                        <Eye className="h-3 w-3 mr-1" />Evidencia
                      </button>
                    </div>
                  </div>
                )}

                {/* Solución comercial (dic-2026): con el reclamo cerrado, el vendedor y el
                    supervisor responden qué se hace con el cliente. */}
                {estaCerrado(reclamoDetails.estado) && (reclamoDetails.vendedorAsignadoId || reclamoDetails.solucionComercial) && (() => {
                  const puedeResponder = user?.role === 'admin'
                    || user?.id === reclamoDetails.vendedorAsignadoId
                    || user?.id === reclamoDetails.supervisorId;
                  const verCampoRespuesta = puedeResponder && (!reclamoDetails.solucionComercial || editandoSolucionComercial);
                  return (
                    <div
                      className={`rounded-lg border p-3.5 ${reclamoDetails.solucionComercial
                        ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                        : 'border-orange-200 dark:border-orange-900 bg-orange-50/70 dark:bg-orange-950/30'}`}
                      data-testid="panel-solucion-comercial"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Handshake className="h-4 w-4 text-[#fd6301] shrink-0" />
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Solución comercial</span>
                        {reclamoDetails.solucionComercial ? (
                          reclamoDetails.solucionComercialUsuarioName && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              por {reclamoDetails.solucionComercialUsuarioName}
                              {reclamoDetails.fechaSolucionComercial && ` · ${format(new Date(reclamoDetails.fechaSolucionComercial), "dd MMM yyyy · HH:mm", { locale: es })}`}
                            </span>
                          )
                        ) : (
                          <Badge variant="outline" className="text-[10px] border-orange-300 text-[#fd6301] ml-auto">Pendiente</Badge>
                        )}
                        {reclamoDetails.solucionComercial && puedeResponder && !editandoSolucionComercial && (
                          <button
                            onClick={() => { setSolucionComercialTexto(reclamoDetails.solucionComercial || ''); setEditandoSolucionComercial(true); }}
                            className="text-xs text-[#fd6301] hover:underline ml-auto flex items-center"
                            data-testid="button-editar-solucion-comercial"
                          >
                            <Edit className="h-3 w-3 mr-1" />Corregir
                          </button>
                        )}
                      </div>
                      {reclamoDetails.solucionComercial && !editandoSolucionComercial && (
                        <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{reclamoDetails.solucionComercial}</p>
                      )}
                      {!reclamoDetails.solucionComercial && !puedeResponder && (
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                          Esperando la respuesta de {[reclamoDetails.vendedorAsignadoName, reclamoDetails.supervisorName].filter(Boolean).join(' o ')}.
                        </p>
                      )}
                      {verCampoRespuesta && (
                        <div className="space-y-2">
                          {!reclamoDetails.solucionComercial && (
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              Revisa la resolución y cuenta qué se le ofrece o responde al cliente.
                            </p>
                          )}
                          <Textarea
                            value={solucionComercialTexto}
                            onChange={(e) => setSolucionComercialTexto(e.target.value)}
                            placeholder="Ej: se repone el producto, se aplica nota de crédito, se coordina visita..."
                            rows={3}
                            className={CAMPO_FORM}
                            data-testid="textarea-solucion-comercial"
                          />
                          <div className="flex justify-end gap-2">
                            {editandoSolucionComercial && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="rounded-xl"
                                onClick={() => { setEditandoSolucionComercial(false); setSolucionComercialTexto(''); }}
                              >
                                Cancelar
                              </Button>
                            )}
                            <Button
                              size="sm"
                              className="rounded-xl bg-[#fd6301] hover:bg-[#e55a00] text-white"
                              disabled={solucionComercialTexto.trim().length < 5 || solucionComercialMutation.isPending}
                              onClick={() => solucionComercialMutation.mutate({ reclamoId: reclamoDetails.id, solucionComercial: solucionComercialTexto.trim() })}
                              data-testid="button-guardar-solucion-comercial"
                            >
                              {solucionComercialMutation.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Handshake className="h-3.5 w-3.5 mr-1.5" />}
                              Guardar solución
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* ── Compact info grid ── */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {/* Motivo */}
                  {reclamoDetails.motivo && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-0.5">Motivo</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {MOTIVO_OPTIONS.find(m => m.value === reclamoDetails.motivo)?.label || reclamoDetails.motivo}
                      </p>
                    </div>
                  )}
                  {/* Área Asignada */}
                  {reclamoDetails.areaAsignadaInicial && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-0.5">Área Asignada</p>
                      <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                        {getAreaLabel(reclamoDetails.areaAsignadaInicial)}
                      </p>
                    </div>
                  )}
                  {/* Área Responsable Final */}
                  {reclamoDetails.categoriaResponsable && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-0.5">Área Final</p>
                      <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                        {CATEGORIA_RESPONSABLE_OPTIONS.find(c => c.value === reclamoDetails.categoriaResponsable)?.label || reclamoDetails.categoriaResponsable}
                      </p>
                    </div>
                  )}
                  {/* Vendedor asignado y supervisor (dic-2026) */}
                  {reclamoDetails.vendedorAsignadoName && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-0.5">Vendedor</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{reclamoDetails.vendedorAsignadoName}</p>
                    </div>
                  )}
                  {reclamoDetails.supervisorName && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-0.5">Supervisor</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{reclamoDetails.supervisorName}</p>
                    </div>
                  )}
                  {/* Técnico */}
                  {reclamoDetails.tecnicoName && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-0.5">Técnico</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{reclamoDetails.tecnicoName}</p>
                    </div>
                  )}
                  {/* Producto */}
                  {reclamoDetails.productName && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-0.5">Producto</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{reclamoDetails.productName}</p>
                      {reclamoDetails.productSku && <p className="text-[10px] text-slate-500 dark:text-slate-400">SKU: {reclamoDetails.productSku}</p>}
                    </div>
                  )}
                  {/* Lote */}
                  {reclamoDetails.lote && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-0.5">Lote</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{reclamoDetails.lote}</p>
                    </div>
                  )}
                </div>

                {/* ── Description ── */}
                <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-3">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-1">Descripción</p>
                  <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">{reclamoDetails.description}</p>
                </div>

                {/* ── Photos ── */}
                {reclamoDetails.photos && reclamoDetails.photos.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-2">
                      Evidencia ({reclamoDetails.photos.length})
                    </p>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {reclamoDetails.photos.map((photo) => (
                        <div
                          key={photo.id}
                          className="relative shrink-0 group cursor-pointer"
                          onClick={() => {
                            setSelectedImage({ url: photo.photoUrl, description: photo.description || undefined });
                            setShowImageModal(true);
                          }}
                          data-testid={`img-reclamo-${photo.id}`}
                        >
                          <img
                            src={photo.photoUrl}
                            alt={photo.description || 'Foto del reclamo'}
                            className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-lg border-2 border-slate-200 dark:border-slate-700 group-hover:border-indigo-400 dark:group-hover:border-indigo-500 transition-colors"
                          />
                          <div className="absolute inset-0 rounded-lg bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                            <Eye className="h-4 w-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Timeline / Historial ── */}
                {reclamoDetails.historial && reclamoDetails.historial.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-2">Historial</p>
                    <div className="relative space-y-0 border-l-2 border-slate-200 dark:border-slate-700 ml-2">
                      {reclamoDetails.historial.map((entry) => {
                        const isResolucionEntry = entry.notas?.includes('Resolución de laboratorio agregada');
                        return (
                          <div
                            key={entry.id}
                            className={`pl-4 py-2 relative ${isResolucionEntry ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-r-lg' : ''}`}
                            onClick={() => {
                              if (isResolucionEntry && reclamoDetails.informeLaboratorio) {
                                setShowResolucionViewModal(true);
                              }
                            }}
                            data-testid={isResolucionEntry ? 'card-resolucion-clickeable' : undefined}
                          >
                            <div className="absolute -left-[5px] top-3 w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600 border-2 border-white dark:border-slate-900" />
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {entry.estadoAnterior && estadoVisible(entry.estadoAnterior) !== estadoVisible(entry.estadoNuevo) && (
                                <>
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                    {ESTADO_LABELS[estadoVisible(entry.estadoAnterior)]?.label}
                                  </Badge>
                                  <span className="text-[10px] text-slate-400">→</span>
                                </>
                              )}
                              <EstadoReclamoChip estado={entry.estadoNuevo} conIcono={false} />
                              <span className="text-[10px] text-slate-400 ml-auto shrink-0">
                                {format(new Date(entry.createdAt), "dd MMM HH:mm", { locale: es })}
                              </span>
                            </div>
                            {entry.notas && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                                {entry.notas}
                                {isResolucionEntry && <Eye className="h-3 w-3" />}
                              </p>
                            )}
                            <p className="text-[10px] text-slate-400 dark:text-slate-500">{entry.userName}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-6 text-center text-muted-foreground">No se encontró el reclamo</div>
          )}
        </div>
        {selectedReclamoId && <ReclamoChat reclamoId={selectedReclamoId} userId={user?.id} />}
        </div>
        </div>
      )}


      {/* Cerrar Reclamo Modal */}
      <Dialog open={showCerrarModal} onOpenChange={setShowCerrarModal}>
        <DialogContent 
          className="max-w-2xl max-h-[90vh] overflow-y-auto w-[95vw] sm:w-full"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => {
            // Prevent closing when clicking anywhere inside the upload container
            const target = e.target as Node;
            if (cerrarUploadContainerRef.current?.contains(target)) {
              e.preventDefault();
            }
          }}
          onPointerDownOutside={(e) => {
            // Also prevent pointer down events from closing the modal
            const target = e.target as Node;
            if (cerrarUploadContainerRef.current?.contains(target)) {
              e.preventDefault();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Cerrar Reclamo</DialogTitle>
            <DialogDescription>
              Ingrese el informe resolutivo y adjunte evidencia fotográfica
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            <div>
              <Label htmlFor="informe">Informe Resolutivo <span className="text-red-500">*</span></Label>
              <Textarea
                id="informe"
                placeholder="Describa la solución aplicada y el resultado del reclamo..."
                value={informeResolutivo}
                onChange={(e) => setInformeResolutivo(e.target.value)}
                rows={6}
                className="mt-2"
                data-testid="textarea-informe-resolutivo"
              />
            </div>

            {/* Fotos de evidencia */}
            <div ref={cerrarUploadContainerRef}>
              <Label>Evidencia Fotográfica (Opcional)</Label>
              <p className="text-sm text-muted-foreground mb-2">
                Puede adjuntar fotos que documenten la solución aplicada si lo considera necesario
              </p>
              <div className="border-2 border-dashed rounded-lg p-6 text-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => cerrarFileInputRef.current?.click()}
                  data-testid="button-upload-cerrar-photos"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Seleccionar Fotos
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  Opcional: puede añadir fotos de evidencia
                </p>
              </div>
              
              {cerrarPreviewUrls.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                  {cerrarPreviewUrls.map((url, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={url}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => removeCerrarFile(index)}
                        data-testid={`button-remove-cerrar-photo-${index}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCerrarModal(false);
                setInformeResolutivo("");
                setCerrarPhotos([]);
                setCerrarPreviewUrls([]);
                setSelectedReclamoId(null);
              }}
              data-testid="button-cancel-cerrar"
            >
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (!informeResolutivo.trim()) {
                  toast({
                    title: "Error",
                    description: "Debe ingresar el informe resolutivo",
                    variant: "destructive",
                  });
                  return;
                }
                if (selectedReclamoId) {
                  const photos = cerrarPreviewUrls.map(photoUrl => ({
                    photoUrl,
                    description: "Evidencia de cierre del reclamo"
                  }));
                  cerrarReclamoMutation.mutate({
                    reclamoId: selectedReclamoId,
                    notas: informeResolutivo,
                    photos
                  });
                }
              }}
              disabled={cerrarReclamoMutation.isPending}
              data-testid="button-confirm-cerrar"
            >
              {cerrarReclamoMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {cerrarUploadProgress.total > 0 ? (
                    `Subiendo foto ${cerrarUploadProgress.current}/${cerrarUploadProgress.total}...`
                  ) : (
                    'Cerrando...'
                  )}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Cerrar Reclamo
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Asignar / cambiar vendedor y supervisor de un reclamo existente (dic-2026) */}
      <Dialog open={showAsignarVendedor} onOpenChange={setShowAsignarVendedor}>
        <DialogContent className="max-w-md rounded-2xl" data-sin-brillo>
          <DialogHeader>
            <DialogTitle className="text-slate-800 dark:text-slate-100">
              {reclamoDetails?.vendedorAsignadoId ? 'Cambiar vendedor' : 'Asignar vendedor'}
            </DialogTitle>
            <DialogDescription>
              {reclamoDetails && estaCerrado(reclamoDetails.estado) && !reclamoDetails.solucionComercial
                ? 'El reclamo ya está cerrado: al guardar, se les avisa al vendedor y al supervisor que falta la solución comercial.'
                : 'Cuando el reclamo se cierre, se les avisará para que respondan la solución comercial.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Vendedor <span className="text-red-500">*</span></Label>
              <Select
                value={asignarVendedorForm.vendedorAsignadoId}
                onValueChange={(id) => {
                  const v = vendedoresReclamo.find((x) => x.id === id);
                  setAsignarVendedorForm({ vendedorAsignadoId: id, supervisorId: v?.supervisorId || '' });
                }}
              >
                <SelectTrigger data-testid="select-asignar-vendedor" className={`h-11 ${CAMPO_FORM}`}>
                  <SelectValue placeholder={opcionesVendedor ? "Elige el vendedor del cliente" : "Cargando vendedores..."} />
                </SelectTrigger>
                <SelectContent>
                  {vendedoresReclamo.map((v) => (
                    <SelectItem key={v.id} value={v.id}>{v.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Supervisor <span className="text-red-500">*</span></Label>
              <Select
                value={asignarVendedorForm.supervisorId}
                onValueChange={(id) => setAsignarVendedorForm((prev) => ({ ...prev, supervisorId: id }))}
                disabled={!asignarVendedorForm.vendedorAsignadoId}
              >
                <SelectTrigger data-testid="select-asignar-supervisor" className={`h-11 ${CAMPO_FORM}`}>
                  <SelectValue placeholder={asignarVendedorForm.vendedorAsignadoId ? "Elige el supervisor" : "Primero elige el vendedor"} />
                </SelectTrigger>
                <SelectContent>
                  {supervisoresReclamo.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {asignarVendedorForm.vendedorAsignadoId && !vendedoresReclamo.find(v => v.id === asignarVendedorForm.vendedorAsignadoId)?.supervisorId && (
                <p className="text-xs text-slate-500 dark:text-slate-400">Este vendedor no tiene supervisor registrado: elígelo.</p>
              )}
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="rounded-xl" onClick={() => setShowAsignarVendedor(false)}>Cancelar</Button>
            <Button
              className="rounded-xl bg-[#fd6301] hover:bg-[#e35400] text-white"
              disabled={!asignarVendedorForm.vendedorAsignadoId || !asignarVendedorForm.supervisorId || asignarVendedorMutation.isPending || !reclamoDetails}
              onClick={() => reclamoDetails && asignarVendedorMutation.mutate({ reclamoId: reclamoDetails.id, ...asignarVendedorForm })}
              data-testid="button-guardar-asignar-vendedor"
            >
              {asignarVendedorMutation.isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Resolución del Laboratorio - CSS-based visibility to prevent file picker issues */}
      <div 
        className={`fixed inset-0 z-50 bg-black/80 transition-opacity ${showResolucionLaboratorioModal ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        aria-hidden={!showResolucionLaboratorioModal} 
      />
      <div 
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity ${showResolucionLaboratorioModal ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        style={{ display: showResolucionLaboratorioModal ? 'flex' : 'none' }}
      >
        <div className="bg-background border rounded-lg shadow-lg max-w-2xl max-h-[90vh] overflow-y-auto w-[95vw] sm:w-full p-6">
          <div className="mb-4">
            <h2 className="text-lg font-semibold">
              {user?.role === 'laboratorio' ? 'Resolución del Laboratorio' : 'Resolución del Área Responsable'}
            </h2>
            <p className="text-sm text-muted-foreground">
              Ingrese el informe de resolución y adjunte fotos de evidencia
            </p>
          </div>
          
          <div className="space-y-6">
            {/* Informe */}
            <div>
              <Label htmlFor="informe-laboratorio">Informe de Resolución <span className="text-red-500">*</span></Label>
              <Textarea
                id="informe-laboratorio"
                placeholder="Describa el análisis realizado, hallazgos y conclusiones del laboratorio..."
                value={informeLaboratorio}
                onChange={(e) => setInformeLaboratorio(e.target.value)}
                rows={8}
                className="mt-2"
                data-testid="textarea-informe-laboratorio"
              />
            </div>

            {/* Área Responsable - Solo para laboratorio */}
            {user?.role === 'laboratorio' && (
              <div>
                <Label htmlFor="categoria-responsable">Área Responsable <span className="text-red-500">*</span></Label>
                <p className="text-sm text-muted-foreground mb-2">
                  Seleccione el área responsable del reclamo según el análisis realizado
                </p>
                <Select 
                  value={categoriaResponsable} 
                  onValueChange={setCategoriaResponsable}
                >
                  <SelectTrigger data-testid="select-categoria-responsable" className="mt-2">
                    <SelectValue placeholder="Seleccione un área..." />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIA_RESPONSABLE_OPTIONS.map(({ value, label }) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Evidencia fotográfica y documentos */}
            <div ref={resolucionUploadContainerRef} className="space-y-6">
              {/* Fotos */}
              <div>
                <Label>Evidencia Fotográfica (Opcional)</Label>
                <p className="text-sm text-muted-foreground mb-2">
                  Puede adjuntar fotos de evidencia de la resolución si lo considera necesario
                </p>
                
                <Button
                  type="button"
                  variant="outline"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('[DEBUG] Adjuntar Fotos clicked - opening file picker');
                    isFilePickerOpenRef.current = true;
                    resolucionFileInputRef.current?.click();
                    setTimeout(() => {
                      console.log('[DEBUG] Resetting file picker flag');
                      isFilePickerOpenRef.current = false;
                    }, 1000);
                  }}
                  className="w-full mb-4"
                  data-testid="button-add-evidencia"
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Adjuntar Fotos de Evidencia
                </Button>
                
                {resolucionPreviewUrls.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {resolucionPreviewUrls.map((url, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={url}
                          alt={`Evidencia ${index + 1}`}
                          className="w-full h-32 object-cover rounded border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeResolucionFile(index)}
                          data-testid={`button-remove-evidencia-${index}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Documentos adjuntos */}
              <div>
              <Label>Documentos Adjuntos (Opcional)</Label>
              <p className="text-sm text-muted-foreground mb-2">
                Puede adjuntar documentos PDF, Word o Excel como respaldo
              </p>
              
              <Button
                type="button"
                variant="outline"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  isFilePickerOpenRef.current = true;
                  resolucionDocInputRef.current?.click();
                  setTimeout(() => {
                    isFilePickerOpenRef.current = false;
                  }, 1000);
                }}
                className="w-full mb-4"
                data-testid="button-add-documento"
              >
                <FileText className="h-4 w-4 mr-2" />
                Adjuntar Documento
              </Button>
              
              {resolucionDocuments.length > 0 && (
                <div className="space-y-2">
                  {resolucionDocuments.map((doc, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <FileText className="h-5 w-5 text-blue-500 flex-shrink-0" />
                        <span className="text-sm truncate">{doc.name}</span>
                        <span className="text-xs text-muted-foreground flex-shrink-0">
                          ({(doc.size / 1024 / 1024).toFixed(2)} MB)
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 flex-shrink-0"
                        onClick={() => removeResolucionDoc(index)}
                        data-testid={`button-remove-doc-${index}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            </div>

            {/* Indicador de progreso */}
            {resolucionUploadProgress.total > 0 && (
              <div className="text-sm text-muted-foreground text-center">
                Subiendo foto {resolucionUploadProgress.current} de {resolucionUploadProgress.total}...
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => {
                setShowResolucionLaboratorioModal(false);
                setInformeLaboratorio("");
                setCategoriaResponsable("");
                setResolucionPhotos([]);
                setResolucionPreviewUrls([]);
                setResolucionDocuments([]);
                setResolucionUploadProgress({ current: 0, total: 0 });
                setSelectedReclamoId(null);
              }}
              data-testid="button-cancel-resolucion"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSubmitResolucion}
              disabled={resolucionLaboratorioMutation.isPending || resolucionAreaMutation.isPending}
              data-testid="button-submit-resolucion"
            >
              {(resolucionLaboratorioMutation.isPending || resolucionAreaMutation.isPending) && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {resolucionUploadProgress.total > 0 ? (
                `Subiendo foto ${resolucionUploadProgress.current}/${resolucionUploadProgress.total}...`
              ) : (resolucionLaboratorioMutation.isPending || resolucionAreaMutation.isPending) ? (
                'Enviando resolución...'
              ) : (
                'Enviar Resolución'
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Modal de Vista Ampliada de Imagen */}
      <Dialog open={showImageModal} onOpenChange={(open) => {
        setShowImageModal(open);
        if (!open) setSelectedImage(null);
      }}>
        <DialogContent className="max-w-4xl w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Vista de Imagen</DialogTitle>
            {selectedImage?.description && (
              <DialogDescription>{selectedImage.description}</DialogDescription>
            )}
          </DialogHeader>
          
          {selectedImage && (
            <div className="flex items-center justify-center bg-slate-100 dark:bg-slate-900 rounded-lg p-4">
              <img
                src={selectedImage.url}
                alt={selectedImage.description || 'Imagen ampliada'}
                className="max-w-full max-h-[70vh] object-contain rounded"
                data-testid="img-enlarged"
              />
            </div>
          )}
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowImageModal(false);
                setSelectedImage(null);
              }}
              data-testid="button-close-image"
            >
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Visualización de Resolución del Laboratorio */}
      <Dialog open={showResolucionViewModal} onOpenChange={setShowResolucionViewModal}>
        <DialogContent className="max-w-3xl w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Resolución del Laboratorio</DialogTitle>
            {reclamoDetails?.fechaRespuestaLaboratorio && (
              <DialogDescription>
                Fecha: {format(new Date(reclamoDetails.fechaRespuestaLaboratorio), "dd MMMM yyyy HH:mm", { locale: es })}
              </DialogDescription>
            )}
          </DialogHeader>
          
          {resolucionPhotosLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Área Responsable */}
              {reclamoDetails?.categoriaResponsable && (
                <div>
                  <Label className="text-muted-foreground font-semibold">Área Responsable</Label>
                  <div className="mt-2">
                    <Badge className="bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
                      {CATEGORIA_RESPONSABLE_OPTIONS.find(c => c.value === reclamoDetails.categoriaResponsable)?.label || reclamoDetails.categoriaResponsable}
                    </Badge>
                  </div>
                </div>
              )}

              {/* Informe del laboratorio */}
              {reclamoDetails?.informeLaboratorio && (
                <div>
                  <Label className="text-muted-foreground font-semibold">Informe</Label>
                  <div className="mt-2 p-4 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <p className="whitespace-pre-wrap text-sm">{reclamoDetails.informeLaboratorio}</p>
                  </div>
                </div>
              )}

              {/* Evidencia fotográfica y documentos */}
              {resolucionPhotosData && resolucionPhotosData.length > 0 && (() => {
                const photos = resolucionPhotosData.filter((p: any) => !p.description?.startsWith('Documento:'));
                const documents = resolucionPhotosData.filter((p: any) => p.description?.startsWith('Documento:'));
                
                return (
                  <>
                    {photos.length > 0 && (
                      <div>
                        <Label className="text-muted-foreground font-semibold">
                          Evidencia Fotográfica ({photos.length} foto{photos.length !== 1 ? 's' : ''})
                        </Label>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-2">
                          {photos.map((photo: any) => (
                            <div key={photo.id} className="relative group">
                              <img
                                src={photo.photoUrl}
                                alt={photo.description || 'Evidencia de resolución'}
                                className="w-full h-40 object-cover rounded border cursor-pointer hover:opacity-80 transition-opacity"
                                onClick={() => {
                                  setSelectedImage({ url: photo.photoUrl, description: photo.description || undefined });
                                  setShowImageModal(true);
                                }}
                                data-testid={`img-resolucion-${photo.id}`}
                              />
                              <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 opacity-0 group-hover:opacity-100 transition-opacity rounded-b">
                                <Eye className="h-3 w-3 inline mr-1" />
                                Ver imagen
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {documents.length > 0 && (
                      <div>
                        <Label className="text-muted-foreground font-semibold">
                          Documentos Adjuntos ({documents.length} documento{documents.length !== 1 ? 's' : ''})
                        </Label>
                        <div className="space-y-2 mt-2">
                          {documents.map((doc: any) => {
                            const fileName = doc.description?.replace('Documento: ', '') || 'Documento';
                            const isDownloadable = doc.photoUrl?.startsWith('data:');
                            return (
                              <div key={doc.id} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded border">
                                <FileText className="h-6 w-6 text-blue-500 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium truncate">{fileName}</p>
                                </div>
                                {isDownloadable && (
                                  <a
                                    href={doc.photoUrl}
                                    download={fileName}
                                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                    data-testid={`link-download-doc-${doc.id}`}
                                  >
                                    Descargar
                                  </a>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowResolucionViewModal(false)}
              data-testid="button-close-resolucion-view"
            >
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Validación Técnica */}
      <Dialog open={showValidacionTecnicaModal} onOpenChange={setShowValidacionTecnicaModal}>
        <DialogContent className="max-w-lg w-[95vw] sm:w-full">
          <DialogHeader>
            <DialogTitle>Validación Técnica</DialogTitle>
            <DialogDescription>
              Indique si el reclamo procede y proporcione detalles
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Radio buttons para ¿Procede? */}
            <div className="space-y-3">
              <Label>¿Procede? <span className="text-red-500">*</span></Label>
              <RadioGroup 
                value={validacionProcede === null ? undefined : validacionProcede ? "si" : "no"}
                onValueChange={(value) => {
                  setValidacionProcede(value === "si");
                  if (value === "no") {
                    setValidacionAreaResponsable("");
                  }
                }}
                data-testid="radio-group-procede"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="si" id="procede-si" data-testid="radio-procede-si" />
                  <Label htmlFor="procede-si" className="cursor-pointer">Sí</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="procede-no" data-testid="radio-procede-no" />
                  <Label htmlFor="procede-no" className="cursor-pointer">No</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Select para área responsable (solo si procede=true) */}
            {validacionProcede === true && (
              <div className="space-y-2">
                <Label htmlFor="area-responsable">Área Responsable <span className="text-red-500">*</span></Label>
                <Select 
                  value={validacionAreaResponsable} 
                  onValueChange={setValidacionAreaResponsable}
                >
                  <SelectTrigger data-testid="select-area-responsable">
                    <SelectValue placeholder="Seleccione el área responsable" />
                  </SelectTrigger>
                  <SelectContent>
                    {VALIDACION_AREA_OPTIONS.map(({ value, label }) => (
                      <SelectItem key={value} value={value} data-testid={`option-area-${value}`}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Textarea para notas */}
            <div className="space-y-2">
              <Label htmlFor="validacion-notas">Notas <span className="text-red-500">*</span></Label>
              <Textarea
                id="validacion-notas"
                placeholder="Ingrese observaciones sobre la validación..."
                value={validacionNotas}
                onChange={(e) => setValidacionNotas(e.target.value)}
                rows={4}
                data-testid="textarea-validacion-notas"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowValidacionTecnicaModal(false);
                setValidacionProcede(null);
                setValidacionAreaResponsable("");
                setValidacionNotas("");
                setSelectedReclamoId(null);
              }}
              data-testid="button-cancel-validacion"
            >
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (validacionProcede === null) {
                  toast({
                    title: "Error",
                    description: "Debe indicar si el reclamo procede o no",
                    variant: "destructive",
                  });
                  return;
                }
                
                if (validacionProcede && !validacionAreaResponsable) {
                  toast({
                    title: "Error",
                    description: "Debe seleccionar el área responsable cuando el reclamo procede",
                    variant: "destructive",
                  });
                  return;
                }
                
                if (!validacionNotas.trim()) {
                  toast({
                    title: "Error",
                    description: "Debe ingresar notas sobre la validación",
                    variant: "destructive",
                  });
                  return;
                }
                
                if (selectedReclamoId) {
                  validarReclamoMutation.mutate({
                    reclamoId: selectedReclamoId,
                    procede: validacionProcede,
                    areaResponsable: validacionProcede ? validacionAreaResponsable : undefined,
                    notas: validacionNotas,
                  });
                }
              }}
              disabled={validarReclamoMutation.isPending}
              data-testid="button-submit-validacion"
            >
              {validarReclamoMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Validando...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Validar
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Portaled file inputs - rendered outside modal DOM to prevent Radix from detecting clicks */}
      <PortaledFilePicker
        inputRef={fileInputRef}
        onChange={handleFileSelect}
      />
      <PortaledFilePicker
        inputRef={resolucionFileInputRef}
        onChange={handleResolucionFileSelect}
      />
      <PortaledFilePicker
        inputRef={resolucionDocInputRef}
        onChange={handleResolucionDocSelect}
        accept=".pdf,.doc,.docx,.xls,.xlsx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      />
      <PortaledFilePicker
        inputRef={cerrarFileInputRef}
        onChange={handleCerrarFileSelect}
      />
    </div>
  );
}
