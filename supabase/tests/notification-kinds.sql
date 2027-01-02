-- Tests for 20270102200000_notification_kinds.sql (docs/specs/notifications.md,
-- PUSH-5 and PUSH-12): members turn kinds of notification off one by one, and
-- nobody can turn off the safety ones. Run on a fresh database with the
-- migrations and seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', case when n = '' then '' else '00000000-0000-0000-0000-0000000000' || n end, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select pg_temp.eq(label, actual::text, expected::text) $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (allowed)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
-- The signed-in member's kinds that are off.
create or replace function pg_temp.off() returns text language sql as
$$ select coalesce(string_agg(k.kind, ',' order by k.kind), 'none') from public.my_notification_kinds() k where not k.is_on $$;

-- Keep what would go to Expo, instead of sending it.
create table net.sent (id serial, body jsonb);
create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds int default 1000)
returns bigint language sql as $$ insert into net.sent (body) values (body) returning id::bigint $$;
-- Who was sent something since the last look, as sorted member numbers.
create or replace function pg_temp.told() returns text language plpgsql as $$
declare v text;
begin
  select string_agg(distinct right(t.profile_id::text, 2), ',') into v
  from net.sent s, jsonb_array_elements(s.body) m join public.push_tokens t on t.token = m ->> 'to';
  delete from net.sent where true;
  return coalesce(v, 'nobody');
end $$;

-- 10 am club time today, outside the quiet hours.
create temp table t as
  select ((now() at time zone public.club_timezone())::date + time '10:00') at time zone public.club_timezone() as morning;
insert into public.push_tokens (token, profile_id, platform, club_code)
  select 'ExponentPushToken[' || n || ']', pg_temp.id(n), 'ios', 'THUNDER'
  from unnest(array['01', '11', '31', '32', '41']) n;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('members read their own switches', has_function_privilege('authenticated', 'public.my_notification_kinds()', 'execute'), true);
select pg_temp.ok('and change them', has_function_privilege('authenticated', 'public.set_notification_kind(text, boolean)', 'execute'), true);
select pg_temp.ok('signed-out visitors can''t read them', has_function_privilege('anon', 'public.my_notification_kinds()', 'execute'), false);
select pg_temp.ok('or change them', has_function_privilege('anon', 'public.set_notification_kind(text, boolean)', 'execute'), false);
select pg_temp.ok('nobody can look at someone else''s', has_function_privilege('authenticated', 'public.push_kind_on(uuid, text)', 'execute'), false);

-- ---------------------------------------------------------------------------
-- The switches
-- ---------------------------------------------------------------------------
select pg_temp.as_member('31');
select pg_temp.eq('every kind is on until changed', pg_temp.off(), 'none');
select pg_temp.eq('there are eleven', (select count(*)::text from public.my_notification_kinds()), '11');
select public.set_notification_kind('awards_surveys', false);
select pg_temp.eq('one goes off on its own', pg_temp.off(), 'awards_surveys');
select public.set_notification_kind('chat', false);
select pg_temp.eq('then another', pg_temp.off(), 'awards_surveys,chat');
select public.set_notification_kind('awards_surveys', true);
select pg_temp.eq('and back on', pg_temp.off(), 'chat');
select public.set_notification_kind('chat', true);
select pg_temp.fails('a safety kind can''t be asked for', $$select public.set_notification_kind('concerns', false)$$);
select pg_temp.fails('nor no kind at all', $$select public.set_notification_kind(null, false)$$);
select pg_temp.fails('a missing choice is refused', $$select public.set_notification_kind('goals', null)$$);
select pg_temp.as_member('');
select pg_temp.fails('someone signed out is refused', $$select public.set_notification_kind('goals', false)$$);
select pg_temp.as_member('32');
select pg_temp.eq('nobody else''s changed', pg_temp.off(), 'none');

-- The older app's switches and the new ones agree.
select public.set_todo_notifications(false);
select pg_temp.eq('the old To-do switch turns off every kind of to-do', pg_temp.off(),
  'awards_surveys,check_ins,club_jobs,community_hours,goals,selections,tours');
select public.set_notification_kind('goals', true);
select pg_temp.eq('one is turned back on from there', pg_temp.off(),
  'awards_surveys,check_ins,club_jobs,community_hours,selections,tours');
select pg_temp.ok('the old switch then reads on', (select todos from public.my_push_settings()), true);
select public.set_notification_kind('birthdays', false);
select public.set_todo_notifications(true);
select pg_temp.eq('the old switch on leaves birthdays as they chose', pg_temp.off(), 'birthdays');
select public.set_todo_notifications(false);
select pg_temp.eq('and off', pg_temp.off(),
  'awards_surveys,birthdays,check_ins,club_jobs,community_hours,goals,selections,tours');
select public.set_todo_notifications(true);
select public.set_notification_kind('birthdays', true);
-- Someone who had turned everything off before the new screen.
select pg_temp.as_member('41');
select public.set_todo_notifications(false), public.set_message_notifications('messages', false),
  public.set_message_notifications('chat', false), public.set_event_notifications(false);
select pg_temp.eq('everything off before is still everything off', (select count(*)::text from public.my_notification_kinds() where is_on), '0');
select public.set_notification_kind('messages', true);
select pg_temp.eq('turning Messages on turns on nothing else', (select string_agg(kind, ',') from public.my_notification_kinds() where is_on), 'messages');
select pg_temp.as_member('');
delete from public.push_settings where true;

-- ---------------------------------------------------------------------------
-- What kind each to-do is
-- ---------------------------------------------------------------------------
select pg_temp.eq('no safety to-do has a kind', (
  select coalesce(string_agg(k, ','), 'none') from unnest(array[
    'concerns:1', 'concern-clock:1', 'message-access-decide:1', 'message-access-open:1', 'message-access-late:1',
    'chat-blocks:1', 'wellbeing-flags:1', 'check-in-flags:1', 'load-flags:1', 'load-patterns:1', 'consent:1',
    'community-opportunity-parent:1', 'injury-logged:1', 'injury-sign-off:1', 'injury-acknowledge:1', 'injury-update:1',
    'unendorsable-clearances:1', 'medical:1', 'minors-without-guardian:1', 'no-date-of-birth:1', 'wwcc:1',
    'wwcc-send:1', 'wwcc-send-again:1', 'wwcc-send-admin:1', 'wwcc-renew:1', 'wwcc-sent:1', 'wwcc-applications:1',
    'wwcc-application-declaration:1', 'volunteer-declaration:1', 'notices-to-report:1', 'wwc-officer:1',
    'child-safety-officer:1', 'complaints-manager:1', 'exemptions-ending:1', 'turning-18:1']) k
  where public.push_todo_kind(k) is not null), 'none');
select pg_temp.ok('a to-do nobody has sorted is always sent', public.push_kind_on(pg_temp.id('31'), public.push_todo_kind('brand-new:1')), true);

-- ---------------------------------------------------------------------------
-- To-dos
-- ---------------------------------------------------------------------------
select public.send_todo_pushes(morning) from t;
select pg_temp.eq('the first look sends nothing', pg_temp.told(), 'nobody');
-- Everything off, for the admin.
select pg_temp.as_member('01');
select public.set_notification_kind(k.kind, false) from public.my_notification_kinds() k;
select pg_temp.as_member('');
insert into public.concerns (body) values ('A concern while everything is off');
select public.send_todo_pushes(morning + interval '5 minutes') from t;
select pg_temp.eq('an admin with everything off is still told about a concern', pg_temp.told(), '01');

-- An admin's record keeping: turned off, then on, and only what's new is sent.
select pg_temp.as_member('01');
create temp table jobs as select m.todo_key from public.member_todos(pg_temp.id('01'), (select morning from t)) m
  where public.push_todo_kind(m.todo_key) not in ('check_ins');
select pg_temp.ok('(the admin has a to-do that can be turned off)', exists (select 1 from jobs), true);
select public.set_notification_kind(k.kind, false) from public.my_notification_kinds() k;
select pg_temp.as_member('');
delete from public.push_todo_log where profile_id = pg_temp.id('01') and todo_key in (select todo_key from jobs);
select public.send_todo_pushes(morning + interval '10 minutes') from t;
select pg_temp.eq('nothing of the kinds they turned off', pg_temp.told(), 'nobody');
select pg_temp.as_member('01');
select public.set_notification_kind(k.kind, true) from public.my_notification_kinds() k;
select pg_temp.as_member('');
select public.send_todo_pushes(morning + interval '15 minutes') from t;
select pg_temp.eq('turned back on, what built up isn''t sent', pg_temp.told(), 'nobody');
delete from public.push_todo_log where profile_id = pg_temp.id('01') and todo_key in (select todo_key from jobs);
select public.send_todo_pushes(morning + interval '20 minutes') from t;
select pg_temp.eq('the next one is', pg_temp.told(), '01');
select pg_temp.as_member('01');
select public.set_notification_kind('club_jobs', false);
select pg_temp.as_member('');

-- ---------------------------------------------------------------------------
-- Messages: a parent's copies and HQ notifications always go
-- ---------------------------------------------------------------------------
update public.message_recipients set push_due = false where push_due;
select pg_temp.as_member('41');
select public.set_notification_kind('messages', false), public.set_notification_kind('chat', false);
select pg_temp.as_member('');
create or replace function pg_temp.message(aud text, children uuid[]) returns void language plpgsql as $$
declare v_id uuid;
begin
  insert into public.messages (sender_id, sender_name, audience, body)
    values (pg_temp.id('01'), 'Alex Admin', aud::public.message_audience, 'Words') returning id into v_id;
  insert into public.message_recipients (message_id, profile_id, for_children, for_child_names, created_at)
    values (v_id, pg_temp.id('41'), children, case when children is null then null else array['Jordan'] end, (select morning from t))
    on conflict (message_id, profile_id) do nothing;
  -- Only this parent's copy counts here.
  update public.message_recipients set push_due = false where message_id = v_id and profile_id <> pg_temp.id('41');
end $$;
select pg_temp.message('club', null);
select public.send_message_pushes(morning + interval '1 minute') from t;
select pg_temp.eq('a parent with Messages off isn''t told about their own message', pg_temp.told(), 'nobody');
select pg_temp.message('club', array[pg_temp.id('31')]);
select public.send_message_pushes(morning + interval '1 minute') from t;
select pg_temp.eq('but is told about the copy of their child''s', pg_temp.told(), '41');
select pg_temp.message('notice', null);
select public.send_message_pushes(morning + interval '1 minute') from t;
select pg_temp.eq('and about an HQ notification', pg_temp.told(), '41');

-- ---------------------------------------------------------------------------
-- Join requests follow Club jobs
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.id('f1'), 'new1@example.test', now());
update public.profiles set full_name = 'New One', join_requested_at = now() where id = pg_temp.id('f1');
select pg_temp.eq('no join request for an admin with Club jobs off', pg_temp.told(), 'nobody');
select pg_temp.as_member('01');
select public.set_notification_kind('club_jobs', true);
select pg_temp.as_member('');
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.id('f2'), 'new2@example.test', now());
update public.profiles set full_name = 'New Two', join_requested_at = now() where id = pg_temp.id('f2');
select pg_temp.eq('one with it on is told', pg_temp.told(), '01');

-- ---------------------------------------------------------------------------
-- Session plans follow Selections and session plans
-- ---------------------------------------------------------------------------
select pg_temp.as_member('31');
select public.set_notification_kind('selections', false);
select pg_temp.as_member('');
-- Midday at the club now, so a plan isn't held (as session-plan-quiet-hours.sql does).
update public.club_settings set timezone = (
  select case when o = 0 then 'Etc/GMT' when o <= 14 then 'Etc/GMT-' || o else 'Etc/GMT+' || (24 - o) end
  from (select ((12 - extract(hour from now() at time zone 'UTC')::int) % 24 + 24) % 24 as o) x)
where id;
select pg_temp.as_member('11');
create temp table plan as select public.save_session_plan(
  null, pg_temp.id('a1'), 'Passing', public.club_today() + 2, '18:00', '19:30', 'Main court', null, null, true, true, '{}') as id;
select pg_temp.as_member('');
select pg_temp.eq('a shared plan reaches everyone who kept them on', pg_temp.told(), '32,41');
select pg_temp.eq('and nobody is left waiting', (select count(*)::text from public.session_plan_notices where push_held), '0');
