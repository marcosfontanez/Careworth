-- Grant FULL Health Care Horror Stories Theme Pack to your admin account.
--
-- Prerequisites: migrations 317, 318, 319, and 322 applied on Supabase.
--
-- Replace YOUR_EMAIL@example.com with the email you use to log into PulseVerse.

select public.economy_admin_grant_theme_pack(
  p_user_id := (
    select u.id
    from auth.users u
    where lower(u.email) = lower('YOUR_EMAIL@example.com')
    limit 1
  ),
  p_pack_key := 'theme_pack_healthcare_horror_stories',
  p_note := 'Admin full Health Care Horror Stories pack grant'
);

-- Verify entitlement + equipped profile keys
select
  e.user_id,
  e.pack_key,
  e.granted_at,
  p.app_theme_key,
  p.profile_theme_key,
  p.selected_banner_key,
  paf.slug as equipped_frame_slug
from public.user_theme_pack_entitlements e
join public.profiles p on p.id = e.user_id
left join public.pulse_avatar_frames paf on paf.id = p.selected_pulse_avatar_frame_id
where e.pack_key = 'theme_pack_healthcare_horror_stories'
order by e.granted_at desc
limit 5;
