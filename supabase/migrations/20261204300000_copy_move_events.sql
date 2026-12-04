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
-- A move takes the old weeks off where they were, and the people who saw them
-- get the usual grouped notification (#375), worded "moved to <where>"
-- instead of "taken off the calendar": event_change_notices gains moved_to.
--
-- Additive only: two new functions, one new nullable column, and the sender
-- replaced to word a move. No existing row changes; a move adds the new events
-- and removes the old weeks that hadn't started, the same as removing them by
-- hand.

begin;

-- Where a moved event went, for its notification. Null for one taken off.
alter table public.event_change_notices add column if not exists moved_to text;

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
  v_dest_name text;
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

  -- A move takes the weeks off where they were, and its notification says
  -- where they went.
  if p_move then
    if p_from_calendar then
      delete from public.hq_calendar_events e where e.id = any (v_ids);
    else
      delete from public.calendar_events e where e.id = any (v_ids);
    end if;
    v_dest_name := coalesce(
      (select t.name from public.teams t where t.id = p_team_id),
      (select c.name from public.calendars c where c.id = p_calendar_id));
    update public.event_change_notices n
      set moved_to = v_dest_name
      where n.handled_at is null and n.change = 'removed'
        and coalesce(n.team_event_id, n.hq_event_id) = any (v_ids);
  end if;

  return v_count;
end;
$$;
revoke execute on function public.copy_or_move_events(uuid, boolean, text, boolean, uuid, uuid) from public, anon;
grant execute on function public.copy_or_move_events(uuid, boolean, text, boolean, uuid, uuid) to authenticated;

-- The sender from #375 (20261204200000), the same apart from moved_to: one
-- moved event reads "<group>: training moved / Tue 9 Dec at 6:00 pm was moved
-- to 17 & Under.", and several add "N moved to 17 & Under" (or "to other
-- calendars") to the list.
create or replace function public.send_event_change_pushes(p_now timestamptz default now())
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_member record;
  v_count int;
  v_first record;
  v_groups int;
  v_title text;
  v_body text;
  v_href text;
  v_what text;
  v_parts text[];
  v_messages jsonb := '[]'::jsonb;
  v_sent int := 0;
  v_batch jsonb;
  i int;
begin
  if not pg_try_advisory_xact_lock(hashtext('send_event_change_pushes')) then
    return 0;
  end if;
  -- Quiet hours: what's ready waits for 7 am.
  if public.push_quiet_hours(p_now) then
    return 0;
  end if;

  -- Too old to be news: never sent.
  update public.event_change_notices n
    set handled_at = p_now
    where n.handled_at is null and n.created_at <= p_now - interval '13 hours';

  -- The squads, teams and calendars whose changes are ready: nothing more for
  -- 15 minutes, or an hour since the first.
  create temp table if not exists pg_temp.event_change_ready (
    id bigint, event_id uuid, team_id uuid, calendar_id uuid, staff_only boolean, kind text,
    change text, time_changed boolean, place_changed boolean, starts_at timestamptz,
    all_day boolean, changed_by uuid, group_name text, moved_to text
  ) on commit drop;
  truncate pg_temp.event_change_ready;

  insert into pg_temp.event_change_ready
    select n.id, coalesce(n.team_event_id, n.hq_event_id), n.team_id, n.calendar_id, n.staff_only,
      n.kind, n.change, n.time_changed, n.place_changed, n.starts_at, n.all_day, n.changed_by,
      coalesce((select t.name from public.teams t where t.id = n.team_id),
        (select c.name from public.calendars c where c.id = n.calendar_id), 'Calendar'),
      n.moved_to
    from public.event_change_notices n
    where n.handled_at is null
      and coalesce(n.team_id, n.calendar_id) in (
        select coalesce(w.team_id, w.calendar_id)
        from public.event_change_notices w
        where w.handled_at is null
        group by coalesce(w.team_id, w.calendar_id)
        having max(w.created_at) <= p_now - interval '15 minutes'
          or min(w.created_at) <= p_now - interval '1 hour'
      );

  update public.event_change_notices n
    set handled_at = p_now
    where n.id in (select r.id from pg_temp.event_change_ready r);

  -- One line per event: what happened to it over the wait, as a whole.
  create temp table if not exists pg_temp.event_change_net (
    event_id uuid, team_id uuid, calendar_id uuid, staff_only boolean, kind text, change text,
    time_changed boolean, starts_at timestamptz, all_day boolean, group_name text,
    changed_by uuid[], moved_to text
  ) on commit drop;
  truncate pg_temp.event_change_net;

  insert into pg_temp.event_change_net
    select e.event_id, e.team_id, e.calendar_id, e.staff_only, e.kind,
      case
        when e.removed then 'removed'
        -- Cancelled and put back on (or the other way round) is no change.
        when e.last_switch is not null and e.first_switch is distinct from e.last_switch
          and e.first_switch = 'cancelled' and e.last_switch = 'back_on' then
          case when e.moved then 'moved' end
        when e.last_switch is not null and e.first_switch = 'back_on' and e.last_switch = 'cancelled' then null
        when e.last_switch = 'cancelled' then 'cancelled'
        when e.last_switch = 'back_on' then 'back_on'
        when e.moved then 'moved'
      end,
      e.time_changed, e.starts_at, e.all_day, e.group_name, e.changed_by,
      case when e.removed then e.moved_to end
    from (
      select r.event_id,
        (array_agg(r.team_id order by r.id desc))[1] as team_id,
        (array_agg(r.calendar_id order by r.id desc))[1] as calendar_id,
        (array_agg(r.staff_only order by r.id desc))[1] as staff_only,
        (array_agg(r.kind order by r.id desc))[1] as kind,
        (array_agg(r.starts_at order by r.id desc))[1] as starts_at,
        (array_agg(r.all_day order by r.id desc))[1] as all_day,
        (array_agg(r.group_name order by r.id desc))[1] as group_name,
        bool_or(r.change = 'removed') as removed,
        bool_or(r.change = 'moved') as moved,
        bool_or(r.time_changed) as time_changed,
        (array_agg(r.change order by r.id) filter (where r.change in ('cancelled', 'back_on')))[1] as first_switch,
        (array_agg(r.change order by r.id desc) filter (where r.change in ('cancelled', 'back_on')))[1] as last_switch,
        array_agg(distinct r.changed_by) filter (where r.changed_by is not null) as changed_by,
        (array_agg(r.moved_to order by r.id desc) filter (where r.change = 'removed'))[1] as moved_to
      from pg_temp.event_change_ready r
      group by r.event_id
    ) e;

  -- Nothing to say, or the event has started by now.
  delete from pg_temp.event_change_net where change is null or starts_at <= p_now;
  if not exists (select 1 from pg_temp.event_change_net) then
    return 0;
  end if;

  create temp table if not exists pg_temp.event_change_mine (
    event_id uuid, change text, time_changed boolean, kind text, starts_at timestamptz,
    all_day boolean, group_name text, group_key uuid, moved_to text
  ) on commit drop;

  for v_member in
    select distinct t.profile_id
    from public.push_tokens t
    left join public.push_settings s on s.profile_id = t.profile_id
    where coalesce(s.events, true)
  loop
    begin
      truncate pg_temp.event_change_mine;
      insert into pg_temp.event_change_mine
        select n.event_id, n.change, n.time_changed, n.kind, n.starts_at, n.all_day, n.group_name,
          coalesce(n.team_id, n.calendar_id), n.moved_to
        from pg_temp.event_change_net n
        where not (v_member.profile_id = any (coalesce(n.changed_by, '{}'::uuid[])))
          and public.event_change_push_allowed(v_member.profile_id, n.team_id, n.calendar_id, n.staff_only);

      select count(*)::int, count(distinct group_key)::int into v_count, v_groups
      from pg_temp.event_change_mine;
      if v_count = 0 then
        continue;
      end if;

      if v_count = 1 then
        select * into v_first from pg_temp.event_change_mine;
        v_what := case v_first.kind
          when 'training' then 'training'
          when 'game' then 'game'
          when 'meeting' then 'meeting'
          when 'social' then 'social event'
          else 'event'
        end;
        v_title := v_first.group_name || ': ' || v_what || ' ' || case v_first.change
          when 'cancelled' then 'cancelled'
          when 'back_on' then 'back on'
          when 'removed' then case when v_first.moved_to is not null then 'moved' else 'removed' end
          else 'changed'
        end;
        v_body := case v_first.change
          when 'cancelled' then public.event_push_when(v_first.starts_at, v_first.all_day) || ' is off.'
          when 'back_on' then public.event_push_when(v_first.starts_at, v_first.all_day) || ' is on again.'
          when 'removed' then public.event_push_when(v_first.starts_at, v_first.all_day) || case
            when v_first.moved_to is not null then ' was moved to ' || v_first.moved_to || '.'
            else ' was taken off the calendar.'
          end
          when 'moved' then case when v_first.time_changed
            then 'Now ' || public.event_push_when(v_first.starts_at, v_first.all_day) || '. Open it for the details.'
            else public.event_push_when(v_first.starts_at, v_first.all_day) || ' has a new place. Open it for the details.'
          end
        end;
        v_href := case
          when v_first.change = 'removed' then '/calendar'
          when exists (select 1 from public.calendar_events c where c.id = v_first.event_id)
            then '/event/team-event:' || v_first.event_id
          else '/event/hq-event:' || v_first.event_id
        end;
      else
        select array_agg(p order by o) into v_parts
        from (
          select 1 as o, count(*) || ' cancelled' as p from pg_temp.event_change_mine where change = 'cancelled' having count(*) > 0
          union all
          select 2, count(*) || ' with a new day, time or place' from pg_temp.event_change_mine where change = 'moved' having count(*) > 0
          union all
          select 3, count(*) || ' back on' from pg_temp.event_change_mine where change = 'back_on' having count(*) > 0
          union all
          select 4, count(*) || ' taken off the calendar' from pg_temp.event_change_mine where change = 'removed' and moved_to is null having count(*) > 0
          union all
          select 5, count(*) || ' moved to ' || case when count(distinct moved_to) = 1 then min(moved_to) else 'other calendars' end
            from pg_temp.event_change_mine where change = 'removed' and moved_to is not null having count(*) > 0
        ) parts;
        v_title := case when v_groups = 1
          then (select m.group_name from pg_temp.event_change_mine m limit 1) || ': '
          else ''
        end || v_count || ' events changed';
        v_body := 'From ' || (
            select public.event_push_when(m.starts_at, m.all_day)
            from pg_temp.event_change_mine m order by m.starts_at limit 1
          ) || ': ' || case cardinality(v_parts)
            when 1 then v_parts[1]
            else array_to_string(v_parts[1:cardinality(v_parts) - 1], ', ') || ' and ' || v_parts[cardinality(v_parts)]
          end || '.';
        v_href := '/calendar';
      end if;

      select v_messages || coalesce(jsonb_agg(jsonb_build_object(
        'to', t.token,
        'title', left(v_title, 120),
        'body', left(v_body, 300),
        'data', jsonb_build_object('kind', 'events', 'href', v_href, 'club', t.club_code),
        'sound', 'default',
        'channelId', 'calendar'
      )), '[]'::jsonb)
      into v_messages
      from public.push_tokens t
      where t.profile_id = v_member.profile_id;
      v_sent := v_sent + 1;
    exception when others then
      -- One member's notification failing mustn't stop everyone else's.
      raise warning 'Event change push for % failed: %', v_member.profile_id, sqlerrm;
    end;
  end loop;

  -- Expo takes up to 100 messages per request. Sent once this commits.
  i := 0;
  while i < jsonb_array_length(v_messages) loop
    select jsonb_agg(m) into v_batch
    from (
      select m from jsonb_array_elements(v_messages) with ordinality as e(m, n)
      where n > i and n <= i + 100
    ) batch;
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_batch,
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
    );
    i := i + 100;
  end loop;

  return v_sent;
end;
$$;

revoke execute on function public.send_event_change_pushes(timestamptz) from public, anon, authenticated;

commit;
