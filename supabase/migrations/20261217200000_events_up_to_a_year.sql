-- All-day events run up to a year (Matt, 17 December 2026: "it should just
-- have a start and finish date and allow anything up to 1 year"). They could
-- run for up to 14 days. public.save_team_event and public.save_hq_event are
-- otherwise exactly as supabase/migrations/20261127800000_team_events.sql and
-- 20261128000000_hq_calendars.sql left them: same arguments, same checks, so
-- an app that hasn't updated keeps working (it only offers up to 14 days).
-- Changes no rows.

begin;

create or replace function public.save_team_event(
  p_id uuid,
  p_team_id uuid,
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
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.calendar_events;
  v_team uuid := p_team_id;
  v_title text := nullif(trim(coalesce(p_title, '')), '');
  v_location text := nullif(trim(coalesce(p_location, '')), '');
  v_note text := nullif(trim(coalesce(p_note, '')), '');
  v_all_day boolean := coalesce(p_all_day, false);
  v_zone text := public.club_timezone();
  v_today date := public.club_today();
  v_last_day date;
  v_end time;
  v_weeks int := 0;
  v_series uuid;
  v_id uuid;
  v_first uuid;
  v_day date;
begin
  if not public.team_events_on() then
    raise exception 'Squad and team events are turned off';
  end if;
  if p_id is not null then
    select * into v_event from public.calendar_events where id = p_id for update;
    if not found then
      raise exception 'That event is no longer on the calendar';
    end if;
    v_team := v_event.team_id;
  end if;
  if v_team is null or not exists (select 1 from public.teams where id = v_team and not archived) then
    raise exception 'Choose one of this season''s squads or teams';
  end if;
  if not public.can_manage_team_events(v_team) then
    raise exception 'Only the squad''s or team''s coaches and managers can change its events';
  end if;
  if coalesce(p_kind, '') not in ('training', 'game', 'meeting', 'social', 'other') then
    raise exception 'Choose what kind of event it is';
  end if;
  if v_title is null then
    raise exception 'Give the event a name';
  end if;
  if length(v_title) > 100 then
    raise exception 'Keep the name to 100 characters';
  end if;
  if length(v_location) > 200 then
    raise exception 'Keep the place to 200 characters';
  end if;
  if length(v_note) > 2000 then
    raise exception 'Keep the note to 2,000 characters';
  end if;
  if p_day is null then
    raise exception 'Choose a day';
  end if;
  -- The calendar reaches 12 months each way.
  if p_day < (v_today - interval '12 months')::date or p_day > (v_today + interval '12 months')::date then
    raise exception 'Choose a day within 12 months of today';
  end if;

  if v_all_day then
    v_last_day := coalesce(p_end_day, p_day);
    if v_last_day < p_day then
      raise exception 'The last day must be on or after the first';
    end if;
    -- Up to a year: 366 days in all, the last day at most 365 after the first.
    if v_last_day > p_day + 365 then
      raise exception 'An event can run for up to a year';
    end if;
  else
    if p_start is null then
      raise exception 'Give a start time, or make it all day';
    end if;
    v_end := p_end;
    if v_end is not null and v_end <= p_start then
      raise exception 'The finish time must be after the start';
    end if;
  end if;

  if p_id is null and p_repeat_until is not null then
    if p_repeat_until <= p_day then
      raise exception 'Choose a last day after the first one';
    end if;
    v_weeks := (p_repeat_until - p_day) / 7;
    if v_weeks > 51 then
      raise exception 'A weekly event can repeat for up to a year';
    end if;
    if v_weeks > 0 then
      v_series := gen_random_uuid();
    end if;
  end if;

  if p_id is not null then
    update public.calendar_events
    set kind = p_kind,
        title = v_title,
        starts_at = case when v_all_day then p_day::timestamp at time zone v_zone
                         else (p_day + p_start) at time zone v_zone end,
        ends_at = case when v_all_day then (v_last_day + 1)::timestamp at time zone v_zone
                       when v_end is null then ((p_day + p_start) at time zone v_zone) + interval '1 hour'
                       else (p_day + v_end) at time zone v_zone end,
        all_day = v_all_day,
        location = v_location,
        note = v_note,
        staff_only = coalesce(p_staff_only, false),
        updated_by = auth.uid(),
        updated_at = now()
    where id = p_id;
    return p_id;
  end if;

  for i in 0..v_weeks loop
    v_day := p_day + i * 7;
    insert into public.calendar_events (
      team_id, kind, title, starts_at, ends_at, all_day, location, note, staff_only,
      series_id, created_by, created_by_name
    ) values (
      v_team, p_kind, v_title,
      case when v_all_day then v_day::timestamp at time zone v_zone
           else (v_day + p_start) at time zone v_zone end,
      case when v_all_day then (v_day + (v_last_day - p_day) + 1)::timestamp at time zone v_zone
           when v_end is null then ((v_day + p_start) at time zone v_zone) + interval '1 hour'
           else (v_day + v_end) at time zone v_zone end,
      v_all_day, v_location, v_note, coalesce(p_staff_only, false),
      v_series, auth.uid(), public.my_display_name()
    )
    returning id into v_id;
    if i = 0 then
      v_first := v_id;
    end if;
  end loop;
  return v_first;
end;
$$;
revoke execute on function public.save_team_event(uuid, uuid, text, text, date, date, boolean, time, time, text, text, boolean, date) from public, anon;
grant execute on function public.save_team_event(uuid, uuid, text, text, date, date, boolean, time, time, text, text, boolean, date) to authenticated;

create or replace function public.save_hq_event(
  p_id uuid,
  p_calendar_id uuid,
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
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.hq_calendar_events;
  v_calendar uuid := p_calendar_id;
  v_admin boolean := public.is_admin();
  v_title text := nullif(trim(coalesce(p_title, '')), '');
  v_location text := nullif(trim(coalesce(p_location, '')), '');
  v_note text := nullif(trim(coalesce(p_note, '')), '');
  v_all_day boolean := coalesce(p_all_day, false);
  v_zone text := public.club_timezone();
  v_today date := public.club_today();
  v_last_day date;
  v_end time;
  v_weeks int := 0;
  v_series uuid;
  v_id uuid;
  v_first uuid;
  v_day date;
begin
  if not public.calendar_on() then
    raise exception 'The calendar is turned off';
  end if;
  if p_id is not null then
    select * into v_event from public.hq_calendar_events where id = p_id for update;
    if not found then
      raise exception 'That event is no longer on the calendar';
    end if;
    v_calendar := v_event.calendar_id;
    if not v_admin and not (v_event.created_by = auth.uid() and v_event.status = 'suggested'
                            and public.can_suggest_event(v_calendar)) then
      raise exception 'Only admins can change this calendar''s events';
    end if;
  else
    if v_calendar is null or not exists (select 1 from public.calendars where id = v_calendar and in_hq) then
      raise exception 'Choose a calendar that is kept in the app';
    end if;
    if not v_admin and not public.can_suggest_event(v_calendar) then
      raise exception 'Only admins can add to this calendar';
    end if;
  end if;
  if coalesce(p_kind, '') not in ('training', 'game', 'meeting', 'social', 'other') then
    raise exception 'Choose what kind of event it is';
  end if;
  if v_title is null then
    raise exception 'Give the event a name';
  end if;
  if length(v_title) > 100 then
    raise exception 'Keep the name to 100 characters';
  end if;
  if length(v_location) > 200 then
    raise exception 'Keep the place to 200 characters';
  end if;
  if length(v_note) > 2000 then
    raise exception 'Keep the note to 2,000 characters';
  end if;
  if p_day is null then
    raise exception 'Choose a day';
  end if;
  -- The calendar reaches 12 months each way; a suggestion is for a day to come.
  if p_day < (v_today - interval '12 months')::date or p_day > (v_today + interval '12 months')::date then
    raise exception 'Choose a day within 12 months of today';
  end if;
  if not v_admin and p_day < v_today then
    raise exception 'Suggest an event for today or later';
  end if;

  if v_all_day then
    v_last_day := coalesce(p_end_day, p_day);
    if v_last_day < p_day then
      raise exception 'The last day must be on or after the first';
    end if;
    -- Up to a year: 366 days in all, the last day at most 365 after the first.
    if v_last_day > p_day + 365 then
      raise exception 'An event can run for up to a year';
    end if;
  else
    if p_start is null then
      raise exception 'Give a start time, or make it all day';
    end if;
    v_end := p_end;
    if v_end is not null and v_end <= p_start then
      raise exception 'The finish time must be after the start';
    end if;
  end if;

  if p_id is null and p_repeat_until is not null then
    if p_repeat_until <= p_day then
      raise exception 'Choose a last day after the first one';
    end if;
    v_weeks := (p_repeat_until - p_day) / 7;
    if v_weeks > 51 then
      raise exception 'A weekly event can repeat for up to a year';
    end if;
    if v_weeks > 0 then
      v_series := gen_random_uuid();
    end if;
  end if;

  if p_id is not null then
    update public.hq_calendar_events
    set kind = p_kind,
        title = v_title,
        starts_at = case when v_all_day then p_day::timestamp at time zone v_zone
                         else (p_day + p_start) at time zone v_zone end,
        ends_at = case when v_all_day then (v_last_day + 1)::timestamp at time zone v_zone
                       when v_end is null then ((p_day + p_start) at time zone v_zone) + interval '1 hour'
                       else (p_day + v_end) at time zone v_zone end,
        all_day = v_all_day,
        location = v_location,
        note = v_note,
        -- An admin changing a suggestion accepts it as changed.
        status = case when v_admin and status = 'suggested' then 'on' else status end,
        decided_by = case when v_admin and status = 'suggested' then auth.uid() else decided_by end,
        decided_by_name = case when v_admin and status = 'suggested' then public.my_display_name() else decided_by_name end,
        decided_at = case when v_admin and status = 'suggested' then now() else decided_at end,
        updated_by = auth.uid(),
        updated_at = now()
    where id = p_id;
    return p_id;
  end if;

  for i in 0..v_weeks loop
    v_day := p_day + i * 7;
    insert into public.hq_calendar_events (
      calendar_id, kind, title, starts_at, ends_at, all_day, location, note,
      series_id, status, created_by, created_by_name
    ) values (
      v_calendar, p_kind, v_title,
      case when v_all_day then v_day::timestamp at time zone v_zone
           else (v_day + p_start) at time zone v_zone end,
      case when v_all_day then (v_day + (v_last_day - p_day) + 1)::timestamp at time zone v_zone
           when v_end is null then ((v_day + p_start) at time zone v_zone) + interval '1 hour'
           else (v_day + v_end) at time zone v_zone end,
      v_all_day, v_location, v_note,
      v_series, case when v_admin then 'on' else 'suggested' end, auth.uid(), public.my_display_name()
    )
    returning id into v_id;
    if i = 0 then
      v_first := v_id;
    end if;
  end loop;
  return v_first;
end;
$$;
revoke execute on function public.save_hq_event(uuid, uuid, text, text, date, date, boolean, time, time, text, text, date) from public, anon;
grant execute on function public.save_hq_event(uuid, uuid, text, text, date, date, boolean, time, time, text, text, date) to authenticated;

commit;
