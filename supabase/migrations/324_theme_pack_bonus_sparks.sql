-- 324: Every theme pack purchase includes 100 bonus Sparks (promo bucket).

update public.shop_items
set
  description = case slug
    when 'theme-pack-retro-80s' then
      'Collectible synthwave pack — Retro 80s app theme, premium My Pulse banner, legendary neon profile border, full premium UI styling, plus 100 bonus Sparks.'
    when 'theme-pack-healthcare-horror-stories' then
      'Cinematic horror-hospital collectible — app theme, haunted corridor My Pulse banner, legendary medical monitor profile frame, premium UI styling, plus 100 bonus Sparks.'
    else description
  end,
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object('bonus_spark_amount', 100),
  updated_at = now()
where slug in ('theme-pack-retro-80s', 'theme-pack-healthcare-horror-stories');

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
  v_spark_tx uuid;
  v_key text := 'theme_pack:' || p_purchase_receipt_id::text || ':' || p_shop_item_id::text;
  v_now timestamptz := now();
  v_pack_key text;
  v_theme_key text;
  v_banner_key text;
  v_border_slug text;
  v_frame_slug text;
  v_inv_id uuid;
  v_already boolean := false;
  v_spark_bonus int := 100;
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
  v_spark_bonus := coalesce(nullif(trim(coalesce(it.metadata->>'bonus_spark_amount', '')), '')::int, 100);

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

      v_frame_slug := coalesce(
        nullif(trim(coalesce(v_border_item.metadata->>'pulse_frame_slug', '')), ''),
        case v_pack_key
          when 'theme_pack_retro_80s' then 'retro-80s-neon-border'
          when 'theme_pack_healthcare_horror_stories' then 'healthcare-horror-stories-border'
        end
      );

      update public.profiles p
      set selected_pulse_avatar_frame_id = paf.id
      from public.pulse_avatar_frames paf
      where p.id = r.user_id
        and paf.slug = v_frame_slug;
    end if;
  end if;

  if v_spark_bonus > 0 then
    begin
      insert into public.wallet_transactions (
        user_id, wallet_type, transaction_type, direction, amount, status,
        source_type, source_id, idempotency_key, metadata
      )
      values (
        r.user_id,
        'sparks',
        'promo_spark_credit',
        'credit',
        v_spark_bonus::bigint,
        'posted',
        'purchase_receipt',
        r.id,
        v_key || ':bonus_sparks',
        jsonb_build_object(
          'shop_item_id', it.id,
          'theme_pack_key', v_pack_key,
          'bonus_spark_amount', v_spark_bonus
        )
      )
      returning id into v_spark_tx;
    exception
      when unique_violation then
        select wt.id
        into v_spark_tx
        from public.wallet_transactions wt
        where wt.idempotency_key = v_key || ':bonus_sparks';
    end;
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
    case
      when v_spark_bonus > 0 and v_spark_tx is not null then
        format('%s — includes %s bonus Sparks.', it.name, v_spark_bonus)
      else it.name
    end,
    jsonb_build_object(
      'pack_key', v_pack_key,
      'theme_key', v_theme_key,
      'banner_key', v_banner_key,
      'border_inventory_id', v_inv_id,
      'bonus_spark_amount', v_spark_bonus,
      'bonus_spark_tx_id', v_spark_tx
    )
  );

  return jsonb_build_object(
    'ok', true,
    'idempotent', v_already,
    'pack_key', v_pack_key,
    'theme_key', v_theme_key,
    'banner_key', v_banner_key,
    'border_inventory_id', v_inv_id,
    'bonus_spark_amount', v_spark_bonus,
    'bonus_spark_tx_id', v_spark_tx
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
  'IAP theme pack fulfillment: entitlement, border inventory, theme + banner keys, and bonus promo Sparks (default 100).';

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
  v_spark_tx uuid;
  v_already boolean := false;
  v_key text;
  v_spark_bonus int := 100;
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
  v_spark_bonus := coalesce(nullif(trim(coalesce(v_bundle.metadata->>'bonus_spark_amount', '')), '')::int, 100);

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

  if not v_already and v_spark_bonus > 0 then
    v_key := 'admin_theme_pack:' || v_user_id::text || ':' || p_pack_key;
    begin
      insert into public.wallet_transactions (
        user_id, wallet_type, transaction_type, direction, amount, status,
        source_type, source_id, idempotency_key, metadata
      )
      values (
        v_user_id,
        'sparks',
        'promo_spark_credit',
        'credit',
        v_spark_bonus::bigint,
        'posted',
        'admin',
        auth.uid(),
        v_key || ':bonus_sparks',
        jsonb_build_object(
          'shop_item_id', v_bundle.id,
          'theme_pack_key', p_pack_key,
          'bonus_spark_amount', v_spark_bonus,
          'granted_by_admin', auth.uid(),
          'note', p_note
        )
      )
      returning id into v_spark_tx;
    exception
      when unique_violation then
        select wt.id
        into v_spark_tx
        from public.wallet_transactions wt
        where wt.idempotency_key = v_key || ':bonus_sparks';
    end;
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
    'banner_key', v_banner_key,
    'bonus_spark_amount', case when v_already then 0 else v_spark_bonus end,
    'bonus_spark_tx_id', v_spark_tx
  );
end;
$$;
