/**
 * B2C Public Routes — Cotizador Público
 * 
 * All routes under /api/b2c/* are PUBLIC (no authentication required).
 * These endpoints NEVER return price, credit, or sensitive commercial data.
 */

import type { Express } from 'express';
import { getPublicCatalog, getPublicCategories } from './services/catalog.service';
import { reglaDeVentaCotizadorWeb } from '@shared/venta-por-unidad';
import {
  createQuoteRequest,
  getQuoteRequests,
  updateQuoteRequestStatus,
  updateQuoteRequestPricing,
  getQuoteRequestById,
  deleteQuoteRequest,
} from './services/quote-request.service';
import { renderQuoteRequestPdfHtml } from './services/quote-request-pdf';
import { linkQuoteRequestToCrm } from './services/crm-web-lead.service';
import {
  upsertCustomColorVariant,
  getVariantByToken,
  getVariantsForClient,
} from './services/custom-color.service';
import { insertQuoteRequestSchema, storeBanners, storeConfig, type QuoteRequestItem } from '@shared/schema';
import { segmentoCotizacionWebLabel, destinatariosNotificacionCotizacionWeb, ESTADOS_COTIZACION_WEB, segmentoCotizacionWebDeGestor } from '@shared/segmentos-cotizacion-web';
import {
  getAccesoCotizacionesWeb,
  puedeVerCotizacionWeb,
  puedeAsignarCotizacionWeb,
  puedeEditarCotizacionWeb,
  puedeEliminarCotizacionWeb,
  filtrarCotizacionesWeb,
  vendedoresParaSegmento,
  vendedoresDelGestor,
  estiloPdfDeCotizacion,
  nombresVendedores,
  asignarVendedorCotizacionWeb,
} from './services/cotizacion-web-acceso.service';
import { db } from './db';
import { eq, sql } from 'drizzle-orm';
import { requireAuth, requireAdminOrSupervisor, requireRoles } from './auth';

const requireAdminSupervisorOrReception = requireRoles(['admin', 'supervisor', 'encargado_area', 'reception']);

// Cotizaciones Web: admin (todas), el gestor de un segmento (`gestores` en
// shared/segmentos-cotizacion-web.ts), que solo ve y asigna las de ese
// segmento, y quien tenga prendido "Cotizaciones Web" en Configuración →
// Accesos: el supervisor ve las de su área; el resto, solo las asignadas a él.
// El detalle lo decide getAccesoCotizacionesWeb.
const requireAdminOrSupervisorCotWeb = async (req: any, res: any, next: any) => {
  if (!req.user) return res.status(401).json({ message: 'No autenticado' });
  if (req.user.role === 'admin' || segmentoCotizacionWebDeGestor(req.user.email)) return next();
  try {
    if (await getAccesoCotizacionesWeb(req.user)) return next();
  } catch (err) {
    console.error('[B2C] Error revisando acceso a Cotizaciones Web:', err);
    return res.status(500).json({ message: 'Error al revisar el acceso' });
  }
  return res.status(403).json({ message: 'No tienes habilitado Cotizaciones Web' });
};

// Listas de precios del modal "Asignar precios": los roles de siempre y, además,
// quien entra a Cotizaciones Web (el vendedor que cotiza las suyas).
const requireListasDePrecios = (req: any, res: any, next: any) => {
  const role = req.user?.role;
  if (['admin', 'supervisor', 'encargado_area', 'reception'].includes(role)) return next();
  return requireAdminOrSupervisorCotWeb(req, res, next);
};

/**
 * A quién puede asignar el usuario: el gestor de un segmento, solo a sí mismo y
 * a su equipo; admin y supervisor, a los vendedores del segmento.
 */
function vendedoresAsignables(acceso: any, user: any, segmento?: string | null) {
  return acceso?.soloAsigna ? vendedoresDelGestor(user?.email) : vendedoresParaSegmento(segmento);
}

/** Corta notas y eliminar al gestor del segmento (sí asigna, cotiza y cambia estado). */
function rechazarSiSoloAsigna(acceso: any, res: any): boolean {
  if (puedeEditarCotizacionWeb(acceso)) return false;
  res.status(403).json({ message: 'Solo puedes ver y asignar vendedor en estas cotizaciones' });
  return true;
}

/**
 * Carga la cotización :id y verifica que el usuario la pueda ver. Responde el
 * 404/403 y devuelve null si no corresponde.
 */
async function cargarCotizacionVisible(req: any, res: any, opts: { html?: boolean } = {}) {
  const send = (code: number, message: string) =>
    opts.html ? res.status(code).send(message) : res.status(code).json({ message });
  const request = await getQuoteRequestById(req.params.id);
  if (!request) {
    send(404, 'Solicitud no encontrada');
    return null;
  }
  const acceso = await getAccesoCotizacionesWeb(req.user);
  if (!acceso || !puedeVerCotizacionWeb(acceso, request.segmento, request.assignedToUserId)) {
    send(403, 'No tienes acceso a esta cotización');
    return null;
  }
  return { request, acceso };
}

export function registerB2CRoutes(app: Express) {
  // ═══════════════════════════════════════════════
  // PUBLIC B2C CATALOG (no auth required)
  // ═══════════════════════════════════════════════

  /**
   * GET /api/b2c/catalog — Public catalog without prices
   * Query params: search, category
   */
  app.get('/api/b2c/catalog', async (req: any, res: any) => {
    try {
      const { search, category } = req.query;
      const result = await getPublicCatalog({
        search: search as string | undefined,
        category: category as string | undefined,
      });

      res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      res.json(result);
    } catch (error) {
      console.error('[B2C] Error fetching public catalog:', error);
      res.status(500).json({ message: 'Error al cargar catálogo' });
    }
  });

  /**
   * GET /api/b2c/catalog/categories — Available categories
   */
  app.get('/api/b2c/catalog/categories', async (req: any, res: any) => {
    try {
      const categories = await getPublicCategories();
      res.set('Cache-Control', 'public, max-age=120');
      res.json({ categories });
    } catch (error) {
      console.error('[B2C] Error fetching categories:', error);
      res.status(500).json({ message: 'Error al cargar categorías' });
    }
  });

  /**
   * GET /api/b2c/config — Public store configuration (logo, colors, contact)
   */
  app.get('/api/b2c/config', async (req: any, res: any) => {
    try {
      const [config] = await db.select().from(storeConfig).limit(1);
      if (!config) {
        return res.json({
          siteName: 'Pinturas Panorámica',
          primaryColor: '#FF6B35',
          secondaryColor: '#2C3E50',
          contactInfo: {},
        });
      }
      // Only expose safe public fields
      res.json({
        siteName: config.siteName,
        logoUrl: config.logoUrl,
        primaryColor: config.primaryColor,
        secondaryColor: config.secondaryColor,
        contactInfo: config.contactInfo,
        socialMedia: config.socialMedia,
      });
    } catch (error) {
      console.error('[B2C] Error fetching config:', error);
      res.status(500).json({ message: 'Error al cargar configuración' });
    }
  });

  /**
   * GET /api/b2c/banners — Active public banners
   */
  app.get('/api/b2c/banners', async (req: any, res: any) => {
    try {
      const banners = await db.select().from(storeBanners)
        .where(eq(storeBanners.activo, true))
        .orderBy(storeBanners.orden);

      res.set('Cache-Control', 'public, max-age=120');
      res.json({ banners });
    } catch (error) {
      console.error('[B2C] Error fetching banners:', error);
      res.status(500).json({ message: 'Error al cargar banners' });
    }
  });

  // ═══════════════════════════════════════════════
  // QUOTE REQUESTS (public submission, admin management)
  // ═══════════════════════════════════════════════

  /**
   * POST /api/b2c/quote-request — Submit a quotation request (public)
   */
  app.post('/api/b2c/quote-request', async (req: any, res: any) => {
    try {
      const validationResult = insertQuoteRequestSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({
          message: 'Datos de cotización inválidos',
          errors: validationResult.error.errors,
        });
      }

      // ▼ Validar cantidades respetan min_unit / step_size del producto (galón = 4, ¼ galón = 6, etc.).
      // En el cotizador web se vende por unidad: 1 y de a 1 (ver shared/venta-por-unidad.ts).
      const items = validationResult.data.items || [];
      const skuList = items.map((i: any) => i.sku).filter(Boolean);
      if (skuList.length > 0) {
        const skuRows = await db.execute(sql`
          SELECT pl.codigo AS sku, ep.min_unit, ep.step_size, ep.format_unit, ep.color, pl.producto AS product_name
          FROM ecommerce_products ep
          INNER JOIN price_list pl ON pl.id = ep.price_list_id
          WHERE pl.codigo IN (${sql.join(skuList.map((s: string) => sql`${s}`), sql`, `)})
        `);
        const rules = new Map<string, { minUnit: number; stepSize: number; format: string; color: string; name: string }>();
        for (const r of (skuRows as any).rows || []) {
          rules.set(r.sku, {
            ...reglaDeVentaCotizadorWeb(r.min_unit, r.step_size),
            format: r.format_unit || '',
            color: r.color || '',
            name: r.product_name || '',
          });
        }
        const offenders: any[] = [];
        for (const item of items as any[]) {
          const rule = rules.get(item.sku);
          if (!rule) continue;
          const q = Number(item.quantity);
          if (q < rule.minUnit || (q - rule.minUnit) % rule.stepSize !== 0) {
            offenders.push({
              productName: `${rule.name}${rule.color ? ' ' + rule.color : ''} (${rule.format})`,
              quantity: q, minUnit: rule.minUnit, stepSize: rule.stepSize, format: rule.format,
            });
          }
        }
        if (offenders.length > 0) {
          return res.status(400).json({
            code: 'INVALID_QUANTITY',
            message: 'Las cantidades deben respetar el formato de venta del producto.',
            offenders,
          });
        }
      }

      const request = await createQuoteRequest(validationResult.data);

      // La solicitud cae además como lead en el CRM del segmento declarado,
      // etiquetada "COTIZACIÓN WEB", salvo que quien cotiza ya sea cliente.
      // Nunca puede tumbar el POST público: la cotización ya quedó guardada
      // en quote_requests.
      const { leadId: crmLeadId, clienteActual } = await linkQuoteRequestToCrm(request, req.user);

      // Customer-facing auto-confirmation
      try {
        const { sendAutoCustomerEmail } = await import('./notifications-helper');
        const { buildQuoteReceivedEmail } = await import('./email-templates');
        const built = buildQuoteReceivedEmail({
          clientName: validationResult.data.visitorName,
          itemCount: (validationResult.data.items || []).length,
          message: validationResult.data.message || undefined,
        });
        await sendAutoCustomerEmail({
          notificationType: 'ecommerce_quote_auto',
          to: validationResult.data.visitorEmail,
          subject: built.subject,
          html: built.html,
        });
      } catch (autoErr) {
        console.warn('[B2C] auto-confirmation email failed:', autoErr);
      }

      // Internal notification to the commercial team (always sent)
      try {
        const { sendAutoCustomerEmail } = await import('./notifications-helper');
        const { buildQuoteInternalNotifyEmail } = await import('./email-templates');
        const built = buildQuoteInternalNotifyEmail({
          visitorName: validationResult.data.visitorName,
          visitorEmail: validationResult.data.visitorEmail,
          visitorPhone: validationResult.data.visitorPhone,
          visitorCompany: validationResult.data.visitorCompany,
          visitorCity: validationResult.data.visitorCity,
          visitorRut: validationResult.data.visitorRut,
          segmento: segmentoCotizacionWebLabel(validationResult.data.segmento),
          crmLeadId,
          clienteActual,
          message: validationResult.data.message,
          items: (validationResult.data.items || []) as any[],
        });
        await sendAutoCustomerEmail({
          notificationType: 'ecommerce_quote_interna',
          to: destinatariosNotificacionCotizacionWeb(validationResult.data.segmento),
          subject: built.subject,
          html: built.html,
          force: true,
        });
      } catch (internalErr) {
        console.warn('[B2C] internal quote notification failed:', internalErr);
      }

      res.status(201).json({
        success: true,
        message: 'Solicitud de cotización recibida. Nos pondremos en contacto pronto.',
        requestId: request.id,
      });
    } catch (error: any) {
      console.error('[B2C] Error creating quote request:', {
        message: error?.message || String(error),
        code: error?.code,
        detail: error?.detail,
        hint: error?.hint,
        where: error?.where,
        stack: error?.stack,
      });
      res.status(500).json({
        message: 'Error al enviar solicitud de cotización',
        code: error?.code,
        detail: error?.detail,
      });
    }
  });

  /**
   * GET /api/b2c/quote-requests — List all quote requests (admin only)
   */
  app.get('/api/b2c/quote-requests', requireAuth, requireAdminOrSupervisorCotWeb, async (req: any, res: any) => {
    try {
      const { status, limit } = req.query;
      const acceso = await getAccesoCotizacionesWeb(req.user);
      if (!acceso) return res.status(403).json({ message: 'Sin acceso a Cotizaciones Web' });
      const visibles = filtrarCotizacionesWeb(acceso, await getQuoteRequests({
        status: status as string | undefined,
      }));
      const rows = limit ? visibles.slice(0, parseInt(limit as string)) : visibles;
      const nombres = await nombresVendedores(rows.map(r => r.assignedToUserId || ''));
      const requests = rows.map(r => ({
        ...r,
        assignedToName: r.assignedToUserId ? nombres.get(r.assignedToUserId) ?? null : null,
        puedeAsignar: puedeAsignarCotizacionWeb(acceso, r.segmento),
      }));
      res.json({
        requests,
        // Para la pantalla: el admin ve el filtro por segmento; el supervisor, el suyo fijo.
        acceso: acceso.todos
          ? { todos: true }
          : {
              todos: false,
              segmento: acceso.segmento?.value ?? null,
              soloAsigna: !!acceso.soloAsigna,
              soloMias: !!acceso.soloDe,
            },
      });
    } catch (error) {
      console.error('[B2C] Error fetching quote requests:', error);
      res.status(500).json({ message: 'Error al obtener solicitudes' });
    }
  });

  /**
   * PATCH /api/b2c/quote-requests/:id — Update quote request status (admin only)
   */
  app.patch('/api/b2c/quote-requests/:id', requireAuth, requireAdminOrSupervisorCotWeb, async (req: any, res: any) => {
    try {
      const { id } = req.params;
      const { status, internalNotes } = req.body;

      const cargada = await cargarCotizacionVisible(req, res);
      if (!cargada) return;
      // El gestor del segmento (Pablo Rossi) cambia el estado, pero no las notas.
      if (internalNotes !== undefined && rechazarSiSoloAsigna(cargada.acceso, res)) return;

      if (status !== undefined && !(ESTADOS_COTIZACION_WEB as readonly string[]).includes(status)) {
        return res.status(400).json({ message: 'Estado inválido' });
      }
      if (status === undefined && internalNotes === undefined) {
        return res.status(400).json({ message: 'Nada que actualizar' });
      }

      const updated = await updateQuoteRequestStatus(id, status, internalNotes);
      if (!updated) {
        return res.status(404).json({ message: 'Solicitud no encontrada' });
      }

      res.json(updated);
    } catch (error) {
      console.error('[B2C] Error updating quote request:', error);
      res.status(500).json({ message: 'Error al actualizar solicitud' });
    }
  });

  /**
   * DELETE /api/b2c/quote-requests/:id — Delete a quote request (admin only)
   */
  app.delete('/api/b2c/quote-requests/:id', requireAuth, requireAdminOrSupervisorCotWeb, async (req: any, res: any) => {
    try {
      const { id } = req.params;
      const cargada = await cargarCotizacionVisible(req, res);
      if (!cargada || rechazarSiSoloAsigna(cargada.acceso, res)) return;
      if (!puedeEliminarCotizacionWeb(cargada.acceso)) {
        return res.status(403).json({ message: 'No puedes eliminar cotizaciones web' });
      }
      const deleted = await deleteQuoteRequest(id);
      if (!deleted) {
        return res.status(404).json({ message: 'Solicitud no encontrada' });
      }
      res.json({ success: true, id: deleted.id });
    } catch (error: any) {
      console.error('[B2C] Error deleting quote request:', error);
      res.status(500).json({ message: `Error al eliminar solicitud: ${error?.message || error}` });
    }
  });

  /**
   * PATCH /api/b2c/quote-requests/:id/pricing — Assign prices + generate quote
   */
  app.patch('/api/b2c/quote-requests/:id/pricing', requireAuth, requireAdminOrSupervisorCotWeb, async (req: any, res: any) => {
    try {
      const { id } = req.params;
      // El gestor del segmento (Pablo Rossi) también cotiza, con sus propios
      // precios; no cambia notas internas desde acá.
      const cargada = await cargarCotizacionVisible(req, res);
      if (!cargada) return;
      const { items, validDays, shippingItems } = req.body;
      const internalNotes = puedeEditarCotizacionWeb(cargada.acceso) ? req.body.internalNotes : undefined;

      // Puede venir vacío si quien cotiza sacó todo lo del cliente y sumó otros
      // productos; que quede al menos uno se revisa más abajo, con los sumados.
      if (!Array.isArray(items)) {
        return res.status(400).json({ message: 'Debe incluir al menos un item con precio' });
      }

      const invalid = items.find(
        (i: any) => !i.sku || typeof i.unitPrice !== 'number' || i.unitPrice < 0
      );
      if (invalid) {
        return res.status(400).json({ message: 'Items inválidos: sku y unitPrice son requeridos' });
      }

      const cleanShipping = Array.isArray(shippingItems)
        ? shippingItems
            .map((s: any) => ({
              sku: s?.sku ? String(s.sku) : undefined,
              productName: String(s?.productName || '').trim(),
              quantity: Number(s?.quantity) || 0,
              unitPrice: Number(s?.unitPrice) || 0,
              format: s?.format ? String(s.format) : undefined,
            }))
            .filter(s => s.productName && s.quantity > 0)
        : [];

      // Productos que suma quien cotiza. Sin la lista (pantallas viejas) quedan
      // los que ya estaban sumados; con la lista, la lista manda.
      const extraItems = Array.isArray(req.body.extraItems)
        ? req.body.extraItems
            .map((e: any) => ({
              sku: String(e?.sku || '').trim(),
              productName: String(e?.productName || '').trim(),
              format: e?.format ? String(e.format) : undefined,
              imageUrl: e?.imageUrl ? String(e.imageUrl) : undefined,
              quantity: Number(e?.quantity) || 0,
              unitPrice: Number(e?.unitPrice),
              priceListCode: e?.priceListCode ? String(e.priceListCode) : undefined,
            }))
            .filter((e: any) => e.sku && e.quantity > 0)
        : undefined;
      if (extraItems?.some((e: any) => !Number.isFinite(e.unitPrice) || e.unitPrice < 0)) {
        return res.status(400).json({ message: 'Cada producto agregado necesita un precio' });
      }

      // Lo que pidió el cliente y quien cotiza sacó (el cliente se equivocó).
      const removedItems = Array.isArray(req.body.removedItems)
        ? req.body.removedItems
            .map((r: any) => ({
              sku: String(r?.sku || '').trim(),
              color: r?.color ? String(r.color) : undefined,
              format: r?.format ? String(r.format) : undefined,
            }))
            .filter((r: any) => r.sku)
        : [];
      if (items.length === 0 && !(extraItems && extraItems.length > 0)) {
        return res.status(400).json({ message: 'La cotización tiene que quedar con al menos un producto' });
      }

      const updated = await updateQuoteRequestPricing(id, items, {
        userId: req.user?.id ? String(req.user.id) : null,
        internalNotes,
        validDays: typeof validDays === 'number' ? validDays : undefined,
        shippingItems: cleanShipping,
        extraItems,
        removedItems,
      });

      if (!updated) {
        return res.status(404).json({ message: 'Solicitud no encontrada' });
      }

      // Los colores personalizados que acaban de recibir precio se materializan
      // como variante privada del producto y se le avisa al cliente. Nunca puede
      // tumbar el PATCH: la cotización ya quedó guardada con sus precios.
      try {
        await publishPricedCustomColors(updated);
      } catch (ccErr) {
        console.warn('[B2C] custom color publish failed:', ccErr);
      }

      res.json(updated);
    } catch (error: any) {
      console.error('[B2C] Error assigning pricing:', error);
      const detail = error?.message || String(error);
      res.status(500).json({ message: `Error al asignar precios: ${detail}` });
    }
  });

  /**
   * GET /api/b2c/quote-requests/:id/vendedores — Vendedores asignables a la
   * cotización (los del segmento). Solo para quien puede asignar.
   */
  app.get('/api/b2c/quote-requests/:id/vendedores', requireAuth, requireAdminOrSupervisorCotWeb, async (req: any, res: any) => {
    try {
      const cargada = await cargarCotizacionVisible(req, res);
      if (!cargada) return;
      if (!puedeAsignarCotizacionWeb(cargada.acceso, cargada.request.segmento)) {
        return res.status(403).json({ message: 'Solo el administrador asigna vendedor en este segmento' });
      }
      const vendedores = await vendedoresAsignables(cargada.acceso, req.user, cargada.request.segmento);
      res.json({ vendedores: vendedores.map(v => ({ id: v.id, nombre: v.nombre, role: v.role })) });
    } catch (error: any) {
      console.error('[B2C] Error listing salespeople for quote:', error);
      res.status(500).json({ message: 'Error al cargar vendedores' });
    }
  });

  /**
   * PATCH /api/b2c/quote-requests/:id/asignar — Asigna el vendedor: la
   * cotización pasa a "Asignado", el lead del CRM queda a su nombre y le llega
   * un correo.
   */
  app.patch('/api/b2c/quote-requests/:id/asignar', requireAuth, requireAdminOrSupervisorCotWeb, async (req: any, res: any) => {
    try {
      const cargada = await cargarCotizacionVisible(req, res);
      if (!cargada) return;
      const { request, acceso } = cargada;
      if (!puedeAsignarCotizacionWeb(acceso, request.segmento)) {
        return res.status(403).json({ message: 'Solo el administrador asigna vendedor en este segmento' });
      }
      const vendedorId = String(req.body?.vendedorId || '');
      const vendedor = (await vendedoresAsignables(acceso, req.user, request.segmento)).find(v => v.id === vendedorId);
      if (!vendedor) {
        return res.status(400).json({ message: 'El vendedor no corresponde al segmento de la cotización' });
      }
      const updated = await asignarVendedorCotizacionWeb(request, vendedor, req.user);
      res.json({ ...updated, assignedToName: vendedor.nombre });
    } catch (error: any) {
      console.error('[B2C] Error assigning salesperson:', error);
      res.status(500).json({ message: `Error al asignar vendedor: ${error?.message || error}` });
    }
  });

  /**
   * GET /api/b2c/quote-requests/:id/pdf — Printable HTML (browser → PDF)
   */
  app.get('/api/b2c/quote-requests/:id/pdf', requireAuth, requireAdminOrSupervisorCotWeb, async (req: any, res: any) => {
    try {
      const cargada = await cargarCotizacionVisible(req, res, { html: true });
      if (!cargada) return;
      const { request } = cargada;

      const items = (request.items as QuoteRequestItem[]) || [];
      const hasPricing = items.some(i => typeof i.unitPrice === 'number' && i.unitPrice > 0);
      if (!hasPricing) {
        return res
          .status(400)
          .send('La solicitud aún no tiene precios asignados. Asigna precios antes de generar el PDF.');
      }

      const [config] = await db.select().from(storeConfig).limit(1);

      const { pago, marca } = await estiloPdfDeCotizacion(request);
      const html = renderQuoteRequestPdfHtml(request, {
        logoUrl: config?.logoUrl || '/panoramica-logo.png',
        pago,
        marca,
      });

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    } catch (error: any) {
      console.error('[B2C] Error rendering quote PDF:', error);
      const detail = error?.message || String(error);
      res.status(500).send(`Error al generar el PDF: ${detail}`);
    }
  });

  // ═══════════════════════════════════════════════
  // ADMIN: Price lists for quote pricing modal
  // ═══════════════════════════════════════════════

  /**
   * GET /api/b2c/admin/price-lists — List all available price lists
   * Returns: [{ code, name, type: 'base' | 'custom' | 'offer' }, ...]
   */
  app.get('/api/b2c/admin/price-lists', requireAuth, requireListasDePrecios, async (_req: any, res: any) => {
    try {
      const lists: Array<{ code: string; name: string; type: 'base' | 'custom' | 'offer' }> = [
        { code: 'LP01', name: 'Lista base (LP01)', type: 'base' },
        { code: 'OFERTA', name: 'Oferta', type: 'offer' },
      ];

      try {
        const result: any = await db.execute(sql`
          SELECT code, name, active
          FROM custom_price_lists
          WHERE code <> 'LP01'
          ORDER BY code
        `);
        const rows = (result as any).rows || result || [];
        for (const row of rows as any[]) {
          if (!row?.code) continue;
          if (row.active === false) continue;
          lists.push({
            code: row.code,
            name: row.name ? `${row.name} (${row.code})` : row.code,
            type: 'custom',
          });
        }
      } catch (err) {
        // Table may not exist yet — return base + offer only
        console.warn('[B2C] custom_price_lists not available, skipping custom lists');
      }

      res.json({ lists });
    } catch (error) {
      console.error('[B2C] Error fetching price lists:', error);
      res.status(500).json({ message: 'Error al obtener listas de precios' });
    }
  });

  /**
   * GET /api/b2c/admin/buscar-productos?q=… — Productos de la lista de precios
   * para sumar a una cotización web desde "Asignar precios". Cada palabra tiene
   * que aparecer en el código o en el nombre. Devuelve el precio de la LP01
   * solo como referencia: el precio que se cobra lo resuelve la lista elegida.
   */
  app.get('/api/b2c/admin/buscar-productos', requireAuth, requireAdminOrSupervisorCotWeb, async (req: any, res: any) => {
    try {
      const q = String(req.query.q || '').trim();
      const palabras = q.split(/\s+/).filter(p => p.length > 0).slice(0, 6);
      if (q.length < 2 || palabras.length === 0) return res.json({ productos: [] });

      const condiciones = sql.join(
        palabras.map(p => {
          const like = `%${p.replace(/[\\%_]/g, m => `\\${m}`)}%`;
          return sql`(pl.codigo ILIKE ${like} OR pl.producto ILIKE ${like})`;
        }),
        sql` AND `
      );
      const result: any = await db.execute(sql`
        SELECT pl.codigo AS sku,
               pl.producto AS nombre,
               pl.unidad AS formato,
               pl.lista AS precio,
               (SELECT ep.imagen_url FROM ecommerce_products ep
                 WHERE ep.price_list_id = pl.id AND ep.imagen_url IS NOT NULL
                 LIMIT 1) AS imagen
        FROM price_list pl
        WHERE ${condiciones}
        ORDER BY (UPPER(pl.codigo) = UPPER(${q})) DESC, pl.producto, pl.codigo
        LIMIT 25
      `);
      const rows = (result as any).rows || result || [];
      res.json({
        productos: (rows as any[]).map(r => ({
          sku: String(r.sku),
          nombre: String(r.nombre || r.sku),
          formato: r.formato ? String(r.formato) : null,
          precio: r.precio != null ? parseFloat(r.precio) : null,
          imagen: r.imagen ? String(r.imagen) : null,
        })),
      });
    } catch (error) {
      console.error('[B2C] Error buscando productos:', error);
      res.status(500).json({ message: 'Error al buscar productos' });
    }
  });

  /**
   * POST /api/b2c/admin/resolve-prices — Resolve unit prices for SKUs against a price list
   * Body: { listCode: string, skus: string[] }
   * Returns: { prices: Record<UPPER_SKU, number>, missing: string[] }
   */
  app.post('/api/b2c/admin/resolve-prices', requireAuth, requireListasDePrecios, async (req: any, res: any) => {
    try {
      const { listCode, skus } = req.body || {};
      if (!listCode || typeof listCode !== 'string') {
        return res.status(400).json({ message: 'listCode requerido' });
      }
      if (!Array.isArray(skus) || skus.length === 0) {
        return res.json({ prices: {}, missing: [] });
      }

      const upperSkus = Array.from(
        new Set(
          skus
            .map((s: any) => (s || '').toString().trim().toUpperCase())
            .filter(Boolean)
        )
      );
      if (upperSkus.length === 0) {
        return res.json({ prices: {}, missing: [] });
      }

      const code = listCode.trim().toUpperCase();
      const skuList = sql.join(upperSkus.map(s => sql`${s}`), sql`, `);
      const prices: Record<string, number> = {};

      let result: any;
      if (code === 'OFERTA') {
        result = await db.execute(sql`
          SELECT UPPER(pl.codigo) AS codigo,
                 COALESCE(offers.precio, pl.offer_price) AS precio
          FROM price_list pl
          -- Lista genérica "OFERTA" (sin cliente): solo ofertas globales (all_clients).
          -- Las ofertas dirigidas a clientes específicos requieren contexto de cliente.
          LEFT JOIN price_list_offers offers ON UPPER(offers.codigo) = UPPER(pl.codigo) AND (offers.paused IS NULL OR offers.paused = false) AND offers.all_clients = true
          WHERE UPPER(pl.codigo) IN (${skuList})
        `);
      } else if (code === 'LP01' || code === '') {
        result = await db.execute(sql`
          SELECT UPPER(pl.codigo) AS codigo, pl.lista AS precio
          FROM price_list pl
          WHERE UPPER(pl.codigo) IN (${skuList})
        `);
      } else {
        result = await db.execute(sql`
          SELECT UPPER(pl.codigo) AS codigo,
                 COALESCE(cpli.precio, pl.lista) AS precio
          FROM price_list pl
          LEFT JOIN custom_price_list_items cpli
            ON UPPER(cpli.codigo) = UPPER(pl.codigo)
           AND cpli.list_code = ${code}
          WHERE UPPER(pl.codigo) IN (${skuList})
        `);
      }

      const rows = (result as any).rows || result || [];
      for (const row of rows as any[]) {
        if (!row?.codigo) continue;
        const p = row.precio != null ? parseFloat(row.precio) : NaN;
        if (!isNaN(p) && p > 0) prices[row.codigo] = Math.round(p);
      }

      const missing = upperSkus.filter(s => !(s in prices));
      res.json({ prices, missing, listCode: code });
    } catch (error) {
      console.error('[B2C] Error resolving prices:', error);
      res.status(500).json({ message: 'Error al resolver precios' });
    }
  });

  // ═══════════════════════════════════════════════
  // COLORES PERSONALIZADOS YA COTIZADOS
  // ═══════════════════════════════════════════════

  /**
   * GET /api/b2c/custom-color/:token — Variante privada del enlace del correo.
   *
   * Público a propósito: el visitante que pidió el color puede no tener cuenta.
   * El token de 128 bits es la credencial, y sólo expone ese color — no habilita
   * ver otras cotizaciones ni el resto del catálogo con precios.
   */
  app.get('/api/b2c/custom-color/:token', async (req: any, res: any) => {
    try {
      const variant = await getVariantByToken(String(req.params.token || ''));
      if (!variant) {
        return res.status(404).json({ message: 'Este color personalizado ya no está disponible' });
      }
      res.set('Cache-Control', 'no-store');
      res.json(variant);
    } catch (error) {
      console.error('[B2C] Error fetching custom color variant:', error);
      res.status(500).json({ message: 'Error al cargar el color personalizado' });
    }
  });

  /**
   * GET /api/b2c/my-custom-colors — Colores personalizados del cliente logueado,
   * para que la tienda los deje en el carrito sin tener que abrir el correo.
   */
  app.get('/api/b2c/my-custom-colors', requireAuth, async (req: any, res: any) => {
    try {
      const variants = await getVariantsForClient({
        email: req.user?.email ?? null,
        userId: req.user?.id ? String(req.user.id) : null,
      });
      res.set('Cache-Control', 'no-store');
      res.json({ variants });
    } catch (error) {
      console.error('[B2C] Error fetching client custom colors:', error);
      res.status(500).json({ message: 'Error al cargar tus colores personalizados' });
    }
  });

  console.log('[B2C] Public quotation routes registered (/api/b2c/*)');
}

/**
 * Publica los colores personalizados de una cotización recién valorizada:
 * crea/actualiza la variante privada y le manda al cliente el correo con el
 * enlace que se la deja en el carrito.
 *
 * Reasignar precio reutiliza el token existente, así que un correo viejo sigue
 * llevando al carrito — con el precio nuevo.
 */
async function publishPricedCustomColors(quote: any) {
  const items: QuoteRequestItem[] = (quote?.items as QuoteRequestItem[]) || [];
  const customItems = items.filter(
    it => it.itemType === 'custom_color' && Number(it.unitPrice) > 0,
  );
  if (customItems.length === 0) return;

  const clientEmail = String(quote.visitorEmail || '').trim();
  if (!clientEmail) {
    console.warn('[B2C] cotización sin email, no se publica el color personalizado');
    return;
  }

  const { sendAutoCustomerEmail } = await import('./notifications-helper');
  const { buildCustomColorPricedEmail } = await import('./email-templates');

  for (const item of customItems) {
    const variant = await upsertCustomColorVariant({
      quoteRequestId: String(quote.id),
      quoteNumber: quote.quoteNumber ?? null,
      clientEmail,
      clientName: quote.visitorName ?? null,
      item,
    });
    if (!variant) continue;

    const built = buildCustomColorPricedEmail({
      clientName: quote.visitorName || 'Hola',
      productName: item.productName || 'Producto',
      format: item.format ?? null,
      colorCode: variant.colorCode,
      colorBrand: variant.colorBrand,
      colorHex: variant.colorHex,
      colorNotes: variant.colorNotes,
      unitPrice: Number(variant.unitPrice) || 0,
      quantity: Number(variant.quantity) || 1,
      token: variant.token,
      quoteNumber: quote.quoteNumber ?? null,
    });

    await sendAutoCustomerEmail({
      notificationType: 'ecommerce_color_personalizado',
      to: clientEmail,
      subject: built.subject,
      html: built.html,
    });
  }
}
