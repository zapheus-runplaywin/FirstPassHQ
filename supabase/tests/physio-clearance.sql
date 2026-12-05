-- Tests for 20261205330000_physio_signs_off_clearance.sql: one of the
-- athlete's physios signs off clearance without the athlete asking, and a
-- committee member still accepts it (INJ-17, Matt 5 December 2026).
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
create or replace function pg_temp.sign_off(p_area text, p_notes text, p_path text default null, p_doctor boolean default false) returns text language sql as
$$ select format('select public.physio_sign_off_clearance(%L, %L, %L, %L, %L)', pg_temp.injury(p_area), p_notes, p_path, case when p_path is not null then 'report.pdf' end, p_doctor) $$;
create or replace function pg_temp.path(p_area text, p_file text) returns text language sql as
$$ select athlete_id || '/' || id || '/' || p_file from public.injuries where body_area = p_area $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;

-- A physio of another squad.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000017', 'physio.other@example.test', now());
update public.profiles set status = 'approved', full_name = 'Ola Otherphysio', role = 'physio',
  wwcc_number = 'WWC0017', wwcc_expires_on = public.club_today() + 400, verified_at = now()
where id = '00000000-0000-0000-0000-000000000017';
insert into public.teams (id, name, kind, sort_order) values
  ('00000000-0000-0000-0000-0000000000b1', 'Other Squad', 'squad', 3);
insert into public.team_members (team_id, profile_id, team_role) values
  ('00000000-0000-0000-0000-0000000000b1', pg_temp.id('17'), 'physio');

-- Kai's injuries: a calf, a hamstring, a head knock and one he has asked
-- clearance for. Jordan's ankle is in the sample club already.
insert into public.injuries (athlete_id, reported_by, body_area, description, injured_on, athlete_name, concussion, status)
values
  (pg_temp.id('32'), pg_temp.id('32'), 'Calf', 'Pulled it', public.club_today() - 10, 'Kai Senior', false, 'injured'),
  (pg_temp.id('32'), pg_temp.id('32'), 'Hamstring', 'Tight', public.club_today() - 10, 'Kai Senior', false, 'injured'),
  (pg_temp.id('32'), pg_temp.id('32'), 'Head', 'Clash of heads', public.club_today() - 2, 'Kai Senior', true, 'injured'),
  (pg_temp.id('32'), pg_temp.id('32'), 'Wrist', 'Sprained', public.club_today() - 10, 'Kai Senior', false, 'clearance_requested'),
  (pg_temp.id('32'), pg_temp.id('32'), 'Elbow', 'Knock', public.club_today() - 10, 'Kai Senior', false, 'injured');
insert into storage.objects (bucket_id, name, metadata) values
  ('injury-documents', pg_temp.path('Hamstring', 'report.pdf'), '{"mimetype": "application/pdf"}'),
  ('injury-documents', pg_temp.path('Head', 'doctor.pdf'), '{"mimetype": "application/pdf"}');
select set_config('request.jwt.claim.sub', '', false);

-- ---------------------------------------------------------------------------
-- Who can call it
-- ---------------------------------------------------------------------------
select pg_temp.ok('members can call it', has_function_privilege('authenticated', 'public.physio_sign_off_clearance(uuid, text, text, text, boolean)', 'execute'), true);
select pg_temp.ok('anon cannot', has_function_privilege('anon', 'public.physio_sign_off_clearance(uuid, text, text, text, boolean)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- Only the athlete's own physios, never the athlete, parents or others
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select pg_temp.fails_with('Kai cannot sign off his own clearance', pg_temp.sign_off('Calf', 'Fine'), 'physios');
select pg_temp.as_member('11');
select pg_temp.fails_with('a coach cannot', pg_temp.sign_off('Calf', 'Fine'), 'physios');
select pg_temp.as_member('13');
select pg_temp.fails_with('a manager cannot', pg_temp.sign_off('Calf', 'Fine'), 'physios');
select pg_temp.as_member('22');
select pg_temp.fails_with('a committee member cannot', pg_temp.sign_off('Calf', 'Fine'), 'physios');
select pg_temp.as_member('01');
select pg_temp.fails_with('an admin cannot', pg_temp.sign_off('Calf', 'Fine'), 'physios');
select pg_temp.as_member('17');
select pg_temp.fails_with('a physio of another squad cannot', pg_temp.sign_off('Calf', 'Fine'), 'physios');
select pg_temp.as_member('41');
select pg_temp.fails_with('a parent cannot sign off their child''s', pg_temp.sign_off('Ankle', 'Fine'), 'physios');
update public.profiles set stood_down_at = now() where id = pg_temp.id('14');
select pg_temp.as_member('14');
select pg_temp.fails_with('a stood-down physio cannot', pg_temp.sign_off('Calf', 'Fine'), 'physios');
update public.profiles set stood_down_at = null where id = pg_temp.id('14');
select pg_temp.ok('nothing changed by the refusals', (select status = 'injured' and coach_endorsed_by is null from pg_temp.row('Calf')), true);

-- ---------------------------------------------------------------------------
-- The squad physio signs off Kai's calf; a committee member accepts it
-- ---------------------------------------------------------------------------
select pg_temp.as_member('14');
select pg_temp.fails_with('an assessment is needed', pg_temp.sign_off('Calf', '   '), 'assessment');
select pg_temp.works('Finley signs off the calf with his assessment', pg_temp.sign_off('Calf', '  Full strength, hopping and sprinting pain-free.  '));
select pg_temp.ok('it waits for the committee, signed off by Finley', (select status = 'coach_endorsed' and coach_endorsed_by = pg_temp.id('14') and coach_endorsed_at is not null from pg_temp.row('Calf')), true);
select pg_temp.ok('the history has it as the physio''s sign-off', (select count(*) = 1 from public.injury_updates where injury_id = pg_temp.injury('Calf') and kind = 'coach_endorsed' and author_role = 'physio' and author_id = pg_temp.id('14') and notes = 'Full strength, hopping and sprinting pain-free.' and document_path is null and not doctor_clearance), true);
select pg_temp.ok('no clearance request was made up for Kai', (select count(*) = 0 from public.injury_updates where injury_id = pg_temp.injury('Calf') and kind = 'clearance_requested'), true);
select pg_temp.fails_with('it can''t be signed off twice', pg_temp.sign_off('Calf', 'Again'), 'already been asked');
select pg_temp.fails_with('Finley can''t accept it himself', format('select public.accept_clearance(%L)', pg_temp.injury('Calf')), 'committee');
select pg_temp.as_member('32');
select pg_temp.ok('Kai sees it waiting for the committee', (select status = 'coach_endorsed' from public.visible_injuries() where body_area = 'Calf'), true);
select pg_temp.as_member('22');
select pg_temp.works('a committee member accepts it', format('select public.accept_clearance(%L)', pg_temp.injury('Calf')));
select pg_temp.ok('Kai is cleared, by the committee member', (select status = 'cleared' and cleared_by = pg_temp.id('22') from pg_temp.row('Calf')), true);

-- With the physio's own report.
select pg_temp.as_member('14');
select pg_temp.fails_with('a report that wasn''t uploaded is refused', pg_temp.sign_off('Hamstring', 'Fine', pg_temp.path('Hamstring', 'missing.pdf')), 'wasn’t uploaded');
select pg_temp.works('Finley signs off the hamstring with his report', pg_temp.sign_off('Hamstring', 'Cleared to train and play', pg_temp.path('Hamstring', 'report.pdf')));
select pg_temp.ok('the report is kept with the sign-off', (select document_path = pg_temp.path('Hamstring', 'report.pdf') and document_name = 'report.pdf' from public.injury_updates where injury_id = pg_temp.injury('Hamstring') and kind = 'coach_endorsed'), true);
select pg_temp.as_member('01');
select pg_temp.ok('the admin can share it to accept', (select public.can_share_injury_documents(i) from pg_temp.row('Hamstring') i), true);

-- Already asked for: the physio endorses as before.
select pg_temp.as_member('14');
select pg_temp.fails_with('a clearance Kai asked for isn''t signed off this way', pg_temp.sign_off('Wrist', 'Fine'), 'already been asked');

-- An athlete who has left.
update public.injuries set athlete_left_at = now() where body_area = 'Elbow';
select pg_temp.fails_with('no sign-off after the athlete leaves', pg_temp.sign_off('Elbow', 'Fine'), 'physios');

-- ---------------------------------------------------------------------------
-- Concussion: the club's minimum days and a doctor's clearance
-- ---------------------------------------------------------------------------
select pg_temp.fails_with('not before the club''s minimum days', pg_temp.sign_off('Head', 'Symptom free', pg_temp.path('Head', 'doctor.pdf'), true), 'signed off from');
update public.injuries set injured_on = public.club_today() - 30 where body_area = 'Head';
select pg_temp.fails_with('no doctor''s clearance, refused', pg_temp.sign_off('Head', 'Symptom free'), 'doctor’s clearance');
select pg_temp.fails_with('a letter not confirmed as a doctor''s, refused', pg_temp.sign_off('Head', 'Symptom free', pg_temp.path('Head', 'doctor.pdf'), false), 'doctor’s clearance');
select pg_temp.works('with the doctor''s clearance, signed off', pg_temp.sign_off('Head', 'Symptom free, graded return done', pg_temp.path('Head', 'doctor.pdf'), true));
select pg_temp.ok('the doctor''s clearance is marked', (select doctor_clearance from public.injury_updates where injury_id = pg_temp.injury('Head') and kind = 'coach_endorsed'), true);

-- ---------------------------------------------------------------------------
-- Under 18: only once a parent has given health consent
-- ---------------------------------------------------------------------------
select pg_temp.fails_with('without consent, not Jordan''s ankle', pg_temp.sign_off('Ankle', 'Fine'), 'physios');
select pg_temp.as_member('41');
select pg_temp.works('Logan gives health consent', $$select public.set_child_consent(pg_temp.id('31'), true, true)$$);
select pg_temp.as_member('14');
select pg_temp.works('with consent, Finley signs off Jordan''s ankle', pg_temp.sign_off('Ankle', 'Pain-free, full range'));
select pg_temp.as_member('22');
select pg_temp.fails_with('a committee member without a check cannot accept a child''s', format('select public.accept_clearance(%L)', pg_temp.injury('Ankle')), 'Working With Children');
select pg_temp.ok('Jordan''s ankle still waits for the committee', (select status = 'coach_endorsed' from pg_temp.row('Ankle')), true);
