/**
 * Sidebar dinámico según permisos efectivos del rol.
 *
 * El sidebar base de cada rol (SIDEBAR_CONFIG) se conserva como
 * estructura/orden de referencia y se filtra por permisos. Si un admin
 * otorga a un rol módulos que su sidebar base no contempla, se agregan
 * al final ("extras") usando una representación canónica, fusionándolos
 * dentro de los grupos existentes (Market, Tintometría, Mantención)
 * cuando corresponde.
 */
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Package,
  Settings,
  ShoppingCart,
  Palette,
  ClipboardCheck,
  DollarSign,
  TrendingUp,
  Receipt,
  FileCheck,
  PaintBucket,
  Wrench,
  AlertTriangle,
  Banknote,
  Calendar,
  ExternalLink,
  PackageSearch,
  Truck,
  UserCheck,
  BookOpen,
  MapPin,
  Mail,
  Send,
  Wallet,
  Scale,
  FlaskConical,
  Inbox,
} from "lucide-react";
import {
  SIDEBAR_CONFIG,
  marketingSidebarItem,
  supervisorSidebarItems,
  type SidebarItem,
} from "@/config/sidebar-config";
import { PERMISSION_BY_HREF, ROLES_MAPA_OBRAS } from "@shared/permissions";

type Can = (key: string) => boolean;

/**
 * Sub-secciones administrativas de Marketing (plata del área). El módulo ya las
 * esconde para quien no corresponde; esto evita además el ítem muerto en el menú.
 * El criterio es el mismo `isAdmin` que usa `pages/marketing.tsx`.
 */
const MARKETING_ADMIN_HREFS = new Set(["/marketing/gastos", "/marketing/presupuesto", "/marketing/proveedores"]);
const MARKETING_ADMIN_ROLES = new Set(["admin", "supervisor", "encargado_area", "marketing"]);

function filterMarketingByRole(items: SidebarItem[], role: string | undefined): SidebarItem[] {
  if (role && MARKETING_ADMIN_ROLES.has(role)) return items;
  return items.map((item) =>
    item.href === "/marketing" && item.children
      ? { ...item, children: item.children.filter((c) => !MARKETING_ADMIN_HREFS.has(c.href)) }
      : item,
  );
}

/**
 * Rutas que ningún rol salvo `admin` puede ver, tenga el permiso o no.
 * Remuneraciones muestra el líquido, el cargo y el costo empresa de toda la
 * empresa, y el Estado de Resultados el resultado completo: el permiso existe para el panel,
 * pero el cerrojo es el rol, acá, en la ruta (App.tsx) y en la API
 * (server/routes-remuneraciones.ts, server/routes-balance.ts).
 */
const HREFS_SOLO_ADMIN = new Set(["/remuneraciones", "/estado-resultados"]);

function permissionKeyForItem(item: SidebarItem): string | null {
  if (item.isExternalCatalog) return "mi_catalogo";
  return PERMISSION_BY_HREF[item.href] || null;
}

/** Filtra ítems (y sub-ítems) según permisos; ítems sin mapping quedan visibles. */
function filterByPermissions(items: SidebarItem[], can: Can, role?: string): SidebarItem[] {
  const visible = (item: SidebarItem) => {
    if (HREFS_SOLO_ADMIN.has(item.href) && role !== "admin") return false;
    if (item.href === "/mapa-mercado" && !ROLES_MAPA_OBRAS.includes(role || "")) return false;
    const key = permissionKeyForItem(item);
    return !key || can(key);
  };
  const result: SidebarItem[] = [];
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      const children = item.children.filter(visible);
      // Un grupo sin sub-ítems visibles se oculta completo
      if (children.length > 0) result.push({ ...item, children });
    } else if (visible(item)) {
      result.push(item);
    }
  }
  return result;
}

/** Claves de permiso ya representadas en el sidebar base del rol */
function collectCoveredKeys(items: SidebarItem[]): Set<string> {
  const covered = new Set<string>();
  const visit = (item: SidebarItem) => {
    const key = permissionKeyForItem(item);
    if (key) covered.add(key);
    item.children?.forEach(visit);
  };
  items.forEach(visit);
  return covered;
}

// ── Representación canónica de módulos para "extras" ──

interface ExtraGroupTemplate {
  href: string;
  label: string;
  icon: any;
  isPremium?: boolean;
  isNuevo?: boolean;
  children: { key: string; href: string; label: string; icon: any; isNuevo?: boolean }[];
}

const EXTRA_GROUPS: ExtraGroupTemplate[] = [
  {
    href: "/ecommerce",
    label: "Panorámica Market",
    icon: ShoppingCart,
    isPremium: true,
    children: [
      { key: "market.pedidos", href: "/ecommerce-pedidos", label: "Pedidos", icon: PackageSearch },
      { key: "market.logistica", href: "/logistica-rutas", label: "Logística", icon: Truck },
      { key: "market.donde_comprar", href: "/donde-comprar-admin", label: "Dónde Comprar", icon: MapPin },
      { key: "market.mailing", href: "/mailing", label: "Mailing", icon: Mail },
      { key: "market.configuracion", href: "/ecommerce", label: "Configuración", icon: ShoppingCart },
    ],
  },
  {
    href: "/tintometria",
    label: "Tintometría",
    icon: Palette,
    // Destacado como novedad (oct-2026): el Libro de Fórmulas recién se abrió a vendedores
    isNuevo: true,
    children: [
      { key: "tintometria.carta", href: "/tintometria/carta", label: "Pantonera Digital", icon: Palette },
      { key: "tintometria.formulas", href: "/tintometria/libro", label: "Libro de Fórmulas", icon: BookOpen, isNuevo: true },
      { key: "tintometria.admin", href: "/tintometria/admin", label: "Administrar Datos", icon: Settings },
      // Ocultos por ahora (oct-2026), igual que en sidebar-config: si quedan
      // acá, los "extras" los reponen a quien tenga el permiso.
      // { key: "tintometria.calculadora", href: "/tintometria/calculadora", label: "Calcular Costos", icon: DollarSign },
      // { key: "tintometria.selector", href: "/tintometria/selector", label: "Selector Visual", icon: PaintBucket },
    ],
  },
  // Mismo grupo "Solicitudes" que en sidebar-config (`solicitudesSidebarItem`):
  // si el rol ya lo trae, lo que le falte se suma adentro y no suelto al final.
  {
    href: "/solicitudes",
    label: "Solicitudes",
    icon: Inbox,
    children: [
      { key: "tintometria.solicitudes", href: "/tintometria/solicitudes", label: "Solicitudes a laboratorio", icon: FlaskConical },
      { key: "solicitud_credito", href: "/solicitud-credito", label: "Solicitud de Crédito", icon: FileCheck },
      { key: "nuevo_cliente", href: "/nuevo-cliente", label: "Nuevo Cliente", icon: UserPlus },
      { key: "solicitud_muestra", href: "/solicitud-muestra", label: "Solicitud de Muestra", icon: PaintBucket },
    ],
  },
  // Mantención (CMMS) oculto del sidebar para todos los roles: el módulo está
  // marcado para eliminarse. Tiene que quedar fuera también acá, no solo del
  // sidebar base: si no, los "extras" le reponen el grupo a cualquier rol que
  // conserve permisos cmms.*, que es justamente lo que se quiere esconder. Las
  // rutas /mantenciones y /cmms/* y los permisos cmms.* siguen activos.
  // Ver DEPRECAR-MANTENCION.md.
  // {
  //   href: "/mantenciones",
  //   label: "Mantención",
  //   icon: Wrench,
  //   children: [
  //     { key: "cmms.dashboard", href: "/cmms", label: "Dashboard CMMS", icon: LayoutDashboard },
  //     { key: "cmms.mantenciones_planificadas", href: "/cmms/mantenciones-planificadas", label: "Mantenciones Planificadas", icon: TrendingUp },
  //     { key: "cmms.ordenes", href: "/mantenciones", label: "Órdenes de Trabajo", icon: Wrench },
  //     { key: "cmms.equipos", href: "/cmms/equipos", label: "Equipos Críticos", icon: Settings },
  //     { key: "cmms.proveedores", href: "/cmms/proveedores", label: "Proveedores", icon: Users },
  //     { key: "cmms.presupuesto", href: "/cmms/presupuesto", label: "Presupuesto", icon: DollarSign },
  //     { key: "cmms.gastos_materiales", href: "/cmms/gastos-materiales", label: "Gastos de Materiales", icon: Receipt },
  //     { key: "cmms.planes_preventivos", href: "/cmms/planes-preventivos", label: "Planes Preventivos", icon: Calendar },
  //     { key: "cmms.calendario", href: "/cmms/calendario", label: "Calendario", icon: Calendar },
  //   ],
  // },
];

const EXTRA_TOP_LEVEL: { key: string; item: SidebarItem }[] = [
  { key: "dashboard", item: { href: "/", label: "Dashboard", icon: LayoutDashboard } },
  { key: "productos", item: { href: "/productos", label: "Productos", icon: Package } },
  { key: "clientes", item: { href: "/clientes", label: "Clientes", icon: Users } },
  // CRM para quien lo tiene habilitado y NO trabaja desde el Panel de Trabajo.
  // Desde jul-2026 el CRM vive como pestaña del Panel, y admin, supervisor y
  // vendedor entran por ahí (por eso el vendedor lo tiene en
  // EXTRAS_OCULTOS_POR_ROL). Pero el resto de los roles no tiene el Panel en su
  // menú: un técnico o recepción con "Acceso CRM" prendido en Gestión de
  // Usuarios quedaba con el permiso y sin ninguna puerta para entrar
  // (reporte de sep-2026, Matías Flores).
  { key: "clientes.seguimiento", item: { href: "/seguimiento-clientes", label: "CRM", icon: UserCheck } },
  { key: "clientes.ayuda_memoria", item: { href: "/ayuda-memoria", label: "Ayuda Memoria", icon: BookOpen } },
  { key: "tomador_pedidos", item: { href: "/tomador-pedidos-v2", label: "Tomador de Pedidos", icon: ClipboardCheck } },
  { key: "seguimiento_pedidos", item: { href: "/seguimiento-pedidos", label: "Pedidos", icon: PackageSearch } },
  { key: "mis_pedidos", item: { href: "/mis-pedidos", label: "Mis Pedidos", icon: ShoppingCart } },
  { key: "marketing", item: marketingSidebarItem() },
  // Email Marketing salió del sidebar: vive como pestaña del módulo Marketing
  // (la ruta /campanas sigue activa y el permiso market.campanas la gobierna).
  // { key: "market.campanas", item: { href: "/campanas", label: "Campañas Mailing", icon: Send } },
  { key: "finanzas", item: { href: "/facturas", label: "Finanzas", icon: Receipt } },
  { key: "margen", item: { href: "/margen", label: "Margen", icon: TrendingUp } },
  { key: "rrhh.comisiones", item: { href: "/comisiones", label: "Comisiones", icon: DollarSign } },
  { key: "rrhh.remuneraciones", item: { href: "/remuneraciones", label: "Remuneraciones", icon: Wallet } },
  { key: "finanzas.balance", item: { href: "/estado-resultados", label: "Estado de Resultado", icon: Scale } },
  // Solicitud de Crédito y Nuevo Cliente pasaron al grupo "Solicitudes" (EXTRA_GROUPS).
  { key: "gastos", item: { href: "/gastos-empresariales", label: "Rendición de Gastos", icon: Banknote } },
  // Visitas Técnicas va sobre Reclamos: volvió al sidebar (sep-2026) y dejó de ser
  // pestaña del Panel de Trabajo. El permiso postventa.visitas gobierna el acceso.
  { key: "postventa.visitas", item: { href: "/visitas-tecnicas", label: "Visitas Técnicas", icon: FileCheck } },
  { key: "postventa.reclamos", item: { href: "/reclamos-generales", label: "Reclamos", icon: AlertTriangle } },
  // etl_monitor no genera ítem extra: se accede por la pestaña de Configuración
  { key: "configuracion", item: { href: "/configuracion", label: "Configuración", icon: Settings } },
  { key: "mi_catalogo", item: { href: "/catalogo", label: "Mi Catálogo", icon: ExternalLink, isExternalCatalog: true } },
];

/**
 * Módulos que un rol TIENE por permiso pero que su menú no muestra como ítem
 * de primer nivel. Sin esto, los "extras" reponen al final justo lo que el
 * sidebar base sacó a propósito.
 *
 * El vendedor entra a la ficha del cliente desde su Panel de Trabajo (la obra
 * cuelga del cliente), no desde un ítem "Clientes": el permiso sigue haciendo
 * falta para que la ficha cargue, pero el menú queda como se estandarizó.
 */
const EXTRAS_OCULTOS_POR_ROL: Record<string, Set<string>> = {
  salesperson: new Set(["clientes", "clientes.seguimiento"]),
  // Marketing no usa el CRM aunque tenga el permiso (tareas.tsx tampoco le
  // muestra la pestaña): su trabajo es el módulo Marketing.
  marketing: new Set(["clientes.seguimiento"]),
  // Planificación consulta los pedidos desde "Pedidos" de Market; el
  // seguimiento de pedidos y "Mis Pedidos" sueltos sobraban en su menú.
  // Productos (catálogo con edición de precios) tampoco va en su menú.
  // Técnico de obra: su menú es Visitas Técnicas / Visitas / Obras, Reclamos,
  // Panel de Trabajo e Inventario; Pedidos y CRM sobraban (pedido oct-2026).
  tecnico_obra: new Set(["seguimiento_pedidos", "clientes.seguimiento"]),
  planificacion: new Set(["seguimiento_pedidos", "mis_pedidos", "productos", "solicitud_credito", "nuevo_cliente"]),
};

/** Datos del usuario que cambian su menú más allá del rol. */
export interface SidebarContext {
  /**
   * `salespeople_users.assigned_segment`. Solo lo usa el supervisor, para
   * elegir entre el menú de Construcción y el de Ferretería.
   */
  assignedSegment?: string | null;
  /**
   * Reclamos al final del menú, bajo Tintometría. Lo usan los usuarios de una
   * empresa externa (Pinturería del Sur, nov-2026); el resto mantiene el orden.
   */
  reclamosAlFinal?: boolean;
  /**
   * Gestor de las cotizaciones web de un segmento sin ser admin ni supervisor
   * (Pablo Rossi en Construcción, nov-2026): suma "Cotizaciones Web" al menú,
   * después del Panel de Trabajo como en el del admin.
   */
  cotizacionesWeb?: boolean;
}

/**
 * Construye el sidebar final del rol: base filtrado por permisos +
 * módulos extra otorgados que el base no contempla.
 */
export function buildSidebarItems(
  role: string | undefined,
  can: Can,
  ctx: SidebarContext = {},
): SidebarItem[] {
  // El supervisor no tiene menú propio: monta el mismo del admin, elegido por
  // su segmento (Construcción / Ferretería). Hoy los dos devuelven lo mismo;
  // la separación existe para poder diferenciarlos después.
  const base =
    role === "supervisor"
      ? supervisorSidebarItems(ctx.assignedSegment)
      : SIDEBAR_CONFIG[role || ""] || [];
  const items = filterByPermissions(base, can, role);

  // El sidebar del admin es la referencia curada del sistema: tiene todos
  // los permisos pero solo muestra los módulos elegidos para su menú
  // (varias rutas quedan deliberadamente fuera del sidebar).
  //
  // El supervisor sale por acá también, y por lo mismo: su menú ES el del
  // admin, así que tampoco se le agregan "extras" al final —si no, cualquier
  // permiso suyo que el menú curado deja fuera volvería a aparecer y los dos
  // menús dejarían de ser iguales.
  if (role === "admin" || role === "supervisor") return soltarSolicitudesSueltas(filterMarketingByRole(items, role));

  const covered = collectCoveredKeys(base);
  const ocultos = EXTRAS_OCULTOS_POR_ROL[role || ""] ?? new Set<string>();

  // Grupos extra: fusionar dentro del grupo existente si el rol ya lo tiene
  for (const group of EXTRA_GROUPS) {
    const missingChildren = group.children.filter(
      (child) => !covered.has(child.key) && !ocultos.has(child.key) && can(child.key),
    );
    if (missingChildren.length === 0) continue;

    const newChildren: SidebarItem[] = missingChildren.map(({ key: _key, ...child }) => ({ ...child }));
    const existing = items.find((item) => item.href === group.href && item.children && item.children.length > 0);
    if (existing) {
      existing.children = [...(existing.children || []), ...newChildren];
    } else {
      items.push({
        href: group.href,
        label: group.label,
        icon: group.icon,
        isPremium: group.isPremium,
        isNuevo: group.isNuevo,
        children: newChildren,
      });
    }
  }

  // Módulos sueltos extra
  for (const { key, item } of EXTRA_TOP_LEVEL) {
    if (covered.has(key) || ocultos.has(key) || !can(key)) continue;
    // Mismo cerrojo que en el sidebar base: hay rutas que no salen del rol
    // admin ni con el permiso puesto a mano (ver HREFS_SOLO_ADMIN).
    if (HREFS_SOLO_ADMIN.has(item.href) && role !== "admin") continue;
    if (items.some((existing) => existing.href === item.href && !existing.children)) continue;
    items.push({ ...item, ...(item.children ? { children: item.children.map((c) => ({ ...c })) } : {}) });
  }

  const menu = soltarSolicitudesSueltas(filterMarketingByRole(items, role));
  if (ctx.cotizacionesWeb && !menu.some((item) => item.href === "/cotizaciones-b2c")) {
    const tras = menu.findIndex((item) => item.href === "/tareas");
    menu.splice(tras >= 0 ? tras + 1 : menu.length, 0, { href: "/cotizaciones-b2c", label: "Cotizaciones Web", icon: Inbox });
  }
  if (ctx.reclamosAlFinal) {
    const i = menu.findIndex((item) => item.href === "/reclamos-generales" && !item.children);
    // Baja con su separador, así queda separado de Tintometría por la misma línea.
    if (i >= 0) menu.push(...menu.splice(i, 1));
  }
  return menu;
}

/**
 * El grupo "Solicitudes" con una sola opción visible se muestra como esa opción
 * suelta: un desplegable de un ítem es un clic de más (ver `solicitudesSidebarItem`).
 */
function soltarSolicitudesSueltas(items: SidebarItem[]): SidebarItem[] {
  return items.map((item) =>
    item.href === "/solicitudes" && item.children?.length === 1
      ? { ...item.children[0], separator: item.separator }
      : item,
  );
}
