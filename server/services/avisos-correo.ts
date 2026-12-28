/**
 * Avisos por correo que no se pierden (dic-2026).
 *
 * Resend corta los envíos al llegar al cupo diario o mensual. Antes el aviso se
 * perdía y varios ni siquiera quedaban anotados. `enviarAviso`:
 *   - anota todo en email_logs (enviado, pendiente o fallido);
 *   - si el rechazo fue por cupo, guarda el correo y lo reintenta solo.
 *
 * Solo se reintenta lo rechazado por cupo o por ritmo de envío: ahí se sabe que
 * el correo NO salió. Ante un corte de red no hay certeza, y reintentar podría
 * mandarlo dos veces.
 *
 * Los correos que una persona manda desde un botón (cotizaciones, cobranza) no
 * pasan por acá: a ella se le muestra el error en el momento.
 */
import { eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { emailLogs } from '@shared/schema';
import { emailService } from './email';

const MINUTO = 60_000;
/** Cada cuánto se revisa si hay avisos por reintentar. */
const REVISION_MS = 10 * MINUTO;
/** Espera después de un rechazo: el cupo tarda en liberarse; el ritmo, segundos. */
const esperaMs = (error: any) => (/quota/i.test(`${error?.codigo ?? ''} ${error?.message ?? ''}`) ? 60 : 1) * MINUTO;
/** Un aviso más viejo que esto ya no sirve: se marca como fallido. */
const DIAS_VIGENCIA = 7;
const PAUSA_ENTRE_ENVIOS_MS = 600;

export type ResultadoAviso = 'sent' | 'pending' | 'failed';

export interface Aviso {
  tipo: string;
  to: string;
  cc?: string;
  subject: string;
  html: string;
}

/** ¿El correo se rechazó por cupo o por ritmo? (o sea: seguro que no salió) */
export function esRechazoPorCupo(error: any): boolean {
  const texto = `${error?.name ?? ''} ${error?.codigo ?? ''} ${error?.message ?? ''}`;
  return /quota|rate[ _-]?limit|too many requests/i.test(texto);
}

const destinatariosTexto = (a: Aviso) => [a.to, a.cc].filter(Boolean).join(' | ');

export async function anotar(a: Aviso, status: ResultadoAviso, error?: string): Promise<string | null> {
  try {
    const [fila] = await db.insert(emailLogs).values({
      recipient: destinatariosTexto(a) || '(nadie)',
      subject: a.subject.slice(0, 250),
      notificationType: a.tipo,
      status,
      errorMessage: error ? error.slice(0, 1000) : null,
      sentAt: status === 'sent' ? new Date() : null,
    }).returning({ id: emailLogs.id });
    return fila?.id ?? null;
  } catch (e: any) {
    console.error(`[aviso:${a.tipo}] no se pudo anotar el correo:`, e?.message);
    return null;
  }
}

/** Manda un aviso. Nunca lanza: lo que originó el aviso ya está hecho. */
export async function enviarAviso(a: Aviso): Promise<ResultadoAviso> {
  try {
    await emailService.sendEmail({ to: a.to, cc: a.cc, subject: a.subject, html: a.html });
  } catch (error: any) {
    const mensaje = error?.message || 'Error desconocido';
    if (!esRechazoPorCupo(error)) {
      console.error(`[aviso:${a.tipo}] no se pudo enviar:`, mensaje);
      await anotar(a, 'failed', mensaje);
      return 'failed';
    }
    const logId = await anotar(a, 'pending', 'Sin cupo de envíos: se reintenta solo.');
    try {
      const proximo = new Date(Date.now() + esperaMs(error)).toISOString();
      await db.execute(sql`
        INSERT INTO avisos_correo_pendientes
          (tipo, destinatarios, copias, asunto, html, log_id, ultimo_error, proximo_intento)
        VALUES (${a.tipo}, ${a.to}, ${a.cc ?? null}, ${a.subject}, ${a.html}, ${logId}, ${mensaje}, ${proximo}::timestamptz)
      `);
      console.warn(`[aviso:${a.tipo}] sin cupo, queda para reintento`);
      return 'pending';
    } catch (e: any) {
      console.error(`[aviso:${a.tipo}] no se pudo guardar para reintento:`, e?.message);
      await actualizarLog(logId, 'failed', mensaje);
      return 'failed';
    }
  }
  await anotar(a, 'sent');
  return 'sent';
}

async function actualizarLog(logId: string | null, status: ResultadoAviso, error: string | null) {
  if (!logId) return;
  try {
    await db.update(emailLogs)
      .set({ status, errorMessage: error, sentAt: status === 'sent' ? new Date() : null })
      .where(eq(emailLogs.id, logId));
  } catch (e: any) {
    console.error('[avisos] no se pudo actualizar el historial:', e?.message);
  }
}

/** ¿Hay avisos esperando cupo? Mientras los haya, las campañas les ceden el paso. */
export async function hayAvisosEnEspera(): Promise<boolean> {
  try {
    const r = await db.execute(sql`SELECT 1 FROM avisos_correo_pendientes WHERE estado IN ('pendiente', 'enviando') LIMIT 1`);
    return r.rows.length > 0;
  } catch {
    return false;
  }
}

let revisando = false;

/** Reintenta los avisos en espera, del más antiguo al más nuevo. */
export async function reintentarAvisosPendientes(pausaMs = PAUSA_ENTRE_ENVIOS_MS): Promise<{ enviados: number; sinCupo: boolean }> {
  if (revisando) return { enviados: 0, sinCupo: false };
  revisando = true;
  let enviados = 0;
  try {
    // El proceso se cortó a mitad de un envío: vuelve a la espera.
    await db.execute(sql`
      UPDATE avisos_correo_pendientes SET estado = 'pendiente', updated_at = now()
      WHERE estado = 'enviando' AND tomado_at < now() - interval '15 minutes'
    `);
    const vencidos = await db.execute(sql`
      UPDATE avisos_correo_pendientes SET estado = 'vencido', updated_at = now()
      WHERE estado = 'pendiente' AND created_at < now() - make_interval(days => ${DIAS_VIGENCIA}::int)
      RETURNING log_id
    `);
    for (const v of vencidos.rows as any[]) {
      await actualizarLog(v.log_id, 'failed', `No hubo cupo de envíos en ${DIAS_VIGENCIA} días.`);
    }

    for (;;) {
      // Se toma de a uno y con bloqueo: dos procesos no mandan el mismo aviso.
      const tomado = await db.execute(sql`
        UPDATE avisos_correo_pendientes
        SET estado = 'enviando', tomado_at = now(), intentos = intentos + 1, updated_at = now()
        WHERE id = (
          SELECT id FROM avisos_correo_pendientes
          WHERE estado = 'pendiente' AND proximo_intento <= now()
          ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED
        )
        RETURNING id, destinatarios, copias, asunto, html, log_id
      `);
      const a = tomado.rows[0] as any;
      if (!a) return { enviados, sinCupo: false };

      try {
        await emailService.sendEmail({ to: a.destinatarios, cc: a.copias ?? undefined, subject: a.asunto, html: a.html });
      } catch (error: any) {
        const mensaje = error?.message || 'Error desconocido';
        if (esRechazoPorCupo(error)) {
          // Sigue sin cupo: se corta acá y esperan todos, no solo este.
          const proximo = new Date(Date.now() + esperaMs(error)).toISOString();
          await db.execute(sql`
            UPDATE avisos_correo_pendientes
            SET estado = 'pendiente', ultimo_error = ${mensaje}, proximo_intento = ${proximo}::timestamptz, updated_at = now()
            WHERE id = ${a.id} OR (estado = 'pendiente' AND proximo_intento < ${proximo}::timestamptz)
          `);
          return { enviados, sinCupo: true };
        }
        await db.execute(sql`
          UPDATE avisos_correo_pendientes SET estado = 'fallido', ultimo_error = ${mensaje}, updated_at = now() WHERE id = ${a.id}
        `);
        await actualizarLog(a.log_id, 'failed', mensaje);
        continue;
      }

      await db.execute(sql`UPDATE avisos_correo_pendientes SET estado = 'enviado', updated_at = now() WHERE id = ${a.id}`);
      await actualizarLog(a.log_id, 'sent', null);
      enviados++;
      await new Promise((r) => setTimeout(r, pausaMs));
    }
  } finally {
    revisando = false;
  }
}

let iniciado = false;
export function iniciarReintentoDeAvisos(): void {
  if (iniciado) return;
  iniciado = true;
  const revisar = () =>
    reintentarAvisosPendientes()
      .then(({ enviados }) => { if (enviados) console.log(`[avisos] ${enviados} aviso(s) en espera enviados`); })
      .catch((e: any) => console.warn('[avisos] error al reintentar:', e?.message));
  setInterval(revisar, REVISION_MS);
  setTimeout(revisar, 30_000);
}
