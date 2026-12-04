-- A push notification when an upcoming squad, team or calendar event is
-- cancelled, put back on, taken off the calendar, or moves to another day,
-- time or place (Matt, 4 December 2026: "make sure there is not too many
-- alerts. A push per change is okay, but maybe delay it by 15 mins just in
-- case there are more changes and group if there have been more than one
-- event changed rather than one per change").
--
-- How it works:
--   - Each change to an upcoming event is noted in event_change_notices by a
--     trigger on calendar_events and hq_calendar_events. A change to the
--     name, kind, note or "coaches and managers only" is not noted, nor is a
--     new event, a suggestion, or an event that has already started.
--   - A job every minute sends what's noted for a squad, team or calendar
--     once nothing more has changed there for 15 minutes (or an hour after
--     the first change, so steady editing can't hold it back for ever).
--   - Each member gets one notification for everything ready at once: one
--     event says what happened to it; several say how many and what.
--     Changes that cancel each other out within the wait (cancelled then put
--     back on) send nothing.
--   - It goes to the people who see the event in the app: the squad's or
--     team's members and its athletes' verified parents (its coaches and
--     managers only, for a "coaches and managers only" event), or the
--     calendar's audience. Admins aren't told about every squad's changes
--     just because they can see them, and the person who made the change
--     isn't told about it.
--   - It keeps the club's quiet hours (8 pm to 7 am): what's ready then waits
--     for 7 am. An event that has started by the time it would be sent isn't
--     sent, and nothing older than 13 hours is.
--   - The text says the kind of event (training, game ...), the squad, team
--     or calendar, and the day and time, never the event's name or note.
--   - Members turn it off in Your details: push_settings.events (on until
--     changed).
--
-- Additive only: one new table (reached only through functions), a new
-- column with a default, new functions, two triggers and a scheduled job.
-- No existing rows change.

begin;

-- ---------------------------------------------------------------------------
-- 1. The switch
-- ---------------------------------------------------------------------------

alter table public.push_settings
  add column if not exists events boolean not null default true;

-- Whether the signed-in member gets event change notifications.
create or replace function public.my_event_notifications()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.events from public.push_settings s where s.profile_id = auth.uid()), true)
  where auth.uid() is not null;
$$;

revoke execute on function public.my_event_notifications() from public, anon;
grant execute on function public.my_event_notifications() to authenticated;

-- Turns event change notifications on or off for the signed-in member.
create or replace function public.set_event_notifications(p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if p_on is null then
    raise exception 'Choose on or off';
  end if;
  insert into public.push_settings (profile_id, events, updated_at)
    values (auth.uid(), p_on, now())
    on conflict (profile_id) do update
      set events = p_on, updated_at = now();
end;
$$;

revoke execute on function public.set_event_notifications(boolean) from public, anon;
grant execute on function public.set_event_notifications(boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. What changed
-- ---------------------------------------------------------------------------

create table if not exists public.event_change_notices (
  id bigint generated always as identity primary key,
  -- One of these two: a squad or team event, or an event on a calendar that
  -- lives in the app. Not foreign keys, so a removed event keeps its notice.
  team_event_id uuid,
  hq_event_id uuid,
  -- Who sees it, kept from the event as it was, for a removed one.
  team_id uuid,
  calendar_id uuid,
  staff_only boolean not null default false,
  kind text not null,
  -- 'cancelled', 'back_on', 'removed', or 'moved' (day, time or place).
  change text not null check (change in ('cancelled', 'back_on', 'removed', 'moved')),
  time_changed boolean not null default false,
  place_changed boolean not null default false,
  -- When the event starts, after the change (before it, for a removed one).
  starts_at timestamptz not null,
  all_day boolean not null default false,
  changed_by uuid,
  created_at timestamptz not null default now(),
  -- Set once its turn has come, sent or not.
  handled_at timestamptz,
  constraint event_change_notices_one_event check ((team_event_id is null) <> (hq_event_id is null)),
  constraint event_change_notices_one_group check ((team_id is null) <> (calendar_id is null))
);

create index if not exists event_change_notices_waiting_idx
  on public.event_change_notices (created_at) where handled_at is null;

alter table public.event_change_notices enable row level security;

-- Read and written only by the functions here.
revoke all on table public.event_change_notices from public, anon, authenticated;
grant all on table public.event_change_notices to service_role;

comment on table public.event_change_notices is
  'Changes to upcoming events waiting for their push notification (send_event_change_pushes).';

-- Notes a change to an upcoming squad or team event.
create or replace function public.note_team_event_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_change text;
  v_time boolean := false;
  v_place boolean := false;
begin
  if tg_op = 'DELETE' then
    -- Already over, or already cancelled (families were told then).
    if old.starts_at <= now() or old.cancelled_at is not null then
      return old;
    end if;
    insert into public.event_change_notices
      (team_event_id, team_id, staff_only, kind, change, starts_at, all_day, changed_by)
      values (old.id, old.team_id, old.staff_only, old.kind, 'removed', old.starts_at, old.all_day, auth.uid());
    return old;
  end if;

  if old.starts_at <= now() and new.starts_at <= now() then
    return new;
  end if;
  if old.cancelled_at is null and new.cancelled_at is not null then
    v_change := 'cancelled';
  elsif old.cancelled_at is not null and new.cancelled_at is null then
    v_change := 'back_on';
  elsif new.cancelled_at is null then
    v_time := old.starts_at is distinct from new.starts_at
      or old.ends_at is distinct from new.ends_at
      or old.all_day is distinct from new.all_day;
    v_place := old.location is distinct from new.location;
    if v_time or v_place then
      v_change := 'moved';
    end if;
  end if;
  if v_change is null then
    return new;
  end if;

  insert into public.event_change_notices
    (team_event_id, team_id, staff_only, kind, change, time_changed, place_changed, starts_at, all_day, changed_by)
    values (new.id, new.team_id, new.staff_only, new.kind, v_change, v_time, v_place, new.starts_at,
      new.all_day, auth.uid());
  return new;
end;
$$;

revoke execute on function public.note_team_event_change() from public, anon, authenticated;

drop trigger if exists calendar_events_note_change on public.calendar_events;
create trigger calendar_events_note_change
  after update or delete on public.calendar_events
  for each row execute function public.note_team_event_change();

-- Notes a change to an upcoming event on a calendar that lives in the app.
-- Suggestions and declined suggestions are nobody else's news.
create or replace function public.note_hq_event_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_change text;
  v_time boolean := false;
  v_place boolean := false;
begin
  if tg_op = 'DELETE' then
    if old.status <> 'on' or old.starts_at <= now() or old.cancelled_at is not null then
      return old;
    end if;
    insert into public.event_change_notices
      (hq_event_id, calendar_id, kind, change, starts_at, all_day, changed_by)
      values (old.id, old.calendar_id, old.kind, 'removed', old.starts_at, old.all_day, auth.uid());
    return old;
  end if;

  if old.status <> 'on' or new.status <> 'on' then
    return new;
  end if;
  if old.starts_at <= now() and new.starts_at <= now() then
    return new;
  end if;
  if old.cancelled_at is null and new.cancelled_at is not null then
    v_change := 'cancelled';
  elsif old.cancelled_at is not null and new.cancelled_at is null then
    v_change := 'back_on';
  elsif new.cancelled_at is null then
    v_time := old.starts_at is distinct from new.starts_at
      or old.ends_at is distinct from new.ends_at
      or old.all_day is distinct from new.all_day;
    v_place := old.location is distinct from new.location;
    if v_time or v_place then
      v_change := 'moved';
    end if;
  end if;
  if v_change is null then
    return new;
  end if;

  insert into public.event_change_notices
    (hq_event_id, calendar_id, kind, change, time_changed, place_changed, starts_at, all_day, changed_by)
    values (new.id, new.calendar_id, new.kind, v_change, v_time, v_place, new.starts_at, new.all_day,
      auth.uid());
  return new;
end;
$$;

revoke execute on function public.note_hq_event_change() from public, anon, authenticated;

drop trigger if exists hq_calendar_events_note_change on public.hq_calendar_events;
create trigger hq_calendar_events_note_change
  after update or delete on public.hq_calendar_events
  for each row execute function public.note_hq_event_change();

-- ---------------------------------------------------------------------------
-- 3. Who is told
-- ---------------------------------------------------------------------------

-- Whether a member sees, in the app, the events a notice is about: worked
-- out as the member, the way message_push_allowed does. Being an admin alone
-- doesn't count, so admins aren't told about every squad's changes.
create or replace function public.event_change_push_allowed(
  p_profile_id uuid,
  p_team_id uuid,
  p_calendar_id uuid,
  p_staff_only boolean
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  v_ok boolean;
begin
  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  v_ok := public.is_approved();
  if v_ok and p_team_id is not null then
    v_ok := public.team_events_on()
      and case when p_staff_only then public.leads_group(p_team_id) else public.is_team_member(p_team_id) end;
  elsif v_ok then
    v_ok := public.calendar_on()
      and exists (select 1 from public.calendars c where c.id = p_calendar_id and c.in_hq)
      and exists (
        select 1 from public.calendar_audiences a
        where a.calendar_id = p_calendar_id
          and case a.kind
            when 'everyone' then true
            when 'role' then public.has_role(a.role)
            when 'team' then public.is_team_member(a.team_id)
            when 'post' then public.acts_in_safeguarding_post(a.post)
            else false
          end
      );
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
  return coalesce(v_ok, false);
end;
$$;

revoke execute on function public.event_change_push_allowed(uuid, uuid, uuid, boolean) from public, anon, authenticated;

-- The club's day and clock time of an event, as a notification says it:
-- "Tue 9 Dec at 5:30 pm", or "Tue 9 Dec" for a whole-day one.
create or replace function public.event_push_when(p_starts timestamptz, p_all_day boolean)
returns text
language sql
stable
set search_path = ''
as $$
  select to_char(p_starts at time zone public.club_timezone(), 'Dy FMDD Mon')
    || case when p_all_day then ''
       else ' at ' || to_char(p_starts at time zone public.club_timezone(), 'FMHH12:MI am') end;
$$;

revoke execute on function public.event_push_when(timestamptz, boolean) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Sending
-- ---------------------------------------------------------------------------

-- Sends what's ready and returns how many members were sent a notification.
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
    all_day boolean, changed_by uuid, group_name text
  ) on commit drop;
  truncate pg_temp.event_change_ready;

  insert into pg_temp.event_change_ready
    select n.id, coalesce(n.team_event_id, n.hq_event_id), n.team_id, n.calendar_id, n.staff_only,
      n.kind, n.change, n.time_changed, n.place_changed, n.starts_at, n.all_day, n.changed_by,
      coalesce((select t.name from public.teams t where t.id = n.team_id),
        (select c.name from public.calendars c where c.id = n.calendar_id), 'Calendar')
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
    changed_by uuid[]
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
      e.time_changed, e.starts_at, e.all_day, e.group_name, e.changed_by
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
        array_agg(distinct r.changed_by) filter (where r.changed_by is not null) as changed_by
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
    all_day boolean, group_name text, group_key uuid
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
          coalesce(n.team_id, n.calendar_id)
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
          when 'removed' then 'removed'
          else 'changed'
        end;
        v_body := case v_first.change
          when 'cancelled' then public.event_push_when(v_first.starts_at, v_first.all_day) || ' is off.'
          when 'back_on' then public.event_push_when(v_first.starts_at, v_first.all_day) || ' is on again.'
          when 'removed' then public.event_push_when(v_first.starts_at, v_first.all_day) || ' was taken off the calendar.'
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
          select 4, count(*) || ' taken off the calendar' from pg_temp.event_change_mine where change = 'removed' having count(*) > 0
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

-- ---------------------------------------------------------------------------
-- 5. Every minute
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    if not exists (select 1 from cron.job where jobname = 'send-event-change-pushes') then
      perform cron.schedule('send-event-change-pushes', '* * * * *', 'select public.send_event_change_pushes()');
    end if;
  else
    raise notice 'pg_cron is not available here, so event change pushes are not scheduled';
  end if;
end;
$$;

commit;
