-- Public My Pulse page theme — how visitors see this profile's My Pulse surfaces.
-- Separate from app_theme_key (personal app skin). Paid themes (v2+): expand this
-- allow-list or replace with entitlement validation via RPC before UPDATE.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS profile_theme_key text DEFAULT 'pulse_dark';

UPDATE public.profiles
SET profile_theme_key = app_theme_key
WHERE profile_theme_key IS NULL
  AND app_theme_key IS NOT NULL
  AND app_theme_key IN ('pulse_dark', 'pulse_light', 'pink_glow', 'blue_pulse');

UPDATE public.profiles
SET profile_theme_key = 'pulse_dark'
WHERE profile_theme_key IS NULL;

ALTER TABLE public.profiles
  ALTER COLUMN profile_theme_key SET DEFAULT 'pulse_dark';

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_profile_theme_key_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_profile_theme_key_check
  CHECK (
    profile_theme_key IS NULL
    OR profile_theme_key IN ('pulse_dark', 'pulse_light', 'pink_glow', 'blue_pulse')
  );
-- Paid profile themes: expand this allow-list or validate ownership server-side
-- (RPC / entitlement table) before writing non-free keys. Client is not final authority.

COMMENT ON COLUMN public.profiles.profile_theme_key IS
  'Public My Pulse theme key — controls how visitors see this user''s profile page.';

COMMENT ON COLUMN public.profiles.app_theme_key IS
  'Personal PulseVerse app theme key for scoped surfaces (My Pulse tab, Live, Circles).';

-- Re-apply column grants so authenticated/anon REST reads include profile_theme_key.
DO $$
DECLARE
  col_list text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ')
    INTO col_list
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'profiles'
    AND column_name <> 'role_admin';

  EXECUTE 'REVOKE SELECT ON public.profiles FROM authenticated';
  EXECUTE format('GRANT SELECT (%s) ON public.profiles TO authenticated', col_list);

  EXECUTE 'REVOKE SELECT ON public.profiles FROM anon';
  EXECUTE format('GRANT SELECT (%s) ON public.profiles TO anon', col_list);
END $$;
