-- 330: Shark Week 2026 — animated collectible avatar border + admin QA grant.
-- July premium IAP + featured hero: migration 331 (release_at gates shop until July 1).

insert into public.border_collections (slug, name, description, collection_type, season_code, is_retired)
values (
  'collection_shark_week_2026',
  'Shark Week 2026',
  'Premium animated ocean predator frame — metallic fins, chomp animation, Shark Week crest.',
  'seasonal',
  '2026-shark-week',
  false
)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  season_code = excluded.season_code,
  updated_at = now();

insert into public.shop_items (
  slug, type, category, name, description, rarity, rarity_tier,
  image_url, animation_url,
  spark_price, spark_amount, real_money_display_price,
  store_product_id_ios, store_product_id_android,
  is_active, is_giftable, is_limited, sort_order, gift_contexts, metadata,
  collection_id, source_type, visual_tier, availability_status, unlock_method,
  is_animated, is_tradable, is_shop_item, is_earned_only, price_type,
  is_retired, prestige_score, season_code,
  release_at, expires_at
)
values (
  'border-shark-week-2026',
  'border',
  'borders',
  'Shark Week 2026',
  'A premium animated Shark Week avatar border — metallic blue armor, ocean waves, and a living shark that lunges for a quick chomp before settling back into idle. Collectible PulseVerse drop.',
  'legendary',
  'legendary',
  null,
  null,
  null,
  null,
  null,
  null,
  null,
  true,
  true,
  true,
  3,
  null,
  jsonb_build_object(
    'pulse_frame_slug', 'shark-week-2026-border',
    'featured', false,
    'animated_layers', true,
    'ring_color', '#22D3EE',
    'preview_ring_color', '#38BDF8',
    'event_note', 'Shark Week 2026 animated collectible',
    'internal_item_number', 'PV-SHOP-BORDER-2026-SHARK-WEEK-001',
    'internal_sku_code', 'PULSE-BORDER-SHARK-WEEK-2026'
  ),
  (select id from public.border_collections c where c.slug = 'collection_shark_week_2026' limit 1),
  'event_reward',
  'animated',
  'active',
  'direct_purchase',
  true,
  true,
  false,
  false,
  'reward_only',
  false,
  88,
  '2026-shark-week',
  timestamptz '2026-07-01T04:00:00Z',
  null
)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  rarity = excluded.rarity,
  rarity_tier = excluded.rarity_tier,
  spark_price = excluded.spark_price,
  is_active = excluded.is_active,
  is_giftable = excluded.is_giftable,
  is_limited = excluded.is_limited,
  sort_order = excluded.sort_order,
  metadata = excluded.metadata,
  collection_id = excluded.collection_id,
  source_type = excluded.source_type,
  visual_tier = excluded.visual_tier,
  availability_status = excluded.availability_status,
  unlock_method = excluded.unlock_method,
  is_animated = excluded.is_animated,
  is_tradable = excluded.is_tradable,
  is_shop_item = excluded.is_shop_item,
  is_earned_only = excluded.is_earned_only,
  price_type = excluded.price_type,
  is_retired = excluded.is_retired,
  prestige_score = excluded.prestige_score,
  season_code = excluded.season_code,
  release_at = excluded.release_at,
  expires_at = excluded.expires_at,
  updated_at = now();

insert into public.pulse_avatar_frames (
  slug,
  label,
  subtitle,
  prize_tier,
  rarity_tier,
  acquisition_tag,
  month_start,
  ring_color,
  glow_color,
  ring_caption,
  sort_order
)
values (
  'shark-week-2026-border',
  'Shark Week 2026',
  'Animated collectible — metallic shark armor with ocean chomp FX.',
  'campaign',
  'legendary',
  'Shark Week · animated collectible',
  '2026-07-01',
  '#22D3EE',
  'rgba(56, 189, 248, 0.55)',
  'Shark Week',
  54
)
on conflict (slug) do update set
  label = excluded.label,
  subtitle = excluded.subtitle,
  prize_tier = excluded.prize_tier,
  rarity_tier = excluded.rarity_tier,
  acquisition_tag = excluded.acquisition_tag,
  month_start = excluded.month_start,
  ring_color = excluded.ring_color,
  glow_color = excluded.glow_color,
  ring_caption = excluded.ring_caption,
  sort_order = excluded.sort_order;

create or replace function public._economy_sync_user_pulse_frame_from_shop_item(
  p_user_id uuid,
  p_shop_item_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta jsonb;
  v_shop_slug text;
  v_slug text;
  v_frame_id uuid;
begin
  if p_user_id is null or p_shop_item_id is null then
    return;
  end if;

  select si.metadata, si.slug
  into v_meta, v_shop_slug
  from public.shop_items si
  where si.id = p_shop_item_id
  limit 1;

  if not found then
    return;
  end if;

  v_slug := nullif(trim(coalesce(v_meta->>'pulse_frame_slug', '')), '');

  if v_slug is null and v_shop_slug is not null then
    v_slug := case lower(v_shop_slug)
      when 'border-pride-month-2026' then 'pride-month-2026-border'
      when 'border_pride_month_2026' then 'pride-month-2026-border'
      when 'border_beta_pioneer' then 'beta-tester-border'
      when 'beta-pioneer' then 'beta-tester-border'
      when 'border-mothers-day-2026' then 'mothers-day-2026-border'
      when 'border_mothers_day_2026' then 'mothers-day-2026-border'
      when 'border-fathers-day-2026' then 'fathers-day-2026-border'
      when 'border_fathers_day_2026' then 'fathers-day-2026-border'
      when 'border-july-4th-2026-free' then 'july-4th-2026-border'
      when 'border_july_4th_2026_free' then 'july-4th-2026-border'
      when 'border-emerald-renewal-may-2026' then 'emerald-renewal-may-2026-border'
      when 'border_emerald_renewal_may_2026' then 'emerald-renewal-may-2026-border'
      when 'border-juneteenth-2026-charity' then 'juneteenth-2026-border'
      when 'border_juneteenth_2026_charity' then 'juneteenth-2026-border'
      when 'border-retro-80s-neon' then 'retro-80s-neon-border'
      when 'border_retro_80s_neon' then 'retro-80s-neon-border'
      when 'border-healthcare-horror-stories' then 'healthcare-horror-stories-border'
      when 'border_healthcare_horror_stories' then 'healthcare-horror-stories-border'
      when 'border-shark-week-2026' then 'shark-week-2026-border'
      when 'border_shark_week_2026' then 'shark-week-2026-border'
      else null
    end;
  end if;

  if v_slug is null then
    return;
  end if;

  select paf.id
  into v_frame_id
  from public.pulse_avatar_frames paf
  where paf.slug = v_slug
  limit 1;

  if v_frame_id is null then
    return;
  end if;

  insert into public.user_pulse_avatar_frames (user_id, frame_id, leaderboard_rank, grant_source)
  values (p_user_id, v_frame_id, 0, 'shop')
  on conflict (user_id, frame_id) do nothing;
end;
$$;

create or replace function public.economy_equip_border(p_inventory_item_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_user uuid;
  v_item uuid;
  si_type text;
  v_shop_slug text;
  v_meta jsonb;
  v_slug text;
  v_frame_id uuid;
begin
  if v_uid is null then
    raise exception 'not_allowed';
  end if;

  select ui.user_id, ui.shop_item_id
  into v_user, v_item
  from public.user_inventory ui
  where ui.id = p_inventory_item_id
  for update;

  if not found or v_user is distinct from v_uid then
    raise exception 'not_allowed';
  end if;

  select type into si_type from public.shop_items where id = v_item;
  if si_type is distinct from 'border' then
    raise exception 'item_not_active';
  end if;

  update public.user_inventory
  set is_equipped = false
  where user_id = v_uid and item_kind = 'border';

  update public.user_inventory
  set is_equipped = true
  where id = p_inventory_item_id and user_id = v_uid;

  select si.slug, si.metadata
  into v_shop_slug, v_meta
  from public.shop_items si
  where si.id = v_item;

  v_slug := nullif(trim(coalesce(v_meta->>'pulse_frame_slug', '')), '');
  if v_slug is null and v_shop_slug is not null then
    v_slug := case lower(trim(coalesce(v_shop_slug, '')))
      when 'border-pride-month-2026' then 'pride-month-2026-border'
      when 'border_pride_month_2026' then 'pride-month-2026-border'
      when 'border_beta_pioneer' then 'beta-tester-border'
      when 'beta-pioneer' then 'beta-tester-border'
      when 'border-mothers-day-2026' then 'mothers-day-2026-border'
      when 'border_mothers_day_2026' then 'mothers-day-2026-border'
      when 'border-fathers-day-2026' then 'fathers-day-2026-border'
      when 'border_fathers_day_2026' then 'fathers-day-2026-border'
      when 'border-july-4th-2026-free' then 'july-4th-2026-border'
      when 'border_july_4th_2026_free' then 'july-4th-2026-border'
      when 'border-emerald-renewal-may-2026' then 'emerald-renewal-may-2026-border'
      when 'border_emerald_renewal_may_2026' then 'emerald-renewal-may-2026-border'
      when 'border-juneteenth-2026-charity' then 'juneteenth-2026-border'
      when 'border_juneteenth_2026_charity' then 'juneteenth-2026-border'
      when 'border-retro-80s-neon' then 'retro-80s-neon-border'
      when 'border_retro_80s_neon' then 'retro-80s-neon-border'
      when 'border-healthcare-horror-stories' then 'healthcare-horror-stories-border'
      when 'border_healthcare_horror_stories' then 'healthcare-horror-stories-border'
      when 'border-shark-week-2026' then 'shark-week-2026-border'
      when 'border_shark_week_2026' then 'shark-week-2026-border'
      else null
    end;
  end if;

  if v_slug is not null then
    select paf.id
    into v_frame_id
    from public.pulse_avatar_frames paf
    where paf.slug = v_slug
    limit 1;

    if v_frame_id is not null then
      update public.profiles
      set selected_pulse_avatar_frame_id = v_frame_id
      where id = v_uid;
    end if;
  end if;
end;
$$;

-- Admin QA grant: marcosfontanez@gmail.com
do $$
declare
  v_user_id uuid;
  v_shop_item_id uuid;
  v_inventory_id uuid;
  v_tx uuid;
  v_key text;
  v_email constant text := 'marcosfontanez@gmail.com';
begin
  select u.id into v_user_id
  from auth.users u
  where lower(u.email) = lower(v_email)
  limit 1;

  if v_user_id is null then
    raise notice 'Skip admin grant — no auth.users row for %', v_email;
    return;
  end if;

  select si.id into v_shop_item_id
  from public.shop_items si
  where si.slug = 'border-shark-week-2026'
    and si.type = 'border'
  limit 1;

  if v_shop_item_id is null then
    raise exception 'Shop item border-shark-week-2026 not found';
  end if;

  if not exists (
    select 1 from public.user_inventory ui
    where ui.user_id = v_user_id and ui.shop_item_id = v_shop_item_id
  ) then
    v_key := 'admin_qa:shark_week:' || v_user_id::text;

    begin
      insert into public.wallet_transactions (
        user_id, wallet_type, transaction_type, direction, amount, status,
        source_type, source_id, idempotency_key, metadata
      )
      values (
        v_user_id,
        'border',
        'admin_adjustment',
        'credit',
        1,
        'posted',
        'admin',
        v_user_id,
        v_key,
        jsonb_build_object(
          'shop_item_id', v_shop_item_id,
          'shop_slug', 'border-shark-week-2026',
          'note', 'Admin QA grant — Shark Week 2026 animated border'
        )
      )
      returning id into v_tx;
    exception
      when unique_violation then
        select wt.id into v_tx
        from public.wallet_transactions wt
        where wt.idempotency_key = v_key;
    end;

    insert into public.user_inventory (
      user_id, shop_item_id, item_kind, acquisition_source, acquisition_txn_id, metadata
    )
    values (
      v_user_id,
      v_shop_item_id,
      'border',
      'admin_grant',
      v_tx,
      jsonb_build_object('note', 'Admin QA grant — Shark Week 2026 animated border')
    )
    on conflict (user_id, shop_item_id) do nothing
    returning id into v_inventory_id;
  end if;

  perform public._economy_sync_user_pulse_frame_from_shop_item(v_user_id, v_shop_item_id);

  raise notice 'Shark Week 2026 border granted to % (%)', v_user_id, v_email;
end
$$;
