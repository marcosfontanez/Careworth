-- Verify migrations 311 + 312 — platform safety rate limits (staging hardening)

-- 1) Tables
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'platform_rate_limit_rules',
    'platform_action_events',
    'user_trust_profiles',
    'platform_cooldowns'
  )
order by 1;

-- 2) Core functions (312 adds observed + try wrappers)
select proname
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and proname in (
    'check_platform_rate_limit',
    'assert_platform_rate_limit',
    'assert_platform_observed_limit',
    '_platform_rate_limit_try_assert',
    'resolve_user_trust_tier',
    'normalize_platform_text',
    'prune_platform_action_events',
    'platform_rate_limits_enabled'
  )
order by 1;

-- 3) Seeded rule count + enforcement breakdown
select enforcement_mode, count(*) as rules
from public.platform_rate_limit_rules
where enabled = true
group by enforcement_mode
order by 1;

-- 4) Feature flag
select key, enabled
from public.feature_flags
where key = 'platform_rate_limits_enabled';

-- 5) Triggers attached (gift BEFORE removed in 312)
select tgname, relname
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and not t.tgisinternal
  and tgname like 'trg_platform_rate_limit%'
order by relname, tgname;

-- 6) Gift BEFORE trigger must NOT exist (312)
select count(*) as gift_before_triggers
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and not t.tgisinternal
  and tgname = 'trg_platform_rate_limit_creator_gift_insert';

-- 7) RLS grants for authenticated (staff/user trust read)
select grantee, privilege_type, table_name
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in (
    'platform_rate_limit_rules',
    'platform_action_events',
    'user_trust_profiles'
  )
  and grantee = 'authenticated'
order by table_name, privilege_type;

-- 8) Fail-open when flag disabled
-- update public.feature_flags set enabled = false where key = 'platform_rate_limits_enabled';
-- select public.platform_rate_limits_enabled();  -- expect false
-- select (public.check_platform_rate_limit(auth.uid(), 'comment_create', null, null, null, '{}'::jsonb)->>'allowed')::boolean;

-- 9) Observe over-limit log shape (after simulating volume in staging)
-- select created_at, action_key, allowed, metadata->>'observe_only' as observe_only, blocked_reason
-- from public.platform_action_events
-- where user_id = '<user-uuid>'
-- order by created_at desc
-- limit 20;

-- 10) Duplicate soft-block dry run (staff SQL editor)
-- select public.assert_platform_observed_limit(
--   '<user-uuid>'::uuid, 'comment_duplicate', 4, null, null, null, '{}'::jsonb
-- );

-- 11) Rollback master flag
-- update public.feature_flags set enabled = false where key = 'platform_rate_limits_enabled';
-- update public.feature_flags set enabled = true where key = 'platform_rate_limits_enabled';
