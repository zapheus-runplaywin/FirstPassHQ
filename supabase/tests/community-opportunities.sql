-- Tests for 20261211800000_community_opportunities.sql: community hours
-- opportunities (docs/specs/community-hours.md). Who posts, who signs up and
-- for whom, a parent's yes for a child, who sees the names, and who confirms
-- who came, for every kind of member, both ways. Run on a fresh database with
-- the migrations and seed-members.sql loaded. Prints one line per check.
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
-- One opportunity as the signed-in member sees it, and their person's row on it.
create or replace function pg_temp.seen(p_name text) returns jsonb language sql as
$$ select o from jsonb_array_elements(public.community_opportunities() -> 'opportunities') o where (o ->> 'id')::uuid = pg_temp.opp(p_name) $$;
create or replace function pg_temp.mine(p_name text, p_profile text) returns jsonb language sql as
$$ select p from jsonb_array_elements(pg_temp.seen(p_name) -> 'people') p where (p ->> 'profile_id')::uuid = pg_temp.pid(p_profile) $$;
create or replace function pg_temp.signup(p_name text, p_profile text) returns uuid language sql security definer as
$$ select id from public.community_opportunity_signups where opportunity_id = pg_temp.opp(p_name) and profile_id = pg_temp.pid(p_profile) $$;
create or replace function pg_temp.entry(p_name text, p_profile text) returns uuid language sql security definer as
$$ select entry_id from public.community_opportunity_signups where opportunity_id = pg_temp.opp(p_name) and profile_id = pg_temp.pid(p_profile) $$;
create or replace function pg_temp.todos(p_profile text, p_like text) returns bigint language sql as
$$ select count(*) from public.member_todos(pg_temp.pid(p_profile)) where todo_key like p_like $$;

insert into public.club_settings (id) values (true) on conflict do nothing;

-- Nothing can be read or written directly, and signed-out visitors call nothing.
select pg_temp.ok('members cannot read opportunities directly', has_table_privilege('authenticated', 'public.community_opportunities', 'select,insert,update,delete'), false);
select pg_temp.ok('members cannot read sign-ups directly', has_table_privilege('authenticated', 'public.community_opportunity_signups', 'select,insert,update,delete'), false);
select pg_temp.ok('members cannot read who looked directly', has_table_privilege('authenticated', 'public.community_opportunity_looks', 'select,insert,update,delete'), false);
select pg_temp.ok('signed-out visitors cannot list opportunities', has_function_privilege('anon', 'public.community_opportunities()', 'execute'), false);
select pg_temp.ok('signed-out visitors cannot sign up', has_function_privilege('anon', 'public.sign_up_for_community_opportunity(uuid, uuid)', 'execute'), false);
select pg_temp.ok('members cannot call the tracker''s summary on its own', has_function_privilege('authenticated', 'public.community_hours_tracker_home()', 'execute'), false);
select pg_temp.ok('signed-out visitors cannot read sign-ups', has_function_privilege('anon', 'public.community_opportunity_signups_of(uuid)', 'execute'), false);
select pg_temp.ok('members cannot call the names check themselves', has_function_privilege('authenticated', 'public.sees_community_signups(uuid)', 'execute'), false);

-- Off until an admin turns Community hours on.
select pg_temp.as_member('22');
select pg_temp.ok('off by default: no opportunities', public.community_opportunities() is null, true);
select pg_temp.fails('off by default: the committee cannot post', pg_temp.post('Junior clinic helpers', 2, false, null));
select pg_temp.ok('off by default: no adults to name', (select count(*) from public.community_opportunity_adults()) = 0, true);

select pg_temp.feature(true);

-- Posting: the committee and admins.
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot post', pg_temp.post('Junior clinic helpers', 2, false, null));
select pg_temp.ok('an athlete is told they cannot post', (public.community_opportunities() ->> 'can_post')::boolean, false);
select pg_temp.ok('an athlete gets no adults to name', (select count(*) from public.community_opportunity_adults()) = 0, true);
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot post', pg_temp.post('Junior clinic helpers', 2, false, null));
select pg_temp.as_member('41');
select pg_temp.fails('a parent cannot post', pg_temp.post('Junior clinic helpers', 2, false, null));
select pg_temp.as_member('21');
select pg_temp.fails('a committee member whose check expired cannot post', pg_temp.post('Junior clinic helpers', 2, false, null));
select pg_temp.as_member('22');
select pg_temp.ok('the committee is told it can post', (public.community_opportunities() ->> 'can_post')::boolean, true);
select pg_temp.fails('a name is needed', pg_temp.post('  ', 2, false, null));
select pg_temp.fails('no places at all is refused', pg_temp.post('Junior clinic helpers', 0, false, null));
select pg_temp.fails('a start in the past is refused', $$select public.save_community_opportunity(null, 'Junior clinic helpers', null, 'Club courts', public.club_today() - 1, '10:00', '12:00', 2, 2, false, null, null)$$);
select pg_temp.fails('ending before it starts is refused', $$select public.save_community_opportunity(null, 'Junior clinic helpers', null, 'Club courts', public.club_today() + 2, '12:00', '10:00', 2, 2, false, null, null)$$);
select pg_temp.fails('hours not in half hours are refused', $$select public.save_community_opportunity(null, 'Junior clinic helpers', null, 'Club courts', public.club_today() + 2, '10:00', '12:00', 1.2, 2, false, null, null)$$);
select pg_temp.fails('one run outside the club needs its organiser named', $$select public.save_community_opportunity(null, 'Fun run marshals', null, 'Kings Park', public.club_today() + 2, '10:00', '12:00', 2, null, true, ' ', null)$$);
select pg_temp.fails('the named club adult needs a current check', pg_temp.post('Fun run marshals', null, true, '12'));
select pg_temp.fails('the named club adult cannot be a child', pg_temp.post('Fun run marshals', null, true, '31'));
select pg_temp.ok('the adults to name have a current check', (select count(*) from public.community_opportunity_adults() where id in (pg_temp.pid('12'), pg_temp.pid('31'), pg_temp.pid('21'))) = 0, true);
select pg_temp.fails('an adult athlete cannot be named', pg_temp.post('Fun run marshals', null, true, '32'));
select pg_temp.fails('a physio cannot be named', pg_temp.post('Fun run marshals', null, true, '14'));
select pg_temp.ok('a coach with a current check can be named', (select count(*) from public.community_opportunity_adults() where id = pg_temp.pid('11')) = 1, true);

select pg_temp.works('the committee posts a club opportunity with two places', pg_temp.post('Junior clinic helpers', 2, false, null));
select pg_temp.works('the committee posts one run outside with nobody named', pg_temp.post('Fun run marshals', null, true, null));
select pg_temp.as_member('01');
select pg_temp.works('an admin posts one run outside with a club adult named', pg_temp.post('Charity sausage sizzle', null, true, '11'));
reset request.jwt.claim.sub;
insert into ids select 'clinic', id from public.community_opportunities where title = 'Junior clinic helpers';
insert into ids select 'run', id from public.community_opportunities where title = 'Fun run marshals';
insert into ids select 'sizzle', id from public.community_opportunities where title = 'Charity sausage sizzle';

-- What members see.
select pg_temp.as_member('32');
select pg_temp.ok('an athlete sees the three opportunities', jsonb_array_length(public.community_opportunities() -> 'opportunities') = 3, true);
select pg_temp.ok('an athlete sees places and none taken', (pg_temp.seen('clinic') ->> 'places')::int = 2 and (pg_temp.seen('clinic') ->> 'taken')::int = 0, true);
select pg_temp.ok('an athlete does not see names', (pg_temp.seen('clinic') ->> 'sees_names')::boolean, false);
select pg_temp.ok('an adult athlete is the only person they act for', jsonb_array_length(pg_temp.seen('clinic') -> 'people') = 1 and pg_temp.mine('clinic', '32') ->> 'relation' = 'self', true);
select pg_temp.ok('one run outside with nobody named is closed to under 18s', (pg_temp.seen('run') ->> 'takes_minors')::boolean, false);
select pg_temp.ok('one run outside with a club adult named takes under 18s', (pg_temp.seen('sizzle') ->> 'takes_minors')::boolean, true);
select pg_temp.as_member('41');
select pg_temp.ok('a parent acts for their child, not themselves', jsonb_array_length(pg_temp.seen('clinic') -> 'people') = 1 and pg_temp.mine('clinic', '31') ->> 'relation' = 'guardian', true);
select pg_temp.as_member('14');
select pg_temp.ok('a physio sees the list and acts for nobody', jsonb_array_length(pg_temp.seen('clinic') -> 'people') = 0, true);

-- New opportunities: one to-do for athletes and parents, gone once they look.
select pg_temp.ok('an athlete has one to-do for the new opportunities', pg_temp.todos('32', 'community-opportunity-new:%') = 1, true);
select pg_temp.ok('the to-do counts them and names none', (select title from public.member_todos(pg_temp.pid('32')) where todo_key like 'community-opportunity-new:%') = '3 new community hours opportunities', true);
select pg_temp.ok('a parent has the to-do too', pg_temp.todos('41', 'community-opportunity-new:%') = 1, true);
select pg_temp.as_member('41');
select pg_temp.ok('the parent''s tabs count the three new ones', (public.community_hours_home() -> 'opportunities' ->> 'new_count')::int = 3, true);
select pg_temp.as_member('11');
select pg_temp.ok('a coach''s tabs count none as new', (public.community_hours_home() -> 'opportunities' ->> 'new_count')::int = 0, true);
select pg_temp.as_member('22');
select pg_temp.ok('the poster''s tabs count none as new', (public.community_hours_home() -> 'opportunities' ->> 'new_count')::int = 0, true);
select pg_temp.ok('a coach has no such to-do', pg_temp.todos('11', 'community-opportunity-new:%') = 0, true);
select pg_temp.ok('the committee has no such to-do', pg_temp.todos('22', 'community-opportunity-new:%') = 0, true);
select pg_temp.as_member('32');
select pg_temp.works('an athlete opens the list', $$select public.mark_community_opportunities_seen()$$);
select pg_temp.ok('the to-do has gone once they looked', pg_temp.todos('32', 'community-opportunity-new:%') = 0, true);
select pg_temp.ok('the parent still has theirs', pg_temp.todos('41', 'community-opportunity-new:%') = 1, true);

-- Signing up: an adult athlete, in one step.
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot sign a teammate up', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('31')));
select pg_temp.works('an adult athlete signs up', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('32')));
select pg_temp.ok('they have a place straight away', pg_temp.mine('clinic', '32') ->> 'status' = 'confirmed', true);
select pg_temp.ok('one place is taken', (pg_temp.seen('clinic') ->> 'taken')::int = 1, true);
select pg_temp.fails('they cannot sign up twice', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('32')));
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot sign their athlete up', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('32')));
select pg_temp.fails('a coach has no hours, so cannot sign up', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('11')));
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot sign an athlete up', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('32')));

-- An athlete under 18: no place until a verified parent says yes.
select pg_temp.as_member('31');
select pg_temp.fails('a child cannot sign up for one run outside with nobody named', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('run'), pg_temp.pid('31')));
select pg_temp.works('a child asks to sign up', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('31')));
select pg_temp.ok('the child waits for a parent', pg_temp.mine('clinic', '31') ->> 'status' = 'awaiting_parent', true);
select pg_temp.ok('the child holds no place yet', (pg_temp.seen('clinic') ->> 'taken')::int = 1, true);
select pg_temp.fails('a child cannot say yes for themselves', format('select public.answer_community_signup(%L, true)', pg_temp.signup('clinic', '31')));
select pg_temp.fails('a child cannot ask twice', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('31')));
select pg_temp.ok('the parent has a to-do naming the child', (select count(*) from public.member_todos(pg_temp.pid('41')) where todo_key like 'community-opportunity-parent:%' and title like 'Say yes or no to %’s sign-up') = 1, true);
select pg_temp.ok('the to-do does not name the opportunity', (select count(*) from public.member_todos(pg_temp.pid('41')) where todo_key like 'community-opportunity-parent:%' and (title || detail) ilike '%clinic%') = 0, true);
select pg_temp.ok('the child has no such to-do', pg_temp.todos('31', 'community-opportunity-parent:%') = 0, true);
select pg_temp.as_member('41');
select pg_temp.ok('the parent''s tabs carry the child''s ask', jsonb_array_length(public.community_hours_home() -> 'opportunities' -> 'asks') = 1, true);
select pg_temp.as_member('31');
select pg_temp.ok('the child''s tabs carry no ask', jsonb_array_length(public.community_hours_home() -> 'opportunities' -> 'asks') = 0, true);
select pg_temp.as_member('22');
select pg_temp.fails('the committee cannot say yes for a child', format('select public.answer_community_signup(%L, true)', pg_temp.signup('clinic', '31')));
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot say yes for a child', format('select public.answer_community_signup(%L, true)', pg_temp.signup('clinic', '31')));
reset request.jwt.claim.sub;
update public.profiles set verified_at = null where id = pg_temp.pid('41');
select pg_temp.as_member('41');
select pg_temp.fails('an unverified parent cannot say yes', format('select public.answer_community_signup(%L, true)', pg_temp.signup('clinic', '31')));
select pg_temp.fails('an unverified parent cannot sign the child up', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('sizzle'), pg_temp.pid('31')));
select pg_temp.ok('an unverified parent has no to-do', pg_temp.todos('41', 'community-opportunity-parent:%') = 0, true);
reset request.jwt.claim.sub;
update public.profiles set verified_at = now() where id = pg_temp.pid('41');
select pg_temp.as_member('41');
select pg_temp.works('a verified parent says yes', format('select public.answer_community_signup(%L, true)', pg_temp.signup('clinic', '31')));
select pg_temp.ok('the child has a place', pg_temp.mine('clinic', '31') ->> 'status' = 'confirmed', true);
select pg_temp.ok('both places are taken', (pg_temp.seen('clinic') ->> 'taken')::int = 2, true);
select pg_temp.ok('the to-do has gone', pg_temp.todos('41', 'community-opportunity-parent:%') = 0, true);
select pg_temp.fails('a parent cannot answer twice', format('select public.answer_community_signup(%L, false)', pg_temp.signup('clinic', '31')));
select pg_temp.works('a parent signs the child up for one with a club adult named', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('sizzle'), pg_temp.pid('31')));
select pg_temp.ok('a parent signing up is the yes', pg_temp.mine('sizzle', '31') ->> 'status' = 'confirmed', true);
select pg_temp.fails('a parent cannot sign the child up where under 18s are not taken', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('run'), pg_temp.pid('31')));
select pg_temp.fails('a parent cannot sign themselves up', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('sizzle'), pg_temp.pid('41')));

-- Full: the next athlete joins the waiting list (community-waiting-list.sql).
reset request.jwt.claim.sub;
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.pid('51'), 'athlete.other@example.test', now());
update public.profiles set status = 'approved', full_name = 'Nico Other', role = 'athlete', date_of_birth = '2000-01-01', verified_at = now() where id = pg_temp.pid('51');
select pg_temp.as_member('51');
select pg_temp.works('a third athlete signs up to the full one', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('51')));
select pg_temp.ok('a third athlete finds it full and waits', pg_temp.mine('clinic', '51') ->> 'status' = 'waiting' and (pg_temp.seen('clinic') ->> 'taken')::int = 2, true);

-- Who sees the names.
select pg_temp.as_member('22');
select pg_temp.ok('the committee sees who signed up', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('clinic')) where status = 'confirmed') = 2, true);
select pg_temp.ok('the list marks the child', (select is_child from public.community_opportunity_signups_of(pg_temp.opp('clinic')) where profile_id = pg_temp.pid('31')), true);
select pg_temp.as_member('01');
select pg_temp.ok('an admin sees who signed up', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('clinic')) where status = 'confirmed') = 2, true);
select pg_temp.as_member('11');
select pg_temp.ok('the named club adult sees who signed up for theirs', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('sizzle'))) = 1, true);
select pg_temp.ok('the named club adult is told so', (pg_temp.seen('sizzle') ->> 'sees_names')::boolean, true);
select pg_temp.ok('a coach sees no names on another opportunity', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('clinic'))) = 0, true);
select pg_temp.fails('the named club adult cannot confirm who came', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('sizzle', '31')));
select pg_temp.as_member('32');
select pg_temp.ok('an athlete sees no names', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('clinic'))) = 0, true);
select pg_temp.ok('an athlete sees only their own sign-up', jsonb_array_length(pg_temp.seen('clinic') -> 'people') = 1, true);
select pg_temp.as_member('41');
select pg_temp.ok('a parent sees no names', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('clinic'))) = 0, true);
select pg_temp.as_member('13');
select pg_temp.ok('a manager sees no names', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('clinic'))) = 0, true);
select pg_temp.as_member('14');
select pg_temp.ok('a physio sees no names', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('clinic'))) = 0, true);
select pg_temp.as_member('21');
select pg_temp.ok('a committee member whose check expired sees no names', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('clinic'))) = 0, true);
-- The named adult's check lapses: no names, and under 18s are no longer taken.
reset request.jwt.claim.sub;
update public.profiles set wwcc_expires_on = public.club_today() - 1 where id = pg_temp.pid('11');
select pg_temp.as_member('11');
select pg_temp.ok('a named adult whose check lapsed sees no names', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('sizzle'))) = 0, true);
select pg_temp.as_member('32');
select pg_temp.ok('with the check lapsed it no longer takes under 18s', (pg_temp.seen('sizzle') ->> 'takes_minors')::boolean, false);
reset request.jwt.claim.sub;
update public.profiles set wwcc_expires_on = public.club_today() + 400 where id = pg_temp.pid('11');

-- Changing and withdrawing before it starts.
select pg_temp.as_member('22');
select pg_temp.fails('places cannot drop below those taken', format($$select public.save_community_opportunity(%L, 'Junior clinic helpers', null, 'Club courts', public.club_today() + 2, '10:00', '12:00', 2, 1, false, null, null)$$, pg_temp.opp('clinic')));
select pg_temp.fails('the club adult cannot be taken off while under 18s are signed up', format($$select public.save_community_opportunity(%L, 'Charity sausage sizzle', null, 'Club courts', public.club_today() + 2, '10:00', '12:00', 2, null, true, 'City Fun Run', null)$$, pg_temp.opp('sizzle')));
select pg_temp.works('the committee adds a third place', format($$select public.save_community_opportunity(%L, 'Junior clinic helpers', 'Bring a hat.', 'Club courts', public.club_today() + 2, '10:00', '12:00', 2, 3, false, null, null)$$, pg_temp.opp('clinic')));
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot change an opportunity', format($$select public.save_community_opportunity(%L, 'Junior clinic helpers', null, 'Club courts', public.club_today() + 2, '10:00', '12:00', 2, 3, false, null, null)$$, pg_temp.opp('clinic')));
select pg_temp.fails('a coach cannot cancel an opportunity', format('select public.cancel_community_opportunity(%L)', pg_temp.opp('clinic')));
select pg_temp.as_member('51');
select pg_temp.ok('the third place went to the athlete who was waiting', pg_temp.mine('clinic', '51') ->> 'status' = 'confirmed', true);
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot withdraw a teammate', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('clinic', '51')));
select pg_temp.as_member('51');
select pg_temp.works('an athlete withdraws before it starts', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('clinic', '51')));
select pg_temp.ok('their place is free again', (pg_temp.seen('clinic') ->> 'taken')::int = 2, true);
select pg_temp.fails('a withdrawn sign-up cannot be withdrawn again', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('clinic', '51')));
select pg_temp.works('they can sign up again', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('51')));
select pg_temp.as_member('41');
select pg_temp.works('a parent withdraws their child', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('sizzle', '31')));
select pg_temp.as_member('22');
select pg_temp.ok('a withdrawn sign-up is off the committee''s list', (select count(*) from public.community_opportunity_signups_of(pg_temp.opp('sizzle'))) = 0, true);
select pg_temp.ok('a withdrawn sign-up is kept', (select count(*) from public.community_opportunity_signups where opportunity_id = pg_temp.opp('sizzle') and status = 'withdrawn') = 1, true);

-- A parent says no.
select pg_temp.as_member('31');
select pg_temp.works('the child asks again for the sizzle', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('sizzle'), pg_temp.pid('31')));
select pg_temp.as_member('41');
select pg_temp.works('the parent says no', format('select public.answer_community_signup(%L, false)', pg_temp.signup('sizzle', '31')));
select pg_temp.ok('the child sees it was declined', pg_temp.mine('sizzle', '31') ->> 'status' = 'declined', true);
select pg_temp.ok('no place was taken', (pg_temp.seen('sizzle') ->> 'taken')::int = 0, true);

-- Before it starts nobody is confirmed as having come.
select pg_temp.as_member('22');
select pg_temp.fails('attendance cannot be confirmed before it starts', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('clinic', '32')));
select pg_temp.ok('no to-do to confirm who came yet', pg_temp.todos('22', 'community-opportunity-came:%') = 0, true);

-- It has finished.
reset request.jwt.claim.sub;
update public.community_opportunities set starts_at = now() - interval '3 hours', ends_at = now() - interval '1 hour' where id = pg_temp.opp('clinic');
select pg_temp.as_member('32');
select pg_temp.fails('an athlete cannot withdraw once it has started', format('select public.withdraw_from_community_opportunity(%L)', pg_temp.signup('clinic', '32')));
select pg_temp.fails('an athlete cannot confirm they came', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('clinic', '32')));
reset request.jwt.claim.sub;
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.pid('52'), 'athlete.late@example.test', now());
update public.profiles set status = 'approved', full_name = 'Lee Late', role = 'athlete', date_of_birth = '2000-01-01', verified_at = now() where id = pg_temp.pid('52');
select pg_temp.as_member('52');
select pg_temp.fails('nobody signs up once it has started', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('clinic'), pg_temp.pid('52')));
select pg_temp.as_member('41');
select pg_temp.fails('a parent cannot confirm their child came', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('clinic', '31')));
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot confirm who came', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('clinic', '32')));
select pg_temp.as_member('21');
select pg_temp.fails('a committee member whose check expired cannot confirm who came', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('clinic', '32')));
select pg_temp.as_member('22');
select pg_temp.fails('a finished opportunity cannot be changed', format($$select public.save_community_opportunity(%L, 'Junior clinic helpers', null, 'Club courts', public.club_today() + 2, '10:00', '12:00', 2, 3, false, null, null)$$, pg_temp.opp('clinic')));
select pg_temp.fails('a finished opportunity cannot be cancelled', format('select public.cancel_community_opportunity(%L)', pg_temp.opp('clinic')));
select pg_temp.ok('the committee has a to-do to confirm who came', pg_temp.todos('22', 'community-opportunity-came:%') = 1, true);
select pg_temp.ok('the committee''s tabs carry it too', jsonb_array_length(public.community_hours_home() -> 'opportunities' -> 'came') = 1, true);
select pg_temp.ok('the list says three are waiting', (pg_temp.seen('clinic') ->> 'to_confirm')::int = 3, true);
select pg_temp.ok('a coach has no such to-do', pg_temp.todos('11', 'community-opportunity-came:%') = 0, true);
-- A committee member who is also Jordan's guardian.
reset request.jwt.claim.sub;
insert into public.guardianships (guardian_id, athlete_id) values (pg_temp.pid('23'), pg_temp.pid('31'));
select pg_temp.as_member('23');
select pg_temp.fails('a committee member cannot confirm their own child came', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('clinic', '31')));
select pg_temp.ok('their own child cannot be decided by them in the list', (select can_decide from public.community_opportunity_signups_of(pg_temp.opp('clinic')) where profile_id = pg_temp.pid('31')), false);
select pg_temp.ok('their own child is not in their count', (pg_temp.seen('clinic') ->> 'to_confirm')::int = 2, true);
reset request.jwt.claim.sub;
delete from public.guardianships where guardian_id = pg_temp.pid('23');

select pg_temp.as_member('22');
select pg_temp.works('the committee confirms the adult athlete came', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('clinic', '32')));
select pg_temp.fails('it cannot be confirmed twice', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('clinic', '32')));
select pg_temp.works('the committee says the third athlete did not come', format('select public.confirm_community_attendance(%L, false)', pg_temp.signup('clinic', '51')));
select pg_temp.as_member('01');
select pg_temp.works('an admin confirms the child came', format('select public.confirm_community_attendance(%L, true)', pg_temp.signup('clinic', '31')));
reset request.jwt.claim.sub;
select pg_temp.ok('the hours logged themselves, approved', (select count(*) from public.community_hour_entries e join public.community_opportunity_signups s on s.entry_id = e.id where s.opportunity_id = pg_temp.opp('clinic') and e.status = 'approved' and e.hours = 2 and e.what = 'Junior clinic helpers, Club courts' and e.decided_by is not null) = 2, true);
select pg_temp.ok('the athlete who did not come has no hours', (select count(*) from public.community_hour_entries where profile_id = pg_temp.pid('51')) = 0, true);
select pg_temp.as_member('32');
select pg_temp.ok('the athlete''s approved hours went up by two', (select (p ->> 'approved_hours')::numeric from jsonb_array_elements(public.community_hours_home() -> 'people') p where (p ->> 'profile_id')::uuid = pg_temp.pid('32')) = 2, true);
select pg_temp.ok('the athlete sees they came', (pg_temp.mine('clinic', '32') ->> 'attended')::boolean, true);
select pg_temp.ok('the athlete sees the log as approved and not theirs to change', (select count(*) from public.community_hour_entries_of(pg_temp.pid('32')) where id = pg_temp.entry('clinic', '32') and status = 'approved' and not can_change) = 1, true);
select pg_temp.fails('the athlete cannot change hours logged this way', format($$select public.change_community_hours(%L, public.club_today(), 5, 'More than that')$$, pg_temp.entry('clinic', '32')));
select pg_temp.fails('the athlete cannot withdraw hours logged this way', format('select public.withdraw_community_hours(%L)', pg_temp.entry('clinic', '32')));
select pg_temp.ok('the committee''s to-do has gone', pg_temp.todos('22', 'community-opportunity-came:%') = 0, true);

-- Cancelling.
select pg_temp.as_member('22');
select pg_temp.works('the committee cancels one that has not happened', format('select public.cancel_community_opportunity(%L)', pg_temp.opp('run')));
select pg_temp.fails('it cannot be cancelled twice', format('select public.cancel_community_opportunity(%L)', pg_temp.opp('run')));
select pg_temp.as_member('52');
select pg_temp.ok('members see it as cancelled', (pg_temp.seen('run') ->> 'cancelled')::boolean, true);
select pg_temp.fails('nobody signs up for a cancelled one', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('run'), pg_temp.pid('52')));

-- Pilot teams only.
select pg_temp.as_member('01');
select pg_temp.works('an admin pilots it with Sample Team', $$select public.admin_set_pilot(array['communityHours'], array(select id from public.teams where name = 'Sample Team'))$$);
select pg_temp.as_member('52');
select pg_temp.ok('pilot: an athlete outside it has no opportunities', public.community_opportunities() is null, true);
select pg_temp.fails('pilot: an athlete outside it cannot sign up', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('sizzle'), pg_temp.pid('52')));
select pg_temp.as_member('22');
select pg_temp.ok('pilot: the committee keeps it', public.community_opportunities() is not null, true);
select pg_temp.as_member('01');
select pg_temp.works('an admin ends the pilot', $$select public.admin_set_pilot(array[]::text[], array[]::uuid[])$$);

-- At 18 the parent no longer acts for them.
select pg_temp.as_member('31');
select pg_temp.works('the child asks once more for the sizzle', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('sizzle'), pg_temp.pid('31')));
reset request.jwt.claim.sub;
update public.profiles set date_of_birth = public.club_today() - interval '18 years 1 day', under_17 = false where id = pg_temp.pid('31');
select pg_temp.as_member('41');
select pg_temp.fails('at 18 the parent no longer answers', format('select public.answer_community_signup(%L, true)', pg_temp.signup('sizzle', '31')));
select pg_temp.ok('at 18 the parent no longer has the to-do', pg_temp.todos('41', 'community-opportunity-parent:%') = 0, true);
select pg_temp.as_member('31');
select pg_temp.works('at 18 they sign up for themselves', format('select public.sign_up_for_community_opportunity(%L, %L)', pg_temp.opp('sizzle'), pg_temp.pid('31')));
select pg_temp.ok('and have a place straight away', pg_temp.mine('sizzle', '31') ->> 'status' = 'confirmed', true);

-- Turned off again: nothing shows, and everything is kept.
select pg_temp.feature(false);
select pg_temp.as_member('32');
select pg_temp.ok('off again: no opportunities', public.community_opportunities() is null, true);
select pg_temp.ok('off again: no to-dos', pg_temp.todos('41', 'community-opportunity-%') = 0, true);
reset request.jwt.claim.sub;
select pg_temp.ok('off again: every opportunity and sign-up is kept', (select count(*) from public.community_opportunities) = 3 and (select count(*) from public.community_opportunity_signups) >= 4, true);
