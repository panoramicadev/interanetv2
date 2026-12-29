import {
  LayoutDashboard,
  Users,
  UserPlus,
  User,
  Target,
  Package,
  FileText,
  Settings,
  ShoppingCart,
  Palette,

  ClipboardCheck,
  CheckSquare,
  DollarSign,
  TrendingUp,
  Receipt,
  CheckCircle2,
  FileCheck,
  ChevronDown,
  PaintBucket,
  Building2,
  Wrench,
  AlertTriangle,
  Warehouse,
  Banknote,
  Bell,
  Key,
  Calendar,
  ExternalLink,
  FileSpreadsheet,
  Gift,
  PackageSearch,
  Truck,
  UserCheck,
  BookOpen,
  MapPin,
  Mail,
  Send,
  CalendarClock,
  Inbox,
  Share2,
  Wallet,
  Scale,
  FlaskConical,
} from "lucide-react";

export interface SidebarItem {
  href: string;
  label: string;
  icon: any;
  disabled?: boolean;
  comingSoon?: boolean;
  separator?: boolean; // Para mostrar separador después del item
  children?: SidebarItem[]; // Para submenús desplegables
  isExternalCatalog?: boolean; // Para el enlace dinámico al catálogo público
  isPremium?: boolean; // Para items con estilo dorado premium (ej: Panorámica Market)
  isNuevo?: boolean; // Destacado como novedad: grupo con color en movimiento, ítem con etiqueta "Nuevo"
}

/**
 * Sub-secciones del módulo Marketing.
 *
 * Viven acá, en el sidebar de la app, y no en un segundo menú dentro de la página:
 * son rutas reales (`/marketing/...`), así el ítem activo se resuelve por URL como
 * en cualquier otro módulo y un enlace se puede compartir.
 *
 * El orden es el del trabajo: primero lo que hay que hacer hoy, después la bandeja
 * de lo que llega desde otros departamentos, después lo propio, y al final la parte
 * administrativa del área.
 */
const MARKETING_CHILDREN: SidebarItem[] = [
  { href: "/marketing/hoy", label: "Hoy", icon: CalendarClock },
  { href: "/marketing/solicitudes", label: "Solicitudes", icon: Inbox },
  { href: "/marketing/mis-tareas", label: "Mis tareas", icon: CheckSquare },
  { href: "/marketing/redes-sociales", label: "Redes Sociales", icon: Share2 },
  { href: "/marketing/email", label: "Email Marketing", icon: Send },
  { href: "/marketing/inventario", label: "Inventario", icon: Package },
  { href: "/marketing/gastos", label: "Gastos", icon: Receipt },
  { href: "/marketing/presupuesto", label: "Presupuesto", icon: DollarSign },
  { href: "/marketing/proveedores", label: "Proveedores", icon: Users },
];

/** Copia fresca de las sub-secciones (el sidebar final se arma y filtra por rol). */
export const marketingChildren = (): SidebarItem[] => MARKETING_CHILDREN.map((c) => ({ ...c }));

/**
 * Copia profunda de una lista de ítems (ítem + sus hijos).
 *
 * Hace falta porque `buildSidebarItems` muta los ítems que recibe (les agrega
 * hijos al fusionar los "extras"): si dos roles compartieran el mismo objeto,
 * lo que se le agrega a uno se le aparecería al otro.
 */
export const cloneSidebarItems = (items: SidebarItem[]): SidebarItem[] =>
  items.map((item) => ({
    ...item,
    ...(item.children ? { children: cloneSidebarItems(item.children) } : {}),
  }));

/** Ítem de Marketing completo, con sus sub-secciones. */
export const marketingSidebarItem = (extra: Partial<SidebarItem> = {}): SidebarItem => ({
  href: "/marketing",
  label: "Marketing",
  icon: TrendingUp,
  children: marketingChildren(),
  ...extra,
});

/**
 * Las solicitudes que se le hacen a otra área, juntas en un solo grupo
 * (oct-2026): a laboratorio, de crédito, de alta de cliente y de muestra.
 * Antes laboratorio colgaba de Tintometría y las otras andaban sueltas en
 * Finanzas, y había que saber dónde estaba cada una para encontrarla.
 *
 * Todos los roles montan el grupo completo: `buildSidebarItems` lo recorta a lo
 * que cada uno tiene permiso de ver. Si no le queda ninguna, lo esconde; si le
 * queda una sola, la muestra suelta (un desplegable de un ítem es un clic de más,
 * y en el menú de Marketing chocaba con su bandeja, que también se llama
 * "Solicitudes").
 */
const SOLICITUDES_CHILDREN: SidebarItem[] = [
  { href: "/tintometria/solicitudes", label: "Solicitudes a laboratorio", icon: FlaskConical },
  { href: "/solicitud-credito", label: "Solicitud de Crédito", icon: FileCheck },
  { href: "/nuevo-cliente", label: "Nuevo Cliente", icon: UserPlus },
  { href: "/solicitud-muestra", label: "Solicitud de Muestra", icon: PaintBucket },
];

/** Grupo "Solicitudes" completo, con sus sub-secciones. */
export const solicitudesSidebarItem = (extra: Partial<SidebarItem> = {}): SidebarItem => ({
  href: "/solicitudes",
  label: "Solicitudes",
  icon: Inbox,
  children: SOLICITUDES_CHILDREN.map((c) => ({ ...c })),
  ...extra,
});

/**
 * Mantención (CMMS) salió del sidebar de TODOS los roles.
 *
 * El módulo está marcado para eliminarse: se oculta primero el acceso —el ítem
 * "Mantención" y todo su desplegable— y recién después se borra el código, para
 * poder volver atrás con un solo commit si alguien todavía lo estaba usando.
 *
 * Lo que NO cambió: las rutas `/mantenciones` y `/cmms/*` siguen registradas en
 * App.tsx, los permisos `cmms.*` siguen gobernando el acceso y las tablas siguen
 * en la base. Quien tenga el link entra igual; solo desaparece el acceso del menú.
 *
 * El inventario completo de lo que hay que borrar cuando se confirme la baja está
 * en DEPRECAR-MANTENCION.md (raíz del repo).
 */

/**
 * Menú del administrador: la referencia curada del sistema.
 *
 * Vive afuera de SIDEBAR_CONFIG porque no lo usa solo el admin: el supervisor
 * monta exactamente este mismo menú (ver SUPERVISOR_SIDEBAR_POR_SEGMENTO). Se
 * consume siempre por `adminSidebarItems()`, que entrega una copia fresca.
 */
const ADMIN_SIDEBAR: SidebarItem[] = [
  {
    href: "/",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/ecommerce",
    label: "Panorámica Market",
    icon: ShoppingCart,
    isPremium: true,
    children: [
      {
        href: "/ecommerce-pedidos",
        label: "Pedidos",
        icon: PackageSearch,
      },
      {
        href: "/productos",
        label: "Productos",
        icon: Package,
      },
      {
        href: "/clientes",
        label: "Clientes",
        icon: Users,
      },
      // Cotizaciones oculta del sidebar (ruta /cotizaciones-b2c sigue activa)
      // {
      //   href: "/cotizaciones-b2c",
      //   label: "Cotizaciones",
      //   icon: FileText,
      // },
      // CRM oculto del sidebar (la página sigue accesible por URL /seguimiento-clientes).
      // {
      //   href: "/seguimiento-clientes",
      //   label: "CRM",
      //   icon: UserCheck,
      // },
      {
        href: "/donde-comprar-admin",
        label: "Dónde Comprar",
        icon: MapPin,
      },
      {
        href: "/mailing",
        label: "Mailing",
        icon: Mail,
      },
      {
        href: "/ecommerce",
        label: "Configuración",
        icon: ShoppingCart,
      },
    ],
    separator: true,
  },
  // ── Operación diaria ──
  {
    href: "/tareas",
    label: "Panel de Trabajo",
    icon: CheckCircle2,
  },
  {
    href: "/mapa-mercado",
    label: "Mapa de Mercado",
    icon: MapPin,
  },
  // Solicitudes del cotizador público del sitio web. Antes era una pestaña
  // dentro de Market → Pedidos; ahora tiene su propio ítem.
  {
    href: "/cotizaciones-b2c",
    label: "Cotizaciones Web",
    icon: Inbox,
  },
  {
    href: "/tomador-pedidos-v2",
    label: "Tomador de Pedidos",
    icon: ClipboardCheck,
  },
  {
    href: "/inventario",
    label: "Inventario",
    icon: Warehouse,
  },
  // Logística sube a primer nivel (antes vivía dentro del desplegable de Market)
  {
    href: "/logistica-rutas",
    label: "Logística",
    icon: Truck,
  },
  {
    href: "/gastos-empresariales",
    label: "Rendición de Gastos",
    icon: Banknote,
  },
  // Solicitudes a otras áreas (crédito y alta de cliente las resuelve Finanzas;
  // laboratorio, el laboratorio): ver `solicitudesSidebarItem`.
  solicitudesSidebarItem(),
  {
    href: "/tintometria",
    label: "Tintometría",
    icon: Palette,
    children: [
      {
        href: "/tintometria/carta",
        label: "Pantonera Digital",
        icon: Palette,
      },
      {
        href: "/tintometria/libro",
        label: "Libro de Fórmulas",
        icon: BookOpen,
      },
      {
        href: "/tintometria/admin",
        label: "Administrar Datos",
        icon: Settings,
      },
      // Calcular Costos y Selector Visual ocultos por ahora (oct-2026): las
      // rutas /tintometria/calculadora y /tintometria/selector siguen activas.
    ],
    separator: true,
  },
  // ── Marketing ──
  // Email Marketing salió del sidebar: vive como pestaña del módulo Marketing
  // (la ruta /campanas sigue activa y el permiso market.campanas la gobierna).
  marketingSidebarItem({ separator: true }),
  // ── Finanzas ──
  {
    href: "/facturas",
    label: "Finanzas",
    icon: Receipt,
  },
  {
    href: "/margen",
    label: "Margen",
    icon: TrendingUp,
  },
  {
    href: "/comisiones",
    label: "Comisiones",
    icon: DollarSign,
  },
  // Remuneraciones va pegado a Comisiones: la comisión que se calcula ahí es la
  // que después se compara contra la liquidación de Talana.
  {
    href: "/remuneraciones",
    label: "Remuneraciones",
    icon: Wallet,
  },
  // El estado de resultados va justo debajo: es la otra mitad de la misma
  // pregunta. Lo que Talana paga por sueldos tiene que calzar con lo que la
  // contabilidad cargó, y ese cruce se mira desde acá.
  {
    href: "/estado-resultados",
    label: "Estado de Resultado",
    icon: Scale,
    separator: true,
  },
  // ── Post-venta ──
  // Visitas Técnicas volvió al sidebar (sep-2026), sobre Reclamos: dejó de ser
  // pestaña del Panel de Trabajo.
  {
    href: "/visitas-tecnicas",
    label: "Visitas Técnicas",
    icon: FileCheck,
  },
  {
    href: "/reclamos-generales",
    label: "Reclamos",
    icon: AlertTriangle,
    separator: true,
  },
  // ── Resto de módulos del admin (fuera del orden pedido, van al final) ──
  // Mantención (CMMS) oculto: módulo a eliminar (ver nota arriba y
  // DEPRECAR-MANTENCION.md).
  {
    href: "/configuracion",
    label: "Configuración",
    icon: Settings,
  },

];

/** Copia fresca del menú del administrador. */
export const adminSidebarItems = (): SidebarItem[] => cloneSidebarItems(ADMIN_SIDEBAR);

/**
 * Segmentos de supervisión con menú propio.
 *
 * "general" es el supervisor sin segmento asignado (o con uno que no es
 * Construcción ni Ferretería, ej. Industrial): usa el menú base.
 */
export type SupervisorSegmento = "construccion" | "ferreteria" | "general";

/**
 * Segmento de un supervisor a partir de su `assignedSegment`.
 *
 * `assigned_segment` es texto libre cargado a mano en Gestión de Usuarios
 * ("CONSTRUCCION", "Ferreterías", "construccion"…), así que se compara por
 * raíz y sin acentos, igual que en el Panel de Trabajo (pages/tareas.tsx).
 */
export function resolveSupervisorSegmento(assignedSegment?: string | null): SupervisorSegmento {
  const s = (assignedSegment ?? "").toLowerCase();
  if (s.includes("construc")) return "construccion";
  if (s.includes("ferreter")) return "ferreteria";
  return "general";
}

/**
 * Menú del supervisor, por segmento.
 *
 * HOY los tres son el mismo menú —el del administrador— porque así se pidió:
 * el supervisor ve exactamente lo que ve el admin (lo que efectivamente
 * aparece lo sigue recortando el filtro por permisos del rol).
 *
 * La razón de tener tres entradas separadas aunque devuelvan lo mismo es
 * poder diferenciarlas después SIN tocar el resto del sistema: para darle a
 * Construcción o a Ferretería un ítem propio, o sacarle uno, basta editar su
 * entrada acá. Ejemplo de cómo quedaría un menú que se separa del base:
 *
 *   construccion: () => {
 *     const items = adminSidebarItems();
 *     items.push({ href: "/visitas-tecnicas", label: "Visitas Técnicas", icon: FileCheck });
 *     return items;
 *   },
 *
 * El segmento sale de `salespeople_users.assigned_segment` del usuario; quien
 * no tenga segmento cae en "general".
 */
export const SUPERVISOR_SIDEBAR_POR_SEGMENTO: Record<SupervisorSegmento, () => SidebarItem[]> = {
  construccion: () => adminSidebarItems(),
  ferreteria: () => adminSidebarItems(),
  general: () => adminSidebarItems(),
};

/** Menú del supervisor según el segmento que tenga asignado. */
export function supervisorSidebarItems(assignedSegment?: string | null): SidebarItem[] {
  return SUPERVISOR_SIDEBAR_POR_SEGMENTO[resolveSupervisorSegmento(assignedSegment)]();
}

export const SIDEBAR_CONFIG: Record<string, SidebarItem[]> = {
  admin: adminSidebarItems(),

  jefe_planta: [
    {
      href: "/",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      href: "/visitas-tecnicas",
      label: "Visitas Técnicas",
      icon: FileCheck,
    },
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
    // Mantención (CMMS) oculto: módulo a eliminar (ver nota arriba y
    // DEPRECAR-MANTENCION.md).
    {
      href: "/productos",
      label: "Productos",
      icon: Package,
      separator: true,
    },
    {
      href: "/tintometria",
      label: "Tintometría",
      icon: Palette,
      children: [
        {
          href: "/tintometria/carta",
          label: "Pantonera Digital",
          icon: Palette,
        },
        {
          href: "/tintometria/libro",
          label: "Libro de Fórmulas",
          icon: BookOpen,
        },
        {
          href: "/tintometria/admin",
          label: "Administrar Datos",
          icon: Settings,
        },
        // Calcular Costos y Selector Visual ocultos por ahora (oct-2026): las
        // rutas /tintometria/calculadora y /tintometria/selector siguen activas.
      ],
    },
    solicitudesSidebarItem(),

  ],

  // El rol `mantencion` no tenía otro módulo que el CMMS, así que al ocultarlo su
  // menú queda solo con "Rendición de Gastos" (el ítem que se agrega abajo a todos
  // los roles). Sigue aterrizando en Órdenes de Trabajo al entrar (App.tsx), o sea
  // que puede trabajar; lo que perdió es el menú. Cuando se confirme la baja del
  // módulo hay que decidir qué pasa con el rol: ver DEPRECAR-MANTENCION.md.
  mantencion: [],

  // Supervisor: el MISMO menú que el administrador.
  //
  // Esta entrada es solo el fallback estático (cualquiera que lea
  // SIDEBAR_CONFIG directo). El menú real lo arma `buildSidebarItems` con
  // `supervisorSidebarItems(assignedSegment)`, que ya distingue Construcción
  // de Ferretería (ver SUPERVISOR_SIDEBAR_POR_SEGMENTO).
  supervisor: supervisorSidebarItems(),

  // Encargados de Área: acceso a Dashboard, Panorámica Market, Productos, Finanzas y Tomador de Pedidos
  encargado_area: [
    {
      href: "/",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      href: "/ecommerce",
      label: "Panorámica Market",
      icon: ShoppingCart,
      isPremium: true,
      children: [
        {
          href: "/ecommerce-pedidos",
          label: "Pedidos",
          icon: PackageSearch,
        },
        {
          href: "/productos",
          label: "Productos",
          icon: Package,
        },
        {
          href: "/clientes",
          label: "Clientes",
          icon: Users,
        },
        {
          href: "/logistica-rutas",
          label: "Logística",
          icon: Truck,
        },
        // Cotizaciones oculta del sidebar (ruta /cotizaciones-b2c sigue activa)
        // {
        //   href: "/cotizaciones-b2c",
        //   label: "Cotizaciones",
        //   icon: FileText,
        // },
        // CRM oculto del sidebar (la página sigue accesible por URL /seguimiento-clientes).
        // {
        //   href: "/seguimiento-clientes",
        //   label: "CRM",
        //   icon: UserCheck,
        // },
        {
          href: "/donde-comprar-admin",
          label: "Dónde Comprar",
          icon: MapPin,
        },
        {
          href: "/mailing",
          label: "Mailing",
          icon: Mail,
        },
        {
          href: "/campanas",
          label: "Campañas Mailing",
          icon: Send,
        },
        {
          href: "/ecommerce",
          label: "Configuración",
          icon: ShoppingCart,
        },
      ],
      separator: true,
    },
    {
      href: "/facturas",
      label: "Finanzas",
      icon: Receipt,
    },
    {
      href: "/tomador-pedidos-v2",
      label: "Tomador de Pedidos",
      icon: ClipboardCheck,
    },
  ],

  // Menú estandarizado del vendedor (igual para TODOS los vendedores: se
  // gobierna por el rol RBAC `salesperson`, no usuario por usuario).
  //
  // El orden es el del trabajo diario: primero vender (tomador y sus pedidos,
  // panel, precios, stock), después lo administrativo (gastos, crédito) y al
  // final el seguimiento de lo que ya pasó (reclamos).
  //
  // Fuera a propósito: Productos (entra solo a Lista de Precios e Inventario),
  // Clientes (la ficha se abre desde el Panel de Trabajo) y Marketing.
  salesperson: [
    {
      href: "/",
      label: "Dashboard",
      icon: LayoutDashboard,
      separator: true,
    },
    {
      href: "/tomador-pedidos-v2",
      label: "Tomador de Pedidos",
      icon: ClipboardCheck,
      isPremium: true,
    },
    {
      // Junto al Tomador: el vendedor revisa ahí mismo lo que acaba de ingresar
      href: "/seguimiento-pedidos",
      label: "Pedidos",
      icon: PackageSearch,
    },
    {
      href: "/tareas",
      label: "Panel de Trabajo",
      icon: CheckCircle2,
    },
    {
      href: "/mapa-mercado",
      label: "Mapa de Mercado",
      icon: MapPin,
      separator: true,
    },
    {
      // Solo la lista COMERCIAL y en solo lectura: sin el permiso
      // "productos.costos" la página muestra costos, márgenes y simulador,
      // pero esconde la edición (editar, importar, ajuste masivo).
      href: "/lista-precios",
      label: "Lista de Precios",
      icon: FileSpreadsheet,
    },
    {
      href: "/inventario",
      label: "Inventarios",
      icon: Warehouse,
      separator: true,
    },
    {
      href: "/gastos-empresariales",
      label: "Rendición de Gastos",
      icon: Banknote,
    },
    { ...solicitudesSidebarItem(), separator: true },
    {
      href: "/visitas-tecnicas",
      label: "Visitas Técnicas",
      icon: FileCheck,
    },
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
      separator: true,
    },
    // Tintometría oculta temporalmente para vendedores
    // {
    //   href: "/tintometria",
    //   label: "Tintometría",
    //   icon: Palette,
    //   children: [
    //     {
    //       href: "/tintometria/admin",
    //       label: "Administrar Datos",
    //       icon: Settings,
    //     },
    //     {
    //       href: "/tintometria/calculadora",
    //       label: "Calcular Costos",
    //       icon: DollarSign,
    //     },
    //     {
    //       href: "/tintometria/selector",
    //       label: "Selector Visual",
    //       icon: PaintBucket,
    //     },
    //   ],
    // },

  ],

  client: [
    {
      href: "/",
      label: "Mi Panel",
      icon: Package,
    },
    {
      href: "/mis-pedidos",
      label: "Mis Pedidos",
      icon: ShoppingCart,
    },
    {
      href: "/solicitar-cotizacion",
      label: "Solicitar Cotización",
      icon: FileText,
    },

    {
      href: "/tintometria",
      label: "Tintometría",
      icon: Palette,
      children: [
        {
          href: "/tintometria/carta",
          label: "Pantonera Digital",
          icon: Palette,
        },
        {
          href: "/tintometria/libro",
          label: "Libro de Fórmulas",
          icon: BookOpen,
        },
        {
          href: "/tintometria/admin",
          label: "Administrar Datos",
          icon: Settings,
        },
        // Calcular Costos y Selector Visual ocultos por ahora (oct-2026): las
        // rutas /tintometria/calculadora y /tintometria/selector siguen activas.
      ],
    },
    solicitudesSidebarItem(),

  ],

  reception: [
    {
      href: "/",
      label: "Recepción",
      icon: ClipboardCheck,
      separator: true,
    },
    {
      href: "/ecommerce",
      label: "Panorámica Market",
      icon: ShoppingCart,
      isPremium: true,
      children: [
        {
          href: "/ecommerce-pedidos",
          label: "Pedidos",
          icon: PackageSearch,
        },
        {
          href: "/productos",
          label: "Productos",
          icon: Package,
        },
        {
          href: "/clientes",
          label: "Clientes",
          icon: Users,
        },
        {
          href: "/logistica-rutas",
          label: "Logística",
          icon: Truck,
        },
        // Cotizaciones oculta del sidebar (ruta /cotizaciones-b2c sigue activa)
        // {
        //   href: "/cotizaciones-b2c",
        //   label: "Cotizaciones",
        //   icon: FileText,
        // },
        // Solo visible si a la recepcionista se le habilita el CRM
        // (Gestión de Usuarios → Acceso CRM); el filtro por permiso lo oculta.
        // CRM oculto del sidebar (la página sigue accesible por URL /seguimiento-clientes).
        // {
        //   href: "/seguimiento-clientes",
        //   label: "CRM",
        //   icon: UserCheck,
        // },
        {
          href: "/donde-comprar-admin",
          label: "Dónde Comprar",
          icon: MapPin,
        },
        {
          href: "/mailing",
          label: "Mailing",
          icon: Mail,
        },
        {
          href: "/campanas",
          label: "Campañas Mailing",
          icon: Send,
        },
        {
          href: "/ecommerce",
          label: "Configuración",
          icon: ShoppingCart,
        },
      ],
      separator: true,
    },
    {
      href: "/facturas",
      label: "Finanzas",
      icon: Receipt,
    },
  ],

  tecnico_obra: [
    // Dashboard primero (pedido oct-2026); antes llegaba como "extra" al final.
    {
      href: "/",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    // Las pestañas de Visitas Técnicas, como módulos sueltos (pedido oct-2026). El
    // dashboard de visitas no va aparte: es lo que abre "Dashboard" para este rol (App.tsx).
    {
      href: "/visitas-tecnicas/visitas",
      label: "Visitas",
      icon: FileText,
    },
    // El Panel de Trabajo de su área, con cada sección como módulo suelto
    // (pedido oct-2026): /tareas/<pestaña> abre esa pestaña sin la barra de pestañas.
    {
      href: "/tareas/seguimiento",
      label: "Seguimiento",
      icon: UserCheck,
    },
    {
      href: "/tareas/obras",
      label: "Obras",
      icon: Building2,
    },
    {
      href: "/tareas/crm",
      label: "CRM",
      icon: Users,
    },
    {
      href: "/tareas/calendario",
      label: "Calendario",
      icon: Calendar,
    },
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
    {
      href: "/inventario",
      label: "Inventario",
      icon: Package,
    },
    {
      href: "/clientes",
      label: "Clientes",
      icon: Users,
    },
  ],

  laboratorio: [
    {
      href: "/visitas-tecnicas",
      label: "Visitas Técnicas",
      icon: FileCheck,
    },
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
    {
      href: "/productos",
      label: "Productos",
      icon: Package,
    },
    {
      href: "/tintometria",
      label: "Tintometría",
      icon: Palette,
      children: [
        {
          href: "/tintometria/carta",
          label: "Pantonera Digital",
          icon: Palette,
        },
        {
          href: "/tintometria/libro",
          label: "Libro de Fórmulas",
          icon: BookOpen,
        },
        {
          href: "/tintometria/admin",
          label: "Administrar Datos",
          icon: Settings,
        },
        // Calcular Costos y Selector Visual ocultos por ahora (oct-2026): las
        // rutas /tintometria/calculadora y /tintometria/selector siguen activas.
      ],
    },
    solicitudesSidebarItem(),
  ],

  // Roles organizacionales - Acceso a Reclamos Generales
  // (tenían también Mantención, oculto: módulo a eliminar, ver nota arriba y
  // DEPRECAR-MANTENCION.md).
  produccion: [
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
    {
      href: "/productos",
      label: "Productos",
      icon: Package,
    },
  ],

  logistica_bodega: [
    {
      href: "/",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      href: "/facturas",
      label: "Finanzas",
      icon: Receipt,
    },
    {
      href: "/productos",
      label: "Productos",
      icon: Package,
      separator: true,
    },
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
    // Mantención (CMMS) oculto: módulo a eliminar (ver nota arriba y
    // DEPRECAR-MANTENCION.md).
  ],

  // Orden pedido por Planificación (oct-2026): Dashboard, los módulos de
  // consulta sueltos (Pedidos y Logística de Market salen del grupo), luego
  // Tintometría y Reclamos al final. Cada ítem se filtra por su permiso, y al
  // estar acá los "extras" no los vuelven a agregar al final.
  planificacion: [
    // Dashboard primero: si el rol tiene el permiso, es su pantalla de inicio
    // (ver App.tsx). Sin el permiso, el filtro del sidebar lo esconde.
    {
      href: "/",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      href: "/ecommerce-pedidos",
      label: "Pedidos",
      icon: PackageSearch,
    },
    {
      href: "/logistica-rutas",
      label: "Logística",
      icon: Truck,
    },
    {
      href: "/inventario",
      label: "Inventario",
      icon: Warehouse,
    },
    // Productos fuera de su menú (ver EXTRAS_OCULTOS_POR_ROL en sidebar-permissions).
    {
      href: "/clientes",
      label: "Clientes",
      icon: Users,
    },
    // Finanzas solo con Lista de Precios, Facturas, NVV y GDV (facturas-main
    // le esconde Proyección y Presupuesto).
    {
      href: "/facturas",
      label: "Finanzas",
      icon: Receipt,
    },
    {
      href: "/margen",
      label: "Margen",
      icon: TrendingUp,
    },
    {
      href: "/tintometria",
      label: "Tintometría",
      icon: Palette,
      children: [
        {
          href: "/tintometria/carta",
          label: "Pantonera Digital",
          icon: Palette,
        },
        {
          href: "/tintometria/libro",
          label: "Libro de Fórmulas",
          icon: BookOpen,
        },
        {
          href: "/tintometria/admin",
          label: "Administrar Datos",
          icon: Settings,
        },
      ],
      separator: true,
    },
    // Solo laboratorio y muestra: crédito y alta de cliente no son de su área
    // (además van ocultos en EXTRAS_OCULTOS_POR_ROL para que no se sumen).
    solicitudesSidebarItem({
      children: SOLICITUDES_CHILDREN.filter((c) =>
        c.href === "/tintometria/solicitudes" || c.href === "/solicitud-muestra",
      ).map((c) => ({ ...c })),
    }),
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
    // Mantención (CMMS) oculto: módulo a eliminar (ver nota arriba y
    // DEPRECAR-MANTENCION.md).
  ],

  bodega_materias_primas: [
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
    // Mantención (CMMS) oculto: módulo a eliminar (ver nota arriba y
    // DEPRECAR-MANTENCION.md).
  ],

  prevencion_riesgos: [
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
  ],

  // Roles de área - Solo acceso a Reclamos Generales
  area_produccion: [
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
  ],

  area_logistica: [
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
  ],

  area_aplicacion: [
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
  ],

  area_materia_prima: [
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
  ],

  area_colores: [
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
  ],

  area_envase: [
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
  ],

  area_etiqueta: [
    {
      href: "/reclamos-generales",
      label: "Reclamos",
      icon: AlertTriangle,
    },
  ],

  recursos_humanos: [
    {
      href: "/comisiones",
      label: "Comisiones",
      icon: DollarSign,
    },
    {
      href: "/remuneraciones",
      label: "Remuneraciones",
      icon: Wallet,
    },
    solicitudesSidebarItem(),
    {
      href: "/gastos-empresariales",
      label: "Rendición de Gastos",
      icon: Banknote,
    },
  ],

  // El rol Marketing trabaja entero dentro de su módulo: "Hoy", la bandeja de
  // solicitudes y sus tareas viven ahí. Antes tenía además el Panel de Trabajo, que
  // le mostraba lo mismo con otra interfaz (una bandeja de solicitudes distinta y un
  // "Mis tareas" paralelo) y era la principal fuente de confusión.
  //
  // Acá las sub-secciones van planas, al mismo nivel, y no colgando de un desplegable
  // "Marketing": para este rol el módulo ES el sistema, así que un grupo que agrupa
  // todo el menú no separa nada y solo agrega un clic para llegar a cualquier parte.
  // Los demás roles sí lo siguen viendo agrupado, porque ahí Marketing es un módulo
  // más entre varios (ver `marketingSidebarItem`).
  marketing: marketingChildren(),
};

const GASTOS_SIDEBAR_ITEM: SidebarItem = {
  href: "/gastos-empresariales",
  label: "Rendición de Gastos",
  icon: Banknote,
};

for (const role of Object.keys(SIDEBAR_CONFIG)) {
  if (role === "client") continue;
  const items = SIDEBAR_CONFIG[role];
  const alreadyHasGastos = items.some(
    (item) => item.href === "/gastos-empresariales"
  );
  if (!alreadyHasGastos) {
    items.push({ ...GASTOS_SIDEBAR_ITEM });
  }
}