-- Tests for 20261213300000_playing_up_report.sql: the playing up report,
-- every ask with its answer, who gave it and whether it went to the admins,
-- and every athlete brought in without an ask, kept as a history even when a
-- play-up is taken back or asked again (docs/specs/playing-up.md, PLAY-7).
-- Admins and committee members with a current check read it; nobody else.
-- Run on a fresh database with the migrations and seed-members.sql loaded.
-- Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned

create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.m(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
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
create temp table ids (name text primary key, id uuid);
grant all on ids to public;
create or replace function pg_temp.get(n text) returns uuid language sql as $$ select id from ids where name = n $$;
create or replace function pg_temp.in_team(p_team text, p_member text) returns text language sql as
$$ select coalesce(string_agg(case when temporary_place_id is null then 'permanent' else 'temporary' end, ','), 'none')
   from public.team_members
   where team_id = ('00000000-0000-0000-0000-0000000000' || p_team)::uuid
     and profile_id = ('00000000-0000-0000-0000-0000000000' || p_member)::uuid and team_role = 'athlete' $$;
create or replace function pg_temp.choices(p_game text) returns text language sql as
$$ select coalesce(string_agg((c ->> 'name') || ' ' || (c ->> 'played') || '/' || coalesce(c ->> 'max_games', '-'), ', ' order by c ->> 'name'), '')
   from jsonb_array_elements(public.play_up_choices((select id from ids where name = p_game))) c $$;
create or replace function pg_temp.home(p_key text) returns text language sql as
$$ select coalesce(string_agg(x ->> 'name', ', ' order by x ->> 'name'), '')
   from jsonb_array_elements(public.play_ups_home() -> p_key) x $$;
create or replace function pg_temp.state(p_game text, p_member text) returns text language sql as
$$ select coalesce((select state || ',' || coalesce(played::text, 'unknown') from public.play_ups
   where fixture_id = (select id from ids where name = p_game)
     and profile_id = ('00000000-0000-0000-0000-0000000000' || p_member)::uuid), 'none') $$;

insert into public.club_settings (id) values (true) on conflict do nothing;

-- Sample Team (a2, Casey head coach) plays up from Team B (a3: Morgan head
-- coach, Kai and Riley athletes). Team C (a4) has no move. Drew is an
-- assistant coach.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000051', 'riley@example.test', now());
update public.profiles set status = 'approved', role = 'athlete', full_name = 'Riley Reserve',
  preferred_name = 'Ri', date_of_birth = public.club_today() - interval '20 years', verified_at = now()
  where id = pg_temp.m('51');
insert into public.teams (id, name, kind, squad_id, sort_order) values
  ('00000000-0000-0000-0000-0000000000a3', 'Team B', 'team', '00000000-0000-0000-0000-0000000000a1', 3),
  ('00000000-0000-0000-0000-0000000000a4', 'Team C', 'team', '00000000-0000-0000-0000-0000000000a1', 4);
insert into public.team_members (team_id, profile_id, team_role, coach_title, selection) values
  (pg_temp.m('a3'), pg_temp.m('42'), 'coach', 'head_coach', null),
  (pg_temp.m('a3'), pg_temp.m('32'), 'athlete', null, 'touring'),
  (pg_temp.m('a3'), pg_temp.m('51'), 'athlete', null, 'touring'),
  (pg_temp.m('a2'), pg_temp.m('12'), 'coach', 'assistant_coach', null)
on conflict do nothing;

-- Two PlayHQ competitions in the season, Sample Team's games in the first.
insert into public.playhq_seasons (playhq_season_id, name, url, season) values
  ('comp1', 'Winter League', 'https://www.playhq.com/netball-australia/org/x/winter/comp1', (select season from public.teams where id = pg_temp.m('a2'))),
  ('comp2', 'Preseason Cup', 'https://www.playhq.com/netball-australia/org/x/pre/comp2', (select season from public.teams where id = pg_temp.m('a2')));
insert into public.playhq_teams (playhq_team_id, playhq_season_id, playhq_name, team_id) values
  ('pt1', 'comp1', 'Sample Team', pg_temp.m('a2'));
insert into public.fixtures (playhq_game_id, playhq_team_id, team_id, team_name, opponent, starts_at, is_home) values
  ('g1', 'pt1', pg_temp.m('a2'), 'Sample Team', 'Wildcats', (public.club_today() + 2 + time '14:00') at time zone public.club_timezone(), true),
  ('g2', 'pt1', pg_temp.m('a2'), 'Sample Team', 'Comets', now() - interval '1 minute', false),
  ('g3', 'pt1', pg_temp.m('a2'), 'Sample Team', 'Flyers', now() - interval '8 days', true);
insert into ids select 'game', id from public.fixtures where playhq_game_id = 'g1';
insert into ids select 'today', id from public.fixtures where playhq_game_id = 'g2';
insert into ids select 'past', id from public.fixtures where playhq_game_id = 'g3';

create or replace function pg_temp.reads(q text) returns bigint language plpgsql as
$$ declare n bigint;
   begin
     set local role authenticated;
     execute 'select count(*) from (' || q || ') t' into n;
     reset role;
     return n;
   exception when others then
     reset role;
     return -1;
   end $$;
-- The report's lines as "athlete game answer by-admin went-to-admins ended".
create or replace function pg_temp.lines() returns text language sql as
$$ select coalesce(string_agg(
     (r ->> 'athlete') || ' ' || (r ->> 'opponent') || ' ' ||
     case when (r ->> 'asked')::boolean then 'asked' else 'brought_in' end || '>' ||
     coalesce(r ->> 'answer', '-') || ' ' || (r ->> 'answered_by_admin') || ' ' ||
     (r ->> 'went_to_admins') || ' ' || coalesce(r ->> 'ended', '-'),
     '; ' order by r ->> 'opponent', r ->> 'athlete', r ->> 'asked_at'), '')
   from jsonb_array_elements(public.play_up_report((select season from public.teams where id = pg_temp.m('a2')))) r $$;

-- The league's move, Playing up on, and asking first.
select pg_temp.as_member('01');
select public.admin_save_play_up_move('comp1', pg_temp.m('a3'), pg_temp.m('a2'), 4);
update public.club_settings set features = features || '{"playingUp": true}'::jsonb where id;
select public.admin_set_play_up_ask_first(true);

-- ---------------------------------------------------------------------------
-- Who reads it
-- ---------------------------------------------------------------------------
select pg_temp.ok('signed-out visitors cannot read the report', has_function_privilege('anon', 'public.play_up_report(integer)', 'execute'), false);
select pg_temp.as_member('11');
select pg_temp.ok('members cannot read the history directly', pg_temp.reads('select * from public.play_up_history') = -1, true);

-- ---------------------------------------------------------------------------
-- Asks, answers and take-backs
-- ---------------------------------------------------------------------------
-- Casey asks for Kai, and Morgan (Kai's head coach) releases him.
insert into ids select 'kai', public.bring_in_for_game(pg_temp.get('game'), pg_temp.m('32'));
-- Casey asks for Riley, nobody answers in time, and an admin declines.
insert into ids select 'ri', public.bring_in_for_game(pg_temp.get('game'), pg_temp.m('51'));
select pg_temp.eq('an ask goes to the admins 24 hours later, or 7 am on game day if sooner',
  (select (escalates_at = least(happened_at + interval '24 hours',
     (public.fixture_day(fixture_id) + time '07:00') at time zone public.club_timezone()))::text
   from public.play_up_history where play_up_id = pg_temp.get('ri') and action = 'asked'), 'true');
select pg_temp.as_member('42');
select public.answer_play_up(pg_temp.get('kai'), true);
update public.play_up_history set escalates_at = now() - interval '1 hour' where play_up_id = pg_temp.get('ri');
select pg_temp.as_member('01');
select public.answer_play_up(pg_temp.get('ri'), false);
-- Casey asks for Riley again, then takes the ask back.
select pg_temp.as_member('11');
insert into ids select 'ri2', public.bring_in_for_game(pg_temp.get('game'), pg_temp.m('51'));
select public.cancel_play_up(pg_temp.get('ri2'));
-- Casey asks for Riley for today's game: still waiting after it went to the admins.
insert into ids select 'ri3', public.bring_in_for_game(pg_temp.get('today'), pg_temp.m('51'));
update public.play_up_history set escalates_at = now() - interval '1 minute' where play_up_id = pg_temp.get('ri3');
-- An admin brings Kai into today's game without asking, then takes him off.
select pg_temp.as_member('01');
insert into ids select 'kai2', public.bring_in_for_game(pg_temp.get('today'), pg_temp.m('32'));
select public.cancel_play_up(pg_temp.get('kai2'));

select pg_temp.eq('the report keeps every ask, answer and take-back', pg_temp.lines(),
  'Kai Senior Comets brought_in>- false false taken_off; Riley Reserve Comets asked>- false true -; '
  || 'Kai Senior Wildcats asked>released false false -; Riley Reserve Wildcats asked>declined true true -; '
  || 'Riley Reserve Wildcats asked>- false false taken_back');
select pg_temp.eq('it names who asked and who answered',
  (select (r ->> 'asked_by') || '/' || (r ->> 'answered_by') from jsonb_array_elements(public.play_up_report(
     (select season from public.teams where id = pg_temp.m('a2')))) r where r ->> 'id' = pg_temp.get('kai')::text),
  'Casey Coach/Morgan Coach-Parent');
select pg_temp.eq('it lists the season', (select array_to_string(public.play_up_report_seasons(), ',')),
  (select season::text from public.teams where id = pg_temp.m('a2')));
select pg_temp.eq('another season is empty', public.play_up_report(1900)::text, '[]');

-- ---------------------------------------------------------------------------
-- Readers, both ways
-- ---------------------------------------------------------------------------
select pg_temp.as_member('21');
select pg_temp.fails('a committee member whose check has expired doesn''t read it',
  $$select public.play_up_report(2026)$$);
select pg_temp.eq('and sees no seasons', array_length(public.play_up_report_seasons(), 1)::text, null);
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.m('21');
select pg_temp.eq('a committee member with a current check reads it',
  jsonb_array_length(public.play_up_report((select season from public.teams where id = pg_temp.m('a2'))))::text, '5');
select pg_temp.as_member('11');
select pg_temp.fails('nor does a head coach', $$select public.play_up_report(2026)$$);
select pg_temp.as_member('42');
select pg_temp.fails('nor the athlete''s own head coach', $$select public.play_up_report(2026)$$);
select pg_temp.as_member('32');
select pg_temp.fails('nor an athlete', $$select public.play_up_report(2026)$$);
select pg_temp.as_member('01');
update public.club_settings set features = features || '{"playingUp": false}'::jsonb where id;
select pg_temp.fails('nobody reads it while Playing up is off', $$select public.play_up_report(2026)$$);
update public.club_settings set features = features || '{"playingUp": true}'::jsonb where id;

-- ---------------------------------------------------------------------------
-- A game that goes takes its history with it
-- ---------------------------------------------------------------------------
select pg_temp.works('a game with play-ups can still be removed', $$delete from public.fixtures where id = (select id from ids where name = 'game')$$);
select pg_temp.eq('and its lines go with it', (select count(*)::text from public.play_up_history where fixture_id = pg_temp.get('game')), '0');
