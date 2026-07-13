-- 318: Staff admin QA — grant full theme pack entitlement (not device preview).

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

  if p_pack_key is distinct from 'theme_pack_retro_80s' then
    raise exception 'unsupported_pack';
  end if;

  select * into v_bundle
  from public.shop_items si
  where si.slug = 'theme-pack-retro-80s'
    and si.type = 'bundle'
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

      update public.profiles p
      set selected_pulse_avatar_frame_id = paf.id
      from public.pulse_avatar_frames paf
      where p.id = v_user_id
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

comment on function public.economy_admin_grant_theme_pack(uuid, text, text) is
  'Staff admin QA: grant full theme pack entitlement, border inventory, equip frame, apply theme + banner. Not a device preview.';

grant execute on function public.economy_admin_grant_theme_pack(uuid, text, text) to authenticated;
