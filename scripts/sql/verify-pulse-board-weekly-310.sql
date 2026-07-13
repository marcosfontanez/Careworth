-- Verify migration 310 — Pulse Board weekly system shoutouts (staging / prod SQL editor)
-- Run after applying 310_pulse_board_weekly_system_shoutouts.sql

-- 1) Schema
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profile_board_shoutouts'
  and column_name in ('entry_type', 'source', 'template_id', 'campaign_key', 'week_start_date')
order by 1;

select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profiles'
  and column_name = 'weekly_pulseverse_board_enabled';

select count(*) as active_templates
from public.pulse_board_weekly_templates
where active = true;

-- 2) RPCs present
select proname
from pg_proc
where proname in (
  'deliver_pulse_board_weekly_to_user',
  'run_pulse_board_weekly_deliveries',
  'get_profile_board_shoutouts',
  'moderate_profile_board_shoutout',
  'is_eligible_for_pulse_board_weekly'
)
order by 1;

-- 3) Legacy compatibility (user entries still valid)
select
  count(*) filter (where entry_type = 'user') as user_entries,
  count(*) filter (where entry_type = 'system_weekly') as system_entries
from public.profile_board_shoutouts;

-- 4) Dry-run delivery (replace UUID)
-- select public.deliver_pulse_board_weekly_to_user(
--   '<your-user-id>'::uuid,
--   public.pulse_board_week_start_monday(now()),
--   'weekly_pulseverse_qa',
--   true
-- );

-- 5) Live test delivery with QA campaign key (idempotent per user/week/campaign)
-- select public.deliver_pulse_board_weekly_to_user(
--   '<your-user-id>'::uuid,
--   public.pulse_board_week_start_monday(now()),
--   'weekly_pulseverse_qa',
--   false
-- );

-- 6) Duplicate prevention — second call same week/campaign must be skipped_existing
-- select public.deliver_pulse_board_weekly_to_user(
--   '<your-user-id>'::uuid,
--   public.pulse_board_week_start_monday(now()),
--   'weekly_pulseverse_qa',
--   false
-- );

-- 7) Opt-out — set weekly_pulseverse_board_enabled = false, delivery must skip
-- update public.profiles set weekly_pulseverse_board_enabled = false where id = '<your-user-id>';
-- select public.is_eligible_for_pulse_board_weekly('<your-user-id>'::uuid);
-- select public.deliver_pulse_board_weekly_to_user(
--   '<your-user-id>'::uuid,
--   (public.pulse_board_week_start_monday(now()) + interval '7 days')::date,
--   'weekly_pulseverse_qa',
--   false
-- );
-- update public.profiles set weekly_pulseverse_board_enabled = true where id = '<your-user-id>';

-- 8) Hide preserves delivery log (owner moderate hide via app, or SQL simulate)
-- select id, status, hidden_at from public.profile_board_shoutouts
-- where profile_owner_id = '<your-user-id>' and entry_type = 'system_weekly'
-- order by created_at desc limit 1;
-- select * from public.pulse_board_weekly_deliveries
-- where recipient_user_id = '<your-user-id>'::uuid
-- order by created_at desc limit 1;

-- 9) Visible board RPC shape (replace UUID; run as authenticated user in SQL editor if needed)
-- select public.get_profile_board_shoutouts('<your-user-id>'::uuid);

-- 10) Idempotency constraint on deliveries
select conname
from pg_constraint
where conrelid = 'public.pulse_board_weekly_deliveries'::regclass
  and contype = 'u';
