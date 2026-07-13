-- Phase 1: optional soundtrack metadata for photo / carousel posts.
-- PulseVerse sounds reuse sound_source_* columns; uploads use sound_source_media_url.
-- Backward compatible — all columns nullable; existing posts unchanged.

alter table public.posts
  add column if not exists post_sound_source text,
  add column if not exists post_sound_id text,
  add column if not exists post_sound_metadata jsonb,
  add column if not exists post_sound_start_ms integer not null default 0,
  add column if not exists post_sound_duration_ms integer;

comment on column public.posts.post_sound_source is
  'Sound attachment source: pulseverse_sound | uploaded_sound.';

comment on column public.posts.post_sound_id is
  'Stable id: PulseVerse source post id or client upload id.';

comment on column public.posts.post_sound_metadata is
  'Display metadata (title, artist, artwork_url, from_video, original_filename).';

alter table public.posts drop constraint if exists posts_post_sound_source_check;

alter table public.posts
  add constraint posts_post_sound_source_check
  check (
    post_sound_source is null
    or post_sound_source in ('pulseverse_sound', 'uploaded_sound')
  );

-- Expose Phase 1 sound columns through the viewer-safe feed projection.
drop view if exists public.posts_viewer_safe;

create view public.posts_viewer_safe
with (security_invoker = false, security_barrier = true) as
select
  p.id,
  public.viewer_safe_creator_id(p.creator_id, p.is_anonymous) as creator_id,
  p.type,
  p.caption,
  p.created_at,
  p.edited_at,
  p.media_url,
  p.thumbnail_url,
  p.additional_media,
  p.hashtags,
  p.communities,
  p.feed_type_eligible,
  p.role_context,
  p.specialty_context,
  p.location_context,
  p.is_anonymous,
  p.privacy_mode,
  p.like_count,
  p.comment_count,
  p.share_count,
  p.view_count,
  p.save_count,
  p.reaction_heart_count,
  p.reaction_haha_count,
  p.reaction_wow_count,
  p.reaction_sad_count,
  p.reaction_angry_count,
  p.reaction_clap_count,
  p.ranking_score,
  p.sound_title,
  p.sound_source_post_id,
  p.sound_source_media_url,
  p.post_sound_source,
  p.post_sound_id,
  p.post_sound_metadata,
  p.post_sound_start_ms,
  p.post_sound_duration_ms,
  p.stitch_source_post_id,
  p.source_live_stream_id,
  p.source_post_id,
  p.source_creator_id,
  p.duet_parent_id,
  p.duet_layout_mode,
  p.video_look_id,
  p.video_overlay_text,
  p.video_overlay_style,
  p.mood_preset,
  p.cover_alt_url,
  p.clip_start_seconds,
  p.clip_end_seconds,
  p.allow_viewer_clips,
  p.allow_remix,
  p.allow_clip_downloads,
  p.comments_disabled,
  p.is_education,
  p.evidence_label,
  p.evidence_url,
  p.education_citations,
  p.shift_context,
  p.scheduled_status,
  p.scheduled_at,
  p.series_id,
  p.series_part,
  p.series_total,
  p.media_processing_status,
  p.media_processing_error,
  p.media_processing_job_id
from public.posts p
where public.viewer_can_read_post_row(p.creator_id, p.privacy_mode);

comment on view public.posts_viewer_safe is
  'SECURITY DEFINER (intentional): masks anonymous creator_id; filters private/hidden rows per viewer.';

grant select on public.posts_viewer_safe to anon, authenticated, service_role;
