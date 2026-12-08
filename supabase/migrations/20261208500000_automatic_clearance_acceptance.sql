-- HQ accepts a physio's clearance for the record after governance checks
-- (Matt, 8 December 2026: "Can we automate the committee role of accepting
-- the endorsed injury clearance by validating the injury case from a
-- governance perspective?"; on the choice card, "Physio clearances only").
--
-- Since 5 December (20261205330000) a physio's clearance clears the athlete
-- at once and a committee member accepts it for the record. Now HQ runs the
-- governance checks the committee would, the moment one of the athlete's
-- physios clears them (a sign-off or an endorsement), and when every one
-- passes it records the clearance as accepted automatically, with the checks
-- that ran:
--
--   * endorser: the physio was entitled to clear them (one of the athlete's
--     physios, not the athlete or their parent);
--   * check (under 18 only): the physio held a current Working With Children
--     Check, a card on file that hasn't expired;
--   * proof: a document is attached to this clearance;
--   * letter (under 18 only): every document is the letter or report (a PDF,
--     or a photo ticked as showing the letter), never a photo of the injury;
--   * consent (under 18 only): a parent has given consent for injuries;
--   * concussion: it isn't a suspected concussion. Concussions always stay
--     with the committee.
--
-- If any check fails, the clearance stays with the committee as before, and
-- they see which check failed. A coach's endorsement always waits for the
-- committee, as before. The committee gets a list of automatic acceptances
-- to look over; until one of them does, they can still send it back, which
-- makes the athlete injured again. Rule-based only: no AI is involved, and
-- injuries never reach the AI connector (AI-4).
--
-- Additive: one new table (reached only through functions), one new column
-- on injuries and one on injury_updates, both with a default of false so
-- every clearance so far stays as it was; new functions; new versions of
-- physio_sign_off_clearance, endorse_clearance, send_back_clearance,
-- can_share_injury_documents and visible_injuries (dropped and created again
-- because its result gains columns; it holds no data). No rows are changed
-- or removed.

begin;

alter table public.injuries
  add column if not exists accepted_automatically boolean not null default false;
comment on column public.injuries.accepted_automatically is
  'HQ accepted a physio''s clearance for the record after governance checks (clearance_governance_checks).';

alter table public.injury_updates
  add column if not exists automatic boolean not null default false;
comment on column public.injury_updates.automatic is
  'Written by HQ itself, such as an acceptance after governance checks.';

-- Every time HQ ran the governance checks on a physio's clearance, what each
-- check found, and whether the committee has looked over an automatic
-- acceptance or sent it back.
create table if not exists public.clearance_governance_checks (
  id uuid primary key default gen_random_uuid(),
  injury_id uuid not null references public.injuries (id) on delete cascade,
  -- The physio who cleared the athlete (no foreign key: records outlive profiles).
  endorsed_by uuid,
  endorsed_by_name text,
  ran_at timestamptz not null default now(),
  passed boolean not null,
  -- [{"key": "endorser", "passed": true, "detail": "..."}, ...]
  checks jsonb not null default '[]'::jsonb,
  reviewed_by uuid,
  reviewed_by_name text,
  reviewed_at timestamptz,
  sent_back_at timestamptz
);
create index if not exists clearance_governance_checks_injury
  on public.clearance_governance_checks (injury_id, ran_at desc);

alter table public.clearance_governance_checks enable row level security;
-- No other policies: reached only through the functions below. Like every
-- table with row security, an AI assistant's sign-in is refused (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.clearance_governance_checks;
create policy "no AI assistant sign-ins" on public.clearance_governance_checks
  as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
revoke all on table public.clearance_governance_checks from public, anon, authenticated;
grant all on table public.clearance_governance_checks to service_role;

-- The latest run for an injury's current clearance: one that ran at or
-- after the physio cleared them.
create or replace function public.latest_clearance_checks(p_injury public.injuries)
returns public.clearance_governance_checks
language sql
stable
security definer
set search_path = ''
as $$
  select g.* from public.clearance_governance_checks g
  where g.injury_id = p_injury.id
    and p_injury.cleared_by_physio
    and g.ran_at >= p_injury.coach_endorsed_at
  order by g.ran_at desc
  limit 1;
$$;
revoke execute on function public.latest_clearance_checks(public.injuries)
  from public, anon, authenticated;

-- Runs the checks for the clearance the signed-in physio has just given,
-- records them, and accepts it for the record when every one passes.
-- Called only from physio_sign_off_clearance and endorse_clearance.
create or replace function public.run_clearance_governance_checks(p_injury_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
  v_minor boolean;
  v_round_start timestamptz;
  v_documents int;
  v_not_letters int;
  v_checks jsonb := '[]'::jsonb;
  v_passed boolean;
  v_ok boolean;
begin
  select * into v_injury from public.injuries where id = p_injury_id;
  if v_injury.id is null or v_injury.status <> 'cleared' or not v_injury.cleared_by_physio
     or v_injury.committee_accepted_at is not null then
    return false;
  end if;
  v_minor := public.athlete_is_minor(v_injury.athlete_id);

  -- 1. The physio was entitled to clear them.
  v_ok := public.physio_looks_after(v_injury.athlete_id)
    and v_injury.coach_endorsed_by = auth.uid()
    and v_injury.athlete_id <> auth.uid()
    and not public.is_guardian_of(v_injury.athlete_id);
  v_checks := v_checks || jsonb_build_object(
    'key', 'endorser', 'passed', v_ok,
    'detail', case when v_ok
      then 'Cleared by one of the athlete’s physios, not the athlete or their parent'
      else 'Not cleared by one of the athlete’s own physios' end);

  -- 2. Under 18: the physio held a current check.
  if v_minor then
    v_ok := public.has_current_wwcc(auth.uid());
    v_checks := v_checks || jsonb_build_object(
      'key', 'check', 'passed', v_ok,
      'detail', case when v_ok
        then 'The physio held a current Working With Children Check'
        else 'The physio has no current Working With Children Check on file (an application or exemption isn’t enough here)' end);
  end if;

  -- 3. Proof is attached to this clearance: the athlete's request or the
  -- physio's sign-off, since it was last sent back.
  select max(u.created_at) into v_round_start
  from public.injury_updates u
  where u.injury_id = p_injury_id and u.kind = 'sent_back';
  select count(*),
    count(*) filter (where not (
      coalesce(o.metadata ->> 'mimetype', case when public.is_image_document(u.document_name)
        then 'image' else 'application/pdf' end) = 'application/pdf'
      or exists (
        select 1 from public.injury_photo_declarations d
        where d.document_path = u.document_path and d.kind = 'letter'
      )
    ))
  into v_documents, v_not_letters
  from public.injury_updates u
  left join storage.objects o on o.bucket_id = 'injury-documents' and o.name = u.document_path
  where u.injury_id = p_injury_id
    and u.kind in ('clearance_requested', 'coach_endorsed')
    and u.document_path is not null
    and u.document_removed_at is null
    and u.created_at > coalesce(v_round_start, '-infinity'::timestamptz);
  v_ok := v_documents > 0;
  v_checks := v_checks || jsonb_build_object(
    'key', 'proof', 'passed', v_ok,
    'detail', case when v_ok
      then 'Proof is attached'
      else 'No proof is attached, such as the physio’s report or letter' end);

  -- 4. Under 18: the proof is the letter, not a photo of the injury.
  if v_minor then
    v_ok := v_documents > 0 and v_not_letters = 0;
    v_checks := v_checks || jsonb_build_object(
      'key', 'letter', 'passed', v_ok,
      'detail', case
        when v_ok then 'The proof is the letter or report, not a photo of the injury'
        when v_documents = 0 then 'No letter or report is attached'
        else 'A document isn’t confirmed as the letter or report' end);
  end if;

  -- 5. Under 18: a parent has given consent.
  if v_minor then
    v_ok := public.has_child_consent(v_injury.athlete_id, 'health');
    v_checks := v_checks || jsonb_build_object(
      'key', 'consent', 'passed', v_ok,
      'detail', case when v_ok
        then 'A parent or guardian has given consent for injuries'
        else 'No parent or guardian has given consent for injuries' end);
  end if;

  -- 6. Concussions always stay with the committee.
  v_ok := not v_injury.concussion;
  v_checks := v_checks || jsonb_build_object(
    'key', 'concussion', 'passed', v_ok,
    'detail', case when v_ok
      then 'Not a suspected concussion'
      else 'A suspected concussion: the committee always accepts these' end);

  select bool_and((c ->> 'passed')::boolean) into v_passed
  from jsonb_array_elements(v_checks) c;

  insert into public.clearance_governance_checks (
    injury_id, endorsed_by, endorsed_by_name, passed, checks
  )
  values (p_injury_id, auth.uid(), public.my_display_name(), v_passed, v_checks);

  if v_passed then
    update public.injuries
    set committee_accepted_by = null,
        committee_accepted_by_name = 'HQ, after governance checks',
        committee_accepted_at = now(),
        accepted_automatically = true
    where id = p_injury_id;

    insert into public.injury_updates (injury_id, author_id, author_name, kind, notes, automatic)
    values (
      p_injury_id, null, 'HQ', 'cleared',
      'Accepted for the record automatically. Governance checks passed: '
        || (select string_agg(c ->> 'detail', '; ' order by n)
            from jsonb_array_elements(v_checks) with ordinality as x(c, n)) || '.',
      true
    );
  end if;
  return v_passed;
end;
$$;
revoke execute on function public.run_clearance_governance_checks(uuid)
  from public, anon, authenticated;

-- An automatic acceptance the signed-in committee member can look over or
-- send back: nobody has looked it over yet, and they could have accepted it
-- themselves.
create or replace function public.can_review_automatic_acceptance(p_injury public.injuries)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_injury.status = 'cleared' and p_injury.accepted_automatically
    and p_injury.athlete_left_at is null
    and coalesce((select g.reviewed_at is null and g.sent_back_at is null and g.passed
      from public.latest_clearance_checks(p_injury) g), false)
    and public.committee_sees_injuries_of(p_injury.athlete_id)
    and p_injury.coach_endorsed_by is distinct from auth.uid()
    and p_injury.athlete_id <> auth.uid()
    and not public.is_guardian_of(p_injury.athlete_id)
    and public.can_view_injury_details(p_injury.athlete_id);
$$;
revoke execute on function public.can_review_automatic_acceptance(public.injuries)
  from public, anon, authenticated;

-- A committee member has looked over an automatic acceptance and is happy
-- with it. It leaves everyone's list to look over.
create or replace function public.review_automatic_acceptance(p_injury_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
  v_checks public.clearance_governance_checks;
begin
  select * into v_injury from public.injuries where id = p_injury_id for update;
  if v_injury.id is null or not public.can_review_automatic_acceptance(v_injury) then
    raise exception 'Only a committee member who could accept this clearance can look it over';
  end if;
  v_checks := public.latest_clearance_checks(v_injury);
  update public.clearance_governance_checks
  set reviewed_by = auth.uid(), reviewed_by_name = public.my_display_name(), reviewed_at = now()
  where id = v_checks.id;
end;
$$;
revoke execute on function public.review_automatic_acceptance(uuid) from public, anon;
grant execute on function public.review_automatic_acceptance(uuid) to authenticated;

-- As before, then the governance checks.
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

  perform public.run_clearance_governance_checks(p_injury_id);
end;
$$;

-- As before, then the governance checks when a physio's endorsement cleared
-- the athlete. A coach's endorsement still waits for the committee.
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

  if v_physio then
    perform public.run_clearance_governance_checks(p_injury_id);
  end if;
end;
$$;

-- As before, and the committee can send back an automatic acceptance nobody
-- has looked over yet, which makes the athlete injured again.
create or replace function public.send_back_clearance(p_injury_id uuid, p_notes text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
  v_automatic boolean;
begin
  select * into v_injury from public.injuries where id = p_injury_id for update;
  if v_injury.id is null then
    raise exception 'Injury not found';
  end if;
  v_automatic := public.can_review_automatic_acceptance(v_injury);
  if not (
    (v_injury.status = 'clearance_requested'
      and (public.coaches_athlete(v_injury.athlete_id)
        or public.committee_sees_injuries_of(v_injury.athlete_id)
        or public.physio_looks_after(v_injury.athlete_id)))
    or ((v_injury.status = 'coach_endorsed' or public.injury_awaits_acceptance(v_injury))
      and public.committee_sees_injuries_of(v_injury.athlete_id))
    or v_automatic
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

  if v_automatic then
    update public.clearance_governance_checks
    set sent_back_at = now()
    where id = (public.latest_clearance_checks(v_injury)).id;
  end if;

  update public.injuries
  set status = 'injured', coach_endorsed_by = null, coach_endorsed_at = null,
      cleared_by = null, cleared_at = null, cleared_by_physio = false,
      committee_accepted_by = null, committee_accepted_by_name = null,
      committee_accepted_at = null, accepted_automatically = false
  where id = p_injury_id;

  insert into public.injury_updates (injury_id, author_id, author_name, kind, notes)
  values (p_injury_id, auth.uid(), public.my_display_name(), 'sent_back', trim(p_notes));
end;
$$;

-- As before, and while an automatic acceptance waits to be looked over, the
-- committee member who can look it over can share its documents to keep
-- them in the club's records.
create or replace function public.can_share_injury_documents(p_injury public.injuries)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (public.committee_sees_injuries_of(p_injury.athlete_id)
      and (p_injury.status = 'coach_endorsed' or public.injury_awaits_acceptance(p_injury))
      and p_injury.coach_endorsed_by is distinct from auth.uid()
      and p_injury.athlete_id <> auth.uid()
      and not public.is_guardian_of(p_injury.athlete_id))
    or public.can_review_automatic_acceptance(p_injury);
$$;
revoke execute on function public.can_share_injury_documents(public.injuries)
  from public, anon, authenticated;

-- As before, plus whether HQ accepted it automatically, the governance
-- checks for the committee and admins who see the athlete's injuries, and
-- whether the member can look over an automatic acceptance (which also keeps
-- it in their current list until someone does).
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
  cleared_by_physio boolean, committee_accepted_by_name text, committee_accepted_at timestamptz,
  accepted_automatically boolean, governance_checks jsonb, governance_passed boolean,
  can_review_automatic boolean, automatic_reviewed_by_name text, automatic_reviewed_at timestamptz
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
    i.cleared_by_physio, i.committee_accepted_by_name, i.committee_accepted_at,
    i.accepted_automatically,
    case when public.committee_sees_injuries_of(i.athlete_id) then g.checks end,
    case when public.committee_sees_injuries_of(i.athlete_id) then g.passed end,
    public.can_review_automatic_acceptance(i),
    case when i.accepted_automatically then g.reviewed_by_name end,
    case when i.accepted_automatically then g.reviewed_at end
  from public.injuries i
  left join public.profiles p on p.id = i.athlete_id
  left join lateral (select * from public.latest_clearance_checks(i)) g on true
  where public.can_view_injury_details(i.athlete_id)
    -- A physio's clearance waiting for the committee stays in the lists of
    -- those who can accept it, until they do; an automatic acceptance stays
    -- in the lists of those who can look it over, until one of them does.
    and (p_include_cleared or i.status <> 'cleared' or i.id = p_injury_id
      or (public.injury_awaits_acceptance(i) and i.athlete_left_at is null
        and public.committee_sees_injuries_of(i.athlete_id)
        and i.coach_endorsed_by is distinct from auth.uid()
        and i.athlete_id <> auth.uid() and not public.is_guardian_of(i.athlete_id))
      or public.can_review_automatic_acceptance(i))
    and (p_include_cleared or i.athlete_left_at is null or i.id = p_injury_id)
    and (p_injury_id is null or i.id = p_injury_id)
  order by i.status = 'cleared', i.created_at desc;
$$;
revoke execute on function public.visible_injuries(boolean, uuid) from public, anon;
grant execute on function public.visible_injuries(boolean, uuid) to authenticated;

commit;
