-- Tests for 20270102230000_rehab_exercises.sql: exercises a physio sets on an
-- injury, or the family adds from an outside physio (INJ-20 to INJ-23). Run on
-- a database with the migrations and seed-members.sql loaded. Prints one line
-- per check.
--
-- The rules under test:
--   - off until an admin turns Rehab exercises on; off hides, deletes nothing;
--   - only the athlete's physios set the club's, with a parent's health
--     consent for an under 18; the family adds its own, and neither changes
--     the other's (a physio may stop a family one, with a reason);
--   - the athlete, their parents and their physios read them; coaches,
--     managers, the committee, admins and teammates only see a history line;
--   - today and yesterday can be ticked, by the family only;
--   - a passed review date and a clearance stop them, as gaps, not misses;
--   - one neutral notification a day; ticks go before the injury record.
--
-- Alex (01) admin, Casey (11) coach, Emery (13) manager, Finley (14) squad
-- physio, Gale (21) committee, Jordan (31, 14 years old), Kai (32, adult
-- athlete), Logan (41) and Morgan (42, also a coach) Jordan's parents. Ola
-- (17) is another squad's physio, Hana (18) the Head Physio, Sam (35) a child
-- of Logan's with no sign-in, in Finley's squad.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', case when n = '' then '' else '00000000-0000-0000-0000-0000000000' || n end, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, q text, want text) returns text language plpgsql as
$$ begin execute q; return 'FAIL ' || label || ' (was allowed)';
   exception when others then
     return case when sqlerrm like want then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, q text) returns text language plpgsql as
$$ begin execute q; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.features(patch jsonb) returns void language sql security definer as
$$ update public.club_settings set features = coalesce(features, '{}') || patch where id $$;
create or replace function pg_temp.i(area text) returns uuid language sql security definer as
$$ select id from public.injuries where body_area = area $$;
-- An exercise's id by name: the one in the plan, or else the last that was.
create or replace function pg_temp.x(t text) returns uuid language sql security definer as
$$ select id from public.rehab_exercises where name = t order by stopped_on is not null, starts_on desc limit 1 $$;
-- SQL for the calls under test, every day unless told otherwise.
create or replace function pg_temp.add(area text, t text, days integer[] default '{1,2,3,4,5,6,7}', how text default null, p_id uuid default null) returns text language sql as
$$ select format('select public.save_rehab_exercise(%L, %L, %L, %L, %L)', pg_temp.i(area), p_id, t, how, days) $$;
create or replace function pg_temp.tick(t text, back integer default 0, done boolean default true) returns text language sql as
$$ select format('select public.tick_rehab_exercise(%L, %L, %L)', pg_temp.x(t), public.club_today() - back, done) $$;
-- One plan as the signed-in member reads it: done/due and the exercises in it.
create or replace function pg_temp.plan(area text, s text) returns text language sql as
$$ select (p ->> 'done') || '/' || (p ->> 'due') || ' ' || coalesce((select string_agg(e ->> 'name', ',')
     from jsonb_array_elements(p -> 'exercises') e where e ->> 'stopped_on' is null), 'none')
   from jsonb_array_elements(public.injury_rehab(pg_temp.i(area)) -> 'plans') p where p ->> 'source' = s $$;
create or replace function pg_temp.reads(area text) returns boolean language sql as
$$ select public.injury_rehab(pg_temp.i(area)) is not null $$;
-- Today's list for one person: names, a star for done.
create or replace function pg_temp.today(n text, part text default 'today') returns text language sql as
$$ select (select string_agg((e ->> 'name') || case when (e ->> 'done')::boolean then '*' else '' end, ',')
     from jsonb_array_elements(p -> part) e)
   from jsonb_array_elements(public.my_rehab()) p where p ->> 'athlete_id' = pg_temp.id(n)::text $$;
create or replace function pg_temp.todo(n text, k text) returns text language sql security definer as
$$ select string_agg(title || ' | ' || detail, '; ') from public.member_todos(pg_temp.id(n)) where todo_key like k || '%' $$;
-- Moves every exercise, tick, gap and review date back, as if days had passed.
create or replace function pg_temp.days_pass(n integer) returns void language plpgsql security definer as
$$ begin
     update public.rehab_ticks set day = day - 1000 - n where true;
     update public.rehab_ticks set day = day + 1000 where true;
     update public.rehab_exercises set starts_on = starts_on - n, stopped_on = stopped_on - n where true;
     update public.rehab_plans set review_on = review_on - n where true;
     update public.rehab_gaps set from_on = from_on - n, to_on = to_on - n where true;
   end $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;
insert into auth.users (id, email, email_confirmed_at) values
  (pg_temp.id('17'), 'physio.other@example.test', now()),
  (pg_temp.id('18'), 'physio.head@example.test', now());
update public.profiles p set status = 'approved', full_name = v.name, role = 'physio',
  wwcc_number = v.wwcc, wwcc_expires_on = public.club_today() + 400, verified_at = now(), head_physio = v.head
from (values ('17', 'Ola Otherphysio', 'WWC0017', false), ('18', 'Hana Headphysio', 'WWC0018', true)) v(n, name, wwcc, head)
where p.id = pg_temp.id(v.n);
insert into auth.users (id, email, email_confirmed_at, banned_until, raw_app_meta_data)
values (pg_temp.id('35'), null, null, 'infinity', '{"no_sign_in": true}');
update public.profiles set status = 'approved', role = 'athlete', full_name = 'Sam Small', no_sign_in = true,
  date_of_birth = (public.club_today() - interval '10 years')::date where id = pg_temp.id('35');
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('41'), pg_temp.id('35'));
insert into public.teams (id, name, kind, sort_order) values ('00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'squad', 3);
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000b1', pg_temp.id('17'), 'physio'),
  ('00000000-0000-0000-0000-0000000000a1', pg_temp.id('35'), 'athlete');
insert into public.injuries (athlete_id, reported_by, body_area, description, injured_on, athlete_name) values
  (pg_temp.id('32'), pg_temp.id('32'), 'Calf', 'Pulled it', public.club_today() - 3, 'Kai Senior'),
  (pg_temp.id('35'), pg_temp.id('41'), 'Wrist', 'Fell', public.club_today() - 3, 'Sam Small');

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('anon can call none of it', bool_or(has_function_privilege('anon', f, 'execute')), false)
from unnest(array['public.injury_rehab(uuid)', 'public.my_rehab()', 'public.my_rehab_reviews()', 'public.rehab_home()',
  'public.save_rehab_exercise(uuid, uuid, text, text, integer[])', 'public.stop_rehab_exercise(uuid, text)',
  'public.review_rehab_plan(uuid, date)', 'public.tick_rehab_exercise(uuid, date, boolean)']) f;
select pg_temp.ok('the inner functions aren''t for the app to call', bool_or(has_function_privilege('authenticated', f, 'execute')), false)
from unnest(array['public.rehab_on(uuid)', 'public.rehab_side(uuid)', 'public.rehab_days(public.rehab_exercises, date, date)',
  'public.rehab_injury_to_change(uuid)', 'public.rehab_keep_until(uuid, text, date)', 'public.rehab_follows_clearance()',
  'public.member_todos(uuid, timestamptz)', 'public.member_todos_before_rehab(uuid, timestamptz)',
  'public.purge_expired_records()', 'public.purge_expired_records_before_rehab()', 'public.remove_rehab_ticks_of_leaving_athlete()']) f;
select pg_temp.ok('members can''t reach the tables', bool_or(has_table_privilege('authenticated', t, 'select,insert,update,delete')), false)
from unnest(array['public.rehab_plans', 'public.rehab_exercises', 'public.rehab_ticks', 'public.rehab_gaps']) t;

set role authenticated;
-- ---------------------------------------------------------------------------
-- The switch
-- ---------------------------------------------------------------------------
select pg_temp.as_member('14');
select pg_temp.fails('with the switch never set, a physio can''t set one', pg_temp.add('Calf', 'Calf raises'), 'Only the athlete%');
select pg_temp.ok('and sees nothing to set', pg_temp.reads('Calf'), false);
select pg_temp.features('{"rehabExercises": true}');
select pg_temp.features('{"injuries": false}');
select pg_temp.ok('with Injuries off, rehab is off too', pg_temp.reads('Calf'), false);
select pg_temp.features('{"injuries": true}');
select pg_temp.ok('with both on, the physio can', public.injury_rehab(pg_temp.i('Calf')) ->> 'side' = 'club', true);

-- ---------------------------------------------------------------------------
-- A physio sets a plan
-- ---------------------------------------------------------------------------
select pg_temp.fails('a blank name is refused', pg_temp.add('Calf', '  '), 'Name the exercise%');
select pg_temp.fails('no days is refused', pg_temp.add('Calf', 'Raises', '{}'), 'Pick at least%');
select pg_temp.fails('a long how is refused', pg_temp.add('Calf', 'Raises', '{1}', repeat('x', 501)), 'Keep how%');
select pg_temp.works('the squad''s physio sets one', pg_temp.add('Calf', 'Calf raises', '{1,2,3,4,5,6,7}', ' 3 sets of 10 '));
select pg_temp.works('and another', pg_temp.add('Calf', 'Balance'));
select pg_temp.eq('the plan starts with none done', pg_temp.plan('Calf', 'club'), '0/0 Calf raises,Balance');
select pg_temp.ok('its review date is two weeks ahead', (public.injury_rehab(pg_temp.i('Calf')) -> 'plans' -> 0 ->> 'review_on')::date = public.club_today() + 14, true);
select pg_temp.eq('how to do it is trimmed', public.injury_rehab(pg_temp.i('Calf')) -> 'plans' -> 0 -> 'exercises' -> 0 ->> 'how', '3 sets of 10');
select pg_temp.as_member('18');
select pg_temp.works('the Head Physio can add to it', pg_temp.add('Calf', 'Bridge'));
select pg_temp.works('and stop it', format('select public.stop_rehab_exercise(%L)', pg_temp.x('Bridge')));
reset role;
select pg_temp.eq('the history has one line for the plan, not one per exercise',
  (select string_agg(coalesce(author_role, '-') || ' ' || notes, ';') from public.injury_updates where injury_id = pg_temp.i('Calf') and kind = 'rehab_set'), 'physio Rehab exercises are set.');
set role authenticated;

-- ---------------------------------------------------------------------------
-- Who reads it, and who doesn't
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select pg_temp.eq('the athlete reads it', pg_temp.plan('Calf', 'club'), '0/0 Calf raises,Balance');
select pg_temp.as_member(n), pg_temp.ok(who || ' can''t read the exercises', pg_temp.reads('Calf'), false)
from (values ('01', 'an admin'), ('11', 'their coach'), ('13', 'their manager'), ('21', 'a committee member'), ('17', 'another squad''s physio'), ('31', 'a teammate'), ('41', 'a teammate''s parent')) v(n, who);
select pg_temp.as_member(n), pg_temp.fails(who || ' can''t ' || what, q, want)
from (values ('01', 'an admin'), ('11', 'their coach'), ('13', 'their manager'), ('21', 'a committee member'), ('17', 'another squad''s physio'), ('31', 'a teammate')) v(n, who),
  (values ('set one', pg_temp.add('Calf', 'Hacked'), 'Only the athlete%'),
    ('change one', pg_temp.add('Calf', 'Hacked', '{1}', null, pg_temp.x('Balance')), 'Only the athlete%'),
    ('stop one', format('select public.stop_rehab_exercise(%L, %L)', pg_temp.x('Balance'), 'no'), 'Only the athlete%'),
    ('move the review', format('select public.review_rehab_plan(%L, %L)', pg_temp.i('Calf'), public.club_today() + 7), 'Only the athlete%'),
    ('tick one', pg_temp.tick('Balance'), 'Only the athlete%')) w(what, q, want);
select pg_temp.as_member('11');
select pg_temp.eq('the coach reads only that a plan is set', (select string_agg(kind::text || ': ' || notes, ';') from public.injury_updates where injury_id = pg_temp.i('Calf')), 'rehab_set: Rehab exercises are set.');
select pg_temp.ok('the coach''s injury says nothing of the exercises', (select to_jsonb(v)::text like '%Calf raises%' from public.visible_injuries(true, pg_temp.i('Calf')) v), false);
select pg_temp.as_member('01');
select pg_temp.ok('nor does an admin''s', (select coalesce(string_agg(to_jsonb(v)::text, ''), '') like '%Calf raises%' from public.visible_injuries(true, pg_temp.i('Calf')) v), false);

-- ---------------------------------------------------------------------------
-- An under 18: a parent's consent, and who the physio is
-- ---------------------------------------------------------------------------
select pg_temp.as_member('14');
select pg_temp.fails('without health consent, the physio can''t set one for Jordan', pg_temp.add('Ankle', 'Towel stretch'), 'Only the athlete%');
select pg_temp.ok('or see there is anything', pg_temp.reads('Ankle'), false);
select pg_temp.as_member('41');
select pg_temp.works('a parent gives health consent', $$select public.set_child_consent(pg_temp.id('31'), true, true)$$);
select pg_temp.as_member('14');
select pg_temp.works('then the physio can', pg_temp.add('Ankle', 'Towel stretch'));
select pg_temp.as_member('31');
select pg_temp.eq('Jordan has it today', pg_temp.today('31'), 'Towel stretch');
select pg_temp.as_member('41');
select pg_temp.eq('so does their parent', pg_temp.today('31'), 'Towel stretch');
select pg_temp.ok('but it''s Jordan''s job, not the parent''s', (select (p ->> 'acts')::boolean from jsonb_array_elements(public.my_rehab()) p where p ->> 'athlete_id' = pg_temp.id('31')::text), false);
select pg_temp.as_member('42');
select pg_temp.eq('a coach who is their parent reads it as a parent', pg_temp.today('31'), 'Towel stretch');
select pg_temp.as_member('11');
select pg_temp.ok('Jordan''s coach doesn''t, consent or not', pg_temp.reads('Ankle'), false);
select pg_temp.as_member('41');
select pg_temp.works('consent is withdrawn', $$select public.set_child_consent(pg_temp.id('31'), true, false)$$);
select pg_temp.eq('the family keeps the list', pg_temp.today('31'), 'Towel stretch');
select pg_temp.as_member('14');
select pg_temp.ok('the physio loses it at once', pg_temp.reads('Ankle'), false);
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('31'), true, true);

-- ---------------------------------------------------------------------------
-- The family's own, from an outside physio
-- ---------------------------------------------------------------------------
select pg_temp.works('a parent adds one for Jordan', pg_temp.add('Ankle', 'Band pulls'));
select pg_temp.eq('it is in the family''s plan, apart from the physio''s', pg_temp.plan('Ankle', 'family') || ' + ' || pg_temp.plan('Ankle', 'club'), '0/0 Band pulls + 0/0 Towel stretch');
select pg_temp.eq('marked with who added it', (select e ->> 'added_by_name' from jsonb_path_query(public.injury_rehab(pg_temp.i('Ankle')), '$.plans[*] ? (@.source == "family").exercises[*]') e), 'Logan Parent');
select pg_temp.fails('a parent can''t change the physio''s', pg_temp.add('Ankle', 'Hacked', '{1}', null, pg_temp.x('Towel stretch')), 'You can''t change%');
select pg_temp.fails('or stop it', format('select public.stop_rehab_exercise(%L)', pg_temp.x('Towel stretch')), 'Talk to the physio%');
select pg_temp.as_member('14');
select pg_temp.eq('the physio sees the family''s', pg_temp.plan('Ankle', 'family'), '0/0 Band pulls');
select pg_temp.fails('but can''t rewrite it', pg_temp.add('Ankle', 'Hacked', '{1}', null, pg_temp.x('Band pulls')), 'You can''t change%');
select pg_temp.fails('or stop it without a reason', format('select public.stop_rehab_exercise(%L, %L)', pg_temp.x('Band pulls'), '  '), 'Say why%');
select pg_temp.works('with one, it stops', format('select public.stop_rehab_exercise(%L, %L)', pg_temp.x('Band pulls'), 'Too early'));
select pg_temp.as_member('31');
select pg_temp.eq('and the family reads why', (select (e ->> 'stopped_by_name') || ': ' || (e ->> 'stop_reason') from jsonb_path_query(public.injury_rehab(pg_temp.i('Ankle')), '$.plans[*] ? (@.source == "family").exercises[*]') e), 'Finley Physio: Too early');
select pg_temp.eq('it is off today''s list', pg_temp.today('31'), 'Towel stretch');

-- ---------------------------------------------------------------------------
-- Ticking
-- ---------------------------------------------------------------------------
select pg_temp.as_member('14');
select pg_temp.fails('a physio can''t tick for the athlete', pg_temp.tick('Balance'), 'Only the athlete or%');
select pg_temp.as_member('32');
select pg_temp.works('Kai ticks one', pg_temp.tick('Balance'));
select pg_temp.works('twice is fine', pg_temp.tick('Balance'));
select pg_temp.eq('today shows it done', pg_temp.today('32'), 'Calf raises,Balance*');
select pg_temp.works('and it can be taken back', pg_temp.tick('Balance', 0, false));
select pg_temp.eq('not done again', pg_temp.today('32'), 'Calf raises,Balance');
select pg_temp.fails('tomorrow can''t be ticked', pg_temp.tick('Balance', -1), 'You can only tick%');
select pg_temp.fails('yesterday was before it started', pg_temp.tick('Balance', 1), '%isn''t for that day');
select pg_temp.works('one done', pg_temp.tick('Calf raises'));
select pg_temp.eq('a day with one left isn''t done', pg_temp.plan('Calf', 'club'), '0/0 Calf raises,Balance');
select pg_temp.works('both done', pg_temp.tick('Balance'));
select pg_temp.eq('now it is', pg_temp.plan('Calf', 'club'), '1/1 Calf raises,Balance');
select pg_temp.days_pass(1);
select pg_temp.eq('today not done yet isn''t counted against them', pg_temp.plan('Calf', 'club'), '1/1 Calf raises,Balance');
select pg_temp.eq('yesterday is there for a late tick', pg_temp.today('32', 'yesterday'), 'Calf raises*,Balance*');
select pg_temp.days_pass(1);
select pg_temp.fails('two days ago can''t be ticked', pg_temp.tick('Balance', 2), 'You can only tick%');
select pg_temp.eq('a day gone by undone counts', pg_temp.plan('Calf', 'club'), '1/2 Calf raises,Balance');
select pg_temp.works('yesterday ticked late', pg_temp.tick('Balance', 1));
select pg_temp.works('all of it', pg_temp.tick('Calf raises', 1));
select pg_temp.eq('makes it done', pg_temp.plan('Calf', 'club'), '2/2 Calf raises,Balance');
select pg_temp.as_member('41');
select pg_temp.works('a parent ticks for Jordan', pg_temp.tick('Towel stretch'));
select pg_temp.as_member('14');
select pg_temp.ok('and the physio sees who did', (select bool_or(r ->> 'by' = 'Logan Parent') from jsonb_path_query(public.injury_rehab(pg_temp.i('Ankle')), '$.plans[*].exercises[*].recent[*]') r), true);

-- ---------------------------------------------------------------------------
-- Changing one keeps what was done
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select public.tick_rehab_exercise(pg_temp.x('Balance'), public.club_today(), true);
select pg_temp.as_member('14');
select pg_temp.works('the physio changes Balance', pg_temp.add('Calf', 'Balance, eyes shut', '{1,2,3,4,5,6,7}', null, pg_temp.x('Balance')));
select pg_temp.eq('it takes the same place, and past days still count', pg_temp.plan('Calf', 'club'), '2/2 Calf raises,Balance, eyes shut');
select pg_temp.ok('the old wording is kept as replaced', (select bool_or((e ->> 'replaced')::boolean) from jsonb_path_query(public.injury_rehab(pg_temp.i('Calf')), '$.plans[*].exercises[*] ? (@.name == "Balance")') e), true);
select pg_temp.fails('the old one can''t be changed again', pg_temp.add('Calf', 'X', '{1}', null, pg_temp.x('Balance')), '%stopped or changed%');
select pg_temp.as_member('32');
select pg_temp.eq('today''s tick goes with it', pg_temp.today('32'), 'Calf raises,Balance, eyes shut*');
select pg_temp.as_member('14');
select count(public.save_rehab_exercise(pg_temp.i('Calf'), null, 'Extra ' || n, null, '{1}')) from generate_series(1, 6) n;
select pg_temp.fails('a ninth is refused', pg_temp.add('Calf', 'Ninth'), 'There are 8%');
select count(public.stop_rehab_exercise(pg_temp.x('Extra ' || n))) from generate_series(1, 6) n;

-- ---------------------------------------------------------------------------
-- To-dos and notifications
-- ---------------------------------------------------------------------------
select pg_temp.eq('Kai gets one neutral notification for everything left', pg_temp.todo('32', 'rehab:'), 'You have something to tick off today | Open FirstPass HQ to see what it is');
select pg_temp.as_member('32');
select public.tick_rehab_exercise(pg_temp.x('Calf raises'), public.club_today(), true);
select pg_temp.eq('none once it''s all done', pg_temp.todo('32', 'rehab:'), null);
select public.tick_rehab_exercise(pg_temp.x('Calf raises'), public.club_today(), false);
select pg_temp.eq('no to-do for the physio, the coach or an admin', concat(pg_temp.todo('14', 'rehab:'), pg_temp.todo('11', 'rehab:'), pg_temp.todo('01', 'rehab:')), '');
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('35'), true, true);
select public.tick_rehab_exercise(pg_temp.x('Towel stretch'), public.club_today(), false);
select pg_temp.eq('a parent gets none for a child with a sign-in', pg_temp.todo('41', 'rehab:'), null);
select pg_temp.eq('the child does', pg_temp.todo('31', 'rehab:'), 'You have something to tick off today | Open FirstPass HQ to see what it is');
select pg_temp.as_member('14');
select public.save_rehab_exercise(pg_temp.i('Wrist'), null, 'Wrist curls', null, '{1,2,3,4,5,6,7}') is not null;
select pg_temp.eq('a parent gets it for a child with none', pg_temp.todo('41', 'rehab:'), 'You have something to tick off today for Sam Small | Open FirstPass HQ to see what it is');
select pg_temp.ok('no notification says rehab, injury, exercise or where it hurts',
  (select bool_or((pg_temp.todo(n, 'rehab') || '') ~* 'rehab|injur|exercise|calf|wrist|ankle') from unnest(array['31', '32', '41']) n), false);

-- ---------------------------------------------------------------------------
-- The review date
-- ---------------------------------------------------------------------------
select pg_temp.eq('no review to-do two weeks out', (select count(*)::text from public.my_rehab_reviews() where injury_id = pg_temp.i('Wrist')), '0');
select pg_temp.fails('a review date past 6 weeks is refused', format('select public.review_rehab_plan(%L, %L)', pg_temp.i('Calf'), public.club_today() + 43), 'Choose a review%');
select pg_temp.fails('today is refused', format('select public.review_rehab_plan(%L, %L)', pg_temp.i('Calf'), public.club_today()), 'Choose a review%');
select pg_temp.days_pass(11); -- Calf and Ankle are now 1 day from review, Wrist 3.
select pg_temp.eq('the physio is asked from 3 days before', (select count(*)::text from public.my_rehab_reviews()), '3');
select pg_temp.as_member('32');
select pg_temp.eq('the athlete isn''t asked about the physio''s plan', (select count(*)::text from public.my_rehab_reviews()), '0');
select pg_temp.as_member('14');
select pg_temp.ok('the physio is notified', pg_temp.todo('14', 'rehab-review:') like '%Review Kai Senior’s plan | Keep it, change it or end it%', true);
select pg_temp.eq('before the date, done and due', pg_temp.plan('Calf', 'club'), '2/13 Calf raises,Balance, eyes shut');
select pg_temp.days_pass(3); -- Two days past Calf's review.
select pg_temp.as_member('32');
select pg_temp.eq('nobody kept it, so nothing shows', pg_temp.today('32'), null);
select pg_temp.fails('or can be ticked', pg_temp.tick('Calf raises'), '%isn''t for that day');
select pg_temp.eq('or notified', pg_temp.todo('32', 'rehab:'), null);
select pg_temp.as_member('14');
select pg_temp.eq('days after the date aren''t due', pg_temp.plan('Calf', 'club'), '2/15 Calf raises,Balance, eyes shut');
select pg_temp.works('the physio keeps it going', format('select public.review_rehab_plan(%L, %L)', pg_temp.i('Calf'), public.club_today() + 7));
select pg_temp.eq('the day between isn''t a missed one', pg_temp.plan('Calf', 'club'), '2/15 Calf raises,Balance, eyes shut');
select pg_temp.as_member('32');
select pg_temp.eq('and it is back today', pg_temp.today('32'), 'Calf raises,Balance, eyes shut');
select pg_temp.as_member('41');
select public.save_rehab_exercise(pg_temp.i('Ankle'), null, 'Hops', null, '{1,2,3,4,5,6,7}') is not null;
select public.review_rehab_plan(pg_temp.i('Ankle'), public.club_today() + 2);
select pg_temp.eq('the family is asked about its own plan', (select string_agg(source, ',') from public.my_rehab_reviews()), 'family');
select pg_temp.eq('in neutral words', pg_temp.todo('41', 'rehab-review:'), 'You have something to check is up to date | Open FirstPass HQ to see what it is');
select pg_temp.works('and can end it', format('select public.review_rehab_plan(%L, null)', pg_temp.i('Ankle')));
select pg_temp.eq('the family''s has no exercises left', pg_temp.plan('Ankle', 'family'), '0/0 none');
select pg_temp.eq('the physio''s is as it was', split_part(pg_temp.plan('Ankle', 'club'), ' ', 2), 'Towel');
select pg_temp.ok('Today asks for both lists at once', (select public.rehab_home() -> 'people' = public.my_rehab() and public.rehab_home() -> 'reviews' = '[]'::jsonb), true);
select pg_temp.fails('ending it twice is refused', format('select public.review_rehab_plan(%L, null)', pg_temp.i('Ankle')), 'There are no exercises%');

-- ---------------------------------------------------------------------------
-- Clearance
-- ---------------------------------------------------------------------------
reset role;
update public.injuries set status = 'clearance_requested' where body_area = 'Calf';
set role authenticated;
select pg_temp.as_member('32');
select pg_temp.eq('waiting for sign-off, the exercises carry on', pg_temp.today('32'), 'Calf raises,Balance, eyes shut');
select pg_temp.fails('but a new plan can''t start', pg_temp.add('Calf', 'Mine'), '%waiting for sign-off%');
select pg_temp.as_member('14');
select pg_temp.works('the physio clears Kai, whatever was done', format('select public.endorse_clearance(%L, %L)', pg_temp.i('Calf'), 'Good to go'));
reset role;
select pg_temp.ok('Kai is cleared', (select status = 'cleared' from public.injuries where body_area = 'Calf'), true);
set role authenticated;
select pg_temp.as_member('32');
select pg_temp.eq('the exercises stop at once', pg_temp.today('32'), null);
select pg_temp.fails('nothing can be ticked', pg_temp.tick('Calf raises'), '%cleared%');
select pg_temp.ok('Kai can still read what was done', pg_temp.reads('Calf'), true);
select pg_temp.as_member('14');
select pg_temp.fails('or set', pg_temp.add('Calf', 'More'), '%cleared%');
select pg_temp.eq('and nobody is asked to review it', (select count(*)::text from public.my_rehab_reviews() where injury_id = pg_temp.i('Calf')), '0');
select pg_temp.eq('the count as it stood', split_part(pg_temp.plan('Calf', 'club'), ' ', 1), '2/15');
select pg_temp.days_pass(3);
reset role;
update public.injuries set status = 'injured', cleared_at = null, cleared_by = null where body_area = 'Calf';
set role authenticated;
select pg_temp.eq('sent back 3 days later, those days aren''t missed', pg_temp.plan('Calf', 'club'), '2/15 Calf raises,Balance, eyes shut');
select pg_temp.as_member('32');
select pg_temp.eq('and today''s are back', pg_temp.today('32'), 'Calf raises,Balance, eyes shut');
reset role;
select pg_temp.ok('no governance check mentions rehab', exists (select 1 from pg_proc where proname = 'run_clearance_governance_checks' and prosrc ilike '%rehab%'), false);

-- ---------------------------------------------------------------------------
-- Off keeps everything; the notice to a physio who is stood down
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.features('{"rehabExercises": false}');
select pg_temp.ok('off: the athlete sees nothing', pg_temp.reads('Calf') or pg_temp.today('32') is not null, false);
select pg_temp.eq('off: nothing is notified', concat(pg_temp.todo('32', 'rehab'), pg_temp.todo('14', 'rehab')), '');
select pg_temp.features('{"rehabExercises": true}');
select pg_temp.eq('on again: nothing was lost', pg_temp.plan('Calf', 'club'), '2/15 Calf raises,Balance, eyes shut');
reset role;
update public.profiles set stood_down_at = now() where id = pg_temp.id('14');
set role authenticated;
select pg_temp.as_member('14');
select pg_temp.ok('a stood-down physio loses it', pg_temp.reads('Calf'), false);
reset role;
update public.profiles set stood_down_at = null where id = pg_temp.id('14');

-- ---------------------------------------------------------------------------
-- Keeping records
-- ---------------------------------------------------------------------------
create or replace function pg_temp.ticks(area text) returns text language sql as
$$ select count(*)::text from public.rehab_ticks t join public.rehab_exercises e on e.id = t.exercise_id where e.injury_id = pg_temp.i(area) $$;
update public.injuries set status = 'cleared', cleared_at = now() - interval '370 days' where body_area = 'Calf';
select pg_temp.ok('there are ticks to remove', pg_temp.ticks('Calf')::int > 0, true);
update public.club_settings set retention_enabled = false where id;
select public.purge_expired_records() is not null;
select pg_temp.ok('nothing goes while Remove old records is off', pg_temp.ticks('Calf')::int > 0, true);
update public.club_settings set retention_enabled = true, retention_injury_documents_days = 365 where id;
update public.injuries set cleared_at = now() - interval '360 days' where body_area = 'Calf';
select public.purge_expired_records() is not null;
select pg_temp.ok('or within a year of clearing', pg_temp.ticks('Calf')::int > 0, true);
update public.injuries set cleared_at = now() - interval '370 days' where body_area = 'Calf';
insert into public.concerns (raised_by, raised_by_name, body, about_member_id, about_member_name)
values (pg_temp.id('11'), 'Casey Coach', 'Worried about Kai', pg_temp.id('32'), 'Kai Senior');
select public.purge_expired_records() is not null;
select pg_temp.ok('a held member''s ticks stay', pg_temp.ticks('Calf')::int > 0, true);
delete from public.concerns where about_member_id = pg_temp.id('32');
select pg_temp.ok('the clean-up counts what it removed', (public.purge_expired_records() ->> 'rehab_ticks')::int > 0, true);
select pg_temp.eq('a year after clearing, the ticks go', pg_temp.ticks('Calf'), '0');
select pg_temp.ok('the exercises stay', exists (select 1 from public.rehab_exercises where injury_id = pg_temp.i('Calf')), true);

-- Jordan leaves the club.
insert into public.rehab_ticks (exercise_id, day) values (pg_temp.x('Towel stretch'), public.club_today() - 20) on conflict do nothing;
set role authenticated;
select pg_temp.as_member('01');
select pg_temp.works('an admin deletes Jordan', $$select public.admin_delete_member(pg_temp.id('31'))$$);
reset role;
select pg_temp.eq('the ticks go with the account', pg_temp.ticks('Ankle'), '0');
set role authenticated;
select pg_temp.as_member('01');
select pg_temp.eq('an admin who keeps the record reads the exercises', pg_temp.plan('Ankle', 'club'), '0/0 Towel stretch');
select pg_temp.as_member('11');
select pg_temp.ok('a coach doesn''t', pg_temp.reads('Ankle'), false);
select pg_temp.as_member('14');
select pg_temp.ok('nor the physio', pg_temp.reads('Ankle'), false);
select pg_temp.as_member('21');
select pg_temp.ok('nor a committee member whose check has lapsed', pg_temp.reads('Ankle'), false);
reset role;
delete from public.injuries where body_area = 'Calf';
select pg_temp.eq('the exercises go with the injury', (select count(*)::text from public.rehab_plans where injury_id not in (select id from public.injuries)), '0');
