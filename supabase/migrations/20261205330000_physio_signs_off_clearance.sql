-- A physio signs off clearance without the athlete asking (Matt, 5 December
-- 2026: "Physio should be able to clear an athlete", and on the choice card,
-- "Physio clears, committee confirms").
--
-- Until now clearance started with the athlete or a parent asking, with
-- proof; a coach or physio endorsed it; a committee member accepted it. Now
-- one of the athlete's physios can also start it themselves while the injury
-- is open: their sign-off is the endorsement, with their assessment and, if
-- they like, their report. A committee member who isn't that physio still
-- accepts it, so two people still sign off every return to play.
--
-- The concussion rules still hold: not before the club's minimum days, and
-- only with a doctor's clearance attached and confirmed. The physio has to
-- be one who writes the athlete's record (physio_writes_for, which carries
-- the under-18 consent rule) and not the athlete or one of their parents
-- (can_acknowledge_injury).
--
-- Additive: one new function. No columns, and no rows are changed or removed.

begin;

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
    raise exception 'After a concussion, clearance can be signed off from %',
      to_char(v_earliest, 'FMDD FMMonth YYYY');
  end if;
  if v_injury.concussion
     and (p_document_path is null or not coalesce(p_doctor_clearance, false)) then
    raise exception 'After a concussion, attach a doctor’s clearance and confirm it’s from a doctor';
  end if;
  perform public.check_injury_document(v_injury, p_document_path);

  update public.injuries
  set status = 'coach_endorsed', coach_endorsed_by = auth.uid(), coach_endorsed_at = now()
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

commit;
