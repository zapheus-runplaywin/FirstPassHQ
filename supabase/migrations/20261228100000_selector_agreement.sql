-- Selections: the selectors say whether they agree with a proposed squad or
-- team, and the auditor compares it, and what the head coach told each
-- athlete, with what every selector signed (Matt, 28 December 2026: "Both").
--
-- 1. Once a head coach proposes a squad or team, each other selector who has
--    signed for every athlete sees it and says Agree, or Don't agree with a
--    reason. It never stops an admin confirming it. The head coach and the
--    round's auditors read who said what; an admin and the committee get
--    counts (SEL-33).
-- 2. The round's auditors see each proposal, each athlete's place beside what
--    every selector recommended, and the places an admin confirmed. Their
--    sign-off says whether the feedback and the team fit what was signed
--    (SEL-34, SEL-31).
-- 3. An admin is told before they confirm when no auditor has signed the round
--    off since it was proposed, and can still confirm it. The committee's
--    report says so (SEL-35). An auditor can sign once something is proposed,
--    before the round's last day too.
-- 4. Where no other selector agrees with the head coach about an athlete, in
--    either direction, the head coach says why when they propose the squad or
--    team, and the auditor is shown each one. It is never called bias and
--    never stops anything; the committee gets how many (Matt, 29 December
--    2026, SEL-36).
--
-- Additive: three new tables, three new columns and new functions. No row is
-- changed or removed. sign_off_selection_round is made again with two more
-- optional answers, and propose_team with the reasons, so an app already out
-- still does both.

begin;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

-- Proposals sent before this one weren't put to the selectors.
alter table public.team_proposals add column if not exists asks_selectors boolean not null default false;
alter table public.team_proposals alter column asks_selectors set default true;

create table if not exists public.team_proposal_answers (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.team_proposals (id) on delete cascade,
  selector_id uuid references public.profiles (id) on delete set null,
  selector_name text not null,
  agrees boolean not null,
  reason text check (length(reason) <= 500),
  answered_at timestamptz not null default clock_timestamp(),
  -- When the selector answered again: the newer one counts and this one is kept.
  replaced_at timestamptz,
  check (agrees or reason is not null)
);
create unique index if not exists team_proposal_answers_one_now
  on public.team_proposal_answers (proposal_id, selector_id) where replaced_at is null;
create index if not exists team_proposal_answers_selector on public.team_proposal_answers (selector_id);

-- The places as the admin confirmed them, kept because the team changes later.
create table if not exists public.team_proposal_confirmed_places (
  proposal_id uuid not null references public.team_proposals (id) on delete cascade,
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  selection public.team_selection not null,
  primary key (proposal_id, athlete_id)
);
create index if not exists team_proposal_confirmed_places_athlete on public.team_proposal_confirmed_places (athlete_id);

-- Why the head coach decided something no other selector recommended. Kept
-- apart from the places, because someone left out has none.
create table if not exists public.team_proposal_reasons (
  proposal_id uuid not null references public.team_proposals (id) on delete cascade,
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (length(reason) between 1 and 500),
  primary key (proposal_id, athlete_id)
);
create index if not exists team_proposal_reasons_athlete on public.team_proposal_reasons (athlete_id);

alter table public.selection_round_findings add column if not exists feedback_fits boolean;
alter table public.selection_round_findings add column if not exists team_fits boolean;

alter table public.team_proposal_answers enable row level security;
alter table public.team_proposal_confirmed_places enable row level security;
alter table public.team_proposal_reasons enable row level security;
-- Shut to AI assistants, like every table (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.team_proposal_answers;
create policy "no AI assistant sign-ins" on public.team_proposal_answers
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
drop policy if exists "no AI assistant sign-ins" on public.team_proposal_confirmed_places;
create policy "no AI assistant sign-ins" on public.team_proposal_confirmed_places
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
drop policy if exists "no AI assistant sign-ins" on public.team_proposal_reasons;
create policy "no AI assistant sign-ins" on public.team_proposal_reasons
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
-- Reached only through the functions below.
revoke all on table public.team_proposal_reasons from public, anon, authenticated;
grant all on table public.team_proposal_reasons to service_role;
revoke all on table public.team_proposal_answers from public, anon, authenticated;
revoke all on table public.team_proposal_confirmed_places from public, anon, authenticated;
grant all on table public.team_proposal_answers to service_role;
grant all on table public.team_proposal_confirmed_places to service_role;

-- Runs after the team or squad has been saved, in the same step that confirms it.
create or replace function public.keep_confirmed_places()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.team_proposal_confirmed_places (proposal_id, athlete_id, selection)
  select new.id, m.profile_id, coalesce(m.selection, 'touring'::public.team_selection)
  from public.team_members m
  where m.team_id = new.team_id and m.team_role = 'athlete' and m.temporary_place_id is null
  on conflict do nothing;
  return null;
end;
$$;
revoke execute on function public.keep_confirmed_places() from public, anon, authenticated;
drop trigger if exists keep_confirmed_places on public.team_proposals;
create trigger keep_confirmed_places
  after update of status on public.team_proposals
  for each row when (new.status = 'confirmed' and old.status is distinct from 'confirmed')
  execute function public.keep_confirmed_places();

-- Where the audit of a proposal stands: only a sign-off made since it was sent
-- counts, because it has to cover who was picked. One signed by an auditor
-- since taken off still counts.
create or replace function public.team_proposal_audit(p_proposal_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'auditors', (
      select count(*)::int from public.selection_round_auditors a where a.round_id = p.round_id and a.removed_at is null
    ),
    'signed', count(f.id)::int,
    'raised', (count(f.id) filter (where f.finding = 'follow_up' and f.followed_up_at is null))::int
  )
  from public.team_proposals p
  left join public.selection_round_findings f
    on f.round_id = p.round_id and f.replaced_at is null and f.signed_at >= p.sent_at
  where p.id = p_proposal_id
  group by p.id, p.round_id;
$$;
revoke execute on function public.team_proposal_audit(uuid) from public, anon, authenticated;

-- Whether an auditor had signed the round off between a proposal being sent
-- and confirmed, or null when it isn't confirmed or is from before this.
create or replace function public.team_proposal_audited_first(p_proposal_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.selection_round_findings f
    where f.round_id = p.round_id and f.signed_at between p.sent_at and p.answered_at
  )
  from public.team_proposals p
  where p.id = p_proposal_id and p.status = 'confirmed' and p.asks_selectors;
$$;
revoke execute on function public.team_proposal_audited_first(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Who agrees
-- ---------------------------------------------------------------------------

-- Every selector a proposal was put to: those on the panel while it waited,
-- and anyone who answered, even if they were taken off since. The head coach
-- who sent it agrees by sending it.
create or replace function public.team_proposal_selectors(p_proposal_id uuid)
returns table (name text, proposed boolean, agrees boolean, reason text, answered_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with p as (select * from public.team_proposals x where x.id = p_proposal_id),
  answers as (
    select a.* from public.team_proposal_answers a
    where a.proposal_id = p_proposal_id and a.replaced_at is null
  )
  select coalesce(public.member_display_name(p.sent_by), p.sent_by_name), true, true, null::text, p.sent_at
  from p
  union all
  select coalesce(public.member_display_name(a.selector_id), a.selector_name), false, a.agrees, a.reason, a.answered_at
  from answers a
  union all
  select distinct coalesce(public.member_display_name(m.profile_id), m.profile_name), false, null::boolean, null::text, null::timestamptz
  from p
  join public.selection_round_panel m on m.round_id = p.round_id
  where m.profile_id is not null
    and m.profile_id is distinct from p.sent_by
    and m.added_at <= coalesce(p.answered_at, now())
    and (m.removed_at is null or m.removed_at > p.answered_at)
    and not exists (select 1 from answers a where a.selector_id = m.profile_id);
$$;
revoke execute on function public.team_proposal_selectors(uuid) from public, anon, authenticated;

-- The same in counts, or null for a proposal the selectors weren't asked about.
create or replace function public.team_proposal_agreement(p_proposal_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'agreed', count(*) filter (where s.agrees),
    'disagreed', count(*) filter (where not s.agrees),
    'waiting', count(*) filter (where s.agrees is null))
  from public.team_proposal_selectors(p_proposal_id) s
  where exists (select 1 from public.team_proposals p where p.id = p_proposal_id and p.asks_selectors)
  having count(*) > 0;
$$;
revoke execute on function public.team_proposal_agreement(uuid) from public, anon, authenticated;

-- Each selector's answer by name. A reason that names the reader's own child
-- is held back, because a parent never reads their child's assessment.
create or replace function public.team_proposal_named_answers(p_proposal_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'name', s.name, 'proposed', s.proposed, 'agrees', s.agrees, 'answered_at', s.answered_at,
    'reason', case when h.hidden then null else s.reason end,
    'reason_hidden', h.hidden
  ) order by s.proposed desc, lower(s.name)), '[]'::jsonb)
  from public.team_proposal_selectors(p_proposal_id) s
  cross join lateral (
    select s.reason is not null and exists (
      select 1
      from public.guardianships g
      join public.profiles c on c.id = g.athlete_id
      cross join lateral (values (public.display_name(c)), (c.full_name)) n(name)
      where g.guardian_id = auth.uid() and length(trim(n.name)) > 3
        and position(lower(trim(n.name)) in lower(s.reason)) > 0
    ) as hidden
  ) h
  where exists (select 1 from public.team_proposals p where p.id = p_proposal_id and p.asks_selectors);
$$;
revoke execute on function public.team_proposal_named_answers(uuid) from public, anon, authenticated;

-- Where a proposal's answers stand: by name and with reasons for the round's
-- head coach and auditors, in counts for an admin.
create or replace function public.team_proposal_answers_for(p_proposal_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_round uuid := (select p.round_id from public.team_proposals p where p.id = p_proposal_id);
  v_named boolean;
begin
  v_named := v_round is not null
    and (public.leads_selection_round(v_round) or public.audits_selection_round(v_round));
  if v_round is null or not (v_named or (public.is_admin() and public.selection_assessments_on())) then
    raise exception 'Only the head coach, the round’s auditors and admins can see who agrees';
  end if;
  return jsonb_build_object(
    'agreement', public.team_proposal_agreement(p_proposal_id),
    'selectors', case when v_named then public.team_proposal_named_answers(p_proposal_id) end,
    -- What an auditor raised is for the admins (SEL-31), so a head coach isn't told.
    'audit', case when public.is_admin() then public.team_proposal_audit(p_proposal_id) end);
end;
$$;
revoke execute on function public.team_proposal_answers_for(uuid) from public, anon;
grant execute on function public.team_proposal_answers_for(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. The selector's side
-- ---------------------------------------------------------------------------

-- Athletes still in a round that the member can assess and hasn't signed for.
-- Until there are none they aren't shown a proposed team, so each view stays
-- independent (SEL-6).
create or replace function public.selection_left_to_sign(p_round_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int
  from public.selection_round_people(p_round_id) a
  where a.left_on is null and public.can_assess_athlete(p_round_id, a.profile_id)
    and not exists (
      select 1 from public.assessment_summaries s
      where s.round_id = p_round_id and s.athlete_id = a.profile_id
        and s.author_id = auth.uid() and s.signed_at is not null
    );
$$;
revoke execute on function public.selection_left_to_sign(uuid) from public, anon, authenticated;

-- What a head coach proposed from a round, for its selectors: the last one for
-- each squad or team that is waiting or confirmed. The member's own child is
-- in none of it, and `hidden` says only that they are in the round.
create or replace function public.selector_round_proposals(p_round_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_left integer;
begin
  if not public.on_selection_panel(p_round_id) then
    raise exception 'You are not one of this round’s selectors';
  end if;
  v_left := public.selection_left_to_sign(p_round_id);
  if v_left = 0 and exists (
    select 1 from public.team_proposals p where p.round_id = p_round_id and p.status in ('sent', 'confirmed')
  ) then
    perform public.write_record_access(m.profile_id, 'assessment', p_round_id)
    from public.selection_round_people(p_round_id) m
    where public.can_assess_athlete(p_round_id, m.profile_id);
  end if;
  return jsonb_build_object(
    'left_to_sign', v_left,
    'hidden', (
      select count(*)::int from public.selection_round_people(p_round_id) m
      where not public.can_assess_athlete(p_round_id, m.profile_id)
    ),
    'proposals', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'team_id', p.team_id,
        'team_name', coalesce(t.name, p.team_name),
        'kind', t.kind,
        'status', p.status,
        'sent_by_name', coalesce(public.member_display_name(p.sent_by), p.sent_by_name),
        'sent_by_me', p.sent_by is not distinct from auth.uid(),
        'sent_at', p.sent_at,
        'answered_at', p.answered_at,
        'changed', p.changed,
        'my_answer', (
          select jsonb_build_object('agrees', a.agrees, 'reason', a.reason, 'answered_at', a.answered_at)
          from public.team_proposal_answers a
          where a.proposal_id = p.id and a.selector_id = auth.uid() and a.replaced_at is null
        ),
        -- Everyone who was in the round when it was sent, with a place or none.
        'athletes', case when v_left > 0 then '[]'::jsonb else coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', m.profile_id,
            'name', public.member_display_name(m.profile_id),
            'place', x.selection,
            -- The head coach's own child: an admin decides their place.
            'left_to_admin', m.profile_id is not distinct from p.sent_by or exists (
              select 1 from public.guardianships g where g.guardian_id = p.sent_by and g.athlete_id = m.profile_id
            )
          ) order by lower(public.member_display_name(m.profile_id)))
          from public.selection_round_people(p_round_id) m
          left join public.team_proposal_places x on x.proposal_id = p.id and x.athlete_id = m.profile_id
          where public.can_assess_athlete(p_round_id, m.profile_id)
            and (m.left_on is null or m.left_on >= public.club_day(p.sent_at))
        ), '[]'::jsonb) end
      ) order by t.kind = 'team', lower(coalesce(t.name, p.team_name)))
      from public.team_proposals p
      join public.teams t on t.id = p.team_id
      where p.round_id = p_round_id and p.asks_selectors and p.status in ('sent', 'confirmed')
        and not exists (
          select 1 from public.team_proposals n
          where n.team_id = p.team_id and n.round_id = p.round_id and n.sent_at > p.sent_at
            and n.status in ('sent', 'confirmed')
        )
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.selector_round_proposals(uuid) from public, anon;
grant execute on function public.selector_round_proposals(uuid) to authenticated;

-- A selector says whether they agree. They can answer again until an admin
-- confirms it or sends it back; each answer is kept.
create or replace function public.answer_team_proposal(p_proposal_id uuid, p_agrees boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_proposal public.team_proposals;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  -- Locked, so an answer and an admin confirming it come one after the other.
  select * into v_proposal from public.team_proposals p where p.id = p_proposal_id for update;
  if v_proposal.id is null or not public.on_selection_panel(v_proposal.round_id) then
    raise exception 'You are not one of this round’s selectors';
  end if;
  if v_proposal.sent_by is not distinct from auth.uid() then
    raise exception 'You proposed this, so the other selectors answer';
  end if;
  if v_proposal.status <> 'sent' then
    raise exception 'This was changed or already answered. Open it again.';
  end if;
  if public.selection_left_to_sign(v_proposal.round_id) > 0 then
    raise exception 'Sign your summary for every athlete first';
  end if;
  if p_agrees is null then
    raise exception 'Choose Agree or Don’t agree';
  end if;
  if not p_agrees and v_reason is null then
    raise exception 'Say why you don’t agree';
  end if;
  if length(coalesce(v_reason, '')) > 500 then
    raise exception 'Keep the reason to 500 characters';
  end if;
  update public.team_proposal_answers a set replaced_at = now()
  where a.proposal_id = p_proposal_id and a.selector_id = auth.uid() and a.replaced_at is null;
  insert into public.team_proposal_answers (proposal_id, selector_id, selector_name, agrees, reason)
  values (p_proposal_id, auth.uid(), coalesce(public.member_display_name(auth.uid()), 'Selector'), p_agrees,
    case when p_agrees then null else v_reason end);
end;
$$;
revoke execute on function public.answer_team_proposal(uuid, boolean, text) from public, anon;
grant execute on function public.answer_team_proposal(uuid, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3a. Where no other selector agrees with the head coach (SEL-36)
-- ---------------------------------------------------------------------------

-- The place a recommendation means, for the recommendations every club starts
-- with. A club's own words mean no place HQ can know: null, and they are
-- compared with what the head coach signed instead.
create or replace function public.recommended_place(p_recommendation text, p_kind text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when lower(btrim(p_recommendation)) = 'final team' then 'touring'
    when lower(btrim(p_recommendation)) = 'training partner' then case p_kind when 'squad' then 'touring' else 'training_partner' end
    when lower(btrim(p_recommendation)) like 'not selected%' then 'out'
  end;
$$;
revoke execute on function public.recommended_place(text, text) from public, anon, authenticated;

-- Whether every team of the round has been proposed: until then, someone in
-- none of them may be meant for the next one.
create or replace function public.round_teams_all_proposed(p_round_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.selection_rounds r
    join public.teams t on not t.archived and t.kind::text = 'team' and (t.id = r.team_id or t.squad_id = r.team_id)
    where r.id = p_round_id and not exists (
      select 1 from public.team_proposals p
      where p.round_id = r.id and p.team_id = t.id and p.status in ('sent', 'confirmed')
    )
  );
$$;
revoke execute on function public.round_teams_all_proposed(uuid) from public, anon, authenticated;

-- Each athlete the head coach placed, or left out, where at least one other
-- selector has signed and none of them agrees. Someone left out of a team is
-- counted once, on the last team sent, when no team of the round has them.
-- The head coach's own children and the head coach are the admin's to decide.
create or replace function public.team_proposal_differences(p_proposal_id uuid)
returns table (athlete_id uuid, reason text, coach_signed boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with p as (
    select tp.id, tp.round_id, tp.sent_by, tp.sent_at, t.kind::text as kind
    from public.team_proposals tp join public.teams t on t.id = tp.team_id
    where tp.id = p_proposal_id and tp.asks_selectors and tp.status in ('sent', 'confirmed') and tp.sent_by is not null
  ), live as (
    select distinct on (q.team_id) q.id, q.sent_at
    from p join public.team_proposals q on q.round_id = p.round_id and q.status in ('sent', 'confirmed')
    join public.teams t on t.id = q.team_id and t.kind::text = 'team'
    order by q.team_id, q.sent_at desc
  ), people as (
    select p.id, p.round_id, p.sent_by, p.kind, m.profile_id, case
      when x.selection is not null then x.selection::text
      when p.kind = 'squad' then 'out'
      when public.round_teams_all_proposed(p.round_id)
        and p.id = (select l.id from live l order by l.sent_at desc, l.id limit 1)
        and not exists (
          select 1 from public.team_proposal_places o join live l on l.id = o.proposal_id where o.athlete_id = m.profile_id
        ) then 'out'
    end as place
    from p
    cross join lateral public.selection_round_people(p.round_id) m
    left join public.team_proposal_places x on x.proposal_id = p.id and x.athlete_id = m.profile_id
    where (m.left_on is null or m.left_on >= public.club_day(p.sent_at))
      and m.profile_id <> p.sent_by
      and not exists (
        select 1 from public.guardianships g where g.guardian_id = p.sent_by and g.athlete_id = m.profile_id
      )
  )
  select a.profile_id, y.reason, h.signed_at is not null
  from people a
  left join public.assessment_summaries h
    on h.round_id = a.round_id and h.athlete_id = a.profile_id and h.author_id = a.sent_by and h.signed_at is not null
  left join public.team_proposal_reasons y on y.proposal_id = a.id and y.athlete_id = a.profile_id
  cross join lateral (
    -- Null for a selector whose view can't be compared.
    select bool_or(case
      when public.recommended_place(s.recommendation, a.kind) is not null
        then public.recommended_place(s.recommendation, a.kind) = a.place
      else lower(btrim(s.recommendation)) = lower(btrim(h.recommendation))
    end) as any_agrees
    from public.assessment_summaries s
    where s.round_id = a.round_id and s.athlete_id = a.profile_id and s.signed_at is not null
      and s.author_id is distinct from a.sent_by
  ) o
  where a.place is not null and not o.any_agrees;
$$;
revoke execute on function public.team_proposal_differences(uuid) from public, anon, authenticated;

-- As before, with the reasons the head coach gave.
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
      'kind', t.kind,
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
          ), '[]'::jsonb),
          'reasons', coalesce((
            select jsonb_agg(jsonb_build_object('athlete_id', y.athlete_id, 'reason', y.reason))
            from public.team_proposal_reasons y
            where y.proposal_id = p.id and public.can_assess_athlete(p_round_id, y.athlete_id)
          ), '[]'::jsonb)
        )
        from public.team_proposals p
        where p.team_id = t.id and p.round_id = p_round_id
        order by p.sent_at desc limit 1
      )
    ) order by t.kind = 'team', lower(t.name))
    from public.selection_rounds r
    join public.teams t on not t.archived and (t.id = r.team_id or t.squad_id = r.team_id)
    where r.id = p_round_id
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.selection_round_proposals(uuid) from public, anon;
grant execute on function public.selection_round_proposals(uuid) to authenticated;

-- As before, with a reason for each athlete where no other selector agrees.
drop function if exists public.propose_team(uuid, uuid, jsonb);
create or replace function public.propose_team(p_round_id uuid, p_team_id uuid, p_places jsonb, p_reasons jsonb default null)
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
  if v_team.id is null or v_team.archived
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
  -- A squad after its cut is who stays, with no training partners.
  if v_team.kind = 'squad' and exists (
    select 1 from jsonb_array_elements(p_places) x where x ->> 'selection' <> 'touring'
  ) then
    raise exception 'A squad has no training partners';
  end if;
  -- Someone already cut can still be assessed in this round, but not picked.
  if exists (
    select 1 from jsonb_array_elements(p_places) x
    where not public.can_assess_athlete(p_round_id, (x ->> 'athlete_id')::uuid)
      or not exists (
        select 1 from public.team_members m
        where m.team_id = v_round.team_id and m.team_role = 'athlete' and m.profile_id::text = x ->> 'athlete_id'
      )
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
  if p_reasons is not null then
    if jsonb_typeof(p_reasons) <> 'array' then
      raise exception 'Those reasons can’t be read';
    end if;
    if exists (select 1 from jsonb_array_elements(p_reasons) x where length(btrim(coalesce(x ->> 'reason', ''))) > 500) then
      raise exception 'Keep each reason to 500 characters';
    end if;
    -- Only where it is asked for: a reason for anyone else is dropped.
    insert into public.team_proposal_reasons (proposal_id, athlete_id, reason)
    select distinct on (d.athlete_id) v_id, d.athlete_id, btrim(x ->> 'reason')
    from public.team_proposal_differences(v_id) d
    join jsonb_array_elements(p_reasons) x on x ->> 'athlete_id' = d.athlete_id::text
    where d.coach_signed and btrim(coalesce(x ->> 'reason', '')) <> '';
    -- Someone the head coach hasn't signed for isn't mentioned: what the other
    -- selectors signed about them stays theirs until then (SEL-6). An app from
    -- before the reasons sends none and isn't stopped.
    if exists (select 1 from public.team_proposal_differences(v_id) d where d.coach_signed and d.reason is null) then
      raise exception 'Say why for each athlete where no other selector agrees with you. Open this again to see who.';
    end if;
  end if;
  return v_id;
end;
$$;
revoke execute on function public.propose_team(uuid, uuid, jsonb, jsonb) from public, anon;
grant execute on function public.propose_team(uuid, uuid, jsonb, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. The auditor's side
-- ---------------------------------------------------------------------------

-- Everything proposed from a round, newest first. The one that
-- stands for each squad or team has each athlete's place beside what every selector recommended,
-- and the place an admin confirmed. The auditor's own child is in none of it.
create or replace function public.auditor_round_proposals(p_round_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.audits_selection_round(p_round_id) then
    raise exception 'You don’t audit this round';
  end if;
  if exists (select 1 from public.team_proposals p where p.round_id = p_round_id) then
    perform public.write_record_access(m.profile_id, 'assessment', p_round_id)
    from public.selection_round_people(p_round_id) m
    where public.can_audit_athlete(p_round_id, m.profile_id);
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id,
      'team_name', coalesce(t.name, p.team_name),
      'kind', t.kind,
      'status', p.status,
      'latest', l.latest,
      'sent_by_name', coalesce(public.member_display_name(p.sent_by), p.sent_by_name),
      'sent_at', p.sent_at,
      'answered_by_name', coalesce(public.member_display_name(p.answered_by), p.answered_by_name),
      'answered_at', p.answered_at,
      'changed', p.changed,
      'agreement', public.team_proposal_agreement(p.id),
      'selectors', public.team_proposal_named_answers(p.id),
      -- Confirmed before the places were kept: only whether they changed is known.
      'places_kept', k.kept,
      -- Someone left out may be meant for a team not proposed yet, so they are compared later.
      'left_out_later', t.kind::text = 'team' and not public.round_teams_all_proposed(p_round_id),
      'athletes', case when not l.latest then '[]'::jsonb else coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', m.profile_id,
          'name', public.member_display_name(m.profile_id),
          'place', x.selection,
          'confirmed_place', c.selection,
          'differs', d.athlete_id is not null,
          'difference_reason', d.reason,
          'signed', coalesce((
            select jsonb_agg(jsonb_build_object(
              'name', coalesce(public.member_display_name(s.author_id), s.author_name),
              'recommendation', s.recommendation
            ) order by lower(coalesce(public.member_display_name(s.author_id), s.author_name)))
            from public.assessment_summaries s
            where s.round_id = p_round_id and s.athlete_id = m.profile_id and s.signed_at is not null
          ), '[]'::jsonb)
        ) order by lower(public.member_display_name(m.profile_id)))
        from public.selection_round_people(p_round_id) m
        left join public.team_proposal_places x on x.proposal_id = p.id and x.athlete_id = m.profile_id
        left join public.team_proposal_confirmed_places c on c.proposal_id = p.id and c.athlete_id = m.profile_id
        left join public.team_proposal_differences(p.id) d on d.athlete_id = m.profile_id
        where public.can_audit_athlete(p_round_id, m.profile_id)
          and (m.left_on is null or m.left_on >= public.club_day(p.sent_at))
      ), '[]'::jsonb) end
    ) order by p.sent_at desc)
    from public.team_proposals p
    join public.teams t on t.id = p.team_id
    cross join lateral (
      select not exists (
        select 1 from public.team_proposals n
        where n.team_id = p.team_id and n.round_id = p.round_id and n.id <> p.id
          and (n.status in ('sent', 'confirmed'), n.sent_at) > (p.status in ('sent', 'confirmed'), p.sent_at)
      ) as latest
    ) l
    cross join lateral (
      select exists (select 1 from public.team_proposal_confirmed_places c where c.proposal_id = p.id) as kept
    ) k
    where p.round_id = p_round_id
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.auditor_round_proposals(uuid) from public, anon;
grant execute on function public.auditor_round_proposals(uuid) to authenticated;

-- One athlete's place in the last proposal for each squad or team, to read
-- beside their summaries and what the head coach told them.
create or replace function public.auditor_athlete_places(p_round_id uuid, p_athlete_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.can_audit_athlete(p_round_id, p_athlete_id) then
    raise exception 'You can’t see this athlete’s assessment';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'team_name', coalesce(t.name, p.team_name),
      'kind', t.kind,
      'status', p.status,
      'place', x.selection,
      'confirmed_place', c.selection,
      'places_kept', exists (select 1 from public.team_proposal_confirmed_places k where k.proposal_id = p.id),
      'differs', d.athlete_id is not null,
      'difference_reason', d.reason
    ) order by t.kind = 'team', lower(coalesce(t.name, p.team_name)))
    from public.team_proposals p
    join public.teams t on t.id = p.team_id
    left join public.team_proposal_places x on x.proposal_id = p.id and x.athlete_id = p_athlete_id
    left join public.team_proposal_confirmed_places c on c.proposal_id = p.id and c.athlete_id = p_athlete_id
    left join public.team_proposal_differences(p.id) d on d.athlete_id = p_athlete_id
    where p.round_id = p_round_id and p.status in ('sent', 'confirmed')
      and not exists (
        select 1 from public.team_proposals n
        where n.team_id = p.team_id and n.round_id = p.round_id and n.sent_at > p.sent_at
          and n.status in ('sent', 'confirmed')
      )
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.auditor_athlete_places(uuid, uuid) from public, anon;
grant execute on function public.auditor_athlete_places(uuid, uuid) to authenticated;

-- Whether a round can be signed off yet: its days are over, it is closed, or a
-- squad or team from it is waiting for an admin.
create or replace function public.selection_round_ready_to_sign(p_round_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.audits_selection_round(p_round_id) and exists (
    select 1 from public.selection_rounds r
    where r.id = p_round_id and (
      r.closed_at is not null or r.ends_on < public.club_today()
      or exists (select 1 from public.team_proposals p where p.round_id = r.id and p.status = 'sent')
    )
  );
$$;
revoke execute on function public.selection_round_ready_to_sign(uuid) from public, anon;
grant execute on function public.selection_round_ready_to_sign(uuid) to authenticated;

-- The sign-off, with whether what was shared with athletes, and the squad or
-- team, fit what the selectors signed. Null when there was nothing to compare,
-- or the app is an older one. Something that didn't fit is always followed up.
drop function if exists public.sign_off_selection_round(uuid, text, text);
create or replace function public.sign_off_selection_round(p_round_id uuid, p_finding text, p_note text default null,
  p_feedback_fits boolean default null, p_team_fits boolean default null)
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
  if not public.selection_round_ready_to_sign(p_round_id) then
    raise exception 'You can sign off once the round has finished, or a squad or team is proposed';
  end if;
  if p_finding is null or p_finding not in ('no_concerns', 'follow_up') then
    raise exception 'Choose No concerns or Something to follow up';
  end if;
  if p_finding = 'no_concerns' and (p_feedback_fits is false or p_team_fits is false) then
    raise exception 'Something didn’t fit, so choose Something to follow up';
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
  insert into public.selection_round_findings (round_id, auditor_id, auditor_name, finding, note, feedback_fits, team_fits)
  values (p_round_id, auth.uid(), coalesce(public.member_display_name(auth.uid()), 'Auditor'), p_finding, v_note, p_feedback_fits, p_team_fits)
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.sign_off_selection_round(uuid, text, text, boolean, boolean) from public, anon;
grant execute on function public.sign_off_selection_round(uuid, text, text, boolean, boolean) to authenticated;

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
      'finding', f.finding, 'feedback_fits', f.feedback_fits, 'team_fits', f.team_fits, 'note', f.note, 'signed_at', f.signed_at, 'replaced_at', f.replaced_at,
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

-- ---------------------------------------------------------------------------
-- 5. The committee's report, in counts
-- ---------------------------------------------------------------------------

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
          'finding', f.finding, 'feedback_fits', f.feedback_fits, 'team_fits', f.team_fits, 'note', f.note, 'signed_at', f.signed_at,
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
          'answered_at', p.answered_at, 'changed', p.changed,
          -- How many of the selectors agree, never who or why.
          'agreement', public.team_proposal_agreement(p.id),
          'audited_first', public.team_proposal_audited_first(p.id),
          -- How many athletes no other selector agreed with the head coach about.
          'differences', case when p.asks_selectors then (select count(*)::int from public.team_proposal_differences(p.id)) end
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
-- 6. To-dos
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
  -- A proposed team or squad waiting for the member to say whether they agree.
  select 'proposal_agree', p.round_id, r.name, p.id, coalesce(t.name, p.team_name),
    public.club_day(p.sent_at), null::int, false, p.team_id
  from public.team_proposals p
  join public.selection_rounds r on r.id = p.round_id
  join public.teams t on t.id = p.team_id
  where p.status = 'sent' and p.asks_selectors and not t.archived
    and p.sent_by is distinct from auth.uid()
    and public.on_selection_panel(p.round_id)
    and not exists (
      select 1 from public.team_proposal_answers a
      where a.proposal_id = p.id and a.selector_id = auth.uid() and a.replaced_at is null
    )
  union all
  -- A round its auditor hasn't signed off, once its days are over or a squad
  -- or team is proposed, or since: one proposed later, or changed by an admin,
  -- is signed for again. One that ended long ago is left alone.
  select 'audit_sign', r.id, r.name, null::uuid, null::text, r.ends_on, null::int, false, null::uuid
  from public.selection_rounds r
  where (((r.ends_on < public.club_today() or r.closed_at is not null) and r.ends_on >= public.club_today() - 60)
      or exists (select 1 from public.team_proposals p where p.round_id = r.id and p.status = 'sent'))
    and public.audits_selection_round(r.id)
    and not exists (
      select 1 from public.selection_round_findings f
      where f.round_id = r.id and f.auditor_id = auth.uid() and f.replaced_at is null
        and not exists (
          select 1 from public.team_proposals p
          where p.round_id = r.id and (
            (p.status = 'confirmed' and p.asks_selectors and p.sent_at > f.signed_at)
            or (p.status = 'sent' and p.sent_at > f.signed_at)
            or (p.status = 'confirmed' and p.asks_selectors and p.changed and p.answered_at > f.signed_at)
          )
        )
        -- Signed for a squad or team while the round was still running.
        and not (r.closed_at is null and r.ends_on < public.club_today() and public.club_day(f.signed_at) <= r.ends_on)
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
    for r in select * from public.my_selection_todos() t where t.kind in ('proposal', 'proposal_cut', 'proposal_back', 'proposal_agree', 'audit_sign', 'audit_follow_up') loop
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
      elsif r.kind = 'proposal_agree' then
        todo_key := 'selector-agree:' || r.milestone_id;
        title := 'Say whether you agree: ' || r.title;
        detail := 'The head coach proposed it. Each selector answers';
        href := '/assessments/agree?round=' || r.round_id || '&team=' || r.team_id;
      elsif r.kind = 'audit_sign' then
        todo_key := 'selection-sign-off:' || r.round_id;
        title := 'Sign off your audit: ' || r.round_name;
        detail := 'Check it, and any squad or team proposed, before an admin confirms';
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
