-- ============================================================
-- Migration 313 · Platform rate limits — trust profile fail-open
-- Avoid FK errors when profile row missing; skip trust lookup when disabled.
-- ============================================================

create or replace function public.ensure_user_trust_profile(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is null then return; end if;
  if not exists (select 1 from public.profiles p where p.id = p_user_id) then
    return;
  end if;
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

  select * into v_profile from public.profiles where id = p_user_id;
  if not found then
    return 'normal';
  end if;

  perform public.ensure_user_trust_profile(p_user_id);
  select * into v_trust from public.user_trust_profiles where user_id = p_user_id;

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
      'trust_tier', 'normal'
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
