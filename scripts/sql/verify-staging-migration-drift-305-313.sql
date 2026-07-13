-- Staging migration drift probe (305–313 + rate limits)
-- Run in Supabase SQL Editor against staging.

-- History gap: 305–310 should be repaired if schema probes pass
select version
from supabase_migrations.schema_migrations
where version::int between 304 and 313
order by version::int;

-- Schema probes
select
  exists (
    select 1 from information_schema.columns
    where table_name = 'shop_items' and column_name = 'diamond_unlock_enabled'
  ) as migration_305_schema,
  exists (
    select 1 from information_schema.columns
    where table_name = 'posts' and column_name = 'post_sound_metadata'
  ) as migration_306_schema,
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'get_sound_usage_count'
  ) as migration_308_schema,
  to_regclass('public.pulse_board_weekly_templates') is not null as migration_310_schema,
  to_regclass('public.platform_rate_limit_rules') is not null as migration_311_schema,
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'assert_platform_observed_limit'
  ) as migration_312_schema;

-- Rate limit rollout state
select key, enabled from public.feature_flags
where key = 'platform_rate_limits_enabled';

select enforcement_mode, count(*)::int as rules
from public.platform_rate_limit_rules
where enabled
group by 1;

-- Gift trigger hardening (312)
select tgname
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'creator_gifts'
  and not t.tgisinternal
  and tgname like '%rate_limit%';
