-- Award nominations and score cards (Matt, 13 December 2026: "Add a
-- nomination process for some awards as an option. Also for awards make it an
-- option to have a score card for each athlete in a team, rather than vote
-- 3-2-1 etc."). Both are per award and off unless an admin turns them on.
--
-- Nominations first (AWD-8):
--   * awards.nominations_close_at turns them on. Until then the people who
--     vote in the award nominate up to awards.nominations_each (1 to 3)
--     people each from those who could be voted for, never themselves.
--   * Adults may add a short reason; members under 18 pick names only, so no
--     child writes anything (the no-social-media rule). Only admins read the
--     reasons, and nobody, admins included, sees who nominated whom.
--   * Voting can't open before nominations close. The ballot then holds only
--     people who were nominated, less any an admin takes off before anyone
--     votes (award_nominee_removals).
--
-- Score cards (AWD-9):
--   * awards.score_max (5 or 10) turns the ballot into a score card: each
--     voter gives each nominee a whole-number score from 0 to it, may skip
--     anyone (someone who didn't play) and never scores themselves. Only for
--     awards with a winner for each squad or team.
--   * Scores are kept as award_votes rows, the points being the score, so the
--     totals, preseason share and turnout work as they do for 3-2-1 votes.
--     The rank check widens from 1-5 to 1-200 for that; a 3-2-1 ballot is
--     unchanged.
--   * save_award_ballot refuses a score-card award (an older app would show
--     it as a one-vote ballot) and save_award_scores refuses any other.
--
-- Additive only: three new columns (nullable or with defaults), two new
-- tables reached only through functions, new functions, a wider check on
-- award_votes.rank, and award_nominee_rows, admin_set_award_opens and
-- save_award_ballot replaced with the same signatures. No rows change.

begin;

alter table public.awards add column if not exists nominations_close_at timestamptz;
alter table public.awards add column if not exists nominations_each smallint not null default 1;
alter table public.awards add column if not exists score_max smallint;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'awards_nominations_each_check') then
    alter table public.awards add constraint awards_nominations_each_check
      check (nominations_each between 1 and 3);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'awards_score_max_check') then
    alter table public.awards add constraint awards_score_max_check
      check (score_max is null or score_max in (5, 10));
  end if;
end;
$$;

comment on column public.awards.nominations_close_at is
  'When nominations close. Null: no nominations, everyone eligible is on the ballot.';
comment on column public.awards.nominations_each is
  'How many people each voter may nominate (1 to 3).';
comment on column public.awards.score_max is
  'Top score on a score card (5 or 10). Null: a ranked ballot (1 vote, 3-2-1 ...).';

-- A score card has a row per person scored, so a ballot can hold more than
-- five rows. 3-2-1 ballots still hold one per place.
alter table public.award_votes drop constraint if exists award_votes_rank_check;
alter table public.award_votes add constraint award_votes_rank_check check (rank between 1 and 200);

-- One member's nomination of one person for an award (and squad or team).
create table if not exists public.award_nominations (
  id uuid primary key default gen_random_uuid(),
  award_id uuid not null references public.awards (id) on delete cascade,
  team_id uuid references public.teams (id) on delete cascade,
  nominator_id uuid references public.profiles (id) on delete set null,
  nominee_id uuid references public.profiles (id) on delete cascade,
  candidate_id uuid references public.award_candidates (id) on delete cascade,
  nominee_name text not null,
  reason text check (reason is null or length(reason) between 1 and 300),
  created_at timestamptz not null default now(),
  constraint award_nominations_one_nominee check (num_nonnulls(nominee_id, candidate_id) = 1)
);
create index if not exists award_nominations_award_idx on public.award_nominations (award_id, team_id);
create index if not exists award_nominations_nominator_idx on public.award_nominations (nominator_id);
create index if not exists award_nominations_nominee_idx on public.award_nominations (nominee_id);

-- People an admin took off an award's shortlist.
create table if not exists public.award_nominee_removals (
  id uuid primary key default gen_random_uuid(),
  award_id uuid not null references public.awards (id) on delete cascade,
  team_id uuid references public.teams (id) on delete cascade,
  -- The member's profile id, or the listed name's award_candidates id.
  nominee_key uuid not null,
  removed_by uuid references public.profiles (id) on delete set null,
  removed_at timestamptz not null default now()
);
create unique index if not exists award_nominee_removals_one_idx
  on public.award_nominee_removals (award_id, team_id, nominee_key) nulls not distinct;
create index if not exists award_nominee_removals_removed_by_idx
  on public.award_nominee_removals (removed_by);

alter table public.award_nominations enable row level security;
alter table public.award_nominee_removals enable row level security;
-- Reached only through the functions below: who nominated whom is secret.
revoke all on public.award_nominations from public, anon, authenticated;
revoke all on public.award_nominee_removals from public, anon, authenticated;
grant all on public.award_nominations to service_role;
grant all on public.award_nominee_removals to service_role;
-- The AI connector's fence (AI-1), as on every table.
drop policy if exists "no AI assistant sign-ins" on public.award_nominations;
create policy "no AI assistant sign-ins" on public.award_nominations as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.award_nominee_removals;
create policy "no AI assistant sign-ins" on public.award_nominee_removals as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));

-- Everyone who could be named in an award's group, after its age limits:
-- what award_nominee_rows returned before nominations existed.
create or replace function public.award_eligible_rows(p_award_id uuid, p_team_id uuid)
returns table (id uuid, is_candidate boolean, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select n.id, n.is_candidate, n.name
  from public.awards a
  cross join public.award_nominee_pool(p_award_id, p_team_id) n
  where a.id = p_award_id
    and (
      n.is_candidate
      or (
        (a.nominee_max_age is null
          or n.date_of_birth > public.award_age_day(a) - make_interval(years => a.nominee_max_age))
        and (a.nominee_min_age is null
          or n.date_of_birth <= public.award_age_day(a) - make_interval(years => a.nominee_min_age))
      )
    );
$$;
revoke execute on function public.award_eligible_rows(uuid, uuid) from public, anon, authenticated;

-- Who can be voted for: everyone eligible, or with nominations, only those
-- nominated in the group and not taken off by an admin.
create or replace function public.award_nominee_rows(p_award_id uuid, p_team_id uuid)
returns table (id uuid, is_candidate boolean, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.is_candidate, e.name
  from public.awards a
  cross join public.award_eligible_rows(p_award_id, p_team_id) e
  where a.id = p_award_id
    and (
      a.nominations_close_at is null
      or (
        exists (
          select 1 from public.award_nominations n
          where n.award_id = a.id and n.team_id is not distinct from p_team_id
            and coalesce(n.nominee_id, n.candidate_id) = e.id
        )
        and not exists (
          select 1 from public.award_nominee_removals r
          where r.award_id = a.id and r.team_id is not distinct from p_team_id
            and r.nominee_key = e.id
        )
      )
    );
$$;
revoke execute on function public.award_nominee_rows(uuid, uuid) from public, anon, authenticated;

-- As before, and with nominations, voting can't open before they close.
create or replace function public.admin_set_award_opens(p_award_id uuid, p_opens_at timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_award public.awards;
begin
  if not public.is_admin() then
    raise exception 'Only admins can manage awards';
  end if;
  select * into v_award from public.awards where id = p_award_id for update;
  if not found then
    raise exception 'That award no longer exists';
  end if;
  if v_award.nominations_close_at is not null
    and (p_opens_at is null or p_opens_at < v_award.nominations_close_at) then
    raise exception 'Voting can''t open before nominations close';
  end if;
  if v_award.opens_at is not distinct from p_opens_at then
    return;
  end if;
  if exists (select 1 from public.award_ballots b where b.award_id = p_award_id) then
    raise exception 'People have voted, so the day voting opens can''t change';
  end if;
  if p_opens_at is not null and p_opens_at >= v_award.closes_at then
    raise exception 'Voting must open before it closes';
  end if;
  if p_opens_at is not null and v_award.by_match and v_award.preseason_weight > 0
    and p_opens_at >= v_award.preseason_closes_at then
    raise exception 'Voting must open before the preseason vote closes';
  end if;

  update public.awards set opens_at = p_opens_at where id = p_award_id;
end;
$$;
revoke execute on function public.admin_set_award_opens(uuid, timestamptz) from public, anon;
grant execute on function public.admin_set_award_opens(uuid, timestamptz) to authenticated;

-- Turns nominations on (with when they close and how many each voter may
-- make) or off, and sets when voting opens, for admins. Called after
-- admin_save_award, instead of admin_set_award_opens.
create or replace function public.admin_set_award_nominations(
  p_award_id uuid,
  p_close_at timestamptz,
  p_each smallint,
  p_opens_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_award public.awards;
  v_each smallint := coalesce(p_each, 1);
  v_nominated boolean;
begin
  if not public.is_admin() then
    raise exception 'Only admins can manage awards';
  end if;
  select * into v_award from public.awards where id = p_award_id for update;
  if not found then
    raise exception 'That award no longer exists';
  end if;
  v_nominated := exists (select 1 from public.award_nominations n where n.award_id = p_award_id);

  if p_close_at is null then
    if v_award.nominations_close_at is not null and v_nominated then
      raise exception 'People have nominated, so nominations can''t be turned off';
    end if;
    v_each := v_award.nominations_each;
  else
    if v_each not between 1 and 3 then
      raise exception 'Each voter can nominate 1, 2 or 3 people';
    end if;
    if p_close_at >= v_award.closes_at then
      raise exception 'Nominations must close before voting closes';
    end if;
    if v_nominated and v_each < v_award.nominations_each then
      raise exception 'People have nominated, so the number each can nominate can''t go down';
    end if;
  end if;

  if (v_award.nominations_close_at is distinct from p_close_at or v_award.nominations_each <> v_each)
    and exists (select 1 from public.award_ballots b where b.award_id = p_award_id) then
    raise exception 'People have voted, so nominations can''t change';
  end if;

  update public.awards set nominations_close_at = p_close_at, nominations_each = v_each
  where id = p_award_id
    and (nominations_close_at is distinct from p_close_at or nominations_each <> v_each);

  perform public.admin_set_award_opens(p_award_id, p_opens_at);
end;
$$;
revoke execute on function public.admin_set_award_nominations(uuid, timestamptz, smallint, timestamptz) from public, anon;
grant execute on function public.admin_set_award_nominations(uuid, timestamptz, smallint, timestamptz) to authenticated;

-- The nominations open to the signed-in member right now, one row per award
-- (and squad or team), with how many they have made.
create or replace function public.award_nomination_slots()
returns table (
  award_id uuid,
  award_name text,
  description text,
  nominees text,
  team_id uuid,
  team_name text,
  closes_at timestamptz,
  nominations_each smallint,
  nominated int
)
language sql
stable
security definer
set search_path = ''
as $$
  with groups as (
    select a.*, g.team_id as group_id
    from public.awards a
    cross join lateral (
      select g.team_id from public.award_groups g where a.per_group and g.award_id = a.id
      union all
      select null::uuid where not a.per_group
    ) g
    where public.is_approved()
      and a.nominations_close_at is not null
      and now() < a.nominations_close_at
      and now() < a.closes_at
      and auth.uid() in (select public.award_voters(a.id, g.team_id))
  )
  select
    g.id, g.name, g.description, g.nominees::text, g.group_id, t.name,
    least(g.nominations_close_at, g.closes_at), g.nominations_each,
    (select count(*)::int from public.award_nominations n
      where n.award_id = g.id and n.team_id is not distinct from g.group_id
        and n.nominator_id = auth.uid())
  from groups g
  left join public.teams t on t.id = g.group_id
  where exists (select 1 from public.award_eligible_rows(g.id, g.group_id))
  order by 7, g.name, t.sort_order;
$$;
revoke execute on function public.award_nomination_slots() from public, anon;
grant execute on function public.award_nomination_slots() to authenticated;

-- Who the signed-in voter can nominate in an award's group, with their own
-- nominations and reasons. Empty for anyone who doesn't vote in it.
create or replace function public.award_nomination_choices(p_award_id uuid, p_team_id uuid)
returns table (id uuid, is_candidate boolean, name text, nominated boolean, reason text)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.is_candidate, e.name, n.id is not null, n.reason
  from public.awards a
  cross join public.award_eligible_rows(p_award_id, p_team_id) e
  left join public.award_nominations n
    on n.award_id = a.id and n.team_id is not distinct from p_team_id
      and n.nominator_id = auth.uid() and coalesce(n.nominee_id, n.candidate_id) = e.id
  where a.id = p_award_id
    and a.nominations_close_at is not null
    and public.is_approved()
    and auth.uid() in (select public.award_voters(p_award_id, p_team_id))
  order by e.name;
$$;
revoke execute on function public.award_nomination_choices(uuid, uuid) from public, anon;
grant execute on function public.award_nomination_choices(uuid, uuid) to authenticated;

-- Replaces the signed-in member's nominations for an award's group. p_reasons
-- is null or has one entry per pick (empty for none). Members under 18 give
-- no reasons. An empty p_picks withdraws them all.
create or replace function public.save_award_nominations(
  p_award_id uuid,
  p_team_id uuid,
  p_picks uuid[],
  p_reasons text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_award public.awards;
  v_count int := coalesce(cardinality(p_picks), 0);
  v_minor boolean;
  v_reason text;
  v_name text;
  v_is_candidate boolean;
  i int;
begin
  select * into v_award from public.awards where id = p_award_id;
  if not found or not public.is_approved() then
    raise exception 'Award not found';
  end if;
  if v_award.nominations_close_at is null then
    raise exception 'This award has no nominations';
  end if;

  if v_award.per_group then
    if p_team_id is null
      or not exists (select 1 from public.award_groups where award_id = p_award_id and team_id = p_team_id)
    then
      raise exception 'Choose a squad or team to nominate in';
    end if;
  elsif p_team_id is not null then
    raise exception 'This award has one winner for the club';
  end if;

  if auth.uid() not in (select public.award_voters(p_award_id, p_team_id)) then
    raise exception 'You can''t nominate for this award';
  end if;
  if now() >= least(v_award.nominations_close_at, v_award.closes_at) then
    raise exception 'Nominations have closed';
  end if;

  if v_count > v_award.nominations_each then
    raise exception 'Nominate up to % %', v_award.nominations_each,
      case when v_award.nominations_each = 1 then 'person' else 'people' end;
  end if;
  if (select count(distinct x) from unnest(p_picks) x) <> v_count then
    raise exception 'Nominate each person once';
  end if;
  if p_reasons is not null and cardinality(p_reasons) <> v_count then
    raise exception 'Give one reason, or none, for each person';
  end if;

  select public.is_minor(p.date_of_birth, p.under_17) into v_minor
  from public.profiles p where p.id = auth.uid();
  if coalesce(v_minor, false)
    and exists (select 1 from unnest(p_reasons) r where btrim(coalesce(r, '')) <> '') then
    raise exception 'Members under 18 nominate without a reason';
  end if;
  if exists (select 1 from unnest(p_reasons) r where length(btrim(coalesce(r, ''))) > 300) then
    raise exception 'Keep each reason to 300 characters';
  end if;

  delete from public.award_nominations
  where award_id = p_award_id and team_id is not distinct from p_team_id
    and nominator_id = auth.uid();

  for i in 1 .. v_count loop
    select e.name, e.is_candidate into v_name, v_is_candidate
    from public.award_eligible_rows(p_award_id, p_team_id) e
    where e.id = p_picks[i];
    if v_name is null then
      raise exception 'That person can''t be nominated for this award';
    end if;
    v_reason := nullif(btrim(coalesce(p_reasons[i], '')), '');
    insert into public.award_nominations (
      award_id, team_id, nominator_id, nominee_id, candidate_id, nominee_name, reason
    ) values (
      p_award_id, p_team_id, auth.uid(),
      case when v_is_candidate then null else p_picks[i] end,
      case when v_is_candidate then p_picks[i] end,
      v_name, v_reason
    );
    v_name := null;
  end loop;
end;
$$;
revoke execute on function public.save_award_nominations(uuid, uuid, uuid[], text[]) from public, anon;
grant execute on function public.save_award_nominations(uuid, uuid, uuid[], text[]) to authenticated;

-- An award's nominations for admins: how many each person got, the reasons
-- (in no telling order, never with who gave them), and whether an admin took
-- them off the shortlist.
create or replace function public.admin_award_nominations(p_award_id uuid)
returns table (
  team_id uuid,
  team_name text,
  nominee_key uuid,
  is_candidate boolean,
  nominee_name text,
  nominations int,
  reasons text[],
  removed boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with n as (
    select x.team_id, coalesce(x.nominee_id, x.candidate_id) as nominee_key,
      x.candidate_id is not null as is_candidate, x.nominee_name, x.reason, x.created_at
    from public.award_nominations x
    where x.award_id = p_award_id and public.is_admin()
  )
  select
    n.team_id, t.name, n.nominee_key, n.is_candidate,
    (array_agg(n.nominee_name order by n.created_at desc))[1],
    count(*)::int,
    coalesce(array_agg(n.reason order by n.reason) filter (where n.reason is not null), '{}'),
    exists (
      select 1 from public.award_nominee_removals r
      where r.award_id = p_award_id and r.team_id is not distinct from n.team_id
        and r.nominee_key = n.nominee_key
    )
  from n
  left join public.teams t on t.id = n.team_id
  group by n.team_id, t.name, t.sort_order, n.nominee_key, n.is_candidate
  order by t.sort_order nulls first, t.name, 6 desc, 5;
$$;
revoke execute on function public.admin_award_nominations(uuid) from public, anon;
grant execute on function public.admin_award_nominations(uuid) to authenticated;

-- Takes a nominee off an award's shortlist, or puts them back, for admins,
-- until anyone votes.
create or replace function public.admin_set_award_nominee_removed(
  p_award_id uuid,
  p_team_id uuid,
  p_nominee uuid,
  p_removed boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_award public.awards;
begin
  if not public.is_admin() then
    raise exception 'Only admins can manage awards';
  end if;
  select * into v_award from public.awards where id = p_award_id for update;
  if not found then
    raise exception 'That award no longer exists';
  end if;
  if v_award.nominations_close_at is null then
    raise exception 'This award has no nominations';
  end if;
  if exists (select 1 from public.award_ballots b where b.award_id = p_award_id) then
    raise exception 'People have voted, so the shortlist can''t change';
  end if;

  if coalesce(p_removed, false) then
    insert into public.award_nominee_removals (award_id, team_id, nominee_key, removed_by)
    select p_award_id, p_team_id, p_nominee, auth.uid()
    where not exists (
      select 1 from public.award_nominee_removals r
      where r.award_id = p_award_id and r.team_id is not distinct from p_team_id
        and r.nominee_key = p_nominee
    );
  else
    delete from public.award_nominee_removals r
    where r.award_id = p_award_id and r.team_id is not distinct from p_team_id
      and r.nominee_key = p_nominee;
  end if;
end;
$$;
revoke execute on function public.admin_set_award_nominee_removed(uuid, uuid, uuid, boolean) from public, anon;
grant execute on function public.admin_set_award_nominee_removed(uuid, uuid, uuid, boolean) to authenticated;

-- Turns an award's score card on (top score 5 or 10) or off, for admins,
-- until anyone votes. Only for awards with a winner for each squad or team.
create or replace function public.admin_set_award_scores(p_award_id uuid, p_score_max smallint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_award public.awards;
begin
  if not public.is_admin() then
    raise exception 'Only admins can manage awards';
  end if;
  select * into v_award from public.awards where id = p_award_id for update;
  if not found then
    raise exception 'That award no longer exists';
  end if;
  if v_award.score_max is not distinct from p_score_max then
    return;
  end if;
  if p_score_max is not null and p_score_max not in (5, 10) then
    raise exception 'Score cards go up to 5 or 10';
  end if;
  if p_score_max is not null and not v_award.per_group then
    raise exception 'Score cards are for awards with a winner for each squad or team';
  end if;
  if exists (select 1 from public.award_ballots b where b.award_id = p_award_id) then
    raise exception 'People have voted, so the ballot can''t change';
  end if;

  update public.awards set score_max = p_score_max where id = p_award_id;
end;
$$;
revoke execute on function public.admin_set_award_scores(uuid, smallint) from public, anon;
grant execute on function public.admin_set_award_scores(uuid, smallint) to authenticated;

-- The checks every ballot passes before it is saved, whichever kind: the
-- member votes in the award's group, voting is open, and the match or
-- preseason vote belongs to the award. Raises if not; returns the award.
create or replace function public.award_ballot_checks(
  p_award_id uuid,
  p_team_id uuid,
  p_fixture_id uuid,
  p_preseason boolean
)
returns public.awards
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_award public.awards;
  v_fixture public.fixtures;
begin
  select * into v_award from public.awards where id = p_award_id;
  if not found or not public.is_approved() then
    raise exception 'Award not found';
  end if;

  if v_award.per_group then
    if p_team_id is null
      or not exists (select 1 from public.award_groups where award_id = p_award_id and team_id = p_team_id)
    then
      raise exception 'Choose a squad or team to vote in';
    end if;
  elsif p_team_id is not null then
    raise exception 'This award has one winner for the club';
  end if;

  if auth.uid() not in (select public.award_voters(p_award_id, p_team_id)) then
    raise exception 'You can''t vote for this award';
  end if;

  if v_award.opens_at is not null and now() < v_award.opens_at then
    raise exception 'Voting hasn''t opened yet';
  end if;

  if now() >= v_award.closes_at then
    raise exception 'Voting has closed';
  end if;

  if p_fixture_id is not null then
    select * into v_fixture from public.fixtures where id = p_fixture_id;
    if not found or not v_award.by_match or coalesce(p_preseason, false)
      or v_fixture.team_id is distinct from p_team_id or v_fixture.opponent is null
    then
      raise exception 'That match isn''t part of this award';
    end if;
    if v_award.opens_at is not null and v_fixture.starts_at < v_award.opens_at then
      raise exception 'That match was played before voting opened';
    end if;
    if now() < v_fixture.starts_at then
      raise exception 'Voting opens when the match starts';
    end if;
    if now() >= v_fixture.starts_at + make_interval(hours => v_award.match_vote_hours) then
      raise exception 'Voting for this match has closed';
    end if;
  elsif coalesce(p_preseason, false) then
    if not v_award.by_match or v_award.preseason_weight = 0 then
      raise exception 'This award has no preseason vote';
    end if;
    if now() >= v_award.preseason_closes_at then
      raise exception 'The preseason vote has closed';
    end if;
  elsif v_award.by_match then
    raise exception 'Choose a match to vote on';
  end if;

  return v_award;
end;
$$;
revoke execute on function public.award_ballot_checks(uuid, uuid, uuid, boolean) from public, anon, authenticated;

-- The member's ballot row for a vote, made if new; any votes on it go.
create or replace function public.award_ballot_for_save(
  p_award_id uuid,
  p_team_id uuid,
  p_fixture_id uuid,
  p_preseason boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ballot uuid;
begin
  select b.id into v_ballot
  from public.award_ballots b
  where b.award_id = p_award_id and b.voter_id = auth.uid()
    and b.team_id is not distinct from p_team_id
    and b.fixture_id is not distinct from p_fixture_id
    and b.preseason = coalesce(p_preseason, false)
  for update;

  if v_ballot is null then
    insert into public.award_ballots (award_id, team_id, fixture_id, preseason, voter_id)
    values (p_award_id, p_team_id, p_fixture_id, coalesce(p_preseason, false), auth.uid())
    returning id into v_ballot;
  else
    update public.award_ballots set updated_at = now() where id = v_ballot;
    delete from public.award_votes where ballot_id = v_ballot;
  end if;
  return v_ballot;
end;
$$;
revoke execute on function public.award_ballot_for_save(uuid, uuid, uuid, boolean) from public, anon, authenticated;

-- As before, and refusing an award with a score card.
create or replace function public.save_award_ballot(
  p_award_id uuid,
  p_team_id uuid,
  p_fixture_id uuid,
  p_preseason boolean,
  p_picks uuid[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_award public.awards;
  v_ballot uuid;
  v_needed int;
  v_pick uuid;
  v_rank int := 0;
  v_name text;
  v_is_candidate boolean;
begin
  v_award := public.award_ballot_checks(p_award_id, p_team_id, p_fixture_id, p_preseason);
  if v_award.score_max is not null then
    raise exception 'This award uses a score card. Update FirstPass HQ to fill it in.';
  end if;

  select least(cardinality(v_award.points), count(*)) into v_needed
  from public.award_nominee_rows(p_award_id, p_team_id);
  if v_needed = 0 then
    raise exception 'There''s nobody to vote for yet';
  end if;
  if coalesce(cardinality(p_picks), 0) <> v_needed then
    raise exception 'Choose % %', v_needed, case when v_needed = 1 then 'nominee' else 'nominees' end;
  end if;
  if (select count(distinct x) from unnest(p_picks) x) <> v_needed then
    raise exception 'Choose a different nominee for each place';
  end if;

  v_ballot := public.award_ballot_for_save(p_award_id, p_team_id, p_fixture_id, p_preseason);

  foreach v_pick in array p_picks loop
    v_rank := v_rank + 1;
    select n.name, n.is_candidate into v_name, v_is_candidate
    from public.award_nominee_rows(p_award_id, p_team_id) n
    where n.id = v_pick;
    if v_name is null then
      raise exception 'That nominee can''t be voted for in this award';
    end if;
    insert into public.award_votes (ballot_id, rank, points, nominee_id, candidate_id, nominee_name)
    values (
      v_ballot, v_rank, v_award.points[v_rank],
      case when v_is_candidate then null else v_pick end,
      case when v_is_candidate then v_pick end,
      v_name
    );
    v_name := null;
  end loop;
end;
$$;
revoke execute on function public.save_award_ballot(uuid, uuid, uuid, boolean, uuid[]) from public, anon;
grant execute on function public.save_award_ballot(uuid, uuid, uuid, boolean, uuid[]) to authenticated;

-- Saves or replaces the signed-in member's score card: a whole-number score
-- from 0 to the award's top score for each person in p_nominees (anyone left
-- out is skipped). At least one score.
create or replace function public.save_award_scores(
  p_award_id uuid,
  p_team_id uuid,
  p_fixture_id uuid,
  p_preseason boolean,
  p_nominees uuid[],
  p_scores smallint[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_award public.awards;
  v_count int := coalesce(cardinality(p_nominees), 0);
  v_ballot uuid;
begin
  v_award := public.award_ballot_checks(p_award_id, p_team_id, p_fixture_id, p_preseason);
  if v_award.score_max is null then
    raise exception 'This award is voted in places, not with a score card';
  end if;
  if v_count = 0 then
    raise exception 'Score at least one person';
  end if;
  if coalesce(cardinality(p_scores), 0) <> v_count then
    raise exception 'Give each person one score';
  end if;
  if (select count(distinct x) from unnest(p_nominees) x) <> v_count then
    raise exception 'Score each person once';
  end if;
  if exists (select 1 from unnest(p_scores) s where s is null or s < 0 or s > v_award.score_max) then
    raise exception 'Scores go from 0 to %', v_award.score_max;
  end if;
  if (select count(*) from public.award_nominee_rows(p_award_id, p_team_id) n
      where n.id = any (p_nominees)) <> v_count then
    raise exception 'That person can''t be scored in this award';
  end if;

  v_ballot := public.award_ballot_for_save(p_award_id, p_team_id, p_fixture_id, p_preseason);

  -- Highest score first, so the rank still reads as a place on the card.
  insert into public.award_votes (ballot_id, rank, points, nominee_id, candidate_id, nominee_name)
  select
    v_ballot,
    row_number() over (order by s.score desc, n.name, n.id),
    s.score,
    case when n.is_candidate then null else n.id end,
    case when n.is_candidate then n.id end,
    n.name
  from unnest(p_nominees, p_scores) s(nominee, score)
  join public.award_nominee_rows(p_award_id, p_team_id) n on n.id = s.nominee;
end;
$$;
revoke execute on function public.save_award_scores(uuid, uuid, uuid, boolean, uuid[], smallint[]) from public, anon;
grant execute on function public.save_award_scores(uuid, uuid, uuid, boolean, uuid[], smallint[]) to authenticated;

-- The to-do list for push notifications (member_todos) gets "Nominate for
-- ..." for each open nomination the member hasn't made, as the app's list
-- does (src/lib/todos.ts). Wrapped, as earlier additions were.
do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'member_todos_before_award_nominations'
  ) then
    alter function public.member_todos(uuid, timestamptz) rename to member_todos_before_award_nominations;
  end if;
end;
$$;

revoke execute on function public.member_todos_before_award_nominations(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
begin
  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for r in select * from public.member_todos_before_award_nominations(p_profile_id, p_now) loop
    todo_key := r.todo_key; title := r.title; detail := r.detail; href := r.href;
    return next;
  end loop;

  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  if coalesce((public.member_features() ->> 'awards')::boolean, true) then
    for r in select * from public.award_nomination_slots() where nominated = 0 loop
      todo_key := 'award-nominate:' || r.award_id || ':' || coalesce(r.team_id::text, '');
      title := 'Nominate for ' || r.award_name;
      detail := coalesce(r.team_name, 'Nominations are open');
      href := '/awards/nominate?award=' || r.award_id || '&team=' || coalesce(r.team_id::text, '');
      return next;
    end loop;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;

revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

-- The nightly clean-up forgets who nominated whom when it forgets who voted
-- for whom (the club's "who voted for whom" keep period), keeping the counts
-- and reasons; nominations go with the award. Not for a member on legal hold.
do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'purge_expired_records_before_award_nominations'
  ) then
    alter function public.purge_expired_records() rename to purge_expired_records_before_award_nominations;
  end if;
end;
$$;
revoke execute on function public.purge_expired_records_before_award_nominations() from public, anon, authenticated;

create or replace function public.purge_expired_records()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.club_settings;
  v_result jsonb;
  v_nominators int := 0;
begin
  v_result := public.purge_expired_records_before_award_nominations();
  if not coalesce((v_result ->> 'enabled')::boolean, false) then
    return v_result;
  end if;
  select * into s from public.club_settings where id;

  update public.award_nominations n
  set nominator_id = null
  from public.awards a
  where a.id = n.award_id and n.nominator_id is not null
    and a.closes_at < now() - make_interval(months => s.retention_award_votes_months)
    and not public.on_legal_hold(n.nominator_id);
  get diagnostics v_nominators = row_count;

  return v_result || jsonb_build_object('award_nominators', v_nominators);
end;
$$;
revoke execute on function public.purge_expired_records() from public, anon, authenticated;
grant execute on function public.purge_expired_records() to service_role;

commit;
