-- Tests for 20261214100000_tours_play_ups_milestones_keep.sql: how long tours,
-- playing up and milestones are kept, who sets it, and what the nightly
-- clean-up removes (docs/specs/records-and-retention.md, REC-1). Run on a
-- fresh database with the migrations and seed-members.sql loaded. Prints one
-- line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
-- The same checks, first acting as sample member n.
create or replace function pg_temp.m_ok(n text, label text, expression text, expected boolean) returns text language plpgsql as
$$ declare v boolean; begin perform pg_temp.as_member(n); execute 'select ' || expression into v;
   return pg_temp.ok(label, v, expected); end $$;
create or replace function pg_temp.m_eq(n text, label text, expression text, expected text) returns text language plpgsql as
$$ declare v text; begin perform pg_temp.as_member(n); execute 'select (' || expression || ')::text' into v;
   return pg_temp.eq(label, v, expected); end $$;
create or replace function pg_temp.reads() returns text language sql as
$$ select tours_months || ' ' || play_ups_months || ' ' || milestones_months
   from public.tours_play_ups_milestones_keep_months() $$;
create or replace function pg_temp.sets(t integer, p integer, m integer) returns boolean language plpgsql as
$$ begin perform public.admin_set_tours_play_ups_milestones_keep_months(t, p, m); return true;
   exception when others then return false; end $$;
create or replace function pg_temp.tours() returns text language sql as
$$ select coalesce(string_agg(name, ', ' order by name), 'none') from public.tours $$;
create or replace function pg_temp.games_with_play_ups() returns text language sql as
$$ select coalesce(string_agg(distinct f.opponent, ', ' order by f.opponent), 'none')
   from public.play_ups u join public.fixtures f on f.id = u.fixture_id $$;
create or replace function pg_temp.games_with_history() returns text language sql as
$$ select coalesce(string_agg(distinct f.opponent, ', ' order by f.opponent), 'none')
   from public.play_up_history h join public.fixtures f on f.id = h.fixture_id $$;
create or replace function pg_temp.milestones() returns text language sql as
$$ select coalesce(string_agg(title, ', ' order by title), 'none') from public.milestones $$;
create or replace function pg_temp.purge(k text) returns text language sql as
$$ select public.purge_expired_records() ->> k $$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

select pg_temp.ok('anon cannot call ' || f, has_function_privilege('anon', f, 'execute'), false)
from unnest(array['public.tours_play_ups_milestones_keep_months()',
  'public.admin_set_tours_play_ups_milestones_keep_months(integer, integer, integer)',
  'public.purge_expired_records()', 'public.purge_expired_records_before_tours_keep()']) f;
select pg_temp.ok('signed-in members cannot run the clean-up',
  has_function_privilege('authenticated', 'public.purge_expired_records()', 'execute'), false);
select pg_temp.ok('nor the earlier clean-up it wraps',
  has_function_privilege('authenticated', 'public.purge_expired_records_before_tours_keep()', 'execute'), false);
select pg_temp.ok('the nightly job can',
  has_function_privilege('service_role', 'public.purge_expired_records()', 'execute'), true);

-- ---------------------------------------------------------------------------
-- The keep periods: admins only, every kind of member
-- ---------------------------------------------------------------------------

select pg_temp.m_eq('01', 'an admin sees the defaults: tours 1 year, playing up 7 years, milestones for good',
  'pg_temp.reads()', '12 84 0');
select pg_temp.m_eq(v.n, v.who || ' is told nothing about them', 'pg_temp.reads()', null)
from (values ('11', 'a coach'), ('13', 'a manager'), ('14', 'a physio'), ('21', 'a committee member'),
  ('31', 'an athlete under 18'), ('32', 'an adult athlete'), ('41', 'a parent')) as v(n, who);
select pg_temp.m_ok(v.n, v.who || ' cannot change them', 'pg_temp.sets(24, 60, 120)', false)
from (values ('11', 'a coach'), ('13', 'a manager'), ('14', 'a physio'), ('21', 'a committee member'),
  ('31', 'an athlete under 18'), ('32', 'an adult athlete'), ('41', 'a parent')) as v(n, who);
select pg_temp.ok('and they are unchanged',
  (select (retention_tours_months, retention_play_ups_months, retention_milestones_months) = (12, 84, 0)
   from public.club_settings where id), true);

select pg_temp.as_member('01');
select pg_temp.works('an admin keeps tours ' || m || ' months', format('select public.admin_set_tours_play_ups_milestones_keep_months(%s, 84, 0)', m))
from unnest(array[24, 36, 60, 0, 12]) m;
select pg_temp.works('playing up ' || m || ' months', format('select public.admin_set_tours_play_ups_milestones_keep_months(12, %s, 0)', m))
from unnest(array[36, 60, 120, 0, 84]) m;
select pg_temp.works('milestones ' || m || ' months', format('select public.admin_set_tours_play_ups_milestones_keep_months(12, 84, %s)', m))
from unnest(array[60, 120, 240, 0]) m;
select pg_temp.fails('but not tours for 6 months', $$select public.admin_set_tours_play_ups_milestones_keep_months(6, 84, 0)$$);
select pg_temp.fails('or playing up for 1 year', $$select public.admin_set_tours_play_ups_milestones_keep_months(12, 12, 0)$$);
select pg_temp.fails('or milestones for 1 year', $$select public.admin_set_tours_play_ups_milestones_keep_months(12, 84, 12)$$);
select pg_temp.fails('or nothing', $$select public.admin_set_tours_play_ups_milestones_keep_months(null, 84, 0)$$);
select pg_temp.ok('the change is signed',
  (select retention_updated_by_name is not null and retention_updated_at is not null from public.club_settings where id), true);

-- ---------------------------------------------------------------------------
-- The clean-up
-- ---------------------------------------------------------------------------

-- Tours: Old ended 13 months ago; Old on hold too, with Jordan (31) given a
-- task on it; Recent ended 11 months ago.
insert into public.tours (season, name, starts_on, ends_on) values
  (2025, 'Old', (public.club_today() - interval '13 months')::date - 5, (public.club_today() - interval '13 months')::date),
  (2025, 'Old on hold', (public.club_today() - interval '13 months')::date - 5, (public.club_today() - interval '13 months')::date),
  (2025, 'Recent', (public.club_today() - interval '11 months')::date - 5, (public.club_today() - interval '11 months')::date);
insert into public.tour_teams (tour_id, team_id) select id, pg_temp.id('a2') from public.tours;
insert into public.tour_tasks (tour_id, team_id, title, repeats, on_day)
select id, pg_temp.id('a2'), 'Pack the van', 'once', starts_on from public.tours;
insert into public.tour_task_days (task_id, day, assignee_id)
select k.id, k.on_day, case when t.name = 'Old on hold' then pg_temp.id('31') else pg_temp.id('32') end
from public.tour_tasks k join public.tours t on t.id = k.tour_id;
insert into public.team_temporary_places (team_id, profile_id, starts_on, ends_on, tour_id)
select pg_temp.id('a2'), pg_temp.id('32'), starts_on, ends_on, id from public.tours where name = 'Old';

-- Playing up: Kai (32) played up 8 years ago (Comets) and 6 years ago
-- (Flyers), Jordan (31) 8 years ago (Wildcats), each with a place for the day.
insert into public.fixtures (playhq_game_id, playhq_team_id, team_id, team_name, opponent, starts_at, is_home) values
  ('k1', 'pt1', pg_temp.id('a2'), 'Sample Team', 'Comets', now() - interval '8 years', true),
  ('k2', 'pt1', pg_temp.id('a2'), 'Sample Team', 'Flyers', now() - interval '6 years', true),
  ('k3', 'pt1', pg_temp.id('a2'), 'Sample Team', 'Wildcats', now() - interval '8 years', false);
insert into public.team_temporary_places (team_id, profile_id, starts_on, ends_on)
select pg_temp.id('a2'), case when f.opponent = 'Wildcats' then pg_temp.id('31') else pg_temp.id('32') end,
  public.club_day(f.starts_at), public.club_day(f.starts_at)
from public.fixtures f where f.playhq_game_id in ('k1', 'k2', 'k3');
insert into public.play_ups (fixture_id, team_id, from_team_id, profile_id, state, place_id)
select f.id, pg_temp.id('a2'), pg_temp.id('a1'), p.profile_id, 'in', p.id
from public.fixtures f join public.team_temporary_places p
  on p.tour_id is null and p.starts_on = public.club_day(f.starts_at)
 and p.profile_id = case when f.opponent = 'Wildcats' then pg_temp.id('31') else pg_temp.id('32') end
where f.playhq_game_id in ('k1', 'k2', 'k3');

-- Milestones: one reached 6 years ago, one 4 years ago, one for Jordan 6 years ago.
insert into public.milestones (profile_id, kind, title, achieved_on, shown, decided_by_name) values
  (pg_temp.id('32'), 'custom', 'Six years ago', public.club_today() - 365 * 6, true, 'Alex Admin'),
  (pg_temp.id('32'), 'custom', 'Four years ago', public.club_today() - 365 * 4, true, 'Alex Admin'),
  (pg_temp.id('31'), 'custom', 'Jordan six years ago', public.club_today() - 365 * 6, true, 'Alex Admin');

insert into public.concerns (raised_by, raised_by_name, body, about_member_id, about_member_name)
values (pg_temp.id('01'), 'Admin', 'A concern for the keep test', pg_temp.id('31'), 'Jordan Junior');

select pg_temp.eq('with Remove old records off nothing goes', pg_temp.purge('tours'), null);
select pg_temp.eq('no tour', pg_temp.tours(), 'Old, Old on hold, Recent');
select pg_temp.eq('no play-up', pg_temp.games_with_play_ups(), 'Comets, Flyers, Wildcats');
select pg_temp.eq('no milestone', pg_temp.milestones(), 'Four years ago, Jordan six years ago, Six years ago');

update public.club_settings set retention_enabled = true where id;
select pg_temp.eq('turned on, with the defaults, one tour goes', pg_temp.purge('tours'), '1');
select pg_temp.eq('the tour past a year; the one held for Jordan and the recent one stay',
  pg_temp.tours(), 'Old on hold, Recent');
select pg_temp.ok('its team, task, task day and brought-in place went with it',
  (select count(*) from public.tour_teams) = 2 and (select count(*) from public.tour_tasks) = 2
  and (select count(*) from public.tour_task_days) = 2
  and (select count(*) from public.team_temporary_places where tour_id is not null) = 0, true);
select pg_temp.eq('Kai''s play-up from 8 years ago went; the one 6 years ago and Jordan''s held one stay',
  pg_temp.games_with_play_ups(), 'Flyers, Wildcats');
select pg_temp.eq('and its history for the report, with the line taking it away wrote',
  pg_temp.games_with_history(), 'Flyers, Wildcats');
select pg_temp.ok('and the place Kai had for that game',
  (select count(*) from public.team_temporary_places where tour_id is null) = 2, true);
select pg_temp.eq('milestones are kept for good by default', pg_temp.milestones(),
  'Four years ago, Jordan six years ago, Six years ago');
select pg_temp.ok('running it again removes nothing more',
  (select r ->> 'tours' = '0' and r ->> 'play_ups' = '0' and r ->> 'milestones' = '0'
   from (select public.purge_expired_records() r) x), true);

-- Shorter periods remove more; for good keeps everything.
select pg_temp.as_member('01');
select public.admin_set_tours_play_ups_milestones_keep_months(0, 60, 60);
update public.tours set starts_on = (public.club_today() - interval '13 months')::date - 5,
  ends_on = (public.club_today() - interval '13 months')::date where name = 'Recent';
select pg_temp.eq('tours kept for good stay', pg_temp.purge('tours'), '0');
select pg_temp.eq('playing up kept 5 years: the game 6 years ago goes', pg_temp.games_with_play_ups(), 'Wildcats');
select pg_temp.eq('milestones kept 5 years: the one 6 years ago goes, Jordan''s held one stays',
  pg_temp.milestones(), 'Four years ago, Jordan six years ago');

-- Once the concern no longer names Jordan, what was held goes too.
select public.admin_set_tours_play_ups_milestones_keep_months(12, 60, 60);
delete from public.concerns where body = 'A concern for the keep test';
select pg_temp.eq('the held tour goes once the concern is gone', pg_temp.purge('tours'), '2');
select pg_temp.eq('with Jordan''s play-up', pg_temp.games_with_play_ups(), 'none');
select pg_temp.eq('and milestone', pg_temp.milestones(), 'Four years ago');
select pg_temp.ok('no athlete was removed, and the games stay',
  (select count(*) from public.profiles where id in (pg_temp.id('31'), pg_temp.id('32'))) = 2
  and (select count(*) from public.fixtures where playhq_game_id in ('k1', 'k2', 'k3')) = 3, true);
update public.club_settings set retention_enabled = false where id;
