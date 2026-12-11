-- The game day card on Today (Matt, 11 December 2026: "Agreed. Go", "Let's
-- show the score if known", "Allow the coach, manager or admin to add the
-- score if not live on PlayHQ").
--
-- On the day of a PlayHQ game, Today leads with it for the team's own people:
-- a countdown, the opponent, venue and court, what to wear and one line from
-- a coach. Once the game is over the card shows the score, when it is known,
-- and how the team went on its team goals. The club turns it on in Club
-- features ("Game day card", off by default, can run for pilot teams only).
--
-- What this adds (spec GAME-9 to GAME-11):
--   team_kits            a team's usual kit, such as "Home dress, black and gold".
--   game_day_cards       per game: a coach's one line to the team (one way, no
--                        replies), a kit for this game only, and a score the
--                        team's coach, manager or an admin types in when
--                        PlayHQ has none.
--   game_day_card()      everything the card shows, for the people who see it.
--   save_game_day_line(), save_game_day_kit(), save_game_day_score().
--   game_day_playhq_game()  for the playhq edge function: which PlayHQ game
--                        to ask for the score, for the same people only.
--
-- Who sees a card: the team's own people who already see its games on the
-- calendar (is_team_member: its athletes, the parents placed in it, its staff
-- with a current check) and the parents of its athletes. Not admins or the
-- committee as such, like team goals (GOAL-3). The team goals and their
-- outcomes are only in it for those who read team goals (can_view_team_goals).
--
-- Additive: two new tables, reached only through functions; new functions.

begin;

create table if not exists public.team_kits (
  team_id uuid primary key references public.teams (id) on delete cascade,
  kit text not null check (length(btrim(kit)) between 1 and 60),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_by_name text not null,
  updated_at timestamptz not null default now()
);

comment on table public.team_kits is
  'A team''s usual kit for the game day card, such as "Home dress, black and gold" (GAME-10).';

create table if not exists public.game_day_cards (
  fixture_id uuid primary key references public.fixtures (id) on delete cascade,
  -- A coach's one line to the team for this game. One way: nobody replies.
  coach_line text check (coach_line is null or length(btrim(coach_line)) between 1 and 120),
  line_by uuid references public.profiles (id) on delete set null,
  line_by_name text,
  line_by_title text,
  line_at timestamptz,
  -- What to wear for this game only, in place of the team's usual kit.
  kit text check (kit is null or length(btrim(kit)) between 1 and 60),
  -- The score, typed in by the team's coach, manager or an admin when PlayHQ
  -- has none. PlayHQ's own score is never stored here.
  our_score int check (our_score between 0 and 300),
  their_score int check (their_score between 0 and 300),
  score_by uuid references public.profiles (id) on delete set null,
  score_by_name text,
  score_at timestamptz,
  updated_at timestamptz not null default now(),
  check ((our_score is null) = (their_score is null))
);

comment on table public.game_day_cards is
  'Per PlayHQ game: a coach''s one line to the team, a kit for this game, and a score typed in when PlayHQ has none (GAME-9 to GAME-11).';

alter table public.team_kits enable row level security;
alter table public.game_day_cards enable row level security;

-- Reached only through the functions below.
revoke all on public.team_kits from public, anon, authenticated;
revoke all on public.game_day_cards from public, anon, authenticated;
grant all on public.team_kits to service_role;
grant all on public.game_day_cards to service_role;

drop policy if exists "no AI assistant sign-ins" on public.team_kits;
create policy "no AI assistant sign-ins" on public.team_kits as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
drop policy if exists "no AI assistant sign-ins" on public.game_day_cards;
create policy "no AI assistant sign-ins" on public.game_day_cards as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));

-- ---------------------------------------------------------------------------
-- Who
-- ---------------------------------------------------------------------------

-- Whether the signed-in member sees this game's card: the switch is on for
-- them, it is a game (not a bye) of a team, and they are the team's own
-- people or the parent of one of its athletes.
create or replace function public.may_see_game_day(p_fixture_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and not public.is_agent_session()
    and public.is_approved()
    and public.feature_on_for(auth.uid(), 'gameDayCard', false)
    and exists (
      select 1 from public.fixtures f
      where f.id = p_fixture_id
        and f.team_id is not null
        and f.opponent is not null
        and (
          public.is_team_member(f.team_id)
          or exists (
            select 1 from public.team_members a
            where a.team_id = f.team_id and a.team_role = 'athlete'
              and public.is_guardian_of(auth.uid(), a.profile_id)
          )
        )
    );
$$;

-- Whether the signed-in member is one of the team's coaches (or managers,
-- when p_managers) with a current check.
create or replace function public.game_day_staff(p_fixture_id uuid, p_managers boolean)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.may_see_game_day(p_fixture_id)
    and public.can_work_with_children()
    and exists (
      select 1 from public.fixtures f
      join public.team_members m on m.team_id = f.team_id and m.profile_id = auth.uid()
      where f.id = p_fixture_id
        and (m.team_role = 'coach' or (p_managers and m.team_role = 'manager'))
    );
$$;

-- Who may type in the score: the team's coaches and managers, and admins.
create or replace function public.may_score_game_day(p_fixture_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.game_day_staff(p_fixture_id, true)
    or (
      auth.uid() is not null
      and not public.is_agent_session()
      and public.is_admin()
      and public.feature_on_for(auth.uid(), 'gameDayCard', false)
      and exists (
        select 1 from public.fixtures f
        where f.id = p_fixture_id and f.team_id is not null and f.opponent is not null
      )
    );
$$;

revoke execute on function public.may_see_game_day(uuid) from public, anon;
revoke execute on function public.game_day_staff(uuid, boolean) from public, anon;
revoke execute on function public.may_score_game_day(uuid) from public, anon;
grant execute on function public.may_see_game_day(uuid) to authenticated;
grant execute on function public.game_day_staff(uuid, boolean) to authenticated;
grant execute on function public.may_score_game_day(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- What the card shows
-- ---------------------------------------------------------------------------

-- For the team's own people (on_team), and for an admin adding the score,
-- who gets the game, the kit and the score only. Today shows the card only
-- when on_team.

create or replace function public.game_day_card(p_fixture_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_fixture public.fixtures;
  v_card public.game_day_cards;
  v_usual text;
  v_goals boolean;
  v_mine boolean;
begin
  v_mine := public.may_see_game_day(p_fixture_id);
  -- An admin who isn't on the team opens it only to add the score: no
  -- coach's line and no team goals (GOAL-3).
  if not v_mine and not public.may_score_game_day(p_fixture_id) then
    raise exception 'Only the team’s own people see its game day card' using errcode = '42501';
  end if;
  select * into v_fixture from public.fixtures where id = p_fixture_id;
  select * into v_card from public.game_day_cards where fixture_id = p_fixture_id;
  select kit into v_usual from public.team_kits where team_id = v_fixture.team_id;
  v_goals := public.can_view_team_goals(p_fixture_id);

  return jsonb_build_object(
    'fixture_id', v_fixture.id,
    'team_name', v_fixture.team_name,
    'opponent', v_fixture.opponent,
    'starts_at', v_fixture.starts_at,
    'on_team', v_mine,
    'coach_line', case when v_mine then v_card.coach_line end,
    'line_by_name', case when v_mine then v_card.line_by_name end,
    'line_by_title', case when v_mine then v_card.line_by_title end,
    'kit', coalesce(v_card.kit, v_usual),
    'usual_kit', v_usual,
    'game_kit', v_card.kit,
    'our_score', v_card.our_score,
    'their_score', v_card.their_score,
    'score_by_name', v_card.score_by_name,
    'team_goals', case when v_goals then coalesce((
      select jsonb_agg(jsonb_build_object('body', g.body, 'outcome', g.outcome) order by g.created_at, g.id)
      from public.team_game_goals g where g.fixture_id = p_fixture_id
    ), '[]'::jsonb) end,
    'team_review', case when v_goals then (
      select g.review from public.team_game_goals g
      where g.fixture_id = p_fixture_id and g.review is not null
      order by g.reviewed_at desc nulls last limit 1
    ) end,
    'can_edit_line', public.game_day_staff(p_fixture_id, false),
    'can_edit_kit', public.game_day_staff(p_fixture_id, true),
    'can_add_score', public.may_score_game_day(p_fixture_id)
  );
end;
$$;

revoke execute on function public.game_day_card(uuid) from public, anon;
grant execute on function public.game_day_card(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Changing it
-- ---------------------------------------------------------------------------

-- A coach's one line to the team. Empty takes it away.
create or replace function public.save_game_day_line(p_fixture_id uuid, p_line text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_line text := nullif(btrim(coalesce(p_line, '')), '');
  v_title text;
begin
  if not public.game_day_staff(p_fixture_id, false) then
    raise exception 'Only the team’s coaches write its game day line' using errcode = '42501';
  end if;
  if length(v_line) > 120 then
    raise exception 'Keep the line to 120 characters';
  end if;
  select case m.coach_title when 'head_coach' then 'Head coach' when 'assistant_coach' then 'Assistant coach' else 'Coach' end
    into v_title
  from public.fixtures f
  join public.team_members m on m.team_id = f.team_id and m.profile_id = auth.uid() and m.team_role = 'coach'
  where f.id = p_fixture_id
  limit 1;

  insert into public.game_day_cards as c (fixture_id, coach_line, line_by, line_by_name, line_by_title, line_at)
  values (p_fixture_id, v_line, auth.uid(), public.my_display_name(), v_title, now())
  on conflict (fixture_id) do update set
    coach_line = excluded.coach_line,
    line_by = excluded.line_by,
    line_by_name = excluded.line_by_name,
    line_by_title = excluded.line_by_title,
    line_at = excluded.line_at,
    updated_at = now();
end;
$$;

-- What to wear: for this game only, or (p_usual) as the team's usual kit,
-- which also clears this game's own. Empty takes this game's kit away.
create or replace function public.save_game_day_kit(p_fixture_id uuid, p_kit text, p_usual boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kit text := nullif(btrim(coalesce(p_kit, '')), '');
  v_team uuid;
begin
  if not public.game_day_staff(p_fixture_id, true) then
    raise exception 'Only the team’s coaches and managers choose what to wear' using errcode = '42501';
  end if;
  if length(v_kit) > 60 then
    raise exception 'Keep the kit to 60 characters';
  end if;
  if p_usual then
    if v_kit is null then
      raise exception 'Write the team’s usual kit first';
    end if;
    select team_id into v_team from public.fixtures where id = p_fixture_id;
    insert into public.team_kits as k (team_id, kit, updated_by, updated_by_name)
    values (v_team, v_kit, auth.uid(), public.my_display_name())
    on conflict (team_id) do update set
      kit = excluded.kit, updated_by = excluded.updated_by,
      updated_by_name = excluded.updated_by_name, updated_at = now();
    update public.game_day_cards set kit = null, updated_at = now() where fixture_id = p_fixture_id;
    return;
  end if;

  insert into public.game_day_cards as c (fixture_id, kit)
  values (p_fixture_id, v_kit)
  on conflict (fixture_id) do update set kit = excluded.kit, updated_at = now();
end;
$$;

-- The score, once the game has started, when PlayHQ has none. Both empty
-- takes it away.
create or replace function public.save_game_day_score(p_fixture_id uuid, p_ours int, p_theirs int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_starts timestamptz;
begin
  if not public.may_score_game_day(p_fixture_id) then
    raise exception 'Only the team’s coaches and managers, and admins, add the score' using errcode = '42501';
  end if;
  if (p_ours is null) <> (p_theirs is null) then
    raise exception 'Add both scores';
  end if;
  if p_ours is not null and (p_ours not between 0 and 300 or p_theirs not between 0 and 300) then
    raise exception 'A score is a number from 0 to 300';
  end if;
  select starts_at into v_starts from public.fixtures where id = p_fixture_id;
  if now() < v_starts then
    raise exception 'Add the score once the game has started';
  end if;

  insert into public.game_day_cards as c (fixture_id, our_score, their_score, score_by, score_by_name, score_at)
  values (p_fixture_id, p_ours, p_theirs,
    case when p_ours is null then null else auth.uid() end,
    case when p_ours is null then null else public.my_display_name() end,
    case when p_ours is null then null else now() end)
  on conflict (fixture_id) do update set
    our_score = excluded.our_score,
    their_score = excluded.their_score,
    score_by = excluded.score_by,
    score_by_name = excluded.score_by_name,
    score_at = excluded.score_at,
    updated_at = now();
end;
$$;

revoke execute on function public.save_game_day_line(uuid, text) from public, anon;
revoke execute on function public.save_game_day_kit(uuid, text, boolean) from public, anon;
revoke execute on function public.save_game_day_score(uuid, int, int) from public, anon;
grant execute on function public.save_game_day_line(uuid, text) to authenticated;
grant execute on function public.save_game_day_kit(uuid, text, boolean) to authenticated;
grant execute on function public.save_game_day_score(uuid, int, int) to authenticated;

-- ---------------------------------------------------------------------------
-- PlayHQ's score, for the playhq edge function
-- ---------------------------------------------------------------------------

-- Which PlayHQ game to ask for the score, for someone who sees the card (or
-- an admin adding the score),
-- once the game has started. Null when there's nothing to ask (no PlayHQ game,
-- not started). The function passes back only the two totals: no players.
create or replace function public.game_day_playhq_game(p_fixture_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.may_see_game_day(p_fixture_id) and not public.may_score_game_day(p_fixture_id) then
    raise exception 'Only the team’s own people see its game day card' using errcode = '42501';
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

revoke execute on function public.game_day_playhq_game(uuid) from public, anon;
grant execute on function public.game_day_playhq_game(uuid) to authenticated;

commit;
