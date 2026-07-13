-- Prize-path equip must not leave a stale shop `is_equipped` row — that made
-- Customize / My Borders show two "Equipped" tiles and hid Equip CTAs.

create or replace function public.set_selected_pulse_avatar_frame(p_frame_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if p_frame_id is not null and not exists (
    select 1
    from public.user_pulse_avatar_frames u
    where u.user_id = v_uid
      and u.frame_id = p_frame_id
  ) then
    raise exception 'pulse_avatar_frame_not_owned';
  end if;

  update public.user_inventory
  set is_equipped = false
  where user_id = v_uid
    and item_kind = 'border';

  update public.profiles
  set selected_pulse_avatar_frame_id = p_frame_id,
      updated_at = now()
  where id = v_uid;
end;
$$;
