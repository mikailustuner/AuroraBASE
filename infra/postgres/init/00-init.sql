CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- pg_cron extension'ı yüklü değilse veya yetki yoksa hata vermemesi için
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
EXCEPTION
  WHEN OTHERS THEN
    -- pg_cron extension yüklü değil veya yetki yok, sessizce atla
    RAISE NOTICE 'pg_cron extension not available (%), skipping...', SQLERRM;
END $$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  display_name text NOT NULL,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.profiles (email, display_name)
VALUES ('founder@udkdigital.cloud', 'Founder')
ON CONFLICT DO NOTHING;

CREATE SCHEMA IF NOT EXISTS auth;

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

CREATE PUBLICATION supabase_realtime FOR TABLE public.profiles;

-- Logical replication slot oluştur (eğer yoksa)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_replication_slots WHERE slot_name = 'supabase_realtime'
  ) THEN
    PERFORM pg_create_logical_replication_slot('supabase_realtime', 'pgoutput');
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Could not create replication slot: %, skipping...', SQLERRM;
END $$;