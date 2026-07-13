-- Grant FULL Retro 80s Theme Pack to your admin account (server entitlement — not staff preview).
--
-- Prerequisites: migration 317 + 318 applied.
--
-- Option A — run as yourself in Supabase SQL Editor while logged into the Dashboard
--   (uses auth.uid() from the SQL session if your JWT is attached; otherwise use Option B).
--
-- Option B — replace the email below with your PulseVerse login email.

-- ─── Option B: grant by email ───────────────────────────────────────────────
select public.economy_admin_grant_theme_pack(
  p_user_id := (
    select u.id
    from auth.users u
    where lower(u.email) = lower('YOUR_EMAIL@example.com')
    limit 1
  ),
  p_pack_key := 'theme_pack_retro_80s',
  p_note := 'Admin full pack QA grant'
);

-- Verify entitlement + profile keys
select
  e.user_id,
  e.pack_key,
  e.granted_at,
  p.app_theme_key,
  p.profile_theme_key,
  p.selected_banner_key,
  p.selected_pulse_avatar_frame_id
from public.user_theme_pack_entitlements e
join public.profiles p on p.id = e.user_id
where e.pack_key = 'theme_pack_retro_80s'
order by e.granted_at desc
limit 5;
