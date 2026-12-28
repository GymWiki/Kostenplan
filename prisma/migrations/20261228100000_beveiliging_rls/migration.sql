-- Beveiliging: de app gebruikt de publieke Supabase-API (PostgREST) nooit voor tabellen in "public"; alle toegang loopt via Prisma.
-- Zes tabellen hadden geen RLS en volledige rechten voor anon/authenticated: met de publieke sleutel waren facturen te lezen en te wijzigen.

-- 1. RLS aan op elke tabel in public die het nog niet heeft (zonder policies = geen toegang via de publieke API; Prisma blijft werken).
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.relname);
  END LOOP;
END $$;

-- 2. Geen rechten voor de publieke rollen, en ook niet voor tabellen die later worden toegevoegd.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
    REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM anon;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM authenticated;
  END IF;
END $$;

-- 3. De opslagbeleidsregels (storage.objects) gebruiken is_company_member: alleen ingelogde gebruikers (authenticated) mogen die aanroepen.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    GRANT EXECUTE ON FUNCTION public.is_company_member(text) TO authenticated;
  END IF;
END $$;

-- 4. Vaste search_path op onze eigen functies.
ALTER FUNCTION public.kp_preview_beperkt(text) SET search_path = public, pg_temp;
ALTER FUNCTION public.factuur_onveranderlijk() SET search_path = public, pg_temp;
ALTER FUNCTION public.factuur_nummer_vast() SET search_path = public, pg_temp;
ALTER FUNCTION public.kp_blokkeer_preview() SET search_path = public, pg_temp;
ALTER FUNCTION public.kp_blokkeer_preview_tool() SET search_path = public, pg_temp;
