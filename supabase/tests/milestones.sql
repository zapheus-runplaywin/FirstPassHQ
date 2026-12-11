-- Tests for 20261211700000_celebrate_consent.sql, 20261211710000_milestones.sql
-- and 20261212100000_milestones_whole_club.sql: the club milestones wall. HQ
-- suggests games and years (no debuts); nothing shows until an admin approves
-- it; a child's milestone shows on the whole wall only with a verified
-- parent's yes, by first name and last initial; members under 18 see the
-- whole wall; adults can leave themselves off. Run on a fresh database with the migrations and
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
-- What the wall shows a member, as "Name: title" lines in order.
create or replace function pg_temp.wall(n text) returns text language plpgsql as
$$ declare r text; v text := current_setting('request.jwt.claim.sub', true);
   begin
     perform pg_temp.as_member(n);
     select string_agg(w.member_name || ': ' || w.title, ' | ' order by w.achieved_on desc, w.title) into r
     from public.milestone_wall() w;
     perform set_config('request.jwt.claim.sub', coalesce(v, ''), false);
     return coalesce(r, '');
   end $$;
create or replace function pg_temp.sees(n text, words text) returns boolean language sql as
$$ select position(words in pg_temp.wall(n)) > 0 $$;
-- The suggestions an admin sees, as "kind value team" keys.
create or replace function pg_temp.suggested(who uuid, k text) returns boolean language plpgsql as
$$ declare r boolean; v text := current_setting('request.jwt.claim.sub', true);
   begin
     perform pg_temp.as_member('01');
     select exists (select 1 from public.admin_milestone_suggestions() s where s.profile_id = who and s.kind = k) into r;
     perform set_config('request.jwt.claim.sub', coalesce(v, ''), false);
     return r;
   end $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;

-- Nico (51) runs Studio; Gale (52) is a guest. Quinn (61, adult) and Riley (62, 15, parent Logan)
-- play in Other Squad. Kai (32, adult) and Jordan (31, 14) are in Sample
-- Squad, placed 100 days ago. Casey (11) coaches it; Drew (12) is a coach
-- there whose check has lapsed; Harper (22) is on the committee.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000051', 'studio@example.test', now()),
  ('00000000-0000-0000-0000-000000000052', 'guest@example.test', now()),
  ('00000000-0000-0000-0000-000000000061', 'quinn@example.test', now()),
  ('00000000-0000-0000-0000-000000000062', 'riley@example.test', now());
update public.profiles set status = 'approved', full_name = 'Nico Studio', role = 'studio' where id = pg_temp.m('51');
update public.profiles set status = 'approved', full_name = 'Gale Guest', role = 'guest' where id = pg_temp.m('52');
update public.profiles set status = 'approved', full_name = 'Quinn Other', role = 'athlete',
  date_of_birth = public.club_today() - interval '30 years' where id = pg_temp.m('61');
update public.profiles set status = 'approved', full_name = 'Riley Young', role = 'athlete',
  date_of_birth = public.club_today() - interval '15 years' where id = pg_temp.m('62');
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.m('41'), pg_temp.m('62'));
insert into public.teams (id, name, kind, sort_order) values
  ('00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'squad', 3);
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000b1', pg_temp.m('61'), 'athlete'),
  ('00000000-0000-0000-0000-0000000000b1', pg_temp.m('62'), 'athlete');
update public.team_members set created_at = now() - interval '100 days'
where team_id = '00000000-0000-0000-0000-0000000000a1';

-- Sample Squad played six games in the last 50 days, had a bye, has one to
-- come, and played one before anyone was placed in it.
insert into public.fixtures (playhq_game_id, playhq_team_id, team_id, team_name, opponent, starts_at) values
  ('G1', 'T1', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Rivals', now() - interval '50 days'),
  ('G2', 'T1', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Rivals', now() - interval '40 days'),
  ('G3', 'T1', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Rivals', now() - interval '30 days'),
  ('G4', 'T1', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Rivals', now() - interval '20 days'),
  ('G5', 'T1', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Rivals', now() - interval '10 days'),
  ('G6', 'T1', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Rivals', now() - interval '3 days'),
  ('BYE', 'T1', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', null, now() - interval '5 days'),
  ('G7', 'T1', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Rivals', now() + interval '4 days'),
  ('G0', 'T1', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Rivals', now() - interval '200 days');
-- Kai was away for game 2.
insert into public.attendance_absences (athlete_id, from_day, to_day, reported_by, reported_as)
values (pg_temp.m('32'), public.club_day(now() - interval '40 days'), public.club_day(now() - interval '40 days'), pg_temp.m('32'), 'athlete');

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('anon can''t read the wall', has_function_privilege('anon', 'public.milestone_wall()', 'execute'), false);
select pg_temp.ok('members read the wall', has_function_privilege('authenticated', 'public.milestone_wall()', 'execute'), true);
select pg_temp.ok('anon can''t see suggestions', has_function_privilege('anon', 'public.admin_milestone_suggestions()', 'execute'), false);
select pg_temp.ok('members can''t call has_celebrate_consent', has_function_privilege('authenticated', 'public.has_celebrate_consent(uuid)', 'execute'), false);
select pg_temp.ok('members can''t call may_see_milestones_of', has_function_privilege('authenticated', 'public.may_see_milestones_of(uuid)', 'execute'), false);
select pg_temp.ok('members can''t call milestone_games', has_function_privilege('authenticated', 'public.milestone_games(uuid)', 'execute'), false);
select pg_temp.ok('members can''t read the table', has_table_privilege('authenticated', 'public.milestones', 'select'), false);
select pg_temp.ok('members can''t write the table', has_table_privilege('authenticated', 'public.milestones', 'insert'), false);
select pg_temp.ok('one my_child_consents', (select count(*) = 1 from pg_proc where proname = 'my_child_consents' and pronamespace = 'public'::regnamespace), true);
select pg_temp.ok('the table refuses an AI assistant', exists (select 1 from pg_policies where tablename = 'milestones' and policyname = 'no AI assistant sign-ins' and permissive = 'RESTRICTIVE'), true);

-- ---------------------------------------------------------------------------
-- Off until an admin turns it on
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.ok('milestones are off by default', public.milestones_on(), false);
select pg_temp.ok('off: no suggestions', (select count(*) = 0 from public.admin_milestone_suggestions()), true);
select pg_temp.fails('off: nothing can be approved', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'custom', null, null, null, 'Life member', public.club_today(), true)$$);
update public.club_settings set features = coalesce(features, '{}'::jsonb) || '{"milestones": true}' where id;
select pg_temp.ok('on once an admin turns it on', public.milestones_on(), true);

-- ---------------------------------------------------------------------------
-- What an admin enters
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.fails('a coach can''t enter games before HQ', $$select public.admin_set_milestone_details('00000000-0000-0000-0000-000000000032', 2016, 45)$$);
select pg_temp.fails('a coach can''t read milestone details', $$select * from public.admin_milestone_details('00000000-0000-0000-0000-000000000032')$$);
select pg_temp.as_member('01');
select pg_temp.fails('a year in the future is refused', $$select public.admin_set_milestone_details('00000000-0000-0000-0000-000000000032', 2999, 0)$$);
select pg_temp.fails('negative games are refused', $$select public.admin_set_milestone_details('00000000-0000-0000-0000-000000000032', 2016, -1)$$);
select pg_temp.works('an admin enters Kai''s year and games before HQ', $$select public.admin_set_milestone_details('00000000-0000-0000-0000-000000000032', (extract(year from public.club_today()) - 10)::int, 45)$$);
select pg_temp.eq('Kai''s details are saved', (select games_before_hq || ' since ' || club_since_year from public.admin_milestone_details(pg_temp.m('32'))),
  '45 since ' || (extract(year from public.club_today()) - 10)::int);

-- ---------------------------------------------------------------------------
-- What HQ suggests
-- ---------------------------------------------------------------------------
select pg_temp.as_member('13');
select pg_temp.fails('a manager can''t see suggestions', $$select * from public.admin_milestone_suggestions()$$);
select pg_temp.as_member('01');
select pg_temp.eq('Kai: 45 before HQ + 5 games, the away day and the bye left out = 50',
  (select value || ' ' || title from public.admin_milestone_suggestions() where profile_id = pg_temp.m('32') and kind = 'games'),
  '50 50 games for the club');
select pg_temp.ok('the admin is told how it was counted, and the away day',
  (select how like '45 games before HQ%5 PlayHQ games%= 50. 1 more were days they were away%check before you approve.' from public.admin_milestone_suggestions() where profile_id = pg_temp.m('32') and kind = 'games'), true);
select pg_temp.ok('a game before they were placed doesn''t count', (select count(*) = 5 from public.milestone_games(pg_temp.m('32')) where not away), true);
select pg_temp.eq('Kai: 10 years with the club',
  (select title from public.admin_milestone_suggestions() where profile_id = pg_temp.m('32') and kind = 'years'),
  '10 years with the club');
select pg_temp.ok('no debut is suggested for Kai, though his first game was 50 days ago', pg_temp.suggested(pg_temp.m('32'), 'debut'), false);
select pg_temp.ok('Jordan: six games is no games milestone', pg_temp.suggested(pg_temp.m('31'), 'games'), false);
select pg_temp.ok('Jordan: no year entered, no years milestone', pg_temp.suggested(pg_temp.m('31'), 'years'), false);
select pg_temp.ok('no debut is suggested for Jordan', pg_temp.suggested(pg_temp.m('31'), 'debut'), false);

-- ---------------------------------------------------------------------------
-- Admins decide
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.fails('a coach can''t approve', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'games', 50, null, 'Sample Squad', '50 games for the club', public.club_today(), true)$$);
select pg_temp.as_member('22');
select pg_temp.fails('the committee can''t approve', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'games', 50, null, 'Sample Squad', '50 games for the club', public.club_today(), true)$$);
select pg_temp.as_member('01');
select pg_temp.fails('games are every 50', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'games', 51, null, null, '51 games', public.club_today(), true)$$);
select pg_temp.fails('years are every 5', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'years', 7, null, null, '7 years', public.club_today(), true)$$);
select pg_temp.fails('a day in the future is refused', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'custom', null, null, null, 'Life member', public.club_today() + 1, true)$$);
select pg_temp.fails('a blank title is refused', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'custom', null, null, null, '  ', public.club_today(), true)$$);
select pg_temp.fails('a milestone added by hand is always shown', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'custom', null, null, null, 'Life member', public.club_today(), false)$$);
select pg_temp.fails('a debut is refused, even with its team', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'debut', null, '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Sample Squad debut', public.club_today(), true)$$);
select pg_temp.works('the admin approves Kai''s 50 games in their own words', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'games', 50, '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', '50 games: what a servant', public.club_today() - 3, true)$$);
select pg_temp.works('Not now for Kai''s 10 years', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'years', 10, null, null, '10 years with the club', public.club_today(), false)$$);
select pg_temp.works('the admin adds Jordan''s state squad selection', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000031', 'custom', null, null, null, 'State squad', public.club_today() - 50, true)$$);
select pg_temp.fails('a decided milestone can''t be decided again', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000032', 'years', 10, null, null, '10 years', public.club_today(), true)$$);
select pg_temp.ok('approved: no longer suggested', pg_temp.suggested(pg_temp.m('32'), 'games'), false);
select pg_temp.ok('Not now: never suggested again', pg_temp.suggested(pg_temp.m('32'), 'years'), false);
-- A debut approved before debuts were taken away stays stored, but no longer shows.
insert into public.milestones (profile_id, kind, team_name, title, achieved_on, shown, decided_by_name)
values (pg_temp.m('32'), 'debut', 'Sample Squad', 'Sample Squad debut', public.club_today() - 50, true, 'Alex Admin');
select pg_temp.ok('an approved debut isn''t on the admin''s list', (select count(*) = 0 from public.admin_milestones() where kind = 'debut'), true);
select pg_temp.works('the admin adds a milestone by hand', $$select public.admin_save_milestone('00000000-0000-0000-0000-000000000061', 'custom', null, null, null, 'Named club captain', public.club_today() - 1, true)$$);
select pg_temp.ok('admins see every milestone on the wall', (select count(*) = 3 from public.admin_milestones()), true);
select pg_temp.ok('admins see Jordan''s isn''t showing yet', (select not showing from public.admin_milestones() where profile_id = pg_temp.m('31')), true);
select pg_temp.ok('Not now is no milestone on the wall', (select count(*) = 0 from public.admin_milestones() where kind = 'years'), true);

-- ---------------------------------------------------------------------------
-- Who sees what on the wall
-- ---------------------------------------------------------------------------
select pg_temp.ok('Casey (coach) sees Kai''s, in the admin''s words', pg_temp.sees('11', 'Kai Senior: 50 games: what a servant'), true);
select pg_temp.ok('Harper (committee, no team) sees Kai''s', pg_temp.sees('22', 'Kai Senior'), true);
select pg_temp.ok('Quinn (adult in another squad) sees Kai''s', pg_temp.sees('61', 'Kai Senior'), true);
select pg_temp.ok('Kai sees Quinn''s', pg_temp.sees('32', 'Quinn Other: Named club captain'), true);
select pg_temp.ok('without a parent''s yes, nobody sees Jordan''s, not even the coach', pg_temp.sees('11', 'Jordan'), false);
select pg_temp.ok('without a parent''s yes, not Jordan either', pg_temp.sees('31', 'Jordan'), false);
select pg_temp.ok('Nico (Studio) sees nothing', pg_temp.wall('51') = '', true);
select pg_temp.ok('Gale (a guest) sees nothing', pg_temp.wall('52') = '', true);

-- The parent says yes.
select pg_temp.as_member('31');
select pg_temp.fails('Jordan can''t say yes for himself', $$select public.set_child_celebrate_consent('00000000-0000-0000-0000-000000000031', true)$$);
select pg_temp.as_member('11');
select pg_temp.fails('the coach can''t say yes', $$select public.set_child_celebrate_consent('00000000-0000-0000-0000-000000000031', true)$$);
select pg_temp.as_member('41');
select pg_temp.ok('the parent is asked, and Milestones is on for Jordan',
  (select not celebrate and milestones_on from public.my_child_consents() where athlete_id = pg_temp.m('31')), true);
select pg_temp.ok('the celebrate question makes no Give consent to-do',
  (select needs_consent from public.my_child_consents() where athlete_id = pg_temp.m('31')) is not distinct from
  (select c.can_consent and (not c.health or (c.check_ins_on and not c.data)) from public.my_child_consents() c where c.athlete_id = pg_temp.m('31')), true);
select pg_temp.works('Logan (verified parent) says yes', $$select public.set_child_celebrate_consent('00000000-0000-0000-0000-000000000031', true)$$);
select pg_temp.ok('the yes is in my_child_consents', (select celebrate from public.my_child_consents() where athlete_id = pg_temp.m('31')), true);

select pg_temp.ok('Casey (coach in his squad) sees Jordan''s, first name and last initial', pg_temp.sees('11', 'Jordan J.: State squad'), true);
select pg_temp.ok('never his surname', pg_temp.sees('11', 'Junior'), false);
select pg_temp.ok('Kai (in his squad) sees Jordan''s', pg_temp.sees('32', 'Jordan J.: State squad'), true);
select pg_temp.ok('Logan (parent) sees Jordan''s', pg_temp.sees('41', 'Jordan J.: State squad'), true);
select pg_temp.ok('Jordan sees his own', pg_temp.sees('31', 'Jordan J.: State squad'), true);
select pg_temp.ok('Harper (committee, not in his squad) sees Jordan''s on the whole wall', pg_temp.sees('22', 'Jordan J.'), true);
select pg_temp.ok('Quinn (another squad) sees Jordan''s', pg_temp.sees('61', 'Jordan J.'), true);
select pg_temp.ok('Drew (lapsed check, in his squad) sees Jordan''s, like any member', pg_temp.sees('12', 'Jordan J.'), true);
select pg_temp.ok('Drew still sees Kai''s', pg_temp.sees('12', 'Kai Senior'), true);
select pg_temp.ok('Alex (admin, not in his squad) sees Jordan''s on the wall', pg_temp.sees('01', 'Jordan J.'), true);
select pg_temp.ok('Nico (Studio) still sees nothing, Jordan''s included', pg_temp.wall('51') = '', true);
select pg_temp.ok('Gale (a guest) still sees nothing, Jordan''s included', pg_temp.wall('52') = '', true);
select pg_temp.ok('the wall marks a child''s milestone', (select bool_or(is_child) from (select pg_temp.as_member('11')) s, public.milestone_wall() where member_name = 'Jordan J.'), true);
select pg_temp.ok('an approved debut doesn''t show on the wall', pg_temp.sees('11', 'debut'), false);

-- Members under 18 see the whole wall.
select pg_temp.ok('Jordan sees Kai''s (same squad)', pg_temp.sees('31', 'Kai Senior'), true);
select pg_temp.ok('Jordan sees Quinn''s (another squad)', pg_temp.sees('31', 'Quinn Other'), true);
select pg_temp.ok('Riley (15, other squad) sees Quinn''s', pg_temp.sees('62', 'Quinn Other'), true);
select pg_temp.ok('Riley sees Kai''s', pg_temp.sees('62', 'Kai Senior'), true);
select pg_temp.ok('Riley sees Jordan''s', pg_temp.sees('62', 'Jordan J.'), true);
-- A one-word name shows the first name alone.
update public.profiles set full_name = 'Jordan' where id = pg_temp.m('31');
select pg_temp.ok('a one-word name: no initial', pg_temp.sees('11', 'Jordan: State squad'), true);
update public.profiles set full_name = 'Jordan Junior' where id = pg_temp.m('31');
select pg_temp.as_member('01');
select public.admin_save_milestone(pg_temp.m('32'), 'custom', null, null, null, 'Milestone ' || n, public.club_today() - 60 - n, true)
from generate_series(1, 6) n \g /dev/null
select pg_temp.ok('a member under 18 sees them all, not only the newest five', (select count(*) = 9 from (select pg_temp.as_member('31')) s, public.milestone_wall()), true);
select pg_temp.ok('an adult sees them all', (select count(*) = 9 from (select pg_temp.as_member('11')) s, public.milestone_wall()), true);

-- Switched off: the wall is empty for everyone, and nothing is lost.
select pg_temp.as_member('01');
update public.club_settings set features = features || '{"milestones": false}' where id;
select pg_temp.ok('off: the wall is empty', pg_temp.wall('11') = '', true);
select pg_temp.ok('off: nothing is deleted', (select count(*) = 11 from public.milestones), true);
update public.club_settings set features = features || '{"milestones": true}' where id;
select pg_temp.ok('on again: back as it was', pg_temp.sees('11', 'Kai Senior: 50 games'), true);

-- ---------------------------------------------------------------------------
-- Leaving the wall
-- ---------------------------------------------------------------------------
select pg_temp.as_member('31');
select pg_temp.fails('a member under 18 can''t leave the wall themselves', $$select public.set_my_milestones_off(true)$$);
select pg_temp.as_member('01');
select public.admin_set_milestone_details(pg_temp.m('32'), (extract(year from public.club_today()) - 10)::int, 95) \g /dev/null
select pg_temp.ok('Kai''s 100 games are suggested', pg_temp.suggested(pg_temp.m('32'), 'games'), true);
select pg_temp.as_member('32');
select pg_temp.ok('Kai is on the wall', public.my_milestones_off(), false);
select pg_temp.works('Kai leaves the wall', $$select public.set_my_milestones_off(true)$$);
select pg_temp.ok('Kai is off', public.my_milestones_off(), true);
select pg_temp.ok('Casey no longer sees Kai''s', pg_temp.sees('11', 'Kai'), false);
select pg_temp.ok('nor does Kai', pg_temp.sees('32', 'Kai'), false);
select pg_temp.ok('Kai''s aren''t suggested while he''s off', pg_temp.suggested(pg_temp.m('32'), 'games'), false);
select pg_temp.as_member('32');
select pg_temp.works('Kai comes back', $$select public.set_my_milestones_off(false)$$);
select pg_temp.ok('Casey sees Kai''s again', pg_temp.sees('11', 'Kai Senior'), true);

-- The parent takes the yes back: gone at once, the record kept.
select pg_temp.as_member('41');
select pg_temp.works('Logan says no', $$select public.set_child_celebrate_consent('00000000-0000-0000-0000-000000000031', false)$$);
select pg_temp.ok('Casey no longer sees Jordan''s', pg_temp.sees('11', 'Jordan'), false);
select pg_temp.ok('the withdrawn consent is kept', (select count(*) = 1 from public.child_consents where athlete_id = pg_temp.m('31') and kind = 'celebrate' and withdrawn_at is not null), true);
select pg_temp.ok('Jordan''s milestone is kept', (select count(*) = 1 from public.milestones where profile_id = pg_temp.m('31')), true);

-- The child loses their last verified parent: gone, the yes still in force.
select pg_temp.works('Morgan says yes', $$select pg_temp.as_member('42'), public.set_child_celebrate_consent('00000000-0000-0000-0000-000000000031', true)$$);
select pg_temp.ok('Casey sees Jordan''s again', pg_temp.sees('11', 'Jordan'), true);
update public.profiles set verified_at = null where id in (pg_temp.m('41'), pg_temp.m('42'));
select pg_temp.ok('no verified parent: Casey doesn''t see Jordan''s', pg_temp.sees('11', 'Jordan'), false);
select pg_temp.ok('the yes is still stored and in force', (select count(*) = 1 from public.child_consents where athlete_id = pg_temp.m('31') and kind = 'celebrate' and withdrawn_at is null), true);
update public.profiles set verified_at = now() where id in (pg_temp.m('41'), pg_temp.m('42'));
select pg_temp.ok('verified again: shown again', pg_temp.sees('11', 'Jordan'), true);

-- ---------------------------------------------------------------------------
-- Taking one down
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.fails('a coach can''t take one down', $$select public.admin_remove_milestone((select id from public.milestones where profile_id = '00000000-0000-0000-0000-000000000031'))$$);
select pg_temp.as_member('01');
select pg_temp.works('an admin takes Jordan''s down', $$select public.admin_remove_milestone((select id from public.milestones where profile_id = '00000000-0000-0000-0000-000000000031'))$$);
select pg_temp.ok('gone from the wall', pg_temp.sees('11', 'Jordan'), false);
select pg_temp.ok('taken down: not suggested again, and its row is kept', (select count(*) = 1 from public.milestones where profile_id = pg_temp.m('31') and removed_at is not null), true);
select pg_temp.fails('it can''t be taken down twice', $$select public.admin_remove_milestone((select id from public.milestones where profile_id = '00000000-0000-0000-0000-000000000031'))$$);
