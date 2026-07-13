-- ============================================================================
-- 331: July 2026 flagship Pulse Shop border — Shark Week 2026 (premium IAP)
--
-- Handoff (same pattern as Emerald Renewal → Class of 2026):
--   • Through June 30, 2026 11:59 PM Eastern — Class of 2026 stays the $4.99
--     featured premium border (sort_order 1, featured hero).
--   • From July 1, 2026 04:00 UTC — Shark Week becomes the $4.99 featured
--     premium border; Class of 2026 retires to browse-only Retired archive.
--
-- Shark Week is hidden from the active catalog until release_at (client +
-- getActiveCatalog filter). Admin QA grants (330) still work before July 1.
-- ============================================================================

-- ─── Shark Week — July 2026 premium (catalog row; shop shelf from July 1) ──

update public.border_collections
set
  name = 'Shark Week — July 2026',
  description = 'July 2026 flagship Pulse Shop frame — premium animated Shark Week collectible.',
  season_code = '2026-07-shark-week',
  updated_at = now()
where slug = 'collection_shark_week_2026';

update public.shop_items
set
  name = 'Shark Week 2026',
  description =
    'Dive into July''s flagship frame: a cinematic Shark Week avatar border built from layered ocean armor — brushed metallic blue fins, rolling wave accents, and a living great white that lurks at the rim before lunging for a quick chomp, then settles back into idle. Teeth flash on the inner arch, water shimmers along the sides, and a Shark Week crest anchors the base — premium animated collectible energy for summer. Equip it on your profile and avatar everywhere in PulseVerse. Thank you for supporting PulseVerse''s continued growth.',
  rarity = 'legendary',
  rarity_tier = 'legendary',
  real_money_display_price = '$4.99',
  store_product_id_ios = 'com.pulseverse.border.shark_week_2026.ios',
  store_product_id_android = 'com.pulseverse.border.shark_week_2026.android',
  is_active = true,
  is_giftable = true,
  is_limited = true,
  sort_order = 2,
  collection_id = (select id from public.border_collections c where c.slug = 'collection_shark_week_2026' limit 1),
  source_type = 'shop',
  visual_tier = 'animated',
  availability_status = 'limited',
  unlock_method = 'direct_purchase',
  is_animated = true,
  is_tradable = true,
  is_shop_item = true,
  is_earned_only = false,
  price_type = 'direct_purchase',
  is_retired = false,
  prestige_score = 88,
  season_code = '2026-07-shark-week',
  release_at = timestamptz '2026-07-01T04:00:00Z',
  expires_at = null,
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'pulse_frame_slug', 'shark-week-2026-border',
    'featured', false,
    'animated_layers', true,
    'ring_color', '#22D3EE',
    'preview_ring_color', '#38BDF8',
    'event_note', 'July 2026 premium flagship — available from July 1',
    'catalog_releases_at_utc', '2026-07-01T04:00:00Z',
    'internal_item_number', 'PV-SHOP-BORDER-2026-SHARK-WEEK-JULY-001',
    'internal_sku_code', 'PULSE-IAP-BORDER-SHARK-WEEK-JULY-2026'
  ),
  updated_at = now()
where slug = 'border-shark-week-2026';

update public.pulse_avatar_frames
set
  label = 'Shark Week 2026',
  subtitle = 'July 2026 flagship shop frame — layered ocean armor with living shark chomp animation.',
  prize_tier = 'exclusive',
  rarity_tier = 'legendary',
  acquisition_tag = 'Premium · Pulse Shop · July 2026',
  month_start = '2026-07-01',
  ring_color = '#22D3EE',
  glow_color = 'rgba(56, 189, 248, 0.55)',
  ring_caption = 'Shark Week',
  sort_order = 55
where slug = 'shark-week-2026-border';

-- ─── Class of 2026 — June premium flagship through June 30 ─────────────────

update public.shop_items
set
  description =
    'Cap off the season with June''s flagship frame: a grand Class of 2026 celebration. A confetti explosion bursts from the graduation cap, gold trim catches the light, gemstones flash, and the pulse line glows with energy around your photo. A collectible graduation moment for everyone marking a milestone this year. Thank you for supporting PulseVerse''s continued growth. '
    || 'Available in the Pulse Shop through June 30, 2026 at 11:59 PM Eastern. After that, this border retires permanently—you can browse and preview it under Retired, but it will no longer be available to purchase.',
  real_money_display_price = '$4.99',
  store_product_id_ios = 'com.pulseverse.border.class_of_2026.ios',
  store_product_id_android = 'com.pulseverse.border.class_of_2026.android',
  is_active = true,
  is_shop_item = true,
  is_giftable = true,
  is_limited = true,
  sort_order = 1,
  availability_status = 'limited',
  price_type = 'direct_purchase',
  expires_at = timestamptz '2026-07-01T03:59:59Z',
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'pulse_frame_slug', 'class-of-2026-border',
    'featured', true,
    'event_note', 'June 2026 premium flagship — through June 30, 2026 11:59 PM Eastern',
    'catalog_retires_at_utc', '2026-07-01T03:59:59Z'
  ),
  updated_at = now()
where slug = 'border-class-of-2026'
  and now() < timestamptz '2026-07-01T04:00:00Z';

-- Idempotent: if 331 runs after July 1, still set the June window copy on any row
-- that has not yet been retired (repair partial applies).
update public.shop_items
set
  expires_at = timestamptz '2026-07-01T03:59:59Z',
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'catalog_retires_at_utc', '2026-07-01T03:59:59Z'
  ),
  updated_at = now()
where slug = 'border-class-of-2026'
  and expires_at is null;

-- ─── July 1 handoff: Shark Week featured premium ON, Class of 2026 OFF ──────

update public.shop_items
set
  sort_order = 1,
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'featured', true,
    'event_note', 'July 2026 premium flagship — Shark Week animated collectible'
  ),
  updated_at = now()
where slug = 'border-shark-week-2026'
  and now() >= timestamptz '2026-07-01T04:00:00Z';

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
    'featured', false,
    'retired_catalog_visible', true,
    'retired_reason', 'seasonal_window_ended',
    'retired_note', 'June 2026 premium flagship — retired after June 30, 2026',
    'event_note', 'Class of 2026 — retired archive (browse + preview only)'
  ),
  sort_order = greatest(coalesce(sort_order, 99), 20),
  updated_at = now()
where slug = 'border-class-of-2026'
  and now() >= timestamptz '2026-07-01T04:00:00Z';

update public.border_collections
set
  is_retired = true,
  updated_at = now()
where slug = 'collection_class_of_2026_june_2026'
  and now() >= timestamptz '2026-07-01T04:00:00Z';
