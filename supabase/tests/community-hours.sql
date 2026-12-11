-- Tests for 20261211400000_community_hours.sql: the community hours tracker
-- (docs/specs/community-hours.md). Who sets the target and extra hours, who
-- logs hours and for whom, who approves them, and who can read what, for
-- every kind of member, both ways. Run on a fresh database with the
-- migrations and seed-members.sql loaded. Prints one line per check.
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
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.feature(p_on boolean) returns void language sql as
$$ update public.club_settings set features = features || jsonb_build_object('communityHours', p_on) where id $$;
-- The signed-in member's own row, or their child's, from the tabs' summary.
create or replace function pg_temp.mine(p_profile text, p_field text) returns numeric language sql as
$$ select (p ->> p_field)::numeric
   from jsonb_array_elements(public.community_hours_home() -> 'people') p
   where p ->> 'profile_id' = '00000000-0000-0000-0000-0000000000' || p_profile $$;
create or replace function pg_temp.entries(p_profile text) returns bigint language sql as
$$ select count(*) from public.community_hour_entries_of(('00000000-0000-0000-0000-0000000000' || p_profile)::uuid) $$;
create or replace function pg_temp.log(p_profile text, p_days_ago int, p_hours numeric, p_what text) returns text language sql as
$$ select format('select public.log_community_hours(%L, public.club_today() - %s, %s, %L)',
     '00000000-0000-0000-0000-0000000000' || p_profile, p_days_ago, p_hours, p_what) $$;
create temp table ids (name text primary key, id uuid);

insert into public.club_settings (id) values (true) on conflict do nothing;

-- Nothing can be read or written directly, and signed-out visitors call nothing.
select pg_temp.ok('members cannot read the logs directly', has_table_privilege('authenticated', 'public.community_hour_entries', 'select,insert,update,delete'), false);
select pg_temp.ok('members cannot read the targets directly', has_table_privilege('authenticated', 'public.community_hour_seasons', 'select,insert,update,delete'), false);
select pg_temp.ok('members cannot read extra hours directly', has_table_privilege('authenticated', 'public.community_hour_extras', 'select,insert,update,delete'), false);
select pg_temp.ok('signed-out visitors cannot log hours', has_function_privilege('anon', 'public.log_community_hours(uuid, date, numeric, text)', 'execute'), false);
select pg_temp.ok('signed-out visitors cannot read the summary', has_function_privilege('anon', 'public.community_hours_home()', 'execute'), false);
select pg_temp.ok('signed-out visitors cannot approve', has_function_privilege('anon', 'public.decide_community_hours(uuid, boolean, text)', 'execute'), false);
select pg_temp.ok('members cannot call the totals helper for anyone', has_function_privilege('authenticated', 'public.community_hours_totals(uuid, integer)', 'execute'), false);

-- Off until an admin turns it on.
select pg_temp.as_member('32');
select pg_temp.ok('off by default: an athlete has no summary', public.community_hours_home() is null, true);
select pg_temp.fails('off by default: an athlete cannot log hours', pg_temp.log('32', 1, 1, 'Helped at the junior clinic'));
select pg_temp.as_member('01');
select pg_temp.fails('off by default: an admin cannot set the target', $$select public.admin_set_community_hours_target(4, 'AUSTEAM')$$);
select pg_temp.ok('off by default: nothing to approve', (select count(*) from public.community_hours_to_approve()) = 0, true);
select pg_temp.ok('off by default: no athletes'' totals', (select count(*) from public.community_hours_progress()) = 0, true);

select pg_temp.feature(true);

-- The target and extra hours: admins only.
select pg_temp.as_member('32');
select pg_temp.ok('no target set yet', (public.community_hours_home() ->> 'target_set')::boolean, false);
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot set the target', $$select public.admin_set_community_hours_target(4, 'AUSTEAM')$$);
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot set the target', $$select public.admin_set_community_hours_target(4, 'AUSTEAM')$$);
select pg_temp.fails('a coach cannot set extra hours', $$select public.admin_set_extra_community_hours('00000000-0000-0000-0000-000000000032', 2)$$);
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot set their own extra hours', $$select public.admin_set_extra_community_hours('00000000-0000-0000-0000-000000000032', 0)$$);
select pg_temp.as_member('01');
select pg_temp.fails('a target that is not in half hours is refused', $$select public.admin_set_community_hours_target(4.3, 'AUSTEAM')$$);
select pg_temp.fails('a target below zero is refused', $$select public.admin_set_community_hours_target(-1, 'AUSTEAM')$$);
select pg_temp.fails('extra hours need a name', $$select public.admin_set_community_hours_target(4, '  ')$$);
select pg_temp.works('an admin sets the target', $$select public.admin_set_community_hours_target(4, ' AUSTEAM ')$$);
select pg_temp.ok('one row for the season', (select count(*) from public.community_hour_seasons where season = public.conduct_season() and target_hours = 4 and extra_label = 'AUSTEAM') = 1, true);
select pg_temp.works('an admin changes the target', $$select public.admin_set_community_hours_target(4, 'AUSTEAM')$$);
select pg_temp.ok('changing the target keeps one row', (select count(*) from public.community_hour_seasons) = 1, true);
select pg_temp.works('an admin gives an athlete extra hours', $$select public.admin_set_extra_community_hours('00000000-0000-0000-0000-000000000032', 2)$$);
select pg_temp.fails('extra hours are for athletes, not a coach', $$select public.admin_set_extra_community_hours('00000000-0000-0000-0000-000000000011', 2)$$);
select pg_temp.fails('an admin cannot set their own extra hours', $$select public.admin_set_extra_community_hours('00000000-0000-0000-0000-000000000001', 2)$$);
select pg_temp.fails('extra hours not in half hours are refused', $$select public.admin_set_extra_community_hours('00000000-0000-0000-0000-000000000032', 1.25)$$);

-- A new season keeps the last target until an admin changes it; an earlier one has none.
select pg_temp.ok('next season uses the latest target', (select target_hours = 4 and is_set from public.community_hours_target(public.conduct_season() + 1)), true);
select pg_temp.ok('a season before any target has none', (select target_hours = 0 and not is_set from public.community_hours_target(public.conduct_season() - 1)), true);

-- What each athlete is aiming for.
select pg_temp.as_member('32');
select pg_temp.ok('adult athlete: target 4', pg_temp.mine('32', 'target_hours') = 4, true);
select pg_temp.ok('adult athlete: 2 extra hours', pg_temp.mine('32', 'extra_hours') = 2, true);
select pg_temp.ok('adult athlete: the label is the club''s', public.community_hours_home() ->> 'extra_label' = 'AUSTEAM', true);
select pg_temp.ok('adult athlete sees only themselves', jsonb_array_length(public.community_hours_home() -> 'people') = 1, true);
select pg_temp.as_member('31');
select pg_temp.ok('athlete under 18: target 4, no extra', pg_temp.mine('31', 'target_hours') = 4 and pg_temp.mine('31', 'extra_hours') = 0, true);
select pg_temp.as_member('41');
select pg_temp.ok('parent sees their child, not themselves', jsonb_array_length(public.community_hours_home() -> 'people') = 1 and pg_temp.mine('31', 'target_hours') = 4, true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach has no target of their own', jsonb_array_length(public.community_hours_home() -> 'people') = 0, true);

-- Logging: the athlete, or a verified parent for a child under 18.
select pg_temp.as_member('32');
select pg_temp.works('adult athlete logs their own hours', pg_temp.log('32', 1, 1.5, 'Helped at the junior clinic, club courts'));
select pg_temp.fails('a day in the future is refused', pg_temp.log('32', -1, 1, 'Helped at the junior clinic'));
select pg_temp.fails('more than a year back is refused', pg_temp.log('32', 400, 1, 'Helped at the junior clinic'));
select pg_temp.fails('hours not in half hours are refused', pg_temp.log('32', 1, 0.3, 'Helped at the junior clinic'));
select pg_temp.fails('more than 24 hours is refused', pg_temp.log('32', 1, 24.5, 'Helped at the junior clinic'));
select pg_temp.fails('what they did is needed', pg_temp.log('32', 1, 1, ' x '));
select pg_temp.fails('an athlete cannot log for another athlete', pg_temp.log('31', 1, 1, 'Helped at the junior clinic'));
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot log for their athlete', pg_temp.log('32', 1, 1, 'Helped at the junior clinic'));
select pg_temp.fails('a coach has no hours of their own to log', pg_temp.log('11', 1, 1, 'Helped at the junior clinic'));
select pg_temp.as_member('01');
select pg_temp.fails('an admin cannot log for an athlete', pg_temp.log('32', 1, 1, 'Helped at the junior clinic'));
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot log for an athlete', pg_temp.log('32', 1, 1, 'Helped at the junior clinic'));
select pg_temp.as_member('41');
select pg_temp.works('a verified parent logs for their child', pg_temp.log('31', 2, 2, 'Ground clean-up at the club'));
select pg_temp.fails('a parent cannot log for someone else''s child', pg_temp.log('32', 1, 1, 'Helped at the junior clinic'));
reset request.jwt.claim.sub;
update public.profiles set verified_at = null where id = '00000000-0000-0000-0000-000000000041';
select pg_temp.as_member('41');
select pg_temp.fails('an unverified parent cannot log for the child', pg_temp.log('31', 2, 2, 'Ground clean-up at the club'));
select pg_temp.ok('an unverified parent cannot read the child''s logs', pg_temp.entries('31') = 0, true);
select pg_temp.ok('an unverified parent has no child in their summary', jsonb_array_length(public.community_hours_home() -> 'people') = 0, true);
reset request.jwt.claim.sub;
update public.profiles set verified_at = now() where id = '00000000-0000-0000-0000-000000000041';
select pg_temp.as_member('31');
select pg_temp.works('an athlete under 18 logs their own hours', pg_temp.log('31', 3, 1, 'Scored at the primary school carnival'));
insert into ids select 'kai', id from public.community_hour_entries where profile_id = '00000000-0000-0000-0000-000000000032';
insert into ids select 'jordan_parent', id from public.community_hour_entries where profile_id = '00000000-0000-0000-0000-000000000031' and logged_by = '00000000-0000-0000-0000-000000000041';
insert into ids select 'jordan_own', id from public.community_hour_entries where profile_id = '00000000-0000-0000-0000-000000000031' and logged_by = '00000000-0000-0000-0000-000000000031';
select pg_temp.ok('three logs, all waiting, in this season', (select count(*) from public.community_hour_entries where status = 'pending' and season = public.conduct_season()) = 3, true);

-- Who reads what the hours were for.
select pg_temp.as_member('32');
select pg_temp.ok('adult athlete reads their own log', pg_temp.entries('32') = 1, true);
select pg_temp.ok('adult athlete: 1.5 hours waiting, none approved', pg_temp.mine('32', 'pending_hours') = 1.5 and pg_temp.mine('32', 'approved_hours') = 0, true);
select pg_temp.ok('an athlete cannot read a teammate''s logs', pg_temp.entries('31') = 0, true);
select pg_temp.as_member('31');
select pg_temp.ok('athlete under 18 reads both their logs', pg_temp.entries('31') = 2, true);
select pg_temp.ok('the parent''s log names the parent', (select logged_by_name from public.community_hour_entries_of('00000000-0000-0000-0000-000000000031') where id = (select id from ids where name = 'jordan_parent')) = 'Logan Parent', true);
select pg_temp.ok('their own log names nobody else', (select logged_by_name from public.community_hour_entries_of('00000000-0000-0000-0000-000000000031') where id = (select id from ids where name = 'jordan_own')) is null, true);
select pg_temp.as_member('41');
select pg_temp.ok('a parent reads their child''s logs', pg_temp.entries('31') = 2, true);
select pg_temp.ok('a parent cannot read another athlete''s logs', pg_temp.entries('32') = 0, true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach cannot read what an athlete''s hours were for', pg_temp.entries('32') = 0 and pg_temp.entries('31') = 0, true);
select pg_temp.as_member('13');
select pg_temp.ok('a manager cannot read what an athlete''s hours were for', pg_temp.entries('32') = 0, true);
select pg_temp.as_member('14');
select pg_temp.ok('a physio cannot read an athlete''s logs', pg_temp.entries('32') = 0, true);
select pg_temp.as_member('22');
select pg_temp.ok('the committee reads an athlete''s logs', pg_temp.entries('32') = 1 and pg_temp.entries('31') = 2, true);
select pg_temp.as_member('01');
select pg_temp.ok('an admin reads an athlete''s logs', pg_temp.entries('32') = 1, true);
select pg_temp.as_member('21');
select pg_temp.ok('a committee member whose check expired reads none', pg_temp.entries('32') = 0, true);

-- Totals: every athlete for the committee and admins, their own athletes for coaches and managers.
select pg_temp.as_member('22');
select pg_temp.ok('the committee sees every athlete''s totals', (select count(*) from public.community_hours_progress()) = 2, true);
select pg_temp.ok('the totals count hours waiting', (select pending_hours = 3 and approved_hours = 0 and is_child from public.community_hours_progress() where profile_id = '00000000-0000-0000-0000-000000000031'), true);
select pg_temp.ok('the totals show extra hours', (select extra_hours = 2 and target_hours = 4 and not is_child from public.community_hours_progress() where profile_id = '00000000-0000-0000-0000-000000000032'), true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach sees their own athletes'' totals', (select count(*) from public.community_hours_progress()) = 2, true);
select pg_temp.ok('a coach is told they see athletes', (public.community_hours_home() ->> 'sees_athletes')::boolean, true);
select pg_temp.as_member('13');
select pg_temp.ok('a manager sees their own athletes'' totals', (select count(*) from public.community_hours_progress()) = 2, true);
select pg_temp.as_member('12');
select pg_temp.ok('a coach whose check lapsed sees no totals', (select count(*) from public.community_hours_progress()) = 0, true);
select pg_temp.as_member('14');
select pg_temp.ok('a physio sees no totals', (select count(*) from public.community_hours_progress()) = 0, true);
select pg_temp.ok('a physio is not told they see athletes', (public.community_hours_home() ->> 'sees_athletes')::boolean, false);
select pg_temp.as_member('32');
select pg_temp.ok('an athlete sees nobody else''s totals', (select count(*) from public.community_hours_progress()) = 0, true);
select pg_temp.as_member('41');
select pg_temp.ok('a parent sees no totals list', (select count(*) from public.community_hours_progress()) = 0, true);
select pg_temp.as_member('21');
select pg_temp.ok('a committee member whose check expired sees no totals', (select count(*) from public.community_hours_progress()) = 0, true);
-- An athlete in a squad the coach and manager aren't in.
reset request.jwt.claim.sub;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-000000000051', 'athlete.other@example.test', now());
update public.profiles set status = 'approved', full_name = 'Nico Other', role = 'athlete',
  date_of_birth = public.club_today() - interval '22 years', verified_at = now()
  where id = '00000000-0000-0000-0000-000000000051';
insert into public.teams (id, name, kind, sort_order) values ('00000000-0000-0000-0000-0000000000c1', 'Other Squad', 'squad', 9);
insert into public.team_members (team_id, profile_id, team_role) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-000000000051', 'athlete');
select pg_temp.as_member('22');
select pg_temp.ok('the committee sees the athlete in another squad', (select groups from public.community_hours_progress() where profile_id = '00000000-0000-0000-0000-000000000051') = 'Other Squad', true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach sees only athletes they coach', (select count(*) from public.community_hours_progress()) = 2 and (select count(*) from public.community_hours_progress() where profile_id = '00000000-0000-0000-0000-000000000051') = 0, true);
select pg_temp.as_member('13');
select pg_temp.ok('a manager sees only athletes they manage', (select count(*) from public.community_hours_progress() where profile_id = '00000000-0000-0000-0000-000000000051') = 0, true);

-- Approving: the committee and admins, never their own, their child's or ones they logged.
select pg_temp.as_member('22');
select pg_temp.ok('the committee has three logs to approve', (select count(*) from public.community_hours_to_approve()) = 3 and (public.community_hours_home() ->> 'to_approve')::int = 3, true);
select pg_temp.ok('the list marks the child', (select bool_and(is_child) from public.community_hours_to_approve() where profile_id = '00000000-0000-0000-0000-000000000031'), true);
select pg_temp.as_member('01');
select pg_temp.ok('an admin has three logs to approve', (select count(*) from public.community_hours_to_approve()) = 3, true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach has nothing to approve', (select count(*) from public.community_hours_to_approve()) = 0 and (public.community_hours_home() ->> 'to_approve')::int = 0, true);
select pg_temp.fails('a coach cannot approve', format('select public.decide_community_hours(%L, true)', (select id from ids where name = 'kai')));
select pg_temp.as_member('13');
select pg_temp.fails('a manager cannot approve', format('select public.decide_community_hours(%L, true)', (select id from ids where name = 'kai')));
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot approve their own hours', format('select public.decide_community_hours(%L, true)', (select id from ids where name = 'kai')));
select pg_temp.as_member('41');
select pg_temp.fails('a parent cannot approve their child''s hours', format('select public.decide_community_hours(%L, true)', (select id from ids where name = 'jordan_own')));
select pg_temp.as_member('21');
select pg_temp.fails('a committee member whose check expired cannot approve', format('select public.decide_community_hours(%L, true)', (select id from ids where name = 'kai')));
-- A committee member who is also Jordan's guardian.
reset request.jwt.claim.sub;
insert into public.guardianships (guardian_id, athlete_id) values ('00000000-0000-0000-0000-000000000023', '00000000-0000-0000-0000-000000000031');
select pg_temp.as_member('23');
select pg_temp.ok('a committee member does not get their own child''s logs to approve', (select count(*) from public.community_hours_to_approve()) = 1, true);
select pg_temp.fails('a committee member cannot approve their own child''s hours', format('select public.decide_community_hours(%L, true)', (select id from ids where name = 'jordan_own')));
reset request.jwt.claim.sub;
delete from public.guardianships where guardian_id = '00000000-0000-0000-0000-000000000023';
-- An admin who is also an athlete.
update public.profiles set extra_roles = '{athlete}' where id = '00000000-0000-0000-0000-000000000002';
select pg_temp.as_member('02');
select pg_temp.works('an admin who is an athlete logs their own hours', pg_temp.log('02', 1, 1, 'Canteen at the association carnival'));
insert into ids select 'blair', id from public.community_hour_entries where profile_id = '00000000-0000-0000-0000-000000000002';
select pg_temp.ok('their own log is not in their list to approve', (select count(*) from public.community_hours_to_approve() where profile_id = '00000000-0000-0000-0000-000000000002') = 0, true);
select pg_temp.fails('an admin cannot approve their own hours', format('select public.decide_community_hours(%L, true)', (select id from ids where name = 'blair')));
select pg_temp.as_member('01');
select pg_temp.works('another admin approves them', format('select public.decide_community_hours(%L, true)', (select id from ids where name = 'blair')));

select pg_temp.as_member('22');
select pg_temp.works('the committee approves the adult athlete''s hours', format('select public.decide_community_hours(%L, true, %L)', (select id from ids where name = 'kai'), 'ignored'));
select pg_temp.ok('approved, by whom and when, with no note', (select status = 'approved' and decided_by = '00000000-0000-0000-0000-000000000022' and decided_at is not null and decision_note is null from public.community_hour_entries where id = (select id from ids where name = 'kai')), true);
select pg_temp.fails('approved hours cannot be decided again', format('select public.decide_community_hours(%L, false, %L)', (select id from ids where name = 'kai'), 'Changed my mind'));
select pg_temp.fails('sending back needs a reason', format('select public.decide_community_hours(%L, false)', (select id from ids where name = 'jordan_own')));
select pg_temp.works('the committee sends the child''s log back with a reason', format('select public.decide_community_hours(%L, false, %L)', (select id from ids where name = 'jordan_own'), 'Which school was it?'));
select pg_temp.ok('one log left to approve', (select count(*) from public.community_hours_to_approve()) = 1, true);
select pg_temp.as_member('32');
select pg_temp.ok('adult athlete: 1.5 hours approved, none waiting', pg_temp.mine('32', 'approved_hours') = 1.5 and pg_temp.mine('32', 'pending_hours') = 0, true);
select pg_temp.ok('an approved log cannot be changed, and says who approved it', (select not can_change and decided_by_name = 'Harper Committee' from public.community_hour_entries_of('00000000-0000-0000-0000-000000000032')), true);
select pg_temp.fails('an athlete cannot change approved hours', format('select public.change_community_hours(%L, public.club_today(), 9, %L)', (select id from ids where name = 'kai'), 'Much more than that'));
select pg_temp.fails('an athlete cannot withdraw approved hours', format('select public.withdraw_community_hours(%L)', (select id from ids where name = 'kai')));
select pg_temp.fails('an athlete cannot change a teammate''s log', format('select public.change_community_hours(%L, public.club_today(), 1, %L)', (select id from ids where name = 'jordan_own'), 'Not mine'));

-- To-dos: the committee's logs to approve, and a log sent back, for the child and the parent.
select pg_temp.ok('the committee has a to-do to approve one log', (select title from public.member_todos('00000000-0000-0000-0000-000000000022') where todo_key like 'community-hours-approve:%') = 'Approve 1 log of community hours', true);
select pg_temp.ok('a coach has no community hours to-do', (select count(*) from public.member_todos('00000000-0000-0000-0000-000000000011') where todo_key like 'community-hours%') = 0, true);
select pg_temp.ok('the child has a to-do for the log sent back', (select title || ' / ' || href from public.member_todos('00000000-0000-0000-0000-000000000031') where todo_key like 'community-hours-returned:%') = 'Fix your community hours / /community-hours/person?profile=00000000-0000-0000-0000-000000000031', true);
select pg_temp.ok('the parent has a to-do naming the child', (select title from public.member_todos('00000000-0000-0000-0000-000000000041') where todo_key like 'community-hours-returned:%') = 'Fix Jordan Junior’s community hours', true);
select pg_temp.ok('the to-do never carries the reason', (select count(*) from public.member_todos('00000000-0000-0000-0000-000000000031') where title like '%school%' or detail like '%school%') = 0, true);
select pg_temp.ok('the adult athlete has no community hours to-do', (select count(*) from public.member_todos('00000000-0000-0000-0000-000000000032') where todo_key like 'community-hours%') = 0, true);

-- A log sent back: the reason shows, and changing it sends it to the committee again.
select pg_temp.as_member('31');
select pg_temp.ok('the child reads why it was sent back and can change it', (select status = 'returned' and decision_note = 'Which school was it?' and can_change from public.community_hour_entries_of('00000000-0000-0000-0000-000000000031') where id = (select id from ids where name = 'jordan_own')), true);
select pg_temp.ok('the child''s summary counts one sent back', pg_temp.mine('31', 'returned_count') = 1, true);
select pg_temp.works('the child changes it', format('select public.change_community_hours(%L, public.club_today() - 3, 1.5, %L)', (select id from ids where name = 'jordan_own'), 'Scored at the Sample Primary School carnival'));
select pg_temp.ok('it waits for the committee again, the old answer cleared', (select status = 'pending' and hours = 1.5 and decided_by is null and decision_note is null from public.community_hour_entries where id = (select id from ids where name = 'jordan_own')), true);
select pg_temp.ok('the to-do for it has gone', (select count(*) from public.member_todos('00000000-0000-0000-0000-000000000031') where todo_key like 'community-hours-returned:%') = 0, true);
select pg_temp.as_member('41');
select pg_temp.works('the parent withdraws the log they made', format('select public.withdraw_community_hours(%L)', (select id from ids where name = 'jordan_parent')));
select pg_temp.ok('a withdrawn log is kept', (select status = 'withdrawn' from public.community_hour_entries where id = (select id from ids where name = 'jordan_parent')), true);
select pg_temp.ok('a withdrawn log no longer shows or counts', pg_temp.entries('31') = 1 and pg_temp.mine('31', 'pending_hours') = 1.5, true);
select pg_temp.fails('a withdrawn log cannot be withdrawn again', format('select public.withdraw_community_hours(%L)', (select id from ids where name = 'jordan_parent')));
select pg_temp.as_member('22');
select pg_temp.fails('a withdrawn log cannot be approved', format('select public.decide_community_hours(%L, true)', (select id from ids where name = 'jordan_parent')));

-- Pilot teams only: members outside the pilot see it as off; the committee and admins keep it.
select pg_temp.as_member('01');
select pg_temp.works('an admin pilots it with Sample Team', $$select public.admin_set_pilot('{communityHours}', '{00000000-0000-0000-0000-0000000000a2}')$$);
select pg_temp.as_member('31');
select pg_temp.ok('pilot: an athlete in the pilot team keeps it', public.community_hours_home() is not null, true);
select pg_temp.as_member('32');
select pg_temp.ok('pilot: an athlete outside it sees it as off', public.community_hours_home() is null and pg_temp.entries('32') = 0, true);
select pg_temp.fails('pilot: an athlete outside it cannot log', pg_temp.log('32', 1, 1, 'Helped at the junior clinic'));
select pg_temp.as_member('22');
select pg_temp.ok('pilot: the committee keeps it', public.community_hours_home() is not null, true);
select pg_temp.as_member('01');
select pg_temp.works('an admin ends the pilot', $$select public.admin_set_pilot('{}', '{}')$$);

-- A parent's access ends when the child turns 18.
reset request.jwt.claim.sub;
update public.profiles set date_of_birth = public.club_today() - interval '18 years 1 day', under_17 = false where id = '00000000-0000-0000-0000-000000000031';
select pg_temp.as_member('41');
select pg_temp.ok('at 18 the parent no longer reads the logs', pg_temp.entries('31') = 0, true);
select pg_temp.fails('at 18 the parent no longer logs for them', pg_temp.log('31', 1, 1, 'Helped at the junior clinic'));
select pg_temp.as_member('31');
select pg_temp.ok('at 18 the athlete still reads their own', pg_temp.entries('31') = 1, true);

-- Turning the feature off pauses it and keeps everything.
select pg_temp.feature(false);
select pg_temp.as_member('32');
select pg_temp.ok('off again: no summary', public.community_hours_home() is null, true);
select pg_temp.ok('off again: no logs shown', pg_temp.entries('32') = 0, true);
select pg_temp.ok('off again: no to-dos', (select count(*) from public.member_todos('00000000-0000-0000-0000-000000000022') where todo_key like 'community-hours%') = 0, true);
select pg_temp.ok('off again: every log, target and extra hour is kept', (select count(*) from public.community_hour_entries) = 4 and (select count(*) from public.community_hour_seasons) = 1 and (select count(*) from public.community_hour_extras) = 1, true);
