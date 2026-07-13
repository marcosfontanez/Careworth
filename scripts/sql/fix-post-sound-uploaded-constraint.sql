-- Run once in Supabase → SQL Editor if photo posts fail with:
--   violates check constraint "posts_post_sound_source_check"
--
-- Updates the allowed post_sound_source values for uploaded user sounds.

alter table public.posts drop constraint if exists posts_post_sound_source_check;

alter table public.posts
  add constraint posts_post_sound_source_check
  check (
    post_sound_source is null
    or post_sound_source in ('pulseverse_sound', 'uploaded_sound')
  );
