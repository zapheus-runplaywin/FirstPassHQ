-- Tests for 20261201110000_notice_stands_down_statisticians.sql: who a
-- barring Screening Unit notice stands down, for every kind of member, both
-- ways, and who may record one. Run on a fresh database with the migrations
-- and seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.m(n text) returns uuid language sql immutable as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', pg_temp.m(n)::text, false) $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.fails(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'FAIL ' || label || ' (no error)';
   exception when others then return 'PASS ' || label || ' (' || sqlerrm || ')'; end $$;
create or replace function pg_temp.works(label text, statement text) returns text language plpgsql as
$$ begin execute statement; return 'PASS ' || label;
   exception when others then return 'FAIL ' || label || ' (' || sqlerrm || ')'; end $$;
-- Records a negative notice about a member as Alex the admin (01).
create or replace function pg_temp.notice(n text, kind text default 'negative_notice') returns uuid language sql as
$$ select public.admin_record_screening_notice(pg_temp.m(n), kind, public.club_today(), 'Removed from the role the same day') $$;
create or replace function pg_temp.stood_down(n text) returns boolean language sql as
$$ select stood_down_at is not null from public.profiles where id = pg_temp.m(n) $$;
create or replace function pg_temp.open_stand_downs(n text) returns bigint language sql as
$$ select count(*) from public.stand_downs where profile_id = pg_temp.m(n) and lifted_at is null $$;

-- Sample people the seed has no one for: Rowan (51) only keeps the score,
-- Nico (52) only runs the stream, Sage (53) is a temporary helper, Tatum (54)
-- is a guest, and Kai the adult athlete (32) also keeps the score.
insert into auth.users (id, email, email_confirmed_at) values
  (pg_temp.m('51'), 'statistician@example.test', now()),
  (pg_temp.m('52'), 'studio@example.test', now()),
  (pg_temp.m('53'), 'helper@example.test', now()),
  (pg_temp.m('54'), 'guest@example.test', now()),
  (pg_temp.m('55'), 'statistician.two@example.test', now());
update public.profiles p set status = 'approved', full_name = v.name, role = v.role::public.app_role
from (values
  ('51', 'Rowan Stats', 'statistician'),
  ('52', 'Nico Studio', 'studio'),
  ('53', 'Sage Helper', 'volunteer'),
  ('54', 'Tatum Guest', 'guest'),
  ('55', 'Uma Stats', 'statistician')
) as v(n, name, role)
where p.id = pg_temp.m(v.n);
update public.profiles set extra_roles = '{statistician}' where id = pg_temp.m('32');

-- Who may record a notice: admins only, and never about themselves.
select pg_temp.as_member('11');
select pg_temp.fails('a coach cannot record a notice', $s$ select pg_temp.notice('51') $s$);
select pg_temp.as_member('13');
select pg_temp.fails('a manager cannot record a notice', $s$ select pg_temp.notice('51') $s$);
select pg_temp.as_member('14');
select pg_temp.fails('a physio cannot record a notice', $s$ select pg_temp.notice('51') $s$);
select pg_temp.as_member('22');
select pg_temp.fails('a committee member cannot record a notice', $s$ select pg_temp.notice('51') $s$);
select pg_temp.as_member('32');
select pg_temp.fails('an athlete who keeps the score cannot record a notice', $s$ select pg_temp.notice('51') $s$);
select pg_temp.as_member('31');
select pg_temp.fails('an athlete under 18 cannot record a notice', $s$ select pg_temp.notice('51') $s$);
select pg_temp.as_member('41');
select pg_temp.fails('a guardian cannot record a notice', $s$ select pg_temp.notice('51') $s$);
select pg_temp.as_member('51');
select pg_temp.fails('a statistician cannot record a notice', $s$ select pg_temp.notice('55') $s$);
select pg_temp.as_member('52');
select pg_temp.fails('a Studio operator cannot record a notice', $s$ select pg_temp.notice('51') $s$);
select pg_temp.as_member('53');
select pg_temp.fails('a temporary helper cannot record a notice', $s$ select pg_temp.notice('51') $s$);
select pg_temp.as_member('54');
select pg_temp.fails('a guest cannot record a notice', $s$ select pg_temp.notice('51') $s$);
select pg_temp.ok('nobody was stood down by a refused notice',
  (select count(*) = 0 from public.profiles where stood_down_at is not null), true);
select pg_temp.as_member('01');
select pg_temp.fails('an admin cannot record a notice about themselves', $s$ select pg_temp.notice('01') $s$);

-- An Other notice is only kept: nobody is stood down by it.
select pg_temp.works('an other notice about a statistician is recorded', $s$ select pg_temp.notice('55', 'other') $s$);
select pg_temp.ok('an other notice does not stand a statistician down', pg_temp.stood_down('55'), false);

-- A barring notice stands down every role a stand-down pauses.
select pg_temp.works('a negative notice about a coach is recorded', $s$ select pg_temp.notice('11') $s$);
select pg_temp.ok('a coach is stood down', pg_temp.stood_down('11'), true);
select pg_temp.works('an interim negative notice about a manager is recorded', $s$ select pg_temp.notice('13', 'interim_negative_notice') $s$);
select pg_temp.ok('a manager is stood down', pg_temp.stood_down('13'), true);
select pg_temp.works('an interstate decision about a physio is recorded', $s$ select pg_temp.notice('14', 'interstate_decision') $s$);
select pg_temp.ok('a physio is stood down', pg_temp.stood_down('14'), true);
select pg_temp.works('a negative notice about a committee member is recorded', $s$ select pg_temp.notice('22') $s$);
select pg_temp.ok('a committee member is stood down', pg_temp.stood_down('22'), true);
select pg_temp.works('a negative notice about another admin is recorded', $s$ select pg_temp.notice('02') $s$);
select pg_temp.ok('another admin is stood down', pg_temp.stood_down('02'), true);
select pg_temp.works('a negative notice about a temporary helper is recorded', $s$ select pg_temp.notice('53') $s$);
select pg_temp.ok('a temporary helper is stood down', pg_temp.stood_down('53'), true);
-- The two this migration adds.
select pg_temp.works('a negative notice about a statistician is recorded', $s$ select pg_temp.notice('51') $s$);
select pg_temp.ok('a statistician is stood down', pg_temp.stood_down('51'), true);
select pg_temp.ok('for the notice''s reason, with what the club did',
  (select reason = 'negative_notice' and note = 'Removed from the role the same day'
   from public.stand_downs where profile_id = pg_temp.m('51') and lifted_at is null), true);
select pg_temp.works('a cancelled card for a Studio operator is recorded', $s$ select pg_temp.notice('52', 'card_cancelled') $s$);
select pg_temp.ok('a Studio operator is stood down', pg_temp.stood_down('52'), true);
select pg_temp.ok('a cancelled card says so in the stand-down''s note',
  (select reason = 'other' and note like 'Card cancelled or suspended by the Screening Unit.%'
   from public.stand_downs where profile_id = pg_temp.m('52') and lifted_at is null), true);
select pg_temp.works('a negative notice about an athlete who keeps the score is recorded', $s$ select pg_temp.notice('32') $s$);
select pg_temp.ok('an athlete who also keeps the score is stood down', pg_temp.stood_down('32'), true);
select pg_temp.ok('the stood-down statistician no longer holds the role',
  (select set_config('request.jwt.claim.sub', pg_temp.m('51')::text, false) is not null and not public.has_role('statistician')), true);
select pg_temp.as_member('01');

-- Someone already stood down stays so, with one stand-down.
select pg_temp.works('a second notice about a stood-down statistician is recorded', $s$ select pg_temp.notice('51', 'interim_negative_notice') $s$);
select pg_temp.ok('still one open stand-down', pg_temp.open_stand_downs('51') = 1, true);

-- People with no role a stand-down pauses: recorded, not stood down.
select pg_temp.works('a negative notice about a guardian is recorded', $s$ select pg_temp.notice('41') $s$);
select pg_temp.ok('a guardian is not stood down', pg_temp.stood_down('41'), false);
select pg_temp.works('a negative notice about an athlete under 18 is recorded', $s$ select pg_temp.notice('31') $s$);
select pg_temp.ok('an athlete is not stood down', pg_temp.stood_down('31'), false);
select pg_temp.works('a negative notice about a guest is recorded', $s$ select pg_temp.notice('54') $s$);
select pg_temp.ok('a guest is not stood down', pg_temp.stood_down('54'), false);

-- Every notice is kept, and every barring one waits for the governing body.
select pg_temp.ok('all fourteen notices are kept', (select count(*) = 14 from public.screening_notices), true);
select pg_temp.ok('thirteen barring notices wait to be reported',
  (select notices_to_report = 13 from public.admin_safety_todos()), true);

-- The function is still only for signed-in members.
select pg_temp.ok('anon cannot call it',
  has_function_privilege('anon', 'public.admin_record_screening_notice(uuid, text, date, text)', 'execute'), false);
select pg_temp.ok('signed-in members can call it (and only admins get past the check)',
  has_function_privilege('authenticated', 'public.admin_record_screening_notice(uuid, text, date, text)', 'execute'), true);
