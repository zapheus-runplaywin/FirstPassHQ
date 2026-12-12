-- Tests for 20261213200000_playing_up.sql: what each PlayHQ competition is
-- for, play-up moves per competition, bringing an athlete in for one game,
-- asking the athlete's own head coach first, games played from PlayHQ's
-- lineup or an admin, and a tour's games (docs/specs/playing-up.md, PLAY-*).
-- Who may do each, both ways. Run on a fresh database with the migrations and
-- seed-members.sql loaded. Prints one line per check.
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

-- ---------------------------------------------------------------------------
-- Nothing is read or written directly
-- ---------------------------------------------------------------------------
select pg_temp.ok('members cannot read play-ups directly', has_table_privilege('authenticated', 'public.play_ups', 'select,insert,update,delete'), false);
select pg_temp.ok('members cannot read play-up moves directly', has_table_privilege('authenticated', 'public.play_up_moves', 'select,insert,update,delete'), false);
select pg_temp.ok('signed-out visitors cannot bring anyone in', has_function_privilege('anon', 'public.bring_in_for_game(uuid, uuid)', 'execute'), false);
select pg_temp.ok('members cannot give places themselves', has_function_privilege('authenticated', 'public.give_play_up_place(uuid)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- Competitions
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot set what a competition is for', $$select public.admin_set_competition('comp1', 'main')$$);
select pg_temp.as_member('01');
select pg_temp.works('an admin makes the league the main competition', $$select public.admin_set_competition('comp1', 'main')$$);
select pg_temp.fails('a season has only one main competition', $$select public.admin_set_competition('comp2', 'main')$$);
select pg_temp.works('another can be the preseason', $$select public.admin_set_competition('comp2', 'preseason')$$);
select pg_temp.fails('a tour competition needs its tour', $$select public.admin_set_competition('comp2', 'tour')$$);
select pg_temp.fails('and nothing else is a type', $$select public.admin_set_competition('comp2', 'friendly')$$);

-- ---------------------------------------------------------------------------
-- Moves
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.fails('a head coach cannot set the moves', $$select public.admin_save_play_up_move('comp1', pg_temp.m('a3'), pg_temp.m('a2'), 2)$$);
select pg_temp.as_member('01');
select pg_temp.fails('a move is between two teams, not a squad', $$select public.admin_save_play_up_move('comp1', pg_temp.m('a1'), pg_temp.m('a2'), 2)$$);
select pg_temp.fails('nor a team to itself', $$select public.admin_save_play_up_move('comp1', pg_temp.m('a2'), pg_temp.m('a2'), 2)$$);
select pg_temp.fails('and a limit is 1 to 50 games', $$select public.admin_save_play_up_move('comp1', pg_temp.m('a3'), pg_temp.m('a2'), 0)$$);
insert into ids select 'move', public.admin_save_play_up_move('comp1', pg_temp.m('a3'), pg_temp.m('a2'), 3);
select pg_temp.ok('saving the same move again keeps it',
  public.admin_save_play_up_move('comp1', pg_temp.m('a3'), pg_temp.m('a2'), 2) = pg_temp.get('move'), true);
select pg_temp.eq('and changes its limit', (select max_games from public.play_up_moves where id = pg_temp.get('move'))::text, '2');
select pg_temp.eq('the preseason copies the main competition''s moves', public.admin_copy_play_up_moves('comp1', 'comp2')::text, '1');
select pg_temp.eq('copying again adds nothing', public.admin_copy_play_up_moves('comp1', 'comp2')::text, '0');
select pg_temp.works('an admin can delete a move', $$select public.admin_delete_play_up_move((select id from public.play_up_moves where playhq_season_id = 'comp2'))$$);
select pg_temp.eq('the competition''s screen lists its move',
  (select string_agg((m ->> 'from_name') || '>' || (m ->> 'to_name') || ':' || (m ->> 'max_games'), ',') from jsonb_array_elements(public.admin_competition('comp1') -> 'moves') m),
  'Team B>Sample Team:2');

-- ---------------------------------------------------------------------------
-- Bringing in, with the switch off and on
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.fails('nobody brings anyone in while Playing up is off', $$select public.play_up_choices(pg_temp.get('game'))$$);
update public.club_settings set features = features || '{"playingUp": true}'::jsonb where id;

select pg_temp.eq('the head coach is offered the athletes the move allows, with games played and the limit',
  pg_temp.choices('game'), 'Kai Senior 0/2, Ri 0/2');
select pg_temp.as_member('12');
select pg_temp.fails('an assistant coach cannot bring anyone in', $$select public.play_up_choices(pg_temp.get('game'))$$);
select pg_temp.as_member('42');
select pg_temp.fails('nor the head coach of the athlete''s own team', $$select public.bring_in_for_game(pg_temp.get('game'), pg_temp.m('32'))$$);
select pg_temp.as_member('32');
select pg_temp.fails('nor an athlete', $$select public.bring_in_for_game(pg_temp.get('game'), pg_temp.m('32'))$$);
select pg_temp.fails('and an athlete doesn''t see who plays up', $$select public.game_play_ups(pg_temp.get('game'))$$);
select pg_temp.as_member('11');
select pg_temp.fails('a move that isn''t listed can''t happen', $$select public.bring_in_for_game(pg_temp.get('game'), pg_temp.m('31'))$$);
select pg_temp.fails('nobody is brought in for a game whose day has gone', $$select public.bring_in_for_game(pg_temp.get('past'), pg_temp.m('32'))$$);

-- Without Ask before bringing in: straight in, and their head coach is told.
insert into ids select 'kai', public.bring_in_for_game(pg_temp.get('game'), pg_temp.m('32'));
select pg_temp.eq('the athlete is brought in', pg_temp.state('game', '32'), 'in,unknown');
select pg_temp.eq('and keeps their own team', pg_temp.in_team('a3', '32'), 'permanent');
select pg_temp.eq('they''re not in the game''s team before its day', pg_temp.in_team('a2', '32'), 'none');
select pg_temp.eq('their place is the game''s day only',
  (select (starts_on = public.club_today() + 2 and ends_on = starts_on)::text from public.team_temporary_places where fixture_id = pg_temp.get('game')), 'true');
select pg_temp.eq('they''re no longer offered for that game', pg_temp.choices('game'), 'Ri 0/2');
select pg_temp.as_member('42');
select pg_temp.eq('their own head coach is told', pg_temp.home('told'), 'Kai Senior');
select pg_temp.eq('and sees the game''s play-ups', (select count(*)::text from jsonb_array_elements(public.game_play_ups(pg_temp.get('game')) -> 'play_ups')), '1');
select pg_temp.as_member('11');
select pg_temp.works('the head coach takes it back', $$select public.cancel_play_up(pg_temp.get('kai'))$$);
select pg_temp.eq('and the place goes with it', (select count(*)::text from public.team_temporary_places where fixture_id = pg_temp.get('game')), '0');

-- With Ask before bringing in.
select pg_temp.fails('only admins change Ask before bringing in', $$select public.admin_set_play_up_ask_first(true)$$);
select pg_temp.as_member('01');
select public.admin_set_play_up_ask_first(true);
select pg_temp.as_member('11');
insert into ids select 'ask', public.bring_in_for_game(pg_temp.get('game'), pg_temp.m('32'));
insert into ids select 'ask2', public.bring_in_for_game(pg_temp.get('game'), pg_temp.m('51'));
select pg_temp.eq('the head coach''s ask waits', pg_temp.state('game', '32'), 'asked,unknown');
select pg_temp.eq('and gives no place yet', (select count(*)::text from public.team_temporary_places where fixture_id = pg_temp.get('game')), '0');
select pg_temp.fails('the asking head coach cannot release their own ask', $$select public.answer_play_up(pg_temp.get('ask'), true)$$);
select pg_temp.as_member('42');
select pg_temp.eq('the athlete''s own head coach has it to answer', pg_temp.home('to_answer'), 'Kai Senior, Ri');
select pg_temp.as_member('01');
select pg_temp.eq('admins don''t, until it goes to them', pg_temp.home('to_answer'), '');
update public.play_ups set asked_at = now() - interval '25 hours' where id = pg_temp.get('ask');
select pg_temp.eq('an ask nobody answered in 24 hours goes to the admins', pg_temp.home('to_answer'), 'Kai Senior');
select pg_temp.as_member('42');
select public.answer_play_up(pg_temp.get('ask'), true);
select public.answer_play_up(pg_temp.get('ask2'), false);
select pg_temp.eq('released, the athlete is in', pg_temp.state('game', '32'), 'in,unknown');
select pg_temp.eq('declined, they aren''t', pg_temp.state('game', '51'), 'declined,unknown');
select pg_temp.eq('only the released athlete has a place', (select string_agg(profile_id::text, ',') from public.team_temporary_places where fixture_id = pg_temp.get('game')), pg_temp.m('32')::text);
select pg_temp.fails('an answered ask can''t be answered again', $$select public.answer_play_up(pg_temp.get('ask2'), true)$$);

-- An admin brings in without asking.
select pg_temp.as_member('01');
insert into ids select 'today-kai', public.bring_in_for_game(pg_temp.get('today'), pg_temp.m('32'));
insert into ids select 'today-ri', public.bring_in_for_game(pg_temp.get('today'), pg_temp.m('51'));
select pg_temp.eq('an admin''s bring-in doesn''t wait', pg_temp.state('today', '32'), 'in,unknown');
select pg_temp.eq('and today''s game gives a place in the team today', pg_temp.in_team('a2', '32'), 'temporary');
select pg_temp.eq('while they keep their own team', pg_temp.in_team('a3', '32'), 'permanent');

-- ---------------------------------------------------------------------------
-- Games played: PlayHQ's lineup or an admin, never a guess
-- ---------------------------------------------------------------------------
select pg_temp.eq('a started game waits for confirming', (select count(*)::text from jsonb_array_elements(public.admin_competition('comp1') -> 'to_confirm')), '2');
select pg_temp.eq('an admin''s Today shows it', (select string_agg((x ->> 'count'), ',') from jsonb_array_elements(public.play_ups_home() -> 'to_confirm') x), '2');
select pg_temp.eq('an empty lineup changes nothing', public.admin_play_ups_from_playhq(pg_temp.get('today'), '{}')::text, '0');
select pg_temp.eq('PlayHQ''s lineup marks both', public.admin_play_ups_from_playhq(pg_temp.get('today'), array['KAI  senior', 'Someone Else'])::text, '2');
select pg_temp.eq('named in the lineup, played', pg_temp.state('today', '32'), 'in,true');
select pg_temp.eq('not named, didn''t play', pg_temp.state('today', '51'), 'in,false');
select pg_temp.eq('marked from PlayHQ', (select played_source from public.play_ups where id = pg_temp.get('today-kai')), 'playhq');
select pg_temp.works('an admin corrects one', $$select public.admin_set_play_up_played(pg_temp.get('today-ri'), true)$$);
select pg_temp.eq('and it says an admin did', (select played_source from public.play_ups where id = pg_temp.get('today-ri')), 'admin');
select pg_temp.works('an admin can set it back to not known', $$select public.admin_set_play_up_played(pg_temp.get('today-ri'), null)$$);
select pg_temp.eq('a preferred first name matches too', (select public.admin_play_ups_from_playhq(pg_temp.get('today'), array['Ri Reserve'])::text || ',' || pg_temp.state('today', '51')), '1,in,true');
select pg_temp.as_member('11');
select pg_temp.fails('a head coach cannot mark games played', $$select public.admin_set_play_up_played(pg_temp.get('today-kai'), false)$$);
select pg_temp.fails('nor read the lineup check', $$select public.play_up_playhq_game(pg_temp.get('today'))$$);
select pg_temp.fails('nor take back a game already counted', $$select public.cancel_play_up(pg_temp.get('today-kai'))$$);
select pg_temp.eq('games played count towards the limit, and a declined athlete can be asked again', pg_temp.choices('game'), 'Ri 1/2');
select pg_temp.as_member('01');
select pg_temp.eq('the competition counts each athlete''s games',
  (select string_agg((a ->> 'name') || ':' || (a ->> 'played') || '/' || (a ->> 'max_games'), ',' order by a ->> 'name') from jsonb_array_elements(public.admin_competition('comp1') -> 'athletes') a),
  'Kai Senior:1/2,Ri:1/2');
select pg_temp.eq('only the admin sees the PlayHQ game to check', (public.play_up_playhq_game(pg_temp.get('today')) ->> 'tenant'), 'netball-australia');

-- ---------------------------------------------------------------------------
-- A game that moves day moves its places
-- ---------------------------------------------------------------------------
update public.fixtures set starts_at = starts_at + interval '1 day' where id = pg_temp.get('game');
select pg_temp.eq('the place follows the game to its new day',
  (select (starts_on = public.club_today() + 3)::text from public.team_temporary_places where fixture_id = pg_temp.get('game')), 'true');

-- ---------------------------------------------------------------------------
-- A tour's games
-- ---------------------------------------------------------------------------
update public.club_settings set features = features || '{"tours": true}'::jsonb where id;
insert into ids select 'tour', public.admin_save_tour(null, 'Diamonds weekend', public.club_today(), public.club_today() + 2, array[pg_temp.m('a2')]);
select pg_temp.fails('a tour from another season can''t be linked',
  format($$select public.admin_set_competition('comp2', 'tour', %L)$$, gen_random_uuid()));
select pg_temp.works('an admin links the preseason to the tour', $$select public.admin_set_competition('comp2', 'tour', pg_temp.get('tour'))$$);
insert into public.playhq_teams (playhq_team_id, playhq_season_id, playhq_name, team_id) values ('pt2', 'comp2', 'Sample Team', pg_temp.m('a2'));
insert into public.fixtures (playhq_game_id, playhq_team_id, team_id, team_name, opponent, starts_at, is_home) values
  ('g4', 'pt2', pg_temp.m('a2'), 'Sample Team', 'Diamonds', now() + interval '1 day', true);
select pg_temp.eq('the tour lists the linked competition''s games', (select string_agg(g ->> 'opponent', ',') from jsonb_array_elements(public.tour_games(pg_temp.get('tour'), pg_temp.m('a2'))) g), 'Diamonds');
select pg_temp.as_member('32');
select pg_temp.fails('someone who doesn''t see the tour doesn''t see its games', $$select public.tour_games(pg_temp.get('tour'), pg_temp.m('a2'))$$);
select pg_temp.as_member('01');
select pg_temp.works('making it Other again unlinks the tour', $$select public.admin_set_competition('comp2', 'other')$$);
select pg_temp.ok('and the tour link goes', (select tour_id is null from public.playhq_seasons where playhq_season_id = 'comp2'), true);
