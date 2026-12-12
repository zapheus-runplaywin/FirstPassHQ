-- The playing up report: every ask to bring an athlete in for a game, who
-- released or declined it, how long it took and whether it went to the
-- admins, and every athlete brought in without an ask (docs/specs/playing-up.md,
-- PLAY-7; Matt, 12 December 2026: "Committee report on athlete request and
-- releases for playing up").
--
-- play_ups keeps only where each play-up stands now: a declined ask is
-- replaced when the athlete is asked again, and a take-back removes the row.
-- So a trigger writes each step to play_up_history as it happens, and the
-- report reads that. Admins and committee members with a current check read
-- it (can_read_reports(), the other governance reports' rule), while Playing
-- up is on. It names athletes, teams and games only: nothing about health or
-- development.
--
-- Additive only: a new table, a trigger and functions. The history starts
-- with the play-ups there are now; no existing row changes.

-- ---------------------------------------------------------------------------
-- The history
-- ---------------------------------------------------------------------------

create table if not exists public.play_up_history (
  id uuid primary key default gen_random_uuid(),
  -- The play-up it is about. Not a link: a take-back removes the play-up.
  play_up_id uuid not null,
  fixture_id uuid not null references public.fixtures (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  from_team_id uuid references public.teams (id) on delete set null,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  playhq_season_id text references public.playhq_seasons (playhq_season_id) on delete set null,
  -- asked: a head coach asked the athlete's own head coach; brought_in: in
  -- without an ask; released, declined: the ask's answer; taken_back: an ask
  -- taken back before it was answered; taken_off: an athlete brought in or
  -- released taken off the game.
  action text not null,
  by_id uuid references public.profiles (id) on delete set null,
  happened_at timestamptz not null default now(),
  -- For an ask: when it goes to the admins if nobody answers.
  escalates_at timestamptz,
  -- For an answer: given by an admin who isn't the athlete's own head coach.
  by_admin boolean not null default false,
  constraint play_up_history_action check (action in
    ('asked', 'brought_in', 'released', 'declined', 'taken_back', 'taken_off'))
);
create index if not exists play_up_history_play_up_idx on public.play_up_history (play_up_id);
create index if not exists play_up_history_fixture_idx on public.play_up_history (fixture_id);
create index if not exists play_up_history_profile_idx on public.play_up_history (profile_id);
alter table public.play_up_history enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.play_up_history;
create policy "no AI assistant sign-ins" on public.play_up_history
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
revoke all on public.play_up_history from public, anon, authenticated;
grant all on public.play_up_history to service_role;

-- When an ask made at p_at for a game goes to the admins: 24 hours later, or
-- 7 am on game day if that's sooner (as play_up_escalates_at).
create or replace function public.play_up_escalation_time(p_fixture_id uuid, p_at timestamptz)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select least(
    p_at + interval '24 hours',
    (public.fixture_day(p_fixture_id) + time '07:00') at time zone public.club_timezone()
  );
$$;
revoke execute on function public.play_up_escalation_time(uuid, timestamptz) from public, anon, authenticated;

-- Writes each step of a play-up to the history.
create or replace function public.play_up_history_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_by uuid;
begin
  if tg_op = 'INSERT' then
    insert into public.play_up_history (play_up_id, fixture_id, team_id, from_team_id, profile_id,
      playhq_season_id, action, by_id, happened_at, escalates_at)
    values (new.id, new.fixture_id, new.team_id, new.from_team_id, new.profile_id, new.playhq_season_id,
      case when new.state = 'asked' then 'asked' else 'brought_in' end, new.asked_by, new.asked_at,
      case when new.state = 'asked' then public.play_up_escalation_time(new.fixture_id, new.asked_at) end);
    return new;
  elsif tg_op = 'UPDATE' then
    if old.state = 'asked' and new.state in ('in', 'declined') then
      insert into public.play_up_history (play_up_id, fixture_id, team_id, from_team_id, profile_id,
        playhq_season_id, action, by_id, happened_at, by_admin)
      values (new.id, new.fixture_id, new.team_id, new.from_team_id, new.profile_id, new.playhq_season_id,
        case when new.state = 'in' then 'released' else 'declined' end, new.answered_by,
        coalesce(new.answered_at, now()),
        new.answered_by is not null and new.from_team_id is not null and not exists (
          select 1 from public.team_members tm
          where tm.team_id = new.from_team_id and tm.profile_id = new.answered_by
            and tm.team_role = 'coach' and tm.coach_title = 'head_coach' and tm.temporary_place_id is null));
    end if;
    return new;
  else
    -- A declined ask removed when the athlete is asked again isn't a step,
    -- and nothing is written when the game or the member themselves is gone.
    if old.state = 'declined'
      or not exists (select 1 from public.fixtures where id = old.fixture_id)
      or not exists (select 1 from public.profiles where id = old.profile_id)
      or not exists (select 1 from public.teams where id = old.team_id) then
      return old;
    end if;
    v_by := auth.uid();
    insert into public.play_up_history (play_up_id, fixture_id, team_id, from_team_id, profile_id,
      playhq_season_id, action, by_id)
    values (old.id, old.fixture_id, old.team_id,
      (select id from public.teams where id = old.from_team_id), old.profile_id,
      (select playhq_season_id from public.playhq_seasons where playhq_season_id = old.playhq_season_id),
      case when old.state = 'asked' then 'taken_back' else 'taken_off' end,
      (select id from public.profiles where id = v_by));
    return old;
  end if;
end;
$$;
revoke execute on function public.play_up_history_write() from public, anon, authenticated;

drop trigger if exists play_ups_history on public.play_ups;
create trigger play_ups_history
  after insert or update of state or delete on public.play_ups
  for each row execute function public.play_up_history_write();

-- The play-ups there are now start the history.
insert into public.play_up_history (play_up_id, fixture_id, team_id, from_team_id, profile_id,
  playhq_season_id, action, by_id, happened_at, escalates_at)
select p.id, p.fixture_id, p.team_id, p.from_team_id, p.profile_id, p.playhq_season_id,
  case when p.state = 'in' and p.answered_by is not distinct from p.asked_by and p.answered_at = p.asked_at
         then 'brought_in'
       else 'asked' end,
  p.asked_by, p.asked_at,
  public.play_up_escalation_time(p.fixture_id, p.asked_at)
from public.play_ups p
where not exists (select 1 from public.play_up_history h where h.play_up_id = p.id);

insert into public.play_up_history (play_up_id, fixture_id, team_id, from_team_id, profile_id,
  playhq_season_id, action, by_id, happened_at)
select p.id, p.fixture_id, p.team_id, p.from_team_id, p.profile_id, p.playhq_season_id,
  case when p.state = 'in' then 'released' else 'declined' end, p.answered_by, p.answered_at
from public.play_ups p
where p.answered_at is not null
  and exists (select 1 from public.play_up_history h where h.play_up_id = p.id and h.action = 'asked')
  and not exists (select 1 from public.play_up_history h
                  where h.play_up_id = p.id and h.action in ('released', 'declined'));

-- ---------------------------------------------------------------------------
-- The report
-- ---------------------------------------------------------------------------

-- One season's play-ups, one line each: the game, the athlete and teams, who
-- asked or brought them in and when, the answer, who gave it and when,
-- whether the ask went to the admins (answered by an admin who isn't the
-- athlete's own head coach, or still waiting after the time it goes to
-- them), whether it was taken back or off, and whether the athlete played.
create or replace function public.play_up_report(p_season integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.can_read_reports() then
    raise exception 'Only admins and committee members with a current check read the reports'
      using errcode = '42501';
  end if;
  if not public.playing_up_on() then
    raise exception 'Playing up is off for this club';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', s.play_up_id,
      'fixture_id', s.fixture_id,
      'game_day', public.fixture_day(s.fixture_id),
      'opponent', f.opponent,
      'competition', c.name,
      'team', t.name,
      'from_team', ft.name,
      'athlete_id', s.profile_id,
      'athlete', coalesce(nullif(ap.full_name, ''), 'Former member'),
      'asked', s.action = 'asked',
      'asked_by', coalesce(nullif(bp.full_name, ''), 'Former member'),
      'asked_at', s.happened_at,
      'escalates_at', s.escalates_at,
      'answer', a.action,
      'answered_by', case when a.id is not null then coalesce(nullif(ab.full_name, ''), 'Former member') end,
      'answered_at', a.happened_at,
      'answered_by_admin', coalesce(a.by_admin, false),
      'went_to_admins', s.action = 'asked' and (
        coalesce(a.by_admin, false)
        or (a.id is null and e.id is null and s.escalates_at <= now())
        or (a.id is null and e.id is not null and s.escalates_at <= e.happened_at)
        or (a.id is not null and s.escalates_at <= a.happened_at)),
      'ended', e.action,
      'ended_by', case when e.id is not null then coalesce(nullif(eb.full_name, ''), 'Former member') end,
      'ended_at', e.happened_at,
      'played', p.played
    ) order by public.fixture_day(s.fixture_id) desc, t.name, ap.full_name, s.happened_at)
    from public.play_up_history s
    join public.fixtures f on f.id = s.fixture_id
    join public.teams t on t.id = s.team_id
    left join public.teams ft on ft.id = s.from_team_id
    left join public.playhq_seasons c on c.playhq_season_id = s.playhq_season_id
    left join public.profiles ap on ap.id = s.profile_id
    left join public.profiles bp on bp.id = s.by_id
    left join lateral (
      select h.* from public.play_up_history h
      where h.play_up_id = s.play_up_id and h.action in ('released', 'declined')
      order by h.happened_at limit 1
    ) a on true
    left join public.profiles ab on ab.id = a.by_id
    left join lateral (
      select h.* from public.play_up_history h
      where h.play_up_id = s.play_up_id and h.action in ('taken_back', 'taken_off')
      order by h.happened_at limit 1
    ) e on true
    left join public.profiles eb on eb.id = e.by_id
    left join public.play_ups p on p.id = s.play_up_id
    where s.action in ('asked', 'brought_in') and t.season = p_season
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.play_up_report(integer) from public, anon;
grant execute on function public.play_up_report(integer) to authenticated;

-- The seasons the report can show: those with play-ups, newest first.
create or replace function public.play_up_report_seasons()
returns integer[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(distinct t.season order by t.season desc), '{}')
  from public.play_up_history h
  join public.teams t on t.id = h.team_id
  where public.can_read_reports() and public.playing_up_on();
$$;
revoke execute on function public.play_up_report_seasons() from public, anon;
grant execute on function public.play_up_report_seasons() to authenticated;
