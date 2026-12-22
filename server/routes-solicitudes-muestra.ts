/**
 * Solicitud de Muestra: el vendedor pide una muestra (producto, color o material
 * de exhibición) para un cliente que ya existe.
 *
 * Flujo (oct-2026):
 *  1. pendiente — la aprueba o la rechaza el supervisor de quien la pide (o el
 *     admin). Sin supervisor asignado, cualquier usuario con rol supervisor.
 *  2. en_curso — Franco (permiso "Muestras: NVV y cierre") crea la NVV y la
 *     registra acá; laboratorio y logística ("Muestras: preparar y conversar")
 *     la preparan. Todos conversan en el hilo con el vendedor y el supervisor.
 *     Cuando la muestra está hecha, laboratorio la marca "lista para retiro":
 *     dónde está y el día en que quedó lista; al vendedor le llega el aviso (nov-2026).
 *  3. cerrada — Franco o laboratorio la cierran cuando la muestra se entregó.
 *     Necesita la NVV. Si ya está lista para retiro y la NVV quedó facturada
 *     completa en Random, se cierra sola (dic-2026, ver cerrarMuestrasFacturadas).
 *     El admin puede reabrirla: vuelve a en_curso conservando la NVV (nov-2026).
 *
 * Quién ve qué:
 *  - quien pide ve las suyas; su supervisor, las de su equipo;
 *  - laboratorio y logística, todas las aprobadas (en curso y cerradas);
 *  - Administración y admin, todas.
 *
 * El correo nunca hace fallar la operación: lo que se guardó queda guardado.
 */
import type { Express } from 'express';
import { and, desc, eq, inArray, isNotNull, isNull, or, sql, type SQL } from 'drizzle-orm';
import { db } from './db';
import { requireAuth } from './auth';
import { requirePermission, userHasPermission } from './permissions';
import { emailService } from './services/email';
import { erp } from './obras-ventas';
import {
  emailLogs,
  emailNotificationSettings,
  insertSolicitudMuestraSchema,
  salespeopleUsers,
  solicitudesMuestra,
  solicitudMuestraMensajes,
  type ItemSolicitudMuestra,
  type SolicitudMuestra,
} from '../shared/schema';

/**
 * Destinatario fijo del aviso de muestra aprobada: Franco crea la NVV. Se puede
 * reemplazar desde Configuración → Correos con el tipo 'solicitud_muestra'.
 */
const CORREO_ADMINISTRACION = 'fparra@pinturaspanoramica.cl';

/** Quienes preparan la muestra y conversan en el hilo, además de los permisos. */
const ROLES_LABORATORIO = ['laboratorio'];
const ROLES_LOGISTICA = ['logistica_bodega', 'area_logistica'];

const TIPO_TEXTO: Record<string, string> = {
  producto: 'producto de línea',
  color: 'desarrollo',
  material: 'material de exhibición',
};

const nombreDe = (u: any): string =>
  u?.salespersonName || `${u?.firstName ?? ''} ${u?.lastName ?? ''}`.trim() || u?.email || 'Sin nombre';

const escapar = (v: unknown) =>
  String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// Quienes no participan en las muestras aunque su rol les dé todos los permisos
// (yoel paredes es admin, oct-2026): no las ven, no las aprueban ni las gestionan.
const FUERA_DE_MUESTRAS = new Set(['yparedes@pinturaspanoramica.cl']);
const fueraDeMuestras = (u: any) => FUERA_DE_MUESTRAS.has(String(u?.email ?? '').trim().toLowerCase());

const gestiona = async (u: any) => !fueraDeMuestras(u) && (await userHasPermission(u, 'solicitud_muestra.gestion'));
const veBandeja = async (u: any) =>
  !fueraDeMuestras(u) && ((await gestiona(u)) || (await userHasPermission(u, 'solicitud_muestra.bandeja')));
/**
 * Laboratorio deja la muestra lista para retiro y la cierra cuando se entregó
 * (pedido del usuario, nov-2026), igual que Administración. Va por rol y no por
 * un permiso nuevo: los permisos de cada rol están guardados y uno nuevo no le
 * llegaría a nadie hasta activarlo a mano.
 */
const preparaMuestras = async (u: any) =>
  !fueraDeMuestras(u) && (ROLES_LABORATORIO.includes(u?.role) || (await gestiona(u)));

/** Base de los enlaces de los correos: la del despliegue o la del propio request. */
function urlBase(req: any): string {
  const origen = (req.headers?.origin as string | undefined) || '';
  return (process.env.PUBLIC_APP_URL || process.env.APP_URL || origen || '').replace(/\/+$/, '');
}

const enlace = (req: any, id: string) => `${urlBase(req)}/solicitud-muestra?id=${id}`;

/** Supervisor de quien pide, del maestro de usuarios (cualquier rol puede tener). */
async function supervisorDe(usuarioId: string): Promise<string | null> {
  const [fila] = await db
    .select({ supervisorId: salespeopleUsers.supervisorId })
    .from(salespeopleUsers)
    .where(eq(salespeopleUsers.id, usuarioId));
  return fila?.supervisorId ?? null;
}

// Quien no aprueba a su supervisor del maestro sino a otra persona: las muestras
// de Patricio Ghisellini (supervisor) las aprueba Paolo Chaparro (oct-2026).
const APROBADOR_ESPECIAL: Record<string, string> = {
  'pghisellini@pinturaspanoramica.cl': 'pandreschaparro@pinturaspanoramica.cl',
};

/** Quien aprueba las muestras de este usuario: el aprobador especial o su supervisor. */
async function aprobadorDe(usuario: any): Promise<string | null> {
  const especial = APROBADOR_ESPECIAL[String(usuario?.email ?? '').trim().toLowerCase()];
  if (especial) {
    const [fila] = await db
      .select({ id: salespeopleUsers.id })
      .from(salespeopleUsers)
      .where(and(eq(salespeopleUsers.email, especial), eq(salespeopleUsers.isActive, true)));
    if (fila) return fila.id;
  }
  return supervisorDe(usuario.id);
}

async function correosDe(ids: (string | null | undefined)[]): Promise<string[]> {
  const limpios = ids.filter((id): id is string => !!id);
  if (limpios.length === 0) return [];
  const filas = await db
    .select({ email: salespeopleUsers.email })
    .from(salespeopleUsers)
    .where(inArray(salespeopleUsers.id, limpios));
  return filas.map((f) => f.email).filter((e): e is string => !!e);
}

async function correosDeRoles(roles: string[]): Promise<string[]> {
  const filas = await db
    .select({ email: salespeopleUsers.email })
    .from(salespeopleUsers)
    .where(and(inArray(salespeopleUsers.role, roles), eq(salespeopleUsers.isActive, true)));
  return filas.map((f) => f.email).filter((e): e is string => !!e);
}

/** Administración: lo configurado en Configuración → Correos, o Franco. */
async function correosAdministracion(): Promise<string[]> {
  try {
    const [config] = await db
      .select()
      .from(emailNotificationSettings)
      .where(eq(emailNotificationSettings.notificationType, 'solicitud_muestra'));
    if (config && config.enabled !== false) {
      const lista = (config.recipients ?? '').split(/[,;\n\r]+/).map((s) => s.trim()).filter(Boolean);
      if (lista.length > 0) return lista;
    }
  } catch (error: any) {
    console.error('[muestras] no se pudo leer la configuración de correos:', error.message);
  }
  return [CORREO_ADMINISTRACION];
}

const itemsDe = (s: SolicitudMuestra): ItemSolicitudMuestra[] =>
  Array.isArray(s.items) ? (s.items as ItemSolicitudMuestra[]) : [];

/** '2026-11-13' → '13-11-2026', como se leen las fechas en el resto del módulo. */
const fechaTexto = (iso: string) => {
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return a && m && d ? `${d}-${m}-${a}` : String(iso);
};

/** Hoy en Chile, en 'AAAA-MM-DD'. */
const hoyChile = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });

function fichaHtml(s: SolicitudMuestra): string {
  const fila = (label: string, valor: unknown) =>
    valor === null || valor === undefined || valor === ''
      ? ''
      : `<tr><td style="padding:4px 12px 4px 0;color:#64748b;font-size:13px">${label}</td>
           <td style="padding:4px 0;color:#0f172a;font-size:13px;font-weight:600">${escapar(valor)}</td></tr>`;
  const items = itemsDe(s)
    .map(
      (i) =>
        `<li style="font-size:13px;color:#0f172a;margin:2px 0"><strong>${i.cantidad ? `${i.cantidad} × ` : ''}${escapar(i.formato)}</strong> · ${escapar(i.producto)}${i.sku ? ` (${escapar(i.sku)})` : ''}${
          i.color ? ` · ${escapar(i.color)}` : ''
        }</li>`,
    )
    .join('');
  return `
    <table style="border-collapse:collapse;margin:12px 0 4px">
      ${fila('Tipo de muestra', TIPO_TEXTO[s.tipo] ?? s.tipo)}
      ${fila('Cliente', [s.clienteNombre, s.clienteRut].filter(Boolean).join(' · '))}
      ${fila(s.tipo === 'material' ? 'Sucursal' : 'Obra / Sucursal', s.obra)}
      ${fila('Motivo', s.motivo)}
      ${fila('Pedida por', s.solicitanteNombre)}
      ${fila('NVV', s.nvvNumero)}
      ${fila('Dónde retirarla', s.listaUbicacion)}
      ${fila('Lista el', s.listaFecha ? fechaTexto(s.listaFecha) : null)}
    </table>
    ${items ? `<ul style="margin:4px 0 12px;padding-left:18px">${items}</ul>` : ''}`;
}

const boton = (url: string, texto: string) =>
  url
    ? `<p style="margin:16px 0"><a href="${url}" style="background:#fd6301;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px">${texto}</a></p>`
    : '';

/**
 * Deja el aviso en email_logs (tipo 'solicitud_muestra'), como los correos de
 * cotizaciones: así se ve si salió, si falló y por qué. Antes de nov-2026 los
 * avisos de muestras no se anotaban y no había cómo saber si habían salido.
 * Si la anotación falla, el aviso no se entera.
 */
async function anotarCorreo(fila: { to: string[]; cc: string[]; subject: string; ok: boolean; error?: string }) {
  try {
    const recipient = [fila.to.join(', ') || '(nadie)', fila.cc.join(', ')].filter(Boolean).join(' | ');
    await db.insert(emailLogs).values({
      recipient,
      subject: fila.subject.slice(0, 250),
      notificationType: 'solicitud_muestra',
      status: fila.ok ? 'sent' : 'failed',
      errorMessage: fila.ok ? null : (fila.error || 'No se pudo enviar').slice(0, 1000),
      sentAt: fila.ok ? new Date() : null,
    });
  } catch (error: any) {
    console.error('[muestras] no se pudo anotar el aviso:', error?.message);
  }
}

/** Manda un correo sin frenar nada: si falla, queda en el log y en email_logs. */
function enviar(opciones: { to: string[]; cc?: string[]; excluir?: string[]; subject: string; html: string }) {
  const fuera = new Set((opciones.excluir ?? []).map((e) => e.toLowerCase()));
  const to = Array.from(new Set(opciones.to)).filter((e) => !fuera.has(e.toLowerCase()));
  const cc = Array.from(new Set(opciones.cc ?? [])).filter((e) => !to.includes(e) && !fuera.has(e.toLowerCase()));
  if (to.length === 0) {
    console.warn('[muestras] aviso sin destinatarios:', opciones.subject);
    void anotarCorreo({ to, cc, subject: opciones.subject, ok: false, error: 'Sin destinatarios: nadie con correo a quien avisar' });
    return;
  }
  emailService
    .sendEmail({ to: to.join(', '), cc: cc.length ? cc.join(', ') : undefined, subject: opciones.subject, html: opciones.html })
    .then((ok) =>
      anotarCorreo({ to, cc, subject: opciones.subject, ok: ok !== false, error: 'El servicio de correo no lo aceptó' }),
    )
    .catch((error: any) => {
      console.error('[muestras] no se pudo enviar el aviso:', error?.message);
      return anotarCorreo({ to, cc, subject: opciones.subject, ok: false, error: error?.message });
    });
}

const asunto = (s: SolicitudMuestra, que: string) => `${que} · muestra #${s.numero} · ${s.clienteNombre}`;

/**
 * Planificación ve las solicitudes de todos los vendedores, pero de mirón:
 * no aprueba (ver `puedeAprobar`) ni escribe en las ajenas.
 */
const esObservador = (u: any) => u?.role === 'planificacion';
const esAjena = (u: any, s: SolicitudMuestra) => s.solicitanteId !== u.id && s.supervisorId !== u.id;

/** Lo que el usuario puede ver. `undefined` = todo. */
async function alcance(usuario: any): Promise<SQL | undefined> {
  if (await gestiona(usuario)) return undefined;
  if (esObservador(usuario)) return undefined;
  const condiciones: SQL[] = [
    eq(solicitudesMuestra.solicitanteId, usuario.id),
    eq(solicitudesMuestra.supervisorId, usuario.id),
  ];
  // Sin supervisor asignado, la aprueba cualquier supervisor: tiene que verla.
  if (usuario.role === 'supervisor') condiciones.push(isNull(solicitudesMuestra.supervisorId));
  if (await veBandeja(usuario)) condiciones.push(inArray(solicitudesMuestra.estado, ['en_curso', 'cerrada']));
  return or(...condiciones);
}

/**
 * Quien la pidió la completa o corrige mientras espera la aprobación (pedido del
 * usuario, nov-2026). Después ya no: el supervisor aprobó lo que había, y lo
 * que falte se dice en el hilo.
 */
const puedeEditar = (usuario: any, s: SolicitudMuestra) =>
  s.estado === 'pendiente' && s.solicitanteId === usuario?.id;

function puedeAprobar(usuario: any, s: SolicitudMuestra): boolean {
  if (s.estado !== 'pendiente' || fueraDeMuestras(usuario)) return false;
  if (usuario.role === 'admin') return true;
  if (s.supervisorId) return s.supervisorId === usuario.id;
  return usuario.role === 'supervisor';
}

/**
 * El admin devuelve a "en curso" una muestra que se cerró (entregada) por error
 * o antes de tiempo (pedido del usuario, nov-2026). La NVV se conserva; se
 * borra solo el cierre. Las rechazadas no se reabren por aquí.
 */
const puedeReabrir = (usuario: any, s: SolicitudMuestra) =>
  s.estado === 'cerrada' && usuario?.role === 'admin' && !fueraDeMuestras(usuario);

/** Cómo aparece el autor en el hilo, según su papel en ESTA solicitud. */
async function rolEnHilo(usuario: any, s: SolicitudMuestra): Promise<string> {
  if (s.solicitanteId === usuario.id) return 'Solicitante';
  if (s.supervisorId === usuario.id || (!s.supervisorId && usuario.role === 'supervisor')) return 'Supervisor';
  if (ROLES_LABORATORIO.includes(usuario.role)) return 'Laboratorio';
  if (ROLES_LOGISTICA.includes(usuario.role)) return 'Logística';
  if (await gestiona(usuario)) return 'Administración';
  return 'Panorámica';
}

async function buscar(usuario: any, id: string): Promise<SolicitudMuestra | null> {
  const filtro = await alcance(usuario);
  const [s] = await db
    .select()
    .from(solicitudesMuestra)
    .where(filtro ? and(eq(solicitudesMuestra.id, id), filtro) : eq(solicitudesMuestra.id, id));
  return s ?? null;
}

async function registrarEvento(
  s: SolicitudMuestra,
  usuario: any,
  evento: string | null,
  texto: string | null,
  adjunto?: { url?: string | null; nombre?: string | null },
) {
  await db.insert(solicitudMuestraMensajes).values({
    solicitudId: s.id,
    autorId: usuario?.id ?? null,
    autorNombre: nombreDe(usuario),
    autorRol: await rolEnHilo(usuario, s),
    texto,
    evento,
    adjuntoUrl: adjunto?.url ?? null,
    adjuntoNombre: adjunto?.nombre ?? null,
  });
  await db
    .update(solicitudesMuestra)
    .set({ ultimoMovimientoAt: sql`now()`, updatedAt: sql`now()` })
    .where(eq(solicitudesMuestra.id, s.id));
}

/** Todos los que participan de una muestra aprobada, para avisarles de un mensaje. */
async function participantes(s: SolicitudMuestra): Promise<string[]> {
  const autores = await db
    .selectDistinct({ id: solicitudMuestraMensajes.autorId })
    .from(solicitudMuestraMensajes)
    .where(eq(solicitudMuestraMensajes.solicitudId, s.id));
  const correos = await correosDe([s.solicitanteId, s.supervisorId, ...autores.map((a) => a.id)]);
  if (s.estado === 'en_curso') {
    correos.push(...(await correosAdministracion()));
    correos.push(...(await correosDeRoles([...ROLES_LABORATORIO, ...ROLES_LOGISTICA])));
  }
  return Array.from(new Set(correos));
}

// ── Cierre automático: lista para retiro y ya facturada ────────────────────

/**
 * Número de la NVV como está en Random. En la solicitud se escribe a mano
 * ("0000431224", "NVV 431036 RENACER", "NVV #990.", "CON0000989"): los largos
 * son de la serie normal y los de hasta 4 dígitos, de la serie CON.
 * Si no se entiende o hay más de uno, null: esa muestra se cierra a mano.
 */
export function numeroNvvRandom(texto: string | null | undefined): string | null {
  const t = String(texto ?? '').toUpperCase();
  if (/FCV|GDV|BLV/.test(t)) return null; // anotaron otro documento, no la NVV
  const numeros = (t.match(/\d+/g) ?? []).map((n) => n.replace(/^0+/, '')).filter(Boolean);
  const serieCon = /CON\s*#?\s*\d/.test(t);
  const largos = numeros.filter((n) => n.length >= 5 && n.length <= 10);
  if (!serieCon && largos.length > 0) return largos.length === 1 ? largos[0].padStart(10, '0') : null;
  return numeros.length === 1 && numeros[0].length <= 7 ? `CON${numeros[0].padStart(7, '0')}` : null;
}

/** El RUT puede venir con o sin dígito verificador, en la solicitud y en Random. */
function mismoRut(a: unknown, b: unknown): boolean {
  const cuerpo = (v: unknown) => String(v ?? '').replace(/[.\s]/g, '').split('-')[0].replace(/^0+/, '');
  return !!cuerpo(a) && cuerpo(a) === cuerpo(b);
}

/**
 * Las facturas de una NVV, solo si está facturada COMPLETA y es de ese cliente;
 * si no, null. Solo lee Random. Sigue cada línea por IDRST (NVV → guía →
 * factura, o NVV → factura); las notas de crédito restan.
 */
async function facturasDeNvv(nudo: string, rut: string | null): Promise<string[] | null> {
  const pool = await erp();
  const nvv = await pool.request().input('nudo', nudo).query(`
    SELECT d.IDMAEDDO AS ID, n.RTEN,
           COALESCE(d.CAPRCO2, 0) - COALESCE(d.CAPRNC2, 0) AS CANTIDAD
    FROM dbo.MAEEDO e
    JOIN dbo.MAEDDO d ON d.IDMAEEDO = e.IDMAEEDO
    OUTER APPLY (SELECT TOP 1 m.RTEN FROM dbo.MAEEN m WHERE m.KOEN = e.ENDO) n
    WHERE e.EMPRESA = '01' AND e.TIDO = 'NVV' AND e.NUDO = @nudo
  `);
  const lineas = nvv.recordset;
  if (lineas.length === 0 || !lineas.every((l: any) => mismoRut(l.RTEN, rut))) return null;

  const facturado = new Map<number, number>();
  const facturas = new Set<string>();
  const raizDe = new Map<number, number>(lineas.map((l: any) => [Number(l.ID), Number(l.ID)]));
  let nivel = Array.from(raizDe.keys());
  for (let salto = 0; salto < 6 && nivel.length > 0; salto++) {
    const hijas = await pool.request().query(`
      SELECT d.IDMAEDDO AS ID, d.IDRST AS ORIGEN, e.TIDO, e.NUDO, COALESCE(d.CAPRCO2, 0) AS CANTIDAD
      FROM dbo.MAEDDO d
      JOIN dbo.MAEEDO e ON e.IDMAEEDO = d.IDMAEEDO
      WHERE d.IDRST IN (${nivel.join(',')})
        AND (d.ARCHIRST IS NULL OR LTRIM(RTRIM(d.ARCHIRST)) IN ('', 'MAEDDO'))
    `);
    nivel = [];
    for (const h of hijas.recordset) {
      const id = Number(h.ID);
      if (raizDe.has(id)) continue;
      const raiz = raizDe.get(Number(h.ORIGEN))!;
      raizDe.set(id, raiz);
      nivel.push(id);
      const tido = String(h.TIDO ?? '').trim();
      const signo = tido === 'FCV' || tido === 'BLV' ? 1 : tido === 'NCV' ? -1 : 0;
      if (signo) facturado.set(raiz, (facturado.get(raiz) ?? 0) + signo * Number(h.CANTIDAD));
      if (signo > 0) facturas.add(`${tido} ${String(h.NUDO).trim().replace(/^0+/, '')}`);
    }
  }
  const completa = lineas.every((l: any) => (facturado.get(Number(l.ID)) ?? 0) >= Number(l.CANTIDAD) - 0.001);
  return completa && facturas.size > 0 ? Array.from(facturas) : null;
}

/**
 * Muestras en curso, listas para retiro y ya facturadas. Solo lee. Las que un
 * admin reabrió quedan fuera: si no, se volverían a cerrar solas.
 */
export async function muestrasPorCerrar(): Promise<{ solicitud: SolicitudMuestra; facturas: string[] }[]> {
  const candidatas = await db
    .select()
    .from(solicitudesMuestra)
    .where(
      and(
        eq(solicitudesMuestra.estado, 'en_curso'),
        isNotNull(solicitudesMuestra.listaRegistradaAt),
        isNotNull(solicitudesMuestra.nvvNumero),
        sql`NOT EXISTS (SELECT 1 FROM solicitud_muestra_mensajes m WHERE m.solicitud_id = ${solicitudesMuestra.id} AND m.evento = 'reabierta')`,
      ),
    );
  const resultado: { solicitud: SolicitudMuestra; facturas: string[] }[] = [];
  for (const s of candidatas) {
    const nudo = numeroNvvRandom(s.nvvNumero);
    const facturas = nudo ? await facturasDeNvv(nudo, s.clienteRut) : null;
    if (facturas) resultado.push({ solicitud: s, facturas });
  }
  return resultado;
}

/** Cierra las muestras listas para retiro cuya NVV ya se facturó (pedido del usuario, dic-2026). */
export async function cerrarMuestrasFacturadas(): Promise<number> {
  let cerradas = 0;
  for (const { solicitud: s, facturas } of await muestrasPorCerrar()) {
    const detalle = facturas.join(', ');
    // Todo o nada, y solo si sigue en curso con la misma NVV: alguien pudo tocarla recién.
    const actualizada = await db.transaction(async (tx) => {
      const [fila] = await tx
        .update(solicitudesMuestra)
        .set({
          estado: 'cerrada',
          cerradaPorId: null,
          cerradaPorNombre: 'Cierre automático',
          cerradaAt: sql`now()`,
          ultimoMovimientoAt: sql`now()`,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(solicitudesMuestra.id, s.id),
            eq(solicitudesMuestra.estado, 'en_curso'),
            eq(solicitudesMuestra.nvvNumero, s.nvvNumero!),
          ),
        )
        .returning();
      if (!fila) return null;
      await tx.insert(solicitudMuestraMensajes).values({
        solicitudId: s.id,
        autorId: null,
        autorNombre: 'El sistema',
        autorRol: 'Panorámica',
        evento: 'cerrada_facturada',
        texto: `Facturada: ${detalle}`,
      });
      return fila;
    });
    if (!actualizada) continue;
    cerradas++;

    const base = (process.env.PUBLIC_APP_URL || process.env.APP_URL || 'https://ai.pinturaspanoramica.cl').replace(/\/+$/, '');
    enviar({
      to: await correosDe([s.solicitanteId]),
      cc: await correosDe([s.supervisorId]),
      subject: asunto(actualizada, 'Facturada y cerrada'),
      html: `
        <p style="font-size:15px;color:#0f172a">La muestra #${actualizada.numero} para ${escapar(actualizada.clienteNombre)}
          ya está <strong style="color:#047857">facturada</strong> (${escapar(detalle)}) y se cerró automáticamente.</p>
        <p style="font-size:14px;color:#0f172a">Si todavía no la retiras, está en: <strong>${escapar(actualizada.listaUbicacion)}</strong>.</p>
        ${boton(`${base}/solicitud-muestra?id=${s.id}`, 'Ver la solicitud')}`,
    });
  }
  return cerradas;
}

export function registerSolicitudesMuestraRoutes(app: Express) {
  // ── Listado ──────────────────────────────────────────────────────────────
  app.get('/api/solicitudes-muestra', requireAuth, async (req: any, res) => {
    try {
      const usuario = req.user;
      if (!(await userHasPermission(usuario, 'solicitud_muestra')) && !(await veBandeja(usuario))) {
        return res.status(403).json({ message: 'Acceso denegado. No tienes habilitado este módulo.' });
      }
      const filtro = await alcance(usuario);
      const filas = await db
        .select({
          solicitud: solicitudesMuestra,
          mensajes: sql<number>`(SELECT count(*)::int FROM solicitud_muestra_mensajes m WHERE m.solicitud_id = ${solicitudesMuestra.id} AND m.evento IS NULL)`,
        })
        .from(solicitudesMuestra)
        .where(filtro)
        .orderBy(desc(solicitudesMuestra.ultimoMovimientoAt))
        .limit(500);

      res.json(filas.map(({ solicitud: s, mensajes }) => ({ ...s, mensajes, puedeAprobar: puedeAprobar(usuario, s) })));
    } catch (error: any) {
      console.error('[muestras] no se pudo listar:', error.message);
      res.status(500).json({ message: 'No se pudieron cargar las solicitudes' });
    }
  });

  // ── Detalle ──────────────────────────────────────────────────────────────
  app.get('/api/solicitudes-muestra/:id', requireAuth, async (req: any, res) => {
    try {
      const s = await buscar(req.user, req.params.id);
      if (!s) return res.status(404).json({ message: 'Solicitud no encontrada' });
      const mensajes = await db
        .select()
        .from(solicitudMuestraMensajes)
        .where(eq(solicitudMuestraMensajes.solicitudId, s.id))
        .orderBy(solicitudMuestraMensajes.createdAt);
      res.json({
        ...s,
        mensajes,
        puedeAprobar: puedeAprobar(req.user, s),
        puedeEditar: puedeEditar(req.user, s),
        puedeGestionar: s.estado === 'en_curso' && (await gestiona(req.user)),
        puedePreparar: s.estado === 'en_curso' && (await preparaMuestras(req.user)),
        puedeReabrir: puedeReabrir(req.user, s),
      });
    } catch (error: any) {
      console.error('[muestras] no se pudo leer la solicitud:', error.message);
      res.status(500).json({ message: 'No se pudo cargar la solicitud' });
    }
  });

  // ── Crear ────────────────────────────────────────────────────────────────
  app.post('/api/solicitudes-muestra', requireAuth, requirePermission('solicitud_muestra'), async (req: any, res) => {
    try {
      const parsed = insertSolicitudMuestraSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          message: parsed.error.errors[0]?.message || 'Datos de la solicitud inválidos',
          errors: parsed.error.errors,
        });
      }
      const usuario = req.user;
      const d = parsed.data;
      const [nueva] = await db
        .insert(solicitudesMuestra)
        .values({
          ...d,
          clienteRut: d.clienteRut || null,
          obra: d.obra || null,
          motivo: d.motivo || null,
          items: d.items.map((i) => ({
            producto: i.producto,
            sku: i.sku || null,
            color: i.color || null,
            formato: i.formato,
            cantidad: d.tipo === 'material' ? null : i.cantidad ?? null,
          })),
          estado: 'pendiente',
          solicitanteId: usuario.id,
          solicitanteNombre: nombreDe(usuario),
          supervisorId: await aprobadorDe(usuario),
        })
        .returning();
      await registrarEvento(nueva, usuario, 'creada', null);

      // El aviso va a quien la aprueba: su supervisor o, si no tiene, los supervisores.
      const aprobadores = nueva.supervisorId ? await correosDe([nueva.supervisorId]) : await correosDeRoles(['supervisor']);
      enviar({
        to: aprobadores,
        cc: await correosDe([usuario.id]),
        subject: asunto(nueva, 'Aprobar'),
        html: `
          <p style="font-size:15px;color:#0f172a"><strong>${escapar(nueva.solicitanteNombre)}</strong> pide una muestra de
            <strong>${TIPO_TEXTO[nueva.tipo]}</strong> para <strong>${escapar(nueva.clienteNombre)}</strong>.
            Necesita tu aprobación.</p>
          ${fichaHtml(nueva)}
          ${boton(enlace(req, nueva.id), 'Aprobar o rechazar')}`,
      });

      const [aprobador] = nueva.supervisorId
        ? await db.select({ nombre: salespeopleUsers.salespersonName }).from(salespeopleUsers).where(eq(salespeopleUsers.id, nueva.supervisorId))
        : [];
      res.status(201).json({ ...nueva, aprobadorNombre: aprobador?.nombre ?? null });
    } catch (error: any) {
      console.error('[muestras] no se pudo crear la solicitud:', error);
      res.status(500).json({ message: 'No se pudo enviar la solicitud' });
    }
  });

  // ── Solicitante: completar o corregir antes de la aprobación ─────────────
  app.patch('/api/solicitudes-muestra/:id/datos', requireAuth, async (req: any, res) => {
    try {
      const s = await buscar(req.user, req.params.id);
      if (!s) return res.status(404).json({ message: 'Solicitud no encontrada' });
      if (!puedeEditar(req.user, s)) {
        return res.status(s.solicitanteId === req.user.id ? 409 : 403).json({
          message:
            s.solicitanteId === req.user.id
              ? 'La solicitud ya no está pendiente: lo que falte, escríbelo en la conversación.'
              : 'Solo quien pidió la muestra puede editarla.',
        });
      }
      const parsed = insertSolicitudMuestraSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          message: parsed.error.errors[0]?.message || 'Datos de la solicitud inválidos',
          errors: parsed.error.errors,
        });
      }
      const d = parsed.data;
      const [actualizada] = await db
        .update(solicitudesMuestra)
        .set({
          ...d,
          clienteRut: d.clienteRut || null,
          obra: d.obra || null,
          motivo: d.motivo || null,
          items: d.items.map((i) => ({
            producto: i.producto,
            sku: i.sku || null,
            color: i.color || null,
            formato: i.formato,
            cantidad: d.tipo === 'material' ? null : i.cantidad ?? null,
          })),
        })
        // Se vuelve a exigir aquí por si el supervisor la resolvió mientras tanto.
        .where(
          and(
            eq(solicitudesMuestra.id, s.id),
            eq(solicitudesMuestra.solicitanteId, req.user.id),
            eq(solicitudesMuestra.estado, 'pendiente'),
          ),
        )
        .returning();
      if (!actualizada) {
        return res.status(409).json({ message: 'La solicitud ya no está pendiente: lo que falte, escríbelo en la conversación.' });
      }
      await registrarEvento(actualizada, req.user, 'editada', null);

      // Quien la aprueba tiene que ver la versión corregida antes de decidir.
      const aprobadores = actualizada.supervisorId
        ? await correosDe([actualizada.supervisorId])
        : await correosDeRoles(['supervisor']);
      enviar({
        to: aprobadores,
        cc: await correosDe([req.user.id]),
        subject: asunto(actualizada, 'Actualizada'),
        html: `
          <p style="font-size:15px;color:#0f172a"><strong>${escapar(nombreDe(req.user))}</strong> actualizó la muestra
            #${actualizada.numero} para <strong>${escapar(actualizada.clienteNombre)}</strong>. Así quedó:</p>
          ${fichaHtml(actualizada)}
          ${boton(enlace(req, actualizada.id), 'Aprobar o rechazar')}`,
      });
      res.json(actualizada);
    } catch (error: any) {
      console.error('[muestras] no se pudo editar la solicitud:', error.message);
      res.status(500).json({ message: 'No se pudieron guardar los cambios' });
    }
  });

  // ── Supervisor: aprobar o rechazar ───────────────────────────────────────
  app.post('/api/solicitudes-muestra/:id/aprobacion', requireAuth, async (req: any, res) => {
    try {
      const aprobar = req.body?.aprobar === true;
      const motivo = String(req.body?.motivo ?? '').trim().slice(0, 4000);
      if (!aprobar && !motivo) {
        return res.status(400).json({ message: 'Indica el motivo del rechazo: es lo que lee quien la pidió.' });
      }
      const s = await buscar(req.user, req.params.id);
      if (!s) return res.status(404).json({ message: 'Solicitud no encontrada' });
      if (!puedeAprobar(req.user, s)) {
        return res.status(s.estado === 'pendiente' ? 403 : 409).json({
          message: s.estado === 'pendiente' ? 'La aprueba el supervisor de quien la pidió.' : 'La solicitud ya no está pendiente.',
        });
      }

      const [actualizada] = await db
        .update(solicitudesMuestra)
        .set({
          estado: aprobar ? 'en_curso' : 'rechazada',
          aprobadaPorId: req.user.id,
          aprobadaPorNombre: nombreDe(req.user),
          aprobadaAt: sql`now()`,
          motivoRechazo: aprobar ? null : motivo,
        })
        .where(and(eq(solicitudesMuestra.id, s.id), eq(solicitudesMuestra.estado, 'pendiente')))
        .returning();
      if (!actualizada) return res.status(409).json({ message: 'La solicitud ya no está pendiente.' });
      await registrarEvento(actualizada, req.user, aprobar ? 'aprobada' : 'rechazada', motivo || null);

      if (aprobar) {
        // Franco crea la NVV; laboratorio y logística la preparan.
        enviar({
          to: await correosAdministracion(),
          cc: [
            ...(await correosDe([s.solicitanteId, s.supervisorId])),
            ...(await correosDeRoles([...ROLES_LABORATORIO, ...ROLES_LOGISTICA])),
          ],
          subject: asunto(actualizada, 'Crear NVV'),
          html: `
            <p style="font-size:15px;color:#0f172a"><strong>${escapar(nombreDe(req.user))}</strong>
              <strong style="color:#047857">aprobó</strong> la muestra #${actualizada.numero}. Queda en curso: falta crear la NVV
              y preparar la muestra.</p>
            ${motivo ? `<p style="font-size:14px;color:#0f172a"><strong>Comentario:</strong> ${escapar(motivo)}</p>` : ''}
            ${fichaHtml(actualizada)}
            ${boton(enlace(req, s.id), 'Ver la solicitud')}`,
        });
      } else {
        enviar({
          to: await correosDe([s.solicitanteId]),
          subject: asunto(actualizada, 'Rechazada'),
          html: `
            <p style="font-size:15px;color:#0f172a"><strong>${escapar(nombreDe(req.user))}</strong>
              <strong style="color:#b91c1c">rechazó</strong> la muestra #${actualizada.numero} para ${escapar(actualizada.clienteNombre)}.</p>
            <p style="font-size:14px;color:#0f172a"><strong>Motivo:</strong> ${escapar(motivo)}</p>
            ${boton(enlace(req, s.id), 'Ver la solicitud')}`,
        });
      }
      res.json(actualizada);
    } catch (error: any) {
      console.error('[muestras] no se pudo aprobar/rechazar:', error.message);
      res.status(500).json({ message: 'No se pudo guardar la decisión' });
    }
  });

  // ── Administración: registrar la NVV ─────────────────────────────────────
  app.post(
    '/api/solicitudes-muestra/:id/nvv',
    requireAuth,
    requirePermission('solicitud_muestra.gestion'),
    async (req: any, res) => {
      try {
        const nvv = String(req.body?.nvv ?? '').trim().slice(0, 40);
        if (!nvv) return res.status(400).json({ message: 'Indica el número de la NVV.' });
        const s = await buscar(req.user, req.params.id);
        if (!s) return res.status(404).json({ message: 'Solicitud no encontrada' });
        if (s.estado !== 'en_curso') return res.status(409).json({ message: 'La NVV se registra con la muestra en curso.' });

        const [actualizada] = await db
          .update(solicitudesMuestra)
          .set({ nvvNumero: nvv, nvvRegistradaPorNombre: nombreDe(req.user), nvvRegistradaAt: sql`now()` })
          .where(eq(solicitudesMuestra.id, s.id))
          .returning();
        await registrarEvento(actualizada, req.user, 'nvv', `NVV ${nvv}`);
        res.json(actualizada);
      } catch (error: any) {
        console.error('[muestras] no se pudo registrar la NVV:', error.message);
        res.status(500).json({ message: 'No se pudo registrar la NVV' });
      }
    },
  );

  // ── Laboratorio: lista para retiro (dónde está y cuándo quedó lista) ─────
  // Se puede volver a marcar para corregir el lugar o la fecha mientras siga en curso.
  app.post('/api/solicitudes-muestra/:id/lista', requireAuth, async (req: any, res) => {
    try {
      if (!(await preparaMuestras(req.user))) {
        return res.status(403).json({ message: 'Solo laboratorio o Administración marcan una muestra como lista.' });
      }
      const ubicacion = String(req.body?.ubicacion ?? '').trim().slice(0, 300);
      const fecha = String(req.body?.fecha ?? '').trim();
      if (!ubicacion) return res.status(400).json({ message: 'Indica dónde queda la muestra para que la retiren.' });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(new Date(`${fecha}T12:00:00Z`).getTime())) {
        return res.status(400).json({ message: 'Indica la fecha en que quedó lista.' });
      }
      if (fecha > hoyChile()) return res.status(400).json({ message: 'La fecha en que quedó lista no puede ser futura.' });

      const s = await buscar(req.user, req.params.id);
      if (!s) return res.status(404).json({ message: 'Solicitud no encontrada' });
      if (s.estado !== 'en_curso') return res.status(409).json({ message: 'Solo se marca lista una muestra en curso.' });
      const correccion = !!s.listaRegistradaAt;

      const [actualizada] = await db
        .update(solicitudesMuestra)
        .set({
          listaUbicacion: ubicacion,
          listaFecha: fecha,
          listaPorId: req.user.id,
          listaPorNombre: nombreDe(req.user),
          listaRegistradaAt: sql`now()`,
        })
        .where(and(eq(solicitudesMuestra.id, s.id), eq(solicitudesMuestra.estado, 'en_curso')))
        .returning();
      if (!actualizada) return res.status(409).json({ message: 'Solo se marca lista una muestra en curso.' });
      await registrarEvento(actualizada, req.user, 'lista', `Lista el ${fechaTexto(fecha)} · retirarla en: ${ubicacion}`);

      enviar({
        to: await correosDe([s.solicitanteId]),
        cc: await correosDe([s.supervisorId]),
        subject: asunto(actualizada, correccion ? 'Cambió dónde retirarla' : 'Lista para retiro'),
        html: `
          <p style="font-size:15px;color:#0f172a">La muestra #${actualizada.numero} para ${escapar(actualizada.clienteNombre)}
            está <strong style="color:#047857">lista para retiro</strong> desde el ${escapar(fechaTexto(fecha))}.</p>
          <p style="font-size:15px;color:#0f172a"><strong>Dónde retirarla:</strong> ${escapar(ubicacion)}</p>
          ${fichaHtml(actualizada)}
          ${boton(enlace(req, s.id), 'Ver la solicitud')}`,
      });
      res.json(actualizada);
    } catch (error: any) {
      console.error('[muestras] no se pudo marcar lista:', error.message);
      res.status(500).json({ message: 'No se pudo guardar' });
    }
  });

  // ── Administración o laboratorio: cerrar (la muestra se entregó) ─────────
  app.post(
    '/api/solicitudes-muestra/:id/cerrar',
    requireAuth,
    async (req: any, res) => {
      try {
        if (!(await preparaMuestras(req.user))) {
          return res.status(403).json({ message: 'Solo laboratorio o Administración cierran una muestra.' });
        }
        const comentario = String(req.body?.comentario ?? '').trim().slice(0, 4000);
        const s = await buscar(req.user, req.params.id);
        if (!s) return res.status(404).json({ message: 'Solicitud no encontrada' });
        if (s.estado !== 'en_curso') return res.status(409).json({ message: 'Solo se cierra una muestra en curso.' });
        if (!s.nvvNumero) return res.status(400).json({ message: 'Registra la NVV antes de cerrarla.' });

        const [actualizada] = await db
          .update(solicitudesMuestra)
          .set({ estado: 'cerrada', cerradaPorId: req.user.id, cerradaPorNombre: nombreDe(req.user), cerradaAt: sql`now()` })
          .where(and(eq(solicitudesMuestra.id, s.id), eq(solicitudesMuestra.estado, 'en_curso')))
          .returning();
        if (!actualizada) return res.status(409).json({ message: 'Solo se cierra una muestra en curso.' });
        await registrarEvento(actualizada, req.user, 'cerrada', comentario || null);

        enviar({
          to: await correosDe([s.solicitanteId]),
          cc: await correosDe([s.supervisorId]),
          subject: asunto(actualizada, 'Entregada'),
          html: `
            <p style="font-size:15px;color:#0f172a">La muestra #${actualizada.numero} para ${escapar(actualizada.clienteNombre)}
              se <strong style="color:#047857">entregó</strong> y quedó cerrada (NVV ${escapar(actualizada.nvvNumero)}).</p>
            ${comentario ? `<p style="font-size:14px;color:#0f172a"><strong>Comentario:</strong> ${escapar(comentario)}</p>` : ''}
            ${boton(enlace(req, s.id), 'Ver la solicitud')}`,
        });
        res.json(actualizada);
      } catch (error: any) {
        console.error('[muestras] no se pudo cerrar:', error.message);
        res.status(500).json({ message: 'No se pudo cerrar la solicitud' });
      }
    },
  );

  // ── Admin: revertir una muestra cerrada a "en curso" ─────────────────────
  app.post('/api/solicitudes-muestra/:id/reabrir', requireAuth, async (req: any, res) => {
    try {
      const motivo = String(req.body?.motivo ?? '').trim().slice(0, 4000);
      const s = await buscar(req.user, req.params.id);
      if (!s) return res.status(404).json({ message: 'Solicitud no encontrada' });
      if (!puedeReabrir(req.user, s)) {
        return res.status(s.estado === 'cerrada' ? 403 : 409).json({
          message: s.estado === 'cerrada' ? 'Solo un administrador puede reabrir una muestra.' : 'Solo se reabre una muestra entregada.',
        });
      }

      const [actualizada] = await db
        .update(solicitudesMuestra)
        .set({ estado: 'en_curso', cerradaPorId: null, cerradaPorNombre: null, cerradaAt: null })
        .where(and(eq(solicitudesMuestra.id, s.id), eq(solicitudesMuestra.estado, 'cerrada')))
        .returning();
      if (!actualizada) return res.status(409).json({ message: 'Solo se reabre una muestra entregada.' });
      await registrarEvento(actualizada, req.user, 'reabierta', motivo || null);
      res.json(actualizada);
    } catch (error: any) {
      console.error('[muestras] no se pudo reabrir:', error.message);
      res.status(500).json({ message: 'No se pudo reabrir la solicitud' });
    }
  });

  // ── Conversación ─────────────────────────────────────────────────────────
  app.post('/api/solicitudes-muestra/:id/mensajes', requireAuth, async (req: any, res) => {
    try {
      const s = await buscar(req.user, req.params.id);
      if (!s) return res.status(404).json({ message: 'Solicitud no encontrada' });
      if (esObservador(req.user) && esAjena(req.user, s)) {
        return res.status(403).json({ message: 'Solo puedes ver esta solicitud: no es tuya.' });
      }
      if (s.estado === 'rechazada' || s.estado === 'cerrada') {
        return res.status(409).json({ message: 'La solicitud ya está cerrada.' });
      }
      const texto = String(req.body?.texto ?? '').trim().slice(0, 4000);
      const adjuntoUrl = req.body?.adjuntoUrl ? String(req.body.adjuntoUrl) : null;
      const adjuntoNombre = req.body?.adjuntoNombre ? String(req.body.adjuntoNombre).slice(0, 200) : null;
      if (!texto && !adjuntoUrl) return res.status(400).json({ message: 'Escribe un mensaje o adjunta un archivo.' });

      await registrarEvento(s, req.user, null, texto || null, { url: adjuntoUrl, nombre: adjuntoNombre });

      enviar({
        to: await participantes(s),
        excluir: req.user.email ? [req.user.email] : [],
        subject: asunto(s, 'Mensaje'),
        html: `
          <p style="font-size:15px;color:#0f172a"><strong>${escapar(nombreDe(req.user))}</strong> escribió en la muestra
            #${s.numero} (${escapar(s.clienteNombre)}):</p>
          ${texto ? `<blockquote style="margin:12px 0;padding:8px 12px;border-left:3px solid #fd6301;color:#0f172a;font-size:14px">${escapar(texto).replace(/\n/g, '<br>')}</blockquote>` : ''}
          ${adjuntoUrl ? `<p style="font-size:13px">Adjuntó <a href="${escapar(adjuntoUrl)}" style="color:#fd6301">${escapar(adjuntoNombre || 'un archivo')}</a>.</p>` : ''}
          ${boton(enlace(req, s.id), 'Responder en la intranet')}`,
      });
      res.status(201).json({ ok: true });
    } catch (error: any) {
      console.error('[muestras] no se pudo guardar el mensaje:', error.message);
      res.status(500).json({ message: 'No se pudo enviar el mensaje' });
    }
  });
}
