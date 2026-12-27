-- Selections: an auditor signs off each round, and the season's report for the
-- committee (Matt, 27 December 2026: "Both").
--
-- 1. Once a round's days are over, each of its auditors signs it off: No
--    concerns, or Something to follow up with a note. An admin says how
--    something was followed up. Every sign-off is kept (SEL-31, SEL-11).
-- 2. The season's findings, the teams and squads proposed and answered, and
--    how many athletes were told how they went: what the committee report adds
--    to the register (SEL-32). No athlete is named in any of it.
--
-- Additive: one new table and new functions. No row is changed or removed.

begin;

create table if not exists public.selection_round_findings (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.selection_rounds (id) on delete cascade,
  auditor_id uuid references public.profiles (id) on delete set null,
  auditor_name text not null,
  finding text not null check (finding in ('no_concerns', 'follow_up')),
  note text check (length(note) <= 500),
  signed_at timestamptz not null default now(),
  -- When the auditor signed again: the newer one counts and this one is kept.
  replaced_at timestamptz,
  followed_up_by uuid references public.profiles (id) on delete set null,
  followed_up_by_name text,
  followed_up_at timestamptz,
  follow_up_note text check (length(follow_up_note) <= 500),
  check (finding = 'no_concerns' or note is not null)
);
create unique index if not exists selection_round_findings_one_now
  on public.selection_round_findings (round_id, auditor_id) where replaced_at is null;
create index if not exists selection_round_findings_auditor on public.selection_round_findings (auditor_id);
create index if not exists selection_round_findings_followed_up_by on public.selection_round_findings (followed_up_by);
alter table public.selection_round_findings enable row level security;
-- Shut to AI assistants, like every table (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.selection_round_findings;
create policy "no AI assistant sign-ins" on public.selection_round_findings
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
-- Reached only through the functions below.
revoke all on table public.selection_round_findings from public, anon, authenticated;
grant all on table public.selection_round_findings to service_role;

-- Whether words name one of a round's athletes in full. Findings go to the
-- whole committee, so they never do.
create or replace function public.names_round_athlete(p_round_id uuid, p_words text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.selection_round_people(p_round_id) m
    join public.profiles p on p.id = m.profile_id
    cross join lateral (values (public.display_name(p)), (p.full_name)) n(name)
    where length(trim(n.name)) > 3 and position(lower(trim(n.name)) in lower(p_words)) > 0
  );
$$;
revoke execute on function public.names_round_athlete(uuid, text) from public, anon, authenticated;

create or replace function public.sign_off_selection_round(p_round_id uuid, p_finding text, p_note text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round public.selection_rounds;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
  v_id uuid;
begin
  if not public.audits_selection_round(p_round_id) then
    raise exception 'You don’t audit this round';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id for update;
  if v_round.closed_at is null and v_round.ends_on >= public.club_today() then
    raise exception 'You can sign off once the round has finished';
  end if;
  if p_finding is null or p_finding not in ('no_concerns', 'follow_up') then
    raise exception 'Choose No concerns or Something to follow up';
  end if;
  if p_finding = 'follow_up' and v_note is null then
    raise exception 'Say what needs following up';
  end if;
  if length(coalesce(v_note, '')) > 500 then
    raise exception 'Keep the note to 500 characters';
  end if;
  if v_note is not null and public.names_round_athlete(p_round_id, v_note) then
    raise exception 'Leave out athletes’ names. The committee reads this.';
  end if;
  update public.selection_round_findings f set replaced_at = now()
  where f.round_id = p_round_id and f.auditor_id = auth.uid() and f.replaced_at is null;
  insert into public.selection_round_findings (round_id, auditor_id, auditor_name, finding, note)
  values (p_round_id, auth.uid(), coalesce(public.member_display_name(auth.uid()), 'Auditor'), p_finding, v_note)
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.sign_off_selection_round(uuid, text, text) from public, anon;
grant execute on function public.sign_off_selection_round(uuid, text, text) to authenticated;

-- A round's sign-offs, those since replaced included, for its auditors and admins.
create or replace function public.selection_round_findings_list(p_round_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.can_read_selection_audit(p_round_id) then
    raise exception 'Only admins and the round’s auditors can see this';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', f.id,
      'auditor_name', coalesce(public.member_display_name(f.auditor_id), f.auditor_name),
      'mine', f.auditor_id is not distinct from auth.uid(),
      'finding', f.finding, 'note', f.note, 'signed_at', f.signed_at, 'replaced_at', f.replaced_at,
      'followed_up_at', f.followed_up_at,
      'followed_up_by_name', coalesce(public.member_display_name(f.followed_up_by), f.followed_up_by_name),
      'follow_up_note', f.follow_up_note
    ) order by (f.replaced_at is not null), f.signed_at desc)
    from public.selection_round_findings f where f.round_id = p_round_id
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.selection_round_findings_list(uuid) from public, anon;
grant execute on function public.selection_round_findings_list(uuid) to authenticated;

-- An admin says how something an auditor raised was followed up. Once.
create or replace function public.admin_follow_up_finding(p_finding_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_finding public.selection_round_findings;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  if not public.is_admin() or not public.selection_assessments_on() then
    raise exception 'Only admins can follow this up';
  end if;
  select * into v_finding from public.selection_round_findings f where f.id = p_finding_id for update;
  if v_finding.id is null or v_finding.finding <> 'follow_up' or v_finding.replaced_at is not null then
    raise exception 'The auditor has signed this off again. Open the round again.';
  end if;
  if v_finding.followed_up_at is not null then
    raise exception 'Another admin has already followed this up';
  end if;
  if v_note is null then
    raise exception 'Say how it was followed up';
  end if;
  if length(v_note) > 500 then
    raise exception 'Keep the note to 500 characters';
  end if;
  if public.names_round_athlete(v_finding.round_id, v_note) then
    raise exception 'Leave out athletes’ names. The committee reads this.';
  end if;
  update public.selection_round_findings f
  set followed_up_by = auth.uid(), followed_up_by_name = coalesce(public.member_display_name(auth.uid()), 'Admin'),
    followed_up_at = now(), follow_up_note = v_note
  where f.id = p_finding_id;
end;
$$;
revoke execute on function public.admin_follow_up_finding(uuid, text) from public, anon;
grant execute on function public.admin_follow_up_finding(uuid, text) to authenticated;

-- What the season's committee report adds to the register, by round.
create or replace function public.admin_selection_season_outcomes(p_season integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() or not public.selection_assessments_on() then
    raise exception 'Only admins can see the season’s selection report';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'round_id', r.id,
      -- Told in writing: feedback, or parts of a summary, shared and not taken back.
      'told', (
        select count(*)::int from public.selection_round_people(r.id) m
        where exists (
          select 1 from public.assessment_feedback f
          where f.round_id = r.id and f.athlete_id = m.profile_id and f.shared_at is not null
        ) or exists (
          select 1 from public.assessment_releases x
          where x.round_id = r.id and x.athlete_id = m.profile_id and x.released_at is not null
        )
      ),
      'findings', coalesce((
        select jsonb_agg(jsonb_build_object(
          'auditor_name', coalesce(public.member_display_name(f.auditor_id), f.auditor_name),
          'finding', f.finding, 'note', f.note, 'signed_at', f.signed_at,
          'followed_up_at', f.followed_up_at,
          'followed_up_by_name', coalesce(public.member_display_name(f.followed_up_by), f.followed_up_by_name),
          'follow_up_note', f.follow_up_note
        ) order by f.signed_at)
        from public.selection_round_findings f where f.round_id = r.id and f.replaced_at is null
      ), '[]'::jsonb),
      'proposals', coalesce((
        select jsonb_agg(jsonb_build_object(
          'team_name', coalesce(t.name, p.team_name), 'kind', coalesce(t.kind::text, 'team'), 'status', p.status,
          'places', (select count(*)::int from public.team_proposal_places x where x.proposal_id = p.id),
          'sent_by_name', coalesce(public.member_display_name(p.sent_by), p.sent_by_name), 'sent_at', p.sent_at,
          'answered_by_name', coalesce(public.member_display_name(p.answered_by), p.answered_by_name),
          'answered_at', p.answered_at, 'changed', p.changed
        ) order by p.sent_at)
        from public.team_proposals p
        left join public.teams t on t.id = p.team_id
        where p.round_id = r.id and p.status in ('sent', 'confirmed')
      ), '[]'::jsonb)
    ))
    from public.selection_rounds r where r.season = p_season
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.admin_selection_season_outcomes(integer) from public, anon;
grant execute on function public.admin_selection_season_outcomes(integer) to authenticated;

-- ---------------------------------------------------------------------------
-- To-dos
-- ---------------------------------------------------------------------------

create or replace function public.my_selection_todos()
 RETURNS TABLE(kind text, round_id uuid, round_name text, milestone_id uuid, title text, due_on date, athletes integer, for_admin boolean, team_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
  with rounds as (
    select r.id, r.name, r.starts_on, r.ends_on, r.team_id,
      public.on_selection_panel(r.id) as on_panel,
      (public.is_admin() and public.selection_assessments_on()) as is_admin
    from public.selection_rounds r
    where r.closed_at is null
  )
  select 'date', r.id, r.name, m.id, m.title, m.due_on, null::int, not r.on_panel, null::uuid
  from rounds r
  join public.selection_round_milestones m on m.round_id = r.id
  where (r.on_panel or r.is_admin)
    and m.removed_at is null and m.done_at is null
    and m.due_on <= public.club_today() + 7
  union all
  select 'thin', r.id, r.name, null::uuid, null::text, r.ends_on, t.athletes, false, null::uuid
  from rounds r
  cross join lateral (
    select count(*)::int as athletes
    from public.selection_round_people(r.id) a
    where a.left_on is null and public.can_assess_athlete(r.id, a.profile_id)
      and not exists (
        select 1 from public.assessment_observations o
        where o.round_id = r.id and o.athlete_id = a.profile_id
      )
  ) t
  where r.on_panel
    and public.club_today() between greatest(r.starts_on, r.ends_on - 14) and r.ends_on
    and t.athletes > 0
  union all
  select 'summaries', r.id, r.name, null::uuid, null::text, r.ends_on, u.athletes, false, null::uuid
  from rounds r
  cross join lateral (
    select count(*)::int as athletes
    from public.selection_round_people(r.id) a
    where public.can_assess_athlete(r.id, a.profile_id)
      -- Someone who left is asked about only if they were written about.
      and (a.left_on is null or exists (
        select 1 from public.assessment_observations o
        where o.round_id = r.id and o.athlete_id = a.profile_id
      ))
      and not exists (
        select 1 from public.assessment_summaries s
        where s.round_id = r.id and s.athlete_id = a.profile_id
          and s.author_id = auth.uid() and s.signed_at is not null
      )
  ) u
  where r.on_panel
    and public.club_today() >= r.ends_on - 7
    and u.athletes > 0
  union all
  -- A team, or a squad after its cut, that a head coach proposed, waiting for an admin.
  select case when t.kind = 'squad' then 'proposal_cut' else 'proposal' end, p.round_id, r.name, p.id, coalesce(t.name, p.team_name),
    (p.sent_at at time zone public.club_timezone())::date, null::int, true, p.team_id
  from public.team_proposals p
  join public.selection_rounds r on r.id = p.round_id
  join public.teams t on t.id = p.team_id
  where p.status = 'sent' and not t.archived
    and public.is_admin() and public.selection_assessments_on()
  union all
  -- One an admin sent back, until its head coach sends that team again.
  select 'proposal_back', p.round_id, r.name, p.id, coalesce(t.name, p.team_name),
    (p.answered_at at time zone public.club_timezone())::date, null::int, false, p.team_id
  from public.team_proposals p
  join rounds r on r.id = p.round_id
  join public.teams t on t.id = p.team_id
  where p.status = 'sent_back' and not t.archived and p.sent_by = auth.uid()
    and public.leads_selection_round(p.round_id)
    and not exists (
      select 1 from public.team_proposals n where n.team_id = p.team_id and n.sent_at > p.sent_at
    )
  union all
  -- A round its auditor hasn't signed off, once its days are over. One that
  -- ended long ago is left alone.
  select 'audit_sign', r.id, r.name, null::uuid, null::text, r.ends_on, null::int, false, null::uuid
  from public.selection_rounds r
  where (r.ends_on < public.club_today() or r.closed_at is not null)
    and r.ends_on >= public.club_today() - 60
    and public.audits_selection_round(r.id)
    and not exists (
      select 1 from public.selection_round_findings f
      where f.round_id = r.id and f.auditor_id = auth.uid() and f.replaced_at is null
    )
  union all
  -- Something an auditor asked the club to follow up, until an admin says it was.
  select 'audit_follow_up', r.id, r.name, f.id, null::text, public.club_day(f.signed_at), null::int, true, null::uuid
  from public.selection_round_findings f
  join public.selection_rounds r on r.id = f.round_id
  where f.finding = 'follow_up' and f.replaced_at is null and f.followed_up_at is null
    and public.is_admin() and public.selection_assessments_on()
  order by 6, 3;
$$;
revoke execute on function public.my_selection_todos() from public, anon;
grant execute on function public.my_selection_todos() to authenticated;

create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
begin
  return query select * from public.member_todos_before_team_proposals(p_profile_id, p_now);

  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  if public.is_approved() then
    for r in select * from public.my_selection_todos() t where t.kind in ('proposal', 'proposal_cut', 'proposal_back', 'audit_sign', 'audit_follow_up') loop
      if r.kind = 'proposal' then
        todo_key := 'team-proposal:' || r.milestone_id;
        title := 'Check a proposed team: ' || r.title;
        detail := 'The head coach sent it. It goes live when you confirm it';
        href := '/admin/team/' || r.team_id;
      elsif r.kind = 'proposal_cut' then
        todo_key := 'squad-proposal:' || r.milestone_id;
        title := 'Check who stays in ' || r.title;
        detail := 'The head coach sent it. Nobody leaves until you confirm it';
        href := '/admin/cut/' || r.team_id;
      elsif r.kind = 'audit_sign' then
        todo_key := 'selection-sign-off:' || r.round_id;
        title := 'Sign off your audit: ' || r.round_name;
        detail := 'The round has finished. Say whether you have any concerns';
        href := '/audits/round?id=' || r.round_id || '&tab=sign';
      elsif r.kind = 'audit_follow_up' then
        todo_key := 'selection-follow-up:' || r.milestone_id;
        title := 'An auditor raised something: ' || r.round_name;
        detail := 'Read it, then say how it was followed up';
        href := '/admin/assessments/round?id=' || r.round_id || '&tab=auditors';
      else
        todo_key := 'team-proposal-back:' || r.milestone_id;
        title := 'What you proposed came back: ' || r.title;
        detail := 'Talk to the admin, then send it again';
        href := '/assessments/propose?round=' || r.round_id || '&team=' || r.team_id;
      end if;
      return next;
    end loop;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;
revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

commit;
