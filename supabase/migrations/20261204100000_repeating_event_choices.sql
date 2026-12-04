-- This event, this and following events, or all events (Matt, 4 December
-- 2026: "Add the ability to edit or delete a single event in a series. Use
-- common standards so it is intuitive", and yes to the six recommendations).
--
-- A weekly event is one row a week, sharing series_id
-- (20261127800000_team_events.sql, 20261128000000_hq_calendars.sql). Until
-- now a change touched one week only, and cancelling or removing offered
-- "this one" or "this and later weeks". Now changing, cancelling, bringing
-- back and removing each ask the same question as Google and Outlook
-- calendars: this event, this and following events, or all events.
--
-- The rules:
--   - weeks that have already started stay as they were, whichever choice is
--     made, except the one the member opened;
--   - only what the member changes now is copied to the other weeks: a week
--     changed on its own keeps its other differences, and a cancelled week
--     stays cancelled;
--   - moving the day moves every week it reaches by the same number of days;
--   - "this and following" and "all events" can also change the last week:
--     weeks are added, up to a year from the opened one and 12 months from
--     today, or the weeks after the new last one are removed (those that
--     haven't started);
--   - who may do each thing is unchanged: the squad's or team's coaches and
--     managers and admins for squad and team events; admins on a calendar
--     kept in the app, and the person who suggested a waiting suggestion for
--     their own weeks of it.
--
-- Moving a Microsoft 365 calendar into the app now keeps its weekly repeats
-- together as a series (the app sends a "series" key with each event), so
-- these choices reach them too. Calendars moved in before this stay as they
-- are: the key wasn't kept.
--
-- Additive: new functions, and admin_move_calendar_into_hq reads one more
-- key. The older functions stay for apps that haven't updated. No rows change.

begin;

-- ---------------------------------------------------------------------------
-- Where a week lands
-- ---------------------------------------------------------------------------

-- A week's new start and finish after a change: moved by p_shift days in the
-- club's own calendar, and, when the times changed (p_timing), given the new
-- start time and length from p_new_start and p_new_end. Otherwise it keeps
-- its own clock times and length, so a week changed on its own stays as it
-- was. Clock times stay put across daylight saving.
create or replace function public.moved_event_times(
  p_starts timestamptz,
  p_ends timestamptz,
  p_shift int,
  p_timing boolean,
  p_new_start timestamptz,
  p_new_end timestamptz,
  out starts_at timestamptz,
  out ends_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_zone text := public.club_timezone();
  v_start timestamp;
  v_end timestamp;
begin
  if p_timing then
    v_start := ((p_starts at time zone v_zone)::date + p_shift) + (p_new_start at time zone v_zone)::time;
    v_end := v_start + ((p_new_end at time zone v_zone) - (p_new_start at time zone v_zone));
  else
    v_start := (p_starts at time zone v_zone) + make_interval(days => p_shift);
    v_end := (p_ends at time zone v_zone) + make_interval(days => p_shift);
  end if;
  starts_at := v_start at time zone v_zone;
  ends_at := v_end at time zone v_zone;
end;
$$;
revoke execute on function public.moved_event_times(timestamptz, timestamptz, int, boolean, timestamptz, timestamptz)
  from public, anon, authenticated;

-- Whether a change moved the start time, the length or all day, rather than
-- just the day: then every week takes the new times.
create or replace function public.event_timing_changed(
  p_old_all_day boolean, p_old_starts timestamptz, p_old_ends timestamptz,
  p_new_all_day boolean, p_new_starts timestamptz, p_new_ends timestamptz
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_old_all_day <> p_new_all_day
    or (p_old_starts at time zone public.club_timezone())::time
       <> (p_new_starts at time zone public.club_timezone())::time
    or (p_old_ends at time zone public.club_timezone()) - (p_old_starts at time zone public.club_timezone())
       <> (p_new_ends at time zone public.club_timezone()) - (p_new_starts at time zone public.club_timezone());
$$;
revoke execute on function public.event_timing_changed(boolean, timestamptz, timestamptz, boolean, timestamptz, timestamptz)
  from public, anon, authenticated;

-- Checks a new last week for a weekly event whose opened week is on p_day.
create or replace function public.check_series_end(p_day date, p_repeat_until date)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_repeat_until < p_day then
    raise exception 'The last week can''t be before this one';
  end if;
  if p_repeat_until > p_day + 357 or p_repeat_until > (public.club_today() + interval '12 months')::date then
    raise exception 'A weekly event can repeat for up to a year';
  end if;
end;
$$;
revoke execute on function public.check_series_end(date, date) from public, anon, authenticated;

create or replace function public.check_event_scope(p_scope text, p_series uuid)
returns text
language plpgsql
immutable
set search_path = ''
as $$
begin
  if coalesce(p_scope, '') not in ('one', 'following', 'all') then
    raise exception 'Choose this event, this and following events, or all events';
  end if;
  if p_scope <> 'one' and p_series is null then
    raise exception 'That event doesn''t repeat';
  end if;
  return p_scope;
end;
$$;
revoke execute on function public.check_event_scope(text, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Squad and team events
-- ---------------------------------------------------------------------------

-- Changes an event: this one (p_scope 'one'), this and following ('following')
-- or all events ('all') of its weekly repeat. The opened event takes the form
-- as it is; the other weeks that haven't started take only what changed. With
-- p_repeat_until (following or all) the last week moves there. Returns how
-- many events were changed, added or removed.
create or replace function public.change_team_event(
  p_id uuid,
  p_scope text,
  p_kind text,
  p_title text,
  p_day date,
  p_end_day date,
  p_all_day boolean,
  p_start time,
  p_end time,
  p_location text,
  p_note text,
  p_staff_only boolean,
  p_repeat_until date
)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.calendar_events;
  v_new public.calendar_events;
  v_scope text;
  v_zone text := public.club_timezone();
  v_shift int;
  v_timing boolean;
  v_day date;
  v_last date;
  v_count int := 1;
  v_n int;
begin
  if not public.team_events_on() then
    raise exception 'Squad and team events are turned off';
  end if;
  select * into v_old from public.calendar_events where id = p_id for update;
  if not found then
    raise exception 'That event is no longer on the calendar';
  end if;
  v_scope := public.check_event_scope(p_scope, v_old.series_id);
  -- The opened event: checked and changed as before, by the same function.
  perform public.save_team_event(p_id, null, p_kind, p_title, p_day, p_end_day, p_all_day,
    p_start, p_end, p_location, p_note, p_staff_only, null);
  if v_scope = 'one' then
    return 1;
  end if;
  select * into v_new from public.calendar_events where id = p_id;
  v_day := (v_new.starts_at at time zone v_zone)::date;
  if p_repeat_until is not null then
    perform public.check_series_end(v_day, p_repeat_until);
  end if;
  v_shift := v_day - (v_old.starts_at at time zone v_zone)::date;
  v_timing := public.event_timing_changed(v_old.all_day, v_old.starts_at, v_old.ends_at,
    v_new.all_day, v_new.starts_at, v_new.ends_at);

  -- The other weeks it reaches, that haven't started.
  update public.calendar_events e
  set kind = case when v_new.kind is distinct from v_old.kind then v_new.kind else e.kind end,
      title = case when v_new.title is distinct from v_old.title then v_new.title else e.title end,
      location = case when v_new.location is distinct from v_old.location then v_new.location else e.location end,
      note = case when v_new.note is distinct from v_old.note then v_new.note else e.note end,
      staff_only = case when v_new.staff_only is distinct from v_old.staff_only then v_new.staff_only else e.staff_only end,
      all_day = case when v_timing then v_new.all_day else e.all_day end,
      starts_at = (public.moved_event_times(e.starts_at, e.ends_at, v_shift, v_timing, v_new.starts_at, v_new.ends_at)).starts_at,
      ends_at = (public.moved_event_times(e.starts_at, e.ends_at, v_shift, v_timing, v_new.starts_at, v_new.ends_at)).ends_at,
      updated_by = auth.uid(),
      updated_at = now()
  where e.series_id = v_old.series_id
    and e.id <> p_id
    and e.starts_at > now()
    and (v_scope = 'all' or e.starts_at > v_old.starts_at);
  get diagnostics v_n = row_count;
  v_count := v_count + v_n;

  if p_repeat_until is not null then
    -- Ends sooner: the weeks after the new last one go, if they haven't started.
    delete from public.calendar_events e
    where e.series_id = v_old.series_id
      and e.id <> p_id
      and e.starts_at > now()
      and (e.starts_at at time zone v_zone)::date > p_repeat_until;
    get diagnostics v_n = row_count;
    v_count := v_count + v_n;
    -- Runs longer: weeks after the last one, like the opened event.
    select max((e.starts_at at time zone v_zone)::date) into v_last
    from public.calendar_events e where e.series_id = v_old.series_id;
    insert into public.calendar_events (
      team_id, kind, title, starts_at, ends_at, all_day, location, note, staff_only,
      series_id, created_by, created_by_name
    )
    select v_new.team_id, v_new.kind, v_new.title,
      ((v_day + k * 7) + (v_new.starts_at at time zone v_zone)::time) at time zone v_zone,
      ((v_day + k * 7) + (v_new.starts_at at time zone v_zone)::time
        + ((v_new.ends_at at time zone v_zone) - (v_new.starts_at at time zone v_zone))) at time zone v_zone,
      v_new.all_day, v_new.location, v_new.note, v_new.staff_only,
      v_old.series_id, auth.uid(), public.my_display_name()
    from generate_series(1, 52) k
    where v_day + k * 7 > v_last and v_day + k * 7 <= p_repeat_until;
    get diagnostics v_n = row_count;
    v_count := v_count + v_n;
  end if;
  return v_count;
end;
$$;
revoke execute on function public.change_team_event(uuid, text, text, text, date, date, boolean, time, time, text, text, boolean, date) from public, anon;
grant execute on function public.change_team_event(uuid, text, text, text, date, date, boolean, time, time, text, text, boolean, date) to authenticated;

-- Cancels this event, this and following, or all events of its weekly
-- repeat; they stay on the calendar, marked cancelled. Weeks that have
-- started stay as they were, except the opened one. Returns how many.
create or replace function public.cancel_team_events(p_id uuid, p_scope text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.calendar_events;
  v_scope text;
  v_count int;
begin
  if not public.team_events_on() then
    raise exception 'Squad and team events are turned off';
  end if;
  select * into v_event from public.calendar_events where id = p_id for update;
  if not found then
    raise exception 'That event is no longer on the calendar';
  end if;
  v_scope := public.check_event_scope(p_scope, v_event.series_id);
  if not public.can_manage_team_events(v_event.team_id) then
    raise exception 'Only the squad''s or team''s coaches and managers can change its events';
  end if;
  update public.calendar_events e
  set cancelled_at = now(), cancelled_by = auth.uid(), cancelled_by_name = public.my_display_name()
  where e.cancelled_at is null
    and (e.id = p_id
      or (v_scope <> 'one' and e.series_id = v_event.series_id and e.starts_at > now()
          and (v_scope = 'all' or e.starts_at > v_event.starts_at)));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke execute on function public.cancel_team_events(uuid, text) from public, anon;
grant execute on function public.cancel_team_events(uuid, text) to authenticated;

-- Brings back this event, this and following, or all cancelled events of its
-- weekly repeat, on the same terms. Returns how many.
create or replace function public.restore_team_events(p_id uuid, p_scope text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.calendar_events;
  v_scope text;
  v_count int;
begin
  if not public.team_events_on() then
    raise exception 'Squad and team events are turned off';
  end if;
  select * into v_event from public.calendar_events where id = p_id for update;
  if not found then
    raise exception 'That event is no longer on the calendar';
  end if;
  v_scope := public.check_event_scope(p_scope, v_event.series_id);
  if not public.can_manage_team_events(v_event.team_id) then
    raise exception 'Only the squad''s or team''s coaches and managers can change its events';
  end if;
  update public.calendar_events e
  set cancelled_at = null, cancelled_by = null, cancelled_by_name = null,
      updated_by = auth.uid(), updated_at = now()
  where e.cancelled_at is not null
    and (e.id = p_id
      or (v_scope <> 'one' and e.series_id = v_event.series_id and e.starts_at > now()
          and (v_scope = 'all' or e.starts_at > v_event.starts_at)));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke execute on function public.restore_team_events(uuid, text) from public, anon;
grant execute on function public.restore_team_events(uuid, text) to authenticated;

-- Takes this event, this and following, or all events of its weekly repeat
-- off the calendar altogether. The opened event must not have started; weeks
-- that have started stay. Returns how many.
create or replace function public.remove_team_events(p_id uuid, p_scope text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.calendar_events;
  v_scope text;
  v_count int;
begin
  if not public.team_events_on() then
    raise exception 'Squad and team events are turned off';
  end if;
  select * into v_event from public.calendar_events where id = p_id for update;
  if not found then
    raise exception 'That event is no longer on the calendar';
  end if;
  v_scope := public.check_event_scope(p_scope, v_event.series_id);
  if not public.can_manage_team_events(v_event.team_id) then
    raise exception 'Only the squad''s or team''s coaches and managers can change its events';
  end if;
  if v_event.starts_at <= now() then
    raise exception 'An event that has started can''t be removed. Cancel it instead';
  end if;
  delete from public.calendar_events e
  where e.id = p_id
    or (v_scope <> 'one' and e.series_id = v_event.series_id and e.starts_at > now()
        and (v_scope = 'all' or e.starts_at > v_event.starts_at));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke execute on function public.remove_team_events(uuid, text) from public, anon;
grant execute on function public.remove_team_events(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Calendars kept in the app
-- ---------------------------------------------------------------------------

-- As change_team_event, for an event on a calendar kept in the app. The
-- other weeks it reaches are the ones in the same state as the opened one
-- (on the calendar, or waiting as a suggestion), and for someone who isn't an
-- admin only their own suggestions. An admin who changes a suggestion accepts
-- every week the change reaches.
create or replace function public.change_hq_event(
  p_id uuid,
  p_scope text,
  p_kind text,
  p_title text,
  p_day date,
  p_end_day date,
  p_all_day boolean,
  p_start time,
  p_end time,
  p_location text,
  p_note text,
  p_repeat_until date
)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.hq_calendar_events;
  v_new public.hq_calendar_events;
  v_admin boolean := public.is_admin();
  v_scope text;
  v_zone text := public.club_timezone();
  v_shift int;
  v_timing boolean;
  v_day date;
  v_last date;
  v_count int := 1;
  v_n int;
begin
  if not public.calendar_on() then
    raise exception 'The calendar is turned off';
  end if;
  select * into v_old from public.hq_calendar_events where id = p_id for update;
  if not found then
    raise exception 'That event is no longer on the calendar';
  end if;
  v_scope := public.check_event_scope(p_scope, v_old.series_id);
  -- The opened event: checked and changed as before, by the same function.
  perform public.save_hq_event(p_id, null, p_kind, p_title, p_day, p_end_day, p_all_day,
    p_start, p_end, p_location, p_note, null);
  if v_scope = 'one' then
    return 1;
  end if;
  select * into v_new from public.hq_calendar_events where id = p_id;
  v_day := (v_new.starts_at at time zone v_zone)::date;
  if p_repeat_until is not null then
    perform public.check_series_end(v_day, p_repeat_until);
  end if;
  v_shift := v_day - (v_old.starts_at at time zone v_zone)::date;
  v_timing := public.event_timing_changed(v_old.all_day, v_old.starts_at, v_old.ends_at,
    v_new.all_day, v_new.starts_at, v_new.ends_at);

  update public.hq_calendar_events e
  set kind = case when v_new.kind is distinct from v_old.kind then v_new.kind else e.kind end,
      title = case when v_new.title is distinct from v_old.title then v_new.title else e.title end,
      location = case when v_new.location is distinct from v_old.location then v_new.location else e.location end,
      note = case when v_new.note is distinct from v_old.note then v_new.note else e.note end,
      all_day = case when v_timing then v_new.all_day else e.all_day end,
      starts_at = (public.moved_event_times(e.starts_at, e.ends_at, v_shift, v_timing, v_new.starts_at, v_new.ends_at)).starts_at,
      ends_at = (public.moved_event_times(e.starts_at, e.ends_at, v_shift, v_timing, v_new.starts_at, v_new.ends_at)).ends_at,
      status = v_new.status,
      decided_by = case when e.status <> v_new.status then v_new.decided_by else e.decided_by end,
      decided_by_name = case when e.status <> v_new.status then v_new.decided_by_name else e.decided_by_name end,
      decided_at = case when e.status <> v_new.status then v_new.decided_at else e.decided_at end,
      updated_by = auth.uid(),
      updated_at = now()
  where e.series_id = v_old.series_id
    and e.id <> p_id
    and e.status = v_old.status
    and (v_admin or e.created_by = auth.uid())
    and e.starts_at > now()
    and (v_scope = 'all' or e.starts_at > v_old.starts_at);
  get diagnostics v_n = row_count;
  v_count := v_count + v_n;

  if p_repeat_until is not null then
    delete from public.hq_calendar_events e
    where e.series_id = v_old.series_id
      and e.id <> p_id
      and e.status in (v_old.status, v_new.status)
      and (v_admin or e.created_by = auth.uid())
      and e.starts_at > now()
      and (e.starts_at at time zone v_zone)::date > p_repeat_until;
    get diagnostics v_n = row_count;
    v_count := v_count + v_n;
    select max((e.starts_at at time zone v_zone)::date) into v_last
    from public.hq_calendar_events e
    where e.series_id = v_old.series_id and e.status in (v_old.status, v_new.status);
    insert into public.hq_calendar_events (
      calendar_id, kind, title, starts_at, ends_at, all_day, location, note,
      series_id, status, decided_by, decided_by_name, decided_at, created_by, created_by_name
    )
    select v_new.calendar_id, v_new.kind, v_new.title,
      ((v_day + k * 7) + (v_new.starts_at at time zone v_zone)::time) at time zone v_zone,
      ((v_day + k * 7) + (v_new.starts_at at time zone v_zone)::time
        + ((v_new.ends_at at time zone v_zone) - (v_new.starts_at at time zone v_zone))) at time zone v_zone,
      v_new.all_day, v_new.location, v_new.note,
      v_old.series_id, v_new.status, v_new.decided_by, v_new.decided_by_name, v_new.decided_at,
      auth.uid(), public.my_display_name()
    from generate_series(1, 52) k
    where v_day + k * 7 > v_last and v_day + k * 7 <= p_repeat_until;
    get diagnostics v_n = row_count;
    v_count := v_count + v_n;
  end if;
  return v_count;
end;
$$;
revoke execute on function public.change_hq_event(uuid, text, text, text, date, date, boolean, time, time, text, text, date) from public, anon;
grant execute on function public.change_hq_event(uuid, text, text, text, date, date, boolean, time, time, text, text, date) to authenticated;

-- An admin cancels this event, this and following, or all events of its
-- weekly repeat. Returns how many.
create or replace function public.cancel_hq_events(p_id uuid, p_scope text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.hq_calendar_events;
  v_scope text;
  v_count int;
begin
  if not public.calendar_on() then
    raise exception 'The calendar is turned off';
  end if;
  if not public.is_admin() then
    raise exception 'Only admins can change this calendar''s events';
  end if;
  select * into v_event from public.hq_calendar_events where id = p_id for update;
  if not found or v_event.status <> 'on' then
    raise exception 'That event is no longer on the calendar';
  end if;
  v_scope := public.check_event_scope(p_scope, v_event.series_id);
  update public.hq_calendar_events e
  set cancelled_at = now(), cancelled_by = auth.uid(), cancelled_by_name = public.my_display_name()
  where e.cancelled_at is null and e.status = 'on'
    and (e.id = p_id
      or (v_scope <> 'one' and e.series_id = v_event.series_id and e.starts_at > now()
          and (v_scope = 'all' or e.starts_at > v_event.starts_at)));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke execute on function public.cancel_hq_events(uuid, text) from public, anon;
grant execute on function public.cancel_hq_events(uuid, text) to authenticated;

-- An admin brings back this event, this and following, or all cancelled
-- events of its weekly repeat. Returns how many.
create or replace function public.restore_hq_events(p_id uuid, p_scope text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.hq_calendar_events;
  v_scope text;
  v_count int;
begin
  if not public.calendar_on() then
    raise exception 'The calendar is turned off';
  end if;
  if not public.is_admin() then
    raise exception 'Only admins can change this calendar''s events';
  end if;
  select * into v_event from public.hq_calendar_events where id = p_id for update;
  if not found or v_event.status <> 'on' then
    raise exception 'That event is no longer on the calendar';
  end if;
  v_scope := public.check_event_scope(p_scope, v_event.series_id);
  update public.hq_calendar_events e
  set cancelled_at = null, cancelled_by = null, cancelled_by_name = null,
      updated_by = auth.uid(), updated_at = now()
  where e.cancelled_at is not null and e.status = 'on'
    and (e.id = p_id
      or (v_scope <> 'one' and e.series_id = v_event.series_id and e.starts_at > now()
          and (v_scope = 'all' or e.starts_at > v_event.starts_at)));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke execute on function public.restore_hq_events(uuid, text) from public, anon;
grant execute on function public.restore_hq_events(uuid, text) to authenticated;

-- Takes this event, this and following, or all events of its weekly repeat
-- off altogether: an admin, for events that haven't started; the person who
-- suggested them, for their own suggestions. Returns how many.
create or replace function public.remove_hq_events(p_id uuid, p_scope text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.hq_calendar_events;
  v_admin boolean := public.is_admin();
  v_scope text;
  v_count int;
begin
  if not public.calendar_on() then
    raise exception 'The calendar is turned off';
  end if;
  select * into v_event from public.hq_calendar_events where id = p_id for update;
  if not found then
    raise exception 'That event is no longer on the calendar';
  end if;
  v_scope := public.check_event_scope(p_scope, v_event.series_id);
  if v_admin then
    if v_event.status = 'on' and v_event.starts_at <= now() then
      raise exception 'An event that has started can''t be removed. Cancel it instead';
    end if;
  elsif not (v_event.created_by = auth.uid() and v_event.status in ('suggested', 'declined')) then
    raise exception 'Only admins can change this calendar''s events';
  end if;
  delete from public.hq_calendar_events e
  where e.id = p_id
    or (v_scope <> 'one' and e.series_id = v_event.series_id and e.starts_at > now()
        and (v_scope = 'all' or e.starts_at > v_event.starts_at)
        and e.status = v_event.status
        and (v_admin or e.created_by = auth.uid()));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke execute on function public.remove_hq_events(uuid, text) from public, anon;
grant execute on function public.remove_hq_events(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Moving a calendar in keeps its weekly repeats together
-- ---------------------------------------------------------------------------

-- As before, and each event may carry a "series" key: events sharing one
-- (two or more of them) become one weekly repeat in the app.
create or replace function public.admin_move_calendar_into_hq(p_id uuid, p_events jsonb)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_calendar public.calendars;
  v_zone text := public.club_timezone();
  v_count int;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change calendars';
  end if;
  select * into v_calendar from public.calendars where id = p_id for update;
  if not found then
    raise exception 'That calendar no longer exists';
  end if;
  if v_calendar.in_hq then
    raise exception 'That calendar is already kept in the app';
  end if;
  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    raise exception 'The calendar''s events couldn''t be read. Try again';
  end if;
  if jsonb_array_length(p_events) > 5000 then
    raise exception 'That calendar has more than 5,000 events in the two years the app shows. Tidy it in Outlook first';
  end if;

  with parsed as (
    select
      coalesce(nullif(left(trim(coalesce(e ->> 'title', '')), 100), ''), 'Event') as title,
      coalesce((e ->> 'all_day')::boolean, false) as all_day,
      case when coalesce((e ->> 'all_day')::boolean, false)
        then (e ->> 'day')::date::timestamp at time zone v_zone
        else (e ->> 'starts_at')::timestamptz end as starts_at,
      case when coalesce((e ->> 'all_day')::boolean, false)
        then (coalesce((e ->> 'end_day')::date, (e ->> 'day')::date) + 1)::timestamp at time zone v_zone
        else (e ->> 'ends_at')::timestamptz end as ends_at,
      nullif(left(trim(coalesce(e ->> 'location', '')), 200), '') as location,
      nullif(left(trim(coalesce(e ->> 'note', '')), 2000), '') as note,
      nullif(left(e ->> 'series', 500), '') as series_key
    from jsonb_array_elements(p_events) e
  ),
  series as (
    select p.series_key, gen_random_uuid() as series_id
    from parsed p
    where p.series_key is not null and p.starts_at is not null
    group by p.series_key
    having count(*) > 1
  )
  insert into public.hq_calendar_events (
    calendar_id, kind, title, starts_at, ends_at, all_day, location, note, series_id, imported,
    created_by, created_by_name
  )
  select p_id, 'other', x.title, x.starts_at,
    -- An event with no length, or one that ends before it starts, is kept as an hour.
    case when x.ends_at > x.starts_at then x.ends_at
         when x.all_day then x.starts_at + interval '1 day'
         else x.starts_at + interval '1 hour' end,
    x.all_day, x.location, x.note, s.series_id, true, auth.uid(), public.my_display_name()
  from parsed x
  left join series s on s.series_key = x.series_key
  where x.starts_at is not null;
  get diagnostics v_count = row_count;

  update public.calendars
  set in_hq = true,
      imported_from_url = url,
      url = null,
      moved_in_at = now(),
      moved_in_by_name = public.my_display_name()
  where id = p_id;
  return v_count;
end;
$$;
revoke execute on function public.admin_move_calendar_into_hq(uuid, jsonb) from public, anon;
grant execute on function public.admin_move_calendar_into_hq(uuid, jsonb) to authenticated;

commit;
