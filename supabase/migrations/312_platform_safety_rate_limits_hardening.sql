-- ============================================================
-- Migration 312 · Platform safety rate limits — staging hardening
-- Fixes: gift trigger column names, duplicate blocking logic,
-- gift checks before wallet debit, RLS grants, fail-open on engine errors.
-- ============================================================

-- ---------------------------------------------------------------------------
-- 1. Master flag: missing row = disabled (fail open)
-- ---------------------------------------------------------------------------
create or replace function public.platform_rate_limits_enabled()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select ff.enabled from public.feature_flags ff where ff.key = 'platform_rate_limits_enabled'),
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. RLS grants — policies require table GRANT + RLS (staff read / user trust)
-- ---------------------------------------------------------------------------
grant select on public.platform_rate_limit_rules to authenticated;
grant select on public.platform_action_events to authenticated;
grant select on public.user_trust_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Observed-count assert (duplicate spam — not event-count based)
-- ---------------------------------------------------------------------------
create or replace function public.assert_platform_observed_limit(
  p_user_id uuid,
  p_action_key text,
  p_observed_count integer,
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
  v_tier text;
  v_rule public.platform_rate_limit_rules%rowtype;
  v_msg_key text;
  v_retry int;
  v_worst_mode text := null;
  v_worst jsonb := null;
begin
  if not public.platform_rate_limits_enabled() then
    return;
  end if;

  if p_user_id is null or p_action_key is null or coalesce(p_observed_count, 0) <= 0 then
    return;
  end if;

  v_tier := public.resolve_user_trust_tier(p_user_id);

  for v_rule in
    select *
    from public.platform_rate_limit_rules r
    where r.enabled
      and r.action_key = p_action_key
      and r.trust_tier in (v_tier, 'all')
    order by r.max_count asc
  loop
    if p_observed_count > v_rule.max_count then
      v_worst := jsonb_build_object(
        'allowed', v_rule.enforcement_mode = 'observe',
        'mode', v_rule.enforcement_mode,
        'blocked_reason', format('observed %s > max %s', p_observed_count, v_rule.max_count),
        'message_key', coalesce(v_rule.message_key, 'duplicate_content'),
        'retry_after_seconds', coalesce(v_rule.cooldown_seconds, v_rule.window_seconds),
        'rule_id', v_rule.id
      );
      v_worst_mode := v_rule.enforcement_mode;
      if v_rule.enforcement_mode <> 'observe' then
        exit;
      end if;
    end if;
  end loop;

  if v_worst is null then
    return;
  end if;

  if coalesce((v_worst->>'allowed')::boolean, true) then
    perform public.record_platform_action_event(
      p_user_id, p_action_key, false, p_target_user_id, p_target_content_id, p_target_circle_id,
      p_metadata || jsonb_build_object('observe_only', true, 'observed_count', p_observed_count),
      v_worst->>'blocked_reason',
      nullif(v_worst->>'rule_id', '')::uuid
    );
    return;
  end if;

  v_msg_key := coalesce(v_worst->>'message_key', 'duplicate_content');
  v_retry := coalesce((v_worst->>'retry_after_seconds')::int, 86400);

  perform public.record_platform_action_event(
    p_user_id, p_action_key, false, p_target_user_id, p_target_content_id, p_target_circle_id,
    p_metadata || jsonb_build_object('observed_count', p_observed_count),
    v_worst->>'blocked_reason',
    nullif(v_worst->>'rule_id', '')::uuid
  );

  raise exception 'platform_rate_limit:%:%', v_msg_key, v_retry
    using errcode = '22000';
end;
$$;

-- Fail open on unexpected engine errors; re-raise real rate-limit blocks.
create or replace function public._platform_rate_limit_try_assert(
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
  perform public.assert_platform_rate_limit(
    p_user_id, p_action_key, p_target_user_id, p_target_content_id, p_target_circle_id, p_metadata
  );
exception
  when others then
    if sqlerrm like 'platform_rate_limit:%' then
      raise;
    end if;
    perform public.log_trigger_error(
      'platform_rate_limit_try_assert', 'ASSERT', p_action_key,
      sqlstate, sqlerrm,
      jsonb_build_object(
        'user_id', p_user_id,
        'action_key', p_action_key
      )
    );
end;
$$;

create or replace function public._platform_rate_limit_try_observed(
  p_user_id uuid,
  p_action_key text,
  p_observed_count integer,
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
  perform public.assert_platform_observed_limit(
    p_user_id, p_action_key, p_observed_count,
    p_target_user_id, p_target_content_id, p_target_circle_id, p_metadata
  );
exception
  when others then
    if sqlerrm like 'platform_rate_limit:%' then
      raise;
    end if;
    perform public.log_trigger_error(
      'platform_rate_limit_try_observed', 'ASSERT', p_action_key,
      sqlstate, sqlerrm,
      jsonb_build_object(
        'user_id', p_user_id,
        'action_key', p_action_key,
        'observed_count', p_observed_count
      )
    );
end;
$$;

grant execute on function public.assert_platform_observed_limit(uuid, text, integer, uuid, uuid, uuid, jsonb)
  to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 4. Trigger helpers — try_assert + fix duplicate detection
-- ---------------------------------------------------------------------------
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

  perform public._platform_rate_limit_try_assert(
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

    perform public._platform_rate_limit_try_observed(
      NEW.author_id, 'comment_duplicate', v_dup_posts + 1, v_creator, NEW.post_id, null,
      jsonb_build_object('normalized', left(v_norm, 80))
    );
  end if;

  return NEW;
end;
$$;

-- Standard volume triggers: fail-open wrapper
create or replace function public.trg_platform_rate_limit_follow_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public._platform_rate_limit_try_assert(
    NEW.follower_id, 'follow_create', NEW.following_id, null, null, '{}'::jsonb);
  return NEW;
end; $$;

create or replace function public.trg_platform_rate_limit_follow_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public._platform_rate_limit_try_assert(
    OLD.follower_id, 'follow_delete', OLD.following_id, null, null, '{}'::jsonb);
  return OLD;
end; $$;

create or replace function public.trg_platform_rate_limit_post_like_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_creator uuid;
begin
  select p.creator_id into v_creator from public.posts p where p.id = NEW.post_id;
  perform public._platform_rate_limit_try_assert(
    NEW.user_id, 'like_create', v_creator, NEW.post_id, null, '{}'::jsonb);
  return NEW;
end; $$;

create or replace function public.trg_platform_rate_limit_report_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public._platform_rate_limit_try_assert(
    NEW.reporter_id, 'report_create', null, NEW.target_id, null,
    jsonb_build_object('target_type', NEW.target_type));
  return NEW;
end; $$;

create or replace function public.trg_platform_rate_limit_community_member_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public._platform_rate_limit_try_assert(
    NEW.user_id, 'circle_join', null, null, NEW.community_id, '{}'::jsonb);
  return NEW;
end; $$;

create or replace function public.trg_platform_rate_limit_post_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public._platform_rate_limit_try_assert(
    NEW.creator_id, 'post_create', null, null, null,
    jsonb_build_object('type', NEW.type));
  return NEW;
end; $$;

create or replace function public.trg_platform_rate_limit_circle_thread_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public._platform_rate_limit_try_assert(
    NEW.author_id, 'circle_post_create', null, NEW.id, NEW.community_id, '{}'::jsonb);
  return NEW;
end; $$;

create or replace function public.trg_platform_rate_limit_circle_reply_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_community uuid;
begin
  select t.community_id into v_community from public.circle_threads t where t.id = NEW.thread_id;
  perform public._platform_rate_limit_try_assert(
    NEW.author_id, 'circle_reply_create', null, NEW.id, v_community, '{}'::jsonb);
  return NEW;
end; $$;

-- Gifts: remove BEFORE trigger (wallet debits before insert); log AFTER only.
drop trigger if exists trg_platform_rate_limit_creator_gift_insert on public.creator_gifts;

create or replace function public.trg_platform_rate_limit_creator_gift_insert_after()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    perform public.log_platform_action_success(
      NEW.sender_user_id, 'creator_gift_send', NEW.creator_user_id, NEW.id, null, '{}'::jsonb
    );
  exception when others then
    perform public.log_trigger_error(
      'platform_rate_limit_gift_log', 'INSERT', 'creator_gifts',
      sqlstate, sqlerrm,
      jsonb_build_object('gift_id', NEW.id)
    );
  end;
  return NEW;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Gift RPC — rate-limit BEFORE wallet debit (observe-safe; soft_block-safe)
-- ---------------------------------------------------------------------------
create or replace function public.economy_send_creator_gift(
  p_creator_user_id uuid,
  p_gift_item_id uuid,
  p_context_type text,
  p_context_id uuid,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender uuid := auth.uid();
  it public.shop_items%rowtype;
  v_price int;
  v_diamonds int;
  v_spark_txn text;
  v_dia_txn text;
  v_sid uuid;
  v_cid uuid;
  v_hold int;
  v_release timestamptz;
  v_spark_type text;
  v_dia_type text;
  v_row_id uuid;
  v_owner uuid;
  v_live_status text;
begin
  if v_sender is null then
    raise exception 'not_allowed';
  end if;

  if p_idempotency_key is null or length(trim(p_idempotency_key)) = 0 then
    raise exception 'not_allowed';
  end if;

  if v_sender = p_creator_user_id then
    raise exception 'self_gift_not_allowed';
  end if;

  if p_context_type is null
     or p_context_type not in ('live', 'post', 'profile') then
    raise exception 'invalid_gift_context'
      using message = 'Unsupported gift context type.';
  end if;

  if not exists (
    select 1 from public.profiles p where p.id = p_creator_user_id
  ) then
    raise exception 'invalid_recipient'
      using message = 'Creator profile not found.';
  end if;

  if p_context_type = 'profile' then
    if p_context_id is null or p_context_id <> p_creator_user_id then
      raise exception 'invalid_gift_context'
        using message = 'Profile gifts must reference the creator profile.';
    end if;
  elsif p_context_type = 'post' then
    if p_context_id is null then
      raise exception 'invalid_gift_context'
        using message = 'Post gifts require a valid post id.';
    end if;
    select p.creator_id into v_owner
    from public.posts p
    where p.id = p_context_id;
    if not found then
      raise exception 'invalid_gift_context'
        using message = 'Gift post was not found.';
    end if;
    if v_owner is distinct from p_creator_user_id then
      raise exception 'invalid_gift_context'
        using message = 'Gift post does not belong to this creator.';
    end if;
  elsif p_context_type = 'live' then
    if p_context_id is null then
      raise exception 'invalid_gift_context'
        using message = 'Live gifts require a valid stream id.';
    end if;
    select ls.host_id, ls.status into v_owner, v_live_status
    from public.live_streams ls
    where ls.id = p_context_id;
    if not found then
      raise exception 'invalid_gift_context'
        using message = 'Gift live stream was not found.';
    end if;
    if v_owner is distinct from p_creator_user_id then
      raise exception 'invalid_gift_context'
        using message = 'Gift live stream does not belong to this creator.';
    end if;
    if coalesce(v_live_status, '') = 'ended' then
      raise exception 'invalid_gift_context'
        using message = 'Cannot gift on an ended live stream.';
    end if;
  end if;

  select id into v_row_id
  from public.creator_gifts cg
  where cg.idempotency_key = p_idempotency_key;
  if v_row_id is not null then
    return v_row_id;
  end if;

  select * into it from public.shop_items si where si.id = p_gift_item_id;
  if not found or it.type is distinct from 'gift' then
    raise exception 'item_not_active';
  end if;

  if not it.is_active then
    raise exception 'item_not_active';
  end if;

  if not (p_context_type::text = any (coalesce(it.gift_contexts, array[]::text[]))) then
    raise exception 'item_not_active';
  end if;

  v_price := it.spark_price;
  if v_price is null or v_price <= 0 then
    raise exception 'item_not_active';
  end if;

  perform public.assert_platform_rate_limit(
    v_sender, 'creator_gift_send', p_creator_user_id, null, null,
    jsonb_build_object('spark_price', v_price, 'context_type', p_context_type)
  );
  perform public.assert_platform_rate_limit(
    v_sender, 'creator_gift_same_creator', p_creator_user_id, null, null,
    jsonb_build_object('spark_price', v_price, 'context_type', p_context_type)
  );

  v_diamonds := public._economy_sparks_to_diamonds(v_price);
  v_hold := public._economy_diamond_hold_days();
  v_release := case
    when v_hold > 0 then now() + make_interval(days => v_hold)
    else null
  end;

  v_spark_type := case p_context_type
    when 'live' then 'spark_debit_gift_live'
    when 'post' then 'spark_debit_gift_post'
    else 'spark_debit_gift_profile'
  end;

  v_dia_type := case p_context_type
    when 'live' then 'diamond_earn_live'
    when 'post' then 'diamond_earn_post'
    else 'diamond_earn_profile'
  end;

  v_spark_txn := p_idempotency_key || ':spark';
  v_dia_txn := p_idempotency_key || ':diamond';

  insert into public.wallet_transactions (
    user_id, wallet_type, transaction_type, direction, amount, status,
    source_type, source_id, idempotency_key,
    metadata
  )
  values (
    v_sender,
    'sparks',
    v_spark_type,
    'debit',
    v_price::bigint,
    'posted',
    'shop_item',
    p_gift_item_id,
    v_spark_txn,
    jsonb_build_object(
      'creator_user_id', p_creator_user_id,
      'context_type', p_context_type,
      'context_id', p_context_id
    )
  )
  returning id into v_sid;

  insert into public.wallet_transactions (
    creator_id, wallet_type, transaction_type, direction, amount, status,
    source_type, source_id, reserve_release_at, idempotency_key,
    metadata
  )
  values (
    p_creator_user_id,
    'diamonds',
    v_dia_type,
    'credit',
    greatest(v_diamonds, 0)::bigint,
    'posted',
    'shop_item',
    p_gift_item_id,
    v_release,
    v_dia_txn,
    jsonb_build_object(
      'sender_user_id', v_sender,
      'sparks_spent', v_price,
      'context_type', p_context_type,
      'context_id', p_context_id
    )
  )
  returning id into v_cid;

  insert into public.creator_gifts (
    gift_item_id, sender_user_id, creator_user_id, context_type, context_id,
    sparks_spent, diamonds_earned, sender_wallet_txn_id, creator_wallet_txn_id,
    status, idempotency_key
  )
  values (
    p_gift_item_id, v_sender, p_creator_user_id, p_context_type, p_context_id,
    v_price, greatest(v_diamonds, 0), v_sid, v_cid,
    'posted', p_idempotency_key
  )
  returning id into v_row_id;

  perform public._record_clip_gift_attribution(
    v_row_id,
    p_context_type,
    p_context_id,
    p_creator_user_id,
    v_price,
    greatest(v_diamonds, 0)
  );

  perform public._economy_user_notify(
    p_creator_user_id,
    'diamonds_earned',
    'You earned Diamonds',
    format('+%s Diamonds from a gift', greatest(v_diamonds, 0)),
    jsonb_build_object('creator_gift_id', v_row_id, 'spark_tx', v_sid)
  );

  return v_row_id;
exception
  when unique_violation then
    select cg.id into v_row_id from public.creator_gifts cg where cg.idempotency_key = p_idempotency_key;
    if v_row_id is null then
      raise;
    end if;
    return v_row_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Pulse Board RPC — observed duplicate limit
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

    perform public.assert_platform_observed_limit(
      v_user, 'pulse_board_duplicate_message', v_dup_count + 1, p_profile_owner_id, null, null,
      jsonb_build_object('normalized', left(v_norm, 80))
    );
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
