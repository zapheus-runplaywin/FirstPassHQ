-- Tests for 20261212600000_community_hour_adjustments.sql: an admin adjusts
-- an athlete's completed community hours by hand, with a reason
-- (docs/specs/community-hours.md, CH-21). Who adjusts and removes and who is
-- refused, how it counts, and who reads it, for every kind of member, both
-- ways. Run on a fresh database with the migrations and seed-members.sql
-- loaded. Prints one line per check.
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

create or replace function pg_temp.log(p_profile text, p_hours numeric) returns text language sql as
$$ select format('select public.log_community_hours(%L, public.club_today() - 1, %s, %L)', pg_temp.pid(p_profile), p_hours, 'Helped at the junior clinic') $$;
create or replace function pg_temp.adjust(p_profile text, p_hours numeric, p_reason text) returns text language sql as
$$ select format('select public.admin_adjust_community_hours(%L, %s, %L)', pg_temp.pid(p_profile), p_hours, p_reason) $$;
-- The approved hours the signed-in member sees for one of their own people, and for any athlete on the committee's list.
create or replace function pg_temp.mine(p_profile text) returns numeric language sql as
$$ select (p ->> 'approved_hours')::numeric from jsonb_array_elements(public.community_hours_home() -> 'people') p where (p ->> 'profile_id')::uuid = pg_temp.pid(p_profile) $$;
create or replace function pg_temp.listed(p_profile text) returns numeric language sql as
$$ select approved_hours from public.community_hours_progress() where profile_id = pg_temp.pid(p_profile) $$;
create or replace function pg_temp.seen(p_profile text) returns bigint language sql as
$$ select count(*) from public.community_hour_adjustments_of(pg_temp.pid(p_profile)) $$;
create or replace function pg_temp.rows() returns bigint language sql security definer as
$$ select count(*) from public.community_hour_adjustments $$;
create or replace function pg_temp.newest(p_profile text) returns uuid language sql security definer as
$$ select id from public.community_hour_adjustments where profile_id = pg_temp.pid(p_profile) and removed_at is null order by created_at desc, id limit 1 $$;

insert into public.club_settings (id) values (true) on conflict do nothing;

select pg_temp.ok('signed-out visitors cannot adjust hours', has_function_privilege('anon', 'public.admin_adjust_community_hours(uuid, numeric, text)', 'execute'), false);
select pg_temp.ok('signed-out visitors cannot remove an adjustment', has_function_privilege('anon', 'public.admin_remove_community_hours_adjustment(uuid)', 'execute'), false);
select pg_temp.ok('signed-out visitors cannot read adjustments', has_function_privilege('anon', 'public.community_hour_adjustments_of(uuid)', 'execute'), false);
select pg_temp.ok('members cannot read adjustments directly', has_table_privilege('authenticated', 'public.community_hour_adjustments', 'select'), false);
select pg_temp.ok('members cannot write adjustments directly', has_table_privilege('authenticated', 'public.community_hour_adjustments', 'insert') or has_table_privilege('authenticated', 'public.community_hour_adjustments', 'update'), false);

-- Off by default.
select pg_temp.as_member('01');
select pg_temp.fails('off by default: an admin cannot adjust hours', pg_temp.adjust('32', 2, 'Pre-season clinic'));
reset request.jwt.claim.sub;
select pg_temp.feature(true);
select pg_temp.as_member('01');
select pg_temp.works('an admin sets the target', $$select public.admin_set_community_hours_target(4, 'AUSTEAM')$$);

-- Who adjusts.
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot adjust hours', pg_temp.adjust('32', 2, 'Pre-season clinic'));
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot adjust their athlete''s hours', pg_temp.adjust('32', 2, 'Pre-season clinic'));
select pg_temp.as_member('12');
select pg_temp.fails('a manager cannot adjust hours', pg_temp.adjust('32', 2, 'Pre-season clinic'));
select pg_temp.as_member('13');
select pg_temp.fails('a physio cannot adjust hours', pg_temp.adjust('32', 2, 'Pre-season clinic'));
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot adjust their own hours', pg_temp.adjust('32', 2, 'Pre-season clinic'));
select pg_temp.as_member('41');
select pg_temp.fails('a parent cannot adjust their child''s hours', pg_temp.adjust('31', 2, 'Pre-season clinic'));
select pg_temp.as_member('01');
select pg_temp.fails('an adjustment needs a reason', pg_temp.adjust('32', 2, '  '));
select pg_temp.fails('a reason is at most 300 letters', pg_temp.adjust('32', 2, repeat('x', 301)));
select pg_temp.fails('an adjustment of nothing is refused', pg_temp.adjust('32', 0, 'Pre-season clinic'));
select pg_temp.fails('an adjustment not in half hours is refused', pg_temp.adjust('32', 1.25, 'Pre-season clinic'));
select pg_temp.fails('an adjustment over 500 hours is refused', pg_temp.adjust('32', 500.5, 'Pre-season clinic'));
select pg_temp.fails('hours are adjusted for athletes, not a coach', pg_temp.adjust('11', 2, 'Pre-season clinic'));
select pg_temp.fails('an admin cannot adjust their own hours', pg_temp.adjust('01', 2, 'Pre-season clinic'));
select pg_temp.fails('hours cannot be taken away from an athlete with none', pg_temp.adjust('32', -1, 'Logged twice'));
select pg_temp.ok('nothing was stored by the refusals', pg_temp.rows() = 0, true);

-- Adding hours.
select pg_temp.works('an admin adds hours done before the season', pg_temp.adjust('32', 2.5, ' Pre-season clinic in January '));
select pg_temp.ok('the hours count as approved at once', pg_temp.listed('32') = 2.5, true);
select pg_temp.ok('the reason is kept without its outer spaces', (select reason = 'Pre-season clinic in January' from public.community_hour_adjustments_of(pg_temp.pid('32'))), true);
select pg_temp.ok('it names the admin who made it', (select adjusted_by_name = public.member_display_name(pg_temp.pid('01')) from public.community_hour_adjustments_of(pg_temp.pid('32'))), true);
select pg_temp.ok('an admin can remove it', (select can_remove from public.community_hour_adjustments_of(pg_temp.pid('32'))), true);
select pg_temp.works('an admin adds hours for a child', pg_temp.adjust('31', 4, 'Fun run marshal, agreed afterwards'));

-- Who reads it.
select pg_temp.as_member('32');
select pg_temp.ok('the athlete sees their adjustment and its reason', pg_temp.seen('32') = 1, true);
select pg_temp.ok('the athlete''s own total includes it', pg_temp.mine('32') = 2.5, true);
select pg_temp.ok('the athlete cannot remove it', (select can_remove from public.community_hour_adjustments_of(pg_temp.pid('32'))), false);
select pg_temp.ok('an athlete does not see a teammate''s adjustments', pg_temp.seen('31') = 0, true);
select pg_temp.fails('an athlete cannot remove their adjustment', format('select public.admin_remove_community_hours_adjustment(%L)', pg_temp.newest('32')));
select pg_temp.as_member('31');
select pg_temp.ok('the child sees their own adjustment', pg_temp.seen('31') = 1, true);
select pg_temp.as_member('41');
select pg_temp.ok('the child''s verified parent sees it', pg_temp.seen('31') = 1, true);
select pg_temp.ok('the parent''s total for the child includes it', pg_temp.mine('31') = 4, true);
select pg_temp.ok('a parent does not see another athlete''s adjustments', pg_temp.seen('32') = 0, true);
select pg_temp.as_member('22');
select pg_temp.ok('the committee reads an athlete''s adjustments', pg_temp.seen('32') = 1, true);
select pg_temp.ok('the committee cannot remove one', (select can_remove from public.community_hour_adjustments_of(pg_temp.pid('32'))), false);
select pg_temp.fails('the committee cannot remove an adjustment', format('select public.admin_remove_community_hours_adjustment(%L)', pg_temp.newest('32')));
select pg_temp.as_member('11');
select pg_temp.ok('a coach reads no adjustments, only the total', pg_temp.seen('32') = 0 and pg_temp.listed('32') = 2.5, true);
select pg_temp.as_member('12');
select pg_temp.ok('a manager reads no adjustments', pg_temp.seen('32') = 0, true);
select pg_temp.as_member('13');
select pg_temp.ok('a physio reads no adjustments', pg_temp.seen('32') = 0, true);

-- With logs, and taking hours away.
select pg_temp.as_member('32');
select pg_temp.works('the athlete logs hours', pg_temp.log('32', 1.5));
select pg_temp.ok('a waiting log is not counted yet', pg_temp.mine('32') = 2.5, true);
select pg_temp.as_member('22');
select pg_temp.works('the committee approves the log', format('select public.decide_community_hours(%L, true)', (select id from public.community_hours_to_approve() limit 1)));
select pg_temp.ok('approved logs and adjustments add up', pg_temp.listed('32') = 4, true);
select pg_temp.as_member('01');
select pg_temp.works('an admin takes hours away', pg_temp.adjust('32', -1, 'Logged twice'));
select pg_temp.ok('the total goes down', pg_temp.listed('32') = 3, true);
select pg_temp.fails('hours cannot be taken below zero', pg_temp.adjust('32', -3.5, 'Too many'));
select pg_temp.ok('the report''s totals include adjustments', (select approved_hours from public.community_hours_progress() where profile_id = pg_temp.pid('31')) = 4, true);

-- An admin's own hours and own child's.
reset request.jwt.claim.sub;
update public.profiles set extra_roles = array['athlete']::public.app_role[] where id = pg_temp.pid('02');
select pg_temp.as_member('02');
select pg_temp.fails('an admin who is also an athlete cannot adjust their own hours', pg_temp.adjust('02', 2, 'Pre-season clinic'));
select pg_temp.works('another admin can adjust any other athlete', pg_temp.adjust('32', 0.5, 'Set up the courts'));
select pg_temp.ok('that adjustment counts', pg_temp.listed('32') = 3.5, true);

-- An admin who is the child's parent.
reset request.jwt.claim.sub;
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.pid('02'), pg_temp.pid('31'));
select pg_temp.as_member('02');
select pg_temp.fails('an admin cannot adjust their own child''s hours', pg_temp.adjust('31', 1, 'Pre-season clinic'));
select pg_temp.fails('an admin cannot remove an adjustment to their own child''s hours', format('select public.admin_remove_community_hours_adjustment(%L)', pg_temp.newest('31')));
select pg_temp.ok('an admin sees no Remove on their own child''s adjustment', (select can_remove from public.community_hour_adjustments_of(pg_temp.pid('31'))), false);
reset request.jwt.claim.sub;
delete from public.guardianships where guardian_id = pg_temp.pid('02');

-- Removing.
select pg_temp.as_member('01');
select pg_temp.works('an admin removes an adjustment', format('select public.admin_remove_community_hours_adjustment(%L)', pg_temp.newest('32')));
select pg_temp.ok('a removed adjustment no longer counts', pg_temp.listed('32') = 3, true);
select pg_temp.ok('a removed adjustment no longer shows', pg_temp.seen('32') = 2, true);
select pg_temp.ok('a removed adjustment is kept', pg_temp.rows() = 4, true);
select pg_temp.fails('an adjustment cannot be removed twice', format('select public.admin_remove_community_hours_adjustment(%L)', (select id from public.community_hour_adjustments where removed_at is not null limit 1)));

-- Off again: nothing counts or shows, and everything is kept.
reset request.jwt.claim.sub;
select pg_temp.feature(false);
select pg_temp.as_member('01');
select pg_temp.fails('off again: an admin cannot adjust hours', pg_temp.adjust('32', 1, 'Pre-season clinic'));
select pg_temp.ok('off again: no adjustments show', pg_temp.seen('32') = 0, true);
select pg_temp.ok('off again: every adjustment is kept', pg_temp.rows() = 4, true);
