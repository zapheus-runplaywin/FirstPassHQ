-- Tests for award nominations and score cards:
-- 20261213800000_award_nominations_and_score_cards.sql (AWD-8, AWD-9).
-- Rules checked: only admins turn nominations and score cards on; voting
-- can't open before nominations close; the award's voters nominate (never
-- themselves, up to the number allowed), parents, physios and the rest
-- can't; members under 18 nominate without a reason; nobody but admins
-- sees nominations, and nobody sees who nominated whom; only nominated
-- people not taken off by an admin are on the ballot; the shortlist,
-- nominations and score card lock once anyone votes; a score card takes
-- whole numbers from 0 to its top score, skips are allowed, nobody scores
-- themselves, and 3-2-1 ballots are refused on it (and score cards on a
-- 3-2-1 award); results add the scores up. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
grant select on public.awards, public.award_groups, public.award_candidates, public.award_ballots,
  public.award_votes to authenticated;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails_with(label text, statement text, expected text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then
     return case when sqlerrm = expected then 'PASS ' else 'FAIL ' end || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.m(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.award(p_name text) returns uuid language sql as
$$ select id from public.awards where name = p_name $$;
create or replace function pg_temp.save_award(
  p_name text, p_club_wide boolean, p_per_group boolean, p_roles text[], p_nominees text,
  p_groups uuid[] default '{}', p_candidates text[] default '{}', p_points smallint[] default '{1}'
) returns uuid language sql as
$$ select public.admin_save_award(null, 2026, p_name, '', now() + interval '7 days', p_club_wide, p_per_group,
     p_roles, p_nominees::public.award_nominees, p_points, false, 48, 0::smallint, null, false, p_groups, p_candidates) $$;
create or replace function pg_temp.nominate(p_award text, p_picks uuid[], p_reasons text[] default null) returns void language sql as
$$ select public.save_award_nominations(pg_temp.award(p_award), null, p_picks, p_reasons) $$;
create or replace function pg_temp.score(p_award text, p_nominees uuid[], p_scores int[]) returns void language sql as
$$ select public.save_award_scores(pg_temp.award(p_award), pg_temp.m('a1'), null, false, p_nominees, p_scores::smallint[]) $$;
create or replace function pg_temp.umpire(p_name text) returns uuid language sql as
$$ select id from public.award_candidates where name = p_name $$;

select pg_temp.ok('anon cannot nominate', has_function_privilege('anon', 'public.save_award_nominations(uuid, uuid, uuid[], text[])', 'execute'), false);
select pg_temp.ok('anon cannot list nominations', has_function_privilege('anon', 'public.award_nomination_slots()', 'execute'), false);
select pg_temp.ok('anon cannot score', has_function_privilege('anon', 'public.save_award_scores(uuid, uuid, uuid, boolean, uuid[], smallint[])', 'execute'), false);
select pg_temp.ok('signed-in members cannot read nominations directly', has_table_privilege('authenticated', 'public.award_nominations', 'select'), false);
select pg_temp.ok('signed-in members cannot read removals directly', has_table_privilege('authenticated', 'public.award_nominee_removals', 'select'), false);
select pg_temp.ok('members cannot reach the internal ballot checks', has_function_privilege('authenticated', 'public.award_ballot_checks(uuid, uuid, uuid, boolean)', 'execute'), false);
select pg_temp.ok('members cannot reach everyone eligible', has_function_privilege('authenticated', 'public.award_eligible_rows(uuid, uuid)', 'execute'), false);
select pg_temp.ok('the admin list never names who nominated', (select pg_get_function_result('public.admin_award_nominations(uuid)'::regprocedure) !~* 'nominator|voter'), true);
select pg_temp.ok('a score card can hold more than five people', (select pg_get_constraintdef(oid) like '%200%' from pg_constraint where conname = 'award_votes_rank_check'), true);

-- ---------------------------------------------------------------------------
-- Setting up: admins only
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.works('admin creates an every-member award', $s$ select pg_temp.save_award('Club Person', true, false, '{member}', 'members') $s$);
select pg_temp.works('admin creates a listed-names award', $s$ select pg_temp.save_award('Best Umpire', true, false, '{member}', 'listed', '{}', '{Umpire One,Umpire Two}') $s$);
select pg_temp.works('admin creates a quiet award', $s$ select pg_temp.save_award('Quiet Award', true, false, '{member}', 'members') $s$);
select pg_temp.works('admin creates a squad award', $s$ select pg_temp.save_award('Squad Rating', false, true, '{athlete,coach,manager}', 'athletes', '{00000000-0000-0000-0000-0000000000a1}') $s$);
select pg_temp.works('admin creates a second squad award', $s$ select pg_temp.save_award('Squad Five', false, true, '{athlete,coach}', 'athletes', '{00000000-0000-0000-0000-0000000000a1}') $s$);
select pg_temp.ok('new awards have no nominations and no score card', (select bool_and(nominations_close_at is null and score_max is null and nominations_each = 1) from public.awards), true);

select pg_temp.as_member('11');
select pg_temp.fails_with('coach cannot turn nominations on', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() + interval '2 days', now() + interval '3 days'), 'Only admins can manage awards');
select pg_temp.fails_with('coach cannot turn a score card on', format('select public.admin_set_award_scores(%L, 10::smallint)', pg_temp.award('Squad Rating')), 'Only admins can manage awards');
select pg_temp.as_member('13');
select pg_temp.fails_with('manager cannot turn nominations on', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() + interval '2 days', now() + interval '3 days'), 'Only admins can manage awards');
select pg_temp.as_member('22');
select pg_temp.fails_with('committee cannot turn nominations on', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() + interval '2 days', now() + interval '3 days'), 'Only admins can manage awards');
select pg_temp.fails_with('committee cannot turn a score card on', format('select public.admin_set_award_scores(%L, 10::smallint)', pg_temp.award('Squad Rating')), 'Only admins can manage awards');
select pg_temp.as_member('32');
select pg_temp.fails_with('athlete cannot turn nominations on', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() + interval '2 days', now() + interval '3 days'), 'Only admins can manage awards');
select pg_temp.as_member('41');
select pg_temp.fails_with('guardian cannot turn nominations on', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() + interval '2 days', now() + interval '3 days'), 'Only admins can manage awards');
select pg_temp.fails_with('guardian cannot turn a score card on', format('select public.admin_set_award_scores(%L, 10::smallint)', pg_temp.award('Squad Rating')), 'Only admins can manage awards');
select pg_temp.as_member('14');
select pg_temp.fails_with('physio cannot turn nominations on', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() + interval '2 days', now() + interval '3 days'), 'Only admins can manage awards');
select pg_temp.ok('nobody but an admin changed anything', (select bool_and(nominations_close_at is null and score_max is null) from public.awards), true);

select pg_temp.as_member('01');
select pg_temp.fails_with('nominations cannot close after voting closes', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() + interval '8 days', now() + interval '8 days'), 'Nominations must close before voting closes');
select pg_temp.fails_with('voting cannot open before nominations close', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() + interval '2 days', now() + interval '1 day'), 'Voting can''t open before nominations close');
select pg_temp.fails_with('voting cannot open on save with nominations', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, null)', pg_temp.award('Club Person'), now() + interval '2 days'), 'Voting can''t open before nominations close');
select pg_temp.fails_with('each voter nominates at most 3', format('select public.admin_set_award_nominations(%L, %L, 4::smallint, %L)', pg_temp.award('Club Person'), now() + interval '2 days', now() + interval '3 days'), 'Each voter can nominate 1, 2 or 3 people');
select pg_temp.ok('a refused change leaves the award as it was', (select nominations_close_at is null and opens_at is null from public.awards where name = 'Club Person'), true);
select pg_temp.works('admin turns nominations on, one each', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() + interval '2 days', now() + interval '3 days'));
select pg_temp.works('admin turns nominations on, two each, voting when they close', format('select public.admin_set_award_nominations(%L, %L, 2::smallint, %L)', pg_temp.award('Best Umpire'), now() + interval '2 days', now() + interval '2 days'));
select pg_temp.works('admin turns nominations on for the quiet award', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Quiet Award'), now() + interval '2 days', now() + interval '2 days'));
select pg_temp.ok('nominations saved with when voting opens', (select nominations_each = 1 and opens_at > nominations_close_at from public.awards where name = 'Club Person'), true);
select pg_temp.fails_with('the old opening call cannot open voting before nominations close', format('select public.admin_set_award_opens(%L, null)', pg_temp.award('Club Person')), 'Voting can''t open before nominations close');
select pg_temp.works('an award without nominations still opens when saved', format('select public.admin_set_award_nominations(%L, null, null, null)', pg_temp.award('Squad Rating')));

-- ---------------------------------------------------------------------------
-- Who is asked to nominate
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.ok('admin is asked to nominate', exists (select 1 from public.award_nomination_slots() where award_id = pg_temp.award('Club Person')), true);
select pg_temp.ok('nobody is offered a vote while nominations are open', (select count(*) = 0 from public.award_slots() where award_id in (pg_temp.award('Club Person'), pg_temp.award('Best Umpire'))), true);
select pg_temp.as_member('11');
select pg_temp.ok('coach is asked to nominate', (select count(*) = 3 from public.award_nomination_slots()), true);
select pg_temp.ok('the coach''s to-do list asks for each nomination', (select count(*) = 3 from public.member_todos(pg_temp.m('11')) where todo_key like 'award-nominate:%' and title like 'Nominate for %'), true);
select pg_temp.ok('the slot says how many each', (select nominations_each = 2 and nominated = 0 from public.award_nomination_slots() where award_id = pg_temp.award('Best Umpire')), true);
select pg_temp.as_member('31');
select pg_temp.ok('under-18 athlete is asked to nominate', exists (select 1 from public.award_nomination_slots() where award_id = pg_temp.award('Club Person')), true);
select pg_temp.as_member('41');
select pg_temp.ok('guardian is not asked to nominate', (select count(*) = 0 from public.award_nomination_slots()), true);
select pg_temp.ok('guardian sees nobody to nominate', (select count(*) = 0 from public.award_nomination_choices(pg_temp.award('Club Person'), null)), true);
select pg_temp.ok('a parent gets no nomination to-do', (select count(*) = 0 from public.member_todos(pg_temp.m('41')) where todo_key like 'award-nominate:%'), true);
select pg_temp.as_member('14');
select pg_temp.ok('physio is not asked to nominate', (select count(*) = 0 from public.award_nomination_slots()), true);

-- ---------------------------------------------------------------------------
-- Nominating
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.works('coach nominates an adult athlete with a reason', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('32')], array['Always helps at junior training']) $s$);
select pg_temp.fails_with('coach cannot nominate two when one is allowed', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('32'), pg_temp.m('13')]) $s$, 'Nominate up to 1 person');
select pg_temp.fails_with('coach cannot nominate themselves', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('11')]) $s$, 'That person can''t be nominated for this award');
select pg_temp.ok('a nomination made leaves the to-do list', (select count(*) = 2 from public.member_todos(pg_temp.m('11')) where todo_key like 'award-nominate:%'), true);
select pg_temp.works('coach changes their nomination', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('13')]) $s$);
select pg_temp.ok('still one nomination from the coach', (select count(*) = 1 from public.award_nomination_choices(pg_temp.award('Club Person'), null) where nominated), true);
select pg_temp.ok('the coach sees their own nomination', (select bool_and(id = pg_temp.m('13')) from public.award_nomination_choices(pg_temp.award('Club Person'), null) where nominated), true);
select pg_temp.fails('coach cannot read the nominations table', 'set local role authenticated; select * from public.award_nominations');
reset role;
select pg_temp.fails_with('coach cannot nominate the same umpire twice', $s$ select pg_temp.nominate('Best Umpire', array[pg_temp.umpire('Umpire One'), pg_temp.umpire('Umpire One')]) $s$, 'Nominate each person once');
select pg_temp.fails_with('reasons must match the picks', $s$ select pg_temp.nominate('Best Umpire', array[pg_temp.umpire('Umpire One')], array['a', 'b']) $s$, 'Give one reason, or none, for each person');
select pg_temp.fails_with('a squad award needs a squad', $s$ select public.save_award_nominations(pg_temp.award('Club Person'), pg_temp.m('a1'), array[pg_temp.m('32')], null) $s$, 'This award has one winner for the club');
select pg_temp.fails_with('an award without nominations refuses them', $s$ select public.save_award_nominations(pg_temp.award('Squad Rating'), pg_temp.m('a1'), array[pg_temp.m('32')], null) $s$, 'This award has no nominations');

select pg_temp.as_member('31');
select pg_temp.fails_with('under-18 athlete cannot give a reason', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('32')], array['Best teammate']) $s$, 'Members under 18 nominate without a reason');
select pg_temp.ok('the refused nomination was not kept', (select count(*) = 0 from public.award_nomination_choices(pg_temp.award('Club Person'), null) where nominated), true);
select pg_temp.works('under-18 athlete nominates by name only', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('32')]) $s$);
select pg_temp.works('under-18 athlete may send empty reasons', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('32')], array['  ']) $s$);

select pg_temp.as_member('32');
select pg_temp.fails_with('a reason is at most 300 characters', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('11')], array[repeat('x', 301)]) $s$, 'Keep each reason to 300 characters');
select pg_temp.works('adult athlete nominates a coach with a reason', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('11')], array['Great coach']) $s$);
select pg_temp.works('adult athlete nominates two umpires', $s$ select pg_temp.nominate('Best Umpire', array[pg_temp.umpire('Umpire One'), pg_temp.umpire('Umpire Two')]) $s$);

select pg_temp.as_member('41');
select pg_temp.fails_with('guardian cannot nominate', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('32')]) $s$, 'You can''t nominate for this award');
select pg_temp.as_member('14');
select pg_temp.fails_with('physio cannot nominate', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('32')]) $s$, 'You can''t nominate for this award');

-- ---------------------------------------------------------------------------
-- Admins see counts and reasons, never who nominated; they shortlist
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.ok('coach sees no nominations list', (select count(*) = 0 from public.admin_award_nominations(pg_temp.award('Club Person'))), true);
select pg_temp.as_member('22');
select pg_temp.ok('committee sees no nominations list', (select count(*) = 0 from public.admin_award_nominations(pg_temp.award('Club Person'))), true);
select pg_temp.as_member('31');
select pg_temp.ok('athlete sees no nominations list', (select count(*) = 0 from public.admin_award_nominations(pg_temp.award('Club Person'))), true);
select pg_temp.as_member('01');
select pg_temp.ok('admin sees one row per nominee', (select count(*) = 3 from public.admin_award_nominations(pg_temp.award('Club Person'))), true);
select pg_temp.ok('admin sees the count for each', (select nominations = 1 from public.admin_award_nominations(pg_temp.award('Club Person')) where nominee_key = pg_temp.m('32')), true);
select pg_temp.ok('admin reads the adult''s reason', (select reasons = '{Great coach}' from public.admin_award_nominations(pg_temp.award('Club Person')) where nominee_key = pg_temp.m('11')), true);
select pg_temp.ok('the replaced reason is gone', (select reasons = '{}' from public.admin_award_nominations(pg_temp.award('Club Person')) where nominee_key = pg_temp.m('32')), true);
select pg_temp.as_member('11');
select pg_temp.fails_with('coach cannot take someone off the shortlist', format('select public.admin_set_award_nominee_removed(%L, null, %L, true)', pg_temp.award('Club Person'), pg_temp.m('13')), 'Only admins can manage awards');
select pg_temp.as_member('01');
select pg_temp.works('admin takes the manager off the shortlist', format('select public.admin_set_award_nominee_removed(%L, null, %L, true)', pg_temp.award('Club Person'), pg_temp.m('13')));
select pg_temp.works('taking them off twice is fine', format('select public.admin_set_award_nominee_removed(%L, null, %L, true)', pg_temp.award('Club Person'), pg_temp.m('13')));
select pg_temp.ok('admin sees them taken off', (select removed from public.admin_award_nominations(pg_temp.award('Club Person')) where nominee_key = pg_temp.m('13')), true);
select pg_temp.works('admin puts back and takes off again', format('select public.admin_set_award_nominee_removed(%L, null, %L, false), public.admin_set_award_nominee_removed(%L, null, %L, true)', pg_temp.award('Club Person'), pg_temp.m('13'), pg_temp.award('Club Person'), pg_temp.m('13')));
select pg_temp.fails_with('nominations cannot be turned off once people nominate', format('select public.admin_set_award_nominations(%L, null, null, null)', pg_temp.award('Club Person')), 'People have nominated, so nominations can''t be turned off');
select pg_temp.fails_with('the number each cannot go down once people nominate', format('select public.admin_set_award_nominations(%L, nominations_close_at, 1::smallint, opens_at) from public.awards where name = %L', pg_temp.award('Best Umpire'), 'Best Umpire'), 'People have nominated, so the number each can nominate can''t go down');
select pg_temp.works('nominations can close later before anyone votes', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() + interval '2 days 1 hour', now() + interval '3 days'));

-- ---------------------------------------------------------------------------
-- Voting on the shortlist
-- ---------------------------------------------------------------------------
update public.awards set nominations_close_at = now() - interval '2 hours', opens_at = now() - interval '1 hour'
where name in ('Club Person', 'Best Umpire', 'Quiet Award');
select pg_temp.as_member('11');
select pg_temp.ok('nominations are no longer asked for', (select count(*) = 0 from public.award_nomination_slots()), true);
select pg_temp.fails_with('nominations are refused once closed', $s$ select pg_temp.nominate('Club Person', array[pg_temp.m('32')]) $s$, 'Nominations have closed');
select pg_temp.ok('coach''s ballot holds only the nominated athlete', (select array_agg(id) = array[pg_temp.m('32')] from public.award_nominees(pg_temp.award('Club Person'), null)), true);
select pg_temp.fails_with('coach cannot vote for someone taken off', format('select public.save_award_ballot(%L, null, null, false, %L)', pg_temp.award('Club Person'), array[pg_temp.m('13')]), 'That nominee can''t be voted for in this award');
select pg_temp.works('coach votes for the nominee', format('select public.save_award_ballot(%L, null, null, false, %L)', pg_temp.award('Club Person'), array[pg_temp.m('32')]));
select pg_temp.as_member('32');
select pg_temp.ok('athlete''s ballot leaves themselves out', (select array_agg(id) = array[pg_temp.m('11')] from public.award_nominees(pg_temp.award('Club Person'), null)), true);
select pg_temp.as_member('22');
select pg_temp.ok('committee is offered the umpires vote', exists (select 1 from public.award_slots() where award_id = pg_temp.award('Best Umpire')), true);
select pg_temp.ok('an award nobody was nominated for offers no vote', exists (select 1 from public.award_slots() where award_id = pg_temp.award('Quiet Award')), false);
select pg_temp.as_member('01');
select pg_temp.fails_with('the shortlist is locked once people vote', format('select public.admin_set_award_nominee_removed(%L, null, %L, false)', pg_temp.award('Club Person'), pg_temp.m('13')), 'People have voted, so the shortlist can''t change');
select pg_temp.fails_with('nominations are locked once people vote', format('select public.admin_set_award_nominations(%L, %L, 1::smallint, %L)', pg_temp.award('Club Person'), now() - interval '3 hours', now() - interval '1 hour'), 'People have voted, so nominations can''t change');

-- ---------------------------------------------------------------------------
-- Score cards
-- ---------------------------------------------------------------------------
select pg_temp.as_member('01');
select pg_temp.fails_with('a club-wide award cannot have a score card', format('select public.admin_set_award_scores(%L, 10::smallint)', pg_temp.award('Club Person')), 'Score cards are for awards with a winner for each squad or team');
select pg_temp.fails_with('a score card goes up to 5 or 10', format('select public.admin_set_award_scores(%L, 7::smallint)', pg_temp.award('Squad Rating')), 'Score cards go up to 5 or 10');
select pg_temp.works('admin gives the squad award a score card out of 10', format('select public.admin_set_award_scores(%L, 10::smallint)', pg_temp.award('Squad Rating')));
select pg_temp.works('admin gives the second squad award a score card out of 5', format('select public.admin_set_award_scores(%L, 5::smallint)', pg_temp.award('Squad Five')));

select pg_temp.as_member('11');
select pg_temp.ok('coach is offered the score card', exists (select 1 from public.award_slots() where award_id = pg_temp.award('Squad Rating')), true);
select pg_temp.fails_with('a 3-2-1 ballot is refused on a score card', format('select public.save_award_ballot(%L, %L, null, false, %L)', pg_temp.award('Squad Rating'), pg_temp.m('a1'), array[pg_temp.m('31')]), 'This award uses a score card. Update FirstPass HQ to fill it in.');
select pg_temp.fails_with('a score card is refused on a 3-2-1 award', format('select public.save_award_scores(%L, null, null, false, %L, %L)', pg_temp.award('Club Person'), array[pg_temp.m('32')], '{5}'), 'This award is voted in places, not with a score card');
select pg_temp.fails_with('a score above the top is refused', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31')], array[11]) $s$, 'Scores go from 0 to 10');
select pg_temp.fails_with('a negative score is refused', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31')], array[-1]) $s$, 'Scores go from 0 to 10');
select pg_temp.fails_with('an empty score card is refused', $s$ select pg_temp.score('Squad Rating', '{}', '{}') $s$, 'Score at least one person');
select pg_temp.fails_with('each person needs one score', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31'), pg_temp.m('32')], array[5]) $s$, 'Give each person one score');
select pg_temp.fails_with('each person is scored once', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31'), pg_temp.m('31')], array[5, 6]) $s$, 'Score each person once');
select pg_temp.fails_with('a manager is not an athlete to score', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('13')], array[5]) $s$, 'That person can''t be scored in this award');
select pg_temp.works('coach scores both athletes', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31'), pg_temp.m('32')], array[8, 6]) $s$);
select pg_temp.ok('two scores kept, the points being the scores', (select array_agg(v.points order by v.rank) = '{8,6}' from public.award_votes v join public.award_ballots b on b.id = v.ballot_id where b.voter_id = pg_temp.m('11') and b.award_id = pg_temp.award('Squad Rating')), true);
select pg_temp.works('coach changes the card, skipping one athlete', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31')], array[9]) $s$);
select pg_temp.ok('still one ballot with one score', (select count(distinct b.id) = 1 and count(*) = 1 from public.award_ballots b join public.award_votes v on v.ballot_id = b.id where b.voter_id = pg_temp.m('11') and b.award_id = pg_temp.award('Squad Rating')), true);
select pg_temp.fails_with('a 5-point card refuses a 6', $s$ select pg_temp.score('Squad Five', array[pg_temp.m('31')], array[6]) $s$, 'Scores go from 0 to 5');
select pg_temp.works('a 5-point card takes a 5', $s$ select pg_temp.score('Squad Five', array[pg_temp.m('31')], array[5]) $s$);

select pg_temp.as_member('32');
select pg_temp.fails_with('athlete cannot score themselves', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('32')], array[10]) $s$, 'That person can''t be scored in this award');
select pg_temp.works('adult athlete scores a teammate', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31')], array[7]) $s$);
select pg_temp.as_member('31');
select pg_temp.works('under-18 athlete scores a teammate 0', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('32')], array[0]) $s$);
select pg_temp.as_member('13');
select pg_temp.works('manager scores the athletes', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31'), pg_temp.m('32')], array[4, 3]) $s$);
select pg_temp.as_member('41');
select pg_temp.fails_with('guardian cannot score', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31')], array[10]) $s$, 'You can''t vote for this award');
select pg_temp.as_member('14');
select pg_temp.fails_with('physio cannot score', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31')], array[10]) $s$, 'You can''t vote for this award');

select pg_temp.as_member('01');
select pg_temp.fails_with('the score card is locked once people score', format('select public.admin_set_award_scores(%L, null)', pg_temp.award('Squad Rating')), 'People have voted, so the ballot can''t change');
select pg_temp.works('saving the same score card again is fine', format('select public.admin_set_award_scores(%L, 10::smallint)', pg_temp.award('Squad Rating')));
update public.awards set closes_at = now() - interval '1 minute' where name = 'Squad Rating';
select pg_temp.as_member('11');
select pg_temp.fails_with('scores are refused once closed', $s$ select pg_temp.score('Squad Rating', array[pg_temp.m('31')], array[1]) $s$, 'Voting has closed');
select pg_temp.as_member('01');
select pg_temp.ok('results add up the scores', (select score = 20 and votes = 3 from public.award_results(pg_temp.award('Squad Rating')) where nominee_name = 'Jordan Junior'), true);
select pg_temp.ok('a score of 0 counts as a score', (select score = 3 and votes = 2 from public.award_results(pg_temp.award('Squad Rating')) where nominee_name = 'Kai Senior'), true);
select pg_temp.ok('the breakdown names nobody who scored', (select pg_get_function_result('public.award_vote_breakdown(uuid)'::regprocedure) !~* 'voter'), true);

-- ---------------------------------------------------------------------------
-- Record keeping: who nominated whom goes when who voted for whom does
-- ---------------------------------------------------------------------------
reset role;
update public.club_settings set retention_enabled = true where id;
update public.awards set closes_at = now() - interval '5 years' where name = 'Club Person';
select pg_temp.ok('the nightly clean-up still runs', (select (public.purge_expired_records() ->> 'enabled')::boolean), true);
select pg_temp.ok('who nominated whom is forgotten with who voted for whom', (select count(*) = 0 from public.award_nominations n where n.award_id = pg_temp.award('Club Person') and n.nominator_id is not null), true);
select pg_temp.ok('the nominations themselves are kept', (select count(*) > 0 from public.award_nominations n where n.award_id = pg_temp.award('Club Person')), true);
select pg_temp.ok('an open award keeps who nominated', (select count(*) > 0 from public.award_nominations n where n.award_id = pg_temp.award('Best Umpire') and n.nominator_id is not null), true);
select pg_temp.ok('members cannot run the earlier clean-up', has_function_privilege('authenticated', 'public.purge_expired_records_before_award_nominations()', 'execute'), false);
