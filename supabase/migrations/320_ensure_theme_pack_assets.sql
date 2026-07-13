-- 320: Self-service sync for theme pack border inventory (entitled users missing user_inventory row).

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
  v_border_item public.shop_items%rowtype;
  v_inv_id uuid;
  v_key text;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not exists (
    select 1
    from public.user_theme_pack_entitlements e
    where e.user_id = v_user_id
      and e.pack_key = p_pack_key
  ) then
    return jsonb_build_object('ok', false, 'error', 'not_entitled');
  end if;

  select si.*
  into v_border_item
  from public.shop_items si
  where si.slug = 'border-retro-80s-neon'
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

comment on function public.economy_ensure_theme_pack_assets(text) is
  'Entitled theme pack owners: ensure pack border exists in user_inventory (idempotent).';

grant execute on function public.economy_ensure_theme_pack_assets(text) to authenticated;
