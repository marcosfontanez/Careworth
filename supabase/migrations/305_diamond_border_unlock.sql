-- ============================================================================
-- 305: Diamond border unlocks — spend available Diamonds on eligible borders
-- (second purchase path alongside IAP; does not replace store checkout).
-- ============================================================================

-- ─── 1) shop_items: Diamond unlock fields (borders only in practice) ────────
alter table public.shop_items
  add column if not exists diamond_unlock_enabled boolean not null default false,
  add column if not exists diamond_price integer null;

comment on column public.shop_items.diamond_unlock_enabled is
  'When true, authenticated users may unlock this border with available Diamonds (IAP remains available).';

comment on column public.shop_items.diamond_price is
  'Diamonds debited from diamonds_available on unlock. In-app creator value — not a cash quote.';

alter table public.shop_items drop constraint if exists shop_items_diamond_price_positive;
alter table public.shop_items add constraint shop_items_diamond_price_positive check (
  diamond_price is null or diamond_price > 0
);

alter table public.shop_items drop constraint if exists shop_items_diamond_unlock_border_only;
alter table public.shop_items add constraint shop_items_diamond_unlock_border_only check (
  not diamond_unlock_enabled or type = 'border'
);

-- ─── 2) user_inventory: acquisition source for Diamond unlocks ────────────
alter table public.user_inventory drop constraint if exists user_inventory_acquisition_source_check;
alter table public.user_inventory add constraint user_inventory_acquisition_source_check check (
  acquisition_source in (
    'purchased', 'gifted', 'earned', 'promotional', 'admin_grant', 'diamond_unlock'
  )
);

-- ─── 3) wallet_transactions: new ledger types ───────────────────────────────
alter table public.wallet_transactions drop constraint if exists wallet_tx_type_check;

alter table public.wallet_transactions add constraint wallet_tx_type_check check (
  (wallet_type = 'sparks' and transaction_type in (
    'spark_purchase', 'promo_spark_credit',
    'spark_debit_gift_live', 'spark_debit_gift_post', 'spark_debit_gift_profile',
    'admin_adjustment', 'refund', 'reversal'
  ))
  or (wallet_type = 'diamonds' and transaction_type in (
    'diamond_earn_live', 'diamond_earn_post', 'diamond_earn_profile',
    'diamond_debit_border_unlock',
    'reserve_release', 'admin_adjustment', 'refund', 'reversal'
  ))
  or (wallet_type = 'border' and transaction_type in (
    'border_purchase_self', 'border_purchase_gift', 'border_free_claim',
    'border_diamond_unlock',
    'admin_adjustment', 'refund', 'reversal'
  ))
);

-- ─── 4) Ledger trigger: debit diamonds_available only ───────────────────────
create or replace function public.economy_apply_wallet_transaction_balances()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ord text[];
  src text;
  remaining bigint;
  take bigint;
  u_promo bigint;
  u_paid bigint;
  hold_days int;
begin
  if new.status is distinct from 'posted' then
    return new;
  end if;

  if new.wallet_type = 'border' then
    return new;
  end if;

  if new.wallet_type = 'sparks' then
    insert into public.spark_wallets (user_id)
    values (new.user_id)
    on conflict (user_id) do nothing;

    if new.direction = 'credit' then
      if new.transaction_type = 'spark_purchase' then
        update public.spark_wallets
        set
          paid_sparks_balance = paid_sparks_balance + new.amount,
          total_sparks_purchased = total_sparks_purchased + new.amount,
          updated_at = now()
        where user_id = new.user_id;
      elsif new.transaction_type = 'promo_spark_credit' then
        update public.spark_wallets
        set promo_sparks_balance = promo_sparks_balance + new.amount, updated_at = now()
        where user_id = new.user_id;
      elsif new.transaction_type in ('admin_adjustment', 'refund') then
        if coalesce(new.metadata->>'bucket', 'paid') = 'promo' then
          update public.spark_wallets
          set promo_sparks_balance = promo_sparks_balance + new.amount, updated_at = now()
          where user_id = new.user_id;
        else
          update public.spark_wallets
          set paid_sparks_balance = paid_sparks_balance + new.amount, updated_at = now()
          where user_id = new.user_id;
        end if;
      end if;

    elsif new.direction = 'debit' and new.transaction_type in (
      'spark_debit_gift_live', 'spark_debit_gift_post', 'spark_debit_gift_profile'
    ) then
      select promo_sparks_balance, paid_sparks_balance
      into u_promo, u_paid
      from public.spark_wallets
      where user_id = new.user_id
      for update;

      if not found then
        raise exception 'insufficient_sparks';
      end if;

      remaining := new.amount;
      ord := public._economy_gift_spend_order();

      foreach src in array ord loop
        exit when remaining <= 0;
        if src = 'promo' then
          take := least(u_promo, remaining);
          u_promo := u_promo - take;
          remaining := remaining - take;
        elsif src = 'paid' then
          take := least(u_paid, remaining);
          u_paid := u_paid - take;
          remaining := remaining - take;
        end if;
      end loop;

      if remaining > 0 then
        raise exception 'insufficient_sparks';
      end if;

      update public.spark_wallets
      set
        promo_sparks_balance = u_promo,
        paid_sparks_balance = u_paid,
        total_sparks_spent = total_sparks_spent + new.amount,
        updated_at = now()
      where user_id = new.user_id;
    end if;
  end if;

  if new.wallet_type = 'diamonds' then
    insert into public.diamond_wallets (creator_id)
    values (new.creator_id)
    on conflict (creator_id) do nothing;

    if new.transaction_type in ('diamond_earn_live', 'diamond_earn_post', 'diamond_earn_profile')
       and new.direction = 'credit' then
      hold_days := public._economy_diamond_hold_days();
      if hold_days <= 0 then
        update public.diamond_wallets
        set
          diamonds_available = diamonds_available + new.amount,
          total_diamonds_earned = total_diamonds_earned + new.amount,
          updated_at = now()
        where creator_id = new.creator_id;
      else
        update public.diamond_wallets
        set
          diamonds_pending = diamonds_pending + new.amount,
          total_diamonds_earned = total_diamonds_earned + new.amount,
          updated_at = now()
        where creator_id = new.creator_id;
      end if;

    elsif new.transaction_type = 'reserve_release' and new.direction = 'credit' then
      update public.diamond_wallets
      set
        diamonds_pending = diamonds_pending - new.amount,
        diamonds_available = diamonds_available + new.amount,
        updated_at = now()
      where creator_id = new.creator_id;

      if (select diamonds_pending from public.diamond_wallets where creator_id = new.creator_id) < 0 then
        raise exception 'diamond_hold_release_exceeds_pending';
      end if;

    elsif new.transaction_type = 'diamond_debit_border_unlock' and new.direction = 'debit' then
      update public.diamond_wallets
      set
        diamonds_available = diamonds_available - new.amount,
        updated_at = now()
      where creator_id = new.creator_id
        and diamonds_available >= new.amount;

      if not found then
        raise exception 'insufficient_diamonds';
      end if;

    elsif new.transaction_type in ('admin_adjustment', 'refund') then
      if new.direction = 'credit' then
        update public.diamond_wallets
        set diamonds_available = diamonds_available + new.amount, updated_at = now()
        where creator_id = new.creator_id;
      else
        update public.diamond_wallets
        set diamonds_available = greatest(0, diamonds_available - new.amount), updated_at = now()
        where creator_id = new.creator_id;
      end if;
    end if;
  end if;

  return new;
end;
$$;

-- ─── 5) RPC: economy_unlock_border_with_diamonds ────────────────────────────
create or replace function public.economy_unlock_border_with_diamonds(
  p_shop_item_id uuid,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_it public.shop_items%rowtype;
  v_price int;
  v_available bigint;
  v_diamond_tx uuid;
  v_border_tx uuid;
  v_inv uuid;
  v_key text;
  v_now timestamptz := now();
begin
  if v_uid is null then
    raise exception 'unauthorized';
  end if;

  if p_shop_item_id is null then
    raise exception 'border_not_found';
  end if;

  v_key := nullif(trim(p_idempotency_key), '');
  if v_key is null or length(v_key) < 8 then
    raise exception 'duplicate_request';
  end if;

  -- Idempotent replay: return prior success payload.
  select wt.id into v_diamond_tx
  from public.wallet_transactions wt
  where wt.idempotency_key = v_key
    and wt.wallet_type = 'diamonds'
    and wt.transaction_type = 'diamond_debit_border_unlock'
  limit 1;

  if v_diamond_tx is not null then
    select ui.id into v_inv
    from public.user_inventory ui
    where ui.user_id = v_uid and ui.shop_item_id = p_shop_item_id;

    return jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'wallet_transaction_id', v_diamond_tx,
      'inventory_item_id', v_inv,
      'shop_item_id', p_shop_item_id
    );
  end if;

  select * into v_it
  from public.shop_items si
  where si.id = p_shop_item_id;

  if not found then
    raise exception 'border_not_found';
  end if;

  if v_it.type is distinct from 'border' then
    raise exception 'border_not_found';
  end if;

  if not coalesce(v_it.diamond_unlock_enabled, false) then
    raise exception 'diamond_unlock_not_enabled';
  end if;

  v_price := v_it.diamond_price;
  if v_price is null or v_price <= 0 then
    raise exception 'invalid_diamond_price';
  end if;

  if not coalesce(v_it.is_active, false) then
    raise exception 'border_not_found';
  end if;

  if v_it.release_at is not null and v_it.release_at > v_now then
    raise exception 'border_not_found';
  end if;

  if v_it.expires_at is not null and v_it.expires_at <= v_now then
    raise exception 'border_not_found';
  end if;

  if exists (
    select 1 from public.user_inventory ui
    where ui.user_id = v_uid and ui.shop_item_id = p_shop_item_id
  ) then
    raise exception 'already_owned';
  end if;

  insert into public.diamond_wallets (creator_id)
  values (v_uid)
  on conflict (creator_id) do nothing;

  select dw.diamonds_available into v_available
  from public.diamond_wallets dw
  where dw.creator_id = v_uid
  for update;

  if not found then
    raise exception 'wallet_not_found';
  end if;

  if v_available < v_price then
    raise exception 'insufficient_diamonds';
  end if;

  insert into public.wallet_transactions (
    creator_id, wallet_type, transaction_type, direction, amount, status,
    source_type, source_id, idempotency_key, metadata
  )
  values (
    v_uid,
    'diamonds',
    'diamond_debit_border_unlock',
    'debit',
    v_price,
    'posted',
    'shop_item',
    p_shop_item_id,
    v_key,
    jsonb_build_object(
      'shop_item_id', p_shop_item_id,
      'shop_slug', v_it.slug,
      'diamond_price', v_price,
      'source', 'shop_border_unlock',
      'idempotency_key', v_key
    )
  )
  returning id into v_diamond_tx;

  insert into public.wallet_transactions (
    user_id, wallet_type, transaction_type, direction, amount, status,
    source_type, source_id, idempotency_key, metadata
  )
  values (
    v_uid,
    'border',
    'border_diamond_unlock',
    'credit',
    1,
    'posted',
    'shop_item',
    p_shop_item_id,
    v_key || ':border',
    jsonb_build_object(
      'shop_item_id', p_shop_item_id,
      'shop_slug', v_it.slug,
      'diamond_price', v_price,
      'diamond_wallet_txn_id', v_diamond_tx,
      'source', 'shop_border_unlock'
    )
  )
  returning id into v_border_tx;

  insert into public.user_inventory (
    user_id, shop_item_id, item_kind, acquisition_source, acquisition_txn_id,
    gifted_by_user_id, gifted_to_user_id, is_transferable, metadata
  )
  values (
    v_uid,
    p_shop_item_id,
    'border',
    'diamond_unlock',
    v_border_tx,
    null,
    null,
    true,
    jsonb_build_object(
      'diamond_price', v_price,
      'diamond_wallet_txn_id', v_diamond_tx
    )
  )
  returning id into v_inv;

  perform public._economy_user_notify(
    v_uid,
    'border_purchase_success',
    'Border unlocked with Diamonds',
    v_it.name,
    jsonb_build_object(
      'wallet_tx_id', v_border_tx,
      'diamond_wallet_tx_id', v_diamond_tx,
      'shop_item_id', p_shop_item_id,
      'diamond_unlock', true,
      'diamond_price', v_price
    )
  );

  return jsonb_build_object(
    'ok', true,
    'wallet_transaction_id', v_diamond_tx,
    'border_wallet_transaction_id', v_border_tx,
    'inventory_item_id', v_inv,
    'shop_item_id', p_shop_item_id,
    'diamond_price', v_price
  );

exception
  when unique_violation then
    select wt.id into v_diamond_tx
    from public.wallet_transactions wt
    where wt.idempotency_key = v_key
      and wt.wallet_type = 'diamonds'
      and wt.transaction_type = 'diamond_debit_border_unlock'
    limit 1;

    if v_diamond_tx is not null then
      select ui.id into v_inv
      from public.user_inventory ui
      where ui.user_id = v_uid and ui.shop_item_id = p_shop_item_id;

      if v_inv is not null then
        return jsonb_build_object(
          'ok', true,
          'idempotent', true,
          'wallet_transaction_id', v_diamond_tx,
          'inventory_item_id', v_inv,
          'shop_item_id', p_shop_item_id
        );
      end if;
    end if;

    raise exception 'duplicate_request';
end;
$$;

comment on function public.economy_unlock_border_with_diamonds(uuid, text) is
  'Debit available Diamonds and grant border inventory. IAP path unchanged. Idempotent via p_idempotency_key.';

grant execute on function public.economy_unlock_border_with_diamonds(uuid, text) to authenticated;
grant execute on function public.economy_unlock_border_with_diamonds(uuid, text) to service_role;

-- ─── 6) Staging sample: enable on three retail borders (review before prod) ─
update public.shop_items
set
  diamond_unlock_enabled = true,
  diamond_price = case slug
    when 'bronze-horizon' then 300
    when 'silver-solstice' then 400
    when 'solar-crown' then 500
    else diamond_price
  end,
  updated_at = now()
where slug in ('bronze-horizon', 'silver-solstice', 'solar-crown')
  and type = 'border';
