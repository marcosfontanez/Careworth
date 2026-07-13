-- ============================================================================
-- 332: World Chocolate Day 2026 charity border (IAP $1.99) — No Kid Hungry
--
-- July shop trio: free July 4th (326), charity World Chocolate Day (this),
-- premium Shark Week (331).
--
-- July 1 handoff (2026-07-01 04:00 UTC):
--   • World Chocolate Day goes live (release_at below).
--   • June charity borders retire to archive — Pride + Juneteenth (230 + block below).
--
-- Asset: assets/images/pulse-rings/world-chocolate-day-2026-border.png
-- Store: create matching IAP products for the SKU ids below in App Store Connect + Play Console.
-- ============================================================================

insert into public.border_collections (slug, name, description, collection_type, season_code, is_retired)
values (
  'collection_world_chocolate_day_2026',
  'World Chocolate Day 2026',
  'World Chocolate Day — charity collaboration supporting No Kid Hungry.',
  'seasonal',
  '2026-world-chocolate-day',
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
  'border-world-chocolate-day-2026-charity',
  'border',
  'borders',
  'World Chocolate Day Charity Border',
  'Sweeten your avatar for World Chocolate Day with this ornate chocolate-ring border — liquid cocoa swirls, gold-trimmed bars, truffles, cocoa pods, and a world-map heart dripping with chocolate. PulseVerse donates proceeds from each $1.99 purchase to No Kid Hungry (https://www.nokidhungry.org/) — a campaign by Share Our Strength working to end childhood hunger in America through school meals, summer meal programs, and resources that help families feed kids year-round. Thank you for celebrating with us and supporting their work. '
    || 'Available in the Pulse Shop through July 31, 2026 at 11:59 PM Eastern. After that, this border retires permanently—you can browse it under Retired, but it will no longer be available to purchase.',
  'epic',
  'epic',
  null,
  null,
  null,
  null,
  '$1.99',
  'com.pulseverse.border.world_chocolate_day_2026.ios',
  'com.pulseverse.border.world_chocolate_day_2026.android',
  true,
  true,
  true,
  3,
  null,
  jsonb_build_object(
    'pulse_frame_slug', 'world-chocolate-day-2026-border',
    'internal_item_number', 'PV-SHOP-BORDER-2026-WORLD-CHOCOLATE-DAY-001',
    'internal_sku_code', 'PULSE-IAP-BORDER-WORLD-CHOCOLATE-DAY-2026',
    'charity_name', 'No Kid Hungry',
    'charity_url', 'https://www.nokidhungry.org/',
    'ring_color', '#D4A63A',
    'preview_ring_color', '#F5C518',
    'event_note', 'July 2026 charity border — live from July 1; proceeds to No Kid Hungry',
    'catalog_releases_at_utc', '2026-07-01T04:00:00Z',
    'catalog_retires_at_utc', '2026-08-01T03:59:59Z'
  ),
  (select id from public.border_collections c where c.slug = 'collection_world_chocolate_day_2026' limit 1),
  'shop',
  'enhanced',
  'limited',
  'direct_purchase',
  false,
  true,
  true,
  false,
  'direct_purchase',
  false,
  52,
  '2026-world-chocolate-day',
  timestamptz '2026-07-01T04:00:00Z',
  timestamptz '2026-08-01T03:59:59Z'
)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  rarity = excluded.rarity,
  rarity_tier = excluded.rarity_tier,
  real_money_display_price = excluded.real_money_display_price,
  store_product_id_ios = excluded.store_product_id_ios,
  store_product_id_android = excluded.store_product_id_android,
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
  'world-chocolate-day-2026-border',
  'World Chocolate Day 2026',
  'No Kid Hungry — ending childhood hunger through school and summer meals (nokidhungry.org). Matches the Pulse Shop World Chocolate Day charity border.',
  'campaign',
  'epic',
  'Charity · Pulse Shop · July 2026',
  '2026-07-01',
  '#D4A63A',
  'rgba(212, 166, 58, 0.45)',
  'World Chocolate Day',
  56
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

-- ─── July 1: retire June charity borders (Pride + Juneteenth) ───────────────
-- Idempotent with migration 230 — ensures the handoff even if 230 was skipped.

update public.shop_items
set
  expires_at = timestamptz '2026-07-01T03:59:59Z',
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'catalog_retires_at_utc', '2026-07-01T03:59:59Z'
  ),
  updated_at = now()
where slug in ('border-pride-month-2026', 'border-juneteenth-2026-charity')
  and now() < timestamptz '2026-07-01T04:00:00Z';

update public.shop_items
set
  is_active = false,
  is_retired = true,
  availability_status = 'retired',
  is_shop_item = false,
  is_giftable = false,
  store_product_id_ios = null,
  store_product_id_android = null,
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'retired_catalog_visible', true,
    'free_in_shop', false,
    'retired_reason', 'seasonal_window_ended',
    'retired_note', 'June 2026 charity border — retired after June 30, 2026',
    'event_note', 'June 2026 charity — retired archive (browse only)'
  ),
  updated_at = now()
where slug in ('border-pride-month-2026', 'border-juneteenth-2026-charity')
  and now() >= timestamptz '2026-07-01T04:00:00Z';

update public.border_collections
set
  is_retired = true,
  updated_at = now()
where slug in ('collection_pride_2026', 'collection_juneteenth_2026')
  and now() >= timestamptz '2026-07-01T04:00:00Z';

-- After July ends: move World Chocolate Day to Retired tab
update public.shop_items
set
  is_active = false,
  is_retired = true,
  availability_status = 'retired',
  is_shop_item = false,
  is_giftable = false,
  store_product_id_ios = null,
  store_product_id_android = null,
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'retired_catalog_visible', true,
    'retired_reason', 'seasonal_window_ended',
    'retired_note', 'July 2026 charity border — retired after July 31, 2026',
    'event_note', 'World Chocolate Day — retired archive'
  ),
  updated_at = now()
where slug = 'border-world-chocolate-day-2026-charity'
  and now() >= timestamptz '2026-08-01T04:00:00Z';

update public.border_collections
set
  is_retired = true,
  updated_at = now()
where slug = 'collection_world_chocolate_day_2026'
  and now() >= timestamptz '2026-08-01T04:00:00Z';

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
  where si.slug = 'border-world-chocolate-day-2026-charity'
    and si.type = 'border'
  limit 1;

  if v_shop_item_id is null then
    raise exception 'Shop item border-world-chocolate-day-2026-charity not found';
  end if;

  if not exists (
    select 1 from public.user_inventory ui
    where ui.user_id = v_user_id and ui.shop_item_id = v_shop_item_id
  ) then
    v_key := 'admin_qa:world_chocolate_day:' || v_user_id::text;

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
          'shop_slug', 'border-world-chocolate-day-2026-charity',
          'note', 'Admin QA grant — World Chocolate Day 2026 charity border'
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
      jsonb_build_object('note', 'Admin QA grant — World Chocolate Day 2026 charity border')
    )
    on conflict (user_id, shop_item_id) do nothing
    returning id into v_inventory_id;
  end if;

  perform public._economy_sync_user_pulse_frame_from_shop_item(v_user_id, v_shop_item_id);

  raise notice 'World Chocolate Day 2026 charity border granted to % (%)', v_user_id, v_email;
end
$$;
