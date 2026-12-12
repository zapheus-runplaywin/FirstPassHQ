-- Tests for the reminder in 20261212310000_community_hours_part_3.sql: an
-- admin sends a to-do to athletes with community hours left to log, when they
-- choose and for as long as they choose (docs/specs/community-hours.md,
-- CH-20). Who sends and stops it, who gets the to-do and who never does, and
-- when it goes, for every kind of member, both ways. Run on a fresh database
-- with the migrations and seed-members.sql loaded. Prints one line per check.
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
-- How many reminder to-dos a member has, and the one about a person.
create or replace function pg_temp.todos(p_profile text) returns bigint language sql as
$$ select count(*) from public.member_todos(pg_temp.pid(p_profile)) where todo_key like 'community-hours-reminder:%' $$;
create or replace function pg_temp.todos_at(p_profile text, p_now timestamptz) returns bigint language sql as
$$ select count(*) from public.member_todos(pg_temp.pid(p_profile), p_now) where todo_key like 'community-hours-reminder:%' $$;
create or replace function pg_temp.todo(p_profile text, p_about text) returns jsonb language sql as
$$ select to_jsonb(t) from public.member_todos(pg_temp.pid(p_profile)) t where t.todo_key like 'community-hours-reminder:%:' || pg_temp.pid(p_about) $$;
create or replace function pg_temp.reminders(p_profile text) returns jsonb language sql as
$$ select public.community_hours_home() -> 'reminders' $$;
create or replace function pg_temp.rows() returns bigint language sql security definer as
$$ select count(*) from public.community_hour_reminders $$;
create or replace function pg_temp.showing() returns bigint language sql security definer as
$$ select count(*) from public.community_hour_reminders where stopped_at is null $$;

insert into public.club_settings (id) values (true) on conflict do nothing;

select pg_temp.ok('signed-out visitors cannot send a reminder', has_function_privilege('anon', 'public.admin_send_community_hours_reminder(integer)', 'execute'), false);
select pg_temp.ok('signed-out visitors cannot stop a reminder', has_function_privilege('anon', 'public.admin_stop_community_hours_reminder()', 'execute'), false);
select pg_temp.ok('signed-out visitors cannot read the reminder', has_function_privilege('anon', 'public.community_hours_reminder()', 'execute'), false);
select pg_temp.ok('members cannot call the reminder''s own steps', has_function_privilege('authenticated', 'public.community_hours_reminder_at(timestamptz)', 'execute') or has_function_privilege('authenticated', 'public.community_hours_left_to_log(uuid)', 'execute'), false);
select pg_temp.ok('members cannot read reminders directly', has_table_privilege('authenticated', 'public.community_hour_reminders', 'select'), false);
select pg_temp.ok('members cannot write reminders directly', has_table_privilege('authenticated', 'public.community_hour_reminders', 'insert'), false);

-- Off by default.
select pg_temp.as_member('01');
select pg_temp.fails('off by default: an admin cannot send a reminder', $$select public.admin_send_community_hours_reminder(14)$$);
select pg_temp.ok('off by default: no reminder to read', public.community_hours_reminder() is null, true);
reset request.jwt.claim.sub;
select pg_temp.feature(true);

-- No target yet: nobody has hours left.
select pg_temp.as_member('01');
select pg_temp.fails('with no target there is nobody to remind', $$select public.admin_send_community_hours_reminder(14)$$);
select pg_temp.works('an admin sets the target', $$select public.admin_set_community_hours_target(4, 'AUSTEAM')$$);
select pg_temp.ok('the admin sees how many athletes have hours left', (public.community_hours_reminder() ->> 'athletes')::int >= 2, true);
select pg_temp.ok('nothing is showing yet', public.community_hours_reminder() ->> 'id' is null, true);
select pg_temp.ok('no to-do before a reminder is sent', pg_temp.todos('32') = 0, true);

-- Who sends it.
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot send a reminder', $$select public.admin_send_community_hours_reminder(14)$$);
select pg_temp.ok('the committee does not read the reminder card', public.community_hours_reminder() is null, true);
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot send a reminder', $$select public.admin_send_community_hours_reminder(14)$$);
select pg_temp.as_member('12');
select pg_temp.fails('a manager cannot send a reminder', $$select public.admin_send_community_hours_reminder(14)$$);
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot send a reminder', $$select public.admin_send_community_hours_reminder(14)$$);
select pg_temp.ok('an athlete does not read the reminder card', public.community_hours_reminder() is null, true);
select pg_temp.as_member('41');
select pg_temp.fails('a parent cannot send a reminder', $$select public.admin_send_community_hours_reminder(14)$$);
select pg_temp.as_member('01');
select pg_temp.fails('a reminder shows for at least a day', $$select public.admin_send_community_hours_reminder(0)$$);
select pg_temp.fails('a reminder shows for at most 90 days', $$select public.admin_send_community_hours_reminder(91)$$);
select pg_temp.fails('a reminder needs its days', $$select public.admin_send_community_hours_reminder(null)$$);
select pg_temp.ok('nothing was stored by the refusals', pg_temp.rows() = 0, true);
select pg_temp.works('an admin sends a reminder for two weeks', $$select public.admin_send_community_hours_reminder(14)$$);
select pg_temp.ok('it shows until two weeks from today', (public.community_hours_reminder() ->> 'ends_on')::date = public.club_today() + 14, true);
select pg_temp.ok('it says who sent it', public.community_hours_reminder() ->> 'sent_by_name' = public.member_display_name(pg_temp.pid('01')), true);

-- Who gets the to-do.
select pg_temp.ok('an adult athlete short of the target has one to-do', pg_temp.todos('32') = 1, true);
select pg_temp.ok('it asks them to log their hours', pg_temp.todo('32', '32') ->> 'title' = 'Log your community hours', true);
select pg_temp.ok('it says how many hours are left', pg_temp.todo('32', '32') ->> 'detail' = '4 hours left to reach this season’s target', true);
select pg_temp.ok('it opens their own hours', pg_temp.todo('32', '32') ->> 'href' = '/community-hours/person?profile=' || pg_temp.pid('32'), true);
select pg_temp.ok('an athlete under 18 has their own to-do', pg_temp.todos('31') = 1, true);
select pg_temp.ok('the child''s verified parent has a to-do naming the child', pg_temp.todo('41', '31') ->> 'title' = 'Log ' || public.member_display_name(pg_temp.pid('31')) || '’s community hours', true);
select pg_temp.ok('the parent has no to-do about anyone else', pg_temp.todos('41') = 1, true);
select pg_temp.ok('a coach has no reminder to-do', pg_temp.todos('11') = 0, true);
select pg_temp.ok('a manager has no reminder to-do', pg_temp.todos('12') = 0, true);
select pg_temp.ok('a physio has no reminder to-do', pg_temp.todos('13') = 0, true);
select pg_temp.ok('the committee has no reminder to-do', pg_temp.todos('22') = 0, true);
select pg_temp.ok('the admin who sent it has no reminder to-do', pg_temp.todos('01') = 0, true);
select pg_temp.as_member('32');
select pg_temp.ok('the athlete''s summary carries their reminder', jsonb_array_length(pg_temp.reminders('32')) = 1 and (pg_temp.reminders('32') -> 0 ->> 'hours')::numeric = 4 and pg_temp.reminders('32') -> 0 ->> 'full_name' is null, true);
select pg_temp.as_member('41');
select pg_temp.ok('the parent''s summary names the child', pg_temp.reminders('41') -> 0 ->> 'full_name' = public.member_display_name(pg_temp.pid('31')), true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach''s summary carries none', jsonb_array_length(pg_temp.reminders('11')) = 0, true);

-- It goes as the hours are logged.
select pg_temp.as_member('32');
select pg_temp.works('the athlete logs part of their hours', pg_temp.log('32', 1.5));
select pg_temp.ok('the to-do counts hours waiting for the committee as logged', pg_temp.todo('32', '32') ->> 'detail' = '2.5 hours left to reach this season’s target', true);
select pg_temp.works('the athlete logs the rest', pg_temp.log('32', 2.5));
select pg_temp.ok('the to-do goes once the hours are logged, before they are approved', pg_temp.todos('32') = 0, true);
select pg_temp.as_member('01');
select pg_temp.works('an admin gives the athlete extra hours', format('select public.admin_set_extra_community_hours(%L, 1)', pg_temp.pid('32')));
select pg_temp.ok('extra hours bring the to-do back', pg_temp.todo('32', '32') ->> 'detail' = '1 hour left to reach this season’s target', true);
select pg_temp.works('an admin takes the extra hours away', format('select public.admin_set_extra_community_hours(%L, 0)', pg_temp.pid('32')));
select pg_temp.as_member('41');
select pg_temp.works('the parent logs the child''s hours', pg_temp.log('31', 4));
select pg_temp.ok('the parent''s to-do goes', pg_temp.todos('41') = 0, true);
select pg_temp.ok('the child''s to-do goes', pg_temp.todos('31') = 0, true);

-- It goes after its last day, in the club's time.
select pg_temp.as_member('01');
select pg_temp.works('an admin gives the athlete extra hours again', format('select public.admin_set_extra_community_hours(%L, 2)', pg_temp.pid('32')));
select pg_temp.ok('the to-do shows on the last day', pg_temp.todos_at('32', now() + interval '13 days') = 1, true);
select pg_temp.ok('the to-do has gone after the last day', pg_temp.todos_at('32', now() + interval '16 days') = 0, true);

-- A newer one replaces it; an admin stops it.
select pg_temp.works('an admin sends a newer reminder for a week', $$select public.admin_send_community_hours_reminder(7)$$);
select pg_temp.ok('the newer one is the one showing', (public.community_hours_reminder() ->> 'ends_on')::date = public.club_today() + 7, true);
select pg_temp.ok('the earlier one is kept, and ended', pg_temp.rows() = 2 and pg_temp.showing() = 1, true);
select pg_temp.ok('the athlete still has one to-do, not two', pg_temp.todos('32') = 1, true);
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot stop a reminder', $$select public.admin_stop_community_hours_reminder()$$);
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot stop a reminder', $$select public.admin_stop_community_hours_reminder()$$);
select pg_temp.ok('the reminder is still showing', pg_temp.todos('32') = 1, true);
select pg_temp.as_member('01');
select pg_temp.works('an admin stops the reminder', $$select public.admin_stop_community_hours_reminder()$$);
select pg_temp.ok('nothing is showing', public.community_hours_reminder() ->> 'id' is null, true);
select pg_temp.ok('the to-do goes for everyone', pg_temp.todos('32') = 0, true);
select pg_temp.ok('both reminders are kept', pg_temp.rows() = 2, true);

-- Off again: nothing shows, and the record is kept.
select pg_temp.works('an admin sends one more', $$select public.admin_send_community_hours_reminder(7)$$);
reset request.jwt.claim.sub;
select pg_temp.feature(false);
select pg_temp.ok('off again: no to-do', pg_temp.todos('32') = 0, true);
select pg_temp.as_member('01');
select pg_temp.fails('off again: an admin cannot stop it', $$select public.admin_stop_community_hours_reminder()$$);
select pg_temp.ok('off again: the reminders are kept', pg_temp.rows() = 3, true);
