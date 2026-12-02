-- Tests for 20261202100000_parents_not_handling_own_child.sql: a parent or
-- guardian never handles their own child. They don't see concerns that name
-- their child or that their child raised, escalation skips them, they can't
-- see or decide a request to read their child's messages, and they don't get
-- their child's wellbeing flags, which go to the other Child Safety Officers,
-- then the Complaints Managers, then admins with a check.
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
create or replace function pg_temp.is(label text, actual bigint, expected bigint) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
-- Whether member m sees concern c in the register.
create or replace function pg_temp.sees_concern(m text, c uuid) returns boolean language plpgsql as
$$ declare v boolean; begin
     perform pg_temp.as_member(m);
     select exists (select 1 from public.concern_register() r where r.id = c) into v;
     return v;
   exception when others then return false; end $$;
-- Whether member m sees athlete a's wellbeing flags.
create or replace function pg_temp.sees_flags(m text, a text) returns boolean language plpgsql as
$$ declare v boolean; begin
     perform pg_temp.as_member(m);
     select exists (select 1 from public.wellbeing_flags() where athlete_id = pg_temp.id(a)) into v;
     return v;
   exception when others then return false; end $$;
create or replace function pg_temp.alerts(m text) returns int language sql as
$$ select pg_temp.as_member(m); select public.wellbeing_flag_alerts() $$;
create or replace function pg_temp.step(c uuid, post text, person text default null) returns text language sql as
$$ select coalesce(string_agg(right(x::text, 2), ',' order by x::text), '')
   from public.escalation_step_people(c, post, case when person is null then null else pg_temp.id(person) end) x $$;
create or replace function pg_temp.check_in(n text, back int, low int) returns void language sql as
$$ insert into public.check_ins (athlete_id, day, sleep, soreness, stress, mood, note)
   values (pg_temp.id(n), public.club_today() - back, 4, low, 4, 5, 'Private note')
   on conflict (athlete_id, day) do update set soreness = excluded.soreness $$;
create or replace function pg_temp.officers(cso text[], cm text[]) returns void language sql as
$$ delete from public.safeguarding_post_holders where post in ('child_safety_officer', 'complaints_manager');
   insert into public.safeguarding_post_holders (post, profile_id)
   select 'child_safety_officer', pg_temp.id(n) from unnest(cso) n
   union all select 'complaints_manager', pg_temp.id(n) from unnest(cm) n $$;

insert into public.club_settings (id) values (true) on conflict (id) do nothing;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;
-- Morgan Coach-Parent (42), a parent of Jordan Junior (31, under 18), is the
-- Child Safety Officer; Emery Manager (13) the Complaints Manager. Alex Admin
-- (01) has a check; Blair Admin (02) doesn't.
select pg_temp.officers(array['42'], array['13']);
create temp table counts_before as
  select (select count(*) from public.concerns) as concerns, (select count(*) from public.guardianships) as links;

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('helper is closed: is_guardian_of', has_function_privilege('authenticated', 'public.is_guardian_of(uuid, uuid)', 'execute'), false);
select pg_temp.ok('helper is closed: has_concern_conflict', has_function_privilege('authenticated', 'public.has_concern_conflict(uuid, uuid)', 'execute'), false);
select pg_temp.ok('helper is closed: athlete_physio_ids', has_function_privilege('authenticated', 'public.athlete_physio_ids(uuid)', 'execute'), false);
select pg_temp.ok('helper is closed: wellbeing_flag_people', has_function_privilege('authenticated', 'public.wellbeing_flag_people(uuid)', 'execute'), false);
select pg_temp.ok('helper is closed: my_flagged_athletes', has_function_privilege('authenticated', 'public.my_flagged_athletes(int)', 'execute'), false);
select pg_temp.ok('helper is closed to anon: has_concern_conflict', has_function_privilege('anon', 'public.has_concern_conflict(uuid, uuid)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- Concerns
-- ---------------------------------------------------------------------------
-- Kai Senior (32) raises one about Jordan, one about an adult and one naming
-- nobody; Jordan raises one under his name and one anonymously.
select pg_temp.as_member('32');
create temp table c as select
  public.raise_concern('Jordan was left alone after training', p_about_member_id => pg_temp.id('31'), p_involves_child => 'yes') as about_child,
  public.raise_concern('About an adult', p_about_member_id => pg_temp.id('11')) as about_adult,
  public.raise_concern('Nobody named', p_about_text => 'The away trip') as nobody;
select pg_temp.as_member('31');
create temp table c2 as select
  public.raise_concern('Something at training', p_about_text => 'Training') as by_child,
  public.raise_concern('Something else', p_about_text => 'The bus', p_anonymous => true) as by_child_anon;
select set_config('request.jwt.claim.sub', '', false);

select pg_temp.ok('the officer who is the child''s parent doesn''t see a concern about the child', pg_temp.sees_concern('42', (select about_child from c)), false);
select pg_temp.ok('the Complaints Manager does', pg_temp.sees_concern('13', (select about_child from c)), true);
select pg_temp.ok('an admin does', pg_temp.sees_concern('01', (select about_child from c)), true);
select pg_temp.ok('the parent officer doesn''t see a concern the child raised', pg_temp.sees_concern('42', (select by_child from c2)), false);
select pg_temp.ok('nor one the child raised anonymously', pg_temp.sees_concern('42', (select by_child_anon from c2)), false);
select pg_temp.ok('the Complaints Manager sees the child''s anonymous concern', pg_temp.sees_concern('13', (select by_child_anon from c2)), true);
select pg_temp.ok('the parent officer still sees a concern about an adult', pg_temp.sees_concern('42', (select about_adult from c)), true);
select pg_temp.ok('and one naming nobody', pg_temp.sees_concern('42', (select nobody from c)), true);
select pg_temp.as_member('42');
select pg_temp.is('the parent officer''s counts leave out the three about or from their child',
  (select count(*) from public.concern_register()), 2);

-- Naming the child later takes the concern away from the parent.
select pg_temp.as_member('13');
select public.add_concern_about((select nobody from c), pg_temp.id('31'));
select pg_temp.ok('a concern that comes to name the child goes from the parent officer', pg_temp.sees_concern('42', (select nobody from c)), false);
select pg_temp.ok('and stays with the Complaints Manager', pg_temp.sees_concern('13', (select nobody from c)), true);

-- An admin who is the child's parent.
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('01'), pg_temp.id('31'));
select pg_temp.ok('an admin who is the child''s parent doesn''t see it', pg_temp.sees_concern('01', (select about_child from c)), false);
select pg_temp.ok('another admin does', pg_temp.sees_concern('02', (select about_child from c)), true);
select pg_temp.ok('the parent admin still sees the adult''s concern', pg_temp.sees_concern('01', (select about_adult from c)), true);
delete from public.guardianships where guardian_id = pg_temp.id('01');

-- The other parent, who handles no concerns, still sees none.
select pg_temp.ok('a parent who handles no concerns sees none', pg_temp.sees_concern('41', (select about_adult from c)), false);

-- Escalation skips the parent like it skips the person named.
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.ok('the Child Safety Officer step reaches nobody when the only officer is the parent',
  pg_temp.step((select about_child from c), 'child_safety_officer') = '', true);
select pg_temp.ok('the Complaints Manager step reaches the Complaints Manager',
  pg_temp.step((select about_child from c), 'complaints_manager') = '13', true);
select pg_temp.ok('a step naming the parent reaches nobody',
  pg_temp.step((select about_child from c), null, '42') = '', true);
select pg_temp.ok('the Admins step reaches the admins',
  pg_temp.step((select about_child from c), 'admins') = '01,02', true);
select pg_temp.ok('for a concern about an adult, the officer step reaches the parent officer',
  pg_temp.step((select about_adult from c), 'child_safety_officer') = '42', true);
select pg_temp.ok('has_concern_conflict: the child''s parent on a concern the child raised',
  public.has_concern_conflict((select by_child from c2), pg_temp.id('42')), true);
select pg_temp.ok('has_concern_conflict: someone else on it',
  public.has_concern_conflict((select by_child from c2), pg_temp.id('13')), false);
select pg_temp.ok('has_concern_conflict: nobody signed in',
  public.has_concern_conflict((select by_child from c2), null), false);

-- A second officer who isn't a parent sees the child's concerns.
select pg_temp.officers(array['42', '11'], array['13']);
select pg_temp.ok('a second officer who isn''t a parent sees the child''s concern', pg_temp.sees_concern('11', (select about_child from c)), true);
select pg_temp.ok('and the officer step reaches only them',
  pg_temp.step((select about_child from c), 'child_safety_officer') = '11', true);
select pg_temp.officers(array['42'], array['13']);

-- ---------------------------------------------------------------------------
-- Requests to read the child's messages
-- ---------------------------------------------------------------------------
-- The Complaints Manager asks to read Jordan's messages on the adult's
-- concern, which the parent officer can see.
select pg_temp.as_member('13');
create temp table r as select public.request_message_access((select about_adult from c), pg_temp.id('31'), 'other',
  public.club_today() - 30, public.club_today(), 'Need to see these messages') as id;
select pg_temp.as_member('42');
select pg_temp.ok('the parent officer doesn''t see a request to read their child''s messages',
  exists (select 1 from public.message_access_requests() q where q.id = (select id from r)), false);
select pg_temp.as_member('01');
select pg_temp.ok('an admin sees it', exists (select 1 from public.message_access_requests() q where q.id = (select id from r)), true);
select pg_temp.ok('and can decide it', coalesce((select q.can_decide from public.message_access_requests() q where q.id = (select id from r)), false), true);
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('01'), pg_temp.id('31'));
select pg_temp.ok('an admin who is the child''s parent doesn''t see it',
  exists (select 1 from public.message_access_requests() q where q.id = (select id from r)), false);
select pg_temp.as_member('02');
select pg_temp.ok('the other admin can still decide it', coalesce((select q.can_decide from public.message_access_requests() q where q.id = (select id from r)), false), true);
delete from public.guardianships where guardian_id = pg_temp.id('01');
select set_config('request.jwt.claim.sub', '', false);

-- ---------------------------------------------------------------------------
-- Wellbeing flags
-- ---------------------------------------------------------------------------
-- Logan (41) consents to Jordan's check-ins. Jordan is flagged on 3 days in
-- 7 (and today in the seed); Kai (32, adult, physio Finley 14) too.
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('31'), true, false);
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.check_in('31', 1, 2);
select pg_temp.check_in('31', 2, 1);
select pg_temp.check_in('32', 1, 2);
select pg_temp.check_in('32', 2, 2);
select pg_temp.check_in('32', 3, 1);

select pg_temp.ok('the officer who is the child''s parent doesn''t get the child''s flags', pg_temp.sees_flags('42', '31'), false);
select pg_temp.is('nor count them on their to-do', pg_temp.alerts('42'), 0);
select pg_temp.ok('the Complaints Manager gets them instead', pg_temp.sees_flags('13', '31'), true);
select pg_temp.is('and a to-do for them', pg_temp.alerts('13'), 1);
select pg_temp.ok('but not the adult''s, which go to their physio', pg_temp.sees_flags('13', '32'), false);
select pg_temp.ok('the physio still gets the adult''s', pg_temp.sees_flags('14', '32'), true);
select pg_temp.ok('admins don''t, while there''s a Complaints Manager', pg_temp.sees_flags('01', '31'), false);
select pg_temp.ok('the other parent gets no flags page', pg_temp.sees_flags('41', '31'), false);
select pg_temp.ok('the Complaints Manager''s to-do notification',
  exists (select 1 from public.member_todos(pg_temp.id('13')) t where t.todo_key like 'wellbeing-flags:%:1'), true);
select pg_temp.ok('the parent officer gets no flags notification',
  exists (select 1 from public.member_todos(pg_temp.id('42')) t where t.todo_key like 'wellbeing-flags:%'), false);
-- The Complaints Manager's look at the child's flags is in the child's record views.
delete from public.record_access_log;
select pg_temp.as_member('13');
select count(*) >= 0 from public.wellbeing_flags();
select pg_temp.is('the Complaints Manager''s look is logged',
  (select count(*) from public.record_access_log where subject_id = pg_temp.id('31') and viewer_id = pg_temp.id('13') and kind = 'check_ins'), 1);

-- With no consent, nobody gets the child's flags and the Complaints Manager
-- has no flags page at all.
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('31'), false, false);
select pg_temp.ok('without consent the Complaints Manager has no flags', pg_temp.alerts('13') is null, true);
select pg_temp.as_member('41');
select public.set_child_consent(pg_temp.id('31'), true, false);

-- A second officer who isn't the parent gets them, not the Complaints Manager.
select pg_temp.officers(array['42', '11'], array['13']);
select pg_temp.ok('a second officer gets the child''s flags', pg_temp.sees_flags('11', '31'), true);
select pg_temp.ok('and the Complaints Manager doesn''t', pg_temp.sees_flags('13', '31'), false);
select pg_temp.ok('and the parent officer still doesn''t', pg_temp.sees_flags('42', '31'), false);

-- The Complaints Manager is a parent too: admins with a check get them.
select pg_temp.officers(array['42'], array['13']);
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('13'), pg_temp.id('31'));
select pg_temp.ok('with both posts held by parents, the Complaints Manager doesn''t', pg_temp.sees_flags('13', '31'), false);
select pg_temp.ok('an admin with a check does', pg_temp.sees_flags('01', '31'), true);
select pg_temp.is('with a to-do', pg_temp.alerts('01'), 1);
select pg_temp.ok('an admin without a check doesn''t', pg_temp.sees_flags('02', '31'), false);
delete from public.guardianships where guardian_id = pg_temp.id('13');
-- Nobody holds the Complaints Manager post (and the officer post is filled,
-- so no admin acts in it): admins.
select pg_temp.officers(array['42'], array[]::text[]);
select pg_temp.ok('with no Complaints Manager, an admin with a check gets them', pg_temp.sees_flags('01', '31'), true);
-- An admin who is the parent is left out too.
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('01'), pg_temp.id('31'));
select pg_temp.ok('an admin who is the child''s parent doesn''t', pg_temp.sees_flags('01', '31'), false);
delete from public.guardianships where guardian_id = pg_temp.id('01');

-- An empty officer post: the admins acting in it, except the parent.
select pg_temp.officers(array[]::text[], array['13']);
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('01'), pg_temp.id('31'));
select pg_temp.ok('the acting admin who is the parent doesn''t get the child''s flags', pg_temp.sees_flags('01', '31'), false);
select pg_temp.ok('so the Complaints Manager does', pg_temp.sees_flags('13', '31'), true);
delete from public.guardianships where guardian_id = pg_temp.id('01');
select pg_temp.ok('an acting admin who isn''t the parent does', pg_temp.sees_flags('01', '31'), true);
select pg_temp.ok('and then the Complaints Manager doesn''t', pg_temp.sees_flags('13', '31'), false);
select pg_temp.officers(array['42'], array['13']);

-- A physio who is the child's parent, with Include under 18s ticked.
update public.club_settings set wellbeing_flags_include_under_18 = true where id;
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('14'), pg_temp.id('31'));
select pg_temp.ok('a physio who is the child''s parent doesn''t get the child''s flags', pg_temp.sees_flags('14', '31'), false);
select pg_temp.ok('the Complaints Manager does (the officer is a parent too)', pg_temp.sees_flags('13', '31'), true);
-- A physio who is an adult athlete's parent: no other physio, so the officer.
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.id('14'), pg_temp.id('32'));
select pg_temp.ok('a physio doesn''t get their own adult child''s flags', pg_temp.sees_flags('14', '32'), false);
select pg_temp.ok('they go to the officer, as when no physio looks after them', pg_temp.sees_flags('42', '32'), true);
delete from public.guardianships where guardian_id = pg_temp.id('14');
update public.club_settings set wellbeing_flags_include_under_18 = false where id;

-- Nothing else changed.
select pg_temp.ok('no concerns removed', (select count(*) from public.concerns) = (select concerns from counts_before) + 5, true);
select pg_temp.ok('parent links as they were', (select count(*) from public.guardianships) = (select links from counts_before), true);
