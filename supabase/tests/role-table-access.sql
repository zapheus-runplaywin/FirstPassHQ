-- Role x table access: who can read which rows of the sensitive tables when
-- signed in, and that members can't write them directly where the app goes
-- through functions. Signed in as the API role (authenticated) with each sample
-- persona, so row level security applies as it does in the app. Expectations
-- come from the migrations' comments and docs/user-guide.md section 11, "Who
-- can see what". Run on a fresh database with the migrations and
-- seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned

-- Table privileges come from the migrations themselves, as on a Supabase
-- project created after it stopped granting new tables automatically (30
-- October 2026): 20261021000000_explicit_table_grants and each later table's
-- own grants. The local stubs give anon and authenticated nothing else.

create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.m(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
-- Rows a query returns for the member signed in now.
create or replace function pg_temp.n(q text) returns bigint language plpgsql as
$$ declare r bigint; begin execute 'select count(*) from (' || q || ') x' into r; return r; end $$;
-- Rows a write changed.
create or replace function pg_temp.changed(statement text) returns bigint language plpgsql as
$$ declare r bigint; begin execute statement; get diagnostics r = row_count; return r; end $$;
-- A refusal by privileges or row level security (SQLSTATE 42501), not some
-- other error that would hide a missing rule.
create or replace function pg_temp.refused(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when insufficient_privilege then return 'PASS ' || label || ' (' || sqlerrm || ')';
   when others then return 'FAIL ' || label || ' (wrong error: ' || sqlerrm || ')'; end $$;
-- One row of a table as JSON, to copy in an insert.
create or replace function pg_temp.row_json(t text, key text) returns jsonb language plpgsql as
$$ declare r jsonb; begin execute format('select to_jsonb(x) from public.%I x where %s limit 1', t, key) into r; return r; end $$;
-- One direct write by a persona: an insert must be refused; an update or
-- delete must change nothing, or be refused where there's no privilege. A
-- refusal passes either way, so the test holds whether a table keeps a grant
-- that row level security blocks or has the grant taken away (HQ #455).
create or replace function pg_temp.write(n text, who text, t text, what text, statement text, expect_refusal boolean) returns text language plpgsql as
$$ declare got bigint; label text := t || ': ' || who || ' cannot ' || what || ' directly'; begin
     perform pg_temp.as_member(n);
     if expect_refusal then return pg_temp.refused(label, statement); end if;
     got := pg_temp.changed(statement);
     return case when got = 0 then 'PASS ' else 'FAIL ' end || label || ' (changed ' || got || ' rows)';
   exception when insufficient_privilege then return 'PASS ' || label || ' (' || sqlerrm || ')';
   when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
-- One matrix cell: signs in as the persona and counts the rows they read.
create or replace function pg_temp.cell(label text, who text, n text, q text, expected int) returns text language plpgsql as
$$ declare got bigint; begin
     perform pg_temp.as_member(n);
     got := pg_temp.n(q);
     return case when got = expected then 'PASS ' else 'FAIL ' end || label || ' | ' || who || ' reads ' || expected || ' (got ' || got || ')';
   exception
     -- A table with no grant for this member reads nothing at all, which is
     -- what a check expecting 0 rows asks; anything they should see still fails.
     when insufficient_privilege then
       return case when expected = 0 then 'PASS ' else 'FAIL ' end || label || ' | ' || who || ' reads ' || expected || ' (refused: ' || sqlerrm || ')';
     when others then return 'FAIL ' || label || ' | ' || who || ' (' || sqlerrm || ')'; end $$;

-- ---------------------------------------------------------------------------
-- Personas. The seed has the admin, committee members (current, lapsed),
-- coaches (head, lapsed), the manager, the physio, the athletes, the guardian
-- and the coach-parent. Added here: a coach of another squad, a guest and a
-- member waiting for approval.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000015', 'coach.other@example.test', now()),
  ('00000000-0000-0000-0000-000000000051', 'guest@example.test', now()),
  ('00000000-0000-0000-0000-000000000052', 'pending@example.test', now());
update public.profiles set status = 'approved', full_name = 'Olly Othercoach', role = 'coach',
  wwcc_number = 'WWC0015', wwcc_expires_on = public.club_today() + 400, verified_at = now()
where id = '00000000-0000-0000-0000-000000000015';
update public.profiles set status = 'approved', full_name = 'Gus Guest', role = 'guest', verified_at = now()
where id = '00000000-0000-0000-0000-000000000051';
update public.profiles set status = 'pending', full_name = 'Pat Pending', role = 'athlete',
  date_of_birth = public.club_today() - interval '30 years'
where id = '00000000-0000-0000-0000-000000000052';
insert into public.teams (id, name, kind, sort_order) values
  ('00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'squad', 3);
insert into public.team_members (team_id, profile_id, team_role, coach_title) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000015', 'coach', 'head_coach');

create temp table personas (ord int, key text, n text, who text);
insert into personas values
  (1, 'admin', '01', 'admin'),
  (2, 'committee', '23', 'committee member'),
  (3, 'lapsed_committee', '21', 'committee member with an expired check'),
  (4, 'head_coach', '11', 'head coach'),
  (5, 'lapsed_coach', '12', 'coach with an expired check'),
  (6, 'manager', '13', 'manager'),
  (7, 'physio', '14', 'physio in the squad'),
  (8, 'adult', '32', 'adult athlete'),
  (9, 'minor', '31', 'athlete under 18'),
  (10, 'guardian', '41', 'guardian'),
  (11, 'coach_parent', '42', 'coach who is the child''s guardian'),
  (12, 'other_coach', '15', 'coach of another squad'),
  (13, 'guest', '51', 'guest'),
  (14, 'pending', '52', 'member waiting for approval');
grant select on personas to authenticated;

-- ---------------------------------------------------------------------------
-- Sample records, owned by different people. Jordan Junior (31, under 18,
-- guardians 41 and 42) and Kai Senior (32, adult) are athletes in Sample Squad,
-- coached by Casey (11), Drew (12, expired check) and Morgan (42); Emery (13)
-- manages it and Finley (14) is its physio.
-- ---------------------------------------------------------------------------
insert into public.injuries (athlete_id, reported_by, body_area, description, injured_on, athlete_name)
values ('00000000-0000-0000-0000-000000000032', '00000000-0000-0000-0000-000000000032', 'Knee', 'Jarred knee', public.club_today() - 1, 'Kai Senior');
insert into public.injury_updates (injury_id, author_id, author_name, kind, notes)
select id, athlete_id, athlete_name, 'reported', 'Reported' from public.injuries;
insert into public.check_ins (athlete_id, day, sleep, soreness, stress, mood, note)
values ('00000000-0000-0000-0000-000000000032', public.club_today(), 3, 3, 3, 3, 'Fine');
-- Training sessions follow the same rule as check-ins.
insert into public.session_logs (athlete_id, day, kind, minutes, rpe) values
  ('00000000-0000-0000-0000-000000000031', public.club_today(), 'training', 90, 6),
  ('00000000-0000-0000-0000-000000000032', public.club_today(), 'game', 60, 8);
insert into public.fixtures (id, team_id, team_name, opponent, starts_at)
values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Rivals', now() + interval '2 days');
insert into public.game_goals (athlete_id, fixture_id, body, set_by, set_by_name) values
  ('00000000-0000-0000-0000-000000000031', '00000000-0000-0000-0000-0000000000f1', 'Jordan goal', '00000000-0000-0000-0000-000000000031', 'Jordan Junior'),
  ('00000000-0000-0000-0000-000000000032', '00000000-0000-0000-0000-0000000000f1', 'Kai goal', '00000000-0000-0000-0000-000000000032', 'Kai Senior');

-- A squad message from Casey (a guest's copy included, which guests must
-- never see) and a club notice from the admin.
insert into public.messages (id, sender_id, sender_name, body, audience, team_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-000000000011', 'Casey Coach', 'Squad message', 'group', '00000000-0000-0000-0000-0000000000a1');
insert into public.messages (id, sender_id, sender_name, body, audience) values
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-000000000001', 'Alex Admin', 'Club notice', 'club');
insert into public.message_recipients (message_id, profile_id)
select '00000000-0000-0000-0000-0000000000c1'::uuid, ('00000000-0000-0000-0000-0000000000' || n)::uuid
from unnest(array['12', '13', '14', '31', '32', '41', '42', '51']) n;
insert into public.message_recipients (message_id, profile_id)
select '00000000-0000-0000-0000-0000000000c2'::uuid, ('00000000-0000-0000-0000-0000000000' || n)::uuid
from unnest(array['14', '23', '32', '51']) n;

-- Pat (waiting for approval) entered Jordan's link code, as a parent would.
insert into public.guardian_link_requests (guardian_id, athlete_id)
values ('00000000-0000-0000-0000-000000000052', '00000000-0000-0000-0000-000000000031');

insert into public.training_requirements (id, season, name, due_on, roles)
values ('00000000-0000-0000-0000-0000000000d1', 2026, 'Integrity course', public.club_today() + 30, '{athlete,coach}');
insert into public.training_requirement_teams (requirement_id, team_id)
values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000a1');
insert into public.training_certificates (requirement_id, profile_id, submitted_by, submitted_by_name, completed_on, document_path) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-000000000031', '00000000-0000-0000-0000-000000000041', 'Logan Parent', public.club_today(), 'x/jordan.pdf'),
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000011', 'Casey Coach', public.club_today(), 'x/casey.pdf');

insert into public.awards (id, season, name, closes_at, voter_roles)
values ('00000000-0000-0000-0000-0000000000e1', 2026, 'Best and fairest', now() + interval '7 days', '{athlete,coach}');
insert into public.award_groups (award_id, team_id)
values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a1');
insert into public.award_candidates (award_id, name)
values ('00000000-0000-0000-0000-0000000000e1', 'Umpire One');
insert into public.award_ballots (id, award_id, voter_id) values
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000032'),
  ('00000000-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000011');
insert into public.award_votes (ballot_id, rank, points, nominee_id, nominee_name) values
  ('00000000-0000-0000-0000-0000000000e2', 1, 3, '00000000-0000-0000-0000-000000000031', 'Jordan Junior'),
  ('00000000-0000-0000-0000-0000000000e3', 1, 3, '00000000-0000-0000-0000-000000000032', 'Kai Senior');

insert into public.stand_downs (profile_id, member_name, reason, note)
values ('00000000-0000-0000-0000-000000000012', 'Drew Lapsed', 'allegation', 'Being looked into');
insert into public.screening_notices (profile_id, member_name, kind, received_on, action)
values ('00000000-0000-0000-0000-000000000012', 'Drew Lapsed', 'interim_negative_notice', public.club_today(), 'Stood down');
insert into public.volunteer_exemptions (profile_id, basis, child_id, child_name)
values ('00000000-0000-0000-0000-000000000041', 'parent_volunteer', '00000000-0000-0000-0000-000000000031', 'Jordan Junior');
insert into public.policy_acknowledgements (profile_id, policy_version, statement)
values ('00000000-0000-0000-0000-000000000032', '1', 'I have read the policies');
insert into public.push_tokens (token, profile_id) values ('kai-token', '00000000-0000-0000-0000-000000000032');
insert into public.personal_tasks (profile_id, title) values ('00000000-0000-0000-0000-000000000011', 'Plan pre-season');
insert into public.verification_codes (profile_id, code, expires_at)
values ('00000000-0000-0000-0000-000000000052', '123456', now() + interval '10 minutes');
insert into public.concerns (raised_by, raised_by_name, about_member_id, about_member_name, body)
values ('00000000-0000-0000-0000-000000000031', 'Jordan Junior', '00000000-0000-0000-0000-000000000012', 'Drew Lapsed', 'Something worried me');
insert into public.concern_events (concern_id, by_name, kind, note)
select id, 'Alex Admin', 'note', 'Spoke to Jordan' from public.concerns;
insert into public.injury_document_events (injury_id, document_path, viewer_id, viewer_name, viewer_role, kind)
select id, 'x/letter.pdf', '00000000-0000-0000-0000-000000000011', 'Casey Coach', 'Coach', 'viewed' from public.injuries where body_area = 'Knee';

-- Attendance: Sample Squad's training taken by Casey, Other Squad's taken by
-- Olly, and a club-wide clinic taken by the admin.
insert into public.attendance_sessions (id, team_id, team_name, name, taken_by, taken_by_name) values
  ('00000000-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Training', '00000000-0000-0000-0000-000000000011', 'Casey Coach'),
  ('00000000-0000-0000-0000-0000000000b5', '00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'Training', '00000000-0000-0000-0000-000000000015', 'Olly Othercoach');
insert into public.attendance_sessions (id, club_wide, team_name, name, taken_by, taken_by_name) values
  ('00000000-0000-0000-0000-0000000000c5', true, 'Whole club', 'Clinic', '00000000-0000-0000-0000-000000000001', 'Alex Admin');
insert into public.attendance_marks (session_id, profile_id, present) values
  ('00000000-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-000000000031', true),
  ('00000000-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-000000000032', false),
  ('00000000-0000-0000-0000-0000000000c5', '00000000-0000-0000-0000-000000000032', true);

-- Session plans by Casey: private, shared with the squad's athletes, and
-- shared with the squad's other coaches.
insert into public.session_plans (id, team_id, team_name, title, session_on, share_team_coaches, share_athletes, author_id, author_name, author_position) values
  ('00000000-0000-0000-0000-0000000000a7', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Private plan', public.club_today() + 1, false, false, '00000000-0000-0000-0000-000000000011', 'Casey Coach', 'Head coach'),
  ('00000000-0000-0000-0000-0000000000a8', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Athletes plan', public.club_today() + 1, false, true, '00000000-0000-0000-0000-000000000011', 'Casey Coach', 'Head coach'),
  ('00000000-0000-0000-0000-0000000000a9', '00000000-0000-0000-0000-0000000000a1', 'Sample Squad', 'Coaches plan', public.club_today() + 1, true, false, '00000000-0000-0000-0000-000000000011', 'Casey Coach', 'Head coach');

-- Tables members reach directly that had no role checks until 14 December
-- 2026 (Matt: cover every table). Sample rows for each.
update public.club_settings set features = features || '{"teamEvents": true, "calendar": true}'::jsonb where id;
insert into public.club_captains (season, profile_id) values (2026, '00000000-0000-0000-0000-000000000032');
insert into public.team_captains (team_id, profile_id, captain_role)
values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000031', 'captain');
insert into public.playhq_seasons (playhq_season_id, name, url, season)
values ('phq-s1', 'Sample league 2026', 'https://example.test/league', 2026);
insert into public.playhq_teams (playhq_team_id, playhq_season_id, playhq_name, team_id)
values ('phq-t1', 'phq-s1', 'Sample Squad', '00000000-0000-0000-0000-0000000000a1');
-- Calendars: one for everyone, one for Sample Squad, one for coaches only.
insert into public.calendars (id, name, in_hq) values
  ('00000000-0000-0000-0000-0000000000d5', 'Club calendar', true),
  ('00000000-0000-0000-0000-0000000000d6', 'Sample Squad calendar', true),
  ('00000000-0000-0000-0000-0000000000d7', 'Coaches calendar', true);
insert into public.calendar_audiences (calendar_id, kind, role, team_id) values
  ('00000000-0000-0000-0000-0000000000d5', 'everyone', null, null),
  ('00000000-0000-0000-0000-0000000000d6', 'team', null, '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-0000000000d7', 'role', 'coach', null);
insert into public.hq_calendar_events (calendar_id, title, starts_at, ends_at, status, created_by, created_by_name)
select c, t, now() + interval '3 days', now() + interval '3 days 1 hour', s, b, 'Sample'
from (values
  ('00000000-0000-0000-0000-0000000000d5'::uuid, 'Club day', 'on', '00000000-0000-0000-0000-000000000001'::uuid),
  ('00000000-0000-0000-0000-0000000000d6'::uuid, 'Squad night', 'on', '00000000-0000-0000-0000-000000000001'::uuid),
  ('00000000-0000-0000-0000-0000000000d7'::uuid, 'Coaches meeting', 'on', '00000000-0000-0000-0000-000000000001'::uuid),
  ('00000000-0000-0000-0000-0000000000d5'::uuid, 'Kai''s suggestion', 'suggested', '00000000-0000-0000-0000-000000000032'::uuid)
) as v(c, t, s, b);
-- Squad events: one for the squad, one for its staff only.
insert into public.calendar_events (team_id, title, starts_at, ends_at, staff_only) values
  ('00000000-0000-0000-0000-0000000000a1', 'Squad training', now() + interval '1 day', now() + interval '1 day 2 hours', false),
  ('00000000-0000-0000-0000-0000000000a1', 'Selection meeting', now() + interval '1 day', now() + interval '1 day 1 hour', true);
-- A recorded game for Sample Squad's fixture: Casey records it, Kai is paired as a viewer.
insert into public.games (id, team_id, fixture_id, playhq_game_id, config, status, recorder_id) values
  ('00000000-0000-0000-0000-0000000000e5', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000f1', 'phq-g1', '{}', 'live', '00000000-0000-0000-0000-000000000011');
insert into public.game_members (game_id, profile_id, game_role) values
  ('00000000-0000-0000-0000-0000000000e5', '00000000-0000-0000-0000-000000000011', 'recorder'),
  ('00000000-0000-0000-0000-0000000000e5', '00000000-0000-0000-0000-000000000032', 'viewer');
insert into public.game_events (game_id, stream, seq, id, type, payload, recorded_at) values
  ('00000000-0000-0000-0000-0000000000e5', 'primary', 1, gen_random_uuid(), 'goal', '{}', now()),
  ('00000000-0000-0000-0000-0000000000e5', 'helper:x', 1, gen_random_uuid(), 'goal', '{}', now()),
  ('00000000-0000-0000-0000-0000000000e5', 'shadow:00000000-0000-0000-0000-000000000011', 1, gen_random_uuid(), 'goal', '{}', now());
insert into public.game_snapshots (game_id, through_seq, engine_version, state)
values ('00000000-0000-0000-0000-0000000000e5', 1, '0.3.0', '{}');
-- Goals: a team goal for the fixture with a comment, and a comment on Jordan's goal.
insert into public.team_game_goals (id, fixture_id, body, set_by, set_by_name)
values ('00000000-0000-0000-0000-0000000000e6', '00000000-0000-0000-0000-0000000000f1', 'Win the centre passes', '00000000-0000-0000-0000-000000000011', 'Casey Coach');
insert into public.team_game_goal_comments (goal_id, author_id, author_name, author_role, body)
values ('00000000-0000-0000-0000-0000000000e6', '00000000-0000-0000-0000-000000000011', 'Casey Coach', 'coach', 'Focus on the first pass');
insert into public.game_goal_comments (goal_id, author_id, author_name, body)
select id, '00000000-0000-0000-0000-000000000011', 'Casey Coach', 'Nice work' from public.game_goals where athlete_id = '00000000-0000-0000-0000-000000000031';
-- Files on each of Casey's plans, and her private plan shared by name with
-- Kai, an athlete: plans go by name to coaches only, so Kai still can't see it.
insert into public.session_plan_files (plan_id, path, name, content_type)
select id, 'plans/' || id || '/drill.pdf', 'drill.pdf', 'application/pdf' from public.session_plans;
insert into public.session_plan_shares (plan_id, profile_id)
values ('00000000-0000-0000-0000-0000000000a7', '00000000-0000-0000-0000-000000000032');
-- A declaration that a photo on Kai's injury is the injury itself.
insert into public.injury_photo_declarations (injury_id, document_path, kind, declared_by, declared_by_name)
select id, 'x/photo.jpg', 'injury', athlete_id, athlete_name from public.injuries where body_area = 'Knee';

-- ---------------------------------------------------------------------------
-- The read matrix. Each row is a set of records and how many of them each
-- persona reads, in persona order:
--   admin, committee, lapsed committee, head coach, lapsed coach, manager,
--   physio, adult athlete, athlete under 18, guardian, coach-parent,
--   other squad's coach, guest, waiting for approval.
-- ---------------------------------------------------------------------------
create temp table matrix (ord serial, phase int, label text, q text, counts int[]);
grant select on matrix to authenticated;
insert into matrix (phase, label, q, counts) values
  (1, 'profiles: Jordan''s profile', $$select 1 from public.profiles where id = pg_temp.m('31')$$,
      '{1,0,0,0,0,0,0,0,1,0,0,0,0,0}'),
  (1, 'profiles: Kai''s profile', $$select 1 from public.profiles where id = pg_temp.m('32')$$,
      '{1,0,0,0,0,0,0,1,0,0,0,0,0,0}'),
  (1, 'profiles: your own profile', $$select 1 from public.profiles where id = auth.uid()$$,
      '{1,1,1,1,1,1,1,1,1,1,1,1,1,1}'),
  (1, 'profiles: anyone else''s profile', $$select 1 from public.profiles where id <> auth.uid() limit 1$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'guardianships: Jordan''s guardian links', $$select 1 from public.guardianships where athlete_id = pg_temp.m('31')$$,
      '{2,0,0,0,0,0,0,0,2,1,1,0,0,0}'),
  (1, 'guardianship_history: every link and unlink', $$select 1 from public.guardianship_history$$,
      '{2,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  -- Link requests: admins, and the parent or guardian who entered the code.
  -- Not the child, who sees only the names through my_link_code.
  (1, 'guardian_link_requests: Pat''s request for Jordan', $$select 1 from public.guardian_link_requests$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,1}'),
  -- Under 18 with no consent: only the athlete, their guardians and admins.
  (1, 'injuries: Jordan''s, no consent yet', $$select 1 from public.injuries where athlete_id = pg_temp.m('31')$$,
      '{1,0,0,0,0,0,0,0,1,1,1,0,0,0}'),
  (1, 'injury_updates: Jordan''s, no consent yet', $$select 1 from public.injury_updates u join public.injuries i on i.id = u.injury_id where i.athlete_id = pg_temp.m('31')$$,
      '{1,0,0,0,0,0,0,0,1,1,1,0,0,0}'),
  -- Adults: the athlete, their coaches, their physio, the committee and admins; never managers.
  (1, 'injuries: Kai''s', $$select 1 from public.injuries where athlete_id = pg_temp.m('32')$$,
      '{1,1,0,1,0,0,1,1,0,0,1,0,0,0}'),
  (1, 'injury_updates: Kai''s', $$select 1 from public.injury_updates u join public.injuries i on i.id = u.injury_id where i.athlete_id = pg_temp.m('32')$$,
      '{1,1,0,1,0,0,1,1,0,0,1,0,0,0}'),
  (1, 'injury_document_events: views of Kai''s documents', $$select 1 from public.injury_document_events$$,
      '{0,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  -- Check-ins: the athlete, their guardians and their coaches (for a child,
  -- only with a data consent). Committee, physios and admins see averages only.
  (1, 'check_ins: Jordan''s, no consent yet', $$select 1 from public.check_ins where athlete_id = pg_temp.m('31')$$,
      '{0,0,0,0,0,0,0,0,1,1,1,0,0,0}'),
  (1, 'check_ins: Kai''s', $$select 1 from public.check_ins where athlete_id = pg_temp.m('32')$$,
      '{0,0,0,1,0,0,0,1,0,0,1,0,0,0}'),
  (1, 'session_logs: Jordan''s, no consent yet', $$select 1 from public.session_logs where athlete_id = pg_temp.m('31')$$,
      '{0,0,0,0,0,0,0,0,1,1,1,0,0,0}'),
  (1, 'session_logs: Kai''s', $$select 1 from public.session_logs where athlete_id = pg_temp.m('32')$$,
      '{0,0,0,1,0,0,0,1,0,0,1,0,0,0}'),
  -- Game goals: the athlete, their guardians and their coaches. Not the committee, physios or admins.
  (1, 'game_goals: Jordan''s', $$select 1 from public.game_goals where athlete_id = pg_temp.m('31')$$,
      '{0,0,0,1,0,0,0,0,1,1,1,0,0,0}'),
  (1, 'game_goals: Kai''s', $$select 1 from public.game_goals where athlete_id = pg_temp.m('32')$$,
      '{0,0,0,1,0,0,0,1,0,0,1,0,0,0}'),
  -- Messages: recipients and the sender. Not admins since 21 November 2026:
  -- they read someone else's messages only through an approved access
  -- request. Guests never; physios get squad messages but not club ones
  -- unless an admin turns that on. A coach whose check lapsed doesn't read
  -- them while the role is paused (WWC-2, MSG-13; Matt, 13 December 2026).
  (1, 'messages: Casey''s squad message', $$select 1 from public.messages where id = '00000000-0000-0000-0000-0000000000c1'$$,
      '{0,0,0,1,0,1,1,1,1,1,1,0,0,0}'),
  (1, 'messages: the admin''s club notice', $$select 1 from public.messages where id = '00000000-0000-0000-0000-0000000000c2'$$,
      '{1,1,0,0,0,0,0,1,0,0,0,0,0,0}'),
  (1, 'message_recipients: other people''s receipts of the squad message', $$select 1 from public.message_recipients where message_id = '00000000-0000-0000-0000-0000000000c1' and profile_id <> auth.uid()$$,
      '{0,0,0,8,0,0,0,0,0,0,0,0,0,0}'),
  -- Training certificates: the member, their guardians, the committee and admins. Not coaches.
  (1, 'training_certificates: Jordan''s', $$select 1 from public.training_certificates where profile_id = pg_temp.m('31')$$,
      '{1,1,0,0,0,0,0,0,1,1,1,0,0,0}'),
  (1, 'training_certificates: Casey''s', $$select 1 from public.training_certificates where profile_id = pg_temp.m('11')$$,
      '{1,1,0,1,0,0,0,0,0,0,0,0,0,0}'),
  -- Training requirements: the committee and admins, who follow everyone's
  -- progress. Members see their own training through my_training()
  -- (20261121200000_match_database_access_to_roles.sql). A committee member
  -- whose check expired has no committee role until it's renewed.
  (1, 'training_requirements: the integrity course', $$select 1 from public.training_requirements where id = '00000000-0000-0000-0000-0000000000d1'$$,
      '{1,1,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'training_requirement_teams: who the course is set for', $$select 1 from public.training_requirement_teams where requirement_id = '00000000-0000-0000-0000-0000000000d1'$$,
      '{1,1,0,0,0,0,0,0,0,0,0,0,0,0}'),
  -- Awards: admins, and committee members who read the award results
  -- report: those with a current check, exemption or application, so not
  -- this one, exempted with a reason (committee-reports.sql checks one who
  -- can). Voters get what they vote in through award_slots() and
  -- award_nominees() (20261121200000_match_database_access_to_roles.sql).
  (1, 'awards: the club award', $$select 1 from public.awards where id = '00000000-0000-0000-0000-0000000000e1'$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'award_groups: the squads the award is for', $$select 1 from public.award_groups where award_id = '00000000-0000-0000-0000-0000000000e1'$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'award_candidates: the award''s listed names', $$select 1 from public.award_candidates where award_id = '00000000-0000-0000-0000-0000000000e1'$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  -- Award votes: only the voter, admins included.
  (1, 'award_ballots: anyone else''s', $$select 1 from public.award_ballots where voter_id is distinct from auth.uid()$$,
      '{0,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'award_ballots: your own', $$select 1 from public.award_ballots where voter_id = auth.uid()$$,
      '{0,0,0,1,0,0,0,1,0,0,0,0,0,0}'),
  (1, 'award_votes: anyone else''s', $$select 1 from public.award_votes v join public.award_ballots b on b.id = v.ballot_id where b.voter_id is distinct from auth.uid()$$,
      '{0,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'award_votes: every vote', $$select 1 from public.award_votes$$,
      '{0,0,0,1,0,0,0,1,0,0,0,0,0,0}'),
  -- Safeguarding records: admins only; the member stood down doesn't see the reason.
  (1, 'stand_downs: Drew''s stand-down', $$select 1 from public.stand_downs$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'screening_notices: Drew''s notice', $$select 1 from public.screening_notices$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'volunteer_exemptions: Logan''s exemption', $$select 1 from public.volunteer_exemptions$$,
      '{1,0,0,0,0,0,0,0,0,1,0,0,0,0}'),
  (1, 'policy_acknowledgements: Kai''s', $$select 1 from public.policy_acknowledgements where profile_id = pg_temp.m('32')$$,
      '{1,0,0,0,0,0,0,1,0,0,0,0,0,0}'),
  (1, 'push_tokens: Kai''s', $$select 1 from public.push_tokens$$,
      '{0,0,0,0,0,0,0,1,0,0,0,0,0,0}'),
  -- Personal tasks: only you, not admins.
  (1, 'personal_tasks: Casey''s', $$select 1 from public.personal_tasks$$,
      '{0,0,0,1,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'team_members: Kai''s squad places', $$select 1 from public.team_members where profile_id = pg_temp.m('32')$$,
      '{1,0,0,0,0,0,0,1,0,0,0,0,0,0}'),
  -- A coach whose check has expired loses the fixtures with the rest of the
  -- group's reads (20261017070000_manager_guide_audit.sql). The guardian
  -- follows their child into the squad (20261101000000), so sees it too.
  (1, 'fixtures: Sample Squad''s game', $$select 1 from public.fixtures where id = '00000000-0000-0000-0000-0000000000f1'$$,
      '{1,0,0,1,0,1,1,1,1,1,1,0,0,0}'),
  -- Attendance: the committee and admins see every session; coaches and
  -- managers their own groups', whole-club ones and any they took. Athletes
  -- and guardians read marks through functions, never the register.
  (1, 'attendance_marks: Sample Squad''s register', $$select 1 from public.attendance_marks where session_id = '00000000-0000-0000-0000-0000000000a5'$$,
      '{2,2,0,2,0,2,0,0,0,0,2,0,0,0}'),
  (1, 'attendance_sessions: Other Squad''s session', $$select 1 from public.attendance_sessions where id = '00000000-0000-0000-0000-0000000000b5'$$,
      '{1,1,0,0,0,0,0,0,0,0,0,1,0,0}'),
  (1, 'attendance_sessions: the club-wide clinic', $$select 1 from public.attendance_sessions where id = '00000000-0000-0000-0000-0000000000c5'$$,
      '{1,1,0,1,0,1,0,0,0,0,1,1,0,0}'),
  (1, 'attendance_marks: the club-wide clinic''s register', $$select 1 from public.attendance_marks where session_id = '00000000-0000-0000-0000-0000000000c5'$$,
      '{1,1,0,1,0,1,0,0,0,0,1,1,0,0}'),
  -- Session plans: the author and admins; shared ones also those shared with.
  -- Managers, physios and the committee don't see plans.
  (1, 'session_plans: Casey''s private plan', $$select 1 from public.session_plans where id = '00000000-0000-0000-0000-0000000000a7'$$,
      '{1,0,0,1,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'session_plans: shared with the squad''s athletes', $$select 1 from public.session_plans where id = '00000000-0000-0000-0000-0000000000a8'$$,
      '{1,0,0,1,0,0,0,1,1,1,1,0,0,0}'),
  (1, 'session_plans: shared with the squad''s coaches', $$select 1 from public.session_plans where id = '00000000-0000-0000-0000-0000000000a9'$$,
      '{1,0,0,1,0,0,0,0,0,0,1,0,0,0}'),
  -- After Logan (a verified guardian) consents for Jordan. The committee
  -- member here is exempt from a check (Treasurer only), so they don't see
  -- an under 18's injuries even with consent (20261022100000_injury_records.sql).
  (2, 'injuries: Jordan''s, with consent', $$select 1 from public.injuries where athlete_id = pg_temp.m('31')$$,
      '{1,0,0,1,0,0,1,0,1,1,1,0,0,0}'),
  (2, 'injury_updates: Jordan''s, with consent', $$select 1 from public.injury_updates u join public.injuries i on i.id = u.injury_id where i.athlete_id = pg_temp.m('31')$$,
      '{1,0,0,1,0,0,1,0,1,1,1,0,0,0}'),
  (2, 'check_ins: Jordan''s, with consent', $$select 1 from public.check_ins where athlete_id = pg_temp.m('31')$$,
      '{0,0,0,1,0,0,0,0,1,1,1,0,0,0}'),
  (2, 'session_logs: Jordan''s, with consent', $$select 1 from public.session_logs where athlete_id = pg_temp.m('31')$$,
      '{0,0,0,1,0,0,0,0,1,1,1,0,0,0}'),
  (2, 'game_goals: Jordan''s, with consent', $$select 1 from public.game_goals where athlete_id = pg_temp.m('31')$$,
      '{0,0,0,1,0,0,0,0,1,1,1,0,0,0}'),
  -- Once Jordan turns 18 the guardians' access ends.
  (3, 'injuries: Jordan''s, at 18', $$select 1 from public.injuries where athlete_id = pg_temp.m('31')$$,
      '{1,1,0,1,0,0,1,0,1,0,1,0,0,0}'),
  (3, 'check_ins: Jordan''s, at 18', $$select 1 from public.check_ins where athlete_id = pg_temp.m('31')$$,
      '{0,0,0,1,0,0,0,0,1,0,1,0,0,0}'),
  (3, 'session_logs: Jordan''s, at 18', $$select 1 from public.session_logs where athlete_id = pg_temp.m('31')$$,
      '{0,0,0,1,0,0,0,0,1,0,1,0,0,0}'),
  (3, 'game_goals: Jordan''s, at 18', $$select 1 from public.game_goals where athlete_id = pg_temp.m('31')$$,
      '{0,0,0,1,0,0,0,0,1,0,1,0,0,0}'),
  (3, 'training_certificates: Jordan''s, at 18', $$select 1 from public.training_certificates where profile_id = pg_temp.m('31')$$,
      '{1,1,0,0,0,0,0,0,1,0,0,0,0,0}'),
  (3, 'session_plans: shared with athletes, Jordan at 18', $$select 1 from public.session_plans where id = '00000000-0000-0000-0000-0000000000a8'$$,
      '{1,0,0,1,0,0,0,1,1,0,0,0,0,0}'),
  -- Once Casey is stood down, her coach rights stop straight away.
  (4, 'injuries: Kai''s, head coach stood down', $$select 1 from public.injuries where athlete_id = pg_temp.m('32')$$,
      '{1,1,0,0,0,0,1,1,0,0,1,0,0,0}'),
  (4, 'check_ins: Kai''s, head coach stood down', $$select 1 from public.check_ins where athlete_id = pg_temp.m('32')$$,
      '{0,0,0,0,0,0,0,1,0,0,1,0,0,0}'),
  (4, 'session_logs: Kai''s, head coach stood down', $$select 1 from public.session_logs where athlete_id = pg_temp.m('32')$$,
      '{0,0,0,0,0,0,0,1,0,0,1,0,0,0}'),
  (4, 'game_goals: Kai''s, head coach stood down', $$select 1 from public.game_goals where athlete_id = pg_temp.m('32')$$,
      '{0,0,0,0,0,0,0,1,0,0,1,0,0,0}'),
  (4, 'attendance_sessions: the club-wide clinic, head coach stood down', $$select 1 from public.attendance_sessions where id = '00000000-0000-0000-0000-0000000000c5'$$,
      '{1,1,0,0,0,1,0,0,0,0,1,1,0,0}'),
  -- Nor the records she made as a coach: the register she took, her plans,
  -- and the messages she sent with their receipts.
  (4, 'attendance_marks: the register Casey took, head coach stood down', $$select 1 from public.attendance_marks where session_id = '00000000-0000-0000-0000-0000000000a5'$$,
      '{2,2,0,0,0,2,0,0,0,0,2,0,0,0}'),
  (4, 'attendance_sessions: the session Casey took, head coach stood down', $$select 1 from public.attendance_sessions where id = '00000000-0000-0000-0000-0000000000a5'$$,
      '{1,1,0,0,0,1,0,0,0,0,1,0,0,0}'),
  (4, 'session_plans: Casey''s private plan, head coach stood down', $$select 1 from public.session_plans where id = '00000000-0000-0000-0000-0000000000a7'$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  -- Plans she shared stay with the squad: its athletes, their guardians and its other coaches.
  (4, 'session_plans: Casey''s plans, head coach stood down', $$select 1 from public.session_plans where author_id = pg_temp.m('11')$$,
      '{3,0,0,0,0,0,0,1,1,1,2,0,0,0}'),
  (4, 'messages: Casey''s squad message, head coach stood down', $$select 1 from public.messages where id = '00000000-0000-0000-0000-0000000000c1'$$,
      '{0,0,0,0,0,1,1,1,1,1,1,0,0,0}'),
  (4, 'message_recipients: receipts of Casey''s squad message, head coach stood down', $$select 1 from public.message_recipients where message_id = '00000000-0000-0000-0000-0000000000c1' and profile_id <> auth.uid()$$,
      '{0,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (4, 'my_sent_messages: head coach stood down', $$select 1 from public.my_sent_messages()$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (4, 'message_receipts: Casey''s squad message, head coach stood down', $$select 1 from public.message_receipts('00000000-0000-0000-0000-0000000000c1')$$,
      '{0,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  -- Once it's lifted she reads them again.
  (5, 'attendance_marks: the register Casey took, stand-down lifted', $$select 1 from public.attendance_marks where session_id = '00000000-0000-0000-0000-0000000000a5'$$,
      '{2,2,0,2,0,2,0,0,0,0,2,0,0,0}'),
  (5, 'session_plans: Casey''s private plan, stand-down lifted', $$select 1 from public.session_plans where id = '00000000-0000-0000-0000-0000000000a7'$$,
      '{1,0,0,1,0,0,0,0,0,0,0,0,0,0}'),
  (5, 'messages: Casey''s squad message, stand-down lifted', $$select 1 from public.messages where id = '00000000-0000-0000-0000-0000000000c1'$$,
      '{0,0,0,1,0,1,1,1,1,1,1,0,0,0}'),
  (5, 'message_recipients: receipts of Casey''s squad message, stand-down lifted', $$select 1 from public.message_recipients where message_id = '00000000-0000-0000-0000-0000000000c1' and profile_id <> auth.uid()$$,
      '{0,0,0,8,0,0,0,0,0,0,0,0,0,0}'),
  (5, 'my_sent_messages: stand-down lifted', $$select 1 from public.my_sent_messages()$$,
      '{1,0,0,1,0,0,0,0,0,0,0,0,0,0}'),
  -- When Olly's check lapses he no longer reads the register he took.
  (6, 'attendance_sessions: the session Olly took, his check lapsed', $$select 1 from public.attendance_sessions where id = '00000000-0000-0000-0000-0000000000b5'$$,
      '{1,1,0,0,0,0,0,0,0,0,0,0,0,0}');

-- Tables members reach directly that had no role checks until 14 December
-- 2026 (Matt: "All meant the table coverage").
insert into matrix (phase, label, q, counts) values
  -- Absence reasons: every approved member, to choose one.
  (1, 'absence_categories: the club''s absence reasons (11)', $$select 1 from public.absence_categories$$,
      '{11,11,11,11,11,11,11,11,11,11,11,11,11,0}'),
  -- Club captains: every approved member.
  (1, 'club_captains: the club captain', $$select 1 from public.club_captains$$,
      '{1,1,1,1,1,1,1,1,1,1,1,1,1,0}'),
  -- Team captains: the team's own people and admins.
  (1, 'team_captains: Sample Team''s captain', $$select 1 from public.team_captains$$,
      '{1,0,0,1,0,0,0,0,1,1,1,0,0,0}'),
  -- PlayHQ competitions and teams: admins only.
  (1, 'playhq_seasons: the club''s PlayHQ competitions', $$select 1 from public.playhq_seasons$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'playhq_teams: the club''s PlayHQ teams', $$select 1 from public.playhq_teams$$,
      '{1,0,0,0,0,0,0,0,0,0,0,0,0,0}'),
  -- Calendars: admins see all three; the rest see Club (everyone approved),
  -- Sample Squad's (its members) and Coaches' (coaches with a current check).
  (1, 'calendars: the calendars each member is shown', $$select 1 from public.calendars$$,
      '{3,1,1,3,1,2,2,2,2,2,3,2,1,0}'),
  (1, 'calendar_audiences: who each calendar is for', $$select 1 from public.calendar_audiences$$,
      '{3,1,1,3,1,2,2,2,2,2,3,2,1,0}'),
  -- Events follow their calendar; a suggestion only its author and admins.
  (1, 'hq_calendar_events: events on calendars shown', $$select 1 from public.hq_calendar_events$$,
      '{4,1,1,3,1,2,2,3,2,2,3,2,1,0}'),
  (1, 'hq_calendar_events: Kai''s suggested event', $$select 1 from public.hq_calendar_events where status = 'suggested'$$,
      '{1,0,0,0,0,0,0,1,0,0,0,0,0,0}'),
  -- Squad events: the squad's people; staff-only ones its coaches and managers.
  (1, 'calendar_events: Sample Squad''s events', $$select 1 from public.calendar_events$$,
      '{2,0,0,2,0,2,1,1,1,1,2,0,0,0}'),
  (1, 'calendar_events: the staff-only event', $$select 1 from public.calendar_events where staff_only$$,
      '{1,0,0,1,0,1,0,0,0,0,1,0,0,0}'),
  -- Recorded games: admins (who count as statisticians) and the team's coaches
  -- and managers with a current check. Athletes never, even when paired.
  (1, 'games: the recorded game', $$select 1 from public.games$$,
      '{1,0,0,1,0,1,0,0,0,0,1,0,0,0}'),
  (1, 'game_members: who is paired with the game', $$select 1 from public.game_members$$,
      '{2,0,0,2,0,2,0,1,0,0,2,0,0,0}'),
  -- Game events and snapshots: admins and paired members who may see the game.
  (1, 'game_events: the game''s events', $$select 1 from public.game_events$$,
      '{3,0,0,3,0,0,0,0,0,0,0,0,0,0}'),
  (1, 'game_snapshots: the game''s snapshot', $$select 1 from public.game_snapshots$$,
      '{1,0,0,1,0,0,0,0,0,0,0,0,0,0}'),
  -- Team goals: the team's athletes, their guardians and coaches. Not admins.
  (1, 'team_game_goals: Sample Squad''s team goal', $$select 1 from public.team_game_goals$$,
      '{0,0,0,1,0,0,0,1,1,1,1,0,0,0}'),
  (1, 'team_game_goal_comments: a comment on it', $$select 1 from public.team_game_goal_comments$$,
      '{0,0,0,1,0,0,0,1,1,1,1,0,0,0}'),
  -- Comments follow the goal they're on (game_goals above).
  (1, 'game_goal_comments: a comment on Jordan''s goal', $$select 1 from public.game_goal_comments$$,
      '{0,0,0,1,0,0,0,0,1,1,1,0,0,0}'),
  -- Plan files follow their plan: shared by name only with coaches.
  (1, 'session_plan_files: files on Casey''s plans', $$select 1 from public.session_plan_files$$,
      '{3,0,0,3,0,0,0,1,1,1,2,0,0,0}'),
  (1, 'session_plan_files: the private plan''s file', $$select 1 from public.session_plan_files where plan_id = '00000000-0000-0000-0000-0000000000a7'$$,
      '{1,0,0,1,0,0,0,0,0,0,0,0,0,0}'),
  -- Who a plan is shared with: its author and admins only.
  (1, 'session_plan_shares: who a plan is shared with by name', $$select 1 from public.session_plan_shares$$,
      '{1,0,0,1,0,0,0,0,0,0,0,0,0,0}');
-- Injury photo declarations are read only through functions: nobody reads a
-- row directly, whether row level security finds none or the read is refused.
create or replace function pg_temp.reads_nothing(n text, who text, t text) returns text language plpgsql as
$$ declare got bigint; begin
     perform pg_temp.as_member(n);
     got := pg_temp.n(format('select 1 from public.%I', t));
     return case when got = 0 then 'PASS ' else 'FAIL ' end || t || ': ' || who || ' reads no row directly (got ' || got || ')';
   exception when insufficient_privilege then return 'PASS ' || t || ': ' || who || ' reads no row directly (refused)';
   when others then return 'FAIL ' || t || ': ' || who || ' (' || sqlerrm || ')'; end $$;

-- The sample records are there to be read (checked as the database owner).
select pg_temp.ok('sample records loaded', (select count(*) = 2 from public.injuries) and (select count(*) = 2 from public.check_ins)
  and (select count(*) = 2 from public.guardianship_history) and (select count(*) = 1 from public.injury_document_events), true);

set role authenticated;
select pg_temp.cell(x.label, p.who, p.n, x.q, x.counts[p.ord]) from matrix x cross join personas p where x.phase = 1 order by x.ord, p.ord;
select pg_temp.reads_nothing(p.n, p.who, 'injury_photo_declarations') from personas p order by p.ord;
reset role;
select pg_temp.ok('injury_photo_declarations: has a row to find', (select count(*) = 1 from public.injury_photo_declarations), true);

-- Logan, a verified guardian, consents to data and health for Jordan.
select pg_temp.as_member('41');
select pg_temp.works('guardian consents for Jordan', $$select public.set_child_consent('00000000-0000-0000-0000-000000000031', true, true)$$);
set role authenticated;
select pg_temp.cell(x.label, p.who, p.n, x.q, x.counts[p.ord]) from matrix x cross join personas p where x.phase = 2 order by x.ord, p.ord;
reset role;

update public.profiles set date_of_birth = public.club_today() - interval '18 years' where id = '00000000-0000-0000-0000-000000000031';
set role authenticated;
select pg_temp.cell(x.label, p.who, p.n, x.q, x.counts[p.ord]) from matrix x cross join personas p where x.phase = 3 order by x.ord, p.ord;
reset role;
update public.profiles set date_of_birth = public.club_today() - interval '14 years' where id = '00000000-0000-0000-0000-000000000031';

select pg_temp.as_member('01');
select pg_temp.works('admin stands Casey down', $$select public.admin_stand_down('00000000-0000-0000-0000-000000000011', 'allegation', null)$$);
set role authenticated;
select pg_temp.cell(x.label, p.who, p.n, x.q, x.counts[p.ord]) from matrix x cross join personas p where x.phase = 4 order by x.ord, p.ord;
reset role;
select pg_temp.as_member('01');
select pg_temp.works('admin lifts Casey''s stand-down', $$select public.admin_lift_stand_down('00000000-0000-0000-0000-000000000011', 'Cleared')$$);
set role authenticated;
select pg_temp.cell(x.label, p.who, p.n, x.q, x.counts[p.ord]) from matrix x cross join personas p where x.phase = 5 order by x.ord, p.ord;
reset role;

update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = '00000000-0000-0000-0000-000000000015';
set role authenticated;
select pg_temp.cell(x.label, p.who, p.n, x.q, x.counts[p.ord]) from matrix x cross join personas p where x.phase = 6 order by x.ord, p.ord;
reset role;

-- ---------------------------------------------------------------------------
-- Tables read only through functions. Nobody, admins included, reads their
-- rows directly: either the API role has no privilege on them, or row level
-- security is on with no policy that lets anyone select.
-- ---------------------------------------------------------------------------
-- No privilege at all.
create temp table revoked_tables (t text);
insert into revoked_tables values
  ('record_access_log'), ('attendance_absences'), ('absence_reviews'), ('group_membership_changes'),
  ('child_activity_seen'), ('conduct_acceptances'), ('season_kpis'), ('season_kpi_review_points'),
  ('season_kpi_measures'), ('season_kpi_reviews'), ('session_plan_views'), ('session_plan_notices'), ('approval_notices'),
  ('surveys'), ('survey_questions'), ('survey_recipients'), ('survey_responses'), ('survey_answers'),
  ('join_password_attempts'), ('former_partner_roles'), ('game_pair_attempts'), ('policy_register'),
  ('conflict_declarations'), ('guardian_link_codes'), ('guardian_link_code_attempts'),
  ('assessment_criteria'), ('assessment_criteria_sets'), ('assessment_criteria_set_groups'), ('assessment_criteria_set_events'), ('selection_round_events'), ('selection_rounds'), ('selection_round_panel'), ('selection_round_auditors'), ('selection_round_milestones'), ('assessment_observations'), ('assessment_summaries'), ('assessment_summary_events'), ('assessment_feedback'), ('assessment_feedback_events'), ('assessment_releases'), ('assessment_release_events'), ('selection_share_notices'), ('team_proposals'), ('team_proposal_places'), ('team_proposal_answers'), ('team_proposal_confirmed_places'), ('team_proposal_reasons'), ('selector_tablets'), ('selection_round_leavers'), ('selection_round_findings'),
  ('assessment_observation_ratings'),
  ('community_hour_entries'), ('community_hour_extras'), ('community_hour_seasons'), ('community_hour_reminders'), ('community_hour_adjustments'),
  ('community_opportunities'), ('community_opportunity_signups'), ('community_opportunity_looks'),
  -- Added 14 December 2026 with the coverage check below.
  ('ai_connector_log'), ('award_nominations'), ('date_of_birth_corrections'), ('award_nominee_removals'), ('calendar_phone_links'),
  ('chat_blocks'), ('chat_files'), ('chat_group_hidden'), ('chat_group_muted'), ('chat_group_pinned'),
  ('chat_groups'), ('chat_reactions'), ('clearance_governance_checks'), ('club_setup_code_attempts'),
  ('club_setup_codes'), ('concern_about_members'), ('concern_escalated_views'), ('concern_escalations'),
  ('concern_guardian_views'), ('escalation_steps'), ('event_change_notices'), ('fitness_club_records'),
  ('fitness_goals'), ('fitness_results'), ('fitness_tests'), ('game_day_cards'), ('injury_log_seen'),
  ('load_flag_reviews'), ('medical_profiles'), ('message_access_requests'), ('message_access_views'),
  ('message_sender_archived'), ('milestones'), ('no_app_child_requests'), ('play_up_history'),
  ('daily_action_skips'), ('daily_action_ticks'), ('daily_actions'), ('play_up_moves'), ('play_ups'), ('purge_runs'), ('push_settings'), ('push_todo_log'),
  ('rehab_exercises'), ('rehab_gaps'), ('rehab_plans'), ('rehab_ticks'),
  ('safeguarding_post_holders'), ('season_kpi_review_notes'), ('selection_round_deletions'), ('team_kits'),
  ('team_temporary_places'), ('tour_not_touring'), ('tour_elevated'), ('tour_task_days'), ('tour_tasks'), ('tour_teams'),
  ('tours'), ('wwcc_applications'), ('wwcc_submissions');
grant select on revoked_tables to authenticated;
select pg_temp.ok(t || ': signed-in members have no privilege on it',
  has_table_privilege('authenticated', 'public.' || t, 'select') or has_table_privilege('authenticated', 'public.' || t, 'insert')
  or has_table_privilege('authenticated', 'public.' || t, 'update') or has_table_privilege('authenticated', 'public.' || t, 'delete'), false)
from revoked_tables order by t;
set role authenticated;
select pg_temp.as_member('01');
select pg_temp.refused(t || ': even an admin cannot select it', format('select * from public.%I', t)) from revoked_tables order by t;
-- Nor anyone else.
select pg_temp.write(p.n, p.who, r.t, 'select', format('select * from public.%I', r.t), true)
from revoked_tables r cross join personas p where p.key <> 'admin' order by r.t, p.ord;
reset role;

-- Row level security with no select policy, and rows in them to find.
create temp table policy_free_tables (t text);
insert into policy_free_tables values
  ('child_consents'), ('concerns'), ('concern_events'), ('injury_document_events'),
  ('verification_codes'), ('club_settings'), ('safeguarding_settings');
grant select on policy_free_tables to authenticated;
select pg_temp.ok(t || ': has rows to find', pg_temp.n(format('select 1 from public.%I', t)) > 0, true) from policy_free_tables order by t;
select pg_temp.ok(t || ': no policy lets anyone select it',
  exists (select 1 from pg_policy where polrelid = ('public.' || t)::regclass and polpermissive and polcmd in ('r', '*')), false)
from policy_free_tables order by t;
set role authenticated;
select pg_temp.cell(f.t || ': read directly', p.who, p.n, format('select 1 from public.%I', f.t), 0)
from policy_free_tables f cross join personas p order by f.t, p.ord;
reset role;

-- ---------------------------------------------------------------------------
-- Direct writes. These tables change only through the app's functions, so no
-- member, admins included, inserts, updates or deletes their rows directly.
-- Inserts are refused; updates and deletes change nothing (or are refused
-- where the API role has no privilege).
-- ---------------------------------------------------------------------------
-- mode: rls = the API role has the privilege and row level security stops the
-- write; select only = the migrations left it only select; no update privilege
-- = profiles, whose update privilege the migrations revoked.
create temp table writes (t text, key text, col text, mode text);
insert into writes values
  ('profiles', $$id = '00000000-0000-0000-0000-000000000031'$$, 'full_name', 'no update privilege'),
  ('guardianships', $$athlete_id = '00000000-0000-0000-0000-000000000031'$$, 'created_at', 'rls'),
  ('guardianship_history', $$true$$, 'reason', 'rls'),
  ('injuries', $$athlete_id = '00000000-0000-0000-0000-000000000031'$$, 'description', 'rls'),
  ('injury_updates', $$true$$, 'notes', 'rls'),
  ('check_ins', $$athlete_id = '00000000-0000-0000-0000-000000000031'$$, 'note', 'rls'),
  ('session_logs', $$athlete_id = '00000000-0000-0000-0000-000000000031'$$, 'minutes', 'select only'),
  ('messages', $$id = '00000000-0000-0000-0000-0000000000c1'$$, 'body', 'rls'),
  ('message_recipients', $$message_id = '00000000-0000-0000-0000-0000000000c1'$$, 'read_at', 'rls'),
  ('child_consents', $$athlete_id = '00000000-0000-0000-0000-000000000031'$$, 'withdrawn_at', 'rls'),
  ('concerns', $$true$$, 'body', 'rls'),
  ('concern_events', $$true$$, 'note', 'rls'),
  ('stand_downs', $$true$$, 'note', 'rls'),
  ('screening_notices', $$true$$, 'action', 'rls'),
  ('volunteer_exemptions', $$true$$, 'end_note', 'rls'),
  ('policy_acknowledgements', $$true$$, 'statement', 'rls'),
  ('training_certificates', $$true$$, 'notes', 'rls'),
  ('award_ballots', $$true$$, 'updated_at', 'rls'),
  ('award_votes', $$true$$, 'points', 'rls'),
  ('game_goals', $$true$$, 'body', 'rls'),
  ('attendance_sessions', $$true$$, 'name', 'rls'),
  ('attendance_marks', $$true$$, 'present', 'rls'),
  ('session_plans', $$true$$, 'title', 'select only'),
  ('fixtures', $$true$$, 'venue', 'rls'),
  ('push_tokens', $$true$$, 'platform', 'rls'),
  ('verification_codes', $$true$$, 'code', 'rls'),
  ('guardian_link_requests', $$true$$, 'created_at', 'select only'),
  ('injury_document_events', $$true$$, 'kind', 'rls'),
  ('club_settings', $$true$$, 'features', 'rls'),
  ('safeguarding_settings', $$true$$, 'policy_version', 'rls'),
  -- Added 14 December 2026.
  ('club_captains', $$true$$, 'season', 'rls'),
  ('team_captains', $$true$$, 'captain_role', 'rls'),
  ('playhq_seasons', $$true$$, 'name', 'rls'),
  ('playhq_teams', $$true$$, 'playhq_name', 'rls'),
  ('game_goal_comments', $$true$$, 'body', 'rls'),
  ('team_game_goals', $$true$$, 'body', 'rls'),
  ('team_game_goal_comments', $$true$$, 'body', 'rls'),
  ('injury_photo_declarations', $$true$$, 'kind', 'rls'),
  ('session_plan_files', $$true$$, 'name', 'select only'),
  ('session_plan_shares', $$true$$, 'created_at', 'select only'),
  ('games', $$true$$, 'config', 'select only'),
  ('game_members', $$true$$, 'game_role', 'select only'),
  ('game_events', $$true$$, 'payload', 'select only'),
  ('game_snapshots', $$true$$, 'state', 'select only'),
  ('calendar_audiences', $$true$$, 'kind', 'select only'),
  ('calendar_events', $$true$$, 'title', 'select only'),
  ('hq_calendar_events', $$true$$, 'title', 'select only');
-- A copy of one existing row of each, with a fresh id where it has one (the
-- settings tables have a single row keyed by true). Generated columns, such
-- as message_recipients.unread and concerns.ref_no, are left for the database
-- to fill in.
create temp table write_rows as
select w.*, j.r, format('insert into public.%I (%s) select %s from jsonb_populate_record(null::public.%I, %L::jsonb)', w.t, c.cols, c.cols, w.t,
     case when jsonb_typeof(j.r -> 'id') = 'string' then j.r || jsonb_build_object('id', gen_random_uuid()) else j.r end) as ins
from writes w,
  lateral (select pg_temp.row_json(w.t, w.key) as r) j,
  lateral (
    select string_agg(quote_ident(a.attname), ', ' order by a.attnum) as cols
    from pg_attribute a
    where a.attrelid = ('public.' || quote_ident(w.t))::regclass
      and a.attnum > 0 and not a.attisdropped and a.attgenerated = '' and a.attidentity <> 'a'
  ) c;
grant select on write_rows to authenticated;
select pg_temp.ok(t || ': has a row to write', r is not null, true) from write_rows order by t;

set role authenticated;
select pg_temp.write(p.n, p.who, w.t, 'insert', w.ins, true)
from write_rows w cross join personas p
where p.key in ('admin', 'committee', 'head_coach', 'physio', 'adult', 'minor', 'guardian') order by w.t, p.ord;
select pg_temp.write(p.n, p.who, w.t, 'update', format('update public.%I set %I = %I where %s', w.t, w.col, w.col, w.key), w.mode <> 'rls')
from write_rows w cross join personas p
where p.key in ('admin', 'committee', 'head_coach', 'physio', 'adult', 'minor', 'guardian') order by w.t, p.ord;
select pg_temp.write(p.n, p.who, w.t, 'delete', format('delete from public.%I where %s', w.t, w.key), w.mode = 'select only')
from write_rows w cross join personas p
where p.key in ('admin', 'committee', 'head_coach', 'physio', 'adult', 'minor', 'guardian') order by w.t, p.ord;
reset role;
select pg_temp.ok('every row is still there', (select bool_and(pg_temp.row_json(t, key) is not null) from write_rows), true);
select pg_temp.ok('Jordan''s injury unchanged', (select description = 'Rolled ankle at training' from public.injuries where athlete_id = pg_temp.m('31')), true);
select pg_temp.ok('Jordan''s name unchanged', (select full_name = 'Jordan Junior' from public.profiles where id = pg_temp.m('31')), true);

-- Calendars and absence reasons: admins manage them directly; nobody else does.
set role authenticated;
select pg_temp.write(n, who, 'calendars', 'add a calendar', $$insert into public.calendars (name) values ('Sneaky calendar')$$, true)
from personas where key <> 'admin' order by ord;
select pg_temp.write(n, who, 'calendars', 'rename a calendar', $$update public.calendars set name = 'Renamed' where id = '00000000-0000-0000-0000-0000000000d5'$$, false)
from personas where key <> 'admin' order by ord;
select pg_temp.write(n, who, 'calendars', 'delete a calendar', $$delete from public.calendars where id = '00000000-0000-0000-0000-0000000000d7'$$, false)
from personas where key <> 'admin' order by ord;
select pg_temp.write(n, who, 'absence_categories', 'add an absence reason', $$insert into public.absence_categories (name) values ('Sneaky reason')$$, true)
from personas where key <> 'admin' order by ord;
select pg_temp.write(n, who, 'absence_categories', 'rename an absence reason', $$update public.absence_categories set name = name || '!'$$, false)
from personas where key <> 'admin' order by ord;
select pg_temp.write(n, who, 'absence_categories', 'delete an absence reason', $$delete from public.absence_categories$$, true)
from personas order by ord;
select pg_temp.as_member('01');
select pg_temp.ok('calendars: admin renames a calendar', pg_temp.changed($$update public.calendars set name = 'Club calendar' where id = '00000000-0000-0000-0000-0000000000d5'$$) = 1, true);
select pg_temp.works('absence_categories: admin adds an absence reason', $$insert into public.absence_categories (name) values ('Admin reason')$$);
reset role;
select pg_temp.ok('calendars and absence reasons unchanged by members', (select count(*) from public.calendars) = 3
  and (select count(*) from public.absence_categories) = 12 and not exists (select 1 from public.absence_categories where name like '%!'), true);

-- Every table is covered here: read by role in the matrix, closed to the
-- app's role, read through functions only, or written by role above. A new
-- table fails this until it's added (Matt, 14 December 2026).
create temp table covered (t text);
insert into covered select split_part(label, ':', 1) from matrix;
insert into covered select t from revoked_tables;
insert into covered select t from policy_free_tables;
insert into covered select t from writes;
insert into covered values ('teams'), ('team_members'), ('calendars'), ('absence_categories'), ('injury_photo_declarations');
select pg_temp.ok('every table has role checks in this file'
    || coalesce(': missing ' || (select string_agg(c.relname, ', ' order by c.relname)
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname not in (select t from covered)), ''),
  not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname not in (select t from covered)), true);

-- Squads, teams and their members: admins manage them directly; nobody else does.
set role authenticated;
select pg_temp.write(n, who, 'teams', 'add a squad', $$insert into public.teams (name, kind, sort_order) values ('Sneaky Squad', 'squad', 9)$$, true)
from personas where key <> 'admin' order by ord;
select pg_temp.write(n, who, 'team_members', 'join a squad', format($$insert into public.team_members (team_id, profile_id, team_role) values ('00000000-0000-0000-0000-0000000000b1', %L, 'athlete')$$, pg_temp.m(n)), true)
from personas where key <> 'admin' order by ord;
select pg_temp.write(n, who, 'teams', 'rename a squad', $$update public.teams set name = 'Renamed' where id = '00000000-0000-0000-0000-0000000000a1'$$, false)
from personas where key <> 'admin' order by ord;
select pg_temp.write(n, who, 'team_members', 'remove people from a squad', $$delete from public.team_members where team_id = '00000000-0000-0000-0000-0000000000a1'$$, false)
from personas where key <> 'admin' order by ord;
select pg_temp.as_member('01');
select pg_temp.ok('teams: admin renames a squad', pg_temp.changed($$update public.teams set name = 'Sample Squad' where id = '00000000-0000-0000-0000-0000000000a1'$$) = 1, true);
-- Kai is already an athlete in Sample Squad, and an athlete is in one squad
-- at a time (20 November 2026), so the admin places the manager instead.
select pg_temp.works('team_members: admin places a member', $$insert into public.team_members (team_id, profile_id, team_role) values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000013', 'manager')$$);
select pg_temp.fails('team_members: admin cannot put an athlete in a second squad', $$insert into public.team_members (team_id, profile_id, team_role) values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000032', 'athlete')$$);
reset role;
-- Eight places: the seven seeded and the guardian placed with their child.
select pg_temp.ok('squad places and groups unchanged', (select count(*) from public.team_members where team_id = '00000000-0000-0000-0000-0000000000a1') = 8
  and (select count(*) from public.teams) = 3, true);
