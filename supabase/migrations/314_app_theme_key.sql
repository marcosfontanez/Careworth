-- App-wide visual theme preference (My Pulse, Live, Circles scoped surfaces).
-- Default existing users to Pulse Dark.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS app_theme_key text DEFAULT 'pulse_dark';

UPDATE public.profiles
SET app_theme_key = 'pulse_dark'
WHERE app_theme_key IS NULL;

ALTER TABLE public.profiles
  ALTER COLUMN app_theme_key SET DEFAULT 'pulse_dark';

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_app_theme_key_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_app_theme_key_check
  CHECK (
    app_theme_key IS NULL
    OR app_theme_key IN ('pulse_dark', 'pulse_light', 'pink_glow', 'blue_pulse')
  );
-- Paid / earned themes (v2+): expand this allow-list or replace with a catalog table +
-- separate unlock checks before writing non-free keys. Do not drop the column.

COMMENT ON COLUMN public.profiles.app_theme_key IS
  'User-selected PulseVerse app theme key for scoped surfaces (My Pulse, Live, Circles).';

-- Re-apply column grants so authenticated/anon REST reads include app_theme_key.
-- Without this, PROFILE_COLUMNS selects fail with 42501 and the app hangs on boot.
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
