-- Tests for 20261208500000_automatic_clearance_acceptance.sql: when one of
-- the athlete's physios clears them, HQ runs the governance checks and,
-- when every one passes, accepts the clearance for the record itself; the
-- committee looks over the automatic acceptances and can still send one
-- back. Coach endorsements and concussions always stay with the committee
-- (INJ-19, Matt 8 December 2026: "Physio clearances only").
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
create or replace function pg_temp.path(p_area text, p_file text) returns text language sql as
$$ select athlete_id || '/' || id || '/' || p_file from public.injuries where body_area = p_area $$;
-- The checks of the latest run, as key:passed pairs in order.
create or replace function pg_temp.checks(p_area text) returns text language sql as
$$ select string_agg((c ->> 'key') || ':' || (c ->> 'passed'), ' ' order by n)
   from (select g.checks from public.clearance_governance_checks g
         where g.injury_id = pg_temp.injury(p_area) order by g.ran_at desc limit 1) x,
        jsonb_array_elements(x.checks) with ordinality as y(c, n) $$;
create or replace function pg_temp.detail(p_area text, p_key text) returns text language sql as
$$ select c ->> 'detail'
   from (select g.checks from public.clearance_governance_checks g
         where g.injury_id = pg_temp.injury(p_area) order by g.ran_at desc limit 1) x,
        jsonb_array_elements(x.checks) c where c ->> 'key' = p_key $$;
create or replace function pg_temp.seen(p_area text) returns table (waiting_for_me boolean, can_review_automatic boolean, accepted_automatically boolean, governance_checks jsonb, governance_passed boolean) language sql as
$$ select waiting_for_me, can_review_automatic, accepted_automatically, governance_checks, governance_passed from public.visible_injuries() where body_area = p_area $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;

-- Kai (adult) and Jordan (under 18) injuries.
insert into public.injuries (athlete_id, reported_by, body_area, description, injured_on, athlete_name, concussion, status)
values
  (pg_temp.id('32'), pg_temp.id('32'), 'Calf', 'Pulled it', public.club_today() - 10, 'Kai Senior', false, 'injured'),
  (pg_temp.id('32'), pg_temp.id('32'), 'Hamstring', 'Tight', public.club_today() - 10, 'Kai Senior', false, 'injured'),
  (pg_temp.id('32'), pg_temp.id('32'), 'Wrist', 'Sprained', public.club_today() - 10, 'Kai Senior', false, 'injured'),
  (pg_temp.id('32'), pg_temp.id('32'), 'Thumb', 'Jammed', public.club_today() - 10, 'Kai Senior', false, 'injured'),
  (pg_temp.id('32'), pg_temp.id('32'), 'Head', 'Clash of heads', public.club_today() - 30, 'Kai Senior', true, 'injured'),
  (pg_temp.id('31'), pg_temp.id('31'), 'Knee', 'Twisted', public.club_today() - 10, 'Jordan Junior', false, 'injured'),
  (pg_temp.id('31'), pg_temp.id('31'), 'Finger', 'Jammed', public.club_today() - 10, 'Jordan Junior', false, 'injured'),
  (pg_temp.id('31'), pg_temp.id('31'), 'Shoulder', 'Bruised', public.club_today() - 10, 'Jordan Junior', false, 'injured'),
  (pg_temp.id('31'), pg_temp.id('31'), 'Hip', 'Sore', public.club_today() - 10, 'Jordan Junior', false, 'injured'),
  (pg_temp.id('31'), pg_temp.id('31'), 'Elbow', 'Knock', public.club_today() - 10, 'Jordan Junior', false, 'injured');
insert into storage.objects (bucket_id, name, metadata) values
  ('injury-documents', pg_temp.path('Calf', 'report.pdf'), '{"mimetype": "application/pdf"}'),
  ('injury-documents', pg_temp.path('Wrist', 'letter.pdf'), '{"mimetype": "application/pdf"}'),
  ('injury-documents', pg_temp.path('Head', 'doctor.pdf'), '{"mimetype": "application/pdf"}'),
  ('injury-documents', pg_temp.path('Knee', 'letter.pdf'), '{"mimetype": "application/pdf"}'),
  ('injury-documents', pg_temp.path('Finger', 'letter.jpg'), '{"mimetype": "image/jpeg"}'),
  ('injury-documents', pg_temp.path('Shoulder', 'bruise.jpg'), '{"mimetype": "image/jpeg"}'),
  ('injury-documents', pg_temp.path('Hip', 'letter.pdf'), '{"mimetype": "application/pdf"}'),
  ('injury-documents', pg_temp.path('Elbow', 'letter.pdf'), '{"mimetype": "application/pdf"}');
select set_config('request.jwt.claim.sub', '', false);

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members cannot run the checks themselves', has_function_privilege('authenticated', 'public.run_clearance_governance_checks(uuid)', 'execute'), false);
select pg_temp.ok('nor can anon', has_function_privilege('anon', 'public.run_clearance_governance_checks(uuid)', 'execute'), false);
select pg_temp.ok('members can look over an automatic acceptance', has_function_privilege('authenticated', 'public.review_automatic_acceptance(uuid)', 'execute'), true);
select pg_temp.ok('anon cannot', has_function_privilege('anon', 'public.review_automatic_acceptance(uuid)', 'execute'), false);
select pg_temp.ok('the checks table is closed to members', has_table_privilege('authenticated', 'public.clearance_governance_checks', 'select'), false);

-- ---------------------------------------------------------------------------
-- An adult, cleared by his physio with a report: every check passes
-- ---------------------------------------------------------------------------
select pg_temp.as_member('14');
select pg_temp.works('Finley clears Kai''s calf with his report', format('select public.physio_sign_off_clearance(%L, %L, %L, %L)', pg_temp.injury('Calf'), 'Full strength', pg_temp.path('Calf', 'report.pdf'), 'report.pdf'));
select pg_temp.ok('HQ accepts it for the record', (select status = 'cleared' and accepted_automatically and committee_accepted_at is not null and committee_accepted_by is null and committee_accepted_by_name = 'HQ, after governance checks' and cleared_by = pg_temp.id('14') from pg_temp.row('Calf')), true);
select pg_temp.ok('an adult''s checks: endorser, proof, not a concussion', pg_temp.checks('Calf') = 'endorser:true proof:true concussion:true', true);
select pg_temp.ok('the run is kept with who cleared it', (select count(*) = 1 from public.clearance_governance_checks where injury_id = pg_temp.injury('Calf') and passed and endorsed_by = pg_temp.id('14') and endorsed_by_name = 'Finley Physio'), true);
select pg_temp.ok('the history has HQ''s acceptance, with the checks', (select count(*) = 1 from public.injury_updates where injury_id = pg_temp.injury('Calf') and kind = 'cleared' and automatic and author_id is null and author_name = 'HQ' and notes like 'Accepted for the record automatically. Governance checks passed: %Proof is attached%'), true);
select pg_temp.fails_with('the physio cannot look over his own clearance', format('select public.review_automatic_acceptance(%L)', pg_temp.injury('Calf')), 'Only a committee member');

select pg_temp.as_member('22');
select pg_temp.ok('the committee member is not asked to accept it', (select not waiting_for_me from pg_temp.seen('Calf')), true);
select pg_temp.ok('nor has a to-do for it', (select count(*) = 0 from public.member_todos(pg_temp.id('22')) where todo_key like 'injury-sign-off:' || pg_temp.injury('Calf') || '%'), true);
select pg_temp.ok('it is in their current list to look over', (select can_review_automatic and accepted_automatically from pg_temp.seen('Calf')), true);
select pg_temp.ok('with the checks that ran', (select jsonb_array_length(governance_checks) = 3 and governance_passed from pg_temp.seen('Calf')), true);
select pg_temp.fails_with('it can''t be accepted again', format('select public.accept_clearance(%L)', pg_temp.injury('Calf')), 'already been accepted');
select pg_temp.ok('they can share its documents to keep them', (select public.can_share_injury_documents(i) from pg_temp.row('Calf') i), true);

select pg_temp.as_member('32');
select pg_temp.ok('Kai reads that HQ accepted it, but not the checks', (select accepted_automatically and governance_checks is null and governance_passed is null and not can_review_automatic from public.visible_injuries(true) where body_area = 'Calf'), true);
select pg_temp.fails_with('Kai cannot look it over', format('select public.review_automatic_acceptance(%L)', pg_temp.injury('Calf')), 'Only a committee member');
select pg_temp.as_member('11');
select pg_temp.ok('the coach cannot look it over', (select not can_review_automatic and governance_checks is null from public.visible_injuries(true) where body_area = 'Calf'), true);
select pg_temp.fails_with('nor send it back', format('select public.send_back_clearance(%L, %L)', pg_temp.injury('Calf'), 'No'), 'can’t send this back');

select pg_temp.as_member('22');
select pg_temp.works('the committee member looks it over', format('select public.review_automatic_acceptance(%L)', pg_temp.injury('Calf')));
select pg_temp.ok('who looked it over is kept', (select automatic_reviewed_by_name = 'Harper Committee' and automatic_reviewed_at is not null from public.visible_injuries(true) where body_area = 'Calf'), true);
select pg_temp.ok('it leaves their current list', (select count(*) = 0 from public.visible_injuries() where body_area = 'Calf'), true);
select pg_temp.as_member('01');
select pg_temp.ok('and every other committee member''s', (select count(*) = 0 from public.visible_injuries() where body_area = 'Calf'), true);
select pg_temp.fails_with('it can''t be looked over twice', format('select public.review_automatic_acceptance(%L)', pg_temp.injury('Calf')), 'Only a committee member');
select pg_temp.fails_with('nor sent back once looked over', format('select public.send_back_clearance(%L, %L)', pg_temp.injury('Calf'), 'No'), 'can’t send this back');
select pg_temp.ok('nor its documents shared', (select public.can_share_injury_documents(i) from pg_temp.row('Calf') i), false);

-- ---------------------------------------------------------------------------
-- Kai asked with a letter and the physio endorses it: the request's letter
-- is the proof
-- ---------------------------------------------------------------------------
select pg_temp.as_member('32');
select pg_temp.works('Kai asks for clearance with a letter', format('select public.request_clearance(%L, null, %L, %L)', pg_temp.injury('Wrist'), pg_temp.path('Wrist', 'letter.pdf'), 'letter.pdf'));
select pg_temp.as_member('14');
select pg_temp.works('Finley endorses it', format('select public.endorse_clearance(%L)', pg_temp.injury('Wrist')));
select pg_temp.ok('HQ accepts it', (select accepted_automatically and committee_accepted_at is not null from pg_temp.row('Wrist')), true);

-- The committee sends an automatic acceptance back: Kai is injured again.
select pg_temp.as_member('22');
select pg_temp.fails_with('a reason is needed', format('select public.send_back_clearance(%L, %L)', pg_temp.injury('Wrist'), '  '), 'Say why');
select pg_temp.works('the committee member sends it back', format('select public.send_back_clearance(%L, %L)', pg_temp.injury('Wrist'), 'The letter is from last season'));
select pg_temp.ok('Kai is injured again, with nothing accepted', (select status = 'injured' and not cleared_by_physio and not accepted_automatically and committee_accepted_at is null and committee_accepted_by_name is null and cleared_at is null from pg_temp.row('Wrist')), true);
select pg_temp.ok('the run is marked sent back', (select sent_back_at is not null from public.clearance_governance_checks where injury_id = pg_temp.injury('Wrist')), true);
select pg_temp.ok('and the history says why', (select count(*) = 1 from public.injury_updates where injury_id = pg_temp.injury('Wrist') and kind = 'sent_back' and author_id = pg_temp.id('22')), true);
-- After a send-back, the old letter no longer counts.
select pg_temp.as_member('14');
select pg_temp.works('Finley clears the wrist with no new proof', format('select public.physio_sign_off_clearance(%L, %L)', pg_temp.injury('Wrist'), 'Grip strength back'));
select pg_temp.ok('the old letter doesn''t count: it stays with the committee', (select not accepted_automatically and committee_accepted_at is null from pg_temp.row('Wrist')) and pg_temp.checks('Wrist') = 'endorser:true proof:false concussion:true', true);

-- ---------------------------------------------------------------------------
-- What stays with the committee
-- ---------------------------------------------------------------------------
-- No proof attached.
select pg_temp.as_member('14');
select pg_temp.works('Finley clears the hamstring with no report', format('select public.physio_sign_off_clearance(%L, %L)', pg_temp.injury('Hamstring'), 'Sprinting pain-free'));
select pg_temp.ok('Kai is cleared to play, waiting for the committee', (select status = 'cleared' and cleared_by_physio and not accepted_automatically and committee_accepted_at is null from pg_temp.row('Hamstring')), true);
select pg_temp.ok('the failed run is kept', (select count(*) = 1 from public.clearance_governance_checks where injury_id = pg_temp.injury('Hamstring') and not passed), true);
select pg_temp.ok('no automatic acceptance in the history', (select count(*) = 0 from public.injury_updates where injury_id = pg_temp.injury('Hamstring') and automatic), true);
select pg_temp.as_member('22');
select pg_temp.ok('the committee member is asked to accept it, with the reason', (select waiting_for_me and not governance_passed and not can_review_automatic from pg_temp.seen('Hamstring')) and pg_temp.detail('Hamstring', 'proof') like 'No proof is attached%', true);
select pg_temp.ok('as a to-do', (select count(*) = 1 from public.member_todos(pg_temp.id('22')) where todo_key like 'injury-sign-off:' || pg_temp.injury('Hamstring') || '%'), true);
select pg_temp.fails_with('there is no automatic acceptance to look over', format('select public.review_automatic_acceptance(%L)', pg_temp.injury('Hamstring')), 'Only a committee member');
select pg_temp.works('the committee member accepts it themselves', format('select public.accept_clearance(%L)', pg_temp.injury('Hamstring')));
select pg_temp.ok('accepted by them, not HQ', (select committee_accepted_by = pg_temp.id('22') and not accepted_automatically from pg_temp.row('Hamstring')), true);

-- A coach's endorsement: no checks run, it waits for the committee.
update public.injuries set status = 'clearance_requested' where body_area = 'Thumb';
select pg_temp.as_member('11');
select pg_temp.works('the coach endorses the thumb', format('select public.endorse_clearance(%L)', pg_temp.injury('Thumb')));
select pg_temp.ok('no checks run for a coach''s endorsement', (select count(*) = 0 from public.clearance_governance_checks where injury_id = pg_temp.injury('Thumb')), true);
select pg_temp.ok('it waits for the committee', (select status = 'coach_endorsed' and not accepted_automatically from pg_temp.row('Thumb')), true);

-- A concussion, with the doctor's clearance: still the committee's.
select pg_temp.as_member('14');
select pg_temp.works('Finley clears the head knock with a doctor''s clearance', format('select public.physio_sign_off_clearance(%L, %L, %L, %L, true)', pg_temp.injury('Head'), 'Graded return done', pg_temp.path('Head', 'doctor.pdf'), 'doctor.pdf'));
select pg_temp.ok('a concussion stays with the committee', (select not accepted_automatically and committee_accepted_at is null from pg_temp.row('Head')) and pg_temp.checks('Head') = 'endorser:true proof:true concussion:false', true);

-- ---------------------------------------------------------------------------
-- Under 18: the physio's check, the letter and a parent's consent
-- ---------------------------------------------------------------------------
select pg_temp.as_member('41');
select pg_temp.works('Logan gives health consent', $$select public.set_child_consent(pg_temp.id('31'), true, true)$$);
select pg_temp.as_member('31');
select pg_temp.works('Jordan asks for clearance with the PDF letter', format('select public.request_clearance(%L, null, %L, %L)', pg_temp.injury('Knee'), pg_temp.path('Knee', 'letter.pdf'), 'letter.pdf'));
select pg_temp.as_member('14');
select pg_temp.works('Finley endorses Jordan''s knee', format('select public.endorse_clearance(%L)', pg_temp.injury('Knee')));
select pg_temp.ok('a child''s checks: endorser, check, proof, letter, consent, not a concussion', pg_temp.checks('Knee') = 'endorser:true check:true proof:true letter:true consent:true concussion:true', true);
select pg_temp.ok('HQ accepts Jordan''s knee', (select accepted_automatically from pg_temp.row('Knee')), true);
select pg_temp.as_member('22');
select pg_temp.ok('a committee member without a check doesn''t see it to look over', (select count(*) = 0 from public.visible_injuries() where body_area = 'Knee'), true);
select pg_temp.fails_with('nor look it over', format('select public.review_automatic_acceptance(%L)', pg_temp.injury('Knee')), 'Only a committee member');
select pg_temp.fails_with('nor send it back', format('select public.send_back_clearance(%L, %L)', pg_temp.injury('Knee'), 'No'), 'can’t send this back');
select pg_temp.as_member('01');
select pg_temp.ok('an admin with a check has it to look over', (select can_review_automatic and governance_passed from pg_temp.seen('Knee')), true);
select pg_temp.as_member('41');
select pg_temp.ok('Logan cannot look over his own child''s', (select not can_review_automatic and governance_checks is null from public.visible_injuries(true) where body_area = 'Knee'), true);

-- A photo ticked as the letter counts as the letter.
select pg_temp.as_member('31');
select pg_temp.works('Jordan ticks that the photo shows the letter', format('select public.confirm_injury_photo(%L, %L)', pg_temp.path('Finger', 'letter.jpg'), 'letter'));
select pg_temp.works('and asks for clearance with it', format('select public.request_clearance(%L, null, %L, %L)', pg_temp.injury('Finger'), pg_temp.path('Finger', 'letter.jpg'), 'letter.jpg'));
select pg_temp.as_member('14');
select pg_temp.works('Finley endorses Jordan''s finger', format('select public.endorse_clearance(%L)', pg_temp.injury('Finger')));
select pg_temp.ok('a photo of the letter passes', (select accepted_automatically from pg_temp.row('Finger')) and pg_temp.checks('Finger') like '%letter:true%', true);

-- A photo of the injury itself, which a club can allow a verified parent to
-- add: not the letter, so it stays with the committee.
update public.safeguarding_settings set minor_injury_photos = true where id;
select pg_temp.as_member('41');
select pg_temp.works('Logan adds a photo of the bruise, with consent', format('select public.confirm_injury_photo(%L, %L)', pg_temp.path('Shoulder', 'bruise.jpg'), 'injury'));
select pg_temp.works('and asks for clearance with it', format('select public.request_clearance(%L, null, %L, %L)', pg_temp.injury('Shoulder'), pg_temp.path('Shoulder', 'bruise.jpg'), 'bruise.jpg'));
update public.safeguarding_settings set minor_injury_photos = false where id;
select pg_temp.as_member('14');
select pg_temp.works('Finley endorses Jordan''s shoulder', format('select public.endorse_clearance(%L)', pg_temp.injury('Shoulder')));
select pg_temp.ok('a photo of the injury stays with the committee', (select not accepted_automatically and committee_accepted_at is null from pg_temp.row('Shoulder')) and pg_temp.checks('Shoulder') = 'endorser:true check:true proof:true letter:false consent:true concussion:true', true);
select pg_temp.ok('saying the document isn''t the letter', pg_temp.detail('Shoulder', 'letter') like '%isn’t confirmed as the letter%', true);

-- A physio working on a lodged application, with no card: they may clear
-- Jordan, but HQ leaves it with the committee.
insert into public.wwcc_applications (profile_id, application_number, lodged_on, kind, receipt_path, declaration_text, declared_at)
values (pg_temp.id('14'), 'APP0014', public.club_today() - 5, 'new', '00000000-0000-0000-0000-000000000014/receipt.pdf', 'Declared', now());
update public.profiles set wwcc_number = null, wwcc_expires_on = null where id = pg_temp.id('14');
select pg_temp.as_member('31');
select pg_temp.works('Jordan asks for clearance of the hip', format('select public.request_clearance(%L, null, %L, %L)', pg_temp.injury('Hip'), pg_temp.path('Hip', 'letter.pdf'), 'letter.pdf'));
select pg_temp.as_member('14');
select pg_temp.works('Finley, on an application, endorses it', format('select public.endorse_clearance(%L)', pg_temp.injury('Hip')));
select pg_temp.ok('no current card: it stays with the committee', (select status = 'cleared' and not accepted_automatically from pg_temp.row('Hip')) and pg_temp.checks('Hip') = 'endorser:true check:false proof:true letter:true consent:true concussion:true', true);
update public.profiles set wwcc_number = 'WWC0014', wwcc_expires_on = public.club_today() + 400 where id = pg_temp.id('14');

-- No parent's consent: the physio couldn't clear Jordan at all, but HQ
-- would leave it with the committee too. Run the checks directly on a
-- clearance as it would be just after the physio gave it.
update public.injuries set status = 'cleared', cleared_by_physio = true, coach_endorsed_by = pg_temp.id('14'),
  coach_endorsed_at = now(), cleared_by = pg_temp.id('14'), cleared_at = now()
where body_area = 'Elbow';
insert into public.injury_updates (injury_id, author_id, author_name, author_role, kind, document_path, document_name)
values (pg_temp.injury('Elbow'), pg_temp.id('14'), 'Finley Physio', 'physio', 'coach_endorsed', pg_temp.path('Elbow', 'letter.pdf'), 'letter.pdf');
update public.child_consents set withdrawn_at = now() where athlete_id = pg_temp.id('31') and kind = 'health';
select pg_temp.as_member('14');
select pg_temp.ok('without consent the checks fail', public.run_clearance_governance_checks(pg_temp.injury('Elbow')), false);
select pg_temp.ok('on the consent check', pg_temp.checks('Elbow') like '%consent:false%', true);
select pg_temp.ok('and nothing is accepted', (select not accepted_automatically and committee_accepted_at is null from pg_temp.row('Elbow')), true);
select pg_temp.ok('the checks never run twice on an accepted clearance', public.run_clearance_governance_checks(pg_temp.injury('Knee')), false);

-- ---------------------------------------------------------------------------
-- Nothing reaches the AI connector or anyone outside the injury
-- ---------------------------------------------------------------------------
select pg_temp.as_member('13');
select pg_temp.ok('a manager reads no governance checks', (select count(*) = 0 from public.visible_injuries(true) where governance_checks is not null), true);
