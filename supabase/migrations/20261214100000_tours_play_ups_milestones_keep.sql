-- Keep periods for tours, playing up and milestones (Matt, 14 December 2026,
-- thread "Review docs and specs against the code": "Add keep periods with
-- defaults"; docs/specs/records-and-retention.md, REC-1).
--
-- These three came after the keep periods were set up, so "Remove old
-- records" never removed them. Each gets its own period under Record keeping:
--   - tours, with their rosters, tasks and the places brought-in athletes
--     had: 1 year after the tour's last day (1, 2, 3 or 5 years, or for good);
--   - playing up, every play-up and its history for the report: 7 years
--     after the game (3, 5, 7 or 10 years, or for good), with the
--     temporary places given for games;
--   - milestones: for good (or 5, 10 or 20 years after the day it was
--     reached).
-- As with every keep period, nothing goes until an admin turns on "Remove old
-- records" (REC-2), and nothing about a member named in a concern goes while
-- a concern names them (legal hold). A tour stays while anyone on it is on
-- hold.
--
-- Nothing is removed by this migration: it adds three settings, the functions
-- to read and save them, and a wrapper on the nightly clean-up.

begin;

alter table public.club_settings
  add column if not exists retention_tours_months integer not null default 12
    check (retention_tours_months >= 0),
  add column if not exists retention_play_ups_months integer not null default 84
    check (retention_play_ups_months >= 0),
  -- 0 keeps them for good.
  add column if not exists retention_milestones_months integer not null default 0
    check (retention_milestones_months >= 0);

-- The three periods, for admins. 0 means for good.
create or replace function public.tours_play_ups_milestones_keep_months()
returns table (tours_months integer, play_ups_months integer, milestones_months integer)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(s.retention_tours_months, 12),
         coalesce(s.retention_play_ups_months, 84),
         coalesce(s.retention_milestones_months, 0)
  from (select 1) as one
  left join public.club_settings s on s.id
  where public.is_admin();
$$;
revoke execute on function public.tours_play_ups_milestones_keep_months() from public, anon;
grant execute on function public.tours_play_ups_milestones_keep_months() to authenticated;

create or replace function public.admin_set_tours_play_ups_milestones_keep_months(
  p_tours_months integer,
  p_play_ups_months integer,
  p_milestones_months integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.club_settings;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change how long records are kept';
  end if;
  select * into s from public.club_settings where id;
  if not public.retention_choice_ok(p_tours_months, array[12, 24, 36, 60, 0], s.retention_tours_months) then
    raise exception 'Tours can be kept 1, 2, 3 or 5 years after they end, or for good';
  end if;
  if not public.retention_choice_ok(p_play_ups_months, array[36, 60, 84, 120, 0], s.retention_play_ups_months) then
    raise exception 'Playing up can be kept 3, 5, 7 or 10 years after the game, or for good';
  end if;
  if not public.retention_choice_ok(p_milestones_months, array[0, 60, 120, 240], s.retention_milestones_months) then
    raise exception 'Milestones can be kept 5, 10 or 20 years, or for good';
  end if;
  insert into public.club_settings (id) values (true) on conflict (id) do nothing;
  update public.club_settings
  set retention_tours_months = p_tours_months,
      retention_play_ups_months = p_play_ups_months,
      retention_milestones_months = p_milestones_months,
      retention_updated_by_name = public.member_display_name(auth.uid()),
      retention_updated_at = now()
  where id;
end;
$$;
revoke execute on function public.admin_set_tours_play_ups_milestones_keep_months(integer, integer, integer) from public, anon;
grant execute on function public.admin_set_tours_play_ups_milestones_keep_months(integer, integer, integer) to authenticated;

-- The nightly clean-up removes them too, after everything it removed before.
do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'purge_expired_records_before_tours_keep'
  ) then
    alter function public.purge_expired_records() rename to purge_expired_records_before_tours_keep;
  end if;
end;
$$;
revoke execute on function public.purge_expired_records_before_tours_keep() from public, anon, authenticated;

create or replace function public.purge_expired_records()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.club_settings;
  v_result jsonb;
  v_tours int := 0;
  v_play_ups int := 0;
  v_history int := 0;
  v_places int := 0;
  v_milestones int := 0;
  v_tours_before date;
  v_play_ups_before date;
begin
  v_result := public.purge_expired_records_before_tours_keep();
  if not coalesce((v_result ->> 'enabled')::boolean, false) then
    return v_result;
  end if;
  select * into s from public.club_settings where id;

  -- Tours, with their teams, tasks, task days, "not touring" marks and the
  -- places of athletes brought in (all go with the tour).
  if s.retention_tours_months > 0 then
    v_tours_before := (public.club_today() - make_interval(months => s.retention_tours_months))::date;
    delete from public.tours t
    where t.ends_on < v_tours_before
      and not exists (
        select 1 from public.tour_tasks k
        join public.tour_task_days d on d.task_id = k.id
        where k.tour_id = t.id
          and (public.on_legal_hold(d.assignee_id) or public.on_legal_hold(d.done_by))
      )
      and not exists (
        select 1 from public.team_temporary_places p
        where p.tour_id = t.id and public.on_legal_hold(p.profile_id)
      )
      and not exists (
        select 1 from public.tour_not_touring x
        where x.tour_id = t.id and public.on_legal_hold(x.profile_id)
      );
    get diagnostics v_tours = row_count;
  end if;

  -- Playing up: the play-ups of games that long ago, then their history
  -- (taking a play-up away writes one more history line, which goes too),
  -- then the temporary places given for games.
  if s.retention_play_ups_months > 0 then
    v_play_ups_before := (public.club_today() - make_interval(months => s.retention_play_ups_months))::date;
    delete from public.play_ups u
    using public.fixtures f
    where f.id = u.fixture_id
      and public.club_day(f.starts_at) < v_play_ups_before
      and not public.on_legal_hold(u.profile_id);
    get diagnostics v_play_ups = row_count;

    delete from public.play_up_history h
    using public.fixtures f
    where f.id = h.fixture_id
      and public.club_day(f.starts_at) < v_play_ups_before
      and not public.on_legal_hold(h.profile_id);
    get diagnostics v_history = row_count;

    delete from public.team_temporary_places p
    where p.tour_id is null
      and p.ends_on < v_play_ups_before
      and not public.on_legal_hold(p.profile_id);
    get diagnostics v_places = row_count;
  end if;

  if s.retention_milestones_months > 0 then
    delete from public.milestones m
    where m.achieved_on < (public.club_today() - make_interval(months => s.retention_milestones_months))::date
      and not public.on_legal_hold(m.profile_id);
    get diagnostics v_milestones = row_count;
  end if;

  return v_result || jsonb_build_object(
    'tours', v_tours,
    'play_ups', v_play_ups,
    'play_up_history', v_history,
    'game_places', v_places,
    'milestones', v_milestones
  );
end;
$$;
revoke execute on function public.purge_expired_records() from public, anon, authenticated;
grant execute on function public.purge_expired_records() to service_role;

commit;
