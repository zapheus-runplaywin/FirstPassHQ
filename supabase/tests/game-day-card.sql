-- Tests for 20261211500000_game_day_card.sql. Run on a fresh database with
-- the migrations and seed-members.sql loaded. Prints one line per check.
--
-- The game day card (GAME-9 to GAME-11): the team's own people and its
-- athletes' parents see it while the club's Game day card switch is on; its
-- coaches with a current check write the line; coaches and managers choose
-- the kit; coaches, managers and admins add the score once the game has
-- started. Admins outside the team see no line and no team goals; nobody else
-- sees anything.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.sees(label text, expected boolean) returns text language plpgsql as
$$ declare v boolean; begin
     begin perform public.game_day_card('00000000-0000-0000-0000-0000000000f1'); v := true;
     exception when others then v := false; end;
     return pg_temp.ok(label, v, expected); end $$;
create or replace function pg_temp.card() returns jsonb language sql as
$$ select public.game_day_card('00000000-0000-0000-0000-0000000000f1') $$;

-- Sample Team (a2): head coach Casey 11 and athlete Jordan Junior 31 (under
-- 18, parents Logan 41 and Morgan 42). Add its manager Emery 13, physio
-- Finley 14 and lapsed coach Drew 12. Kai Senior 32 is in the squad but not this team.
insert into public.team_members (team_id, profile_id, team_role, coach_title) values
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000013', 'manager', null),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000014', 'physio', null),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000012', 'coach', 'assistant_coach');
-- Parents are placed in their child's teams; take Morgan out, to check a
-- parent sees it through their child alone.
delete from public.team_members
where team_id = '00000000-0000-0000-0000-0000000000a2' and profile_id = '00000000-0000-0000-0000-000000000042';
-- A game this morning that has started, a game tomorrow, and a bye.
insert into public.fixtures (id, team_id, team_name, opponent, round_name, starts_at, is_home, playhq_game_id, playhq_team_id) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000a2', 'Sample Team', 'Comets', 'Round 9', now() - interval '30 minutes', true, 'g-1', 't-1'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000a2', 'Sample Team', 'Rays', 'Round 10', now() + interval '1 day', false, 'g-2', 't-1'),
  ('00000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000a2', 'Sample Team', null, 'Round 11', now() + interval '8 days', null, 'bye-3', 't-1');
insert into public.team_game_goals (fixture_id, body, set_by, set_by_name, outcome, review, reviewed_at) values
  ('00000000-0000-0000-0000-0000000000f1', 'Win our centre passes', '00000000-0000-0000-0000-000000000011', 'Casey Coach', 'achieved', 'Big last quarter', now());

-- 1. Off by default: nobody sees a card or changes one.
select pg_temp.as_member('31');
select pg_temp.sees('off by default: the athlete sees no card', false);
select pg_temp.as_member('11');
select pg_temp.fails('off by default: the coach writes no line', $s$ select public.save_game_day_line('00000000-0000-0000-0000-0000000000f1', 'Go hard') $s$);
select pg_temp.as_member('01');
select pg_temp.fails('off by default: an admin adds no score', $s$ select public.save_game_day_score('00000000-0000-0000-0000-0000000000f1', 40, 38) $s$);

update public.club_settings set features = features || '{"gameDayCard": true}'::jsonb where id;

-- 2. The coach writes the line; it carries their name and title.
select pg_temp.as_member('11');
select public.save_game_day_line('00000000-0000-0000-0000-0000000000f1', '  Tight defence, quick hands.  ');
select pg_temp.ok('the coach''s line is saved, trimmed', pg_temp.card() ->> 'coach_line' = 'Tight defence, quick hands.', true);
select pg_temp.ok('it says who wrote it', pg_temp.card() ->> 'line_by_name' = 'Casey Coach', true);
select pg_temp.ok('and their title', pg_temp.card() ->> 'line_by_title' = 'Head coach', true);
select pg_temp.ok('the coach may edit the line', (pg_temp.card() ->> 'can_edit_line')::boolean, true);
select pg_temp.fails('a line over 120 characters is refused', $s$ select public.save_game_day_line('00000000-0000-0000-0000-0000000000f1', repeat('x', 121)) $s$);
select pg_temp.fails('a bye has no card', $s$ select public.save_game_day_line('00000000-0000-0000-0000-0000000000f3', 'Rest up') $s$);

-- 3. Who sees it.
select pg_temp.as_member('31');
select pg_temp.sees('the athlete under 18 sees the card', true);
select pg_temp.ok('the athlete reads the line', pg_temp.card() ->> 'coach_line' = 'Tight defence, quick hands.', true);
select pg_temp.ok('the athlete reads the team goal and its outcome', pg_temp.card() -> 'team_goals' -> 0 ->> 'outcome' = 'achieved', true);
select pg_temp.ok('the athlete reads the coaches'' review', pg_temp.card() ->> 'team_review' = 'Big last quarter', true);
select pg_temp.ok('the athlete may not edit the line', (pg_temp.card() ->> 'can_edit_line')::boolean, false);
select pg_temp.ok('the athlete may not add the score', (pg_temp.card() ->> 'can_add_score')::boolean, false);
select pg_temp.as_member('41');
select pg_temp.sees('a parent placed in the team sees the card', true);
select pg_temp.ok('the parent reads the team goals', jsonb_array_length(pg_temp.card() -> 'team_goals') = 1, true);
select pg_temp.as_member('42');
select pg_temp.sees('a parent not placed in the team sees it through their child', true);
select pg_temp.as_member('13');
select pg_temp.sees('the team''s manager sees the card', true);
select pg_temp.ok('the manager reads no team goals (GOAL-3)', pg_temp.card() -> 'team_goals' = 'null'::jsonb, true);
select pg_temp.as_member('14');
select pg_temp.sees('the team''s physio sees the card', true);
select pg_temp.as_member('12');
select pg_temp.sees('a coach whose check lapsed sees no card', false);
select pg_temp.as_member('32');
select pg_temp.sees('an athlete outside the team sees no card', false);
select pg_temp.as_member('22');
select pg_temp.sees('the committee sees no card', false);
select pg_temp.ok('the committee may not add the score', public.may_score_game_day('00000000-0000-0000-0000-0000000000f1'), false);

-- 4. An admin outside the team opens it only to add the score.
select pg_temp.as_member('01');
select pg_temp.ok('an admin isn''t one of the team', public.may_see_game_day('00000000-0000-0000-0000-0000000000f1'), false);
select pg_temp.ok('an admin is told it isn''t their team''s', (pg_temp.card() ->> 'on_team')::boolean, false);
select pg_temp.ok('an admin reads no coach''s line', pg_temp.card() -> 'coach_line' = 'null'::jsonb, true);
select pg_temp.ok('an admin reads no team goals', pg_temp.card() -> 'team_goals' = 'null'::jsonb, true);
select pg_temp.ok('an admin may add the score', (pg_temp.card() ->> 'can_add_score')::boolean, true);
select pg_temp.fails('an admin outside the team writes no line', $s$ select public.save_game_day_line('00000000-0000-0000-0000-0000000000f1', 'From the office') $s$);

-- 5. The kit: for this game, or as the team's usual kit.
select pg_temp.as_member('13');
select public.save_game_day_kit('00000000-0000-0000-0000-0000000000f2', 'Home dress, black and gold', true);
select pg_temp.ok('the manager sets the team''s usual kit', (select kit from public.team_kits where team_id = '00000000-0000-0000-0000-0000000000a2') = 'Home dress, black and gold', true);
select public.save_game_day_kit('00000000-0000-0000-0000-0000000000f1', 'Clash bibs', false);
select pg_temp.ok('this game''s kit wins over the usual one', pg_temp.card() ->> 'kit' = 'Clash bibs', true);
select pg_temp.fails('the manager writes no line', $s$ select public.save_game_day_line('00000000-0000-0000-0000-0000000000f1', 'Go') $s$);
select public.save_game_day_kit('00000000-0000-0000-0000-0000000000f1', '', false);
select pg_temp.ok('clearing it goes back to the usual kit', pg_temp.card() ->> 'kit' = 'Home dress, black and gold', true);
select pg_temp.as_member('31');
select pg_temp.fails('an athlete chooses no kit', $s$ select public.save_game_day_kit('00000000-0000-0000-0000-0000000000f1', 'Pyjamas', false) $s$);
select pg_temp.as_member('41');
select pg_temp.fails('a parent chooses no kit', $s$ select public.save_game_day_kit('00000000-0000-0000-0000-0000000000f1', 'Pyjamas', false) $s$);
select pg_temp.as_member('14');
select pg_temp.fails('the physio chooses no kit', $s$ select public.save_game_day_kit('00000000-0000-0000-0000-0000000000f1', 'Pyjamas', false) $s$);

-- 6. The score: after the start, by the team's coach, manager or an admin.
select pg_temp.as_member('11');
select pg_temp.fails('no score before the game starts', $s$ select public.save_game_day_score('00000000-0000-0000-0000-0000000000f2', 1, 0) $s$);
select pg_temp.fails('both scores are needed', $s$ select public.save_game_day_score('00000000-0000-0000-0000-0000000000f1', 40, null) $s$);
select pg_temp.fails('a score over 300 is refused', $s$ select public.save_game_day_score('00000000-0000-0000-0000-0000000000f1', 301, 2) $s$);
select public.save_game_day_score('00000000-0000-0000-0000-0000000000f1', 48, 41);
select pg_temp.ok('the coach adds the score', pg_temp.card() ->> 'our_score' = '48' and pg_temp.card() ->> 'their_score' = '41', true);
select pg_temp.ok('it says who added it', pg_temp.card() ->> 'score_by_name' = 'Casey Coach', true);
select pg_temp.as_member('13');
select public.save_game_day_score('00000000-0000-0000-0000-0000000000f1', 47, 41);
select pg_temp.ok('the manager corrects it', pg_temp.card() ->> 'our_score' = '47', true);
select pg_temp.as_member('01');
select public.save_game_day_score('00000000-0000-0000-0000-0000000000f1', 48, 41);
select pg_temp.ok('an admin corrects it', pg_temp.card() ->> 'score_by_name' = 'Alex Admin', true);
select pg_temp.as_member('31');
select pg_temp.ok('the athlete reads the score', pg_temp.card() ->> 'our_score' = '48', true);
select pg_temp.fails('the athlete adds no score', $s$ select public.save_game_day_score('00000000-0000-0000-0000-0000000000f1', 99, 0) $s$);
select pg_temp.as_member('42');
select pg_temp.fails('a parent adds no score', $s$ select public.save_game_day_score('00000000-0000-0000-0000-0000000000f1', 99, 0) $s$);
select pg_temp.as_member('12');
select pg_temp.fails('a lapsed coach adds no score', $s$ select public.save_game_day_score('00000000-0000-0000-0000-0000000000f1', 99, 0) $s$);
select pg_temp.as_member('11');
select public.save_game_day_score('00000000-0000-0000-0000-0000000000f1', null, null);
select pg_temp.ok('the score can be taken away', pg_temp.card() -> 'our_score' = 'null'::jsonb and pg_temp.card() -> 'score_by_name' = 'null'::jsonb, true);

-- 7. PlayHQ's score: the game to ask for, once started, for the same people.
insert into public.playhq_seasons (playhq_season_id, name, url, season)
  values ('s-1', 'Sample season', 'https://www.playhq.com/netball-wa/org/x/y', 2026)
  on conflict do nothing;
insert into public.playhq_teams (playhq_team_id, playhq_season_id, playhq_name, team_id)
  values ('t-1', 's-1', 'Sample Team', '00000000-0000-0000-0000-0000000000a2')
  on conflict do nothing;
select pg_temp.as_member('31');
select pg_temp.ok('the athlete is told which PlayHQ game to ask', public.game_day_playhq_game('00000000-0000-0000-0000-0000000000f1') ->> 'playhq_game_id' = 'g-1', true);
select pg_temp.ok('and the PlayHQ site it is on', public.game_day_playhq_game('00000000-0000-0000-0000-0000000000f1') ->> 'tenant' = 'netball-wa', true);
select pg_temp.ok('nothing to ask before the game starts', public.game_day_playhq_game('00000000-0000-0000-0000-0000000000f2') is null, true);
select pg_temp.as_member('32');
select pg_temp.fails('an athlete outside the team is told nothing', $s$ select public.game_day_playhq_game('00000000-0000-0000-0000-0000000000f1') $s$);
select pg_temp.as_member('22');
select pg_temp.fails('the committee is told nothing', $s$ select public.game_day_playhq_game('00000000-0000-0000-0000-0000000000f1') $s$);

-- 8. Pilot teams only: a team outside the pilot sees nothing.
update public.club_settings set pilot_features = '{"gameDayCard": true}'::jsonb where id;
select pg_temp.as_member('31');
select pg_temp.sees('pilot only, team not in it: the athlete sees no card', false);
update public.teams set pilot = true where id = '00000000-0000-0000-0000-0000000000a2';
select pg_temp.sees('pilot only, team in it: the athlete sees the card', true);

-- 9. The tables are reached only through the functions.
select pg_temp.ok('signed-in members read neither table directly',
  not has_table_privilege('authenticated', 'public.game_day_cards', 'select')
  and not has_table_privilege('authenticated', 'public.team_kits', 'select'), true);
