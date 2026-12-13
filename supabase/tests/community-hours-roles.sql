-- Tests for 20261213500000_community_hours_roles.sql: an admin chooses who
-- community hours apply to, athletes, coaches and/or managers
-- (docs/specs/community-hours.md, CH-22). Who may choose and who is refused,
-- that athletes only is the default and nothing changes until an admin
-- chooses, that a chosen role gets everything an athlete has, and that
-- taking a role off keeps every log. Run on a fresh database with the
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
create or replace function pg_temp.pid(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.roles(p_roles text) returns text language sql as
$$ select format('select public.admin_set_community_hours_roles(%L::text[])', p_roles) $$;
create or replace function pg_temp.log(p_profile text, p_hours numeric) returns text language sql as
$$ select format('select public.log_community_hours(%L, public.club_today() - 1, %s, %L)', pg_temp.pid(p_profile), p_hours, 'Scored at the junior carnival') $$;
-- The signed-in member's own people on the tabs' summary.
create or replace function pg_temp.has_own(p_profile text) returns boolean language sql as
$$ select exists (select 1 from jsonb_array_elements(public.community_hours_home() -> 'people') p where (p ->> 'profile_id')::uuid = pg_temp.pid(p_profile)) $$;
create or replace function pg_temp.listed(p_profile text) returns boolean language sql as
$$ select exists (select 1 from public.community_hours_progress() where profile_id = pg_temp.pid(p_profile)) $$;
create or replace function pg_temp.saved() returns text[] language sql security definer as
$$ select community_hours_roles from public.club_settings limit 1 $$;
create or replace function pg_temp.rows(p_profile text) returns bigint language sql security definer as
$$ select count(*) from public.community_hour_entries where profile_id = pg_temp.pid(p_profile) $$;
create or replace function pg_temp.pending_of(p_profile text) returns uuid language sql security definer as
$$ select id from public.community_hour_entries where profile_id = pg_temp.pid(p_profile) and status = 'pending' order by created_at desc, id limit 1 $$;

insert into public.club_settings (id) values (true) on conflict do nothing;

select pg_temp.ok('signed-out visitors cannot choose who community hours apply to', has_function_privilege('anon', 'public.admin_set_community_hours_roles(text[])', 'execute'), false);
select pg_temp.ok('members cannot call the role check directly', has_function_privilege('authenticated', 'public.community_hours_member(uuid)', 'execute'), false);
select pg_temp.ok('athletes only by default', pg_temp.saved() = '{athlete}'::text[], true);

-- Off by default: nobody chooses.
select pg_temp.as_member('01');
select pg_temp.fails('off by default: an admin cannot choose who they apply to', pg_temp.roles('{athlete,coach}'));
reset request.jwt.claim.sub;
select pg_temp.feature(true);
select pg_temp.as_member('01');
select pg_temp.works('an admin sets the target', $$select public.admin_set_community_hours_target(4, 'AUSTEAM')$$);
select pg_temp.ok('the tabs say athletes only', public.community_hours_home() -> 'applies_to' = '["athlete"]'::jsonb, true);

-- Nothing changes for coaches and managers until an admin chooses.
select pg_temp.as_member('11');
select pg_temp.fails('by default a coach cannot log hours', pg_temp.log('11', 2));
select pg_temp.ok('by default a coach has no hours of their own', pg_temp.has_own('11'), false);
select pg_temp.as_member('13');
select pg_temp.fails('by default a manager cannot log hours', pg_temp.log('13', 2));
select pg_temp.as_member('32');
select pg_temp.works('an athlete logs hours', pg_temp.log('32', 2));
select pg_temp.as_member('01');
select pg_temp.ok('by default the admin''s list has no coach', pg_temp.listed('11'), false);
select pg_temp.ok('by default the admin''s list has the athlete', pg_temp.listed('32'), true);
select pg_temp.fails('by default extra hours are not for a coach', format('select public.admin_set_extra_community_hours(%L, 2)', pg_temp.pid('11')));

-- Only an admin chooses.
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot choose who they apply to', pg_temp.roles('{athlete,coach}'));
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot choose who they apply to', pg_temp.roles('{athlete,coach}'));
select pg_temp.as_member('13');
select pg_temp.fails('a manager cannot choose who they apply to', pg_temp.roles('{athlete,manager}'));
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot choose who they apply to', pg_temp.roles('{coach}'));
select pg_temp.as_member('41');
select pg_temp.fails('a parent cannot choose who they apply to', pg_temp.roles('{coach}'));
select pg_temp.as_member('01');
select pg_temp.fails('choosing nobody is refused', pg_temp.roles('{}'));
select pg_temp.fails('physios cannot be chosen', pg_temp.roles('{athlete,physio}'));
select pg_temp.fails('parents cannot be chosen', pg_temp.roles('{guardian}'));
select pg_temp.ok('the refusals saved nothing', pg_temp.saved() = '{athlete}'::text[], true);

-- Athletes and coaches.
select pg_temp.works('an admin chooses athletes and coaches', pg_temp.roles('{coach,athlete,coach}'));
select pg_temp.ok('saved once each, athletes first', pg_temp.saved() = '{athlete,coach}'::text[], true);
select pg_temp.ok('the tabs say athletes and coaches', public.community_hours_home() -> 'applies_to' = '["athlete", "coach"]'::jsonb, true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach has their own hours', pg_temp.has_own('11'), true);
select pg_temp.works('a coach logs their own hours', pg_temp.log('11', 3));
select pg_temp.fails('a coach cannot log for another coach', pg_temp.log('12', 3));
select pg_temp.fails('a coach cannot log for their athlete', pg_temp.log('32', 3));
select pg_temp.ok('a coach still sees their athletes'' totals', pg_temp.listed('32'), true);
select pg_temp.ok('a coach does not see another coach''s totals', pg_temp.listed('12'), false);
select pg_temp.fails('a coach cannot approve their own hours', format('select public.decide_community_hours(%L, true)', pg_temp.pending_of('11')));
select pg_temp.as_member('13');
select pg_temp.fails('a manager still cannot log hours', pg_temp.log('13', 2));
select pg_temp.ok('a manager has no hours of their own', pg_temp.has_own('13'), false);
select pg_temp.as_member('14');
select pg_temp.fails('a physio cannot log hours', pg_temp.log('14', 2));
select pg_temp.as_member('01');
select pg_temp.ok('the admin''s list has the coach', pg_temp.listed('11'), true);
select pg_temp.ok('the admin''s list names the coach''s teams as coach',
  (select groups from public.community_hours_progress() where profile_id = pg_temp.pid('11')) like '%(coach)%', true);
select pg_temp.ok('the admin''s list still has the athlete', pg_temp.listed('32'), true);
select pg_temp.ok('the admin''s list has no manager', pg_temp.listed('13'), false);
select pg_temp.works('an admin approves the coach''s hours', format('select public.decide_community_hours(%L, true)', pg_temp.pending_of('11')));
select pg_temp.ok('the coach''s hours count',
  (select approved_hours from public.community_hours_progress() where profile_id = pg_temp.pid('11')) = 3, true);
select pg_temp.works('an admin gives a coach extra hours', format('select public.admin_set_extra_community_hours(%L, 2)', pg_temp.pid('11')));
select pg_temp.fails('extra hours are still not for a manager', format('select public.admin_set_extra_community_hours(%L, 2)', pg_temp.pid('13')));
select pg_temp.works('an admin adjusts a coach''s hours', format('select public.admin_adjust_community_hours(%L, 1, %L)', pg_temp.pid('11'), 'Pre-season clinic'));
select pg_temp.fails('an admin cannot adjust a manager''s hours', format('select public.admin_adjust_community_hours(%L, 1, %L)', pg_temp.pid('13'), 'Pre-season clinic'));
select pg_temp.ok('a coach short of their target is counted for the reminder', (public.community_hours_reminder() ->> 'athletes')::int >= 2, true);
select pg_temp.works('an admin sends the reminder', $$select public.admin_send_community_hours_reminder(7)$$);
select pg_temp.ok('the coach has the reminder to-do',
  exists (select 1 from public.member_todos(pg_temp.pid('11')) where todo_key like 'community-hours-reminder:%'), true);
select pg_temp.ok('the manager has no reminder to-do',
  exists (select 1 from public.member_todos(pg_temp.pid('13')) where todo_key like 'community-hours-reminder:%'), false);
select pg_temp.as_member('22');
select pg_temp.ok('the committee''s list has the coach', pg_temp.listed('11'), true);

-- Coaches and managers, not athletes.
select pg_temp.as_member('01');
select pg_temp.works('an admin chooses coaches and managers', pg_temp.roles('{manager,coach}'));
select pg_temp.as_member('13');
select pg_temp.works('a manager logs their own hours', pg_temp.log('13', 2));
select pg_temp.ok('a manager sees no athletes'' totals while athletes are not chosen', (public.community_hours_home() ->> 'sees_athletes')::boolean, false);
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot log hours while athletes are not chosen', pg_temp.log('32', 1));
select pg_temp.ok('an athlete has no hours of their own while athletes are not chosen', pg_temp.has_own('32'), false);
select pg_temp.as_member('41');
select pg_temp.fails('a parent cannot log for their child while athletes are not chosen', pg_temp.log('31', 1));
select pg_temp.as_member('01');
select pg_temp.ok('the admin''s list has no athlete', pg_temp.listed('32'), false);
select pg_temp.ok('the admin''s list has the manager', pg_temp.listed('13'), true);
select pg_temp.ok('the athlete''s log is kept', pg_temp.rows('32') = 1, true);

-- Back to athletes only: the coach's and manager's hours are kept.
select pg_temp.works('an admin goes back to athletes only', pg_temp.roles('{athlete}'));
select pg_temp.as_member('11');
select pg_temp.fails('the coach can no longer log hours', pg_temp.log('11', 1));
select pg_temp.ok('the coach has no hours of their own now', pg_temp.has_own('11'), false);
select pg_temp.as_member('01');
select pg_temp.ok('the coach''s log is kept', pg_temp.rows('11') = 1, true);
select pg_temp.ok('the manager''s log is kept', pg_temp.rows('13') = 1, true);
select pg_temp.ok('the admin''s list has the athlete again', pg_temp.listed('32'), true);
select pg_temp.ok('the admin''s list has no coach again', pg_temp.listed('11'), false);

-- Off again: nobody chooses, and the choice is kept.
reset request.jwt.claim.sub;
select pg_temp.works('an admin chooses athletes and coaches', $$select 1$$);
select pg_temp.feature(false);
select pg_temp.as_member('01');
select pg_temp.fails('off again: an admin cannot choose who they apply to', pg_temp.roles('{athlete,coach}'));
select pg_temp.ok('off again: the choice is kept', pg_temp.saved() = '{athlete}'::text[], true);
