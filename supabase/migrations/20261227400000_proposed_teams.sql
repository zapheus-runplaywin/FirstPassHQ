-- Selections, items 13 and 14 of the usability review (Matt, 27 December 2026:
-- "All 14 changes").
--
-- 1. What everyone signed: a selector reads, for each athlete they have signed
--    a summary of, who else signed and what they recommended. By name, with no
--    totals, scores or ranking, and nothing about an athlete they haven't
--    signed (SEL-26).
-- 2. A proposed team: the head coach of the round's squad or team sends an
--    admin the places they propose, names and places only. Nothing changes and
--    nobody is told until an admin confirms the team (SEL-27).
--
-- Additive: two new tables and new functions. my_selection_todos is made again
-- with one more column (the team), which apps already out ignore.

begin;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.team_proposals (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.selection_rounds (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  team_name text not null,
  status text not null default 'sent'
    check (status in ('sent', 'replaced', 'taken_back', 'sent_back', 'confirmed')),
  sent_by uuid references public.profiles (id) on delete set null,
  sent_by_name text not null,
  sent_at timestamptz not null default clock_timestamp(),
  answered_by uuid references public.profiles (id) on delete set null,
  answered_by_name text,
  answered_at timestamptz,
  -- Whether the admin changed any athlete's place before confirming.
  changed boolean not null default false
);
-- One waiting for each team.
create unique index if not exists team_proposals_waiting on public.team_proposals (team_id) where status = 'sent';
create index if not exists team_proposals_round on public.team_proposals (round_id);

create table if not exists public.team_proposal_places (
  proposal_id uuid not null references public.team_proposals (id) on delete cascade,
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  selection public.team_selection not null,
  primary key (proposal_id, athlete_id)
);
create index if not exists team_proposal_places_athlete on public.team_proposal_places (athlete_id);

alter table public.team_proposals enable row level security;
alter table public.team_proposal_places enable row level security;
-- Shut to AI assistants, like every table (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.team_proposals;
create policy "no AI assistant sign-ins" on public.team_proposals
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
drop policy if exists "no AI assistant sign-ins" on public.team_proposal_places;
create policy "no AI assistant sign-ins" on public.team_proposal_places
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
-- Reached only through the functions below.
revoke all on table public.team_proposals from public, anon, authenticated;
revoke all on table public.team_proposal_places from public, anon, authenticated;
grant all on table public.team_proposals to service_role;
grant all on table public.team_proposal_places to service_role;

-- ---------------------------------------------------------------------------
-- 2. What everyone signed
-- ---------------------------------------------------------------------------

create or replace function public.selection_round_signed(p_round_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
begin
  if not public.on_selection_panel(p_round_id) then
    raise exception 'You are not one of this round’s selectors';
  end if;
  -- Only athletes the member has signed for, so each view stays independent.
  select coalesce(array_agg(s.athlete_id), '{}') into v_ids
  from public.assessment_summaries s
  where s.round_id = p_round_id and s.author_id = auth.uid() and s.signed_at is not null
    and public.can_assess_athlete(p_round_id, s.athlete_id);

  perform public.write_record_access(a, 'assessment', p_round_id) from unnest(v_ids) a;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'athlete_id', a.id,
      'name', public.member_display_name(a.id),
      'signed', (
        select jsonb_agg(jsonb_build_object(
          'name', coalesce(public.member_display_name(s.author_id), s.author_name),
          'mine', s.author_id is not distinct from auth.uid(),
          'recommendation', s.recommendation
        ) order by s.author_id is distinct from auth.uid(),
          lower(coalesce(public.member_display_name(s.author_id), s.author_name)))
        from public.assessment_summaries s
        where s.round_id = p_round_id and s.athlete_id = a.id and s.signed_at is not null
      )
    ) order by lower(public.member_display_name(a.id)))
    from unnest(v_ids) a(id)
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.selection_round_signed(uuid) from public, anon;
grant execute on function public.selection_round_signed(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. The head coach's side
-- ---------------------------------------------------------------------------

-- The teams a round's head coach can propose, each with the last thing sent.
create or replace function public.selection_round_proposals(p_round_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.leads_selection_round(p_round_id) then
    raise exception 'Only the head coach can propose a team';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'team_id', t.id,
      'team_name', t.name,
      'proposal', (
        select jsonb_build_object(
          'id', p.id,
          'status', p.status,
          'sent_by_name', coalesce(public.member_display_name(p.sent_by), p.sent_by_name),
          'sent_at', p.sent_at,
          'answered_by_name', coalesce(public.member_display_name(p.answered_by), p.answered_by_name),
          'answered_at', p.answered_at,
          -- An athlete the member can't assess (their own child) is left out.
          'places', coalesce((
            select jsonb_agg(jsonb_build_object('athlete_id', x.athlete_id, 'selection', x.selection))
            from public.team_proposal_places x
            where x.proposal_id = p.id and public.can_assess_athlete(p_round_id, x.athlete_id)
          ), '[]'::jsonb)
        )
        from public.team_proposals p
        where p.team_id = t.id and p.round_id = p_round_id
        order by p.sent_at desc limit 1
      )
    ) order by lower(t.name))
    from public.selection_rounds r
    join public.teams t on t.kind = 'team' and not t.archived and (t.id = r.team_id or t.squad_id = r.team_id)
    where r.id = p_round_id
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.selection_round_proposals(uuid) from public, anon;
grant execute on function public.selection_round_proposals(uuid) to authenticated;

-- Sends an admin the places proposed for a team, in place of any still waiting.
create or replace function public.propose_team(p_round_id uuid, p_team_id uuid, p_places jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round public.selection_rounds;
  v_team public.teams;
  v_id uuid;
begin
  if not public.leads_selection_round(p_round_id) then
    raise exception 'Only the head coach can propose a team';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id;
  if v_round.closed_at is not null then
    raise exception 'This round is closed. An admin can open it again.';
  end if;
  -- Locked, so two sent at once leave one waiting.
  select * into v_team from public.teams t where t.id = p_team_id for update;
  if v_team.id is null or v_team.kind <> 'team' or v_team.archived
     or not (v_team.id = v_round.team_id or v_team.squad_id is not distinct from v_round.team_id) then
    raise exception 'This team is not part of the round’s squad';
  end if;
  if p_places is null or jsonb_typeof(p_places) <> 'array' or jsonb_array_length(p_places) = 0 then
    raise exception 'Choose at least one athlete';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_places) x
    where coalesce(x ->> 'selection', '') not in ('touring', 'training_partner')
  ) then
    raise exception 'Choose Final team or Training partner for each athlete';
  end if;
  if (select count(*) <> count(distinct x ->> 'athlete_id') from jsonb_array_elements(p_places) x) then
    raise exception 'An athlete can have one place in a team';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_places) x
    where not public.can_assess_athlete(p_round_id, (x ->> 'athlete_id')::uuid)
  ) then
    raise exception 'You can only propose athletes you can assess in this round';
  end if;

  update public.team_proposals p set status = 'replaced', answered_at = now()
  where p.team_id = p_team_id and p.status = 'sent';
  insert into public.team_proposals (round_id, team_id, team_name, sent_by, sent_by_name)
  values (p_round_id, p_team_id, v_team.name, auth.uid(), coalesce(public.member_display_name(auth.uid()), 'Head coach'))
  returning id into v_id;
  insert into public.team_proposal_places (proposal_id, athlete_id, selection)
  select v_id, (x ->> 'athlete_id')::uuid, (x ->> 'selection')::public.team_selection
  from jsonb_array_elements(p_places) x;
  return v_id;
end;
$$;
revoke execute on function public.propose_team(uuid, uuid, jsonb) from public, anon;
grant execute on function public.propose_team(uuid, uuid, jsonb) to authenticated;

-- Takes back a proposal no admin has answered yet.
create or replace function public.take_back_team_proposal(p_proposal_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round uuid := (select p.round_id from public.team_proposals p where p.id = p_proposal_id);
begin
  if v_round is null or not public.leads_selection_round(v_round) then
    raise exception 'Only the head coach can take a proposed team back';
  end if;
  update public.team_proposals p set status = 'taken_back', answered_at = now()
  where p.id = p_proposal_id and p.status = 'sent';
  if not found then
    raise exception 'An admin has already answered this proposed team';
  end if;
end;
$$;
revoke execute on function public.take_back_team_proposal(uuid) from public, anon;
grant execute on function public.take_back_team_proposal(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. The admin's side
-- ---------------------------------------------------------------------------

-- The proposal waiting for a team: names and places, never a reason. Athletes
-- the head coach is a parent of are named apart, because their coach doesn't
-- propose a place for them and the admin decides it.
create or replace function public.admin_team_proposal(p_team_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can see a proposed team';
  end if;
  if not public.selection_assessments_on() then
    return null;
  end if;
  return (
    select jsonb_build_object(
      'id', p.id,
      'round_name', r.name,
      'sent_by_name', coalesce(public.member_display_name(p.sent_by), p.sent_by_name),
      'sent_at', p.sent_at,
      'places', coalesce((
        select jsonb_agg(jsonb_build_object('athlete_id', x.athlete_id, 'selection', x.selection)
          order by x.selection, lower(public.member_display_name(x.athlete_id)))
        from public.team_proposal_places x where x.proposal_id = p.id
      ), '[]'::jsonb),
      'left_to_you', coalesce((
        select jsonb_agg(jsonb_build_object('id', m.profile_id, 'name', public.member_display_name(m.profile_id)) order by lower(public.member_display_name(m.profile_id)))
        from public.team_members m
        where m.team_id = r.team_id and m.team_role = 'athlete'
          and (m.profile_id = p.sent_by or exists (
            select 1 from public.guardianships g where g.guardian_id = p.sent_by and g.athlete_id = m.profile_id
          ))
      ), '[]'::jsonb)
    )
    from public.team_proposals p
    join public.selection_rounds r on r.id = p.round_id
    where p.team_id = p_team_id and p.status = 'sent'
  );
end;
$$;
revoke execute on function public.admin_team_proposal(uuid) from public, anon;
grant execute on function public.admin_team_proposal(uuid) to authenticated;

-- Names the team and answers the proposal together, or neither.
create or replace function public.admin_confirm_team_proposal(p_proposal_id uuid, p_members jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_team uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can name teams';
  end if;
  select p.team_id into v_team from public.team_proposals p
  where p.id = p_proposal_id and p.status = 'sent' for update;
  if v_team is null then
    raise exception 'This proposed team was changed or taken back. Open the team again.';
  end if;
  perform public.admin_set_team_members(v_team, p_members);
  update public.team_proposals p
  set status = 'confirmed', answered_by = auth.uid(),
    answered_by_name = public.member_display_name(auth.uid()), answered_at = now(),
    changed = exists (
      (select x.athlete_id, x.selection from public.team_proposal_places x where x.proposal_id = p.id
       except
       select m.profile_id, m.selection from public.team_members m
       where m.team_id = v_team and m.team_role = 'athlete')
      union all
      (select m.profile_id, m.selection from public.team_members m
       where m.team_id = v_team and m.team_role = 'athlete' and m.temporary_place_id is null
       except
       select x.athlete_id, x.selection from public.team_proposal_places x where x.proposal_id = p.id)
    )
  where p.id = p_proposal_id;
end;
$$;
revoke execute on function public.admin_confirm_team_proposal(uuid, jsonb) from public, anon;
grant execute on function public.admin_confirm_team_proposal(uuid, jsonb) to authenticated;

create or replace function public.admin_send_back_team_proposal(p_proposal_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can send a proposed team back';
  end if;
  update public.team_proposals p
  set status = 'sent_back', answered_by = auth.uid(),
    answered_by_name = public.member_display_name(auth.uid()), answered_at = now()
  where p.id = p_proposal_id and p.status = 'sent';
  if not found then
    raise exception 'This proposed team was changed or taken back. Open the team again.';
  end if;
end;
$$;
revoke execute on function public.admin_send_back_team_proposal(uuid) from public, anon;
grant execute on function public.admin_send_back_team_proposal(uuid) to authenticated;

-- A round a team was proposed from has a record to keep, so it is closed, not
-- deleted (SEL-13).
create or replace function public.selection_round_has_assessments(p_round_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.assessment_observations o where o.round_id = p_round_id)
    or exists (select 1 from public.assessment_summaries s where s.round_id = p_round_id)
    or exists (select 1 from public.assessment_feedback f where f.round_id = p_round_id)
    or exists (select 1 from public.assessment_releases x where x.round_id = p_round_id)
    or exists (select 1 from public.team_proposals p where p.round_id = p_round_id);
$$;
revoke execute on function public.selection_round_has_assessments(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. To-dos: a proposed team for admins, one sent back for the head coach
-- ---------------------------------------------------------------------------

drop function if exists public.my_selection_todos();
create or replace function public.my_selection_todos()
returns table (
  kind text,
  round_id uuid,
  round_name text,
  milestone_id uuid,
  title text,
  due_on date,
  athletes integer,
  for_admin boolean,
  team_id uuid
)
language sql
stable
security definer
set search_path = ''
as $$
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
    from public.team_members a
    where a.team_id = r.team_id and a.team_role = 'athlete'
      and public.can_assess_athlete(r.id, a.profile_id)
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
    from public.team_members a
    where a.team_id = r.team_id and a.team_role = 'athlete'
      and public.can_assess_athlete(r.id, a.profile_id)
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
  -- A team a head coach proposed, waiting for an admin.
  select 'proposal', p.round_id, r.name, p.id, coalesce(t.name, p.team_name),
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
  order by 6, 3;
$$;
revoke execute on function public.my_selection_todos() from public, anon;
grant execute on function public.my_selection_todos() to authenticated;

-- The same two for to-do notifications.
do $do$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'member_todos_before_team_proposals'
  ) then
    alter function public.member_todos(uuid, timestamptz) rename to member_todos_before_team_proposals;
  end if;
end;
$do$;
revoke execute on function public.member_todos_before_team_proposals(uuid, timestamptz) from public, anon, authenticated;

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
    for r in select * from public.my_selection_todos() t where t.kind in ('proposal', 'proposal_back') loop
      if r.kind = 'proposal' then
        todo_key := 'team-proposal:' || r.milestone_id;
        title := 'Check a proposed team: ' || r.title;
        detail := 'The head coach sent it. It goes live when you confirm it';
        href := '/admin/team/' || r.team_id;
      else
        todo_key := 'team-proposal-back:' || r.milestone_id;
        title := 'Your proposed team came back: ' || r.title;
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
