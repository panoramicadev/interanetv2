import { useState, useMemo, Fragment, type ReactNode } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatCLP } from "@/lib/crm-seguimiento";
import { ICONO_CHIP_SM, ICONO_CHIP_ICONO_SM } from "@/lib/icono-chip";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DollarSign, ChevronDown, ChevronRight, Users, FileText, Download, Percent, RotateCcw,
  Receipt, TrendingUp, Truck, Scale, BadgeDollarSign, SlidersHorizontal, Search, X, CalendarDays, Target,
  type LucideIcon,
} from "lucide-react";

// ─── Tipos ───
interface CommissionItem {
  salesperson: string;
  netRevenue: number;
  netCost: number;
  netMargin: number;
  netMarginPct: number;
  // Regularización del flete (tasa configurable, 4% por defecto)
  fleteObjetivo: number;
  fleteCobrado: number;
  fleteDeficit: number;
  marginAdjusted: number;
  marginAdjustedPct: number;
  lineCount: number;
  overriddenClientCount: number;
  commissionPct: number;
  commissionAmount: number;
  // Comisión sin el piso en 0: negativa = las NC se comieron el margen
  commissionRaw: number;
  // Parte de la comisión por ventas de su cadena (REDMAT) hechas por otros
  // vendedores. Ya viene sumada en commissionAmount.
  cadenaCommission?: number;
  cadenaTramos?: { matriz: string; cadena: string; pct: number; revenue: number; marginAdjusted: number }[];
  // Bono Meta (solo Daniel): ya viene sumado en commissionAmount
  bonoMeta?: BonoMeta | null;
  // Bono aparte de la comisión; solo se juntan en totalAPagar
  bonoAmount?: number;
  totalAPagar?: number;
}
/** Bono Meta de un mes: ventas de Ferreterías sin el vendedor vs su meta. */
interface BonoMetaMes {
  mes: string; metaSegmento: number | null; metaVendedor: number | null; meta: number | null;
  ventas: number; margenAjustado: number; cumplimiento: number | null; pct: number; bono: number;
}
interface BonoMeta {
  salesperson: string; segmento: string; meses: BonoMetaMes[];
  total: { ventas: number; meta: number; margenAjustado: number; bono: number; cumplimiento: number | null };
}
/** "0.8" → "0,8%" */
const pctTexto = (n: number) => `${String(n).replace(".", ",")}%`;
/** Resumen corto del bono para la tarjeta y el pie del detalle. */
function resumenBono(b: BonoMeta): string {
  const conMeta = b.meses.filter((m) => m.meta);
  if (conMeta.length === 0) return `Sin meta de ${b.segmento.toLowerCase()} cargada para el período`;
  if (b.meses.length === 1) {
    const m = b.meses[0];
    const c = m.cumplimiento ?? 0;
    return `Meta Ferreterías sin su código: ${formatCLP(m.ventas)} de ${formatCLP(m.meta)} (${c.toFixed(1).replace(".", ",")}%) · `
      + (m.pct > 0 ? `tramo ${pctTexto(m.pct)} sobre margen ajustado ${formatCLP(m.margenAjustado)}` : "no llega al 80%: sin bono");
  }
  const conBono = b.meses.filter((m) => m.bono > 0).length;
  return `${conBono} de ${conMeta.length} meses con bono · Meta Ferreterías sin su código: ${formatCLP(b.total.ventas)} de ${formatCLP(b.total.meta)}`;
}
interface CommissionTotals {
  netRevenue: number; netMargin: number;
  fleteObjetivo: number; fleteCobrado: number; fleteDeficit: number;
  marginAdjusted: number; commissionAmount: number; commissionRaw: number;
  // Bonos aparte; comisión + bonos solo en totalAPagar
  bonoAmount?: number; totalAPagar?: number;
}
interface CommissionSummary {
  startDate: string;
  endDate: string;
  items: CommissionItem[];
  totals: CommissionTotals;
}
interface DetailClient {
  client: string; revenue: number; cost: number; margin: number; lineCount: number;
  fleteCobrado: number; fleteObjetivo: number; fleteDeficit: number; marginAdjusted: number;
  overridePct: number | null; effectivePct: number;
  fleteOverridePct: number | null; fleteEffectivePct: number;
  /** Cadena a la que pertenece la ferretería ("REDMAT"), si es sucursal de una. */
  cadena?: string;
}
interface DetailDocument {
  document: string; numero: string; tido: string; isCreditNote: boolean;
  client: string; fecha: string;
  revenue: number; cost: number; margin: number; lineCount: number;
  fleteCobrado: number; fleteObjetivo: number; fleteDeficit: number; marginAdjusted: number;
  overridePct: number | null; effectivePct: number; clientPct: number | null;
  fleteOverridePct: number | null; fleteClientPct: number | null; fleteEffectivePct: number;
  cadena?: string;
}
/** Venta de una ferretería de la cadena hecha por OTRO vendedor. */
interface CadenaOtrosRow {
  client: string; vendedor: string;
  revenue: number; cost: number; margin: number;
  fleteCobrado: number; fleteDeficit: number; marginAdjusted: number;
  fleteOverridePct: number | null; fleteEffectivePct: number;
  commission: number;
}
/** Cadena (REDMAT) de la que este vendedor cobra un % sobre ventas ajenas. */
interface CadenaOtros {
  matriz: string; cadena: string; pct: number; rows: CadenaOtrosRow[];
}
interface SalespersonDetail {
  salesperson: string; startDate: string; endDate: string;
  defaultPct: number; defaultFletePct: number;
  clients: DetailClient[]; documents: DetailDocument[];
  cadenaOtros?: CadenaOtros[];
  bonoMeta?: BonoMeta | null;
}

// ─── Encabezado de columna con su explicación ───
// Cada columna del módulo dice de dónde sale su número: son cifras que terminan
// en una liquidación de sueldo, así que nadie debería tener que adivinar cómo
// se calcularon ni pedir que se las expliquen por correo.
const COL_HELP: Record<string, string> = {
  "Facturado neto": "Facturas (FCV) menos notas de crédito (NCV) del período. Solo mercadería: las líneas de flete se cuentan aparte.",
  "Venta neta": "Facturas (FCV) menos notas de crédito (NCV) del período. Solo mercadería: las líneas de flete se cuentan aparte.",
  "Facturado": "Facturas menos notas de crédito de este cliente en el período, sin las líneas de flete.",
  "Costo neto": "Costo de la mercadería vendida: cantidad × costo unitario de cada línea. Los conceptos (fletes, servicios, descuentos) no llevan costo.",
  "Costo": "Costo de la mercadería vendida: cantidad × costo unitario de cada línea. Los conceptos (fletes, servicios, descuentos) no llevan costo.",
  "Margen neto": "Facturado neto − Costo neto.",
  "Margen": "Facturado − Costo.",
  "Flete cobrado": "Lo que se le cobró al cliente por despacho (líneas de flete del documento).",
  "% Flete": "Porcentaje de la venta que la empresa asume como costo de despacho. Por defecto 4%, editable por cliente o por venta.",
  "Reg. flete": "Flete que absorbe la empresa. Por documento: objetivo (venta × % flete) − flete cobrado. Si el cliente pagó de más, el excedente no suma. En las notas de crédito devuelve la regularización en vez de castigar de nuevo.",
  "Margen ajustado": "Margen − Regularización de flete. Es la base sobre la que se calcula la comisión.",
  "% Comisión": "Porcentaje que se aplica. Manda el de la venta, si no el del cliente, y si no el del vendedor. En 0 no paga comisión.",
  "Comisión": "Lo que se paga por este cliente: venta por venta, margen ajustado × % de comisión de cada una.",
  "A pagar": "La comisión (venta por venta: margen ajustado × % de cada una; si da negativa se paga 0) y, si el vendedor tiene Bono Meta, el bono aparte. Solo se juntan en el total de abajo.",
  "Comisión a pagar": "Se calcula documento por documento: margen ajustado × % efectivo de cada uno. Si el total da negativo se informa pero se paga 0, y no arrastra saldo al mes siguiente.",
};

// Tablas compactas: todas las columnas tienen que verse de una, sin barra de
// desplazamiento lateral en un notebook (pedido del usuario, dic-2026). Por eso
// menos relleno, letra de 13px y títulos que pueden partirse en dos líneas.
// Selectores de hijo directo: no tienen que alcanzar a la tabla anidada del detalle.
const TABLA_COMPACTA =
  "text-[13px] [&>thead>tr>th]:px-1.5 [&>thead>tr>th]:h-auto [&>thead>tr>th]:py-2 " +
  "[&>tbody>tr>td]:px-1.5 [&>tbody>tr>td]:py-2.5 [&>tfoot>tr>td]:px-1.5 [&>tfoot>tr>td]:py-2.5";

/**
 * Nombre corto del vendedor para las filas de la cadena: nombre + primer
 * apellido. "PABLO SOTO VERA" → "Pablo Soto"; "CLAUDIO ANDRES LOPEZ CANALES"
 * → "Claudio Lopez" (con cuatro palabras, la tercera es el primer apellido).
 */
function nombreCortoVendedor(nombre: string): string {
  const p = nombre.trim().split(/\s+/);
  const elegidas = p.length >= 4 ? [p[0], p[p.length - 2]] : p.slice(0, 2);
  return elegidas.map((w) => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");
}

function ColHead({ children, className }: { children: string; className?: string }) {
  const help = COL_HELP[children];
  const base = `align-bottom leading-tight ${className ?? ""}`;
  if (!help) return <TableHead className={base}>{children}</TableHead>;
  return (
    <TableHead className={base}>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* Sin subrayado punteado (pedido del usuario, dic-2026): la
              explicación sigue saliendo al pasar el mouse. */}
          <span className="cursor-help">{children}</span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-xs leading-relaxed">{help}</TooltipContent>
      </Tooltip>
    </TableHead>
  );
}

// ─── Helpers de fecha ───
function pad(n: number) { return String(n).padStart(2, "0"); }
function isoDate(d: Date) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function currentMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { startDate: isoDate(start), endDate: isoDate(end) };
}
function lastMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 0);
  return { startDate: isoDate(start), endDate: isoDate(end) };
}
function yearRange() {
  const now = new Date();
  return { startDate: `${now.getFullYear()}-01-01`, endDate: isoDate(now) };
}
function sumTotals(items: CommissionItem[]): CommissionTotals {
  return items.reduce<CommissionTotals>((acc, it) => ({
    netRevenue: acc.netRevenue + it.netRevenue,
    netMargin: acc.netMargin + it.netMargin,
    fleteObjetivo: acc.fleteObjetivo + it.fleteObjetivo,
    fleteCobrado: acc.fleteCobrado + it.fleteCobrado,
    fleteDeficit: acc.fleteDeficit + it.fleteDeficit,
    marginAdjusted: acc.marginAdjusted + it.marginAdjusted,
    commissionAmount: acc.commissionAmount + it.commissionAmount,
    commissionRaw: acc.commissionRaw + it.commissionRaw,
    bonoAmount: (acc.bonoAmount ?? 0) + (it.bonoAmount ?? 0),
    totalAPagar: (acc.totalAPagar ?? 0) + (it.totalAPagar ?? it.commissionAmount),
  }), {
    netRevenue: 0, netMargin: 0, fleteObjetivo: 0, fleteCobrado: 0,
    fleteDeficit: 0, marginAdjusted: 0, commissionAmount: 0, commissionRaw: 0,
    bonoAmount: 0, totalAPagar: 0,
  });
}

/**
 * Celda de pago: con bono, la comisión y el bono van cada uno con su monto y
 * recién abajo se juntan en el total (pedido del usuario, dic-2026). Sin bono,
 * solo el monto.
 */
function MontosAPagar({ comision, bono, total, children }: {
  comision: number; bono: number; total: number; children?: ReactNode;
}) {
  if (!bono) return <>{children ?? formatCLP(comision)}</>;
  return (
    <div className="inline-flex flex-col items-end leading-tight gap-0.5">
      <span className="text-[11px] font-normal text-slate-500">Comisión <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">{children ?? formatCLP(comision)}</span></span>
      <span className="text-[11px] font-normal text-slate-500">Bono <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">{formatCLP(bono)}</span></span>
      <span className="border-t border-slate-200 dark:border-slate-700 pt-0.5 font-bold tabular-nums text-emerald-600">{formatCLP(total)}</span>
    </div>
  );
}

function formatFecha(s: string | null | undefined) {
  if (!s) return "—";
  const d = new Date(s);
  if (isNaN(d.getTime())) return String(s).slice(0, 10);
  return d.toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function Comisiones() {
  const { toast } = useToast();
  const [{ startDate, endDate }, setRange] = useState(currentMonthRange());
  const [vendedor, setVendedor] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  // Buffer local del % que se está editando por vendedor
  const [pctDraft, setPctDraft] = useState<Record<string, string>>({});

  const summaryKey = ["/api/hr/commissions/summary", startDate, endDate] as const;
  const { data: summary, isLoading } = useQuery<CommissionSummary>({
    queryKey: summaryKey,
    queryFn: async () => {
      const res = await fetch(
        `/api/hr/commissions/summary?startDate=${startDate}&endDate=${endDate}`,
        { credentials: "include" },
      );
      if (!res.ok) throw new Error("No se pudo cargar el resumen de comisiones");
      return res.json();
    },
  });

  const savePct = useMutation({
    mutationFn: async ({ salespersonName, commissionPct }: { salespersonName: string; commissionPct: number }) => {
      const res = await apiRequest("PUT", "/api/hr/commissions/settings", { salespersonName, commissionPct });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hr/commissions/summary"] });
    },
    onError: (e: any) => toast({ title: "Error", description: e?.message || "No se pudo guardar el %", variant: "destructive" }),
  });

  const saveOverride = useMutation({
    mutationFn: async (payload: {
      salespersonName: string; overrideType: "client" | "document" | "cadena"; value: string; commissionPct: number | null;
    }) => {
      const res = await apiRequest("PUT", "/api/hr/commissions/overrides", payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hr/commissions/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/hr/commissions/salesperson"] });
    },
    onError: (e: any) => toast({ title: "Error", description: e?.message || "No se pudo guardar el %", variant: "destructive" }),
  });

  // Tasa de regularización de flete por cliente o por venta (global, no por
  // vendedor: el flete depende del destino del despacho).
  const saveFleteRate = useMutation({
    mutationFn: async (payload: { scope: "client" | "document"; value: string; fletePct: number | null }) => {
      const res = await apiRequest("PUT", "/api/hr/commissions/flete-rates", payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hr/commissions/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/hr/commissions/salesperson"] });
    },
    onError: (e: any) => toast({ title: "Error", description: e?.message || "No se pudo guardar la tasa de flete", variant: "destructive" }),
  });

  const allItems = summary?.items || [];
  const items = useMemo(
    () => (vendedor === "all" ? allItems : allItems.filter((it) => it.salesperson === vendedor)),
    [allItems, vendedor],
  );

  // Con un vendedor filtrado, los KPIs y el pie de la tabla tienen que mostrar
  // lo que se ve en pantalla, no el total del período.
  // Bono Meta: solo con un vendedor elegido, y es el de ESE vendedor (corrección
  // del usuario, dic-2026: con "Todos" no va el bono de Daniel). Si el elegido no
  // tiene bono definido, la tarjeta lo dice.
  const bonoVisible = vendedor !== "all";
  const bonoMeta = bonoVisible ? items.find((it) => it.salesperson === vendedor)?.bonoMeta ?? null : null;
  const totals: CommissionTotals | undefined = useMemo(() => {
    if (vendedor === "all") return summary?.totals;
    if (!summary) return undefined;
    return sumTotals(items);
  }, [summary, items, vendedor]);

  // Si el vendedor filtrado no vendió en el período nuevo, igual se muestra en
  // la lista para que el filtro no quede con un valor invisible.
  const vendedorOptions = useMemo(() => {
    const names = allItems.map((it) => it.salesperson);
    if (vendedor !== "all" && !names.includes(vendedor)) names.push(vendedor);
    return names;
  }, [allItems, vendedor]);

  const commitPct = (salesperson: string, current: number) => {
    const raw = pctDraft[salesperson];
    if (raw === undefined) return;
    const value = parseFloat(raw.replace(",", "."));
    setPctDraft((prev) => { const p = { ...prev }; delete p[salesperson]; return p; });
    if (isNaN(value) || value < 0 || value > 100) {
      toast({ title: "Porcentaje inválido", description: "Ingresa un valor entre 0 y 100", variant: "destructive" });
      return;
    }
    if (value === current) return;
    savePct.mutate({ salespersonName: salesperson, commissionPct: value });
  };

  // Export a Excel: el servidor arma el libro (una hoja de liquidación por
  // vendedor, con el formato que se firma, más las hojas de respaldo).
  const [exporting, setExporting] = useState(false);
  const exportExcel = async () => {
    if (!items.length || exporting) return;
    setExporting(true);
    try {
      const params = new URLSearchParams({ startDate, endDate });
      if (vendedor !== "all") params.set("salesperson", vendedor);
      const res = await fetch(`/api/hr/commissions/export.xlsx?${params}`, { credentials: "include" });
      if (!res.ok) throw new Error("No se pudo generar la exportación");

      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="?([^"]+)"?/);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = match?.[1] || `comisiones_${startDate}_${endDate}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      if (res.headers.get("X-Lines-Truncated") === "1") {
        toast({
          title: "Detalle de líneas recortado",
          description: 'El período trae demasiadas líneas: la hoja "Líneas" solo incluye las más recientes. Las demás hojas están completas.',
        });
      }
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "No se pudo exportar", variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  const activePreset = useMemo(() => {
    const cm = currentMonthRange(), lm = lastMonthRange(), yr = yearRange();
    if (startDate === cm.startDate && endDate === cm.endDate) return "current";
    if (startDate === lm.startDate && endDate === lm.endDate) return "last";
    if (startDate === yr.startDate && endDate === yr.endDate) return "year";
    return "custom";
  }, [startDate, endDate]);

  return (
    <div className="p-4 md:p-6 max-w-[1400px] mx-auto space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-orange-500 to-[#fd6301] text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-orange-500/25">
            <DollarSign className="w-6 h-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Comisiones de Vendedores</h1>
            <p className="hidden md:block text-sm text-muted-foreground">
              Comisión sobre el margen de lo facturado neto de devoluciones (FCV − NCV), tras regularizar el flete que asume la empresa.
            </p>
          </div>
        </div>
        {/* Botón secundario del molde de la guía: blanco con borde gris, naranjo al pasar. */}
        <Button variant="outline" onClick={exportExcel} disabled={!items.length || exporting}
          className="h-10 px-4 text-sm font-semibold rounded-2xl bg-white border-slate-200 text-slate-700 hover:bg-white hover:border-orange-200 hover:text-[#fd6301] dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:text-orange-300">
          <Download className="w-4 h-4 mr-2" /> {exporting ? "Generando…" : "Exportar Excel"}
        </Button>
      </div>

      {/* Filtros: pastillas sueltas sobre el fondo blanco, sin tarjeta que las
          encierre (corrección del usuario, dic-2026: el recuadro de alrededor
          sobraba). Mismo molde de pastilla que el Vendedor, también en el período. */}
      {/* items-stretch: las tres pastillas de la fila con la misma altura. */}
      <div className="flex flex-wrap items-stretch gap-3">
        {/* Período rápido con el mismo molde blanco de las otras pastillas
            (corrección del usuario, dic-2026: el riel gris era el diseño
            anterior). Sin brillo: es un selector de período. */}
        <div data-sin-brillo className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200/70 dark:border-slate-700/60 shadow-sm">
          <PresetButton active={activePreset === "current"} onClick={() => setRange(currentMonthRange())}>Mes actual</PresetButton>
          <PresetButton active={activePreset === "last"} onClick={() => setRange(lastMonthRange())}>Mes anterior</PresetButton>
          <PresetButton active={activePreset === "year"} onClick={() => setRange(yearRange())}>Este año</PresetButton>
        </div>

        {/* Filtro por vendedor */}
        <div className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl pl-2.5 pr-3 py-2 shadow-sm hover:border-orange-200 hover:shadow transition-all">
          {/* Ícono naranjo suelto, sin recuadro de fondo (pedido del usuario,
              sep-2026) — igual que el pill de Área del Panel de Trabajo. */}
          <div className="flex items-center justify-center w-9 h-9 text-[#fd6301] dark:text-orange-400 flex-shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-0.5">Vendedor</span>
            <Select value={vendedor} onValueChange={setVendedor}>
              <SelectTrigger
                className="h-5 border-0 shadow-none p-0 gap-2 w-auto min-w-[9rem] bg-transparent font-semibold text-sm text-slate-700 dark:text-slate-200 focus:ring-0 [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:opacity-60">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los vendedores</SelectItem>
                {vendedorOptions.map((name) => (
                  <SelectItem key={name} value={name}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {vendedor !== "all" && (
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg text-slate-400 hover:text-slate-600"
              onClick={() => setVendedor("all")} title="Quitar el filtro de vendedor">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Período a mano: una sola pastilla con las dos fechas */}
        <div className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl pl-2.5 pr-3 py-2 shadow-sm hover:border-orange-200 hover:shadow transition-all sm:ml-auto">
          <div className="flex items-center justify-center w-9 h-9 text-[#fd6301] dark:text-orange-400 flex-shrink-0">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-0.5">Período</span>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <input type="date" value={startDate} aria-label="Desde"
                className="h-5 bg-transparent p-0 border-0 outline-none tabular-nums focus:text-[#fd6301]"
                onChange={(e) => setRange((r) => ({ ...r, startDate: e.target.value }))} />
              <span className="text-slate-400 font-normal">→</span>
              <input type="date" value={endDate} aria-label="Hasta"
                className="h-5 bg-transparent p-0 border-0 outline-none tabular-nums focus:text-[#fd6301]"
                onChange={(e) => setRange((r) => ({ ...r, endDate: e.target.value }))} />
            </div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      {/* La comisión a pagar es la cifra que se viene a buscar acá: en celular se
          lleva las dos columnas para que el número no compita con nada al lado. */}
      {/* Cinco en fila desde 1400px: más angosto, un monto de nueve cifras se
          corta (medido a 1280). Entre 1024 y 1399 van de a tres y la Comisión
          toma dos columnas, para que no quede un hueco vacío al lado
          (corrección del usuario, dic-2026). */}
      {/* Con un vendedor elegido son siete tarjetas, en cuatro columnas: arriba
          las cuatro de base y abajo Comisión, Bono Meta y Total a pagar (este
          último ocupa dos). La comisión y el bono van separados y solo se
          juntan en el Total a pagar (pedido del usuario, dic-2026). */}
      <div className={`grid grid-cols-2 auto-rows-fr gap-3 sm:gap-4 ${bonoVisible ? "lg:grid-cols-4" : "lg:grid-cols-3 min-[1400px]:grid-cols-5"}`}>
        <KpiCard icon={Receipt} label="Facturado neto" value={formatCLP(totals?.netRevenue)} loading={isLoading} />
        <KpiCard icon={TrendingUp} label="Margen neto total" value={formatCLP(totals?.netMargin)} loading={isLoading} />
        <KpiCard icon={Truck} label="Regularización flete (4%)" value={formatCLP(totals?.fleteDeficit)} loading={isLoading}
          sub={totals ? `Cobrado ${formatCLP(totals.fleteCobrado)} · objetivo ${formatCLP(totals.fleteObjetivo)}` : undefined}
          accent="descuento" showMinus />
        <KpiCard icon={Scale} label="Margen ajustado" value={formatCLP(totals?.marginAdjusted)} loading={isLoading} />
        {bonoVisible ? (
          <>
            <KpiCard icon={BadgeDollarSign} label="Comisión" value={formatCLP(totals?.commissionAmount)} loading={isLoading} />
            <KpiCard icon={Target} label="Bono Meta"
              value={bonoMeta ? formatCLP(bonoMeta.total.bono) : "—"} loading={isLoading}
              // Sin la nota del cálculo en la tarjeta (corrección del usuario,
              // dic-2026): el detalle queda en el pie de la tabla de clientes.
              sub={bonoMeta ? undefined : `${nombreCortoVendedor(vendedor)} no tiene un bono meta definido`} />
            {/* En celular el Total a pagar va primero, arriba de todo (pedido
                del usuario, dic-2026): es la cifra que se viene a buscar. */}
            <div className="col-span-2 order-first lg:order-none">
              <KpiCard icon={BadgeDollarSign} label="Total a pagar"
                value={formatCLP(totals?.totalAPagar ?? totals?.commissionAmount)} loading={isLoading}
                sub={totals ? `Comisión ${formatCLP(totals.commissionAmount)} + Bono Meta ${formatCLP(totals.bonoAmount ?? 0)}` : undefined}
                accent="destacada" />
            </div>
          </>
        ) : (
          <div className="col-span-2 min-[1400px]:col-span-1 order-first lg:order-none">
            {/* Con todos los vendedores: el total a pagar, y si hay bonos, el
                desglose comisiones + bonos debajo. */}
            <KpiCard icon={BadgeDollarSign} label="Total a pagar"
              value={formatCLP(totals?.totalAPagar ?? totals?.commissionAmount)} loading={isLoading}
              sub={totals && (totals.bonoAmount ?? 0) > 0
                ? `Comisiones ${formatCLP(totals.commissionAmount)} + bonos ${formatCLP(totals.bonoAmount)}`
                : undefined}
              accent="destacada" />
          </div>
        )}
      </div>

      {/* Tabla principal */}
      <Card className="rounded-2xl border-slate-200/70 dark:border-slate-800 shadow-sm overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-orange-600" />
            Vendedores
            <span className="text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 rounded-full px-2 py-0.5 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900/60">
              {items.length}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-0 sm:px-2">
          <div className="overflow-x-auto">
            <Table className={TABLA_COMPACTA}>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-6 align-bottom"></TableHead>
                  <TableHead className="align-bottom">Vendedor</TableHead>
                  <ColHead className="text-right">Facturado neto</ColHead>
                  <ColHead className="text-right">Costo neto</ColHead>
                  <ColHead className="text-right">Margen neto</ColHead>
                  <ColHead className="text-right">Flete cobrado</ColHead>
                  <ColHead className="text-right">Reg. flete</ColHead>
                  <ColHead className="text-right">Margen ajustado</ColHead>
                  <ColHead className="text-right">% Comisión</ColHead>
                  <ColHead className="text-right">A pagar</ColHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={10}><Skeleton className="h-8 w-full" /></TableCell>
                    </TableRow>
                  ))
                )}
                {!isLoading && items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center text-slate-500 py-10">
                      {vendedor !== "all"
                        ? `${vendedor} no tiene ventas facturadas en el período seleccionado.`
                        : "No hay ventas facturadas en el período seleccionado."}
                    </TableCell>
                  </TableRow>
                )}
                {!isLoading && items.map((it) => {
                  const isOpen = expanded === it.salesperson;
                  const draft = pctDraft[it.salesperson];
                  return (
                    <Fragment key={it.salesperson}>
                      <TableRow
                        className={`cursor-pointer transition-colors ${isOpen ? "bg-orange-50/60 dark:bg-orange-950/20" : "hover:bg-orange-50/50 dark:hover:bg-orange-950/15"}`}
                        onClick={() => setExpanded(isOpen ? null : it.salesperson)}>
                        <TableCell>
                          {isOpen ? <ChevronDown className="w-4 h-4 text-orange-500" />
                            : <ChevronRight className="w-4 h-4 text-slate-400" />}
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-x-2 gap-y-1 flex-wrap">
                            <span>{it.salesperson}</span>
                            {it.overriddenClientCount > 0 && (
                              <TooltipProvider delayDuration={100}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Badge
                                      variant="outline"
                                      onClick={(e) => { e.stopPropagation(); setExpanded(isOpen ? null : it.salesperson); }}
                                      className="gap-1 whitespace-nowrap cursor-help border-orange-300 bg-orange-50 text-orange-700 text-[10px] px-1.5 py-0 font-medium hover:bg-orange-100 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-300"
                                    >
                                      <SlidersHorizontal className="w-3 h-3" />
                                      {it.overriddenClientCount} con % especial
                                    </Badge>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-xs text-center">
                                    <p>
                                      {it.overriddenClientCount === 1
                                        ? "Uno de sus clientes tiene un % de comisión distinto al general de este vendedor"
                                        : `${it.overriddenClientCount} de sus clientes tienen un % de comisión distinto al general de este vendedor`}
                                      {" "}({it.commissionPct}%). No es un error: es un ajuste manual. Abre la fila para verlo.
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className={`text-right tabular-nums whitespace-nowrap ${it.netRevenue < 0 ? "text-rose-600 font-medium" : ""}`}>{formatCLP(it.netRevenue)}</TableCell>
                        <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(it.netCost)}</TableCell>
                        <TableCell className="text-right tabular-nums whitespace-nowrap">
                          {formatCLP(it.netMargin)}
                          <span className="block text-[11px] text-slate-400">{it.netMarginPct.toFixed(1)}%</span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(it.fleteCobrado)}</TableCell>
                        <TableCell className="text-right tabular-nums whitespace-nowrap">
                          <FleteDeficit value={it.fleteDeficit} />
                        </TableCell>
                        <TableCell className="text-right tabular-nums whitespace-nowrap font-medium">
                          {formatCLP(it.marginAdjusted)}
                          <span className="block text-[11px] font-normal text-slate-400">{it.marginAdjustedPct.toFixed(1)}%</span>
                        </TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="relative inline-flex items-center">
                            <Input
                              type="number" min={0} max={100} step={0.1}
                              value={draft !== undefined ? draft : String(it.commissionPct)}
                              className="w-16 h-8 text-right pr-5 tabular-nums"
                              onChange={(e) => setPctDraft((p) => ({ ...p, [it.salesperson]: e.target.value }))}
                              onBlur={() => commitPct(it.salesperson, it.commissionPct)}
                              onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                            />
                            <Percent className="w-3 h-3 text-slate-400 absolute right-1.5 pointer-events-none" />
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums text-emerald-600">
                          <MontosAPagar comision={it.commissionAmount} bono={it.bonoAmount ?? 0}
                            total={it.totalAPagar ?? it.commissionAmount}>
                          {it.commissionRaw < 0 ? (
                            <TooltipProvider delayDuration={100}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="inline-flex items-center gap-1 cursor-help text-slate-400">
                                    {formatCLP(0)}
                                    <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 text-[10px] px-1.5 py-0 font-medium dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                                      NC
                                    </Badge>
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs text-center">
                                  <p>
                                    Las notas de crédito del período superan a las ventas: la comisión calculada da
                                    {" "}{formatCLP(it.commissionRaw)}. Se paga 0 y no arrastra saldo en contra al mes siguiente.
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          ) : formatCLP(it.commissionAmount)}
                          </MontosAPagar>
                        </TableCell>
                      </TableRow>
                      {isOpen && (
                        <TableRow>
                          <TableCell colSpan={10} className="bg-slate-50/60 dark:bg-slate-900/40 !p-0">
                            <SalespersonDetailPanel
                              salesperson={it.salesperson}
                              startDate={startDate}
                              endDate={endDate}
                              onSaveOverride={(overrideType, value, commissionPct) =>
                                saveOverride.mutate({ salespersonName: it.salesperson, overrideType, value, commissionPct })}
                              onSaveFleteRate={(scope, value, fletePct) =>
                                saveFleteRate.mutate({ scope, value, fletePct })}
                            />
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
              </TableBody>
              {!isLoading && items.length > 0 && (
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={2} className="font-semibold">Total</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{formatCLP(totals?.netRevenue)}</TableCell>
                    <TableCell></TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{formatCLP(totals?.netMargin)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums text-slate-500">{formatCLP(totals?.fleteCobrado)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      <FleteDeficit value={totals?.fleteDeficit || 0} />
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{formatCLP(totals?.marginAdjusted)}</TableCell>
                    <TableCell></TableCell>
                    <TableCell className="text-right font-bold tabular-nums text-emerald-600">
                      <MontosAPagar comision={totals?.commissionAmount ?? 0} bono={totals?.bonoAmount ?? 0}
                        total={totals?.totalAPagar ?? totals?.commissionAmount ?? 0} />
                    </TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Botón de preset de período con el look pill/naranja de Panorámica.
function PresetButton({ active, onClick, children }: {
  active: boolean; onClick: () => void; children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      // Activo en naranjo suave (como los chips de selección de la guía), no
      // sólido: el único naranjo fuerte de la pantalla es la cifra a pagar.
      className={`h-full px-4 py-2 text-sm font-semibold rounded-xl transition-all duration-200 ${
        active
          ? "bg-orange-50 text-[#fd6301] dark:bg-orange-950/40 dark:text-orange-300"
          : "text-slate-600 hover:text-[#fd6301] dark:text-slate-300 dark:hover:text-orange-300"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Color de la cifra de una tarjeta KPI. La tarjeta y el chip del ícono son iguales
 * en las cinco (guía de diseño de Panorámica, ago-2026: chip naranjo sólido con el
 * ícono en blanco, superficie blanca); lo único que cambia es el número:
 *
 *   neutro   → cifra informativa
 *   destacada→ la cifra que se viene a buscar a esta pantalla, en naranjo de marca
 *   descuento→ lo que se resta, en rojo — la única alerta que sobrevive al naranjo
 */
type KpiAccent = "neutro" | "destacada" | "descuento";

const KPI_VALOR: Record<KpiAccent, string> = {
  neutro: "text-slate-900 dark:text-white",
  destacada: "text-[#fd6301]",
  descuento: "text-red-600",
};

function KpiCard({ icon: Icon, label, value, loading, accent = "neutro", showMinus, sub }: {
  icon?: LucideIcon; label: string; value: string; loading?: boolean;
  accent?: KpiAccent; showMinus?: boolean; sub?: string;
}) {
  const displayValue = showMinus && value !== "$0" && value !== "—" ? `− ${value}` : value;
  return (
    // h-full + contenido centrado: todas las tarjetas de la fila del mismo alto y
    // con los textos al centro (corrección del usuario, dic-2026).
    <Card className="h-full rounded-2xl shadow-sm border-slate-200/70 dark:border-slate-800 overflow-hidden">
      {/* En celular las tarjetas van de a dos y adentro entra un monto de nueve
          cifras: con el relleno de escritorio el número se salía del marco
          (corrección del usuario, sep-2026). De ahí el px-4 y que la cifra
          arranque chica y vaya creciendo con el ancho de la pantalla. */}
      <CardContent className="h-full flex flex-col items-center justify-center text-center px-4 py-4 sm:px-6">
        <div className="flex items-center justify-center gap-2 mb-2 min-w-0 max-w-full">
          {Icon && (
            <span className={ICONO_CHIP_SM}>
              <Icon className={ICONO_CHIP_ICONO_SM} />
            </span>
          )}
          <p className="text-xs font-medium text-slate-500 leading-tight min-w-0">{label}</p>
        </div>
        {loading ? <Skeleton className="h-8 w-32" />
          : (
            <p
              className={`text-base min-[400px]:text-lg sm:text-xl 2xl:text-2xl font-bold tabular-nums truncate max-w-full ${KPI_VALOR[accent]}`}
              title={displayValue}
            >
              {displayValue}
            </p>
          )}
        {/* Nota en negro, no en gris (corrección del usuario, dic-2026: en gris no se leía). */}
        {sub && !loading && <p className="text-[11px] text-slate-900 dark:text-slate-100 mt-1 leading-tight text-balance">{sub}</p>}
      </CardContent>
    </Card>
  );
}

// Regularización de flete: castiga el margen (rojo) en las facturas y lo
// devuelve (verde) en las notas de crédito.
function FleteDeficit({ value }: { value: number }) {
  if (value > 0) return <span className="text-rose-600">− {formatCLP(value)}</span>;
  if (value < 0) return <span className="text-emerald-600">+ {formatCLP(Math.abs(value))}</span>;
  return <span className="text-slate-300">—</span>;
}

// Celda editable de tasa de flete (%) por cliente o por venta. Sin ajuste
// manual muestra el valor por defecto en gris; con ajuste, resaltado y con
// botón para volver al default.
function FletePctCell({ value, isOverride, onSave, onReset }: {
  value: number; isOverride: boolean;
  onSave: (pct: number) => void; onReset: () => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft !== null ? draft : String(value);
  const commit = () => {
    if (draft === null) return;
    const raw = draft;
    setDraft(null);
    const v = parseFloat(raw.replace(",", "."));
    if (isNaN(v) || v < 0 || v > 100) return;
    if (v === value && !isOverride) return;
    onSave(v);
  };
  return (
    <div className="inline-flex items-center gap-1 justify-end">
      <div className="relative inline-flex items-center">
        <Input
          type="number" min={0} max={100} step={0.1}
          value={shown}
          title="Tasa de flete que asume la empresa sobre el neto de este documento"
          className={`w-12 h-8 pl-1 text-right pr-5 tabular-nums ${isOverride ? "border-sky-400 text-sky-700 dark:text-sky-400 font-semibold" : "text-slate-500"}`}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        />
        <Percent className="w-3 h-3 text-slate-400 absolute right-1.5 pointer-events-none" />
      </div>
      <button
        type="button"
        onClick={onReset}
        title="Volver a la tasa de flete por defecto"
        className={`text-slate-300 hover:text-sky-600 transition-opacity ${isOverride ? "opacity-100" : "opacity-0 pointer-events-none"}`}
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// Celda editable de % de comisión por fila. `value` es el % efectivo que se
// aplica; `isOverride` indica si viene de un ajuste manual (para resaltarlo y
// ofrecer "revertir" al % por defecto). Poner 0 = no paga comisión.
function PctCell({ value, isOverride, onSave, onReset }: {
  value: number; isOverride: boolean;
  onSave: (pct: number) => void; onReset: () => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft !== null ? draft : String(value);
  const commit = () => {
    if (draft === null) return;
    const raw = draft;
    setDraft(null);
    const v = parseFloat(raw.replace(",", "."));
    if (isNaN(v) || v < 0 || v > 100) return; // valor inválido: se descarta
    if (v === value && !isOverride) return;   // sin cambios respecto al efectivo
    onSave(v);
  };
  return (
    <div className="inline-flex items-center gap-1 justify-end">
      {isOverride && (
        <Badge variant="outline" className="hidden 2xl:inline-flex border-orange-300 bg-orange-50 text-orange-700 text-[10px] px-1.5 py-0 font-medium dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-300">
          especial
        </Badge>
      )}
      <div className="relative inline-flex items-center">
        <Input
          type="number" min={0} max={100} step={0.1}
          value={shown}
          title={isOverride ? "% especial: distinto al general del vendedor" : undefined}
          className={`w-12 h-8 pl-1 text-right pr-5 tabular-nums ${isOverride ? "border-orange-400 text-orange-700 dark:text-orange-400 font-semibold" : ""}`}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        />
        <Percent className="w-3 h-3 text-slate-400 absolute right-1.5 pointer-events-none" />
      </div>
      <button
        type="button"
        onClick={onReset}
        title="Volver al % por defecto del vendedor"
        className={`text-slate-300 hover:text-orange-600 transition-opacity ${isOverride ? "opacity-100" : "opacity-0 pointer-events-none"}`}
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

type ClientGroup =
  | { kind: "single"; row: DetailClient }
  | {
      kind: "cadena"; cadena: string; rows: DetailClient[];
      total: Pick<DetailClient, "revenue" | "cost" | "margin" | "fleteCobrado" | "fleteDeficit" | "marginAdjusted">;
    };

/**
 * Junta las ferreterías de una misma cadena (REDMAT) en un solo grupo con su
 * total. El resto de los clientes queda tal cual. Orden: por facturado.
 */
function agruparPorCadena(rows: DetailClient[]): ClientGroup[] {
  const grupos: ClientGroup[] = [];
  const porCadena = new Map<string, Extract<ClientGroup, { kind: "cadena" }>>();
  for (const r of rows) {
    if (!r.cadena) { grupos.push({ kind: "single", row: r }); continue; }
    let g = porCadena.get(r.cadena);
    if (!g) {
      g = { kind: "cadena", cadena: r.cadena, rows: [],
        total: { revenue: 0, cost: 0, margin: 0, fleteCobrado: 0, fleteDeficit: 0, marginAdjusted: 0 } };
      porCadena.set(r.cadena, g);
      grupos.push(g);
    }
    g.rows.push(r);
    g.total.revenue += r.revenue;
    g.total.cost += r.cost;
    g.total.margin += r.margin;
    g.total.fleteCobrado += r.fleteCobrado;
    g.total.fleteDeficit += r.fleteDeficit;
    g.total.marginAdjusted += r.marginAdjusted;
  }
  const facturado = (g: ClientGroup) => (g.kind === "single" ? g.row.revenue : g.total.revenue);
  return grupos.sort((a, b) => facturado(b) - facturado(a));
}

function SalespersonDetailPanel({ salesperson, startDate, endDate, onSaveOverride, onSaveFleteRate }: {
  salesperson: string; startDate: string; endDate: string;
  onSaveOverride: (type: "client" | "document" | "cadena", value: string, commissionPct: number | null) => void;
  onSaveFleteRate: (scope: "client" | "document", value: string, fletePct: number | null) => void;
}) {
  const [tab, setTab] = useState<"clients" | "documents">("clients");
  const [search, setSearch] = useState("");
  const { data, isLoading } = useQuery<SalespersonDetail>({
    queryKey: ["/api/hr/commissions/salesperson", salesperson, startDate, endDate],
    queryFn: async () => {
      const res = await fetch(
        `/api/hr/commissions/salesperson/${encodeURIComponent(salesperson)}?startDate=${startDate}&endDate=${endDate}`,
        { credentials: "include" },
      );
      if (!res.ok) throw new Error("No se pudo cargar el detalle");
      return res.json();
    },
  });

  // Filtro en vivo: por cliente (o su cadena: "redmat" trae todas sus
  // ferreterías) en ambas pestañas, y además por N° de documento y tipo
  // (FCV/NCV) en la de ventas.
  const needle = search.trim().toLowerCase();
  const calzaCliente = (r: { client: string; cadena?: string }) =>
    r.client.toLowerCase().includes(needle) || !!r.cadena?.toLowerCase().includes(needle);
  const clients = useMemo(() => {
    if (!data) return [];
    if (!needle) return data.clients;
    return data.clients.filter(calzaCliente);
  }, [data, needle]);
  const documents = useMemo(() => {
    if (!data) return [];
    if (!needle) return data.documents;
    return data.documents.filter((d) =>
      calzaCliente(d)
      || d.numero.toLowerCase().includes(needle)
      || d.tido.toLowerCase().includes(needle));
  }, [data, needle]);
  // Las ferreterías de una cadena (REDMAT) se muestran como UNA fila con su
  // total; el desplegable abre cada ferretería con su % editable.
  const clientGroups = useMemo(() => agruparPorCadena(clients), [clients]);
  // Ventas de su cadena hechas por otros vendedores; la búsqueda filtra por
  // ferretería, cadena o nombre del vendedor que vendió.
  const cadenaOtros = useMemo(() => {
    const todas = data?.cadenaOtros ?? [];
    if (!needle) return todas;
    return todas
      .map((g) => ({
        ...g,
        rows: g.cadena.toLowerCase().includes(needle)
          ? g.rows
          : g.rows.filter((r) => r.client.toLowerCase().includes(needle) || r.vendedor.toLowerCase().includes(needle)),
      }))
      .filter((g) => g.rows.length > 0);
  }, [data, needle]);
  const otrosPorCadena = useMemo(
    () => new Map(cadenaOtros.map((g) => [g.cadena, g] as const)),
    [cadenaOtros],
  );
  // Grupos a mostrar: los clientes propios agrupados y, si una cadena solo tiene
  // ventas de otros vendedores, igual una fila para ella.
  const gruposVista = useMemo(() => {
    const lista = [...clientGroups];
    for (const o of cadenaOtros) {
      if (!lista.some((g) => g.kind === "cadena" && g.cadena === o.cadena)) {
        lista.push({ kind: "cadena", cadena: o.cadena, rows: [],
          total: { revenue: 0, cost: 0, margin: 0, fleteCobrado: 0, fleteDeficit: 0, marginAdjusted: 0 } });
      }
    }
    return lista;
  }, [clientGroups, cadenaOtros]);
  // "DANIEL HERMOSILLA DEMIAN" → "Daniel", para los subtítulos del grupo.
  const nombreVendedor = salesperson.split(" ")[0].charAt(0) + salesperson.split(" ")[0].slice(1).toLowerCase();
  // Comisión de cada cliente venta por venta (cada una con su % efectivo), igual
  // que el total del vendedor: así la columna suma exacto lo que se paga.
  const comisionPorCliente = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of data?.documents ?? []) {
      m.set(d.client, (m.get(d.client) ?? 0) + d.marginAdjusted * d.effectivePct / 100);
    }
    return m;
  }, [data]);
  const comisionDe = (c: DetailClient) =>
    comisionPorCliente.get(c.client) ?? c.marginAdjusted * c.effectivePct / 100;
  // Totales al pie: sin las cadenas (REDMAT) y con ellas, incluidas las ventas de
  // otros vendedores que le pagan a este. Sobre todos los clientes, no solo los
  // que deja ver la búsqueda.
  const totalesPie = useMemo(() => {
    type T = { revenue: number; cost: number; margin: number; fleteCobrado: number; fleteDeficit: number; marginAdjusted: number; commission: number };
    const vacio = (): T => ({ revenue: 0, cost: 0, margin: 0, fleteCobrado: 0, fleteDeficit: 0, marginAdjusted: 0, commission: 0 });
    const sin = vacio(), con = vacio();
    const sumar = (t: T, r: Omit<T, "commission">, com: number) => {
      t.revenue += r.revenue; t.cost += r.cost; t.margin += r.margin; t.fleteCobrado += r.fleteCobrado;
      t.fleteDeficit += r.fleteDeficit; t.marginAdjusted += r.marginAdjusted; t.commission += com;
    };
    let hayCadena = false;
    for (const c of data?.clients ?? []) {
      const com = comisionDe(c);
      sumar(con, c, com);
      if (c.cadena) hayCadena = true; else sumar(sin, c, com);
    }
    for (const g of data?.cadenaOtros ?? []) for (const r of g.rows) { hayCadena = true; sumar(con, r, r.commission); }
    return { sin, con, hayCadena };
  }, [data, comisionPorCliente]);
  const totalGroups = useMemo(() => agruparPorCadena(data?.clients ?? []).length, [data]);
  const [abiertas, setAbiertas] = useState<Set<string>>(new Set());
  const toggleCadena = (cadena: string) =>
    setAbiertas((prev) => {
      const next = new Set(prev);
      if (next.has(cadena)) next.delete(cadena); else next.add(cadena);
      return next;
    });

  const shownCount = tab === "clients" ? clientGroups.length : documents.length;
  const totalCount = tab === "clients" ? totalGroups : (data?.documents.length ?? 0);

  return (
    // w-0 + min-w-full: el detalle no le dicta el ancho a la tabla de vendedores
    // (una tabla anidada al 100% la ensanchaba hasta pedir barra lateral); toma
    // exactamente el ancho de la celda y sus columnas se acomodan adentro.
    <div className="p-3 w-0 min-w-full">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="inline-flex gap-1.5 bg-slate-100/70 dark:bg-slate-800/60 p-1.5 rounded-2xl border border-slate-200/60 dark:border-slate-700/60">
          <button type="button" onClick={() => setTab("clients")}
            className={`inline-flex items-center px-4 py-1.5 text-sm font-semibold rounded-xl transition-all duration-200 ${tab === "clients" ? "bg-white text-orange-600 shadow-sm dark:bg-slate-900" : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"}`}>
            <Users className="w-4 h-4 mr-1.5" /> Clientes ({totalGroups})
          </button>
          <button type="button" onClick={() => setTab("documents")}
            className={`inline-flex items-center px-4 py-1.5 text-sm font-semibold rounded-xl transition-all duration-200 ${tab === "documents" ? "bg-white text-orange-600 shadow-sm dark:bg-slate-900" : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"}`}>
            <FileText className="w-4 h-4 mr-1.5" /> Ventas ({data?.documents.length ?? 0})
          </button>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === "clients" ? "Buscar cliente…" : "Buscar cliente o N° de documento…"}
            className="h-9 pl-8 pr-8 rounded-xl"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              title="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {needle && (
          <span className="text-xs text-slate-500 tabular-nums">{shownCount} de {totalCount}</span>
        )}
        {data && (
          <span className="text-xs text-slate-500 ml-auto">
            % por defecto del vendedor: <span className="font-semibold tabular-nums text-orange-600">{data.defaultPct}%</span>
            {" "}· flete por defecto: <span className="font-semibold tabular-nums text-sky-600">{data.defaultFletePct}%</span>
            {" "}· edítalos por cliente o venta (0 = no paga)
          </span>
        )}
      </div>

      {isLoading && <Skeleton className="h-24 w-full" />}

      {!isLoading && tab === "clients" && (
        <div className="rounded-lg border bg-white dark:bg-slate-950 overflow-x-auto">
          <Table className={TABLA_COMPACTA}>
            <TableHeader>
              <TableRow>
                <TableHead className="align-bottom">Cliente</TableHead>
                <ColHead className="text-right">Facturado</ColHead>
                <ColHead className="text-right">Costo</ColHead>
                <ColHead className="text-right">Margen</ColHead>
                <ColHead className="text-right">Flete cobrado</ColHead>
                <ColHead className="text-right">% Flete</ColHead>
                <ColHead className="text-right">Reg. flete</ColHead>
                <ColHead className="text-right">Margen ajustado</ColHead>
                <ColHead className="text-right">% Comisión</ColHead>
                <ColHead className="text-right">Comisión</ColHead>
              </TableRow>
            </TableHeader>
            {/* Un cuerpo de tabla por grupo: así cada cadena puede llevar su marco. */}
              {gruposVista.map((g) => {
                if (g.kind === "cadena") {
                  // Con búsqueda activa se abre sola: si no, el resultado queda escondido.
                  const abierta = abiertas.has(g.cadena) || !!needle;
                  const pcts = g.rows.map((r) => r.effectivePct);
                  const mismoPct = pcts.every((p) => p === pcts[0]);
                  const fletes = g.rows.map((r) => r.fleteEffectivePct);
                  const mismoFlete = fletes.every((p) => p === fletes[0]);
                  // Ventas de esta cadena hechas por OTROS vendedores: van dentro
                  // del mismo grupo, debajo de las propias (pedido del usuario,
                  // dic-2026: "que se abran los clientes de REDMAT y ver los que
                  // tienen 6% y 3%").
                  const otros = otrosPorCadena.get(g.cadena);
                  const totOtros = (otros?.rows ?? []).reduce((a, r) => ({
                    revenue: a.revenue + r.revenue, cost: a.cost + r.cost, margin: a.margin + r.margin,
                    fleteCobrado: a.fleteCobrado + r.fleteCobrado, fleteDeficit: a.fleteDeficit + r.fleteDeficit,
                    marginAdjusted: a.marginAdjusted + r.marginAdjusted, commission: a.commission + r.commission,
                  }), { revenue: 0, cost: 0, margin: 0, fleteCobrado: 0, fleteDeficit: 0, marginAdjusted: 0, commission: 0 });
                  const hayPropias = g.rows.length > 0;
                  const hayOtros = !!otros && otros.rows.length > 0;
                  // Comisión de sus propias ventas a la cadena (por cliente, con su %).
                  const comPropias = g.rows.reduce((n, r) => n + comisionDe(r), 0);
                  // Total de la cadena: lo propio + lo vendido por otros.
                  const tot = {
                    revenue: g.total.revenue + totOtros.revenue, cost: g.total.cost + totOtros.cost,
                    margin: g.total.margin + totOtros.margin, fleteCobrado: g.total.fleteCobrado + totOtros.fleteCobrado,
                    fleteDeficit: g.total.fleteDeficit + totOtros.fleteDeficit, marginAdjusted: g.total.marginAdjusted + totOtros.marginAdjusted,
                  };
                  // El flete es por cliente (no por vendedor): desde la fila total se fija para todas las ferreterías.
                  const todasFilas = [...g.rows, ...(otros?.rows ?? [])];
                  const clientesTodos = Array.from(new Set(todasFilas.map((r) => r.client)));
                  const clientesConFlete = Array.from(new Set(todasFilas.filter((r) => r.fleteOverridePct !== null).map((r) => r.client)));
                  const hayFleteFijado = clientesConFlete.length > 0;
                  const fletesTodos = todasFilas.map((r) => r.fleteEffectivePct);
                  const mismoFleteTodos = fletesTodos.every((p) => p === fletesTodos[0]);
                  const subtitulo = "text-xs font-semibold";
                  return (
                    // Cada cadena va en su propio cuerpo de tabla con un marco naranjo
                    // fuerte: se ve de una dónde empieza y termina REDMAT (pedido
                    // del usuario, dic-2026: sin fondo naranjo, con marco).
                    <TableBody key={`cadena:${g.cadena}`} className="border-2 border-[#fd6301] dark:border-orange-400">
                      {/* Toda la fila abre y cierra la cadena, no solo el nombre:
                          con el clic en los montos no pasaba nada y parecía que no
                          se podía abrir (dic-2026). Las casillas de % no la togglean. */}
                      <TableRow
                        className="cursor-pointer hover:bg-orange-50/60 dark:hover:bg-orange-950/20"
                        onClick={() => toggleCadena(g.cadena)}>
                        <TableCell>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); toggleCadena(g.cadena); }}
                            className="flex items-start gap-1.5 font-semibold text-left"
                            title={abierta ? "Ocultar ferreterías" : "Ver sus ferreterías y el % de cada una"}
                          >
                            {abierta ? <ChevronDown className="w-4 h-4 mt-0.5 shrink-0 text-orange-600" /> : <ChevronRight className="w-4 h-4 mt-0.5 shrink-0 text-orange-600" />}
                            <span className="flex flex-wrap items-center gap-1">
                              <span>{g.cadena}</span>
                              {hayPropias && (
                                <Badge variant="outline" className="shrink-0 border-orange-300 bg-white text-orange-700 text-[10px] px-1.5 py-0 font-medium dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-300">
                                  {g.rows.length} {g.rows.length === 1 ? "ferretería" : "ferreterías"}
                                </Badge>
                              )}
                              {hayOtros && (
                                <Badge variant="outline" title={`${otros!.rows.length} ventas de otros vendedores a la cadena`} className="shrink-0 border-amber-300 bg-amber-50 text-amber-800 text-[10px] px-1.5 py-0 font-medium dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                  +{otros!.rows.length} de otros
                                </Badge>
                              )}
                            </span>
                          </button>
                        </TableCell>
                        {hayOtros ? (
                          // Con ventas de otros vendedores la fila de la cadena es el
                          // TOTAL de REDMAT: lo propio + lo de otros, y en la columna
                          // de % la comisión total que cobra este vendedor por la
                          // cadena (su % + el de otros). Los % se editan en cada
                          // subtítulo de abajo (pedido del usuario, dic-2026).
                          <>
                            <TableCell className={`text-right tabular-nums whitespace-nowrap font-medium ${tot.revenue < 0 ? "text-rose-600" : ""}`}>{formatCLP(tot.revenue)}</TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(tot.cost)}</TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(tot.margin)}</TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(tot.fleteCobrado)}</TableCell>
                            <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                              <div className="inline-flex flex-col items-end">
                                <FletePctCell
                                  value={fletesTodos[0]}
                                  isOverride={hayFleteFijado}
                                  onSave={(pct) => clientesTodos.forEach((n) => onSaveFleteRate("client", n, pct))}
                                  onReset={() => clientesConFlete.forEach((n) => onSaveFleteRate("client", n, null))}
                                />
                                {!mismoFleteTodos && <span className="text-[10px] text-slate-500 mr-5">varía por ferretería</span>}
                              </div>
                            </TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap">
                              <FleteDeficit value={tot.fleteDeficit} />
                            </TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap font-semibold">{formatCLP(tot.marginAdjusted)}</TableCell>
                            <TableCell className="text-right whitespace-nowrap text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                              {hayPropias ? `${mismoPct ? `${pcts[0]}%` : "varios %"} + ${otros!.pct}%` : `${otros!.pct}%`}
                            </TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap font-semibold text-emerald-600"
                              title={`${formatCLP(comPropias)} por sus ventas + ${formatCLP(totOtros.commission)} por las de otros vendedores`}>
                              {formatCLP(comPropias + totOtros.commission)}
                            </TableCell>
                          </>
                        ) : (
                          <>
                            <TableCell className={`text-right tabular-nums whitespace-nowrap font-medium ${g.total.revenue < 0 ? "text-rose-600" : ""}`}>{formatCLP(g.total.revenue)}</TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(g.total.cost)}</TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(g.total.margin)}</TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(g.total.fleteCobrado)}</TableCell>
                            <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                              <div className="inline-flex flex-col items-end">
                                <FletePctCell
                                  value={fletes[0]}
                                  isOverride={g.rows.some((r) => r.fleteOverridePct !== null)}
                                  onSave={(pct) => g.rows.forEach((r) => onSaveFleteRate("client", r.client, pct))}
                                  onReset={() => g.rows.filter((r) => r.fleteOverridePct !== null)
                                    .forEach((r) => onSaveFleteRate("client", r.client, null))}
                                />
                                {!mismoFlete && <span className="text-[10px] text-slate-500 mr-5">varía por ferretería</span>}
                              </div>
                            </TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap">
                              <FleteDeficit value={g.total.fleteDeficit} />
                            </TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap font-semibold">{formatCLP(g.total.marginAdjusted)}</TableCell>
                            <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                              <div className="inline-flex flex-col items-end">
                                <PctCell
                                  value={pcts[0]}
                                  isOverride={g.rows.some((r) => r.overridePct !== null)}
                                  onSave={(pct) => g.rows.forEach((r) => onSaveOverride("client", r.client, pct))}
                                  onReset={() => g.rows.filter((r) => r.overridePct !== null)
                                    .forEach((r) => onSaveOverride("client", r.client, null))}
                                />
                                {!mismoPct && <span className="text-[10px] text-slate-500 mr-6">varía por ferretería</span>}
                              </div>
                            </TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap font-semibold text-emerald-600">{formatCLP(comPropias)}</TableCell>
                          </>
                        )}
                      </TableRow>

                      {/* Línea de lo que vendió este vendedor: mismo molde que la de
                          otros vendedores, con su comisión y el % de toda su parte. */}
                      {abierta && hayPropias && hayOtros && (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={8} className="pl-8 !py-2">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                              <span className={`text-orange-700 dark:text-orange-300 ${subtitulo}`}>Vendidas por {nombreVendedor}</span>
                              <span className="text-[11px] text-slate-600 dark:text-slate-300">
                                {nombreVendedor} cobra este % sobre su margen ajustado
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right !py-2">
                            <div className="inline-flex flex-col items-end">
                              <PctCell
                                value={pcts[0]}
                                isOverride={g.rows.some((r) => r.overridePct !== null)}
                                onSave={(pct) => g.rows.forEach((r) => onSaveOverride("client", r.client, pct))}
                                onReset={() => g.rows.filter((r) => r.overridePct !== null)
                                  .forEach((r) => onSaveOverride("client", r.client, null))}
                              />
                              {!mismoPct && <span className="text-[10px] text-slate-500 mr-6">varía por ferretería</span>}
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap font-semibold text-emerald-600 !py-2">{formatCLP(comPropias)}</TableCell>
                        </TableRow>
                      )}
                      {abierta && g.rows.map((c) => (
                        <TableRow key={c.client} className={`${c.effectivePct === 0 ? "opacity-60" : ""}`}>
                          <TableCell className={`pl-10 text-slate-700 dark:text-slate-200`}>{c.client}</TableCell>
                          <TableCell className={`text-right tabular-nums whitespace-nowrap ${c.revenue < 0 ? "text-rose-600 font-medium" : ""}`}>{formatCLP(c.revenue)}</TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(c.cost)}</TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(c.margin)}</TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(c.fleteCobrado)}</TableCell>
                          <TableCell className="text-right">
                            <FletePctCell
                              value={c.fleteEffectivePct}
                              isOverride={c.fleteOverridePct !== null}
                              onSave={(pct) => onSaveFleteRate("client", c.client, pct)}
                              onReset={() => onSaveFleteRate("client", c.client, null)}
                            />
                          </TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap">
                            <FleteDeficit value={c.fleteDeficit} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(c.marginAdjusted)}</TableCell>
                          <TableCell className="text-right">
                            <PctCell
                              value={c.effectivePct}
                              isOverride={c.overridePct !== null}
                              onSave={(pct) => onSaveOverride("client", c.client, pct)}
                              onReset={() => onSaveOverride("client", c.client, null)}
                            />
                          </TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap font-semibold text-emerald-600">{formatCLP(comisionDe(c))}</TableCell>
                        </TableRow>
                      ))}

                      {/* Línea que separa lo que vendieron otros: aquí se edita
                          el % que cobra este vendedor sobre esas ventas. */}
                      {abierta && hayOtros && (
                        <TableRow className="border-t-2 border-t-orange-300 hover:bg-transparent">
                          <TableCell colSpan={8} className={`pl-8 !py-2`}>
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                              <span className={`text-amber-800 dark:text-amber-300 ${subtitulo}`}>Vendidas por otros vendedores</span>
                              <span className="text-[11px] text-slate-600 dark:text-slate-300">
                                {nombreVendedor} cobra este % sobre su margen ajustado
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right !py-2">
                            {/* Sin botón de "volver al defecto": esta regla no hereda
                                de nada. Para que no pague, se pone 0. */}
                            <PctCell
                              value={otros!.pct}
                              isOverride={false}
                              onSave={(pct) => onSaveOverride("cadena", otros!.matriz, pct)}
                              onReset={() => {}}
                            />
                          </TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap font-semibold text-emerald-600 !py-2">{formatCLP(totOtros.commission)}</TableCell>
                        </TableRow>
                      )}
                      {abierta && hayOtros && otros!.rows.map((c) => (
                        <TableRow key={`otros:${c.client}|${c.vendedor}`} >
                          <TableCell className={`pl-10 text-slate-700 dark:text-slate-200`}>
                            {c.client}
                            <span className="block text-[11px] text-slate-500">vendió {nombreCortoVendedor(c.vendedor)}</span>
                          </TableCell>
                          <TableCell className={`text-right tabular-nums whitespace-nowrap ${c.revenue < 0 ? "text-rose-600 font-medium" : ""}`}>{formatCLP(c.revenue)}</TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(c.cost)}</TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(c.margin)}</TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(c.fleteCobrado)}</TableCell>
                          <TableCell className="text-right">
                            <FletePctCell
                              value={c.fleteEffectivePct}
                              isOverride={c.fleteOverridePct !== null}
                              onSave={(pct) => onSaveFleteRate("client", c.client, pct)}
                              onReset={() => onSaveFleteRate("client", c.client, null)}
                            />
                          </TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap">
                            <FleteDeficit value={c.fleteDeficit} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(c.marginAdjusted)}</TableCell>
                          <TableCell className="text-right">
                            {/* El 3% no se edita fila a fila: se fija una vez para toda
                                la cadena en la línea "Vendidas por otros vendedores".
                                Misma forma que la casilla del 6% para que la columna
                                se lea pareja. */}
                            <div className="inline-flex items-center gap-1 justify-end"
                              title={`${nombreVendedor} cobra ${formatCLP(c.commission)} por esta venta`}>
                              <div className="relative inline-flex items-center">
                                <div className="w-12 h-8 flex items-center justify-end pr-5 rounded-md border border-amber-300 bg-amber-50 text-sm font-semibold tabular-nums text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                  {otros!.pct}
                                </div>
                                <Percent className="w-3 h-3 text-amber-500 absolute right-1.5 pointer-events-none" />
                              </div>
                              <span className="w-3.5" />
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums whitespace-nowrap font-semibold text-emerald-600">{formatCLP(c.commission)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  );
                }
                const c = g.row;
                return (
                <TableBody key={c.client} className="[&_tr:last-child]:border-b">
                <TableRow className={c.effectivePct === 0 ? "opacity-60" : ""}>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span>{c.client}</span>
                    </div>
                  </TableCell>
                  <TableCell className={`text-right tabular-nums whitespace-nowrap ${c.revenue < 0 ? "text-rose-600 font-medium" : ""}`}>{formatCLP(c.revenue)}</TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(c.cost)}</TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(c.margin)}</TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(c.fleteCobrado)}</TableCell>
                  <TableCell className="text-right">
                    <FletePctCell
                      value={c.fleteEffectivePct}
                      isOverride={c.fleteOverridePct !== null}
                      onSave={(pct) => onSaveFleteRate("client", c.client, pct)}
                      onReset={() => onSaveFleteRate("client", c.client, null)}
                    />
                  </TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap">
                    <FleteDeficit value={c.fleteDeficit} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap font-medium">{formatCLP(c.marginAdjusted)}</TableCell>
                  <TableCell className="text-right">
                    <PctCell
                      value={c.effectivePct}
                      isOverride={c.overridePct !== null}
                      onSave={(pct) => onSaveOverride("client", c.client, pct)}
                      onReset={() => onSaveOverride("client", c.client, null)}
                    />
                  </TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap font-semibold text-emerald-600">{formatCLP(comisionDe(c))}</TableCell>
                </TableRow>
                </TableBody>
                );
              })}
              {data && gruposVista.length === 0 && (
                <TableBody>
                <TableRow><TableCell colSpan={10} className="text-center text-slate-500 py-6">
                  {needle ? `Ningún cliente coincide con "${search}"` : "Sin clientes"}
                </TableCell></TableRow>
                </TableBody>
              )}
              {/* Pie: comisión sin REDMAT y comisión total (pedido del usuario,
                  dic-2026). Se llaman "Comisión" porque el bono va aparte, en su
                  propia fila. Sin cadenas en el período, una sola fila. */}
              {data && data.clients.length + (data.cadenaOtros?.length ?? 0) > 0 && (
                <TableFooter>
                  {(totalesPie.hayCadena
                    ? [["Comisión sin REDMAT", totalesPie.sin, false], ["Comisión total", totalesPie.con, true]] as const
                    : [["Comisión total", totalesPie.con, true]] as const
                  ).map(([etiqueta, t, final]) => (
                    <TableRow key={etiqueta} className={final ? "font-semibold" : "text-slate-600 dark:text-slate-300"}>
                      <TableCell>{etiqueta}</TableCell>
                      <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(t.revenue)}</TableCell>
                      <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(t.cost)}</TableCell>
                      <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(t.margin)}</TableCell>
                      <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(t.fleteCobrado)}</TableCell>
                      <TableCell></TableCell>
                      <TableCell className="text-right tabular-nums whitespace-nowrap"><FleteDeficit value={t.fleteDeficit} /></TableCell>
                      <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(t.marginAdjusted)}</TableCell>
                      <TableCell></TableCell>
                      <TableCell className={`text-right tabular-nums whitespace-nowrap text-emerald-600 ${final ? "font-bold" : "font-semibold"}`}>{formatCLP(t.commission)}</TableCell>
                    </TableRow>
                  ))}
                  {/* Bono Meta y total a pagar: así el pie cuadra con la
                      "Comisión a pagar" de la fila del vendedor. */}
                  {data.bonoMeta && (
                    <>
                      <TableRow className="text-slate-600 dark:text-slate-300">
                        <TableCell colSpan={9}>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">Bono Meta</span>
                          <span className="block text-[11px] font-normal text-slate-500">{resumenBono(data.bonoMeta)}</span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums whitespace-nowrap font-semibold text-emerald-600">{formatCLP(data.bonoMeta.total.bono)}</TableCell>
                      </TableRow>
                      <TableRow className="font-semibold">
                        <TableCell colSpan={9}>Total a pagar</TableCell>
                        <TableCell className="text-right tabular-nums whitespace-nowrap font-bold text-emerald-600">{formatCLP(totalesPie.con.commission + data.bonoMeta.total.bono)}</TableCell>
                      </TableRow>
                    </>
                  )}
                </TableFooter>
              )}
          </Table>
        </div>
      )}

      {!isLoading && tab === "documents" && (
        <div className="rounded-lg border bg-white dark:bg-slate-950 overflow-x-auto">
          <Table className={TABLA_COMPACTA}>
            <TableHeader>
              <TableRow>
                <TableHead className="align-bottom">Documento</TableHead>
                <TableHead className="align-bottom">Cliente</TableHead>
                <ColHead className="text-right">Venta neta</ColHead>
                <ColHead className="text-right">Costo</ColHead>
                <ColHead className="text-right">Margen</ColHead>
                <ColHead className="text-right">Flete cobrado</ColHead>
                <ColHead className="text-right">% Flete</ColHead>
                <ColHead className="text-right">Reg. flete</ColHead>
                <ColHead className="text-right">Margen ajustado</ColHead>
                <ColHead className="text-right">% Comisión</ColHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((d) => (
                <TableRow key={d.document} className={`${d.effectivePct === 0 ? "opacity-60" : ""} ${d.isCreditNote ? "bg-rose-50/40 dark:bg-rose-950/10" : ""}`}>
                  <TableCell>
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      {d.isCreditNote && (
                        <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-700 text-[10px] px-1.5 py-0 font-semibold dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                          NC
                        </Badge>
                      )}
                      <span>N° {d.numero}</span>
                    </div>
                    {/* La fecha va bajo el número: una columna menos para que la
                        tabla quepa sin desplazarse hacia el lado. */}
                    <span className="block text-[11px] text-slate-500 whitespace-nowrap">{formatFecha(d.fecha)}</span>
                  </TableCell>
                  <TableCell className="max-w-[170px]" title={d.client}>
                    {d.cadena ? (
                      // Venta de una ferretería de la cadena: figura como la cadena
                      // y la ferretería va abajo, como referencia.
                      <div className="flex flex-col min-w-0">
                        <span className="font-semibold truncate">{d.cadena}</span>
                        <span className="text-[11px] text-slate-500 truncate">{d.client}</span>
                      </div>
                    ) : (
                      <span className="truncate block">{d.client}</span>
                    )}
                  </TableCell>
                  <TableCell className={`text-right tabular-nums whitespace-nowrap ${d.revenue < 0 ? "text-rose-600 font-medium" : ""}`}>{formatCLP(d.revenue)}</TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500">{formatCLP(d.cost)}</TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap">{formatCLP(d.margin)}</TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap text-slate-500" title={`Objetivo ${d.fleteEffectivePct}%: ${formatCLP(d.fleteObjetivo)}`}>{formatCLP(d.fleteCobrado)}</TableCell>
                  <TableCell className="text-right">
                    <FletePctCell
                      value={d.fleteEffectivePct}
                      isOverride={d.fleteOverridePct !== null}
                      onSave={(pct) => onSaveFleteRate("document", d.document, pct)}
                      onReset={() => onSaveFleteRate("document", d.document, null)}
                    />
                  </TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap">
                    <FleteDeficit value={d.fleteDeficit} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap font-medium">{formatCLP(d.marginAdjusted)}</TableCell>
                  <TableCell className="text-right">
                    <PctCell
                      value={d.effectivePct}
                      isOverride={d.overridePct !== null}
                      onSave={(pct) => onSaveOverride("document", d.document, pct)}
                      onReset={() => onSaveOverride("document", d.document, null)}
                    />
                  </TableCell>
                </TableRow>
              ))}
              {data && documents.length === 0 && (
                <TableRow><TableCell colSpan={10} className="text-center text-slate-500 py-6">
                  {needle ? `Ninguna venta coincide con "${search}"` : "Sin ventas"}
                </TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
