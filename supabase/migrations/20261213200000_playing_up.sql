-- Playing up for PlayHQ games, and what each PlayHQ competition is for
-- (docs/specs/playing-up.md, PLAY-*; Matt, 12 December 2026).
--
-- Competitions: each PlayHQ competition an admin added on Fixtures gets a
-- type: Main (one a season), Preseason, Tour (linked to one of the season's
-- tours) or Other. A tour's games are the games of competitions linked to it.
--
-- Playing up: behind the Club features switch "playingUp", off by default.
-- Each competition sets its own allowed moves (from one of the club's teams
-- up to another, with how many games before the athlete must move up for
-- good, or no limit), because each competition enforces its own rules. A pair
-- that isn't listed can't happen. The head coach of the game's team, or an
-- admin, brings an athlete in for one game: a temporary team place (#445) for
-- that game's day, so the athlete is on the team's roster, chat groups and
-- the game. The athlete's own team's head coach is always told; with the
-- club option "Ask before bringing in" on, they release or decline first,
-- and an ask nobody answered within 24 hours, or by 7 am on game day if that
-- is sooner, goes to the admins.
--
-- Games played are never guessed: a game counts once PlayHQ's lineup shows
-- the athlete (read by the playhq edge function and matched by name) or an
-- admin marks it played. Counts are per athlete, per competition and team,
-- and HQ warns at the limit but never blocks: the competition decides.
--
-- Additive only: new tables, columns with defaults, functions and policies.
-- No existing row changes.

begin;

-- ---------------------------------------------------------------------------
-- Tables and columns
-- ---------------------------------------------------------------------------

alter table public.playhq_seasons
  add column if not exists kind text not null default 'other',
  add column if not exists tour_id uuid references public.tours (id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'playhq_seasons_kind_check') then
    alter table public.playhq_seasons add constraint playhq_seasons_kind_check
      check (kind in ('main', 'preseason', 'tour', 'other'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'playhq_seasons_tour_only_for_tours') then
    alter table public.playhq_seasons add constraint playhq_seasons_tour_only_for_tours
      check (tour_id is null or kind = 'tour');
  end if;
end;
$$;

-- One main competition a club season.
create unique index if not exists playhq_seasons_one_main
  on public.playhq_seasons (season) where kind = 'main';

alter table public.club_settings
  add column if not exists play_up_ask_first boolean not null default false;

create table if not exists public.play_up_moves (
  id uuid primary key default gen_random_uuid(),
  playhq_season_id text not null references public.playhq_seasons (playhq_season_id) on delete cascade,
  from_team_id uuid not null references public.teams (id) on delete cascade,
  to_team_id uuid not null references public.teams (id) on delete cascade,
  -- Games played up before the athlete must move up for good; null for no limit.
  max_games integer,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint play_up_moves_two_teams check (from_team_id <> to_team_id),
  constraint play_up_moves_limit check (max_games is null or max_games between 1 and 50),
  constraint play_up_moves_once unique (playhq_season_id, from_team_id, to_team_id)
);
create index if not exists play_up_moves_to_idx on public.play_up_moves (to_team_id);
alter table public.play_up_moves enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.play_up_moves;
create policy "no AI assistant sign-ins" on public.play_up_moves
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
revoke all on public.play_up_moves from public, anon, authenticated;
grant all on public.play_up_moves to service_role;

-- A place for one game: its day only.
alter table public.team_temporary_places
  add column if not exists fixture_id uuid references public.fixtures (id) on delete cascade;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'team_temporary_places_tour_or_game') then
    alter table public.team_temporary_places add constraint team_temporary_places_tour_or_game
      check (tour_id is null or fixture_id is null);
  end if;
end;
$$;

create table if not exists public.play_ups (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures (id) on delete cascade,
  -- The game's team, and the athlete's own team when they were brought in.
  team_id uuid not null references public.teams (id) on delete cascade,
  from_team_id uuid references public.teams (id) on delete set null,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  playhq_season_id text references public.playhq_seasons (playhq_season_id) on delete set null,
  -- asked: waiting for the athlete's own head coach; in: brought in; declined.
  state text not null default 'in',
  asked_by uuid references public.profiles (id) on delete set null,
  asked_at timestamptz not null default now(),
  answered_by uuid references public.profiles (id) on delete set null,
  answered_at timestamptz,
  place_id uuid references public.team_temporary_places (id) on delete set null,
  -- Null until PlayHQ's lineup or an admin says.
  played boolean,
  played_source text,
  played_set_by uuid references public.profiles (id) on delete set null,
  played_set_at timestamptz,
  constraint play_ups_state check (state in ('asked', 'in', 'declined')),
  constraint play_ups_source check (played_source is null or played_source in ('playhq', 'admin')),
  constraint play_ups_once unique (fixture_id, profile_id)
);
create index if not exists play_ups_profile_idx on public.play_ups (profile_id);
create index if not exists play_ups_from_idx on public.play_ups (from_team_id);
alter table public.play_ups enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.play_ups;
create policy "no AI assistant sign-ins" on public.play_ups
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
revoke all on public.play_ups from public, anon, authenticated;
grant all on public.play_ups to service_role;

-- ---------------------------------------------------------------------------
-- Who may do what
-- ---------------------------------------------------------------------------

create or replace function public.playing_up_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_approved()
    and coalesce((public.member_features() ->> 'playingUp')::boolean, false);
$$;
revoke execute on function public.playing_up_on() from public, anon, authenticated;

-- The signed-in member is the head coach of this team (their own place, not
-- a temporary one).
create or replace function public.is_head_coach_of(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role('coach') and exists (
    select 1 from public.team_members tm
    join public.teams t on t.id = tm.team_id
    where tm.team_id = p_team_id and tm.profile_id = auth.uid()
      and tm.team_role = 'coach' and tm.coach_title = 'head_coach'
      and tm.temporary_place_id is null and not t.archived
  );
$$;
revoke execute on function public.is_head_coach_of(uuid) from public, anon, authenticated;

-- The PlayHQ competition a fixture came from.
create or replace function public.fixture_competition(p_fixture_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select l.playhq_season_id
  from public.fixtures f
  join public.playhq_teams l on l.playhq_team_id = f.playhq_team_id
  where f.id = p_fixture_id;
$$;
revoke execute on function public.fixture_competition(uuid) from public, anon, authenticated;

-- The club's day a game is on.
create or replace function public.fixture_day(p_fixture_id uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (f.starts_at at time zone public.club_timezone())::date
  from public.fixtures f where f.id = p_fixture_id;
$$;
revoke execute on function public.fixture_day(uuid) from public, anon, authenticated;

-- An admin or the head coach of the game's team, for a game of one of the
-- club's teams that hasn't finished its day.
create or replace function public.can_play_up_for(p_fixture_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.playing_up_on() and exists (
    select 1 from public.fixtures f
    join public.teams t on t.id = f.team_id and t.kind = 'team' and not t.archived
    where f.id = p_fixture_id
      and f.opponent is not null
      and public.fixture_day(f.id) >= public.club_today()
      and (public.is_admin() or public.is_head_coach_of(f.team_id))
  );
$$;
revoke execute on function public.can_play_up_for(uuid) from public, anon;
grant execute on function public.can_play_up_for(uuid) to authenticated;

-- When an ask goes to the admins: 24 hours after it, or 7 am on game day if
-- that's sooner.
create or replace function public.play_up_escalates_at(p_play_up_id uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select least(
    p.asked_at + interval '24 hours',
    (public.fixture_day(p.fixture_id) + time '07:00') at time zone public.club_timezone()
  )
  from public.play_ups p where p.id = p_play_up_id;
$$;
revoke execute on function public.play_up_escalates_at(uuid) from public, anon, authenticated;

-- The athlete's own head coach, or an admin.
create or replace function public.can_answer_play_up(p_play_up_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.playing_up_on() and exists (
    select 1 from public.play_ups p
    where p.id = p_play_up_id and p.state = 'asked'
      and (public.is_admin() or (p.from_team_id is not null and public.is_head_coach_of(p.from_team_id)))
  );
$$;
revoke execute on function public.can_answer_play_up(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Competitions and their play-up moves (admins)
-- ---------------------------------------------------------------------------

create or replace function public.admin_set_competition(p_id text, p_kind text, p_tour_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_season int;
begin
  if not public.is_admin() then
    raise exception 'Only admins set what a competition is for' using errcode = '42501';
  end if;
  select season into v_season from public.playhq_seasons where playhq_season_id = p_id;
  if not found then
    raise exception 'That competition isn''t saved';
  end if;
  if p_kind not in ('main', 'preseason', 'tour', 'other') then
    raise exception 'A competition is Main, Preseason, Tour or Other';
  end if;
  if p_kind = 'tour' and p_tour_id is null then
    raise exception 'Choose the tour this competition is for';
  end if;
  if p_kind = 'tour' and not exists (
    select 1 from public.tours t where t.id = p_tour_id and t.season = v_season
  ) then
    raise exception 'Choose a tour in the competition''s season';
  end if;
  if p_kind = 'main' and exists (
    select 1 from public.playhq_seasons
    where season = v_season and kind = 'main' and playhq_season_id <> p_id
  ) then
    raise exception 'This season already has a main competition. Change that one first.';
  end if;
  update public.playhq_seasons
  set kind = p_kind, tour_id = case when p_kind = 'tour' then p_tour_id end
  where playhq_season_id = p_id;
end;
$$;
revoke execute on function public.admin_set_competition(text, text, uuid) from public, anon;
grant execute on function public.admin_set_competition(text, text, uuid) to authenticated;

-- Adds or changes a move. Teams must be the club's teams (not squads) in the
-- competition's season.
create or replace function public.admin_save_play_up_move(
  p_competition_id text, p_from_team_id uuid, p_to_team_id uuid, p_max_games integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_season int;
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins set the moves a competition allows' using errcode = '42501';
  end if;
  select season into v_season from public.playhq_seasons where playhq_season_id = p_competition_id;
  if not found then
    raise exception 'That competition isn''t saved';
  end if;
  if p_from_team_id = p_to_team_id then
    raise exception 'Choose two different teams';
  end if;
  if (select count(*) from public.teams t
      where t.id in (p_from_team_id, p_to_team_id) and t.kind = 'team'
        and t.season = v_season and not t.archived) <> 2 then
    raise exception 'Choose two of this season''s teams';
  end if;
  if p_max_games is not null and (p_max_games < 1 or p_max_games > 50) then
    raise exception 'A limit is between 1 and 50 games, or empty for no limit';
  end if;
  insert into public.play_up_moves (playhq_season_id, from_team_id, to_team_id, max_games, created_by)
  values (p_competition_id, p_from_team_id, p_to_team_id, p_max_games, auth.uid())
  on conflict (playhq_season_id, from_team_id, to_team_id)
  do update set max_games = excluded.max_games
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.admin_save_play_up_move(text, uuid, uuid, integer) from public, anon;
grant execute on function public.admin_save_play_up_move(text, uuid, uuid, integer) to authenticated;

create or replace function public.admin_delete_play_up_move(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins set the moves a competition allows' using errcode = '42501';
  end if;
  delete from public.play_up_moves where id = p_id;
end;
$$;
revoke execute on function public.admin_delete_play_up_move(uuid) from public, anon;
grant execute on function public.admin_delete_play_up_move(uuid) to authenticated;

-- Copies another competition's moves (such as the main competition's) into
-- this one, keeping any it already has. Returns how many were added.
create or replace function public.admin_copy_play_up_moves(p_from_competition_id text, p_to_competition_id text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins set the moves a competition allows' using errcode = '42501';
  end if;
  if (select count(distinct season) from public.playhq_seasons
      where playhq_season_id in (p_from_competition_id, p_to_competition_id)) <> 1
     or p_from_competition_id = p_to_competition_id then
    raise exception 'Copy from another competition in the same season';
  end if;
  insert into public.play_up_moves (playhq_season_id, from_team_id, to_team_id, max_games, created_by)
  select p_to_competition_id, m.from_team_id, m.to_team_id, m.max_games, auth.uid()
  from public.play_up_moves m
  where m.playhq_season_id = p_from_competition_id
  on conflict (playhq_season_id, from_team_id, to_team_id) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;
revoke execute on function public.admin_copy_play_up_moves(text, text) from public, anon;
grant execute on function public.admin_copy_play_up_moves(text, text) to authenticated;

create or replace function public.admin_set_play_up_ask_first(p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins change club options' using errcode = '42501';
  end if;
  update public.club_settings set play_up_ask_first = coalesce(p_on, false) where id;
end;
$$;
revoke execute on function public.admin_set_play_up_ask_first(boolean) from public, anon;
grant execute on function public.admin_set_play_up_ask_first(boolean) to authenticated;

-- Games an athlete played up in a competition for a team.
create or replace function public.play_up_games_played(p_competition_id text, p_profile_id uuid, p_team_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.play_ups p
  where p.playhq_season_id = p_competition_id and p.profile_id = p_profile_id
    and p.team_id = p_team_id and p.played;
$$;
revoke execute on function public.play_up_games_played(text, uuid, uuid) from public, anon, authenticated;

-- One competition for its admin screen: what it is for, its moves, the club
-- option, and each athlete's games played up (with games to confirm).
create or replace function public.admin_competition(p_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_comp public.playhq_seasons;
begin
  if not public.is_admin() then
    raise exception 'Only admins see a competition''s settings' using errcode = '42501';
  end if;
  select * into v_comp from public.playhq_seasons where playhq_season_id = p_id;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'id', v_comp.playhq_season_id,
    'name', v_comp.name,
    'season', v_comp.season,
    'kind', v_comp.kind,
    'tour_id', v_comp.tour_id,
    'ask_first', coalesce((select play_up_ask_first from public.club_settings where id), false),
    'tours', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name) order by t.starts_on)
      from public.tours t where t.season = v_comp.season
    ), '[]'::jsonb),
    'others', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.playhq_season_id, 'name', s.name, 'kind', s.kind,
        'moves', (select count(*) from public.play_up_moves m where m.playhq_season_id = s.playhq_season_id))
        order by s.name)
      from public.playhq_seasons s where s.season = v_comp.season and s.playhq_season_id <> p_id
    ), '[]'::jsonb),
    'teams', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name) order by t.sort_order, t.name)
      from public.teams t where t.season = v_comp.season and t.kind = 'team' and not t.archived
    ), '[]'::jsonb),
    'moves', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'from_team_id', m.from_team_id, 'from_name', f.name,
        'to_team_id', m.to_team_id, 'to_name', t.name, 'max_games', m.max_games
      ) order by t.sort_order, f.sort_order)
      from public.play_up_moves m
      join public.teams f on f.id = m.from_team_id
      join public.teams t on t.id = m.to_team_id
      where m.playhq_season_id = p_id
    ), '[]'::jsonb),
    'athletes', coalesce((
      select jsonb_agg(a order by a ->> 'name', a ->> 'to_name')
      from (
        select jsonb_build_object(
          'profile_id', p.profile_id,
          'name', coalesce(pr.preferred_name, pr.full_name),
          'to_team_id', p.team_id,
          'to_name', t.name,
          'played', count(*) filter (where p.played),
          'to_confirm', count(*) filter (where p.played is null and p.state = 'in' and f.starts_at <= now()),
          'max_games', (select m.max_games from public.play_up_moves m
            where m.playhq_season_id = p_id and m.to_team_id = p.team_id and m.from_team_id = min(p.from_team_id::text)::uuid)
        ) a
        from public.play_ups p
        join public.profiles pr on pr.id = p.profile_id
        join public.teams t on t.id = p.team_id
        join public.fixtures f on f.id = p.fixture_id
        where p.playhq_season_id = p_id and p.state = 'in'
        group by p.profile_id, pr.preferred_name, pr.full_name, p.team_id, t.name
      ) x
    ), '[]'::jsonb),
    'to_confirm', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'fixture_id', p.fixture_id, 'name', coalesce(pr.preferred_name, pr.full_name),
        'team_name', t.name, 'opponent', f.opponent, 'starts_at', f.starts_at, 'round_name', f.round_name
      ) order by f.starts_at, pr.full_name)
      from public.play_ups p
      join public.profiles pr on pr.id = p.profile_id
      join public.teams t on t.id = p.team_id
      join public.fixtures f on f.id = p.fixture_id
      where p.playhq_season_id = p_id and p.state = 'in' and p.played is null and f.starts_at <= now()
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.admin_competition(text) from public, anon;
grant execute on function public.admin_competition(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Bringing an athlete in for a game
-- ---------------------------------------------------------------------------

-- The athletes the competition's moves allow into the game's team: athletes
-- whose own (not temporary) team is a listed "from" team, with their games
-- played up so far and the limit.
create or replace function public.play_up_choices(p_fixture_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_team uuid;
  v_comp text;
begin
  if not public.can_play_up_for(p_fixture_id) then
    raise exception 'Only an admin or the team''s head coach brings athletes in for a game' using errcode = '42501';
  end if;
  select team_id into v_team from public.fixtures where id = p_fixture_id;
  v_comp := public.fixture_competition(p_fixture_id);
  return coalesce((
    select jsonb_agg(c order by c ->> 'from_name', c ->> 'name')
    from (
      select jsonb_build_object(
        'id', pr.id,
        'name', coalesce(pr.preferred_name, pr.full_name),
        'from_team_id', m.from_team_id,
        'from_name', ft.name,
        'played', public.play_up_games_played(v_comp, pr.id, v_team),
        'max_games', m.max_games
      ) c
      from public.play_up_moves m
      join public.teams ft on ft.id = m.from_team_id and not ft.archived
      join public.team_members tm on tm.team_id = m.from_team_id and tm.team_role = 'athlete'
        and tm.temporary_place_id is null
      join public.profiles pr on pr.id = tm.profile_id and pr.status = 'approved'
      where m.playhq_season_id = v_comp and m.to_team_id = v_team
        and not exists (select 1 from public.play_ups p where p.fixture_id = p_fixture_id and p.profile_id = pr.id
          and p.state <> 'declined')
        and not exists (select 1 from public.team_members x where x.team_id = v_team and x.profile_id = pr.id
          and x.temporary_place_id is null)
    ) y
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.play_up_choices(uuid) from public, anon;
grant execute on function public.play_up_choices(uuid) to authenticated;

-- Gives an athlete brought in their place for the game's day.
create or replace function public.give_play_up_place(p_play_up_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p public.play_ups;
  v_day date;
  v_place uuid;
begin
  select * into v_p from public.play_ups where id = p_play_up_id;
  v_day := public.fixture_day(v_p.fixture_id);
  insert into public.team_temporary_places (team_id, profile_id, starts_on, ends_on, fixture_id, given_by)
  values (v_p.team_id, v_p.profile_id, v_day, v_day, v_p.fixture_id, coalesce(v_p.answered_by, v_p.asked_by))
  returning id into v_place;
  update public.play_ups set place_id = v_place where id = p_play_up_id;
  perform public.sync_temporary_places();
end;
$$;
revoke execute on function public.give_play_up_place(uuid) from public, anon, authenticated;

-- Brings an athlete in for the game, or asks their head coach first when the
-- club asks first (an admin never needs to ask). Returns the play-up's id.
create or replace function public.bring_in_for_game(p_fixture_id uuid, p_profile_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_from uuid;
  v_team uuid;
  v_ask boolean;
  v_id uuid;
begin
  if not public.can_play_up_for(p_fixture_id) then
    raise exception 'Only an admin or the team''s head coach brings athletes in for a game' using errcode = '42501';
  end if;
  select (c ->> 'from_team_id')::uuid into v_from
  from jsonb_array_elements(public.play_up_choices(p_fixture_id)) c
  where c ->> 'id' = p_profile_id::text
  limit 1;
  if v_from is null then
    raise exception 'The competition doesn''t allow this athlete to play up into this team';
  end if;
  select team_id into v_team from public.fixtures where id = p_fixture_id;
  -- A declined ask can be asked again.
  delete from public.play_ups where fixture_id = p_fixture_id and profile_id = p_profile_id and state = 'declined';
  v_ask := coalesce((select play_up_ask_first from public.club_settings where id), false)
    and not public.is_admin();
  insert into public.play_ups (fixture_id, team_id, from_team_id, profile_id, playhq_season_id, state, asked_by,
    answered_by, answered_at)
  values (p_fixture_id, v_team, v_from, p_profile_id, public.fixture_competition(p_fixture_id),
    case when v_ask then 'asked' else 'in' end, auth.uid(),
    case when v_ask then null else auth.uid() end, case when v_ask then null else now() end)
  returning id into v_id;
  if not v_ask then
    perform public.give_play_up_place(v_id);
  end if;
  return v_id;
end;
$$;
revoke execute on function public.bring_in_for_game(uuid, uuid) from public, anon;
grant execute on function public.bring_in_for_game(uuid, uuid) to authenticated;

-- The athlete's own head coach (or an admin) releases them, or declines.
create or replace function public.answer_play_up(p_play_up_id uuid, p_release boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_answer_play_up(p_play_up_id) then
    raise exception 'Only the athlete''s own head coach or an admin answers this' using errcode = '42501';
  end if;
  update public.play_ups
  set state = case when p_release then 'in' else 'declined' end,
    answered_by = auth.uid(), answered_at = now()
  where id = p_play_up_id;
  if p_release then
    perform public.give_play_up_place(p_play_up_id);
  end if;
end;
$$;
revoke execute on function public.answer_play_up(uuid, boolean) from public, anon;
grant execute on function public.answer_play_up(uuid, boolean) to authenticated;

-- Takes a play-up back (asked, in or declined) before the game's day ends:
-- the place goes with it.
create or replace function public.cancel_play_up(p_play_up_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p public.play_ups;
begin
  select * into v_p from public.play_ups where id = p_play_up_id;
  if not found or not public.can_play_up_for(v_p.fixture_id) then
    raise exception 'Only an admin or the team''s head coach takes this back, before the game''s day ends'
      using errcode = '42501';
  end if;
  if v_p.played is not null then
    raise exception 'Games played are already recorded for this one';
  end if;
  delete from public.team_temporary_places where id = v_p.place_id;
  delete from public.play_ups where id = p_play_up_id;
end;
$$;
revoke execute on function public.cancel_play_up(uuid) from public, anon;
grant execute on function public.cancel_play_up(uuid) to authenticated;

-- An admin says whether the athlete played (null to say "not known yet").
create or replace function public.admin_set_play_up_played(p_play_up_id uuid, p_played boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins record games played up' using errcode = '42501';
  end if;
  update public.play_ups
  set played = p_played,
    played_source = case when p_played is null then null else 'admin' end,
    played_set_by = case when p_played is null then null else auth.uid() end,
    played_set_at = case when p_played is null then null else now() end
  where id = p_play_up_id and state = 'in';
  if not found then
    raise exception 'Only an athlete brought in can be marked';
  end if;
end;
$$;
revoke execute on function public.admin_set_play_up_played(uuid, boolean) from public, anon;
grant execute on function public.admin_set_play_up_played(uuid, boolean) to authenticated;

-- PlayHQ's game, for the playhq edge function to read its lineup: admins
-- only, once the game has started.
create or replace function public.play_up_playhq_game(p_fixture_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins check games played up with PlayHQ' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'fixture_id', f.id,
      'playhq_game_id', f.playhq_game_id,
      'tenant', substring(s.url from 'playhq\.com/([a-z0-9-]+)/'),
      'is_home', f.is_home
    )
    from public.fixtures f
    join public.playhq_teams l on l.playhq_team_id = f.playhq_team_id
    join public.playhq_seasons s on s.playhq_season_id = l.playhq_season_id
    where f.id = p_fixture_id
      and f.starts_at <= now()
      and f.playhq_game_id is not null
      and f.playhq_game_id not like 'bye-%'
      and f.is_home is not null
    limit 1
  );
end;
$$;
revoke execute on function public.play_up_playhq_game(uuid) from public, anon;
grant execute on function public.play_up_playhq_game(uuid) to authenticated;

-- A name for matching: lower case, single spaces.
create or replace function public.plain_name(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'));
$$;

-- PlayHQ's lineup for a game (our side's names, from the edge function):
-- each athlete brought in not yet marked is played when the lineup names them
-- (by full name, or preferred first name and last name), and didn't play when
-- it doesn't. An empty lineup changes nothing: PlayHQ doesn't have it.
-- Returns how many were marked.
create or replace function public.admin_play_ups_from_playhq(p_fixture_id uuid, p_names text[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_names text[];
  v_n integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins record games played up' using errcode = '42501';
  end if;
  select coalesce(array_agg(public.plain_name(n)), '{}') into v_names
  from unnest(coalesce(p_names, '{}')) n where public.plain_name(n) <> '';
  if cardinality(v_names) = 0 then
    return 0;
  end if;
  update public.play_ups p
  set played = (
      public.plain_name(pr.full_name) = any(v_names)
      or public.plain_name(coalesce(pr.preferred_name, '') || ' ' ||
        regexp_replace(trim(pr.full_name), '^.*\s', '')) = any(v_names)
    ),
    played_source = 'playhq', played_set_by = auth.uid(), played_set_at = now()
  from public.profiles pr
  where pr.id = p.profile_id and p.fixture_id = p_fixture_id and p.state = 'in' and p.played is null;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;
revoke execute on function public.admin_play_ups_from_playhq(uuid, text[]) from public, anon;
grant execute on function public.admin_play_ups_from_playhq(uuid, text[]) to authenticated;

-- One game's play-ups for its screen: who's brought in or asked, what the
-- caller may do, and the choices when they bring athletes in.
create or replace function public.game_play_ups(p_fixture_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_f public.fixtures;
  v_can boolean;
  v_comp text;
begin
  if not public.playing_up_on() then
    raise exception 'Playing up is off' using errcode = '42501';
  end if;
  select * into v_f from public.fixtures where id = p_fixture_id;
  if not found then
    return null;
  end if;
  v_can := public.can_play_up_for(p_fixture_id);
  v_comp := public.fixture_competition(p_fixture_id);
  if not (v_can or public.is_admin() or exists (
    select 1 from public.play_ups p
    where p.fixture_id = p_fixture_id and p.from_team_id is not null and public.is_head_coach_of(p.from_team_id)
  )) then
    raise exception 'Only admins and the head coaches involved see who plays up' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'fixture', jsonb_build_object('id', v_f.id, 'team_id', v_f.team_id, 'team_name', v_f.team_name,
      'opponent', v_f.opponent, 'round_name', v_f.round_name, 'starts_at', v_f.starts_at,
      'venue', v_f.venue, 'court', v_f.court),
    'competition', (select jsonb_build_object('id', s.playhq_season_id, 'name', s.name)
      from public.playhq_seasons s where s.playhq_season_id = v_comp),
    'can_bring_in', v_can,
    'is_admin', public.is_admin(),
    'ask_first', coalesce((select play_up_ask_first from public.club_settings where id), false),
    'has_moves', exists (select 1 from public.play_up_moves m where m.playhq_season_id = v_comp and m.to_team_id = v_f.team_id),
    'play_ups', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'profile_id', p.profile_id, 'name', coalesce(pr.preferred_name, pr.full_name),
        'from_name', ft.name, 'state', p.state, 'played', p.played,
        'games_played', public.play_up_games_played(p.playhq_season_id, p.profile_id, p.team_id),
        'max_games', (select m.max_games from public.play_up_moves m where m.playhq_season_id = p.playhq_season_id
          and m.from_team_id = p.from_team_id and m.to_team_id = p.team_id),
        'can_answer', public.can_answer_play_up(p.id),
        'escalated', p.state = 'asked' and now() >= public.play_up_escalates_at(p.id)
      ) order by pr.full_name)
      from public.play_ups p
      join public.profiles pr on pr.id = p.profile_id
      left join public.teams ft on ft.id = p.from_team_id
      where p.fixture_id = p_fixture_id
        and (v_can or public.is_admin() or (p.from_team_id is not null and public.is_head_coach_of(p.from_team_id)))
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.game_play_ups(uuid) from public, anon;
grant execute on function public.game_play_ups(uuid) to authenticated;

-- The member's playing-up to-dos and notices for Today:
-- to_answer: asks waiting for them (their athletes' head coach, or admins once
-- an ask has gone to them); told: their athletes playing up in the next 7
-- days; to_confirm: games for an admin to mark.
create or replace function public.play_ups_home()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.playing_up_on() then
    return null;
  end if;
  return jsonb_build_object(
    'to_answer', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'fixture_id', p.fixture_id,
        'name', coalesce(pr.preferred_name, pr.full_name), 'team_name', t.name, 'starts_at', f.starts_at,
        'escalated', now() >= public.play_up_escalates_at(p.id)) order by f.starts_at)
      from public.play_ups p
      join public.profiles pr on pr.id = p.profile_id
      join public.teams t on t.id = p.team_id
      join public.fixtures f on f.id = p.fixture_id
      where p.state = 'asked' and public.fixture_day(p.fixture_id) >= public.club_today()
        and ((p.from_team_id is not null and public.is_head_coach_of(p.from_team_id))
          or (public.is_admin() and now() >= public.play_up_escalates_at(p.id)))
    ), '[]'::jsonb),
    'told', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'fixture_id', p.fixture_id,
        'name', coalesce(pr.preferred_name, pr.full_name), 'team_name', t.name, 'starts_at', f.starts_at)
        order by f.starts_at)
      from public.play_ups p
      join public.profiles pr on pr.id = p.profile_id
      join public.teams t on t.id = p.team_id
      join public.fixtures f on f.id = p.fixture_id
      where p.state = 'in' and p.from_team_id is not null and public.is_head_coach_of(p.from_team_id)
        and public.fixture_day(p.fixture_id) between public.club_today() and public.club_today() + 7
    ), '[]'::jsonb),
    'to_confirm', case when public.is_admin() then (
      select coalesce(jsonb_agg(jsonb_build_object('competition_id', c.playhq_season_id, 'name', c.name, 'count', c.n)), '[]'::jsonb)
      from (
        select s.playhq_season_id, s.name, count(*) as n
        from public.play_ups p
        join public.fixtures f on f.id = p.fixture_id
        join public.playhq_seasons s on s.playhq_season_id = p.playhq_season_id
        where p.state = 'in' and p.played is null and f.starts_at <= now()
        group by s.playhq_season_id, s.name
      ) c
    ) else '[]'::jsonb end
  );
end;
$$;
revoke execute on function public.play_ups_home() from public, anon;
grant execute on function public.play_ups_home() to authenticated;

-- A game that moves day (PlayHQ refresh) moves its places with it.
create or replace function public.fixture_moves_play_up_places()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date;
begin
  if new.starts_at is distinct from old.starts_at then
    v_day := (new.starts_at at time zone public.club_timezone())::date;
    update public.team_temporary_places
    set starts_on = v_day, ends_on = v_day
    where fixture_id = new.id and (starts_on <> v_day or ends_on <> v_day);
    if found then
      perform public.sync_temporary_places();
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.fixture_moves_play_up_places() from public, anon, authenticated;
drop trigger if exists fixtures_move_play_up_places on public.fixtures;
create trigger fixtures_move_play_up_places
  after update of starts_at on public.fixtures
  for each row execute function public.fixture_moves_play_up_places();

-- ---------------------------------------------------------------------------
-- A tour's games: the games of competitions linked to it
-- ---------------------------------------------------------------------------

create or replace function public.tour_games(p_tour_id uuid, p_team_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.can_see_tour_team(p_tour_id, p_team_id) then
    raise exception 'Only the touring team, its parents and admins see this tour' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', f.id, 'opponent', f.opponent, 'round_name', f.round_name,
      'starts_at', f.starts_at, 'time_tbc', f.time_tbc, 'venue', f.venue, 'court', f.court) order by f.starts_at)
    from public.fixtures f
    join public.playhq_teams l on l.playhq_team_id = f.playhq_team_id
    join public.playhq_seasons s on s.playhq_season_id = l.playhq_season_id
    where s.tour_id = p_tour_id and f.team_id = p_team_id
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.tour_games(uuid, uuid) from public, anon;
grant execute on function public.tour_games(uuid, uuid) to authenticated;

commit;
