-- Sound detail page: usage count for a reusable PulseVerse sound (source video post UUID).

create or replace function public.get_sound_usage_count(p_source_post_id uuid)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::bigint
  from public.posts p
  where coalesce(p.privacy_mode, 'public') = 'public'
    and coalesce(p.is_anonymous, false) = false
    and coalesce(p.scheduled_status, 'live') = 'live'
    and coalesce(p.media_processing_status, 'ready') not in ('queued', 'running', 'failed')
    and (
      p.id = p_source_post_id
      or p.sound_source_post_id = p_source_post_id
      or (
        p.post_sound_source = 'pulseverse_sound'
        and p.post_sound_id = p_source_post_id::text
      )
    );
$$;

comment on function public.get_sound_usage_count(uuid) is
  'Public posts using a reusable PulseVerse sound (source post id), including the original.';

grant execute on function public.get_sound_usage_count(uuid) to anon, authenticated, service_role;
