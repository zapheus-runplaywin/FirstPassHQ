-- Tests for 20261212210000_community_hours_part_3.sql: the waiting list for
-- a full community hours opportunity, the club adult's own opportunities for
-- the calendar, and the season's report (docs/specs/community-hours.md, CH-17
-- to CH-19). Who joins the list and how, whose turn it is, who gets a place
-- when one opens, who reads the list and the report, for every kind of
-- member, both ways. Run on a fresh database with the migrations and
-- seed-members.sql loaded. Prints one line per check.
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
create temp table ids (name text primary key, id uuid);
grant select on ids to public;
create or replace function pg_temp.opp(p_name text) returns uuid language sql as
$$ select id from ids where name = p_name $$;
-- Post an opportunity that starts in two days.
create or replace function pg_temp.post(p_title text, p_places int, p_outside boolean, p_supervisor text) returns text language sql as
$$ select format('select public.save_community_opportunity(null, %L, null, %L, public.club_today() + 2, ''10:00'', ''12:00'', 2, %L, %L, %L, %L)',
     p_title, 'Club courts', p_places, p_outside, case when p_outside then 'City Fun Run' end,
     case when p_supervisor is null then null else '00000000-0000-0000-0000-0000000000' || p_supervisor end) $$;
create or replace function pg_temp.sign(p_name text, p_profile text) returns text language sql as
$$ select format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp(p_name), pg_temp.pid(p_profile)) $$;
-- One opportunity as the signed-in member sees it, and their person's row on it.
create or replace function pg_temp.seen(p_name text) returns jsonb language sql as
$$ select o from jsonb_array_elements(public.community_opportunities() -> 'opportunities') o where (o ->> 'id')::uuid = pg_temp.opp(p_name) $$;
create or replace function pg_temp.mine(p_name text, p_profile text) returns jsonb language sql as
$$ select p from jsonb_array_elements(pg_temp.seen(p_name) -> 'people') p where (p ->> 'profile_id')::uuid = pg_temp.pid(p_profile) $$;
create or replace function pg_temp.signup(p_name text, p_profile text) returns uuid language sql security definer as
$$ select id from public.community_opportunity_signups where opportunity_id = pg_temp.opp(p_name) and profile_id = pg_temp.pid(p_profile) $$;
create or replace function pg_temp.state(p_name text, p_profile text) returns text language sql security definer as
$$ select status::text from public.community_opportunity_signups where opportunity_id = pg_temp.opp(p_name) and profile_id = pg_temp.pid(p_profile) $$;
create or replace function pg_temp.todos(p_profile text, p_like text) returns bigint language sql as
$$ select count(*) from public.member_todos(pg_temp.pid(p_profile)) where todo_key like p_like $$;
create or replace function pg_temp.report(p_name text) returns jsonb language sql as
$$ select to_jsonb(r) from public.community_opportunities_report() r where r.id = pg_temp.opp(p_name) $$;

insert into public.club_settings (id) values (true) on conflict do nothing;
select pg_temp.feature(true);

-- Two more adult athletes.
insert into auth.users (id, email, email_confirmed_at) values
  (pg_temp.pid('51'), 'athlete.other@example.test', now()),
  (pg_temp.pid('52'), 'athlete.late@example.test', now());
update public.profiles set status = 'approved', full_name = 'Nico Other', role = 'athlete', date_of_birth = '2000-01-01', verified_at = now() where id = pg_temp.pid('51');
update public.profiles set status = 'approved', full_name = 'Lee Late', role = 'athlete', date_of_birth = '2000-01-01', verified_at = now() where id = pg_temp.pid('52');

select pg_temp.ok('members cannot call the waiting list''s own steps', has_function_privilege('authenticated', 'public.community_opportunity_fill(uuid)', 'execute'), false);
select pg_temp.ok('signed-out visitors cannot read the report', has_function_privilege('anon', 'public.community_opportunities_report()', 'execute'), false);

select pg_temp.as_member('22');
select pg_temp.works('the committee posts one with one place', pg_temp.post('Scoring table', 1, false, null));
select pg_temp.works('the committee posts one run outside with a club adult', pg_temp.post('Fun run marshals', 1, true, '11'));
select pg_temp.works('the committee posts one with no limit', pg_temp.post('Working bee', null, false, null));
reset request.jwt.claim.sub;
insert into ids select 'table', id from public.community_opportunities where title = 'Scoring table';
insert into ids select 'run', id from public.community_opportunities where title = 'Fun run marshals';
insert into ids select 'bee', id from public.community_opportunities where title = 'Working bee';
select pg_temp.ok('an opportunity counts in the season it was posted in', (select season from public.community_opportunities where id = pg_temp.opp('table')) = public.conduct_season(), true);

-- Joining.
select pg_temp.as_member('32');
select pg_temp.works('the first athlete takes the only place', pg_temp.sign('table', '32'));
select pg_temp.ok('the first athlete has the place', pg_temp.mine('table', '32') ->> 'status' = 'confirmed', true);
select pg_temp.as_member('51');
select pg_temp.works('the next athlete signs up to a full one', pg_temp.sign('table', '51'));
select pg_temp.ok('they are on the waiting list, not refused', pg_temp.mine('table', '51') ->> 'status' = 'waiting', true);
select pg_temp.ok('they are first in line', (pg_temp.mine('table', '51') ->> 'turn')::int = 1, true);
select pg_temp.ok('waiting holds no place', (pg_temp.seen('table') ->> 'taken')::int = 1, true);
select pg_temp.ok('everyone sees how many are waiting', (pg_temp.seen('table') ->> 'waiting')::int = 1, true);
select pg_temp.fails('they cannot join the waiting list twice', pg_temp.sign('table', '51'));
select pg_temp.as_member('52');
select pg_temp.works('a third athlete joins behind them', pg_temp.sign('table', '52'));
select pg_temp.ok('the third athlete is second in line', (pg_temp.mine('table', '52') ->> 'turn')::int = 2, true);
select pg_temp.works('one with no limit never has a waiting list', pg_temp.sign('bee', '52'));
select pg_temp.ok('with no limit they have a place', pg_temp.mine('bee', '52') ->> 'status' = 'confirmed', true);
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot put their athlete on the waiting list', pg_temp.sign('table', '31'));
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot put an athlete on the waiting list', pg_temp.sign('table', '31'));

-- A child: only with a parent's yes.
select pg_temp.as_member('31');
select pg_temp.works('a child asks to sign up to the full one', pg_temp.sign('table', '31'));
select pg_temp.ok('the child waits for a parent, not on the waiting list', pg_temp.mine('table', '31') ->> 'status' = 'awaiting_parent', true);
select pg_temp.ok('a child''s ask is not counted as waiting', (pg_temp.seen('table') ->> 'waiting')::int = 2, true);
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot say yes for a child on the waiting list', format('select public.answer_community_signup(%L, true)', pg_temp.signup('table', '31')));
select pg_temp.as_member('41');
select pg_temp.works('a parent says yes while it is full', format('select public.answer_community_signup(%L, true)', pg_temp.signup('table', '31')));
select pg_temp.ok('the parent''s yes puts the child on the waiting list', pg_temp.mine('table', '31') ->> 'status' = 'waiting', true);
select pg_temp.ok('the child is third in line', (pg_temp.mine('table', '31') ->> 'turn')::int = 3, true);
select pg_temp.ok('the parent''s yes is kept for when a place opens', (select parent_id = pg_temp.pid('41') from public.community_opportunity_signups where id = pg_temp.signup('table', '31')), true);

-- Who reads the waiting list.
select pg_temp.as_member('22');
select pg_temp.ok('the committee reads the waiting list', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('table')) where status = 'waiting') = 3, true);
select pg_temp.ok('the waiting list comes after the places, in the order they joined',
  (select array_agg(profile_id order by n) from (select profile_id, row_number() over () as n from public.community_opportunity_signups_of(pg_temp.opp('table'))) t)
    = array[pg_temp.pid('32'), pg_temp.pid('51'), pg_temp.pid('52'), pg_temp.pid('31')], true);
select pg_temp.ok('nobody waiting can be confirmed as having come', (select bool_or(can_decide) from public.community_opportunity_signups_of(pg_temp.opp('table')) where status = 'waiting'), false);
select pg_temp.as_member('01');
select pg_temp.ok('an admin reads the waiting list', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('table')) where status = 'waiting') = 3, true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach who is not named reads no waiting list', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('table'))) = 0, true);
select pg_temp.as_member('13');
select pg_temp.ok('a manager reads no waiting list', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('table'))) = 0, true);
select pg_temp.as_member('14');
select pg_temp.ok('a physio reads no waiting list', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('table'))) = 0, true);
select pg_temp.as_member('21');
select pg_temp.ok('a committee member whose check expired reads no waiting list', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('table'))) = 0, true);
select pg_temp.as_member('52');
select pg_temp.ok('an athlete waiting reads no names', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('table'))) = 0, true);
select pg_temp.ok('an athlete waiting sees only their own turn', jsonb_array_length(pg_temp.seen('table') -> 'people') = 1, true);
select pg_temp.as_member('41');
select pg_temp.ok('a parent sees only their child''s turn', jsonb_array_length(pg_temp.seen('table') -> 'people') = 1 and (pg_temp.mine('table', '31') ->> 'turn')::int = 3, true);

-- Leaving the list.
select pg_temp.as_member('52');
select pg_temp.fails('an athlete cannot take a teammate off the waiting list', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('table', '51')));
select pg_temp.as_member('51');
select pg_temp.works('an athlete leaves the waiting list', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('table', '51')));
select pg_temp.as_member('52');
select pg_temp.ok('everyone behind moves up a turn', (pg_temp.mine('table', '52') ->> 'turn')::int = 1, true);
select pg_temp.ok('leaving the list gives nobody a place', pg_temp.state('table', '52') = 'waiting' and (pg_temp.seen('table') ->> 'taken')::int = 1, true);
select pg_temp.ok('nobody is told of a place yet', pg_temp.todos('52', 'community-opportunity-place:%') = 0, true);

-- A place opens: the first person waiting gets it and is told once.
select pg_temp.as_member('32');
select pg_temp.works('the athlete with the place withdraws', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('table', '32')));
select pg_temp.as_member('52');
select pg_temp.ok('the place goes to the first person waiting', pg_temp.mine('table', '52') ->> 'status' = 'confirmed', true);
select pg_temp.ok('with a place they have no turn', (pg_temp.mine('table', '52') ->> 'turn') is null, true);
select pg_temp.ok('they have a to-do that a place opened', pg_temp.todos('52', 'community-opportunity-place:%') = 1, true);
select pg_temp.ok('the to-do names no opportunity and nobody else', (select title = 'A place opened up for you' and detail not like '%Scoring%' from public.member_todos(pg_temp.pid('52')) where todo_key like 'community-opportunity-place:%'), true);
select pg_temp.ok('their tabs carry the place too', jsonb_array_length(public.community_hours_home() -> 'opportunities' -> 'places') = 1, true);
select pg_temp.ok('their own place carries no name', (public.community_hours_home() -> 'opportunities' -> 'places' -> 0 ->> 'full_name') is null, true);
select pg_temp.as_member('32');
select pg_temp.ok('the athlete who withdrew has no such to-do', pg_temp.todos('32', 'community-opportunity-place:%') = 0, true);
select pg_temp.as_member('41');
select pg_temp.ok('the child behind them still waits, now first', pg_temp.mine('table', '31') ->> 'status' = 'waiting' and (pg_temp.mine('table', '31') ->> 'turn')::int = 1, true);
select pg_temp.ok('the parent has no to-do while the child waits', pg_temp.todos('41', 'community-opportunity-place:%') = 0, true);
select pg_temp.as_member('22');
select pg_temp.ok('the committee has no such to-do', pg_temp.todos('22', 'community-opportunity-place:%') = 0, true);
select pg_temp.as_member('52');
select pg_temp.works('they open the list', 'select public.mark_community_opportunities_seen()');
select pg_temp.ok('the to-do has gone once they looked', pg_temp.todos('52', 'community-opportunity-place:%') = 0, true);
select pg_temp.ok('and the place is still theirs', pg_temp.mine('table', '52') ->> 'status' = 'confirmed', true);

-- More places: the child's turn comes, on the parent's earlier yes.
select pg_temp.as_member('22');
select pg_temp.works('the committee adds a second place', format($$select public.save_community_opportunity(%L, 'Scoring table', null, 'Club courts', public.club_today() + 2, '10:00', '12:00', 2, 2, false, null, null)$$, pg_temp.opp('table')));
select pg_temp.as_member('41');
select pg_temp.ok('the new place goes to the child who was waiting', pg_temp.mine('table', '31') ->> 'status' = 'confirmed', true);
select pg_temp.ok('the parent has a to-do naming the child', (select title = 'A place opened up for ' || public.member_display_name(pg_temp.pid('31')) from public.member_todos(pg_temp.pid('41')) where todo_key like 'community-opportunity-place:%'), true);
select pg_temp.ok('the parent''s tabs name the child', (public.community_hours_home() -> 'opportunities' -> 'places' -> 0 ->> 'full_name') is not null, true);
select pg_temp.as_member('31');
select pg_temp.ok('the child has the to-do too', pg_temp.todos('31', 'community-opportunity-place:%') = 1, true);
select pg_temp.as_member('11');
select pg_temp.ok('the child''s coach has no such to-do', pg_temp.todos('11', 'community-opportunity-place:%') = 0, true);

-- One run outside the club: a child keeps their turn but is passed over while
-- no club adult with a current check is named.
select pg_temp.as_member('32');
select pg_temp.works('an adult takes the only place on the fun run', pg_temp.sign('run', '32'));
select pg_temp.as_member('41');
select pg_temp.works('a parent puts their child on its waiting list', pg_temp.sign('run', '31'));
select pg_temp.ok('a parent signing up is the yes, and the child waits', pg_temp.mine('run', '31') ->> 'status' = 'waiting' and (pg_temp.mine('run', '31') ->> 'turn')::int = 1, true);
select pg_temp.as_member('51');
select pg_temp.works('an adult joins behind the child', pg_temp.sign('run', '51'));
select pg_temp.as_member('11');
select pg_temp.ok('the named club adult reads the waiting list for theirs', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('run')) where status = 'waiting') = 2, true);
select pg_temp.ok('the named club adult is told it is theirs', (pg_temp.seen('run') ->> 'supervising')::boolean, true);
select pg_temp.ok('the named club adult is not told so of another', (pg_temp.seen('table') ->> 'supervising')::boolean, false);
select pg_temp.as_member('22');
select pg_temp.ok('the committee is not the named club adult', (pg_temp.seen('run') ->> 'supervising')::boolean, false);
reset request.jwt.claim.sub;
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.pid('11');
select pg_temp.as_member('32');
select pg_temp.works('the adult with the place withdraws', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('run', '32')));
select pg_temp.as_member('51');
select pg_temp.ok('with the adult''s check lapsed the place passes the child by', pg_temp.mine('run', '51') ->> 'status' = 'confirmed', true);
select pg_temp.as_member('41');
select pg_temp.ok('the child keeps their turn', pg_temp.mine('run', '31') ->> 'status' = 'waiting' and (pg_temp.mine('run', '31') ->> 'turn')::int = 1, true);
reset request.jwt.claim.sub;
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.pid('11');

-- A member leaving the club frees their place.
delete from auth.users where id = pg_temp.pid('51');
select pg_temp.as_member('41');
select pg_temp.ok('a place freed by a member leaving goes to the next waiting', pg_temp.mine('run', '31') ->> 'status' = 'confirmed', true);

-- Nobody moves up once it has started, or after it is cancelled.
select pg_temp.as_member('32');
select pg_temp.works('an adult joins the fun run''s waiting list again', pg_temp.sign('run', '32'));
select pg_temp.ok('they wait', pg_temp.mine('run', '32') ->> 'status' = 'waiting', true);
reset request.jwt.claim.sub;
update public.community_opportunities set starts_at = now() - interval '1 hour', ends_at = now() + interval '1 hour' where id = pg_temp.opp('run');
select pg_temp.as_member('32');
select pg_temp.fails('nobody leaves the waiting list once it has started', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('run', '32')));
reset request.jwt.claim.sub;
update public.community_opportunity_signups set status = 'withdrawn' where id = pg_temp.signup('run', '31');
select pg_temp.ok('nobody moves up once it has started', pg_temp.state('run', '32') = 'waiting', true);
select pg_temp.as_member('22');
select pg_temp.fails('someone waiting cannot be confirmed as having come', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('run', '32')));
select pg_temp.works('the committee posts another with one place', pg_temp.post('Car park helpers', 1, false, null));
reset request.jwt.claim.sub;
insert into ids select 'park', id from public.community_opportunities where title = 'Car park helpers';
select pg_temp.as_member('32');
select pg_temp.works('an adult takes its place', pg_temp.sign('park', '32'));
select pg_temp.as_member('52');
select pg_temp.works('another waits for it', pg_temp.sign('park', '52'));
select pg_temp.as_member('22');
select pg_temp.works('the committee cancels it', format('select public.cancel_community_opportunity(%L)', pg_temp.opp('park')));
select pg_temp.as_member('32');
select pg_temp.works('the athlete with the place withdraws from the cancelled one', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('park', '32')));
select pg_temp.ok('nobody moves up on a cancelled one', pg_temp.state('park', '52') = 'waiting', true);
select pg_temp.ok('and nobody is told of a place', pg_temp.todos('52', 'community-opportunity-place:%') = 0, true);

-- The season's report: counts only, for the committee and admins.
select pg_temp.as_member('22');
select pg_temp.ok('the committee reads the report', (select count(*) from public.community_opportunities_report()) = 4, true);
select pg_temp.ok('the report counts places taken', (pg_temp.report('table') ->> 'signed_up')::int = 2, true);
select pg_temp.ok('the report counts who is waiting', (pg_temp.report('park') ->> 'waiting')::int = 1, true);
select pg_temp.ok('the report marks a cancelled one', (pg_temp.report('park') ->> 'cancelled')::boolean, true);
select pg_temp.ok('the report carries no names', not (pg_temp.report('table')::text like '%Lee Late%'), true);
reset request.jwt.claim.sub;
update public.community_opportunities set starts_at = now() - interval '3 hours', ends_at = now() - interval '1 hour' where id = pg_temp.opp('table');
select pg_temp.as_member('22');
select pg_temp.works('the committee confirms one athlete came', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('table', '52')));
select pg_temp.works('the committee marks the other as not there', format('select public.confirm_community_attendance(%L, false)', pg_temp.signup('table', '31')));
select pg_temp.ok('the report counts who came and who did not', (pg_temp.report('table') ->> 'came')::int = 1 and (pg_temp.report('table') ->> 'absent')::int = 1 and (pg_temp.report('table') ->> 'unconfirmed')::int = 0, true);
select pg_temp.as_member('01');
select pg_temp.ok('an admin reads the report', (select count(*) from public.community_opportunities_report()) = 4, true);
select pg_temp.as_member('21');
select pg_temp.ok('a committee member whose check expired reads no report', (select count(*) from public.community_opportunities_report()) = 0, true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach reads no report', (select count(*) from public.community_opportunities_report()) = 0, true);
select pg_temp.as_member('13');
select pg_temp.ok('a manager reads no report', (select count(*) from public.community_opportunities_report()) = 0, true);
select pg_temp.as_member('14');
select pg_temp.ok('a physio reads no report', (select count(*) from public.community_opportunities_report()) = 0, true);
select pg_temp.as_member('32');
select pg_temp.ok('an athlete reads no report', (select count(*) from public.community_opportunities_report()) = 0, true);
select pg_temp.as_member('41');
select pg_temp.ok('a parent reads no report', (select count(*) from public.community_opportunities_report()) = 0, true);
reset request.jwt.claim.sub;
update public.community_opportunities set season = public.conduct_season() - 1 where id = pg_temp.opp('bee');
select pg_temp.as_member('22');
select pg_temp.ok('an earlier season''s opportunity is not on this season''s report', (select count(*) from public.community_opportunities_report()) = 3, true);

-- Off again: nothing shows, and everything is kept.
reset request.jwt.claim.sub;
select pg_temp.feature(false);
select pg_temp.as_member('22');
select pg_temp.ok('off again: no report', (select count(*) from public.community_opportunities_report()) = 0, true);
select pg_temp.as_member('52');
select pg_temp.ok('off again: no to-dos', pg_temp.todos('52', 'community-opportunity-%') = 0, true);
select pg_temp.fails('off again: nobody joins a waiting list', pg_temp.sign('bee', '32'));
reset request.jwt.claim.sub;
select pg_temp.ok('off again: the waiting list is kept', (select count(*) from public.community_opportunity_signups where status = 'waiting') = 2, true);
