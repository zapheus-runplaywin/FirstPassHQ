-- A season's content for the 200-member sample club (supabase/tests/setup/large-club.sql),
-- for timing screens by hand (docs/screen-speed.md): every feature on, a chat group for
-- every squad and team with 80 posts each, a season of messages, a year each way
-- of club and team events, and 90 days of check-ins. Sample people only.
-- Run with: psql -v feats="<feature keys>" -f fill.sql
\set ON_ERROR_STOP 1
select setseed(0.21);
update club_settings set features = (select jsonb_object_agg(k, true) from unnest(string_to_array(:'feats', ' ')) k) where id is not null;
do $$ declare t record; admin uuid := '00000000-0000-0000-0001-000000000001'; begin
  perform set_config('request.jwt.claim.sub', admin::text, false);
  for t in select id from teams loop
    begin perform admin_set_team_chat_group(t.id, true); exception when others then raise notice 'group %: %', t.id, sqlerrm; end;
  end loop;
end $$;
select count(*) as chat_groups from chat_groups;
-- Posts: 80 a group, from its coaches and adult athletes.
do $$ declare g record; p record; i int; ok int := 0; bad int := 0; begin
  for g in select id, team_id from chat_groups loop
    for i in 1..80 loop
      select tm.profile_id into p from team_members tm join profiles pr on pr.id = tm.profile_id
        where tm.team_id = g.team_id and (tm.team_role = 'coach' or (tm.team_role='athlete' and pr.date_of_birth < current_date - interval '18 years'))
        order by random() limit 1;
      if p is null then exit; end if;
      perform set_config('request.jwt.claim.sub', p.profile_id::text, false);
      begin perform post_to_chat_group(g.id, 'Post ' || i || ' about training this week, bring water and be on time.'); ok := ok + 1;
      exception when others then bad := bad + 1; end;
    end loop;
  end loop;
  raise notice 'posts ok % refused %', ok, bad;
end $$;
-- Messages: each coach sends 12 to their team, admins 30 to the club.
do $$ declare c record; i int; ok int := 0; bad int := 0; begin
  for c in select distinct on (tm.team_id) tm.team_id, tm.profile_id from team_members tm where tm.team_role = 'coach' loop
    perform set_config('request.jwt.claim.sub', c.profile_id::text, false);
    for i in 1..12 loop
      begin perform send_group_message('Team note ' || i || ': session times and what to bring.', 'group', null, c.team_id); ok := ok + 1;
      exception when others then bad := bad + 1; end;
    end loop;
  end loop;
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0001-000000000001', false);
  for i in 1..30 loop
    begin perform send_group_message('Club news ' || i || ': committee update for all members.', 'club', null, null); ok := ok + 1;
    exception when others then bad := bad + 1; raise notice '%', sqlerrm; end;
  end loop;
  raise notice 'messages ok % refused %', ok, bad;
end $$;
select set_config('request.jwt.claim.sub', '', false);
-- Spread messages and posts over the last 120 days, with most read.
update messages set created_at = now() - (random() * interval '120 days') where id is not null;
update message_recipients mr set created_at = m.created_at,
  read_at = case when random() < 0.85 then m.created_at + interval '1 hour' end
  from messages m where m.id = mr.message_id;
-- Calendars kept in HQ: club nights and games, weekly for a year each way.
insert into calendars (id, name, in_hq) values
  ('00000000-0000-0000-0009-000000000001', 'Club', true), ('00000000-0000-0000-0009-000000000002', 'Games', true);
insert into hq_calendar_events (calendar_id, title, starts_at, ends_at, status)
select c, case when c::text like '%1' then 'Club night' else 'Round game' end, d, d + interval '2 hours', 'on'
from unnest(array['00000000-0000-0000-0009-000000000001','00000000-0000-0000-0009-000000000002']::uuid[]) c,
     generate_series(date_trunc('week', now()) - interval '52 weeks', now() + interval '52 weeks', interval '1 week') d;
-- Team trainings twice a week for every team, a year each way.
insert into calendar_events (team_id, title, starts_at, ends_at, kind)
select t.id, 'Training', d, d + interval '90 minutes', 'training'
from teams t, generate_series(date_trunc('week', now()) - interval '52 weeks', now() + interval '52 weeks', interval '3 days 12 hours') d;
-- Check-ins: each athlete most days for 90 days, about one in ten low.
insert into check_ins (athlete_id, day, sleep, soreness, stress, mood)
select p.id, d::date, 3 + floor(random() * 3)::int, 3 + floor(random() * 3)::int, 3 + floor(random() * 3)::int,
  case when random() < 0.1 then 2 else 3 + floor(random() * 3)::int end from profiles p, generate_series(current_date - 90, current_date - 1, interval '1 day') d
where p.role = 'athlete' and random() < 0.7 on conflict do nothing;
-- A small, empty group a coach set up with one athlete: plan-group.json opens it.
insert into chat_groups (id, kind, name, people, created_by)
values ('00000000-0000-0000-00cc-000000000001', 'custom', 'Tiny',
  array['00000000-0000-0000-0001-000000000008', '00000000-0000-0000-0001-000000000098']::uuid[],
  '00000000-0000-0000-0001-000000000008') on conflict do nothing;
vacuum analyze;
select (select count(*) from messages) messages, (select count(*) from message_recipients) recipients,
  (select count(*) from hq_calendar_events) hq_events, (select count(*) from calendar_events) team_events, (select count(*) from check_ins) check_ins;
