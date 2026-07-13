-- ============================================================
-- Migration 311 · Platform safety rate limits (Phase 1)
-- Configurable rolling-window limits, trust tiers, action audit log.
-- Default enforcement_mode = observe for most rules; obvious spam = soft_block.
-- ============================================================

-- ---------------------------------------------------------------------------
-- 1. Master feature flag
-- ---------------------------------------------------------------------------
insert into public.feature_flags (key, enabled, description, rules)
values (
  'platform_rate_limits_enabled',
  true,
  'Master switch for platform rate-limit engine (triggers + RPC asserts).',
  '{"observe_only_default": true}'::jsonb
)
on conflict (key) do update
  set description = excluded.description,
      updated_at = now();

-- ---------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------
create table if not exists public.platform_rate_limit_rules (
  id uuid primary key default gen_random_uuid(),
  action_key text not null,
  trust_tier text not null default 'normal',
  window_seconds integer not null check (window_seconds > 0),
  max_count integer not null check (max_count > 0),
  scope text not null default 'user'
    check (scope in ('user', 'user_target', 'user_content', 'ip', 'device', 'global')),
  enabled boolean not null default true,
  enforcement_mode text not null default 'observe'
    check (enforcement_mode in ('observe', 'soft_block', 'hard_block')),
  cooldown_seconds integer null,
  message_key text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (action_key, trust_tier, scope, window_seconds)
);

comment on table public.platform_rate_limit_rules is
  'Configurable rolling-window limits keyed by action + trust tier. Tune without app release.';

create table if not exists public.platform_action_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null references public.profiles (id) on delete set null,
  action_key text not null,
  target_user_id uuid null references public.profiles (id) on delete set null,
  target_content_id uuid null,
  target_circle_id uuid null,
  ip_hash text null,
  device_hash text null,
  metadata jsonb null,
  allowed boolean not null default true,
  blocked_reason text null,
  rule_id uuid null references public.platform_rate_limit_rules (id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.platform_action_events is
  'Audit log for rate-limit checks and successful actions (allowed=true).';

create index if not exists idx_platform_action_events_user_action_created
  on public.platform_action_events (user_id, action_key, created_at desc);

create index if not exists idx_platform_action_events_user_action_target_user
  on public.platform_action_events (user_id, action_key, target_user_id, created_at desc)
  where target_user_id is not null;

create index if not exists idx_platform_action_events_user_action_target_content
  on public.platform_action_events (user_id, action_key, target_content_id, created_at desc)
  where target_content_id is not null;

create index if not exists idx_platform_action_events_action_created
  on public.platform_action_events (action_key, created_at desc);

create table if not exists public.user_trust_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  trust_tier text not null default 'new'
    check (trust_tier in ('new', 'normal', 'trusted_creator', 'verified', 'restricted')),
  risk_score integer not null default 0 check (risk_score >= 0),
  is_restricted boolean not null default false,
  restriction_reason text null,
  restricted_until timestamptz null,
  last_recalculated_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.user_trust_profiles is
  'Per-user trust tier for rate-limit rule selection. Phase 1: simple heuristics.';

create table if not exists public.platform_cooldowns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  action_key text not null,
  target_user_id uuid null references public.profiles (id) on delete set null,
  target_content_id uuid null,
  target_circle_id uuid null,
  reason text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_platform_cooldowns_user_action_expires
  on public.platform_cooldowns (user_id, action_key, expires_at desc);

-- ---------------------------------------------------------------------------
-- 3. RLS
-- ---------------------------------------------------------------------------
alter table public.platform_rate_limit_rules enable row level security;
alter table public.platform_action_events enable row level security;
alter table public.user_trust_profiles enable row level security;
alter table public.platform_cooldowns enable row level security;

revoke all on public.platform_rate_limit_rules from authenticated, anon;
revoke all on public.platform_action_events from authenticated, anon;
revoke all on public.user_trust_profiles from authenticated, anon;
revoke all on public.platform_cooldowns from authenticated, anon;

grant select on public.platform_rate_limit_rules to service_role;
grant all on public.platform_action_events to service_role;
grant all on public.user_trust_profiles to service_role;
grant all on public.platform_cooldowns to service_role;

-- Staff read rules + events; users read own trust profile only.
drop policy if exists "Staff read platform rate limit rules" on public.platform_rate_limit_rules;
create policy "Staff read platform rate limit rules"
  on public.platform_rate_limit_rules for select
  using (public.viewer_is_staff());

drop policy if exists "Staff read platform action events" on public.platform_action_events;
create policy "Staff read platform action events"
  on public.platform_action_events for select
  using (public.viewer_is_staff());

drop policy if exists "Users read own trust profile" on public.user_trust_profiles;
create policy "Users read own trust profile"
  on public.user_trust_profiles for select
  using ((select auth.uid()) = user_id or public.viewer_is_staff());

drop policy if exists "Staff manage user trust profiles" on public.user_trust_profiles;
create policy "Staff manage user trust profiles"
  on public.user_trust_profiles for all
  using (public.viewer_is_staff())
  with check (public.viewer_is_staff());

-- ---------------------------------------------------------------------------
-- 4. Helpers
-- ---------------------------------------------------------------------------
create or replace function public.normalize_platform_text(p_text text)
returns text
language sql
immutable
as $$
  select trim(
    regexp_replace(
      lower(regexp_replace(coalesce(p_text, ''), '[[:punct:]]', ' ', 'g')),
      '\s+',
      ' ',
      'g'
    )
  );
$$;

create or replace function public.platform_rate_limits_enabled()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select ff.enabled from public.feature_flags ff where ff.key = 'platform_rate_limits_enabled'),
    true
  );
$$;

create or replace function public.ensure_user_trust_profile(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is null then return; end if;
  insert into public.user_trust_profiles (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;
end;
$$;

create or replace function public.resolve_user_trust_tier(p_user_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_trust public.user_trust_profiles%rowtype;
  v_profile public.profiles%rowtype;
  v_age_days numeric;
begin
  if p_user_id is null then return 'normal'; end if;

  perform public.ensure_user_trust_profile(p_user_id);
  select * into v_trust from public.user_trust_profiles where user_id = p_user_id;
  select * into v_profile from public.profiles where id = p_user_id;

  if v_trust.is_restricted
     and (v_trust.restricted_until is null or v_trust.restricted_until > now()) then
    return 'restricted';
  end if;

  if v_trust.trust_tier in ('verified', 'trusted_creator', 'restricted') then
    return v_trust.trust_tier;
  end if;

  if coalesce(v_profile.is_verified, false) then
    return 'verified';
  end if;

  if coalesce(v_profile.is_creator, false)
     and v_trust.trust_tier = 'trusted_creator' then
    return 'trusted_creator';
  end if;

  v_age_days := extract(epoch from (now() - coalesce(v_profile.created_at, now()))) / 86400.0;
  if v_age_days < 7 then
    return 'new';
  end if;

  return coalesce(nullif(v_trust.trust_tier, ''), 'normal');
end;
$$;

create or replace function public._platform_rate_limit_event_count(
  p_user_id uuid,
  p_action_key text,
  p_scope text,
  p_window_seconds integer,
  p_target_user_id uuid,
  p_target_content_id uuid,
  p_target_circle_id uuid
)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from public.platform_action_events e
  where e.user_id = p_user_id
    and e.action_key = p_action_key
    and e.allowed = true
    and e.created_at > now() - make_interval(secs => p_window_seconds)
    and (
      p_scope = 'user'
      or (p_scope = 'user_target' and e.target_user_id is not distinct from p_target_user_id)
      or (p_scope = 'user_content' and e.target_content_id is not distinct from p_target_content_id)
      or (p_scope = 'global')
    )
    and (
      p_target_circle_id is null
      or e.target_circle_id is not distinct from p_target_circle_id
    );
$$;

create or replace function public.check_platform_rate_limit(
  p_user_id uuid,
  p_action_key text,
  p_target_user_id uuid default null,
  p_target_content_id uuid default null,
  p_target_circle_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tier text;
  v_rule public.platform_rate_limit_rules%rowtype;
  v_count int;
  v_worst jsonb := null;
begin
  if p_user_id is null or p_action_key is null then
    return jsonb_build_object(
      'allowed', true,
      'mode', 'disabled',
      'trust_tier', 'normal'
    );
  end if;

  if not public.platform_rate_limits_enabled() then
    return jsonb_build_object(
      'allowed', true,
      'mode', 'disabled',
      'trust_tier', public.resolve_user_trust_tier(p_user_id)
    );
  end if;

  v_tier := public.resolve_user_trust_tier(p_user_id);

  for v_rule in
    select *
    from public.platform_rate_limit_rules r
    where r.enabled
      and r.action_key = p_action_key
      and r.trust_tier in (v_tier, 'all')
    order by r.window_seconds asc
  loop
    v_count := public._platform_rate_limit_event_count(
      p_user_id,
      p_action_key,
      v_rule.scope,
      v_rule.window_seconds,
      p_target_user_id,
      p_target_content_id,
      p_target_circle_id
    );

    if v_count >= v_rule.max_count then
      v_worst := jsonb_build_object(
        'allowed', v_rule.enforcement_mode = 'observe',
        'mode', v_rule.enforcement_mode,
        'blocked_reason', format('limit %s/%ss', v_rule.max_count, v_rule.window_seconds),
        'message_key', coalesce(v_rule.message_key, 'generic_slowdown'),
        'retry_after_seconds', coalesce(v_rule.cooldown_seconds, v_rule.window_seconds),
        'rule_id', v_rule.id,
        'trust_tier', v_tier
      );
      if v_rule.enforcement_mode <> 'observe' then
        return v_worst;
      end if;
    end if;
  end loop;

  if v_worst is not null then
    return v_worst;
  end if;

  return jsonb_build_object(
    'allowed', true,
    'mode', 'ok',
    'trust_tier', v_tier
  );
end;
$$;

create or replace function public.record_platform_action_event(
  p_user_id uuid,
  p_action_key text,
  p_allowed boolean,
  p_target_user_id uuid default null,
  p_target_content_id uuid default null,
  p_target_circle_id uuid default null,
  p_metadata jsonb default '{}'::jsonb,
  p_blocked_reason text default null,
  p_rule_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into public.platform_action_events (
    user_id, action_key, target_user_id, target_content_id, target_circle_id,
    metadata, allowed, blocked_reason, rule_id
  )
  values (
    p_user_id, p_action_key, p_target_user_id, p_target_content_id, p_target_circle_id,
    p_metadata, p_allowed, p_blocked_reason, p_rule_id
  )
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.assert_platform_rate_limit(
  p_user_id uuid,
  p_action_key text,
  p_target_user_id uuid default null,
  p_target_content_id uuid default null,
  p_target_circle_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
  v_msg_key text;
  v_retry int;
begin
  if not public.platform_rate_limits_enabled() then
    return;
  end if;

  v_result := public.check_platform_rate_limit(
    p_user_id, p_action_key, p_target_user_id, p_target_content_id, p_target_circle_id, p_metadata
  );

  if coalesce((v_result->>'allowed')::boolean, true) then
    if (v_result->>'mode') = 'observe' and (v_result->>'blocked_reason') is not null then
      perform public.record_platform_action_event(
        p_user_id, p_action_key, false, p_target_user_id, p_target_content_id, p_target_circle_id,
        p_metadata || jsonb_build_object('observe_only', true),
        v_result->>'blocked_reason',
        nullif(v_result->>'rule_id', '')::uuid
      );
    end if;
    return;
  end if;

  v_msg_key := coalesce(v_result->>'message_key', 'generic_slowdown');
  v_retry := coalesce((v_result->>'retry_after_seconds')::int, 60);

  perform public.record_platform_action_event(
    p_user_id, p_action_key, false, p_target_user_id, p_target_content_id, p_target_circle_id,
    p_metadata,
    v_result->>'blocked_reason',
    nullif(v_result->>'rule_id', '')::uuid
  );

  raise exception 'platform_rate_limit:%:%', v_msg_key, v_retry
    using errcode = '22000';
end;
$$;

create or replace function public.log_platform_action_success(
  p_user_id uuid,
  p_action_key text,
  p_target_user_id uuid default null,
  p_target_content_id uuid default null,
  p_target_circle_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.platform_rate_limits_enabled() then return; end if;
  perform public.record_platform_action_event(
    p_user_id, p_action_key, true,
    p_target_user_id, p_target_content_id, p_target_circle_id,
    p_metadata, null, null
  );
end;
$$;

grant execute on function public.check_platform_rate_limit(uuid, text, uuid, uuid, uuid, jsonb)
  to authenticated, service_role;
grant execute on function public.assert_platform_rate_limit(uuid, text, uuid, uuid, uuid, jsonb)
  to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 5. Seed rules (observe by default; obvious spam = soft_block)
-- ---------------------------------------------------------------------------
insert into public.platform_rate_limit_rules
  (action_key, trust_tier, window_seconds, max_count, scope, enforcement_mode, message_key)
values
  -- Follow (new)
  ('follow_create', 'new', 3600, 10, 'user', 'observe', 'follow_limit'),
  ('follow_create', 'new', 86400, 50, 'user', 'observe', 'follow_limit'),
  ('follow_delete', 'new', 3600, 20, 'user', 'observe', 'follow_limit'),
  -- Follow (normal)
  ('follow_create', 'normal', 3600, 30, 'user', 'observe', 'follow_limit'),
  ('follow_create', 'normal', 86400, 150, 'user', 'observe', 'follow_limit'),
  ('follow_delete', 'normal', 3600, 50, 'user', 'observe', 'follow_limit'),
  -- Follow (trusted)
  ('follow_create', 'trusted_creator', 3600, 60, 'user', 'observe', 'follow_limit'),
  ('follow_create', 'trusted_creator', 86400, 300, 'user', 'observe', 'follow_limit'),
  ('follow_delete', 'trusted_creator', 3600, 100, 'user', 'observe', 'follow_limit'),
  -- Likes
  ('like_create', 'all', 60, 30, 'user', 'observe', 'like_fast'),
  ('like_create', 'all', 3600, 300, 'user', 'observe', 'like_fast'),
  ('like_create', 'all', 86400, 2000, 'user', 'observe', 'like_fast'),
  ('like_create', 'all', 300, 50, 'user_target', 'observe', 'like_fast'),
  -- Comments (new)
  ('comment_create', 'new', 60, 3, 'user', 'observe', 'comment_fast'),
  ('comment_create', 'new', 3600, 30, 'user', 'observe', 'comment_fast'),
  ('comment_create', 'new', 86400, 100, 'user', 'observe', 'comment_fast'),
  -- Comments (normal)
  ('comment_create', 'normal', 60, 8, 'user', 'observe', 'comment_fast'),
  ('comment_create', 'normal', 3600, 100, 'user', 'observe', 'comment_fast'),
  ('comment_create', 'normal', 86400, 500, 'user', 'observe', 'comment_fast'),
  -- Duplicate comments
  ('comment_duplicate', 'all', 86400, 3, 'user', 'soft_block', 'duplicate_content'),
  -- Posts
  ('post_create', 'new', 3600, 3, 'user', 'observe', 'post_limit'),
  ('post_create', 'new', 86400, 10, 'user', 'observe', 'post_limit'),
  ('post_create', 'normal', 3600, 10, 'user', 'observe', 'post_limit'),
  ('post_create', 'normal', 86400, 50, 'user', 'observe', 'post_limit'),
  -- Circles
  ('circle_join', 'new', 86400, 10, 'user', 'observe', 'circle_limit'),
  ('circle_join', 'normal', 86400, 30, 'user', 'observe', 'circle_limit'),
  ('circle_post_create', 'new', 3600, 2, 'user', 'observe', 'circle_limit'),
  ('circle_post_create', 'new', 86400, 10, 'user', 'observe', 'circle_limit'),
  ('circle_post_create', 'normal', 3600, 10, 'user', 'observe', 'circle_limit'),
  ('circle_post_create', 'normal', 86400, 50, 'user', 'observe', 'circle_limit'),
  ('circle_reply_create', 'new', 3600, 5, 'user', 'observe', 'circle_limit'),
  ('circle_reply_create', 'normal', 3600, 30, 'user', 'observe', 'circle_limit'),
  -- Pulse Board
  ('pulse_board_message_create', 'all', 86400, 30, 'user', 'observe', 'pulse_board_limit'),
  ('pulse_board_same_profile_message', 'all', 86400, 3, 'user_target', 'observe', 'pulse_board_limit'),
  ('pulse_board_duplicate_message', 'all', 604800, 3, 'user', 'soft_block', 'duplicate_content'),
  -- Reports
  ('report_create', 'all', 3600, 10, 'user', 'observe', 'report_limit'),
  ('report_create', 'all', 86400, 50, 'user', 'observe', 'report_limit'),
  -- Gifts (observe first)
  ('creator_gift_send', 'all', 60, 5, 'user', 'observe', 'gift_fast'),
  ('creator_gift_send', 'all', 3600, 50, 'user', 'observe', 'gift_fast'),
  ('creator_gift_same_creator', 'all', 3600, 20, 'user_target', 'observe', 'gift_fast')
on conflict (action_key, trust_tier, scope, window_seconds) do update
  set max_count = excluded.max_count,
      enforcement_mode = excluded.enforcement_mode,
      message_key = excluded.message_key,
      updated_at = now();

-- ---------------------------------------------------------------------------
-- 6. Trigger helpers
-- ---------------------------------------------------------------------------
create or replace function public.trg_platform_rate_limit_follow_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_rate_limit(
    NEW.follower_id, 'follow_create', NEW.following_id, null, null, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_follow_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_rate_limit(
    OLD.follower_id, 'follow_delete', OLD.following_id, null, null, '{}'::jsonb
  );
  return OLD;
end;
$$;

create or replace function public.trg_platform_rate_limit_follow_insert_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.log_platform_action_success(
    NEW.follower_id, 'follow_create', NEW.following_id, null, null, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_follow_delete_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.log_platform_action_success(
    OLD.follower_id, 'follow_delete', OLD.following_id, null, null, '{}'::jsonb
  );
  return OLD;
end;
$$;

create or replace function public.trg_platform_rate_limit_comment_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_creator uuid;
  v_norm text;
  v_dup_posts int;
begin
  select p.creator_id into v_creator from public.posts p where p.id = NEW.post_id;

  perform public.assert_platform_rate_limit(
    NEW.author_id, 'comment_create', v_creator, NEW.post_id, null,
    jsonb_build_object('parent_id', NEW.parent_id)
  );

  v_norm := public.normalize_platform_text(NEW.content);
  if char_length(v_norm) >= 8 then
    select count(distinct c.post_id)::int into v_dup_posts
    from public.comments c
    where c.author_id = NEW.author_id
      and public.normalize_platform_text(c.content) = v_norm
      and c.created_at > now() - interval '24 hours'
      and c.deleted_at is null;

    if v_dup_posts >= 3 then
      perform public.assert_platform_rate_limit(
        NEW.author_id, 'comment_duplicate', v_creator, NEW.post_id, null,
        jsonb_build_object('normalized', left(v_norm, 80))
      );
    end if;
  end if;

  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_comment_insert_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_creator uuid;
begin
  select p.creator_id into v_creator from public.posts p where p.id = NEW.post_id;
  perform public.log_platform_action_success(
    NEW.author_id, 'comment_create', v_creator, NEW.post_id, null, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_post_like_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_creator uuid;
begin
  select p.creator_id into v_creator from public.posts p where p.id = NEW.post_id;
  perform public.assert_platform_rate_limit(
    NEW.user_id, 'like_create', v_creator, NEW.post_id, null, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_post_like_insert_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_creator uuid;
begin
  select p.creator_id into v_creator from public.posts p where p.id = NEW.post_id;
  perform public.log_platform_action_success(
    NEW.user_id, 'like_create', v_creator, NEW.post_id, null, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_report_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_rate_limit(
    NEW.reporter_id, 'report_create', null, NEW.target_id, null,
    jsonb_build_object('target_type', NEW.target_type)
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_report_insert_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.log_platform_action_success(
    NEW.reporter_id, 'report_create', null, NEW.target_id, null,
    jsonb_build_object('target_type', NEW.target_type)
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_community_member_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_rate_limit(
    NEW.user_id, 'circle_join', null, null, NEW.community_id, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_community_member_insert_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.log_platform_action_success(
    NEW.user_id, 'circle_join', null, null, NEW.community_id, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_post_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_rate_limit(
    NEW.creator_id, 'post_create', null, null, null,
    jsonb_build_object('type', NEW.type)
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_post_insert_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.log_platform_action_success(
    NEW.creator_id, 'post_create', null, NEW.id, null,
    jsonb_build_object('type', NEW.type)
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_circle_thread_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_rate_limit(
    NEW.author_id, 'circle_post_create', null, NEW.id, NEW.community_id, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_circle_thread_insert_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.log_platform_action_success(
    NEW.author_id, 'circle_post_create', null, NEW.id, NEW.community_id, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_circle_reply_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_community uuid;
begin
  select t.community_id into v_community
  from public.circle_threads t where t.id = NEW.thread_id;

  perform public.assert_platform_rate_limit(
    NEW.author_id, 'circle_reply_create', null, NEW.id, v_community, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_circle_reply_insert_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_community uuid;
begin
  select t.community_id into v_community
  from public.circle_threads t where t.id = NEW.thread_id;
  perform public.log_platform_action_success(
    NEW.author_id, 'circle_reply_create', null, NEW.id, v_community, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_creator_gift_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_rate_limit(
    NEW.sender_id, 'creator_gift_send', NEW.creator_id, NEW.id, null, '{}'::jsonb
  );
  perform public.assert_platform_rate_limit(
    NEW.sender_id, 'creator_gift_same_creator', NEW.creator_id, null, null, '{}'::jsonb
  );
  return NEW;
end;
$$;

create or replace function public.trg_platform_rate_limit_creator_gift_insert_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.log_platform_action_success(
    NEW.sender_id, 'creator_gift_send', NEW.creator_id, NEW.id, null, '{}'::jsonb
  );
  return NEW;
end;
$$;

-- Attach triggers (idempotent)
drop trigger if exists trg_platform_rate_limit_follow_insert on public.follows;
create trigger trg_platform_rate_limit_follow_insert
  before insert on public.follows
  for each row execute function public.trg_platform_rate_limit_follow_insert();
drop trigger if exists trg_platform_rate_limit_follow_insert_after on public.follows;
create trigger trg_platform_rate_limit_follow_insert_after
  after insert on public.follows
  for each row execute function public.trg_platform_rate_limit_follow_insert_after();

drop trigger if exists trg_platform_rate_limit_follow_delete on public.follows;
create trigger trg_platform_rate_limit_follow_delete
  before delete on public.follows
  for each row execute function public.trg_platform_rate_limit_follow_delete();
drop trigger if exists trg_platform_rate_limit_follow_delete_after on public.follows;
create trigger trg_platform_rate_limit_follow_delete_after
  after delete on public.follows
  for each row execute function public.trg_platform_rate_limit_follow_delete_after();

drop trigger if exists trg_platform_rate_limit_comment_insert on public.comments;
create trigger trg_platform_rate_limit_comment_insert
  before insert on public.comments
  for each row execute function public.trg_platform_rate_limit_comment_insert();
drop trigger if exists trg_platform_rate_limit_comment_insert_after on public.comments;
create trigger trg_platform_rate_limit_comment_insert_after
  after insert on public.comments
  for each row execute function public.trg_platform_rate_limit_comment_insert_after();

drop trigger if exists trg_platform_rate_limit_post_like_insert on public.post_likes;
create trigger trg_platform_rate_limit_post_like_insert
  before insert on public.post_likes
  for each row execute function public.trg_platform_rate_limit_post_like_insert();
drop trigger if exists trg_platform_rate_limit_post_like_insert_after on public.post_likes;
create trigger trg_platform_rate_limit_post_like_insert_after
  after insert on public.post_likes
  for each row execute function public.trg_platform_rate_limit_post_like_insert_after();

drop trigger if exists trg_platform_rate_limit_report_insert on public.reports;
create trigger trg_platform_rate_limit_report_insert
  before insert on public.reports
  for each row execute function public.trg_platform_rate_limit_report_insert();
drop trigger if exists trg_platform_rate_limit_report_insert_after on public.reports;
create trigger trg_platform_rate_limit_report_insert_after
  after insert on public.reports
  for each row execute function public.trg_platform_rate_limit_report_insert_after();

drop trigger if exists trg_platform_rate_limit_community_member_insert on public.community_members;
create trigger trg_platform_rate_limit_community_member_insert
  before insert on public.community_members
  for each row execute function public.trg_platform_rate_limit_community_member_insert();
drop trigger if exists trg_platform_rate_limit_community_member_insert_after on public.community_members;
create trigger trg_platform_rate_limit_community_member_insert_after
  after insert on public.community_members
  for each row execute function public.trg_platform_rate_limit_community_member_insert_after();

drop trigger if exists trg_platform_rate_limit_post_insert on public.posts;
create trigger trg_platform_rate_limit_post_insert
  before insert on public.posts
  for each row execute function public.trg_platform_rate_limit_post_insert();
drop trigger if exists trg_platform_rate_limit_post_insert_after on public.posts;
create trigger trg_platform_rate_limit_post_insert_after
  after insert on public.posts
  for each row execute function public.trg_platform_rate_limit_post_insert_after();

drop trigger if exists trg_platform_rate_limit_circle_thread_insert on public.circle_threads;
create trigger trg_platform_rate_limit_circle_thread_insert
  before insert on public.circle_threads
  for each row execute function public.trg_platform_rate_limit_circle_thread_insert();
drop trigger if exists trg_platform_rate_limit_circle_thread_insert_after on public.circle_threads;
create trigger trg_platform_rate_limit_circle_thread_insert_after
  after insert on public.circle_threads
  for each row execute function public.trg_platform_rate_limit_circle_thread_insert_after();

drop trigger if exists trg_platform_rate_limit_circle_reply_insert on public.circle_replies;
create trigger trg_platform_rate_limit_circle_reply_insert
  before insert on public.circle_replies
  for each row execute function public.trg_platform_rate_limit_circle_reply_insert();
drop trigger if exists trg_platform_rate_limit_circle_reply_insert_after on public.circle_replies;
create trigger trg_platform_rate_limit_circle_reply_insert_after
  after insert on public.circle_replies
  for each row execute function public.trg_platform_rate_limit_circle_reply_insert_after();

drop trigger if exists trg_platform_rate_limit_creator_gift_insert on public.creator_gifts;
create trigger trg_platform_rate_limit_creator_gift_insert
  before insert on public.creator_gifts
  for each row execute function public.trg_platform_rate_limit_creator_gift_insert();
drop trigger if exists trg_platform_rate_limit_creator_gift_insert_after on public.creator_gifts;
create trigger trg_platform_rate_limit_creator_gift_insert_after
  after insert on public.creator_gifts
  for each row execute function public.trg_platform_rate_limit_creator_gift_insert_after();

-- ---------------------------------------------------------------------------
-- 7. Pulse Board RPC — platform limits + duplicate detection
-- ---------------------------------------------------------------------------
create or replace function public.post_profile_board_shoutout(
  p_profile_owner_id uuid,
  p_body text
)
returns public.profile_board_shoutouts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_trimmed text;
  v_norm text;
  v_row public.profile_board_shoutouts;
  v_actor_name text;
  v_dup_count int;
  v_tier text;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  v_trimmed := trim(coalesce(p_body, ''));
  if char_length(v_trimmed) < 1 then
    raise exception 'empty shoutout' using errcode = '22000';
  end if;
  if char_length(v_trimmed) > 160 then
    raise exception 'shoutout too long' using errcode = '22000';
  end if;

  v_tier := public.resolve_user_trust_tier(v_user);
  if v_tier in ('new', 'restricted') and v_trimmed ~* '(https?://|www\.)' then
    raise exception 'links not allowed' using errcode = '22000';
  end if;
  if v_trimmed ~* '(https?://|www\.)' then
    raise exception 'links not allowed' using errcode = '22000';
  end if;

  if v_user = p_profile_owner_id then
    raise exception 'self shoutouts not allowed' using errcode = '22000';
  end if;

  if not public.viewer_can_view_pulse_board(p_profile_owner_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if not coalesce(
    (select pr.pulse_board_enabled from public.profiles pr where pr.id = p_profile_owner_id),
    true
  ) then
    raise exception 'board disabled' using errcode = '22000';
  end if;

  if exists (
    select 1 from public.profile_board_shoutouts s
    where s.author_id = v_user
      and s.profile_owner_id = p_profile_owner_id
      and s.created_at > now() - interval '30 seconds'
      and s.status = 'active'
  ) then
    raise exception 'platform_rate_limit:pulse_board_limit:30' using errcode = '22000';
  end if;

  perform public.assert_platform_rate_limit(
    v_user, 'pulse_board_message_create', p_profile_owner_id, null, null, '{}'::jsonb
  );
  perform public.assert_platform_rate_limit(
    v_user, 'pulse_board_same_profile_message', p_profile_owner_id, null, null, '{}'::jsonb
  );

  v_norm := public.normalize_platform_text(v_trimmed);
  if char_length(v_norm) >= 6 then
    select count(*)::int into v_dup_count
    from public.profile_board_shoutouts s
    where s.author_id = v_user
      and s.entry_type = 'user'
      and public.normalize_platform_text(s.body) = v_norm
      and s.created_at > now() - interval '7 days'
      and s.status in ('active', 'hidden', 'reported');

    if v_dup_count >= 3 then
      perform public.assert_platform_rate_limit(
        v_user, 'pulse_board_duplicate_message', p_profile_owner_id, null, null,
        jsonb_build_object('normalized', left(v_norm, 80))
      );
    end if;
  end if;

  insert into public.profile_board_shoutouts (
    profile_owner_id, author_id, body, entry_type
  )
  values (p_profile_owner_id, v_user, v_trimmed, 'user')
  returning * into v_row;

  perform public.log_platform_action_success(
    v_user, 'pulse_board_message_create', p_profile_owner_id, v_row.id, null, '{}'::jsonb
  );
  perform public.log_platform_action_success(
    v_user, 'pulse_board_same_profile_message', p_profile_owner_id, v_row.id, null, '{}'::jsonb
  );

  begin
    select coalesce(
      nullif(trim(p.display_name), ''),
      nullif(trim(p.username), ''),
      'Someone'
    ) into v_actor_name
    from public.profiles p where p.id = v_user;

    insert into public.notifications (user_id, actor_id, type, message, target_id, read)
    values (
      p_profile_owner_id, v_user, 'pulse_board_shoutout',
      coalesce(v_actor_name, 'Someone') || ' left a Pulse on your board.',
      'pulse_board:' || p_profile_owner_id::text, false
    );
  exception when others then
    perform public.log_trigger_error(
      'post_profile_board_shoutout_notify', 'INSERT', 'profile_board_shoutouts',
      sqlstate, sqlerrm,
      jsonb_build_object('profile_owner_id', p_profile_owner_id, 'shoutout_id', v_row.id)
    );
  end;

  return v_row;
end;
$$;

grant execute on function public.post_profile_board_shoutout(uuid, text) to authenticated;

-- Backfill trust profiles for existing users (lazy-safe; one-time seed)
insert into public.user_trust_profiles (user_id)
select p.id from public.profiles p
on conflict (user_id) do nothing;

-- Retention helper (manual/cron — not scheduled here)
create or replace function public.prune_platform_action_events(p_keep_days integer default 90)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted bigint;
begin
  delete from public.platform_action_events
  where created_at < now() - make_interval(days => greatest(p_keep_days, 30));
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.prune_platform_action_events(integer) from public;
grant execute on function public.prune_platform_action_events(integer) to service_role;
