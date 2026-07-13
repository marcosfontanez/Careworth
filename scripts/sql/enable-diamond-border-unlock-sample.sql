-- Enable Diamond unlock on specific borders (review before production).
-- Pricing guide: ~100 Diamonds ≈ $1 internal creator value.
--
-- Usage: Supabase SQL editor or psql after migration 305 is applied.

update public.shop_items
set
  diamond_unlock_enabled = true,
  diamond_price = 300,
  updated_at = now()
where slug = 'bronze-horizon' and type = 'border';

update public.shop_items
set
  diamond_unlock_enabled = true,
  diamond_price = 400,
  updated_at = now()
where slug = 'silver-solstice' and type = 'border';

update public.shop_items
set
  diamond_unlock_enabled = true,
  diamond_price = 500,
  updated_at = now()
where slug = 'solar-crown' and type = 'border';

-- Disable Diamond unlock on a border:
-- update public.shop_items set diamond_unlock_enabled = false, updated_at = now() where slug = 'example-slug';
