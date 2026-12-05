-- A physio clears an athlete to play; the committee accepts it for the record
-- (Matt, 5 December 2026: "Physio should be able to clear an athlete"; on
-- the choice card, "Physio clears, committee confirms"; then "Have the status
-- of the athlete show as cleared once physio approves. The committee and
-- admin accepting is about governance. It needs to be clear to the coach and
-- team, especially when taking attendance.").
--
-- Until now clearance started with the athlete or a parent asking, with
-- proof; a coach or physio endorsed it; a committee member accepted it, and
-- only then was the athlete cleared. Now:
--
-- * One of the athlete's physios can sign off clearance while the injury is
--   open, without the athlete asking, with their assessment and, if they
--   like, their report (physio_sign_off_clearance).
-- * When one of the athlete's physios signs it off, or endorses a clearance
--   the athlete asked for, the athlete is cleared to play straight away:
--   the injury's status is 'cleared' and cleared_by_physio is set, so
--   registers, team lists and everything else that reads the status shows
--   them as cleared from that moment.
-- * A committee member who isn't that physio still accepts it, for the
--   record (committee_accepted_by/_at). Until then it is on their to-do list
--   and under Waiting for your sign-off, and they can send it back, which
--   makes the athlete injured again. A coach's endorsement still waits for
--   the committee before the athlete is cleared, as before.
--
-- The concussion rules still hold: not before the club's minimum days, and
-- only with a doctor's clearance attached and confirmed. The physio has to
-- be one who writes the athlete's record (physio_writes_for, which carries
-- the under-18 consent rule) and not the athlete or one of their parents.
--
-- Additive: three new nullable columns and one with a default (false, so
-- every clearance so far stays as it was), one new function, and new
-- versions of endorse_clearance, accept_clearance, send_back_clearance,
-- can_share_injury_documents and visible_injuries. No rows are changed or
-- removed.

begin;

alter table public.injuries
  add column if not exists cleared_by_physio boolean not null default false,
  add column if not exists committee_accepted_by uuid,
  add column if not exists committee_accepted_by_name text,
  add column if not exists committee_accepted_at timestamptz;

comment on column public.injuries.cleared_by_physio is
  'One of the athlete''s physios cleared them; a committee member accepts it for the record.';
comment on column public.injuries.committee_accepted_by is
  'The committee member or admin who accepted the clearance (no foreign key: records outlive profiles).';

-- A physio cleared it and it is waiting for the committee to accept it for
-- the record.
create or replace function public.injury_awaits_acceptance(p_injury public.injuries)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_injury.status = 'cleared' and p_injury.cleared_by_physio
    and p_injury.committee_accepted_at is null;
$$;
revoke execute on function public.injury_awaits_acceptance(public.injuries)
  from public, anon, authenticated;

create or replace function public.physio_sign_off_clearance(
  p_injury_id uuid,
  p_notes text,
  p_document_path text default null,
  p_document_name text default null,
  p_doctor_clearance boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
  v_earliest date;
begin
  select * into v_injury from public.injuries where id = p_injury_id for update;
  if v_injury.id is null or v_injury.athlete_left_at is not null
     or not public.can_acknowledge_injury(v_injury.athlete_id) then
    raise exception 'Only the athlete’s physios can sign off their clearance';
  end if;
  if v_injury.status <> 'injured' then
    raise exception 'Clearance has already been asked for';
  end if;
  if coalesce(trim(p_notes), '') = '' then
    raise exception 'Write your assessment';
  end if;
  v_earliest := public.earliest_concussion_clearance(v_injury);
  if v_earliest is not null and public.club_today() < v_earliest then
    raise exception 'After a concussion, they can be cleared from %',
      to_char(v_earliest, 'FMDD FMMonth YYYY');
  end if;
  if v_injury.concussion
     and (p_document_path is null or not coalesce(p_doctor_clearance, false)) then
    raise exception 'After a concussion, attach a doctor’s clearance and confirm it’s from a doctor';
  end if;
  perform public.check_injury_document(v_injury, p_document_path);

  update public.injuries
  set status = 'cleared', coach_endorsed_by = auth.uid(), coach_endorsed_at = now(),
      cleared_by = auth.uid(), cleared_at = now(), cleared_by_physio = true
  where id = p_injury_id;

  insert into public.injury_updates (
    injury_id, author_id, author_name, author_role, kind, notes, document_path, document_name,
    doctor_clearance
  )
  values (
    p_injury_id, auth.uid(), public.my_display_name(), 'physio', 'coach_endorsed',
    trim(p_notes), p_document_path,
    case when p_document_path is not null then p_document_name end,
    p_document_path is not null and coalesce(p_doctor_clearance, false)
  );
end;
$$;
revoke execute on function public.physio_sign_off_clearance(uuid, text, text, text, boolean)
  from public, anon;
grant execute on function public.physio_sign_off_clearance(uuid, text, text, text, boolean)
  to authenticated;

-- A physio's endorsement clears the athlete straight away; a coach's still
-- waits for the committee.
create or replace function public.endorse_clearance(p_injury_id uuid, p_notes text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
  v_physio boolean;
begin
  select * into v_injury from public.injuries where id = p_injury_id for update;
  v_physio := v_injury.id is not null and public.physio_looks_after(v_injury.athlete_id);
  if v_injury.id is null
    or not (public.coaches_athlete(v_injury.athlete_id) or v_physio) then
    raise exception 'Only the athlete’s coaches or a physio can endorse clearance';
  end if;
  if public.endorsement_needs_physio(v_injury) and not v_physio then
    raise exception '%', case when v_injury.concussion
      then 'After a concussion, only a physio can endorse clearance'
      else 'At this club, only a physio can endorse clearance' end;
  end if;
  if v_injury.status <> 'clearance_requested' then
    raise exception 'This injury isn’t waiting for a coach or physio';
  end if;
  if v_injury.athlete_id = auth.uid() then
    raise exception 'You can’t endorse your own clearance';
  end if;
  if public.is_guardian_of(v_injury.athlete_id) then
    raise exception 'You can’t endorse your own child’s clearance. Ask another coach or a physio.';
  end if;
  if not public.has_child_consent(v_injury.athlete_id, 'health') then
    raise exception 'A parent or guardian needs to give consent before you can see this injury';
  end if;

  if v_physio then
    update public.injuries
    set status = 'cleared', coach_endorsed_by = auth.uid(), coach_endorsed_at = now(),
        cleared_by = auth.uid(), cleared_at = now(), cleared_by_physio = true
    where id = p_injury_id;
  else
    update public.injuries
    set status = 'coach_endorsed', coach_endorsed_by = auth.uid(), coach_endorsed_at = now()
    where id = p_injury_id;
  end if;

  insert into public.injury_updates (injury_id, author_id, author_name, author_role, kind, notes)
  values (
    p_injury_id, auth.uid(), public.my_display_name(),
    case when v_physio then 'physio' end, 'coach_endorsed', nullif(trim(p_notes), '')
  );
end;
$$;

-- The committee accepts a coach's endorsement, which clears the athlete as
-- before, or a physio's clearance, for the record.
create or replace function public.accept_clearance(p_injury_id uuid, p_notes text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
begin
  select * into v_injury from public.injuries where id = p_injury_id for update;
  if v_injury.id is null or not public.is_committee() then
    raise exception 'Only the committee can accept clearance';
  end if;
  if v_injury.status = 'cleared' and v_injury.committee_accepted_at is not null then
    raise exception 'This clearance has already been accepted';
  end if;
  if v_injury.status <> 'coach_endorsed' and not public.injury_awaits_acceptance(v_injury) then
    raise exception 'A coach or physio needs to endorse this first';
  end if;
  if not public.committee_sees_injuries_of(v_injury.athlete_id) then
    raise exception 'Only a committee member with a current Working With Children Check or a parent volunteer exemption can accept an under 18’s clearance';
  end if;
  if v_injury.coach_endorsed_by = auth.uid() or v_injury.athlete_id = auth.uid() then
    raise exception 'Someone other than the person who endorsed it needs to accept this';
  end if;
  if public.is_guardian_of(v_injury.athlete_id) then
    raise exception 'You can’t accept your own child’s clearance. Ask another committee member.';
  end if;
  if not public.can_view_injury_details(v_injury.athlete_id) then
    raise exception 'A parent or guardian needs to give consent before you can see this injury';
  end if;

  if v_injury.status = 'coach_endorsed' then
    update public.injuries
    set status = 'cleared', cleared_by = auth.uid(), cleared_at = now(),
        committee_accepted_by = auth.uid(), committee_accepted_by_name = public.my_display_name(),
        committee_accepted_at = now()
    where id = p_injury_id;
  else
    update public.injuries
    set committee_accepted_by = auth.uid(), committee_accepted_by_name = public.my_display_name(),
        committee_accepted_at = now()
    where id = p_injury_id;
  end if;

  insert into public.injury_updates (injury_id, author_id, author_name, kind, notes)
  values (
    p_injury_id, auth.uid(), public.my_display_name(), 'cleared', nullif(trim(p_notes), '')
  );
end;
$$;

-- As before, and the committee can send back a physio's clearance before
-- accepting it, which makes the athlete injured again.
create or replace function public.send_back_clearance(p_injury_id uuid, p_notes text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
begin
  select * into v_injury from public.injuries where id = p_injury_id for update;
  if v_injury.id is null then
    raise exception 'Injury not found';
  end if;
  if not (
    (v_injury.status = 'clearance_requested'
      and (public.coaches_athlete(v_injury.athlete_id)
        or public.committee_sees_injuries_of(v_injury.athlete_id)
        or public.physio_looks_after(v_injury.athlete_id)))
    or ((v_injury.status = 'coach_endorsed' or public.injury_awaits_acceptance(v_injury))
      and public.committee_sees_injuries_of(v_injury.athlete_id))
  ) then
    raise exception 'You can’t send this back';
  end if;
  if v_injury.athlete_id = auth.uid() then
    raise exception 'You can’t send back your own clearance';
  end if;
  if not public.has_child_consent(v_injury.athlete_id, 'health') then
    raise exception 'A parent or guardian needs to give consent before you can see this injury';
  end if;
  if coalesce(trim(p_notes), '') = '' then
    raise exception 'Say why it’s being sent back';
  end if;

  update public.injuries
  set status = 'injured', coach_endorsed_by = null, coach_endorsed_at = null,
      cleared_by = null, cleared_at = null, cleared_by_physio = false
  where id = p_injury_id;

  insert into public.injury_updates (injury_id, author_id, author_name, kind, notes)
  values (p_injury_id, auth.uid(), public.my_display_name(), 'sent_back', trim(p_notes));
end;
$$;

create or replace function public.can_share_injury_documents(p_injury public.injuries)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.committee_sees_injuries_of(p_injury.athlete_id)
    and (p_injury.status = 'coach_endorsed' or public.injury_awaits_acceptance(p_injury))
    and p_injury.coach_endorsed_by is distinct from auth.uid()
    and p_injury.athlete_id <> auth.uid()
    and not public.is_guardian_of(p_injury.athlete_id);
$$;
revoke execute on function public.can_share_injury_documents(public.injuries)
  from public, anon, authenticated;

-- The injuries a member sees, with whether a physio cleared them and who
-- accepted it for the record. A physio's clearance waiting for the
-- committee is theirs to sign off (waiting_for_me), so it is on their to-do
-- list (member_todos reads this).
drop function if exists public.visible_injuries(boolean, uuid);
create or replace function public.visible_injuries(
  p_include_cleared boolean default false,
  p_injury_id uuid default null
)
returns table (
  id uuid, athlete_id uuid, athlete_name text, body_area text, description text,
  injured_on date, restrictions text, expected_return date, status public.injury_status,
  coach_endorsed_by uuid, cleared_at timestamptz, created_at timestamptz,
  last_update_at timestamptz, can_report boolean, waiting_for_me boolean, concussion boolean,
  earliest_clearance date, needs_physio boolean, can_update boolean, logged_by_role text,
  seen_physio boolean, seen_club_physio boolean, seen_physio_name text,
  seen_physio_practice text, physio_acknowledged_by_name text,
  physio_acknowledged_at timestamptz, can_acknowledge boolean, has_physio boolean,
  cleared_by_physio boolean, committee_accepted_by_name text, committee_accepted_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    i.id, i.athlete_id,
    coalesce(nullif(p.full_name, ''), p.email, i.athlete_name),
    i.body_area, i.description, i.injured_on, i.restrictions, i.expected_return, i.status,
    i.coach_endorsed_by, i.cleared_at, i.created_at,
    (select max(u.created_at) from public.injury_updates u where u.injury_id = i.id),
    public.can_report_for(i.athlete_id),
    i.athlete_left_at is null and i.athlete_id <> auth.uid()
      and not public.is_guardian_of(i.athlete_id) and (
      (i.status = 'clearance_requested'
        and (public.physio_looks_after(i.athlete_id)
          or (public.coaches_athlete(i.athlete_id) and not public.endorsement_needs_physio(i))))
      or ((i.status = 'coach_endorsed' or public.injury_awaits_acceptance(i))
        and public.committee_sees_injuries_of(i.athlete_id)
        and i.coach_endorsed_by is distinct from auth.uid())
    ),
    i.concussion,
    public.earliest_concussion_clearance(i),
    public.endorsement_needs_physio(i),
    i.athlete_left_at is null and public.can_add_injury_update(i.athlete_id),
    i.logged_by_role,
    i.seen_physio, i.seen_club_physio, i.seen_physio_name, i.seen_physio_practice,
    i.physio_acknowledged_by_name, i.physio_acknowledged_at,
    i.athlete_left_at is null and i.status <> 'cleared' and i.physio_acknowledged_at is null
      and public.can_acknowledge_injury(i.athlete_id),
    i.physio_acknowledged_at is not null or public.athlete_has_physio(i.athlete_id),
    i.cleared_by_physio, i.committee_accepted_by_name, i.committee_accepted_at
  from public.injuries i
  left join public.profiles p on p.id = i.athlete_id
  where public.can_view_injury_details(i.athlete_id)
    -- A physio's clearance waiting for the committee stays in the lists of
    -- those who can accept it, until they do.
    and (p_include_cleared or i.status <> 'cleared' or i.id = p_injury_id
      or (public.injury_awaits_acceptance(i) and i.athlete_left_at is null
        and public.committee_sees_injuries_of(i.athlete_id)
        and i.coach_endorsed_by is distinct from auth.uid()
        and i.athlete_id <> auth.uid() and not public.is_guardian_of(i.athlete_id)))
    and (p_include_cleared or i.athlete_left_at is null or i.id = p_injury_id)
    and (p_injury_id is null or i.id = p_injury_id)
  order by i.status = 'cleared', i.created_at desc;
$$;
revoke execute on function public.visible_injuries(boolean, uuid) from public, anon;
grant execute on function public.visible_injuries(boolean, uuid) to authenticated;
commit;
