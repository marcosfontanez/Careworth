-- ============================================================================
-- 317: Retro 80s Theme Pack — entitlements, legendary border, banner selection,
--      IAP bundle fulfillment (grants border inventory + theme + banner key).
-- Store SKUs: com.pulseverse.theme.retro_80s.{ios,android}
-- ============================================================================

-- ─── Entitlements ───────────────────────────────────────────────────────────
create table if not exists public.user_theme_pack_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  pack_key text not null,
  granted_at timestamptz not null default now(),
  purchase_receipt_id uuid references public.purchase_receipts (id) on delete set null,
  constraint user_theme_pack_entitlements_pack_key_check check (
    pack_key in ('theme_pack_retro_80s')
  ),
  constraint user_theme_pack_entitlements_user_pack_key unique (user_id, pack_key)
);

create index if not exists user_theme_pack_entitlements_user_id_idx
  on public.user_theme_pack_entitlements (user_id);

comment on table public.user_theme_pack_entitlements is
  'Server-owned theme pack unlocks (IAP fulfillment). Client must not insert directly.';

alter table public.user_theme_pack_entitlements enable row level security;

drop policy if exists user_theme_pack_entitlements_select_own on public.user_theme_pack_entitlements;
create policy user_theme_pack_entitlements_select_own
  on public.user_theme_pack_entitlements
  for select
  to authenticated
  using (user_id = auth.uid());

-- ─── Profile banner selection (catalog key vs custom upload) ───────────────
alter table public.profiles
  add column if not exists selected_banner_key text;

comment on column public.profiles.selected_banner_key is
  'Premium catalog banner key when active (e.g. retro_80s_banner). Null = custom upload or theme gradient.';

alter table public.profiles
  drop constraint if exists profiles_selected_banner_key_check;

-- Later theme-pack migrations may have been applied manually first; clear unknown keys
-- so this constraint can attach. Entitled users re-select banners after fulfillment.
update public.profiles
set selected_banner_key = null
where selected_banner_key is not null
  and selected_banner_key not in ('retro_80s_banner');

alter table public.profiles
  add constraint profiles_selected_banner_key_check check (
    selected_banner_key is null
    or selected_banner_key in ('retro_80s_banner')
  );

-- ─── Allow retro_80s theme keys when entitled ───────────────────────────────
alter table public.profiles
  drop constraint if exists profiles_app_theme_key_check;

alter table public.profiles
  add constraint profiles_app_theme_key_check check (
    app_theme_key is null
    or app_theme_key in ('pulse_dark', 'pulse_light', 'pink_glow', 'blue_pulse', 'retro_80s')
  );

alter table public.profiles
  drop constraint if exists profiles_profile_theme_key_check;

alter table public.profiles
  add constraint profiles_profile_theme_key_check check (
    profile_theme_key is null
    or profile_theme_key in ('pulse_dark', 'pulse_light', 'pink_glow', 'blue_pulse', 'retro_80s')
  );

-- ─── Validate premium customization on profile updates ──────────────────────
create or replace function public.trg_profiles_validate_theme_pack_customization()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op <> 'UPDATE' then
    return new;
  end if;

  if new.selected_banner_key is distinct from old.selected_banner_key
     and new.selected_banner_key = 'retro_80s_banner' then
    if not exists (
      select 1
      from public.user_theme_pack_entitlements e
      where e.user_id = new.id
        and e.pack_key = 'theme_pack_retro_80s'
    ) then
      raise exception 'theme_pack_not_owned';
    end if;
  end if;

  if (
    new.app_theme_key is distinct from old.app_theme_key
    and new.app_theme_key = 'retro_80s'
  ) or (
    new.profile_theme_key is distinct from old.profile_theme_key
    and new.profile_theme_key = 'retro_80s'
  ) then
    if not exists (
      select 1
      from public.user_theme_pack_entitlements e
      where e.user_id = new.id
        and e.pack_key = 'theme_pack_retro_80s'
    ) then
      raise exception 'theme_pack_not_owned';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_validate_theme_pack_customization on public.profiles;
create trigger trg_profiles_validate_theme_pack_customization
  before update on public.profiles
  for each row
  execute function public.trg_profiles_validate_theme_pack_customization();

-- ─── Pulse frame + border collection ────────────────────────────────────────
insert into public.border_collections (slug, name, description, collection_type, season_code, is_retired)
values (
  'collection_retro_80s_theme_pack',
  'Retro 80s Theme Pack',
  'Legendary synthwave frame included with the Retro 80s collectible theme pack.',
  'shop',
  '2026-retro-80s',
  false
)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  collection_type = excluded.collection_type,
  season_code = excluded.season_code,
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
  'retro-80s-neon-border',
  'Retro 80s Neon Frame',
  'Legendary synthwave ring — neon pink, electric cyan, and retro arcade energy.',
  'exclusive',
  'legendary',
  'Legendary · Retro 80s Theme Pack',
  '2026-06-01',
  '#00E7FF',
  '#FF2D9A',
  '80s',
  52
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

-- Pack-only border row (granted via theme pack — not sold standalone in shop grid)
insert into public.shop_items (
  slug, type, category, name, description, rarity, rarity_tier,
  image_url, animation_url,
  spark_price, spark_amount, real_money_display_price,
  store_product_id_ios, store_product_id_android,
  is_active, is_giftable, is_limited, sort_order, gift_contexts, metadata,
  collection_id, source_type, visual_tier, availability_status, unlock_method,
  is_animated, is_tradable, is_shop_item, is_earned_only, price_type,
  is_retired, prestige_score, season_code
)
values (
  'border-retro-80s-neon',
  'border',
  'borders',
  'Retro 80s Neon Frame',
  'Legendary synthwave profile frame with neon pink, electric cyan, violet glow, and retro arcade energy. Included with the Retro 80s Theme Pack.',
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
  false,
  false,
  90,
  null,
  jsonb_build_object(
    'pulse_frame_slug', 'retro-80s-neon-border',
    'theme_pack_key', 'theme_pack_retro_80s',
    'theme_pack_only', true,
    'internal_item_number', 'PV-THEME-PACK-BORDER-RETRO-80S-001'
  ),
  (select id from public.border_collections c where c.slug = 'collection_retro_80s_theme_pack' limit 1),
  'shop',
  'animated',
  'exclusive',
  'event_unlock',
  true,
  false,
  false,
  true,
  'reward_only',
  false,
  78,
  '2026-retro-80s'
)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  rarity = excluded.rarity,
  rarity_tier = excluded.rarity_tier,
  metadata = excluded.metadata,
  collection_id = excluded.collection_id,
  source_type = excluded.source_type,
  visual_tier = excluded.visual_tier,
  availability_status = excluded.availability_status,
  unlock_method = excluded.unlock_method,
  is_animated = excluded.is_animated,
  is_shop_item = excluded.is_shop_item,
  is_earned_only = excluded.is_earned_only,
  price_type = excluded.price_type,
  prestige_score = excluded.prestige_score,
  season_code = excluded.season_code,
  updated_at = now();

-- Theme pack IAP bundle
insert into public.shop_items (
  slug, type, category, name, description, rarity, rarity_tier,
  image_url, animation_url,
  spark_price, spark_amount, real_money_display_price,
  store_product_id_ios, store_product_id_android,
  is_active, is_giftable, is_limited, sort_order, gift_contexts, metadata,
  collection_id, source_type, visual_tier, availability_status, unlock_method,
  is_animated, is_tradable, is_shop_item, is_earned_only, price_type,
  is_retired, prestige_score, season_code
)
values (
  'theme-pack-retro-80s',
  'bundle',
  'theme_packs',
  'Retro 80s Theme Pack',
  'Collectible synthwave pack — Retro 80s app theme, premium My Pulse banner, legendary neon profile border, and full premium UI styling.',
  'legendary',
  'legendary',
  null,
  null,
  null,
  null,
  '$4.99',
  'com.pulseverse.theme.retro_80s.ios',
  'com.pulseverse.theme.retro_80s.android',
  true,
  false,
  false,
  2,
  null,
  jsonb_build_object(
    'theme_pack_key', 'theme_pack_retro_80s',
    'theme_key', 'retro_80s',
    'banner_key', 'retro_80s_banner',
    'included_border_shop_slug', 'border-retro-80s-neon',
    'internal_item_number', 'PV-THEME-PACK-RETRO-80S-001'
  ),
  null, -- shop_items_collection_border_only: collection_id only for type = border
  'shop',
  'animated',
  'active',
  'direct_purchase',
  true,
  false,
  true,
  false,
  'direct_purchase',
  false,
  80,
  '2026-retro-80s'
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
  metadata = excluded.metadata,
  collection_id = null,
  source_type = excluded.source_type,
  visual_tier = excluded.visual_tier,
  availability_status = excluded.availability_status,
  unlock_method = excluded.unlock_method,
  is_shop_item = excluded.is_shop_item,
  prestige_score = excluded.prestige_score,
  season_code = excluded.season_code,
  updated_at = now();

-- Extend pulse-frame sync slug map for pack border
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
      when 'border-emerald-renewal-may-2026' then 'emerald-renewal-may-2026-border'
      when 'border_emerald_renewal_may_2026' then 'emerald-renewal-may-2026-border'
      when 'border-retro-80s-neon' then 'retro-80s-neon-border'
      when 'border_retro_80s_neon' then 'retro-80s-neon-border'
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

-- Theme pack IAP fulfillment
create or replace function public.economy_grant_theme_pack_from_valid_receipt(
  p_purchase_receipt_id uuid,
  p_shop_item_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.purchase_receipts%rowtype;
  it public.shop_items%rowtype;
  v_border_item public.shop_items%rowtype;
  v_expected text;
  v_tx uuid;
  v_key text := 'theme_pack:' || p_purchase_receipt_id::text || ':' || p_shop_item_id::text;
  v_now timestamptz := now();
  v_pack_key text;
  v_theme_key text;
  v_banner_key text;
  v_border_slug text;
  v_inv_id uuid;
  v_already boolean := false;
begin
  select * into r
  from public.purchase_receipts pr
  where pr.id = p_purchase_receipt_id
  for update;

  if not found then
    raise exception 'invalid_receipt';
  end if;

  if auth.uid() is distinct from r.user_id and not public._economy_is_admin() then
    raise exception 'not_allowed';
  end if;

  if r.validation_status is distinct from 'valid' then
    raise exception 'invalid_receipt';
  end if;

  select * into it from public.shop_items si where si.id = p_shop_item_id;
  if not found or it.type is distinct from 'bundle' then
    raise exception 'item_not_active';
  end if;

  if not it.is_active and not public._economy_is_admin() then
    raise exception 'item_not_active';
  end if;

  v_expected := case r.platform
    when 'ios' then it.store_product_id_ios
    else it.store_product_id_android
  end;
  if r.store_product_id is distinct from v_expected then
    raise exception 'invalid_receipt';
  end if;

  if coalesce(r.shop_item_id, p_shop_item_id) is distinct from p_shop_item_id then
    raise exception 'invalid_receipt';
  end if;

  v_pack_key := nullif(trim(coalesce(it.metadata->>'theme_pack_key', '')), '');
  v_theme_key := nullif(trim(coalesce(it.metadata->>'theme_key', '')), '');
  v_banner_key := nullif(trim(coalesce(it.metadata->>'banner_key', '')), '');
  v_border_slug := nullif(trim(coalesce(it.metadata->>'included_border_shop_slug', '')), '');

  if v_pack_key is null or v_theme_key is null then
    raise exception 'item_not_active';
  end if;

  if exists (
    select 1
    from public.user_theme_pack_entitlements e
    where e.user_id = r.user_id
      and e.pack_key = v_pack_key
  ) then
    v_already := true;
  else
    insert into public.user_theme_pack_entitlements (user_id, pack_key, purchase_receipt_id)
    values (r.user_id, v_pack_key, r.id);
  end if;

  if v_border_slug is not null then
    select * into v_border_item
    from public.shop_items si
    where si.slug = v_border_slug
      and si.type = 'border'
    limit 1;

    if found and not exists (
      select 1
      from public.user_inventory ui
      where ui.user_id = r.user_id
        and ui.shop_item_id = v_border_item.id
    ) then
      insert into public.wallet_transactions (
        user_id, wallet_type, transaction_type, direction, amount, status,
        source_type, source_id, idempotency_key, metadata
      )
      values (
        r.user_id,
        'border',
        'border_purchase_self',
        'credit',
        1,
        'posted',
        'purchase_receipt',
        r.id,
        v_key || ':border',
        jsonb_build_object('shop_item_id', v_border_item.id, 'theme_pack_key', v_pack_key)
      )
      returning id into v_tx;

      insert into public.user_inventory (
        user_id, shop_item_id, item_kind, acquisition_source, acquisition_txn_id,
        gifted_by_user_id, gifted_to_user_id, is_transferable
      )
      values (
        r.user_id, v_border_item.id, 'border', 'purchased', v_tx,
        null, null, true
      )
      returning id into v_inv_id;
    else
      select ui.id
      into v_inv_id
      from public.user_inventory ui
      where ui.user_id = r.user_id
        and ui.shop_item_id = v_border_item.id
      limit 1;
    end if;

    if v_inv_id is not null then
      update public.user_inventory
      set is_equipped = false
      where user_id = r.user_id and item_kind = 'border';

      update public.user_inventory
      set is_equipped = true
      where id = v_inv_id and user_id = r.user_id;

      perform public._economy_sync_user_pulse_frame_from_shop_item(r.user_id, v_border_item.id);

      update public.profiles p
      set selected_pulse_avatar_frame_id = paf.id
      from public.pulse_avatar_frames paf
      where p.id = r.user_id
        and paf.slug = coalesce(
          nullif(trim(coalesce(v_border_item.metadata->>'pulse_frame_slug', '')), ''),
          'retro-80s-neon-border'
        );
    end if;
  end if;

  update public.profiles
  set
    app_theme_key = v_theme_key,
    profile_theme_key = v_theme_key,
    selected_banner_key = coalesce(v_banner_key, selected_banner_key),
    updated_at = v_now
  where id = r.user_id;

  update public.purchase_receipts
  set processed_at = coalesce(processed_at, v_now), shop_item_id = p_shop_item_id
  where id = r.id;

  perform public._economy_user_notify(
    r.user_id,
    'theme_pack_purchase_success',
    'Theme pack unlocked',
    it.name,
    jsonb_build_object(
      'pack_key', v_pack_key,
      'theme_key', v_theme_key,
      'banner_key', v_banner_key,
      'border_inventory_id', v_inv_id
    )
  );

  return jsonb_build_object(
    'ok', true,
    'idempotent', v_already,
    'pack_key', v_pack_key,
    'theme_key', v_theme_key,
    'banner_key', v_banner_key,
    'border_inventory_id', v_inv_id
  );
exception
  when unique_violation then
    update public.purchase_receipts
    set processed_at = coalesce(processed_at, now()), shop_item_id = p_shop_item_id
    where id = p_purchase_receipt_id;
    return jsonb_build_object('ok', true, 'idempotent', true);
end;
$$;

comment on function public.economy_grant_theme_pack_from_valid_receipt(uuid, uuid) is
  'Validates IAP receipt for a theme pack bundle, grants entitlement, legendary border inventory, equips border, applies theme + banner keys.';

grant execute on function public.economy_grant_theme_pack_from_valid_receipt(uuid, uuid) to authenticated;
grant execute on function public.economy_grant_theme_pack_from_valid_receipt(uuid, uuid) to service_role;

-- Re-apply column grants (selected_banner_key)
do $$
declare
  col_list text;
begin
  select string_agg(quote_ident(column_name), ', ')
    into col_list
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'profiles'
    and column_name <> 'role_admin';

  execute 'revoke select on public.profiles from authenticated';
  execute format('grant select (%s) on public.profiles to authenticated', col_list);

  execute 'revoke select on public.profiles from anon';
  execute format('grant select (%s) on public.profiles to anon', col_list);
end $$;
