-- 309: Hide launch test borders (Neon Blue, Gold Pulse) from Pulse Shop → Retired browse.
-- Migration 228 retired them but left metadata.retired_catalog_visible = true for audit rows.
-- They must not appear in the Retired tab (internal test SKUs only).

update public.shop_items
set
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'retired_catalog_visible', false,
    'hide_retired_catalog', true,
    'retired_note', coalesce(metadata->>'retired_note', 'Launch test border — hidden from Retired browse.')
  ),
  updated_at = now()
where slug in ('border-neon-blue', 'border-gold-pulse');
