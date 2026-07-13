-- 323: Activate both premium theme packs for IAP purchase (fixes invalid availability_status).

update public.shop_items
set
  is_active = true,
  is_shop_item = true,
  is_retired = false,
  availability_status = 'active',
  real_money_display_price = coalesce(nullif(trim(real_money_display_price), ''), '$4.99'),
  updated_at = now()
where slug in ('theme-pack-retro-80s', 'theme-pack-healthcare-horror-stories');

-- Horror bundle may be missing if migration 322 failed on the invalid row.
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
select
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
where not exists (
  select 1 from public.shop_items si where si.slug = 'theme-pack-healthcare-horror-stories'
);
