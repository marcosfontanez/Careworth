-- Grant July 2026 borders to admin QA account (shop free border + leaderboard prize frames).
-- Prerequisites: migrations 325–328 applied.
--
-- Run:
--   npx supabase db query --linked -f scripts/sql/grant-july-2026-borders-admin.sql
--
-- Or paste into Supabase SQL Editor (name the query: Grant July 2026 borders admin QA).

do $$
declare
  v_user_id uuid;
  v_shop_item_id uuid;
  v_tx uuid;
  v_frame_id uuid;
  v_key text;
  v_email constant text := 'marcosfontanez@gmail.com';
begin
  select u.id into v_user_id
  from auth.users u
  where lower(u.email) = lower(v_email)
  limit 1;

  if v_user_id is null then
    raise exception 'No auth.users row for email % — update v_email in this script.', v_email;
  end if;

  -- ─── July 4th free shop border ───────────────────────────────────────────
  select si.id into v_shop_item_id
  from public.shop_items si
  where si.slug = 'border-july-4th-2026-free'
    and si.type = 'border'
  limit 1;

  if v_shop_item_id is null then
    raise exception 'Shop item border-july-4th-2026-free not found — apply migration 326.';
  end if;

  if not exists (
    select 1 from public.user_inventory ui
    where ui.user_id = v_user_id and ui.shop_item_id = v_shop_item_id
  ) then
    v_key := 'admin_qa:july4th:' || v_user_id::text;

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
          'shop_slug', 'border-july-4th-2026-free',
          'note', 'Admin QA grant — July 4th 2026 free border'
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
      jsonb_build_object('note', 'Admin QA grant — July 4th 2026 free border')
    )
    on conflict (user_id, shop_item_id) do nothing;

    perform public._economy_sync_user_pulse_frame_from_shop_item(v_user_id, v_shop_item_id);
  end if;

  -- ─── July 2026 Independence leaderboard prize frames (gold / silver / bronze) ─
  for v_frame_id in
    select f.id
    from public.pulse_avatar_frames f
    where f.slug in ('2026-07-gold', '2026-07-silver', '2026-07-bronze')
  loop
    insert into public.user_pulse_avatar_frames (user_id, frame_id, leaderboard_rank, grant_source)
    values (v_user_id, v_frame_id, 0, 'admin')
    on conflict (user_id, frame_id) do nothing;
  end loop;

  raise notice 'Granted July 2026 borders to user % (%)', v_user_id, v_email;
end
$$;

-- Verify unlocks
select
  u.email,
  p.username,
  coalesce(
    (
      select jsonb_agg(si.slug order by si.slug)
      from public.user_inventory ui
      join public.shop_items si on si.id = ui.shop_item_id
      where ui.user_id = p.id
        and si.slug = 'border-july-4th-2026-free'
    ),
    '[]'::jsonb
  ) as july4_shop_inventory,
  coalesce(
    (
      select jsonb_agg(f.slug order by f.slug)
      from public.user_pulse_avatar_frames upaf
      join public.pulse_avatar_frames f on f.id = upaf.frame_id
      where upaf.user_id = p.id
        and f.slug in ('2026-07-gold', '2026-07-silver', '2026-07-bronze', 'july-4th-2026-border')
    ),
    '[]'::jsonb
  ) as july_frame_unlocks,
  paf.slug as equipped_frame_slug
from auth.users u
join public.profiles p on p.id = u.id
left join public.pulse_avatar_frames paf on paf.id = p.selected_pulse_avatar_frame_id
where lower(u.email) = lower('marcosfontanez@gmail.com');
