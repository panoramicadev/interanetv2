/**
 * QuoteRequestPricingModal — Admin modal to assign prices to a B2C quote_request.
 * After submit: calls /api/b2c/quote-requests/:id/pricing, then opens the PDF in a new tab.
 */

import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Save,
  FileText,
  Package,
  Loader2,
  CheckCircle2,
  Palette,
  DollarSign,
  AlertCircle,
  Tag,
  RefreshCw,
  Truck,
  Plus,
  Trash2,
  Search,
} from 'lucide-react';

interface QuoteRequestItem {
  sku: string;
  productName: string;
  color?: string;
  format?: string;
  quantity: number;
  imageUrl?: string;
  itemType?: 'standard' | 'custom_color' | 'shipping';
  customColorCode?: string;
  customColorBrand?: string;
  customColorHex?: string;
  customColorNotes?: string;
  unitPrice?: number;
  lineTotal?: number;
  priceListCode?: string;
  agregadoPorVendedor?: boolean;
}

interface QuoteRequest {
  id: string;
  visitorName: string;
  visitorEmail: string;
  visitorCompany?: string;
  items: QuoteRequestItem[];
  status: string;
  quoteNumber?: string;
  subtotal?: string | number;
  taxAmount?: string | number;
  totalAmount?: string | number;
  internalNotes?: string;
}

interface Props {
  open: boolean;
  request: QuoteRequest | null;
  onClose: () => void;
  onSuccess: () => void;
  /**
   * Gestor de un segmento que trabaja con una empresa externa (Pablo Rossi):
   * en vez de las listas de precios de Panorámica ve su último costo de compra
   * por producto y el margen del precio que escribe (simulador). Sin notas.
   */
  modoCosto?: boolean;
}

type CostosCompra = Record<string, { price: number; date: string | null }>;

const fechaCorta = (f: string | null | undefined) =>
  f ? new Date(f + 'T00:00:00').toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: '2-digit' }) : '';

const TAX_RATE = 0.19;

const fmtCLP = (n: number): string =>
  `$${Math.round(n).toLocaleString('es-CL').replace(/,/g, '.')}`;

interface PriceListOption {
  code: string;
  name: string;
  type: 'base' | 'custom' | 'offer';
}

/** Producto que suma quien cotiza, además de lo que pidió el cliente. */
interface ExtraLine {
  id: string;
  sku: string;
  productName: string;
  format?: string;
  imageUrl?: string;
  quantity: string;
  unitPrice: string;
  listCode: string;
  aplicando?: boolean;
}

interface ProductoEncontrado {
  sku: string;
  nombre: string;
  formato: string | null;
  precio: number | null;
  imagen: string | null;
}

const nuevoId = (pre: string) => `${pre}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

interface ShippingLine {
  id: string;
  productName: string;
  quantity: string;
  unitPrice: string;
}

export default function QuoteRequestPricingModal({ open, request, onClose, onSuccess, modoCosto = false }: Props) {
  const [costos, setCostos] = useState<CostosCompra>({});
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [itemLists, setItemLists] = useState<Record<string, string>>({});
  // Cantidad de cada producto que pidió el cliente: se puede corregir al cotizar.
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  // Productos del cliente que quien cotiza sacó (el cliente se equivocó al pedir).
  // Por índice de baseItems; al guardar salen de la cotización.
  const [quitados, setQuitados] = useState<Record<string, boolean>>({});
  const [rowApplying, setRowApplying] = useState<Record<string, boolean>>({});
  const [shippingLines, setShippingLines] = useState<ShippingLine[]>([]);
  const [extraLines, setExtraLines] = useState<ExtraLine[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [notes, setNotes] = useState('');
  const [validDays, setValidDays] = useState(7);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [priceLists, setPriceLists] = useState<PriceListOption[]>([]);
  const [selectedList, setSelectedList] = useState<string>('LP01');
  const [applyingList, setApplyingList] = useState(false);
  const [listMessage, setListMessage] = useState<string | null>(null);

  // Lo que pidió el cliente (y el despacho ya guardado). Lo que se sumó al
  // cotizar va aparte, en extraLines, para poder corregirlo o sacarlo.
  const baseItems = useMemo(
    () => (request?.items || []).filter(it => !it.agregadoPorVendedor),
    [request]
  );

  // Modo costo: su último costo de compra por SKU, en vez de las listas de Panorámica.
  useEffect(() => {
    if (!open || !modoCosto) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/empresa-externa/costos-compra', { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data && typeof data === 'object') setCostos(data);
      } catch {
        /* silent — sin costo de referencia igual se puede cotizar */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, modoCosto]);

  // Load available price lists once the modal opens
  useEffect(() => {
    if (!open || modoCosto) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/b2c/admin/price-lists', { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data?.lists)) {
          setPriceLists(data.lists);
        }
      } catch {
        /* silent — fall back to manual pricing */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, modoCosto]);

  // Initialize from request
  useEffect(() => {
    if (!request) return;
    const initial: Record<string, string> = {};
    const initialLists: Record<string, string> = {};
    const initialQty: Record<string, string> = {};
    (request.items || []).filter(it => !it.agregadoPorVendedor).forEach((it, idx) => {
      const key = `${idx}`;
      initial[key] = it.unitPrice ? String(it.unitPrice) : '';
      initialLists[key] = 'LP01';
      initialQty[key] = String(it.quantity || 1);
    });
    setPrices(initial);
    setItemLists(initialLists);
    setQuantities(initialQty);
    setQuitados({});
    setShippingLines([]);
    setExtraLines(
      (request.items || [])
        .filter(it => it.agregadoPorVendedor)
        .map(it => ({
          id: nuevoId('extra'),
          sku: it.sku,
          productName: it.productName,
          format: it.format,
          imageUrl: it.imageUrl,
          quantity: String(it.quantity || 1),
          unitPrice: it.unitPrice ? String(it.unitPrice) : '',
          listCode: it.priceListCode || 'LP01',
        }))
    );
    setBuscando(false);
    setRowApplying({});
    setNotes(request.internalNotes || '');
    setSelectedList('LP01');
    setListMessage(null);
    setError(null);
  }, [request]);

  // Auto-apply prices for the selected list to any item without a custom-color / manual price
  const applyPriceList = async (listCode: string, opts: { overwrite?: boolean } = {}) => {
    if (!request) return;
    const items = baseItems;
    const skus = Array.from(
      new Set(
        [
          ...items.filter(it => it.itemType !== 'custom_color' && it.itemType !== 'shipping' && it.sku).map(it => it.sku),
          ...extraLines.map(e => e.sku),
        ].map(s => s.toUpperCase())
      )
    );
    if (skus.length === 0) {
      setListMessage(null);
      return;
    }

    setApplyingList(true);
    setListMessage(null);
    try {
      const res = await fetch('/api/b2c/admin/resolve-prices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ listCode, skus }),
      });
      if (!res.ok) throw new Error('No se pudieron obtener precios');
      const data = await res.json();
      const resolved: Record<string, number> = data?.prices || {};

      setPrices(prev => {
        const next = { ...prev };
        items.forEach((it, idx) => {
          if (it.itemType === 'custom_color') return;
          const sku = (it.sku || '').toUpperCase();
          const p = resolved[sku];
          if (typeof p === 'number' && p > 0) {
            const key = `${idx}`;
            if (opts.overwrite || !prev[key] || prev[key] === '0') {
              next[key] = String(p);
            }
          }
        });
        return next;
      });

      setItemLists(prev => {
        const next = { ...prev };
        items.forEach((it, idx) => {
          if (it.itemType === 'custom_color') return;
          const sku = (it.sku || '').toUpperCase();
          if (resolved[sku] != null) {
            const key = `${idx}`;
            if (opts.overwrite || !prev[key]) next[key] = listCode;
          }
        });
        return next;
      });

      setExtraLines(prev =>
        prev.map(e => {
          const p = resolved[e.sku.toUpperCase()];
          if (typeof p !== 'number' || p <= 0) return e;
          if (!opts.overwrite && e.unitPrice && e.unitPrice !== '0') return e;
          return { ...e, unitPrice: String(p), listCode };
        })
      );

      const filled = skus.filter(s => resolved[s] != null).length;
      const missing = Array.isArray(data?.missing) ? data.missing.length : skus.length - filled;
      setListMessage(
        missing > 0
          ? `${filled} de ${skus.length} precios aplicados. ${missing} SKU sin precio en esta lista.`
          : `${filled} precios aplicados desde la lista.`
      );
    } catch (err: any) {
      setListMessage(err?.message || 'Error al aplicar lista de precios');
    } finally {
      setApplyingList(false);
    }
  };

  // Apply a single item's price from a selected list (per-row selector)
  const applyListForItem = async (idx: number, listCode: string) => {
    if (!request) return;
    const item = baseItems[idx];
    if (!item || item.itemType === 'custom_color') return;
    const sku = (item.sku || '').toUpperCase();
    if (!sku) return;
    const key = `${idx}`;
    setRowApplying(p => ({ ...p, [key]: true }));
    try {
      const res = await fetch('/api/b2c/admin/resolve-prices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ listCode, skus: [sku] }),
      });
      if (!res.ok) throw new Error('No se pudo obtener el precio');
      const data = await res.json();
      const p = data?.prices?.[sku];
      if (typeof p === 'number' && p > 0) {
        setPrices(prev => ({ ...prev, [key]: String(p) }));
        setItemLists(prev => ({ ...prev, [key]: listCode }));
      } else {
        setError(`SKU ${sku} sin precio en ${listCode}`);
      }
    } catch (err: any) {
      setError(err?.message || 'Error al obtener precio');
    } finally {
      setRowApplying(p => ({ ...p, [key]: false }));
    }
  };

  const addShippingLine = () => {
    setShippingLines(prev => [
      ...prev,
      {
        id: `ship-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productName: 'Despacho',
        quantity: '1',
        unitPrice: '',
      },
    ]);
  };

  // Precio de un SKU en una lista (null si no tiene precio ahí).
  const precioEnLista = async (sku: string, listCode: string): Promise<number | null> => {
    const res = await fetch('/api/b2c/admin/resolve-prices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ listCode, skus: [sku] }),
    });
    if (!res.ok) throw new Error('No se pudo obtener el precio');
    const data = await res.json();
    const p = data?.prices?.[sku.toUpperCase()];
    return typeof p === 'number' && p > 0 ? p : null;
  };

  const agregarProducto = async (prod: ProductoEncontrado) => {
    const id = nuevoId('extra');
    const listCode = selectedList || 'LP01';
    setExtraLines(prev => [
      ...prev,
      {
        id,
        sku: prod.sku,
        productName: prod.nombre,
        format: prod.formato || undefined,
        imageUrl: prod.imagen || undefined,
        quantity: '1',
        // En modo costo el precio lo escribe quien cotiza (no usa las listas).
        unitPrice: !modoCosto && listCode === 'LP01' && prod.precio ? String(prod.precio) : '',
        listCode,
        aplicando: !modoCosto && listCode !== 'LP01',
      },
    ]);
    setBuscando(false);
    if (modoCosto || listCode === 'LP01') return;
    try {
      const p = await precioEnLista(prod.sku, listCode);
      setExtraLines(prev =>
        prev.map(e =>
          e.id === id
            ? { ...e, aplicando: false, unitPrice: String(p ?? prod.precio ?? ''), listCode: p ? listCode : 'LP01' }
            : e
        )
      );
    } catch {
      setExtraLines(prev => prev.map(e => (e.id === id ? { ...e, aplicando: false, unitPrice: prod.precio ? String(prod.precio) : '' } : e)));
    }
  };

  const updateExtraLine = (id: string, field: 'quantity' | 'unitPrice', value: string) => {
    setExtraLines(prev => prev.map(e => (e.id === id ? { ...e, [field]: value } : e)));
  };

  const cambiarListaExtra = async (id: string, sku: string, listCode: string) => {
    setExtraLines(prev => prev.map(e => (e.id === id ? { ...e, aplicando: true } : e)));
    try {
      const p = await precioEnLista(sku, listCode);
      if (p == null) setError(`SKU ${sku} sin precio en ${listCode}`);
      setExtraLines(prev =>
        prev.map(e => (e.id === id ? { ...e, aplicando: false, ...(p != null ? { unitPrice: String(p), listCode } : {}) } : e))
      );
    } catch (err: any) {
      setError(err?.message || 'Error al obtener precio');
      setExtraLines(prev => prev.map(e => (e.id === id ? { ...e, aplicando: false } : e)));
    }
  };

  const quitarExtraLine = (id: string) => {
    setExtraLines(prev => prev.filter(e => e.id !== id));
  };

  const updateShippingLine = (id: string, field: keyof ShippingLine, value: string) => {
    setShippingLines(prev => prev.map(s => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const removeShippingLine = (id: string) => {
    setShippingLines(prev => prev.filter(s => s.id !== id));
  };

  // Auto-apply default list once items + lists are loaded (only if nothing is pre-filled)
  useEffect(() => {
    if (!open || !request || priceLists.length === 0) return;
    const hasPrefilled = baseItems.some(
      it => typeof it.unitPrice === 'number' && it.unitPrice > 0
    );
    if (hasPrefilled) return;
    applyPriceList('LP01', { overwrite: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, request?.id, priceLists.length]);

  const totals = useMemo(() => {
    if (!request) return { productsSubtotal: 0, subtotal: 0, tax: 0, total: 0, shippingSubtotal: 0 };
    let productsSubtotal = 0;
    baseItems.forEach((it, idx) => {
      if (quitados[`${idx}`]) return;
      const price = parseFloat(prices[`${idx}`] || '0') || 0;
      productsSubtotal += Math.round(price * (parseFloat(quantities[`${idx}`] ?? '') || 0));
    });
    extraLines.forEach(e => {
      productsSubtotal += Math.round((parseFloat(e.quantity) || 0) * (parseFloat(e.unitPrice) || 0));
    });
    let shippingSubtotal = 0;
    shippingLines.forEach(s => {
      const q = parseFloat(s.quantity) || 0;
      const p = parseFloat(s.unitPrice) || 0;
      shippingSubtotal += Math.round(q * p);
    });
    const subtotal = productsSubtotal + shippingSubtotal;
    const tax = Math.round(subtotal * TAX_RATE);
    return { productsSubtotal, subtotal, tax, total: subtotal + tax, shippingSubtotal };
  }, [prices, quantities, request, baseItems, extraLines, shippingLines, quitados]);

  const allPriced = useMemo(() => {
    if (!request) return false;
    const itemsOk = baseItems.every((_, idx) => {
      if (quitados[`${idx}`]) return true;
      const p = parseFloat(prices[`${idx}`] || '0');
      const q = parseFloat(quantities[`${idx}`] || '0');
      return !isNaN(p) && p > 0 && q > 0;
    });
    const extrasOk = extraLines.every(e => (parseFloat(e.quantity) || 0) > 0 && (parseFloat(e.unitPrice) || 0) > 0);
    const shippingOk = shippingLines.every(s => {
      const q = parseFloat(s.quantity) || 0;
      const p = parseFloat(s.unitPrice) || 0;
      return s.productName.trim().length > 0 && q > 0 && p >= 0;
    });
    return itemsOk && extrasOk && shippingOk;
  }, [prices, quantities, request, baseItems, extraLines, shippingLines, quitados]);

  // Lo que queda para cotizar: lo del cliente que no se sacó (sin el despacho) más lo sumado.
  const productosQueQuedan =
    baseItems.filter((it, idx) => !quitados[`${idx}`] && it.itemType !== 'shipping').length +
    extraLines.length;

  if (!open || !request) return null;

  const handleSubmit = async (andOpenPdf: boolean) => {
    if (!allPriced) {
      setError('Cada producto necesita una cantidad y un precio mayores a 0');
      return;
    }
    if (productosQueQuedan === 0) {
      setError('La cotización tiene que quedar con al menos un producto');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        items: baseItems.flatMap((it, idx) => quitados[`${idx}`] ? [] : [{
          sku: it.sku,
          color: it.color,
          format: it.format,
          unitPrice: parseFloat(prices[`${idx}`] || '0') || 0,
          quantity: parseFloat(quantities[`${idx}`] || '0') || 0,
          priceListCode: modoCosto ? undefined : itemLists[`${idx}`] || undefined,
        }]),
        // Lo del cliente que se sacó: el servidor lo saca de la cotización.
        removedItems: baseItems
          .filter((_, idx) => quitados[`${idx}`])
          .map(it => ({ sku: it.sku, color: it.color, format: it.format })),
        // Siempre va la lista completa: así lo que se sacó acá también sale de la cotización.
        extraItems: extraLines.map(e => ({
          sku: e.sku,
          productName: e.productName,
          format: e.format,
          imageUrl: e.imageUrl,
          quantity: parseFloat(e.quantity) || 0,
          unitPrice: parseFloat(e.unitPrice) || 0,
          priceListCode: modoCosto ? undefined : e.listCode,
        })),
        shippingItems: shippingLines.map(s => ({
          sku: 'DESPACHO',
          productName: s.productName.trim(),
          quantity: parseFloat(s.quantity) || 0,
          unitPrice: parseFloat(s.unitPrice) || 0,
        })),
        ...(modoCosto ? {} : { internalNotes: notes }),
        validDays,
      };
      const res = await fetch(
        `/api/b2c/quote-requests/${request.id}/pricing`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || 'Error al guardar');
      }
      if (andOpenPdf) {
        window.open(`/api/b2c/quote-requests/${request.id}/pdf`, '_blank');
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Error al guardar');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4"
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[94vh] overflow-hidden flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 sm:px-7 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF6E23] to-[#E55E13] flex items-center justify-center shadow-sm">
                  <DollarSign className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    Asignar Precios
                  </h2>
                  <p className="text-xs text-slate-500">
                    {request.visitorName}
                    {request.visitorCompany && ` · ${request.visitorCompany}`}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4">
              {/* Price list selector */}
              {priceLists.length > 0 && (
                <div className="mb-5 rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-3 sm:p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Tag className="w-4 h-4 text-[#FF6E23]" />
                    <h3 className="text-xs font-bold text-slate-600 uppercase tracking-widest">
                      Lista de precios
                    </h3>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <select
                      value={selectedList}
                      onChange={e => setSelectedList(e.target.value)}
                      disabled={applyingList}
                      className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400 disabled:opacity-50"
                    >
                      {priceLists.map(l => (
                        <option key={l.code} value={l.code}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => applyPriceList(selectedList, { overwrite: true })}
                      disabled={applyingList}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {applyingList ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                      Aplicar
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2">
                    Por defecto se cargan los precios de la <strong>lista base (LP01)</strong>. Puedes seleccionar otra lista y pulsar "Aplicar" para sobrescribir. Los colores personalizados siempre se ingresan manualmente.
                  </p>
                  {listMessage && (
                    <div className="mt-2 text-[11px] font-medium text-slate-600 bg-slate-100 border border-slate-200 rounded-md px-2.5 py-1.5">
                      {listMessage}
                    </div>
                  )}
                </div>
              )}

              {/* Items table */}
              <div className="mb-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Productos Solicitados
                  </h3>
                  <button
                    type="button"
                    onClick={() => setBuscando(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-[#FF6E23] hover:bg-orange-50 border border-orange-200"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar producto
                  </button>
                </div>
                <div className="space-y-2">
                  {baseItems.map((item, idx) => {
                    if (quitados[`${idx}`]) return null;
                    const isCustom = item.itemType === 'custom_color';
                    const priceVal = prices[`${idx}`] || '';
                    const priceNum = parseFloat(priceVal) || 0;
                    const qtyVal = quantities[`${idx}`] ?? String(item.quantity || 1);
                    const line = Math.round(priceNum * (parseFloat(qtyVal) || 0));

                    return (
                      <div
                        key={idx}
                        className={`flex items-center gap-3 p-3 rounded-xl border ${
                          isCustom
                            ? 'bg-gradient-to-r from-fuchsia-50/50 to-pink-50/50 border-fuchsia-200'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        {/* Image / swatch */}
                        <div
                          className="w-12 h-12 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center relative"
                          style={
                            isCustom && item.customColorHex
                              ? { background: item.customColorHex }
                              : undefined
                          }
                        >
                          {!isCustom && item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.productName}
                              className="w-full h-full object-contain p-1"
                            />
                          ) : !isCustom ? (
                            <Package className="w-5 h-5 text-slate-300" />
                          ) : (
                            <Palette className="w-5 h-5 text-white drop-shadow" />
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-bold text-slate-800 truncate">
                              {item.productName}
                            </p>
                            {isCustom && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white">
                                <Palette className="w-2.5 h-2.5" /> CUSTOM
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {item.color && item.color !== 'Sin Color'
                              ? `${item.color} · `
                              : ''}
                            {item.format} · SKU: {item.sku}
                          </p>
                          {isCustom && (
                            <p className="text-[11px] text-fuchsia-700 font-medium mt-0.5">
                              {item.customColorBrand}: {item.customColorCode}
                              {item.customColorHex &&
                                ` · ${item.customColorHex.toUpperCase()}`}
                            </p>
                          )}
                        </div>

                        {/* Quantity */}
                        <div className="shrink-0 w-16">
                          <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">
                            Cant.
                          </p>
                          <input
                            type="number"
                            min={1}
                            step={1}
                            value={qtyVal}
                            onChange={e =>
                              setQuantities(prev => ({ ...prev, [`${idx}`]: e.target.value }))
                            }
                            className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400"
                          />
                        </div>

                        {/* Per-row price list selector */}
                        {!isCustom && priceLists.length > 0 && (
                          <div className="shrink-0 w-36">
                            <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">
                              Lista
                            </p>
                            <div className="relative">
                              <select
                                value={itemLists[`${idx}`] || 'LP01'}
                                disabled={!!rowApplying[`${idx}`]}
                                onChange={e => applyListForItem(idx, e.target.value)}
                                className="w-full pl-2 pr-6 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400 disabled:opacity-60"
                              >
                                {priceLists.map(l => (
                                  <option key={l.code} value={l.code}>
                                    {l.name}
                                  </option>
                                ))}
                              </select>
                              {rowApplying[`${idx}`] && (
                                <Loader2 className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 animate-spin text-slate-400" />
                              )}
                            </div>
                          </div>
                        )}

                        {/* Modo costo: último costo de compra + margen del precio escrito */}
                        {modoCosto && !isCustom && (() => {
                          const c = costos[(item.sku || '').toUpperCase()];
                          const margen = c?.price && priceNum > 0 ? ((priceNum - c.price) / priceNum) * 100 : null;
                          return (
                            <div className="shrink-0 w-32 text-right">
                              <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">Último costo</p>
                              <p className="text-sm font-semibold text-amber-700">{c?.price ? fmtCLP(c.price) : '—'}</p>
                              {c?.date && <p className="text-[10px] text-slate-400">{fechaCorta(c.date)}</p>}
                              {margen !== null && (
                                <p className={`text-[11px] font-bold ${margen >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                                  {margen >= 0 ? '+' : ''}{margen.toFixed(1).replace('.', ',')}% margen
                                </p>
                              )}
                            </div>
                          );
                        })()}

                        {/* Unit price input */}
                        <div className="shrink-0 w-32">
                          <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">
                            Precio unit. *
                          </p>
                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                              $
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={priceVal}
                              onChange={e =>
                                setPrices(p => ({
                                  ...p,
                                  [`${idx}`]: e.target.value,
                                }))
                              }
                              placeholder="0"
                              className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400 transition-all"
                            />
                          </div>
                        </div>

                        {/* Line total */}
                        <div className="text-right shrink-0 w-28">
                          <p className="text-[10px] text-slate-400 uppercase font-bold">
                            Total línea
                          </p>
                          <p className="text-sm font-black text-[#FF6E23]">
                            {line > 0 ? fmtCLP(line) : '—'}
                          </p>
                        </div>

                        {item.itemType !== 'shipping' && <button
                          type="button"
                          onClick={() => setQuitados(q => ({ ...q, [`${idx}`]: true }))}
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                          title="Quitar de la cotización (el cliente se equivocó)"
                          data-testid={`quitar-item-cliente-${idx}`}
                        >
                          <X className="w-4 h-4" />
                        </button>}
                      </div>
                    );
                  })}

                  {/* Lo del cliente que se sacó: se puede volver a poner antes de guardar */}
                  {baseItems.some((_, idx) => quitados[`${idx}`]) && (
                    <div className="px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-white space-y-1">
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Quitados de lo que pidió el cliente</p>
                      {baseItems.map((item, idx) =>
                        quitados[`${idx}`] ? (
                          <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-slate-500 line-through truncate">
                              {item.productName}
                              {item.format ? ` · ${item.format}` : ''} · {item.quantity} u
                            </span>
                            <button
                              type="button"
                              onClick={() => setQuitados(q => ({ ...q, [`${idx}`]: false }))}
                              className="text-[#FF6E23] font-semibold hover:underline shrink-0"
                            >
                              Volver a poner
                            </button>
                          </div>
                        ) : null
                      )}
                    </div>
                  )}

                  {/* Productos sumados por quien cotiza */}
                  {extraLines.map(extra => {
                    const q = parseFloat(extra.quantity) || 0;
                    const p = parseFloat(extra.unitPrice) || 0;
                    const total = Math.round(q * p);
                    const c = modoCosto ? costos[extra.sku.toUpperCase()] : undefined;
                    const margen = c?.price && p > 0 ? ((p - c.price) / p) * 100 : null;
                    return (
                      <div
                        key={extra.id}
                        className="flex items-center gap-3 p-3 rounded-xl border bg-white border-orange-200"
                      >
                        <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                          {extra.imageUrl ? (
                            <img src={extra.imageUrl} alt={extra.productName} className="w-full h-full object-contain p-1" />
                          ) : (
                            <Package className="w-5 h-5 text-slate-300" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-bold text-slate-800 truncate">{extra.productName}</p>
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-orange-100 text-[#E55E13]">
                              <Plus className="w-2.5 h-2.5" /> AGREGADO
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {extra.format ? `${extra.format} · ` : ''}SKU: {extra.sku}
                          </p>
                        </div>

                        <div className="shrink-0 w-16">
                          <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">Cant.</p>
                          <input
                            type="number"
                            min={1}
                            step={1}
                            value={extra.quantity}
                            onChange={e => updateExtraLine(extra.id, 'quantity', e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400"
                          />
                        </div>

                        {!modoCosto && priceLists.length > 0 && (
                          <div className="shrink-0 w-36">
                            <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">Lista</p>
                            <div className="relative">
                              <select
                                value={extra.listCode}
                                disabled={!!extra.aplicando}
                                onChange={e => cambiarListaExtra(extra.id, extra.sku, e.target.value)}
                                className="w-full pl-2 pr-6 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400 disabled:opacity-60"
                              >
                                {priceLists.map(l => (
                                  <option key={l.code} value={l.code}>
                                    {l.name}
                                  </option>
                                ))}
                              </select>
                              {extra.aplicando && (
                                <Loader2 className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 animate-spin text-slate-400" />
                              )}
                            </div>
                          </div>
                        )}

                        {modoCosto && (
                          <div className="shrink-0 w-32 text-right">
                            <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">Último costo</p>
                            <p className="text-sm font-semibold text-amber-700">{c?.price ? fmtCLP(c.price) : '—'}</p>
                            {c?.date && <p className="text-[10px] text-slate-400">{fechaCorta(c.date)}</p>}
                            {margen !== null && (
                              <p className={`text-[11px] font-bold ${margen >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                                {margen >= 0 ? '+' : ''}{margen.toFixed(1).replace('.', ',')}% margen
                              </p>
                            )}
                          </div>
                        )}

                        <div className="shrink-0 w-32">
                          <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">Precio unit. *</p>
                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={extra.unitPrice}
                              onChange={e => updateExtraLine(extra.id, 'unitPrice', e.target.value)}
                              placeholder="0"
                              className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400"
                            />
                          </div>
                        </div>

                        <div className="text-right shrink-0 w-28">
                          <p className="text-[10px] text-slate-400 uppercase font-bold">Total línea</p>
                          <p className="text-sm font-black text-[#FF6E23]">{total > 0 ? fmtCLP(total) : '—'}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => quitarExtraLine(extra.id)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                          title="Quitar de la cotización"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {buscando && (
                  <BuscadorProductos
                    yaAgregados={extraLines.map(e => e.sku.toUpperCase())}
                    onElegir={agregarProducto}
                    onCerrar={() => setBuscando(false)}
                  />
                )}
              </div>

              {/* Despacho / shipping lines */}
              <div className="mb-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#FF6E23]" />
                    Despacho
                  </h3>
                  <button
                    type="button"
                    onClick={addShippingLine}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-[#FF6E23] hover:bg-orange-50 border border-orange-200"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar línea
                  </button>
                </div>
                {shippingLines.length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">
                    Sin línea de despacho. Pulsa "Agregar línea" para cobrar flete manualmente.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {shippingLines.map(line => {
                      const q = parseFloat(line.quantity) || 0;
                      const p = parseFloat(line.unitPrice) || 0;
                      const total = Math.round(q * p);
                      return (
                        <div
                          key={line.id}
                          className="flex items-center gap-3 p-3 rounded-xl border bg-orange-50/40 border-orange-200"
                        >
                          <div className="w-12 h-12 rounded-lg bg-white border border-orange-200 flex items-center justify-center shrink-0">
                            <Truck className="w-5 h-5 text-[#FF6E23]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <input
                              value={line.productName}
                              onChange={e => updateShippingLine(line.id, 'productName', e.target.value)}
                              placeholder="Despacho"
                              className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                            />
                          </div>
                          <div className="shrink-0 w-20">
                            <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">
                              Cant.
                            </p>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={line.quantity}
                              onChange={e => updateShippingLine(line.id, 'quantity', e.target.value)}
                              className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                            />
                          </div>
                          <div className="shrink-0 w-32">
                            <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">
                              Precio unit. *
                            </p>
                            <div className="relative">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                                $
                              </span>
                              <input
                                type="number"
                                min={0}
                                step={1}
                                value={line.unitPrice}
                                onChange={e => updateShippingLine(line.id, 'unitPrice', e.target.value)}
                                placeholder="0"
                                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                              />
                            </div>
                          </div>
                          <div className="text-right shrink-0 w-28">
                            <p className="text-[10px] text-slate-400 uppercase font-bold">
                              Total
                            </p>
                            <p className="text-sm font-black text-[#FF6E23]">
                              {total > 0 ? fmtCLP(total) : '—'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeShippingLine(line.id)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                            title="Eliminar línea"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Totals + options */}
              <div className="grid md:grid-cols-2 gap-4">
                {/* Options */}
                <div className="space-y-3">
                  {!modoCosto && (
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Observaciones internas (aparecen en el PDF)
                    </label>
                    <textarea
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      rows={3}
                      placeholder="Notas visibles al cliente en la cotización..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 resize-none"
                    />
                  </div>
                  )}
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
                      Validez (días)
                    </label>
                    <div className="flex gap-1.5">
                      {[7, 15, 30, 60].map(d => (
                        <button
                          key={d}
                          onClick={() => setValidDays(d)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            validDays === d
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {d} días
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Totals */}
                <div className="rounded-xl bg-gradient-to-br from-slate-50 to-white border border-slate-200 p-4">
                  <div className="flex justify-between text-sm text-slate-600 mb-1.5">
                    <span>Subtotal productos</span>
                    <span className="font-semibold text-slate-800">
                      {fmtCLP(totals.productsSubtotal)}
                    </span>
                  </div>
                  {totals.shippingSubtotal > 0 && (
                    <div className="flex justify-between text-sm text-slate-600 mb-1.5">
                      <span className="flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-[#FF6E23]" /> Despacho
                      </span>
                      <span className="font-semibold text-slate-800">
                        {fmtCLP(totals.shippingSubtotal)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm text-slate-600 mb-1.5">
                    <span>IVA (19%)</span>
                    <span className="font-semibold text-slate-800">
                      {fmtCLP(totals.tax)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-black pt-2 border-t border-slate-200">
                    <span className="text-slate-800">Total final</span>
                    <motion.span
                      key={totals.total}
                      initial={{ scale: 0.95, opacity: 0.6 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-[#FF6E23]"
                    >
                      {fmtCLP(totals.total)}
                    </motion.span>
                  </div>
                </div>
              </div>

              {error && (
                <div className="mt-3 px-3 py-2 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" /> {error}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 sm:px-7 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between gap-2 shrink-0 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                {allPriced ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />{' '}
                    Todos los precios asignados
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-amber-500" /> Falta
                    asignar precios
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleSubmit(false)}
                  disabled={submitting || !allPriced}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Guardar
                </button>
                <button
                  onClick={() => handleSubmit(true)}
                  disabled={submitting || !allPriced}
                  className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-[#FF6E23] to-[#E55E13] text-white text-sm font-bold rounded-xl hover:from-[#E55E13] hover:to-[#D54E03] transition-all shadow-lg shadow-orange-500/25 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  Guardar y abrir PDF
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Buscador de la lista de precios para sumar un producto que el cliente no
 * pidió. Busca por código o por nombre (cada palabra tiene que aparecer).
 */
function BuscadorProductos({
  yaAgregados,
  onElegir,
  onCerrar,
}: {
  yaAgregados: string[];
  onElegir: (p: ProductoEncontrado) => void;
  onCerrar: () => void;
}) {
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState<ProductoEncontrado[]>([]);
  const [cargando, setCargando] = useState(false);
  const [falla, setFalla] = useState(false);

  useEffect(() => {
    const q = texto.trim();
    if (q.length < 2) {
      setResultados([]);
      setCargando(false);
      return;
    }
    let cancelado = false;
    setCargando(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/b2c/admin/buscar-productos?q=${encodeURIComponent(q)}`, { credentials: 'include' });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!cancelado) {
          setResultados(Array.isArray(data?.productos) ? data.productos : []);
          setFalla(false);
        }
      } catch {
        if (!cancelado) setFalla(true);
      } finally {
        if (!cancelado) setCargando(false);
      }
    }, 250);
    return () => {
      cancelado = true;
      clearTimeout(t);
    };
  }, [texto]);

  return (
    <div className="mt-2 rounded-xl border border-orange-200 bg-orange-50/30 p-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            autoFocus
            value={texto}
            onChange={e => setTexto(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') onCerrar();
            }}
            placeholder="Buscar producto por nombre o código…"
            className="w-full pl-8 pr-8 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400"
          />
          {cargando && (
            <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-slate-400" />
          )}
        </div>
        <button
          type="button"
          onClick={onCerrar}
          className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-white rounded-lg"
        >
          Cerrar
        </button>
      </div>

      {texto.trim().length >= 2 && !cargando && (
        <div className="mt-2 max-h-64 overflow-y-auto space-y-1">
          {falla ? (
            <p className="text-[11px] text-red-600 px-1 py-2">No se pudo buscar. Intenta de nuevo.</p>
          ) : resultados.length === 0 ? (
            <p className="text-[11px] text-slate-400 italic px-1 py-2">Sin productos que coincidan.</p>
          ) : (
            resultados.map(p => {
              const yaEsta = yaAgregados.includes(p.sku.toUpperCase());
              return (
                <button
                  key={p.sku}
                  type="button"
                  onClick={() => onElegir(p)}
                  className="w-full flex items-center gap-3 p-2 rounded-lg bg-white border border-slate-200 hover:border-orange-300 hover:bg-orange-50/50 text-left transition-colors"
                >
                  <div className="w-9 h-9 rounded-md border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center bg-white">
                    {p.imagen ? (
                      <img src={p.imagen} alt="" className="w-full h-full object-contain p-0.5" />
                    ) : (
                      <Package className="w-4 h-4 text-slate-300" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{p.nombre}</p>
                    <p className="text-[11px] text-slate-500">
                      {p.formato ? `${p.formato} · ` : ''}SKU: {p.sku}
                      {yaEsta && <span className="ml-1.5 font-semibold text-[#E55E13]">· ya agregado</span>}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Lista base</p>
                    <p className="text-sm font-bold text-slate-700">{p.precio ? fmtCLP(p.precio) : '—'}</p>
                  </div>
                  <Plus className="w-4 h-4 text-[#FF6E23] shrink-0" />
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
