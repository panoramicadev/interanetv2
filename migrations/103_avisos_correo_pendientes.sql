-- 103: Avisos por correo que no salieron por falta de cupo y esperan reintento
-- (dic-2026). Solo crea una tabla nueva: no toca lo guardado.
--
-- Lo mismo lo hace ensureAvisosCorreoTabla (server/migrations.ts) al arrancar,
-- porque el bucle de migraciones se corta en la 022.

CREATE TABLE IF NOT EXISTS avisos_correo_pendientes (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo VARCHAR NOT NULL,
  destinatarios TEXT NOT NULL,
  copias TEXT,
  asunto TEXT NOT NULL,
  html TEXT NOT NULL,
  log_id VARCHAR,
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
  intentos INTEGER NOT NULL DEFAULT 1,
  ultimo_error TEXT,
  proximo_intento TIMESTAMPTZ NOT NULL,
  tomado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "IDX_avisos_correo_estado" ON avisos_correo_pendientes (estado, proximo_intento);
