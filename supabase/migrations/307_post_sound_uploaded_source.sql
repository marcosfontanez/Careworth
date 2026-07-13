-- Replace apple_music with uploaded_sound if migration 306 ran with the old check constraint.

alter table public.posts drop constraint if exists posts_post_sound_source_check;

alter table public.posts
  add constraint posts_post_sound_source_check
  check (
    post_sound_source is null
    or post_sound_source in ('pulseverse_sound', 'uploaded_sound')
  );
