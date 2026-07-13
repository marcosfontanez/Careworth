-- Fix boot 403 after migration 314 if column grants were not re-applied.
-- Symptom: REST profile fetch returns 42501 "permission denied for table profiles"
-- because app_theme_key was added but not included in column-level SELECT grants.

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
