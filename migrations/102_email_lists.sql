-- 102: Email Marketing — listas de correos guardadas (dic-2026).
--
-- Listas reutilizables (Ferreteros, Constructoras, MCT…) que se cargan enteras
-- en cualquier campaña. Solo crea tablas nuevas: no toca lo guardado.
--
-- Lo mismo lo hace bootstrapDatabase (server/migrations.ts) al arrancar, porque
-- el bucle de migraciones se corta en la 022.

CREATE TABLE IF NOT EXISTS email_lists (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  description TEXT,
  archived BOOLEAN NOT NULL DEFAULT false,
  created_by VARCHAR,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "IDX_email_lists_archived" ON email_lists (archived);

CREATE TABLE IF NOT EXISTS email_list_members (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id VARCHAR NOT NULL,
  email VARCHAR NOT NULL,
  name VARCHAR,
  source VARCHAR NOT NULL DEFAULT 'manual',
  source_id VARCHAR,
  source_detail VARCHAR,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "IDX_email_list_members_list" ON email_list_members (list_id);
CREATE UNIQUE INDEX IF NOT EXISTS "email_list_members_list_email_unique" ON email_list_members (list_id, email);
