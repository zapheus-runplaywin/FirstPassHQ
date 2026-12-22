-- Tests for 20261222200000_report_gaps.sql (admin reports review, 22 December
-- 2026): people in a safeguarding post need a check in the counts and the
-- checks report whatever their role, the code of conduct report for each
-- season, and the month the club's season starts. Run on a fresh database with
-- the migrations and seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;

-- ---------------------------------------------------------------------------
-- Safeguarding posts
-- ---------------------------------------------------------------------------
-- Logan (41) is only a parent, so their role needs no check.
select pg_temp.as_member('01');
create temp table before_todos as select * from public.admin_safety_todos();
select pg_temp.ok('nobody in a post to start', (select count(*) = 0 from public.safeguarding_post_members()), true);

insert into public.safeguarding_post_holders (post, profile_id)
values ('child_safety_officer', pg_temp.id('41')), ('complaints_manager', pg_temp.id('41'));
update public.profiles set wwcc_number = null, wwcc_expires_on = null where id = pg_temp.id('41');
select pg_temp.ok('a parent in a post with no card is counted as missing, once for two posts',
  (select t.wwcc_missing = b.wwcc_missing + 1 and t.wwcc_people = b.wwcc_people + 1
   from public.admin_safety_todos() t, before_todos b), true);
select pg_temp.ok('and is listed with each post they hold',
  (select array_agg(post order by post) = array['child_safety_officer', 'complaints_manager']
   from public.safeguarding_post_members() where profile_id = pg_temp.id('41')), true);

update public.profiles set wwcc_number = '1234567', wwcc_expires_on = public.club_today() + 30,
  wwcc_validated_at = now(), wwcc_unit_linked_at = now() where id = pg_temp.id('41');
select pg_temp.ok('their card running out in 60 days is counted',
  (select t.wwcc_expiring = b.wwcc_expiring + 1 and t.wwcc_missing = b.wwcc_missing
   from public.admin_safety_todos() t, before_todos b), true);

-- An excused committee member needs a check again once they hold a post (SG-1).
select pg_temp.ok('the committee member is excused from a check',
  (select coalesce(wwcc_exempt_reason, '') <> '' from public.profiles where id = pg_temp.id('23')), true);
insert into public.safeguarding_post_holders (post, profile_id) values ('complaints_manager', pg_temp.id('23'));
select pg_temp.ok('an excused committee member in a post is counted',
  (select t.wwcc_people = b.wwcc_people + 2 from public.admin_safety_todos() t, before_todos b), true);

-- A Working With Children Check Officer with no other role reads the same people.
insert into public.safeguarding_post_holders (post, profile_id) values ('wwc_officer', pg_temp.id('41'));
select pg_temp.as_member('41');
select pg_temp.ok('Logan reads only the checks report',
  public.can_read_checks_report() and not public.can_read_reports(), true);
select pg_temp.ok('the officer''s checks report has the people in posts',
  (select count(*) = 1 from public.checks_report_members() where id = pg_temp.id('41')), true);
select pg_temp.ok('and still nobody who needs no check',
  (select count(*) = 0 from public.checks_report_members() m
   where public.roles_of(m.role, m.extra_roles) <@ array['athlete', 'guardian', 'guest']::public.app_role[]
     and m.id <> pg_temp.id('41')), true);
select pg_temp.ok('and who holds each post', (select count(*) = 4 from public.safeguarding_post_members()), true);

-- Nobody else reads who holds a post here.
select pg_temp.as_member('11');
select pg_temp.ok('a coach reads no post holders', (select count(*) = 0 from public.safeguarding_post_members()), true);
select pg_temp.as_member('31');
select pg_temp.ok('an athlete reads no post holders', (select count(*) = 0 from public.safeguarding_post_members()), true);
select pg_temp.ok('anon can''t ask', has_function_privilege('anon', 'public.safeguarding_post_members()', 'execute'), false);

-- The AI connector counts the same people.
select pg_temp.ok('the AI connector''s report needs a check from a parent in a post',
  (select public.agent_needs_check(p) from public.profiles p where p.id = pg_temp.id('41')), true);
select pg_temp.ok('but not from an athlete in none',
  (select public.agent_needs_check(p) from public.profiles p where p.id = pg_temp.id('32')), false);
select pg_temp.ok('an excuse doesn''t cover a post there either',
  (select public.agent_check_status(p, 60) = 'exempt' from public.profiles p where p.id = pg_temp.id('23')), false);

-- ---------------------------------------------------------------------------
-- The code of conduct report
-- ---------------------------------------------------------------------------
update public.teams set season = 2026 where true;
insert into public.safeguarding_settings (id) values (true) on conflict (id) do nothing;
update public.safeguarding_settings
set code_of_conduct_url = 'https://example.com/conduct', policy_version = '2026-1', conduct_each_season = true where id;
insert into public.conduct_acceptances (profile_id, season, accepted_by, accepted_by_name, accepted_as, policy_version, statement, accepted_at)
values
  (pg_temp.id('11'), 2025, pg_temp.id('11'), 'Casey Coach', 'self', '2025-1', 'I''ll follow it', '2025-06-01'),
  (pg_temp.id('31'), 2025, pg_temp.id('41'), 'Logan Parent', 'guardian', '2025-1', 'I''ll follow it', '2025-06-02'),
  (pg_temp.id('11'), 2026, pg_temp.id('11'), 'Casey Coach', 'self', '2026-1', 'I''ll follow it', '2026-06-01');

select pg_temp.as_member('01');
select pg_temp.ok('this season has everyone asked, as the code of conduct page does',
  (select count(*) from public.admin_conduct_report(2026)) = (select count(*) from public.admin_conduct_status()), true);
select pg_temp.ok('this season shows who accepted and which version',
  (select accepted_at is not null and policy_version = '2026-1' and not accepted_for_child
   from public.admin_conduct_report(2026) where profile_id = pg_temp.id('11')), true);
select pg_temp.ok('adults still to accept are there',
  (select count(*) = 1 from public.admin_conduct_report(2026) where profile_id = pg_temp.id('12') and accepted_at is null), true);
select pg_temp.ok('last season has only who accepted',
  (select count(*) = 2 and bool_and(accepted_at is not null) from public.admin_conduct_report(2025)), true);
select pg_temp.ok('a parent''s acceptance is marked as theirs',
  (select accepted_for_child and accepted_by_name = 'Logan Parent'
   from public.admin_conduct_report(2025) where profile_id = pg_temp.id('31')), true);
select pg_temp.ok('the seasons to choose from, newest first',
  (select array_agg(s) = array[2026, 2025] from public.admin_conduct_seasons() s), true);
select pg_temp.as_member('21');
select pg_temp.ok('the committee reads no code of conduct report',
  (select count(*) = 0 from public.admin_conduct_report(2026)) and (select count(*) = 0 from public.admin_conduct_seasons()), true);
select pg_temp.as_member('11');
select pg_temp.ok('nor does a coach',
  (select count(*) = 0 from public.admin_conduct_report(2026)) and (select count(*) = 0 from public.admin_conduct_seasons()), true);
select pg_temp.ok('anon can''t ask for the report', has_function_privilege('anon', 'public.admin_conduct_report(integer)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- The month the season starts
-- ---------------------------------------------------------------------------
select pg_temp.ok('the season starts in May unless an admin changes it', public.club_season_start_month() = 5, true);
select pg_temp.fails('a coach can''t change it', $$select public.admin_set_season_start_month(9)$$);
select pg_temp.as_member('21');
select pg_temp.fails('the committee can''t change it', $$select public.admin_set_season_start_month(9)$$);
select pg_temp.ok('but reads it', public.club_season_start_month() = 5, true);
select pg_temp.as_member('01');
select pg_temp.fails('month 13 is refused', $$select public.admin_set_season_start_month(13)$$);
select pg_temp.fails('month 0 is refused', $$select public.admin_set_season_start_month(0)$$);
select pg_temp.fails('no month is refused', $$select public.admin_set_season_start_month(null)$$);
select pg_temp.ok('a club that hasn''t picked a month says so', public.club_season_start_chosen(), false);
select pg_temp.ok('an admin changes it', public.admin_set_season_start_month(9) = 9, true);
select pg_temp.ok('and it is kept', public.club_season_start_month() = 9, true);
select pg_temp.ok('and the club has now chosen', public.club_season_start_chosen(), true);
select pg_temp.ok('choosing May counts too', public.admin_set_season_start_month(5) = 5 and public.club_season_start_chosen(), true);
select pg_temp.ok('anon can''t ask whether it is chosen', has_function_privilege('anon', 'public.club_season_start_chosen()', 'execute'), false);
select pg_temp.ok('anon can''t change it', has_function_privilege('anon', 'public.admin_set_season_start_month(integer)', 'execute'), false);
