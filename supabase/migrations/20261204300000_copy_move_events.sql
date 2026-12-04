-- Copy or move an event, or a weekly series, to another calendar (Matt,
-- 4 December 2026: "Add the ability to copy/move and event or series to
-- another calendar").
--
-- An event made in the app (a squad's or team's, or one on a calendar kept in
-- the app) can be copied or moved to a squad, team or calendar kept in the
-- app, for this event, this and following events, or all events of its weekly
-- repeat (the same choice as changing one, #374).
--
--   - Move: the person must be able to change the event where it is (its
--     squad's or team's coaches and managers, and admins; admins only for a
--     club calendar). Only weeks that haven't started move; weeks that have
--     already happened stay where they were, with their attendance. An event
--     that has started can be copied, not moved.
--   - Copy: the person must be able to see the event. Weeks that have
--     already happened can be copied. Cancelled weeks are left out, apart
--     from the event opened, which comes across as on.
--   - Where to: a squad or team whose events the person may change, or a
--     calendar kept in the app. Admins add straight to a club calendar;
--     coaches, managers and committee members who may suggest events for it
--     copy there as a suggestion for an admin to accept, and can't move there.
--     A calendar linked from Microsoft 365, and PlayHQ fixtures, are never a
--     destination: each has one home, edited there.
--   - The copies keep their kind, name, days, times, place and note. Several
--     weeks stay one weekly series in their new home. "Coaches and managers
--     only" carries over between squads and teams and is dropped on a club
--     calendar, which has its own audience.
--
-- The app copies an event from a linked Microsoft 365 calendar by opening the
-- add form filled in from it, so nothing here reads those.
--
-- Additive only: two new functions. No table or existing row changes; a move
-- adds the new events and removes the old weeks that hadn't started, the same
-- as removing them by hand.

begin;

-- The weeks of an event a copy or move takes: the event itself, and for
-- 'following' or 'all' the other weeks of its series.
create or replace function public.event_scope_ids(
  p_table text,
  p_id uuid,
  p_scope text
)
returns setof uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_series uuid;
  v_starts timestamptz;
begin
  if p_table = 'team' then
    select e.series_id, e.starts_at into v_series, v_starts from public.calendar_events e where e.id = p_id;
    return query
      select e.id from public.calendar_events e
      where e.id = p_id
        or (p_scope <> 'one' and e.series_id = v_series
            and (p_scope = 'all' or e.starts_at > v_starts));
  else
    select e.series_id, e.starts_at into v_series, v_starts from public.hq_calendar_events e where e.id = p_id;
    return query
      select e.id from public.hq_calendar_events e
      where e.id = p_id
        or (p_scope <> 'one' and e.series_id = v_series and e.status = 'on'
            and (p_scope = 'all' or e.starts_at > v_starts));
  end if;
end;
$$;
revoke execute on function public.event_scope_ids(text, uuid, text) from public, anon, authenticated;

-- Copies (p_move false) or moves (p_move true) an event made in the app,
-- this one ('one'), this and following ('following') or all events ('all'),
-- to a squad or team (p_team_id) or a calendar kept in the app
-- (p_calendar_id). p_id is a squad or team event, or with p_from_calendar an
-- event on a calendar kept in the app. Returns how many events it added.
create or replace function public.copy_or_move_events(
  p_id uuid,
  p_from_calendar boolean,
  p_scope text,
  p_move boolean,
  p_team_id uuid,
  p_calendar_id uuid
)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_from text := case when p_from_calendar then 'hq' else 'team' end;
  v_series uuid;
  v_starts timestamptz;
  v_cancelled boolean;
  v_source_team uuid;
  v_source_calendar uuid;
  v_staff boolean;
  v_scope text;
  v_admin boolean := public.is_admin();
  v_status text;
  v_new_series uuid;
  v_ids uuid[];
  v_count int;
begin
  if auth.uid() is null or not public.is_approved() then
    raise exception 'Sign in first';
  end if;
  if p_move is null then
    raise exception 'Choose copy or move';
  end if;
  if (p_team_id is null) = (p_calendar_id is null) then
    raise exception 'Choose one squad, team or calendar to put it on';
  end if;

  -- The event, and whether this member may see it (copy) or change it (move).
  if p_from_calendar then
    select e.series_id, e.starts_at, e.cancelled_at is not null, e.calendar_id
      into v_series, v_starts, v_cancelled, v_source_calendar
    from public.hq_calendar_events e
    where e.id = p_id and e.status = 'on';
    if not found or not public.calendar_on()
       or not (v_admin or public.can_see_calendar(v_source_calendar)) then
      raise exception 'That event is no longer on the calendar';
    end if;
    if p_move and not v_admin then
      raise exception 'Only admins can move this calendar''s events';
    end if;
    v_staff := false;
  else
    select e.series_id, e.starts_at, e.cancelled_at is not null, e.team_id, e.staff_only
      into v_series, v_starts, v_cancelled, v_source_team, v_staff
    from public.calendar_events e
    where e.id = p_id;
    if not found or not public.team_events_on()
       or not (v_admin or case when v_staff then public.leads_group(v_source_team)
                               else public.is_team_member(v_source_team) end) then
      raise exception 'That event is no longer on the calendar';
    end if;
    if p_move and not public.can_manage_team_events(v_source_team) then
      raise exception 'Only the squad''s or team''s coaches and managers can move its events';
    end if;
  end if;
  v_scope := public.check_event_scope(p_scope, v_series);

  if p_move and v_starts <= now() then
    raise exception 'An event that has started stays where it is. Copy it instead';
  end if;
  if p_move and (p_team_id is not distinct from v_source_team) and (p_calendar_id is not distinct from v_source_calendar) then
    raise exception 'It''s already on that calendar';
  end if;

  -- Where it goes, and whether it arrives on the calendar or as a suggestion.
  if p_team_id is not null then
    if not exists (select 1 from public.teams t where t.id = p_team_id and not t.archived) then
      raise exception 'That squad or team is no longer there';
    end if;
    if not public.can_manage_team_events(p_team_id) then
      raise exception 'Only the squad''s or team''s coaches and managers can add its events';
    end if;
    v_status := 'on';
  else
    if not exists (select 1 from public.calendars c where c.id = p_calendar_id and c.in_hq) then
      raise exception 'Only calendars kept in the app can take events';
    end if;
    if not public.calendar_on() then
      raise exception 'The calendar is turned off';
    end if;
    if v_admin then
      v_status := 'on';
    elsif public.can_suggest_event(p_calendar_id) then
      if p_move then
        raise exception 'Only admins can move an event onto this calendar. Copy it as a suggestion instead';
      end if;
      v_status := 'suggested';
    else
      raise exception 'Only admins can add events to this calendar';
    end if;
  end if;

  -- The weeks it takes: for a move, those that haven't started; for a copy,
  -- those that aren't cancelled, and the event opened.
  if p_from_calendar then
    select array_agg(e.id order by e.starts_at) into v_ids
    from public.hq_calendar_events e
    where e.id in (select public.event_scope_ids('hq', p_id, v_scope))
      and case when p_move then e.starts_at > now() else (e.cancelled_at is null or e.id = p_id) end;
  else
    select array_agg(e.id order by e.starts_at) into v_ids
    from public.calendar_events e
    where e.id in (select public.event_scope_ids('team', p_id, v_scope))
      and case when p_move then e.starts_at > now() else (e.cancelled_at is null or e.id = p_id) end;
  end if;
  v_count := coalesce(cardinality(v_ids), 0);
  if v_count = 0 then
    raise exception 'There''s nothing to copy';
  end if;
  v_new_series := case when v_count > 1 then gen_random_uuid() end;

  -- The new events.
  create temp table if not exists pg_temp.events_to_copy (
    kind text, title text, starts_at timestamptz, ends_at timestamptz, all_day boolean,
    location text, note text, staff_only boolean, cancelled boolean
  ) on commit drop;
  truncate pg_temp.events_to_copy;
  if p_from_calendar then
    insert into pg_temp.events_to_copy
      select e.kind, e.title, e.starts_at, e.ends_at, e.all_day, e.location, e.note, false,
        p_move and e.cancelled_at is not null
      from public.hq_calendar_events e where e.id = any (v_ids);
  else
    insert into pg_temp.events_to_copy
      select e.kind, e.title, e.starts_at, e.ends_at, e.all_day, e.location, e.note, e.staff_only,
        p_move and e.cancelled_at is not null
      from public.calendar_events e where e.id = any (v_ids);
  end if;

  if p_team_id is not null then
    insert into public.calendar_events
      (team_id, kind, title, starts_at, ends_at, all_day, location, note, staff_only, series_id,
       cancelled_at, cancelled_by, cancelled_by_name, created_by, created_by_name)
      select p_team_id, c.kind, c.title, c.starts_at, c.ends_at, c.all_day, c.location, c.note,
        c.staff_only, v_new_series,
        case when c.cancelled then now() end,
        case when c.cancelled then auth.uid() end,
        case when c.cancelled then public.my_display_name() end,
        auth.uid(), public.my_display_name()
      from pg_temp.events_to_copy c;
  else
    insert into public.hq_calendar_events
      (calendar_id, kind, title, starts_at, ends_at, all_day, location, note, series_id, status,
       cancelled_at, cancelled_by, cancelled_by_name, created_by, created_by_name)
      select p_calendar_id, c.kind, c.title, c.starts_at, c.ends_at, c.all_day, c.location, c.note,
        v_new_series, v_status,
        case when c.cancelled then now() end,
        case when c.cancelled then auth.uid() end,
        case when c.cancelled then public.my_display_name() end,
        auth.uid(), public.my_display_name()
      from pg_temp.events_to_copy c;
  end if;

  -- A move takes the weeks off where they were.
  if p_move then
    if p_from_calendar then
      delete from public.hq_calendar_events e where e.id = any (v_ids);
    else
      delete from public.calendar_events e where e.id = any (v_ids);
    end if;
  end if;

  return v_count;
end;
$$;
revoke execute on function public.copy_or_move_events(uuid, boolean, text, boolean, uuid, uuid) from public, anon;
grant execute on function public.copy_or_move_events(uuid, boolean, text, boolean, uuid, uuid) to authenticated;

commit;
