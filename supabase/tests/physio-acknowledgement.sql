-- Tests for 20261205310000_physio_acknowledgement.sql and
-- 20261205320000_physio_confirms_injury.sql: saying whether the athlete has
-- seen a physio when reporting an injury, changing it later, and a physio
-- confirming the injury with optional notes and a prognosis (INJ-15, INJ-16).
-- The function keeps its first name, acknowledge_injury.
-- Run on a fresh database with the migrations and seed-members.sql loaded.
-- Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails_with(label text, statement text, words text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when position(words in sqlerrm) > 0 then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.injury(p_area text) returns uuid language sql as
$$ select id from public.injuries where body_area = p_area $$;
create or replace function pg_temp.row(p_area text) returns public.injuries language sql as
$$ select * from public.injuries where body_area = p_area $$;
-- What the signed-in member's list says about an injury.
create or replace function pg_temp.can_ack(p_area text) returns boolean language sql as
$$ select (select can_acknowledge from public.visible_injuries(true) where body_area = p_area) $$;
create or replace function pg_temp.listed(p_area text) returns boolean language sql as
$$ select exists (select 1 from public.visible_injuries(true) where body_area = p_area) $$;
create or replace function pg_temp.todos(p_member text) returns table (todo_key text) language sql as
$$ select todo_key from public.member_todos(pg_temp.id(p_member)) $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;

-- A physio of another squad, and a Head Physio in no squad.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000017', 'physio.other@example.test', now()),
  ('00000000-0000-0000-0000-000000000018', 'physio.head@example.test', now());
update public.profiles p set status = 'approved', full_name = v.name, role = 'physio',
  wwcc_number = v.wwcc, wwcc_expires_on = public.club_today() + 400, verified_at = now(),
  head_physio = v.head
from (values
  ('00000000-0000-0000-0000-000000000017', 'Ola Otherphysio', 'WWC0017', false),
  ('00000000-0000-0000-0000-000000000018', 'Hana Headphysio', 'WWC0018', true)
) as v(id, name, wwcc, head)
where p.id = v.id::uuid;
insert into public.teams (id, name, kind, sort_order) values
  ('00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'squad', 3);
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000b1', pg_temp.id('17'), 'physio');
select set_config('request.jwt.claim.sub', '', false);

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can report with seen-a-physio', has_function_privilege('authenticated', 'public.report_injury(uuid, text, text, date, text, date, boolean, boolean, boolean, text, text)', 'execute'), true);
select pg_temp.ok('anon cannot report', has_function_privilege('anon', 'public.report_injury(uuid, text, text, date, text, date, boolean, boolean, boolean, text, text)', 'execute'), false);
select pg_temp.ok('the 7-argument report_injury is gone', to_regprocedure('public.report_injury(uuid, text, text, date, text, date, boolean)') is null, true);
select pg_temp.ok('members can change who they saw', has_function_privilege('authenticated', 'public.update_injury_physio_seen(uuid, boolean, boolean, text, text)', 'execute'), true);
select pg_temp.ok('anon cannot change who they saw', has_function_privilege('anon', 'public.update_injury_physio_seen(uuid, boolean, boolean, text, text)', 'execute'), false);
select pg_temp.ok('members can acknowledge', has_function_privilege('authenticated', 'public.acknowledge_injury(uuid, text, date)', 'execute'), true);
select pg_temp.ok('anon cannot acknowledge', has_function_privilege('anon', 'public.acknowledge_injury(uuid, text, date)', 'execute'), false);
select pg_temp.ok('the 2-argument acknowledge_injury is gone', to_regprocedure('public.acknowledge_injury(uuid, text)') is null, true);
select pg_temp.ok('anon cannot list injuries', has_function_privilege('anon', 'public.visible_injuries(boolean, uuid)', 'execute'), false);
select pg_temp.ok('members can list injuries', has_function_privilege('authenticated', 'public.visible_injuries(boolean, uuid)', 'execute'), true);
select pg_temp.ok('helpers are closed: can_acknowledge_injury', has_function_privilege('authenticated', 'public.can_acknowledge_injury(uuid)', 'execute'), false);
select pg_temp.ok('helpers are closed: athlete_has_physio', has_function_privilege('authenticated', 'public.athlete_has_physio(uuid)', 'execute'), false);
select pg_temp.ok('helpers are closed: injury_physio_seen_text', has_function_privilege('authenticated', 'public.injury_physio_seen_text(boolean, boolean, text, text)', 'execute'), false);
select pg_temp.ok('helpers are closed: member_todos_before_physio_ack', has_function_privilege('authenticated', 'public.member_todos_before_physio_ack(uuid, timestamptz)', 'execute'), false);
select pg_temp.ok('helpers are closed: member_todos', has_function_privilege('authenticated', 'public.member_todos(uuid, timestamptz)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- Reporting says whether they've seen a physio
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select pg_temp.fails_with('seen someone else, with no name, is refused', $$select public.report_injury(pg_temp.id('32'), 'Calf', 'Pulled it', public.club_today(), null, null, false, true, false, null, 'City Physio')$$, 'name and practice');
select pg_temp.fails_with('seen someone else, with no practice, is refused', $$select public.report_injury(pg_temp.id('32'), 'Calf', 'Pulled it', public.club_today(), null, null, false, true, false, 'Sam Lee', '  ')$$, 'name and practice');
select pg_temp.fails_with('seen, without saying who, is refused', $$select public.report_injury(pg_temp.id('32'), 'Calf', 'Pulled it', public.club_today(), null, null, false, true, null, null, null)$$, 'club’s or team’s physio');
select pg_temp.fails_with('a name over 200 characters is refused', format($$select public.report_injury(pg_temp.id('32'), 'Calf', 'Pulled it', public.club_today(), null, null, false, true, false, %L, 'City Physio')$$, repeat('a', 201)), 'under 200');
select pg_temp.ok('nothing saved by the refusals', (select count(*) = 0 from public.injuries where body_area = 'Calf'), true);
select pg_temp.works('Kai reports a calf, seen Sam Lee at City Physio', $$select public.report_injury(pg_temp.id('32'), 'Calf', 'Pulled it', public.club_today(), null, null, false, true, false, ' Sam Lee ', 'City Physio')$$);
select pg_temp.ok('the injury keeps who they saw, trimmed', (select seen_physio and not seen_club_physio and seen_physio_name = 'Sam Lee' and seen_physio_practice = 'City Physio' from pg_temp.row('Calf')), true);
select pg_temp.ok('Kai reads it back', (select seen_physio and seen_physio_name = 'Sam Lee' from public.visible_injuries() where body_area = 'Calf'), true);
select pg_temp.works('Kai reports a hamstring, seen the club physio', $$select public.report_injury(pg_temp.id('32'), 'Hamstring', 'Tight', public.club_today(), null, null, false, true, true, 'Ignored', 'Ignored')$$);
select pg_temp.ok('club physio: no name or practice kept', (select seen_physio and seen_club_physio and seen_physio_name is null and seen_physio_practice is null from pg_temp.row('Hamstring')), true);
select pg_temp.works('Kai reports a shoulder, not seen anyone', $$select public.report_injury(pg_temp.id('32'), 'Shoulder', 'Sore', public.club_today(), null, null, false, false, false, 'Ignored', 'Ignored')$$);
select pg_temp.ok('not seen: nothing else kept', (select seen_physio = false and seen_club_physio is null and seen_physio_name is null from pg_temp.row('Shoulder')), true);
select pg_temp.works('an older app build reports with 7 arguments', $$select public.report_injury(pg_temp.id('32'), 'Wrist', 'Fell', public.club_today(), null, null, false)$$);
select pg_temp.ok('an older build leaves it unsaid', (select seen_physio is null from pg_temp.row('Wrist')), true);
select pg_temp.ok('nobody has acknowledged a new report', (select physio_acknowledged_at is null from pg_temp.row('Calf')), true);
select pg_temp.ok('Kai is told a physio looks after him', (select has_physio from public.visible_injuries() where body_area = 'Calf'), true);
select pg_temp.ok('Kai cannot acknowledge his own report', pg_temp.can_ack('Calf'), false);
select pg_temp.fails_with('Kai cannot acknowledge it', $$select public.acknowledge_injury(pg_temp.injury('Calf'))$$, 'physios');

-- ---------------------------------------------------------------------------
-- Changing it later: the athlete and their parents, nobody else
-- ---------------------------------------------------------------------------
select pg_temp.works('Kai says he saw the club physio after all', $$select public.update_injury_physio_seen(pg_temp.injury('Shoulder'), true, true)$$);
select pg_temp.ok('the injury says so', (select seen_physio and seen_club_physio from pg_temp.row('Shoulder')), true);
select pg_temp.ok('the change is in the history', (select count(*) = 1 from public.injury_updates where injury_id = pg_temp.injury('Shoulder') and kind = 'physio_seen' and notes = 'Seen the club’s or team’s physio' and author_name = 'Kai Senior'), true);
select pg_temp.works('saving the same again changes nothing', $$select public.update_injury_physio_seen(pg_temp.injury('Shoulder'), true, true)$$);
select pg_temp.ok('no second history entry', (select count(*) = 1 from public.injury_updates where injury_id = pg_temp.injury('Shoulder') and kind = 'physio_seen'), true);
select pg_temp.works('Kai adds who he saw for the wrist', $$select public.update_injury_physio_seen(pg_temp.injury('Wrist'), true, false, 'Dr Pat Ng', 'Northside Sports Medicine')$$);
select pg_temp.ok('the history names them', (select count(*) = 1 from public.injury_updates where injury_id = pg_temp.injury('Wrist') and kind = 'physio_seen' and notes = 'Seen Dr Pat Ng, Northside Sports Medicine'), true);
select pg_temp.fails_with('a later change still needs the practice', $$select public.update_injury_physio_seen(pg_temp.injury('Wrist'), true, false, 'Dr Pat Ng', null)$$, 'name and practice');
select pg_temp.fails_with('a later change must say yes or no', $$select public.update_injury_physio_seen(pg_temp.injury('Wrist'), null)$$, 'Say whether');
select pg_temp.works('Kai changes the shoulder back to not seen', $$select public.update_injury_physio_seen(pg_temp.injury('Shoulder'), false)$$);
select pg_temp.ok('not seen clears the rest', (select seen_physio = false and seen_club_physio is null from pg_temp.row('Shoulder')), true);
select pg_temp.as_member('14');
select pg_temp.fails_with('a physio cannot change who the athlete saw', $$select public.update_injury_physio_seen(pg_temp.injury('Wrist'), false)$$, 'athlete and their parents');
select pg_temp.as_member('11');
select pg_temp.fails_with('a coach cannot', $$select public.update_injury_physio_seen(pg_temp.injury('Wrist'), false)$$, 'athlete and their parents');
select pg_temp.as_member('01');
select pg_temp.fails_with('an admin cannot', $$select public.update_injury_physio_seen(pg_temp.injury('Wrist'), false)$$, 'athlete and their parents');
select pg_temp.as_member('31');
select pg_temp.fails_with('another athlete cannot', $$select public.update_injury_physio_seen(pg_temp.injury('Wrist'), false)$$, 'athlete and their parents');

-- A parent reports for their child, and changes it later.
select pg_temp.as_member('41');
select pg_temp.works('Logan reports Jordan''s knee, seen nobody yet', $$select public.report_injury(pg_temp.id('31'), 'Knee', 'Twisted it', public.club_today(), null, null, false, false)$$);
select pg_temp.works('Logan adds Jordan''s outside physio later', $$select public.update_injury_physio_seen(pg_temp.injury('Knee'), true, false, 'Robin Park', 'Park Physiotherapy')$$);
select pg_temp.ok('Jordan''s injury keeps it', (select seen_physio_name = 'Robin Park' from pg_temp.row('Knee')), true);
select pg_temp.as_member('31');
select pg_temp.works('Jordan can change it too', $$select public.update_injury_physio_seen(pg_temp.injury('Knee'), true, false, 'Robin Park', 'Park Physio Clinic')$$);

-- ---------------------------------------------------------------------------
-- Acknowledging: the athlete's physios, on the existing consent rules
-- ---------------------------------------------------------------------------
select pg_temp.as_member('14');
select pg_temp.ok('Kai''s squad physio can acknowledge his calf', pg_temp.can_ack('Calf'), true);
select pg_temp.ok('the physio has a to-do for it', (select count(*) = 1 from pg_temp.todos('14') where todo_key = 'injury-acknowledge:' || pg_temp.injury('Calf')), true);
select pg_temp.ok('the to-do names Kai', (select count(*) = 1 from public.member_todos(pg_temp.id('14')) where todo_key = 'injury-acknowledge:' || pg_temp.injury('Calf') and title = 'Confirm Kai Senior’s injury' and href = '/injuries/' || pg_temp.injury('Calf')), true);
select pg_temp.ok('the to-do never names the body area', (select count(*) = 0 from public.member_todos(pg_temp.id('14')) where todo_key like 'injury-acknowledge:%' and (title || detail) ilike '%calf%'), true);
select pg_temp.ok('without health consent, no to-do for Jordan''s knee', (select count(*) = 0 from pg_temp.todos('14') where todo_key = 'injury-acknowledge:' || pg_temp.injury('Knee')), true);
select pg_temp.fails_with('without health consent, the physio cannot acknowledge Jordan''s knee', $$select public.acknowledge_injury(pg_temp.injury('Knee'))$$, 'physios');
select pg_temp.as_member('18');
select pg_temp.ok('the Head Physio can acknowledge it too', pg_temp.can_ack('Calf'), true);
select pg_temp.ok('the Head Physio has a to-do too', (select count(*) = 1 from pg_temp.todos('18') where todo_key = 'injury-acknowledge:' || pg_temp.injury('Calf')), true);
select pg_temp.as_member('17');
select pg_temp.ok('a physio of another squad doesn''t see it', pg_temp.listed('Calf'), false);
select pg_temp.fails_with('a physio of another squad cannot acknowledge', $$select public.acknowledge_injury(pg_temp.injury('Calf'))$$, 'physios');
select pg_temp.ok('nor gets a to-do', (select count(*) = 0 from pg_temp.todos('17') where todo_key like 'injury-acknowledge:%'), true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach sees the injury', pg_temp.listed('Calf'), true);
select pg_temp.ok('but can''t acknowledge it', pg_temp.can_ack('Calf'), false);
select pg_temp.fails_with('a coach cannot acknowledge', $$select public.acknowledge_injury(pg_temp.injury('Calf'))$$, 'physios');
select pg_temp.ok('nor gets a to-do', (select count(*) = 0 from pg_temp.todos('11') where todo_key like 'injury-acknowledge:%'), true);
select pg_temp.as_member('13');
select pg_temp.fails_with('a manager cannot acknowledge', $$select public.acknowledge_injury(pg_temp.injury('Calf'))$$, 'physios');
select pg_temp.as_member('22');
select pg_temp.fails_with('a committee member cannot acknowledge', $$select public.acknowledge_injury(pg_temp.injury('Calf'))$$, 'physios');
select pg_temp.as_member('01');
select pg_temp.fails_with('an admin cannot acknowledge', $$select public.acknowledge_injury(pg_temp.injury('Calf'))$$, 'physios');
select pg_temp.as_member('41');
select pg_temp.fails_with('a parent cannot acknowledge', $$select public.acknowledge_injury(pg_temp.injury('Knee'))$$, 'physios');
update public.profiles set stood_down_at = now() where id = pg_temp.id('14');
select pg_temp.as_member('14');
select pg_temp.fails_with('a stood-down physio cannot acknowledge', $$select public.acknowledge_injury(pg_temp.injury('Calf'))$$, 'physios');
update public.profiles set stood_down_at = null where id = pg_temp.id('14');

select pg_temp.as_member('14');
select pg_temp.works('Finley acknowledges Kai''s calf with notes', $$select public.acknowledge_injury(pg_temp.injury('Calf'), '  Seen at training. Ice and rest, I''ll assess Thursday.  ')$$);
select pg_temp.ok('who and when are recorded', (select physio_acknowledged_by = pg_temp.id('14') and physio_acknowledged_by_name = 'Finley Physio' and physio_acknowledged_at is not null from pg_temp.row('Calf')), true);
select pg_temp.ok('the notes go in the history as the physio''s', (select count(*) = 1 from public.injury_updates where injury_id = pg_temp.injury('Calf') and kind = 'physio_acknowledged' and author_role = 'physio' and notes = 'Seen at training. Ice and rest, I''ll assess Thursday.'), true);
select pg_temp.ok('the status doesn''t change', (select status = 'injured' from pg_temp.row('Calf')), true);
select pg_temp.ok('without a prognosis the expected return is kept', (select expected_return is null from pg_temp.row('Calf')), true);
select pg_temp.ok('Finley can''t acknowledge it again', pg_temp.can_ack('Calf'), false);
select pg_temp.ok('Finley''s to-do has gone', (select count(*) = 0 from pg_temp.todos('14') where todo_key = 'injury-acknowledge:' || pg_temp.injury('Calf')), true);
select pg_temp.as_member('18');
select pg_temp.ok('the Head Physio''s to-do has gone too', (select count(*) = 0 from pg_temp.todos('18') where todo_key = 'injury-acknowledge:' || pg_temp.injury('Calf')), true);
select pg_temp.fails_with('a second acknowledgement names the first', $$select public.acknowledge_injury(pg_temp.injury('Calf'))$$, 'Finley Physio already confirmed');
select pg_temp.fails_with('a prognosis before the injury is refused', $$select public.acknowledge_injury(pg_temp.injury('Hamstring'), null, public.club_today() - 1)$$, 'before the day');
select pg_temp.ok('the refusal confirmed nothing', (select physio_acknowledged_at is null from pg_temp.row('Hamstring')), true);
select pg_temp.works('the Head Physio confirms the hamstring with no notes, back in 3 weeks', $$select public.acknowledge_injury(pg_temp.injury('Hamstring'), null, public.club_today() + 21)$$);
select pg_temp.ok('the prognosis sets the expected return', (select expected_return = public.club_today() + 21 from pg_temp.row('Hamstring')), true);
select pg_temp.ok('and goes in the history with the confirmation', (select expected_return = public.club_today() + 21 from public.injury_updates where injury_id = pg_temp.injury('Hamstring') and kind = 'physio_acknowledged'), true);
select pg_temp.ok('an acknowledgement without notes has none', (select notes is null from public.injury_updates where injury_id = pg_temp.injury('Hamstring') and kind = 'physio_acknowledged'), true);

-- Everyone who reads the injury reads the acknowledgement and its notes.
select pg_temp.as_member('32');
select pg_temp.ok('Kai reads who acknowledged it', (select physio_acknowledged_by_name = 'Finley Physio' and physio_acknowledged_at is not null from public.visible_injuries() where body_area = 'Calf'), true);
select pg_temp.as_member('11');
select pg_temp.ok('the coach reads who acknowledged it', (select physio_acknowledged_by_name = 'Finley Physio' from public.visible_injuries() where body_area = 'Calf'), true);
select pg_temp.as_member('13');
select pg_temp.ok('a manager still reads no injuries', pg_temp.listed('Calf'), false);

-- With health consent, Jordan's squad physio acknowledges Jordan's knee.
select pg_temp.as_member('41');
select pg_temp.works('Logan gives health consent', $$select public.set_child_consent(pg_temp.id('31'), true, true)$$);
select pg_temp.as_member('14');
select pg_temp.ok('with consent, the physio has a to-do for Jordan''s knee', (select count(*) = 1 from pg_temp.todos('14') where todo_key = 'injury-acknowledge:' || pg_temp.injury('Knee')), true);
select pg_temp.works('and acknowledges it', $$select public.acknowledge_injury(pg_temp.injury('Knee'), 'Booked in Monday')$$);
select pg_temp.as_member('41');
select pg_temp.ok('Logan reads who acknowledged it', (select physio_acknowledged_by_name = 'Finley Physio' from public.visible_injuries() where body_area = 'Knee'), true);

-- No acknowledging a cleared injury, or one of an athlete who has left.
update public.injuries set status = 'cleared', cleared_at = now() where id = pg_temp.injury('Wrist');
select pg_temp.as_member('14');
select pg_temp.ok('a cleared injury can''t be acknowledged', pg_temp.can_ack('Wrist'), false);
select pg_temp.fails_with('acknowledging a cleared injury is refused', $$select public.acknowledge_injury(pg_temp.injury('Wrist'))$$, 'already cleared');
update public.injuries set athlete_left_at = now() where id = pg_temp.injury('Shoulder');
select pg_temp.fails_with('acknowledging a former athlete''s injury is refused', $$select public.acknowledge_injury(pg_temp.injury('Shoulder'))$$, 'physios');
select pg_temp.as_member('32');
select pg_temp.fails_with('a former athlete''s injury can''t be changed', $$select public.update_injury_physio_seen(pg_temp.injury('Shoulder'), true, true)$$, 'athlete and their parents');
update public.injuries set athlete_left_at = null where id = pg_temp.injury('Shoulder');

-- An injury a physio logs is acknowledged by them; one a coach logs isn't.
select pg_temp.as_member('14');
select pg_temp.works('Finley logs Kai''s ankle at training', $$select public.log_injury(pg_temp.id('32'), 'Left ankle', 'Rolled it', public.club_today())$$);
select pg_temp.ok('the physio who logged it has acknowledged it', (select physio_acknowledged_by = pg_temp.id('14') and physio_acknowledged_by_name = 'Finley Physio' and physio_acknowledged_at is not null from pg_temp.row('Left ankle')), true);
select pg_temp.ok('and has no to-do for it', (select count(*) = 0 from pg_temp.todos('14') where todo_key = 'injury-acknowledge:' || pg_temp.injury('Left ankle')), true);
select pg_temp.as_member('11');
select pg_temp.works('Casey logs Kai''s elbow at training', $$select public.log_injury(pg_temp.id('32'), 'Elbow', 'Knocked it', public.club_today())$$);
select pg_temp.ok('a coach''s log waits for a physio', (select physio_acknowledged_at is null from pg_temp.row('Elbow')), true);
select pg_temp.as_member('14');
select pg_temp.ok('the physio has a to-do for the coach''s log', (select count(*) = 1 from pg_temp.todos('14') where todo_key = 'injury-acknowledge:' || pg_temp.injury('Elbow')), true);

-- An athlete no physio looks after is told nobody is waiting.
select set_config('request.jwt.claim.sub', '', false);
delete from public.team_members where profile_id = pg_temp.id('14');
update public.profiles set head_physio = false where id = pg_temp.id('18');
select pg_temp.as_member('32');
select pg_temp.ok('no physio: has_physio is false', (select has_physio from public.visible_injuries() where body_area = 'Elbow'), false);
select pg_temp.ok('acknowledged: has_physio stays true', (select has_physio from public.visible_injuries() where body_area = 'Calf'), true);

-- With injuries turned off, no to-do.
select set_config('request.jwt.claim.sub', '', false);
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000a1', pg_temp.id('14'), 'physio');
update public.club_settings set features = coalesce(features, '{}'::jsonb) || '{"injuries": false}' where id;
select pg_temp.ok('injuries off: no acknowledge to-do', (select count(*) = 0 from pg_temp.todos('14') where todo_key like 'injury-acknowledge:%'), true);
