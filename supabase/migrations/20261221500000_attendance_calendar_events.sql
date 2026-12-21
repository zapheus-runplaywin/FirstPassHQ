-- Attendance linked to calendar events, one attendance for each event, and
-- athletes counted only from the day they joined the squad or team (Matt, 21
-- December 2026, thread "Improve attendance absence report": "Exclude
-- absences for dates prior to the athlete being added to the team. Link the
-- attendance to a calendar entry, one attendance per entry, where possible.
-- Maybe show recent events without an attendance to choose from. Also if the
-- title includes a date, look at the date for a relevant event and ask if
-- it's a match."; docs/specs/attendance.md, ATT-10 and ATT-11).
--
-- Additive: a new nullable column attendance_sessions.event_key (the
-- calendar occurrence a register was taken for: the event's id and start, as
-- the app knows it), a unique index so each event has one register for each
-- squad, team or the whole club, and new functions. save_attendance gains a
-- sixth argument; the five-argument version stays for older apps and links
-- nothing. attendance_roster gains a version for a session's time that leaves
-- out athletes who joined after it. No stored row changes: existing registers
-- stay unlinked until a coach links one.

begin;

alter table public.attendance_sessions add column if not exists event_key text;
alter table public.attendance_sessions drop constraint if exists attendance_sessions_event_key_length;
alter table public.attendance_sessions add constraint attendance_sessions_event_key_length
  check (event_key is null or length(event_key) <= 300);
create unique index if not exists attendance_sessions_one_per_event
  on public.attendance_sessions (event_key, team_id) nulls not distinct
  where event_key is not null;

-- Takes or changes a register, linked to a calendar event when p_event_key is
-- given. A second register for the same event and group is refused; the same
-- register sent twice still updates the first. Changing a register with an
-- event links it (and moves it to the time given); without one, any link stays.
create or replace function public.save_attendance(
  p_session_id uuid,
  p_team_id uuid,
  p_name text,
  p_held_at timestamptz,
  p_marks jsonb,
  p_event_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.attendance_sessions;
  v_team_id uuid;
  v_club boolean;
  v_id uuid;
  v_bad int;
  v_key text := nullif(trim(coalesce(p_event_key, '')), '');
  v_taken uuid;
  v_marks jsonb := p_marks;
begin
  -- Nobody marks themselves (ACC-19): the caller's own mark is left out, so
  -- what was there stays and someone else marks them.
  if jsonb_typeof(p_marks) = 'array' then
    select coalesce(jsonb_agg(m), '[]'::jsonb) into v_marks
    from jsonb_array_elements(p_marks) as m
    where (m ->> 'profile_id') is distinct from auth.uid()::text;
  end if;

  if p_session_id is null then
    v_team_id := p_team_id;
    v_club := p_team_id is null;
  else
    select * into v_session from public.attendance_sessions where id = p_session_id for update;
    if v_session.id is null then
      raise exception 'Attendance record not found';
    end if;
    v_team_id := v_session.team_id;
    v_club := v_session.club_wide;
  end if;

  if p_session_id is null then
    if not (case when v_club then public.is_attendance_taker()
      else public.can_take_attendance(v_team_id) end) then
      raise exception 'You can’t take attendance for this squad or team';
    end if;
  elsif not public.can_edit_attendance_session(p_session_id) then
    raise exception 'Only whoever took this attendance, the group’s coaches and managers, the committee for whole-club sessions, or an admin can change it';
  end if;
  if coalesce(trim(p_name), '') = '' then
    raise exception 'Name the session, for example Tuesday training';
  end if;
  if p_held_at is null or p_held_at > now() + interval '1 day' then
    raise exception 'Attendance can’t be taken for a session that hasn’t happened yet';
  end if;
  if jsonb_typeof(p_marks) <> 'array' then
    raise exception 'Mark each athlete present or absent';
  end if;

  select count(*) into v_bad
  from jsonb_array_elements(v_marks) m
  where jsonb_typeof(m -> 'present') <> 'boolean'
    or not (
      (v_club and public.is_club_athlete((m ->> 'profile_id')::uuid))
      or exists (
        select 1 from public.team_members tm
        where tm.team_id = v_team_id
          and tm.team_role = 'athlete'
          and tm.profile_id = (m ->> 'profile_id')::uuid
      )
      or exists (
        select 1 from public.attendance_marks am
        where am.session_id = p_session_id and am.profile_id = (m ->> 'profile_id')::uuid
      )
    );
  if v_bad > 0 then
    raise exception 'Only athletes in this squad, team or club can be marked';
  end if;

  if p_session_id is null then
    -- The same register sent twice (a retry after a dropped connection, or
    -- a second tap) updates the first instead of making a second register.
    perform pg_advisory_xact_lock(hashtext('attendance:' || coalesce(v_team_id::text, 'club')));
    select id into v_id from public.attendance_sessions
    where team_id is not distinct from v_team_id and club_wide = v_club
      and taken_by = auth.uid() and name = trim(p_name) and held_at = p_held_at
    order by created_at limit 1;
  end if;

  if length(coalesce(v_key, '')) > 300 then
    raise exception 'That calendar event can’t be linked';
  end if;
  -- One attendance for each calendar event and group (ATT-10).
  if v_key is not null then
    select id into v_taken from public.attendance_sessions
    where event_key = v_key and team_id is not distinct from v_team_id
      and id is distinct from coalesce(p_session_id, v_id)
    limit 1;
    if v_taken is not null then
      raise exception 'Attendance has already been taken for this calendar event. Open that record to change it.';
    end if;
  end if;

  if p_session_id is null and v_id is null then
    insert into public.attendance_sessions (
      club_wide, team_id, team_name, name, held_at, taken_by, taken_by_name, event_key
    )
    values (
      v_club,
      v_team_id,
      case when v_club then 'Whole club'
        else (select name from public.teams where id = v_team_id) end,
      trim(p_name),
      p_held_at,
      auth.uid(),
      (select coalesce(nullif(full_name, ''), email) from public.profiles where id = auth.uid()),
      v_key
    )
    returning id into v_id;
  elsif p_session_id is not null then
    v_id := p_session_id;
    update public.attendance_sessions
    set name = trim(p_name), held_at = p_held_at, event_key = coalesce(v_key, event_key)
    where id = v_id;
  elsif v_key is not null then
    -- The same register sent again: link it if it wasn't.
    update public.attendance_sessions set event_key = coalesce(event_key, v_key) where id = v_id;
  end if;

  insert into public.attendance_marks (session_id, profile_id, present, marked_by)
  select v_id, (m ->> 'profile_id')::uuid, (m ->> 'present')::boolean, auth.uid()
  from jsonb_array_elements(v_marks) m
  on conflict (session_id, profile_id) do update
    set present = excluded.present,
        marked_by = excluded.marked_by,
        marked_at = now()
    where public.attendance_marks.present is distinct from excluded.present;

  return v_id;
end;
$$;
revoke execute on function public.save_attendance(uuid, uuid, text, timestamptz, jsonb, text) from public, anon;
grant execute on function public.save_attendance(uuid, uuid, text, timestamptz, jsonb, text) to authenticated;

-- Older apps send five arguments: the same, linking nothing.
create or replace function public.save_attendance(
  p_session_id uuid,
  p_team_id uuid,
  p_name text,
  p_held_at timestamptz,
  p_marks jsonb
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select public.save_attendance(p_session_id, p_team_id, p_name, p_held_at, p_marks, null::text);
$$;
revoke execute on function public.save_attendance(uuid, uuid, text, timestamptz, jsonb) from public, anon;
grant execute on function public.save_attendance(uuid, uuid, text, timestamptz, jsonb) to authenticated;

-- Which of these calendar events already have a register, for which group,
-- so the app offers only events still without one. For anyone who takes
-- attendance; it names the register, nothing in it.
create or replace function public.attendance_events_taken(p_event_keys text[])
returns table (event_key text, team_id uuid, club_wide boolean, session_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select s.event_key, s.team_id, s.club_wide, s.id
  from public.attendance_sessions s
  where public.is_attendance_taker()
    and s.event_key = any (coalesce(p_event_keys, '{}'::text[]))
  limit 500;
$$;
revoke execute on function public.attendance_events_taken(text[]) from public, anon;
grant execute on function public.attendance_events_taken(text[]) to authenticated;

-- The calendar event a register is linked to, for whoever can see it.
create or replace function public.attendance_session_event_key(p_session_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.event_key from public.attendance_sessions s
  where s.id = p_session_id and public.can_see_attendance_session(s.id);
$$;
revoke execute on function public.attendance_session_event_key(uuid) from public, anon;
grant execute on function public.attendance_session_event_key(uuid) to authenticated;

-- The register for a session at a time: as attendance_roster, without the
-- athletes who joined the squad or team after the session's day (a register
-- taken late doesn't mark someone absent from before they joined).
create or replace function public.attendance_roster(p_team_id uuid, p_held_at timestamptz)
returns table (profile_id uuid, full_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.profile_id, r.full_name
  from public.attendance_roster(p_team_id) r
  where p_team_id is null or p_held_at is null or not exists (
    select 1 from public.team_members tm
    where tm.team_id = p_team_id and tm.profile_id = r.profile_id and tm.team_role = 'athlete'
      and public.club_day(tm.created_at) > public.club_day(p_held_at)
  );
$$;
revoke execute on function public.attendance_roster(uuid, timestamptz) from public, anon;
grant execute on function public.attendance_roster(uuid, timestamptz) to authenticated;

-- The day each athlete joined each squad and team, for the attendance report:
-- absences from before it are left out. Readers of the reports only.
create or replace function public.athlete_team_joins()
returns table (athlete_id uuid, team_id uuid, joined_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select tm.profile_id, tm.team_id, public.club_day(tm.created_at)
  from public.team_members tm
  where public.can_read_reports() and tm.team_role = 'athlete';
$$;
revoke execute on function public.athlete_team_joins() from public, anon;
grant execute on function public.athlete_team_joins() to authenticated;

commit;
