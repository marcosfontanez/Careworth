-- 328: Beta Pioneer free shop border — sell through June 30, 2026 11:59 PM Eastern,
-- then retire to Pulse Shop archive (mirrors Father's Day / Pride / Juneteenth pattern).
-- Replaces migration 140 end-of-year expiry so beta promo aligns with June shop window.

-- Last moment on shelf: June 30, 2026 11:59:59 PM America/New_York (EDT, UTC-4) = 2026-07-01 03:59:59 UTC.
update public.shop_items
set
  description =
    'Early PulseVerse beta recognition — free for everyone in the Pulse Shop through June 30, 2026 at 11:59 PM Eastern. '
    || 'Claim it in the app while this promo is live; once you unlock it, you keep it forever. '
    || 'After that, this border retires permanently—you can browse it under Retired, but it will no longer be available to claim.',
  expires_at = timestamptz '2026-07-01T03:59:59Z',
  is_limited = true,
  availability_status = 'limited',
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'event_note', 'Free through June 30, 2026 11:59 PM Eastern — then retires to archive',
    'catalog_retires_at_utc', '2026-07-01T03:59:59Z'
  ),
  updated_at = now()
where slug in ('border_beta_pioneer', 'beta-pioneer');

-- After the window closes: move to Retired tab (safe to apply early — runs only from July 1, 2026 04:00 UTC).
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
    'retired_reason', 'event_window_ended',
    'retired_note', 'Beta Pioneer — retired after June 30, 2026',
    'event_note', 'Beta Pioneer — retired archive'
  ),
  updated_at = now()
where slug in ('border_beta_pioneer', 'beta-pioneer')
  and now() >= timestamptz '2026-07-01T04:00:00Z';

update public.border_collections
set
  is_retired = true,
  updated_at = now()
where slug = 'collection_beta_rewards_2026'
  and now() >= timestamptz '2026-07-01T04:00:00Z';

-- Idempotent safety net: once June 2026 is complete, ensure top-5 Solstice frames were granted
-- (finalize_current_month + grant_pulse_top5_frames_for_month on the 1st; this repairs a missed cron).
do $$
begin
  if public.pulse_current_month() > date '2026-06-01' then
    perform public.grant_pulse_top5_frames_for_month(date '2026-06-01');
  end if;
end
$$;
