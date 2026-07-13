-- ============================================================================
-- 322: Health Care Horror Stories Theme Pack — entitlements, border, admin grant.
-- Preview catalog in app; server ownership via admin grant / future IAP.
-- ============================================================================

-- ─── Entitlements: allow horror pack key ─────────────────────────────────────
alter table public.user_theme_pack_entitlements
  drop constraint if exists user_theme_pack_entitlements_pack_key_check;

alter table public.user_theme_pack_entitlements
  add constraint user_theme_pack_entitlements_pack_key_check check (
    pack_key in ('theme_pack_retro_80s', 'theme_pack_healthcare_horror_stories')
  );

-- ─── Profile banner + theme keys ───────────────────────────────────────────
alter table public.profiles
  drop constraint if exists profiles_selected_banner_key_check;

alter table public.profiles
  add constraint profiles_selected_banner_key_check check (
    selected_banner_key is null
    or selected_banner_key in (
      'retro_80s_banner',
      'healthcare_horror_stories_banner',
      'theme_gradient'
    )
  );

alter table public.profiles
  drop constraint if exists profiles_app_theme_key_check;

alter table public.profiles
  add constraint profiles_app_theme_key_check check (
    app_theme_key is null
    or app_theme_key in (
      'pulse_dark', 'pulse_light', 'pink_glow', 'blue_pulse',
      'retro_80s', 'healthcare_horror_stories'
    )
  );

alter table public.profiles
  drop constraint if exists profiles_profile_theme_key_check;

alter table public.profiles
  add constraint profiles_profile_theme_key_check check (
    profile_theme_key is null
    or profile_theme_key in (
      'pulse_dark', 'pulse_light', 'pink_glow', 'blue_pulse',
      'retro_80s', 'healthcare_horror_stories'
    )
  );

comment on column public.profiles.selected_banner_key is
  'Active My Pulse banner: pack catalog key, theme_gradient, or null (custom upload when banner_url set).';

-- ─── Validate premium customization on profile updates ──────────────────────
create or replace function public.trg_profiles_validate_theme_pack_customization()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_required_pack text;
begin
  if tg_op <> 'UPDATE' then
    return new;
  end if;

  if new.selected_banner_key is distinct from old.selected_banner_key
     and new.selected_banner_key in ('retro_80s_banner', 'healthcare_horror_stories_banner') then
    v_required_pack := case new.selected_banner_key
      when 'retro_80s_banner' then 'theme_pack_retro_80s'
      when 'healthcare_horror_stories_banner' then 'theme_pack_healthcare_horror_stories'
    end;
    if not exists (
      select 1
      from public.user_theme_pack_entitlements e
      where e.user_id = new.id
        and e.pack_key = v_required_pack
    ) then
      raise exception 'theme_pack_not_owned';
    end if;
  end if;

  if (
    new.app_theme_key is distinct from old.app_theme_key
    and new.app_theme_key in ('retro_80s', 'healthcare_horror_stories')
  ) or (
    new.profile_theme_key is distinct from old.profile_theme_key
    and new.profile_theme_key in ('retro_80s', 'healthcare_horror_stories')
  ) then
    v_required_pack := case coalesce(
      case when new.app_theme_key in ('retro_80s', 'healthcare_horror_stories') then new.app_theme_key end,
      new.profile_theme_key
    )
      when 'retro_80s' then 'theme_pack_retro_80s'
      when 'healthcare_horror_stories' then 'theme_pack_healthcare_horror_stories'
    end;
    if not exists (
      select 1
      from public.user_theme_pack_entitlements e
      where e.user_id = new.id
        and e.pack_key = v_required_pack
    ) then
      raise exception 'theme_pack_not_owned';
    end if;
  end if;

  return new;
end;
$$;

-- ─── Pulse frame + border collection ────────────────────────────────────────
insert into public.border_collections (slug, name, description, collection_type, season_code, is_retired)
values (
  'collection_healthcare_horror_stories_theme_pack',
  'Health Care Horror Stories Theme Pack',
  'Legendary medical-monitor frame included with the Health Care Horror Stories collectible theme pack.',
  'shop',
  '2026-healthcare-horror',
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
  'healthcare-horror-stories-border',
  'Medical Horror Monitor Frame',
  'Emergency pulse ring — cyan ECG arcs, surgical chrome, restrained crimson warning accents.',
  'exclusive',
  'legendary',
  'Legendary · Health Care Horror Stories',
  '2026-06-01',
  '#4DEBFF',
  '#D81E3A',
  'ICU',
  53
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
  'border-healthcare-horror-stories',
  'border',
  'borders',
  'Medical Horror Monitor Frame',
  'Legendary medical-monitor profile frame with cyan ECG glow and emergency crimson accents. Included with the Health Care Horror Stories Theme Pack.',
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
  91,
  null,
  jsonb_build_object(
    'pulse_frame_slug', 'healthcare-horror-stories-border',
    'theme_pack_key', 'theme_pack_healthcare_horror_stories',
    'theme_pack_only', true,
    'internal_item_number', 'PV-THEME-PACK-BORDER-HORROR-001'
  ),
  (select id from public.border_collections c where c.slug = 'collection_healthcare_horror_stories_theme_pack' limit 1),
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
  79,
  '2026-healthcare-horror'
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
  'theme-pack-healthcare-horror-stories',
  'bundle',
  'theme_packs',
  'Health Care Horror Stories Theme Pack',
  'Cinematic horror-hospital collectible — app theme, haunted corridor My Pulse banner, legendary medical monitor profile frame, and premium UI styling.',
  'legendary',
  'legendary',
  null,
  null,
  null,
  null,
  '$4.99',
  'com.pulseverse.theme.healthcare_horror_stories.ios',
  'com.pulseverse.theme.healthcare_horror_stories.android',
  true,
  false,
  false,
  3,
  null,
  jsonb_build_object(
    'theme_pack_key', 'theme_pack_healthcare_horror_stories',
    'theme_key', 'healthcare_horror_stories',
    'banner_key', 'healthcare_horror_stories_banner',
    'included_border_shop_slug', 'border-healthcare-horror-stories',
    'internal_item_number', 'PV-THEME-PACK-HORROR-001'
  ),
  null,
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
  81,
  '2026-healthcare-horror'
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

-- ─── Pulse frame slug map ───────────────────────────────────────────────────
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
      when 'border-healthcare-horror-stories' then 'healthcare-horror-stories-border'
      when 'border_healthcare_horror_stories' then 'healthcare-horror-stories-border'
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

-- ─── Admin grant: both theme packs (lookup bundle by metadata.theme_pack_key) ─
create or replace function public.economy_admin_grant_theme_pack(
  p_user_id uuid default auth.uid(),
  p_pack_key text default 'theme_pack_retro_80s',
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := coalesce(p_user_id, auth.uid());
  v_bundle public.shop_items%rowtype;
  v_border_item public.shop_items%rowtype;
  v_border_slug text;
  v_theme_key text;
  v_banner_key text;
  v_frame_slug text;
  v_inv_id uuid;
  v_already boolean := false;
  v_key text;
begin
  if auth.uid() is null or not public._economy_is_admin() then
    raise exception 'not_allowed';
  end if;

  if v_user_id is null then
    raise exception 'invalid_args';
  end if;

  if not exists (select 1 from public.profiles p where p.id = v_user_id) then
    raise exception 'user_not_found';
  end if;

  if p_pack_key not in ('theme_pack_retro_80s', 'theme_pack_healthcare_horror_stories') then
    raise exception 'unsupported_pack';
  end if;

  select * into v_bundle
  from public.shop_items si
  where si.type = 'bundle'
    and nullif(trim(coalesce(si.metadata->>'theme_pack_key', '')), '') = p_pack_key
  limit 1;

  if not found then
    raise exception 'item_not_found';
  end if;

  v_theme_key := nullif(trim(coalesce(v_bundle.metadata->>'theme_key', '')), '');
  v_banner_key := nullif(trim(coalesce(v_bundle.metadata->>'banner_key', '')), '');
  v_border_slug := nullif(trim(coalesce(v_bundle.metadata->>'included_border_shop_slug', '')), '');

  if v_theme_key is null then
    raise exception 'item_not_active';
  end if;

  if exists (
    select 1
    from public.user_theme_pack_entitlements e
    where e.user_id = v_user_id
      and e.pack_key = p_pack_key
  ) then
    v_already := true;
  else
    insert into public.user_theme_pack_entitlements (user_id, pack_key, purchase_receipt_id)
    values (v_user_id, p_pack_key, null);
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
      where ui.user_id = v_user_id
        and ui.shop_item_id = v_border_item.id
    ) then
      v_key := 'admin_theme_pack:' || v_user_id::text || ':' || p_pack_key;

      insert into public.wallet_transactions (
        user_id, wallet_type, transaction_type, direction, amount, status,
        source_type, source_id, idempotency_key, metadata
      )
      values (
        v_user_id,
        'border',
        'border_purchase_self',
        'credit',
        1,
        'posted',
        'admin',
        auth.uid(),
        v_key || ':border',
        jsonb_build_object(
          'shop_item_id', v_border_item.id,
          'theme_pack_key', p_pack_key,
          'granted_by_admin', auth.uid(),
          'note', p_note
        )
      );

      insert into public.user_inventory (
        user_id, shop_item_id, item_kind, acquisition_source, acquisition_txn_id,
        gifted_by_user_id, gifted_to_user_id, is_transferable
      )
      values (
        v_user_id, v_border_item.id, 'border', 'purchased', null,
        null, null, true
      )
      returning id into v_inv_id;
    else
      select ui.id
      into v_inv_id
      from public.user_inventory ui
      where ui.user_id = v_user_id
        and ui.shop_item_id = v_border_item.id
      limit 1;
    end if;

    if v_inv_id is not null then
      update public.user_inventory
      set is_equipped = false
      where user_id = v_user_id and item_kind = 'border';

      update public.user_inventory
      set is_equipped = true
      where id = v_inv_id and user_id = v_user_id;

      perform public._economy_sync_user_pulse_frame_from_shop_item(v_user_id, v_border_item.id);

      v_frame_slug := coalesce(
        nullif(trim(coalesce(v_border_item.metadata->>'pulse_frame_slug', '')), ''),
        case p_pack_key
          when 'theme_pack_retro_80s' then 'retro-80s-neon-border'
          when 'theme_pack_healthcare_horror_stories' then 'healthcare-horror-stories-border'
        end
      );

      update public.profiles p
      set selected_pulse_avatar_frame_id = paf.id
      from public.pulse_avatar_frames paf
      where p.id = v_user_id
        and paf.slug = v_frame_slug;
    end if;
  end if;

  update public.profiles
  set
    app_theme_key = v_theme_key,
    profile_theme_key = v_theme_key,
    selected_banner_key = coalesce(v_banner_key, selected_banner_key),
    updated_at = now()
  where id = v_user_id;

  return jsonb_build_object(
    'ok', true,
    'already_owned', v_already,
    'user_id', v_user_id,
    'pack_key', p_pack_key,
    'theme_key', v_theme_key,
    'banner_key', v_banner_key
  );
end;
$$;

-- ─── Ensure pack border inventory (both packs) ─────────────────────────────
create or replace function public.economy_ensure_theme_pack_assets(
  p_pack_key text default 'theme_pack_retro_80s'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_bundle public.shop_items%rowtype;
  v_border_item public.shop_items%rowtype;
  v_border_slug text;
  v_inv_id uuid;
  v_key text;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if p_pack_key not in ('theme_pack_retro_80s', 'theme_pack_healthcare_horror_stories') then
    return jsonb_build_object('ok', false, 'error', 'unsupported_pack');
  end if;

  if not exists (
    select 1
    from public.user_theme_pack_entitlements e
    where e.user_id = v_user_id
      and e.pack_key = p_pack_key
  ) then
    return jsonb_build_object('ok', false, 'error', 'not_entitled');
  end if;

  select * into v_bundle
  from public.shop_items si
  where si.type = 'bundle'
    and nullif(trim(coalesce(si.metadata->>'theme_pack_key', '')), '') = p_pack_key
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'bundle_catalog_missing');
  end if;

  v_border_slug := nullif(trim(coalesce(v_bundle.metadata->>'included_border_shop_slug', '')), '');

  select si.*
  into v_border_item
  from public.shop_items si
  where si.slug = v_border_slug
    and si.type = 'border'
  limit 1;

  if v_border_item.id is null then
    return jsonb_build_object('ok', false, 'error', 'border_catalog_missing');
  end if;

  if not exists (
    select 1
    from public.user_inventory ui
    where ui.user_id = v_user_id
      and ui.shop_item_id = v_border_item.id
  ) then
    v_key := 'theme_pack_sync:' || v_user_id::text || ':' || p_pack_key;

    insert into public.wallet_transactions (
      user_id, wallet_type, transaction_type, direction, amount, status,
      source_type, source_id, idempotency_key, metadata
    )
    values (
      v_user_id,
      'border',
      'border_purchase_self',
      'credit',
      1,
      'posted',
      'theme_pack',
      v_user_id,
      v_key || ':border',
      jsonb_build_object(
        'shop_item_id', v_border_item.id,
        'theme_pack_key', p_pack_key,
        'sync', true
      )
    );

    insert into public.user_inventory (
      user_id, shop_item_id, item_kind, acquisition_source, acquisition_txn_id,
      gifted_by_user_id, gifted_to_user_id, is_transferable
    )
    values (
      v_user_id, v_border_item.id, 'border', 'purchased', null,
      null, null, true
    )
    returning id into v_inv_id;
  else
    select ui.id
    into v_inv_id
    from public.user_inventory ui
    where ui.user_id = v_user_id
      and ui.shop_item_id = v_border_item.id
    limit 1;
  end if;

  return jsonb_build_object(
    'ok', true,
    'border_synced', v_inv_id is not null,
    'inventory_id', v_inv_id
  );
end;
$$;
