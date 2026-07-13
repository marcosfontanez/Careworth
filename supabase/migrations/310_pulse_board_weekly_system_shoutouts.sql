-- ============================================================
-- Migration 310 · Pulse Board weekly official PulseVerse shoutouts (Phase 1)
-- Extends profile_board_shoutouts; templates + delivery log; cron RPC batch.
-- ============================================================

-- ---------------------------------------------------------------------------
-- 1. Profile opt-out (separate from pulse_board_enabled visitor toggle)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists weekly_pulseverse_board_enabled boolean not null default true;

comment on column public.profiles.weekly_pulseverse_board_enabled is
  'When false, skip weekly official PulseVerse system messages on this user Pulse Board.';

-- ---------------------------------------------------------------------------
-- 2. Extend profile_board_shoutouts for system entries
-- ---------------------------------------------------------------------------
alter table public.profile_board_shoutouts
  add column if not exists entry_type text not null default 'user',
  add column if not exists source text null,
  add column if not exists template_id uuid null,
  add column if not exists campaign_key text null,
  add column if not exists week_start_date date null;

alter table public.profile_board_shoutouts
  alter column author_id drop not null;

alter table public.profile_board_shoutouts
  drop constraint if exists profile_board_shoutouts_entry_type_check;

alter table public.profile_board_shoutouts
  add constraint profile_board_shoutouts_entry_type_check
  check (entry_type in ('user', 'system_weekly'));

alter table public.profile_board_shoutouts
  drop constraint if exists profile_board_shoutouts_user_author_required;

alter table public.profile_board_shoutouts
  add constraint profile_board_shoutouts_user_author_required
  check (entry_type = 'system_weekly' or author_id is not null);

alter table public.profile_board_shoutouts
  drop constraint if exists profile_board_shoutouts_system_author_null;

alter table public.profile_board_shoutouts
  add constraint profile_board_shoutouts_system_author_null
  check (entry_type <> 'system_weekly' or author_id is null);

alter table public.profile_board_shoutouts
  drop constraint if exists profile_board_shoutouts_body_len;

alter table public.profile_board_shoutouts
  add constraint profile_board_shoutouts_body_len check (
    char_length(trim(body)) >= 1
    and (
      (entry_type = 'user' and char_length(body) <= 160)
      or (entry_type = 'system_weekly' and char_length(body) <= 280)
    )
  );

comment on column public.profile_board_shoutouts.entry_type is
  'user = visitor shoutout; system_weekly = official PulseVerse Monday message.';

create index if not exists idx_profile_board_shoutouts_weekly
  on public.profile_board_shoutouts (profile_owner_id, week_start_date, campaign_key)
  where entry_type = 'system_weekly' and status = 'active';

-- ---------------------------------------------------------------------------
-- 3. Weekly templates (editable without app release)
-- ---------------------------------------------------------------------------
create table if not exists public.pulse_board_weekly_templates (
  id uuid primary key default gen_random_uuid(),
  template_key text not null unique,
  audience_segment text not null default 'general',
  message_body text not null,
  active boolean not null default true,
  weight integer not null default 1,
  starts_at timestamptz null,
  ends_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pulse_board_weekly_templates_segment_check check (
    audience_segment in (
      'general',
      'new_user',
      'creator',
      'quiet_user',
      'circle_active',
      'healthcare_rooted'
    )
  ),
  constraint pulse_board_weekly_templates_weight_positive check (weight > 0),
  constraint pulse_board_weekly_templates_body_len check (
    char_length(trim(message_body)) >= 1 and char_length(message_body) <= 280
  )
);

comment on table public.pulse_board_weekly_templates is
  'Preapproved PulseVerse weekly Pulse Board copy — placeholders: {displayName}, {firstName}, {communityName}.';

create index if not exists idx_pulse_board_weekly_templates_segment_active
  on public.pulse_board_weekly_templates (audience_segment, active);

alter table public.pulse_board_weekly_templates enable row level security;

revoke all on public.pulse_board_weekly_templates from authenticated, anon;
grant select on public.pulse_board_weekly_templates to service_role;

alter table public.profile_board_shoutouts
  drop constraint if exists profile_board_shoutouts_template_fk;

alter table public.profile_board_shoutouts
  add constraint profile_board_shoutouts_template_fk
  foreign key (template_id) references public.pulse_board_weekly_templates (id)
  on delete set null;

-- ---------------------------------------------------------------------------
-- 4. Delivery log (idempotency)
-- ---------------------------------------------------------------------------
create table if not exists public.pulse_board_weekly_deliveries (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references public.profiles (id) on delete cascade,
  week_start_date date not null,
  template_id uuid not null references public.pulse_board_weekly_templates (id),
  board_entry_id uuid not null references public.profile_board_shoutouts (id) on delete cascade,
  campaign_key text not null default 'weekly_pulseverse',
  created_at timestamptz not null default now(),
  constraint pulse_board_weekly_deliveries_unique_week
    unique (recipient_user_id, week_start_date, campaign_key)
);

comment on table public.pulse_board_weekly_deliveries is
  'One row per user per campaign week — prevents duplicate Monday system shoutouts.';

create index if not exists idx_pulse_board_weekly_deliveries_week
  on public.pulse_board_weekly_deliveries (week_start_date, campaign_key);

alter table public.pulse_board_weekly_deliveries enable row level security;

revoke all on public.pulse_board_weekly_deliveries from authenticated, anon;
grant all on public.pulse_board_weekly_deliveries to service_role;

-- ---------------------------------------------------------------------------
-- 5. Seed templates
-- ---------------------------------------------------------------------------
insert into public.pulse_board_weekly_templates (
  template_key, audience_segment, message_body, weight
) values
  (
    'general_v1',
    'general',
    '{displayName}, your corner of PulseVerse is yours to shape. Thanks for being here this week.',
    1
  ),
  (
    'new_user_v1',
    'new_user',
    'Welcome to your Pulse, {displayName}. Every profile starts with one spark — this week, yours is officially on the board.',
    1
  ),
  (
    'creator_v1',
    'creator',
    '{displayName}, your creativity is part of what makes PulseVerse move. Keep posting, keep building, keep pulsing.',
    1
  ),
  (
    'quiet_user_v1',
    'quiet_user',
    'No pressure, {displayName}. Your Pulse is still here when you''re ready. Thanks for being part of the community.',
    1
  ),
  (
    'circle_active_v1',
    'circle_active',
    '{displayName}, thanks for showing up in your Circles this week. The best communities are built one real post at a time.',
    1
  ),
  (
    'healthcare_rooted_v1',
    'healthcare_rooted',
    '{displayName}, your stories and perspective matter here. Thanks for being part of the PulseVerse community.',
    1
  )
on conflict (template_key) do update set
  audience_segment = excluded.audience_segment,
  message_body = excluded.message_body,
  active = excluded.active,
  weight = excluded.weight,
  updated_at = now();

-- ---------------------------------------------------------------------------
-- 6. Helpers
-- ---------------------------------------------------------------------------
create or replace function public.pulse_board_week_start_monday(p_ref timestamptz default now())
returns date
language sql
stable
as $$
  select (date_trunc('week', (p_ref at time zone 'UTC'))::date);
$$;

comment on function public.pulse_board_week_start_monday(timestamptz) is
  'ISO week start (Monday) in UTC for weekly Pulse Board campaigns.';

create or replace function public.render_pulse_board_template(
  p_template_body text,
  p_display_name text,
  p_first_name text,
  p_community_name text default null
)
returns text
language plpgsql
immutable
as $$
declare
  v_display text;
  v_first text;
  v_body text;
begin
  v_display := coalesce(nullif(trim(p_display_name), ''), 'there');
  v_first := coalesce(nullif(trim(p_first_name), ''), v_display);

  v_body := coalesce(p_template_body, '');
  v_body := replace(v_body, '{displayName}', v_display);
  v_body := replace(v_body, '{firstName}', v_first);

  if p_community_name is not null and trim(p_community_name) <> '' then
    v_body := replace(v_body, '{communityName}', trim(p_community_name));
  else
    v_body := replace(v_body, '{communityName}', 'PulseVerse');
  end if;

  v_body := trim(v_body);
  if char_length(v_body) > 280 then
    v_body := left(v_body, 277) || '...';
  end if;
  return v_body;
end;
$$;

create or replace function public.is_user_banned_for_pulse_board(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_bans b
    where b.user_id = p_user_id
      and (b.expires_at is null or b.expires_at > now())
  );
$$;

create or replace function public.resolve_pulse_board_weekly_segment(p_user_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_recent_post boolean := false;
  v_recent_circle boolean := false;
begin
  select * into v_profile from public.profiles p where p.id = p_user_id;
  if v_profile.id is null then
    return 'general';
  end if;

  if v_profile.created_at > now() - interval '14 days' then
    return 'new_user';
  end if;

  select exists (
    select 1
    from public.circle_threads t
    where t.author_id = p_user_id
      and t.created_at > now() - interval '30 days'
      and coalesce(t.moderation_status, 'active') = 'active'
  )
  or exists (
    select 1
    from public.circle_replies r
    where r.author_id = p_user_id
      and r.created_at > now() - interval '30 days'
      and coalesce(r.moderation_status, 'active') = 'active'
  )
  into v_recent_circle;

  if v_recent_circle then
    return 'circle_active';
  end if;

  select exists (
    select 1
    from public.posts po
    where po.creator_id = p_user_id
      and po.created_at > now() - interval '30 days'
  )
  into v_recent_post;

  if v_recent_post then
    return 'creator';
  end if;

  if coalesce(v_profile.audience_role, '') = 'healthcare_worker'
     or coalesce(v_profile.role, '') in ('nurse', 'doctor', 'np', 'pa', 'cna', 'rt', 'pharmacist', 'therapist')
  then
    return 'healthcare_rooted';
  end if;

  if not v_recent_post and not v_recent_circle then
    return 'quiet_user';
  end if;

  return 'general';
end;
$$;

create or replace function public.pick_pulse_board_weekly_template(
  p_segment text,
  p_user_id uuid,
  p_week_start date
)
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_templates uuid[];
  v_count integer;
  v_idx integer;
begin
  select coalesce(array_agg(t.id order by t.template_key), '{}'::uuid[])
    into v_templates
  from public.pulse_board_weekly_templates t
  where t.active
    and t.audience_segment = p_segment
    and (t.starts_at is null or t.starts_at <= now())
    and (t.ends_at is null or t.ends_at > now());

  v_count := coalesce(array_length(v_templates, 1), 0);
  if v_count = 0 then
    select coalesce(array_agg(t.id order by t.template_key), '{}'::uuid[])
      into v_templates
    from public.pulse_board_weekly_templates t
    where t.active
      and t.audience_segment = 'general'
      and (t.starts_at is null or t.starts_at <= now())
      and (t.ends_at is null or t.ends_at > now());
    v_count := coalesce(array_length(v_templates, 1), 0);
  end if;

  if v_count = 0 then
    return null;
  end if;

  v_idx := (abs(hashtext(p_user_id::text || ':' || p_week_start::text)) % v_count) + 1;
  return v_templates[v_idx];
end;
$$;

create or replace function public.is_eligible_for_pulse_board_weekly(p_user_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
begin
  select * into v_profile from public.profiles p where p.id = p_user_id;
  if v_profile.id is null then
    return false;
  end if;

  if coalesce(v_profile.weekly_pulseverse_board_enabled, true) = false then
    return false;
  end if;

  if public.is_user_banned_for_pulse_board(p_user_id) then
    return false;
  end if;

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Per-user idempotent delivery
-- ---------------------------------------------------------------------------
create or replace function public.deliver_pulse_board_weekly_to_user(
  p_recipient_user_id uuid,
  p_week_start date,
  p_campaign_key text default 'weekly_pulseverse',
  p_dry_run boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_segment text;
  v_template_id uuid;
  v_template_body text;
  v_message text;
  v_board_id uuid;
  v_delivery_id uuid;
begin
  if p_recipient_user_id is null or p_week_start is null then
    return jsonb_build_object('status', 'error', 'reason', 'missing_args');
  end if;

  if exists (
    select 1
    from public.pulse_board_weekly_deliveries d
    where d.recipient_user_id = p_recipient_user_id
      and d.week_start_date = p_week_start
      and d.campaign_key = p_campaign_key
  ) then
    return jsonb_build_object('status', 'skipped_existing');
  end if;

  if not public.is_eligible_for_pulse_board_weekly(p_recipient_user_id) then
    return jsonb_build_object('status', 'skipped_ineligible');
  end if;

  select * into v_profile from public.profiles p where p.id = p_recipient_user_id;
  v_segment := public.resolve_pulse_board_weekly_segment(p_recipient_user_id);
  v_template_id := public.pick_pulse_board_weekly_template(v_segment, p_recipient_user_id, p_week_start);

  if v_template_id is null then
    return jsonb_build_object('status', 'error', 'reason', 'no_template');
  end if;

  select t.message_body into v_template_body
  from public.pulse_board_weekly_templates t
  where t.id = v_template_id;

  v_message := public.render_pulse_board_template(
    v_template_body,
    v_profile.display_name,
    v_profile.first_name,
    null
  );

  if p_dry_run then
    return jsonb_build_object(
      'status', 'dry_run',
      'segment', v_segment,
      'template_id', v_template_id,
      'message', v_message
    );
  end if;

  insert into public.profile_board_shoutouts (
    profile_owner_id,
    author_id,
    body,
    entry_type,
    source,
    template_id,
    campaign_key,
    week_start_date,
    status
  )
  values (
    p_recipient_user_id,
    null,
    v_message,
    'system_weekly',
    'pulseverse',
    v_template_id,
    p_campaign_key,
    p_week_start,
    'active'
  )
  returning id into v_board_id;

  begin
    insert into public.pulse_board_weekly_deliveries (
      recipient_user_id,
      week_start_date,
      template_id,
      board_entry_id,
      campaign_key
    )
    values (
      p_recipient_user_id,
      p_week_start,
      v_template_id,
      v_board_id,
      p_campaign_key
    )
    returning id into v_delivery_id;
  exception
    when unique_violation then
      delete from public.profile_board_shoutouts where id = v_board_id;
      return jsonb_build_object('status', 'skipped_existing');
  end;

  return jsonb_build_object(
    'status', 'delivered',
    'board_entry_id', v_board_id,
    'delivery_id', v_delivery_id,
    'segment', v_segment,
    'template_id', v_template_id
  );
end;
$$;

revoke all on function public.deliver_pulse_board_weekly_to_user(uuid, date, text, boolean) from public;
grant execute on function public.deliver_pulse_board_weekly_to_user(uuid, date, text, boolean) to service_role;

-- ---------------------------------------------------------------------------
-- 8. Batch runner (cursor pagination)
-- ---------------------------------------------------------------------------
create or replace function public.run_pulse_board_weekly_deliveries(
  p_week_start date default null,
  p_batch_size integer default 500,
  p_after_user_id uuid default null,
  p_campaign_key text default 'weekly_pulseverse',
  p_dry_run boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_week date;
  v_user_id uuid;
  v_result jsonb;
  v_considered integer := 0;
  v_delivered integer := 0;
  v_skipped_existing integer := 0;
  v_skipped_ineligible integer := 0;
  v_errors integer := 0;
  v_last_user_id uuid := null;
  v_limit integer := greatest(1, least(coalesce(p_batch_size, 500), 1000));
begin
  v_week := coalesce(p_week_start, public.pulse_board_week_start_monday(now()));

  for v_user_id in
    select p.id
    from public.profiles p
    where p_after_user_id is null or p.id > p_after_user_id
    order by p.id
    limit v_limit
  loop
    v_considered := v_considered + 1;
    v_last_user_id := v_user_id;

    begin
      v_result := public.deliver_pulse_board_weekly_to_user(
        v_user_id,
        v_week,
        p_campaign_key,
        p_dry_run
      );

      case v_result ->> 'status'
        when 'delivered' then v_delivered := v_delivered + 1;
        when 'skipped_existing' then v_skipped_existing := v_skipped_existing + 1;
        when 'skipped_ineligible' then v_skipped_ineligible := v_skipped_ineligible + 1;
        when 'dry_run' then v_delivered := v_delivered + 1;
        else v_errors := v_errors + 1;
      end case;
    exception
      when others then
        v_errors := v_errors + 1;
    end;
  end loop;

  return jsonb_build_object(
    'week_start_date', v_week,
    'campaign_key', p_campaign_key,
    'users_considered', v_considered,
    'delivered', v_delivered,
    'skipped_existing', v_skipped_existing,
    'skipped_ineligible', v_skipped_ineligible,
    'errors', v_errors,
    'next_cursor', case when v_considered >= v_limit then v_last_user_id else null end,
    'dry_run', p_dry_run
  );
end;
$$;

revoke all on function public.run_pulse_board_weekly_deliveries(date, integer, uuid, text, boolean) from public;
grant execute on function public.run_pulse_board_weekly_deliveries(date, integer, uuid, text, boolean) to service_role;

-- ---------------------------------------------------------------------------
-- 9. Read RPC — expose system fields
-- ---------------------------------------------------------------------------
create or replace function public.get_profile_board_shoutouts(p_profile_owner_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_viewer uuid := auth.uid();
  v_is_owner boolean := v_viewer is not null and v_viewer = p_profile_owner_id;
  v_is_staff boolean := public.viewer_is_staff();
  v_board_enabled boolean := true;
  v_pinned jsonb;
  v_items jsonb;
  v_limit integer;
begin
  if p_profile_owner_id is null then
    raise exception 'profile required' using errcode = '22000';
  end if;

  if not v_is_owner and not v_is_staff then
    if not public.viewer_can_view_pulse_board(p_profile_owner_id) then
      raise exception 'not allowed' using errcode = '42501';
    end if;

    select coalesce(pr.pulse_board_enabled, true)
      into v_board_enabled
    from public.profiles pr
    where pr.id = p_profile_owner_id;

    if not v_board_enabled then
      return jsonb_build_object(
        'pinned', null,
        'items', '[]'::jsonb,
        'is_owner_view', false
      );
    end if;
  end if;

  perform public.apply_pulse_board_auto_archive(p_profile_owner_id);

  select to_jsonb(row)
    into v_pinned
  from (
    select
      s.id,
      s.profile_owner_id,
      s.author_id,
      s.body,
      s.status,
      s.pinned_at,
      s.archived_at,
      s.created_at,
      s.entry_type,
      s.source,
      s.template_id,
      s.campaign_key,
      s.week_start_date
    from public.profile_board_shoutouts s
    where s.profile_owner_id = p_profile_owner_id
      and s.pinned_at is not null
      and s.status = 'active'
      and s.deleted_at is null
      and s.hidden_at is null
    order by s.pinned_at desc
    limit 1
  ) row;

  v_limit := case when v_is_owner or v_is_staff then 100 else 30 end;

  select coalesce(jsonb_agg(to_jsonb(row) order by row.created_at desc), '[]'::jsonb)
    into v_items
  from (
    select
      s.id,
      s.profile_owner_id,
      s.author_id,
      s.body,
      s.status,
      s.pinned_at,
      s.archived_at,
      s.created_at,
      s.entry_type,
      s.source,
      s.template_id,
      s.campaign_key,
      s.week_start_date
    from public.profile_board_shoutouts s
    where s.profile_owner_id = p_profile_owner_id
      and s.pinned_at is null
      and s.status = 'active'
      and s.deleted_at is null
      and s.hidden_at is null
      and (
        v_is_owner
        or v_is_staff
        or s.archived_at is null
      )
    order by s.created_at desc
    limit v_limit
  ) row;

  return jsonb_build_object(
    'pinned', v_pinned,
    'items', coalesce(v_items, '[]'::jsonb),
    'is_owner_view', v_is_owner or v_is_staff
  );
end;
$$;

grant execute on function public.get_profile_board_shoutouts(uuid) to authenticated, anon;

-- ---------------------------------------------------------------------------
-- 10. Moderation — system entries: owner hide/delete only (no pin/report)
-- ---------------------------------------------------------------------------
create or replace function public.moderate_profile_board_shoutout(
  p_shoutout_id uuid,
  p_action text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_row public.profile_board_shoutouts;
  v_action text := lower(trim(coalesce(p_action, '')));
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_row
    from public.profile_board_shoutouts
   where id = p_shoutout_id;

  if v_row.id is null then
    raise exception 'shoutout not found' using errcode = '22000';
  end if;

  if v_row.entry_type = 'system_weekly' and v_action in ('pin', 'unpin', 'report') then
    raise exception 'invalid action' using errcode = '22000';
  end if;

  if v_action = 'author_delete' then
    if v_row.entry_type = 'system_weekly' then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    if v_row.author_id <> v_user then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    update public.profile_board_shoutouts
       set status = 'deleted', deleted_at = now(), hidden_at = null, pinned_at = null
     where id = p_shoutout_id;
    return;
  end if;

  if v_row.profile_owner_id <> v_user and not public.viewer_is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if v_action = 'hide' then
    update public.profile_board_shoutouts
       set status = 'hidden', hidden_at = now(), pinned_at = null
     where id = p_shoutout_id;
  elsif v_action = 'delete' then
    update public.profile_board_shoutouts
       set status = 'deleted', deleted_at = now(), pinned_at = null
     where id = p_shoutout_id;
  elsif v_action = 'report' then
    update public.profile_board_shoutouts
       set status = 'reported', reported_at = now(), pinned_at = null
     where id = p_shoutout_id;
  elsif v_action = 'pin' then
    if v_row.status <> 'active' or v_row.deleted_at is not null or v_row.hidden_at is not null then
      raise exception 'shoutout not found' using errcode = '22000';
    end if;
    update public.profile_board_shoutouts
       set pinned_at = null
     where profile_owner_id = v_row.profile_owner_id
       and pinned_at is not null
       and id <> p_shoutout_id;
    update public.profile_board_shoutouts
       set pinned_at = now(), archived_at = null
     where id = p_shoutout_id;
  elsif v_action = 'unpin' then
    update public.profile_board_shoutouts
       set
         pinned_at = null,
         archived_at = case
           when created_at < now() - interval '90 days' then coalesce(archived_at, now())
           else null
         end
     where id = p_shoutout_id
       and profile_owner_id = v_row.profile_owner_id;
  else
    raise exception 'invalid action' using errcode = '22000';
  end if;
end;
$$;

grant execute on function public.moderate_profile_board_shoutout(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 11. Visitor post — always user entries only
-- ---------------------------------------------------------------------------
create or replace function public.post_profile_board_shoutout(
  p_profile_owner_id uuid,
  p_body text
)
returns public.profile_board_shoutouts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_trimmed text;
  v_row public.profile_board_shoutouts;
  v_actor_name text;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  v_trimmed := trim(coalesce(p_body, ''));
  if char_length(v_trimmed) < 1 then
    raise exception 'empty shoutout' using errcode = '22000';
  end if;
  if char_length(v_trimmed) > 160 then
    raise exception 'shoutout too long' using errcode = '22000';
  end if;
  if v_trimmed ~* '(https?://|www\.)' then
    raise exception 'links not allowed' using errcode = '22000';
  end if;

  if v_user = p_profile_owner_id then
    raise exception 'self shoutouts not allowed' using errcode = '22000';
  end if;

  if not public.viewer_can_view_pulse_board(p_profile_owner_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if not coalesce(
    (select pr.pulse_board_enabled from public.profiles pr where pr.id = p_profile_owner_id),
    true
  ) then
    raise exception 'board disabled' using errcode = '22000';
  end if;

  if exists (
    select 1
    from public.profile_board_shoutouts s
    where s.author_id = v_user
      and s.profile_owner_id = p_profile_owner_id
      and s.created_at > now() - interval '30 seconds'
      and s.status = 'active'
  ) then
    raise exception 'rate limited cooldown' using errcode = '22000';
  end if;

  if (
    select count(*)::int
    from public.profile_board_shoutouts s
    where s.author_id = v_user
      and s.profile_owner_id = p_profile_owner_id
      and s.created_at > now() - interval '1 hour'
      and s.status in ('active', 'hidden', 'reported', 'pending')
  ) >= 12 then
    raise exception 'rate limited hourly cap' using errcode = '22000';
  end if;

  insert into public.profile_board_shoutouts (
    profile_owner_id,
    author_id,
    body,
    entry_type
  )
  values (
    p_profile_owner_id,
    v_user,
    v_trimmed,
    'user'
  )
  returning * into v_row;

  begin
    select coalesce(
      nullif(trim(p.display_name), ''),
      nullif(trim(p.username), ''),
      'Someone'
    )
      into v_actor_name
    from public.profiles p
    where p.id = v_user;

    insert into public.notifications (user_id, actor_id, type, message, target_id, read)
    values (
      p_profile_owner_id,
      v_user,
      'pulse_board_shoutout',
      coalesce(v_actor_name, 'Someone') || ' left a Pulse on your board.',
      'pulse_board:' || p_profile_owner_id::text,
      false
    );
  exception when others then
    perform public.log_trigger_error(
      'post_profile_board_shoutout_notify',
      'INSERT',
      'profile_board_shoutouts',
      sqlstate,
      sqlerrm,
      jsonb_build_object(
        'profile_owner_id', p_profile_owner_id,
        'shoutout_id', v_row.id,
        'author_id', v_user
      )
    );
  end;

  return v_row;
end;
$$;

grant execute on function public.post_profile_board_shoutout(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 12. Re-apply profiles column grants (weekly_pulseverse_board_enabled)
-- ---------------------------------------------------------------------------
do $$
declare
  col_list text;
begin
  select string_agg(quote_ident(column_name), ', ')
    into col_list
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'profiles'
    and column_name <> 'role_admin';

  execute 'revoke select on public.profiles from authenticated';
  execute format('grant select (%s) on public.profiles to authenticated', col_list);

  execute 'revoke select on public.profiles from anon';
  execute format('grant select (%s) on public.profiles to anon', col_list);
end $$;
