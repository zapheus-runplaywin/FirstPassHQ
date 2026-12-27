-- Tests for 20261227200000_selection_round_set_up.sql: opening a selection
-- round with its dates, selectors and auditors all at once or not at all, who
-- may, and who is offered. Run on a fresh database with the migrations and
-- seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
-- The same checks, first acting as sample member n, so one statement can run
-- a check for each kind of member and still print one line per check.
create or replace function pg_temp.m_ok(n text, label text, expression text, expected boolean) returns text language plpgsql as
$$ declare v boolean; begin perform pg_temp.as_member(n); execute 'select ' || expression into v;
   return pg_temp.ok(label, v, expected); end $$;
create or replace function pg_temp.m_fails(n text, label text, statement text) returns text language plpgsql as
$$ begin perform pg_temp.as_member(n); return pg_temp.fails(label, statement); end $$;
create or replace function pg_temp.set_feature(p_on boolean) returns void language sql as
$$ update public.club_settings set features = features || jsonb_build_object('selectionAssessments', p_on) where id $$;
create or replace function pg_temp.crit() returns jsonb language sql as
$$ select '{"groups": [{"key": "skills", "name": "Skills", "scale": ["Below", "Meets", "Exceeds"],
     "items": [{"key": "passing", "name": "Passing"}]}], "recommendations": ["Select", "Not this time"]}'::jsonb $$;
create or replace function pg_temp.round(p_name text default 'Audited') returns uuid language sql as
$$ select id from public.selection_rounds where name = p_name $$;
create or replace function pg_temp.views(n text, p_kind text) returns bigint language sql as
$$ select count(*) from public.record_access_log l where l.subject_id = pg_temp.id(n) and l.kind = p_kind $$;
create or replace function pg_temp.add(p_round uuid, n text) returns text language plpgsql as
$$ begin perform pg_temp.as_member('01');
   return pg_temp.works('an admin adds ' || n || ' as auditor', format('select public.admin_add_selection_auditor(%L, %L)', p_round, pg_temp.id(n))); end $$;

-- Sample people: 71 an auditor (committee, current check), 72 a committee
-- member who is Jordan's (31) parent, with a check, 73 an admin also on the
-- committee, with a check, 74 a committee member who also coaches, 51 a guest.
insert into auth.users (id, email, email_confirmed_at) values
  (pg_temp.id('71'), 'auditor@example.test', now()),
  (pg_temp.id('72'), 'parent.auditor@example.test', now()),
  (pg_temp.id('73'), 'admin.committee@example.test', now()),
  (pg_temp.id('74'), 'auditor.two@example.test', now()),
  (pg_temp.id('51'), 'guest.au@example.test', now());
update public.profiles p set status = 'approved', full_name = v.name, role = v.role::public.app_role,
  extra_roles = v.extra::public.app_role[], wwcc_number = v.wwcc, wwcc_expires_on = public.club_today() + 400,
  verified_at = now()
from (values
  ('71', 'Ari Auditor', 'committee', '{}', 'WWC0071'),
  ('72', 'Pia Parent', 'committee', '{guardian}', 'WWC0072'),
  ('73', 'Ada Admin', 'admin', '{committee}', 'WWC0073'),
  ('74', 'Cal Auditor', 'committee', '{coach}', 'WWC0074'),
  ('51', 'Gus Guest', 'guest', '{}', 'WWC0051')
) v(n, name, role, extra, wwcc)
where p.id = pg_temp.id(v.n);

create or replace function pg_temp.d(n integer) returns date language sql as $$ select public.club_today() + n $$;
create or replace function pg_temp.squad() returns uuid language sql as $$ select '00000000-0000-0000-0000-0000000000a1'::uuid $$;
create or replace function pg_temp.dates() returns jsonb language sql as
$$ select jsonb_build_array(
     jsonb_build_object('title', 'Teams named', 'due_on', pg_temp.d(27), 'shared', true),
     jsonb_build_object('title', 'Panel meeting', 'due_on', pg_temp.d(22), 'shared', false),
     jsonb_build_object('title', 'Feedback offered', 'due_on', pg_temp.d(34))) $$;
-- Sets up a round as whoever is signed in; the arrays are sample member numbers.
create or replace function pg_temp.set_up(p_name text, p_dates jsonb, p_selectors text[], p_auditors text[]) returns text language sql as
$$ select format('select public.admin_set_up_selection_round(%L, %L, %L, %L, null, 1, 1, %L, %L, %L)',
     pg_temp.squad(), p_name, pg_temp.d(0), pg_temp.d(20), p_dates,
     (select array_agg(pg_temp.id(x)) from unnest(p_selectors) x),
     (select array_agg(pg_temp.id(x)) from unnest(p_auditors) x)) $$;

select pg_temp.ok('anon can call none of them',
  (select bool_or(has_function_privilege('anon', f, 'execute')) from unnest(array[
    'public.admin_selection_setup_people(uuid)', 'public.admin_add_selection_dates(uuid, jsonb)',
    'public.admin_set_up_selection_round(uuid, text, date, date, uuid, integer, integer, jsonb, uuid[], uuid[])']) f), false);

select pg_temp.set_feature(false);
select pg_temp.m_fails('01', 'an admin with the switch off is refused the people',
  format('select * from public.admin_selection_setup_people(%L)', pg_temp.squad()));
select pg_temp.m_fails('01', 'an admin with the switch off can''t set up a round', pg_temp.set_up('Off', '[]', '{}', '{}'));

select pg_temp.set_feature(true);
select pg_temp.as_member('01');
select pg_temp.works('an admin adds a criteria set for everyone',
  $$select public.admin_save_criteria_set(null, 'Club set', pg_temp.crit(), true, null)$$);

-- Only an admin, whatever else a member is.
select pg_temp.m_fails(n, 'member ' || n || ' is refused the people',
  format('select * from public.admin_selection_setup_people(%L)', pg_temp.squad()))
from unnest(array['11', '13', '14', '21', '22', '31', '41', '51', '71']) n;
select pg_temp.m_fails(n, 'member ' || n || ' can''t set up a round', pg_temp.set_up('No', '[]', '{}', '{}'))
from unnest(array['11', '13', '14', '21', '22', '31', '41', '51', '71']) n;
select pg_temp.eq('nobody refused left a round behind', (select count(*)::text from public.selection_rounds), '0');

-- Who is offered.
select pg_temp.as_member('01');
create temp table offered as select * from public.admin_selection_setup_people(pg_temp.squad());
select pg_temp.ok('the squad''s coach starts on the panel', (select starts_on_panel from offered where profile_id = pg_temp.id('11')), true);
select pg_temp.ok('a guest with a check can be a selector, and starts off it',
  (select can_select and cleared and not starts_on_panel from offered where profile_id = pg_temp.id('51')), true);
select pg_temp.ok('a committee member can audit, not select',
  (select can_audit and not can_select from offered where profile_id = pg_temp.id('71')), true);
select pg_temp.ok('athletes, parents and managers are never offered',
  exists (select 1 from offered where not (roles && array['coach', 'admin', 'guest', 'committee']::public.app_role[]) and not starts_on_panel
    and not exists (select 1 from public.team_members m where m.profile_id = offered.profile_id and m.team_role = 'coach')), false);
select pg_temp.ok('nobody under 18 is offered',
  exists (select 1 from offered o join public.profiles p on p.id = o.profile_id where public.is_minor(p.date_of_birth, p.under_17)), false);
select pg_temp.ok('nobody audited the last round yet', (select bool_or(audited_last) from offered), false);

-- All at once, or not at all.
select pg_temp.fails('an auditor who can''t be one stops the whole round', pg_temp.set_up('Bad auditor', pg_temp.dates(), '{51}', '{31}'));
select pg_temp.fails('someone can''t be a selector and an auditor', pg_temp.set_up('Both', pg_temp.dates(), '{74}', '{74}'));
select pg_temp.fails('a date with no name stops the whole round',
  pg_temp.set_up('Bad date', jsonb_build_array(jsonb_build_object('title', ' ', 'due_on', pg_temp.d(1), 'shared', true)), '{}', '{}'));
select pg_temp.eq('nothing of them was kept',
  (select (select count(*) from public.selection_rounds) || '/' || (select count(*) from public.selection_round_milestones)), '0/0');

select pg_temp.works('an admin sets up a round in one go', pg_temp.set_up('Trials', pg_temp.dates(), '{51}', '{71}'));
select pg_temp.eq('its dates are there, and one nobody said who sees stays with the panel',
  (select string_agg(title || ':' || shared, ',' order by due_on) from public.selection_round_milestones),
  'Panel meeting:false,Teams named:true,Feedback offered:false');
select pg_temp.ok('its panel is the squad''s coach and the guest',
  (select array_agg(profile_id) @> array[pg_temp.id('11'), pg_temp.id('51')] from public.selection_round_panel where removed_at is null), true);
select pg_temp.eq('its auditor was added by the admin',
  (select string_agg(a.profile_name, ',') from public.selection_round_auditors a where a.added_by = pg_temp.id('01')), 'Ari Auditor');
select pg_temp.ok('an auditor of the last round is pointed out for the next',
  (select audited_last from public.admin_selection_setup_people(pg_temp.squad()) where profile_id = pg_temp.id('71')), true);

-- The usual dates for a round already open.
select pg_temp.m_fails(n, 'member ' || n || ' can''t add dates to a round',
  format('select public.admin_add_selection_dates(%L, %L)', pg_temp.round('Trials'), pg_temp.dates()))
from unnest(array['11', '21', '31', '41', '71']) n;
select pg_temp.as_member('01');
select pg_temp.fails('dates past the most a round keeps are all refused',
  format('select public.admin_add_selection_dates(%L, %L)', pg_temp.round('Trials'),
    (select jsonb_agg(jsonb_build_object('title', 'Step ' || n, 'due_on', pg_temp.d(n), 'shared', true)) from generate_series(1, 10) n)));
select pg_temp.eq('and none is kept', (select count(*)::text from public.selection_round_milestones), '3');
select pg_temp.works('an admin adds dates to an open round',
  format('select public.admin_add_selection_dates(%L, %L)', pg_temp.round('Trials'), pg_temp.dates()));
select pg_temp.eq('they are added to the ones there', (select count(*)::text from public.selection_round_milestones), '6');
