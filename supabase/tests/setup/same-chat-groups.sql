-- Included with \ir by the chat group tests, at a point where their sample
-- club has groups, posts, hidden posts, blocks, parents' copies and members
-- who left. Checks that my_chat_groups, rewritten to be faster in
-- 20261211200000_faster_chat_groups.sql, gives every sample member exactly the
-- rows it gave before (the function as it was in 20261208200000 is kept
-- here, word for word), and that my_chat_group(id) gives the same row for each
-- of them and nothing for any other group. Also checks that
-- my_chat_group_icons, made faster in 20261218100000_quicker_chat_group_looks.sql,
-- tells every sample member the looks of exactly the groups it told them
-- before, with every group given a look (the function as it was in
-- 20261213400000 is kept here, word for word). Runs in a transaction it rolls
-- back, so the including test carries on as it was.
begin;
update public.club_settings set features = coalesce(features, '{}') || '{"chatGroups": true}' where id;

-- my_chat_groups before 20261211200000.
create or replace function pg_temp.old_my_chat_groups()
 RETURNS TABLE(id uuid, kind text, name text, team_id uuid, is_member boolean, can_post boolean, read_only_reason text, can_remove boolean, member_count integer, hidden boolean, unread_count integer, last_post_at timestamp with time zone, last_post text, last_sender text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_me public.profiles;
  v_minor boolean;
begin
  select * into v_me from public.profiles p where p.id = auth.uid();
  if v_me.id is null or v_me.status <> 'approved' or not public.chat_groups_on()
     or public.chat_minor_unguarded(v_me.id) then
    return;
  end if;
  v_minor := public.is_minor(v_me.date_of_birth, v_me.under_17);
  perform public.ensure_automatic_chat_groups();

  return query
  with groups as (
    select g.*,
      public.chat_group_name(g) as group_name,
      public.chat_can_post(g, v_me.id) as can_post_now,
      public.chat_can_remove(g, v_me.id) as can_remove_now,
      public.chat_group_reader_only(g, v_me.id) as reader_only,
      public.chat_admin_group_unled(g) as unled,
      public.chat_group_coach_led(g) as coach_led,
      (select count(*)::int from public.chat_group_people(g) x) as n_people,
      v_me.id in (select x from public.chat_group_people(g) x) as member,
      exists (
        select 1 from public.chat_group_people(g) x
        join public.profiles p on p.id = x
        where 'physio' = any (public.roles_of(p.role, p.extra_roles))
      ) as has_physio
    from public.chat_groups g
    -- A whole squad or team group is gone for everyone while it's turned off.
    -- Its posts are kept, and come back if an admin turns it on again. A
    -- group an admin deleted is gone for good (20261208200000).
    where (g.kind <> 'team_all' or g.turned_on_at is not null)
      and g.deleted_at is null
  ),
  mine as (
    select g.*
    from groups g
    -- An automatic group shows once someone else is in it; a group an admin
    -- set up shows to its members straight away, even before anyone else is
    -- in it, so the admin who made it can find it.
    where (g.member and (g.n_people >= 2 or g.kind = 'custom')
        and (g.kind <> 'team_physio' or g.has_physio))
      -- A group the member has left, while they can still read a post in it
      -- (a stood-down coach can't).
      or exists (
        select 1 from public.message_recipients r
        where r.profile_id = v_me.id and r.chat_group_id = g.id
          and public.is_message_recipient(r.message_id)
      )
      or exists (
        select 1 from public.messages m
        where m.chat_group_id = g.id and m.sender_id = v_me.id and not public.is_stood_down()
      )
  ),
  last_posts as (
    select distinct on (m.chat_group_id) m.chat_group_id, m.created_at, m.body, m.sender_name
    from public.messages m
    join mine g on g.id = m.chat_group_id
    where not public.chat_post_hidden_from_me(m.id)
      and not public.chat_post_blocked_for_me(m.id)
      and ((m.sender_id = v_me.id and not public.is_stood_down())
      or exists (
        select 1 from public.message_recipients r
        where r.message_id = m.id and r.profile_id = v_me.id and r.chat_group_id = m.chat_group_id
      ))
    order by m.chat_group_id, m.created_at desc
  )
  select g.id, g.kind, g.group_name, g.team_id,
    g.member,
    g.can_post_now,
    case
      when g.closed_at is not null then 'closed'
      when not g.member then 'left'
      when g.reader_only then 'guardian'
      when v_minor and not g.coach_led then 'under_18'
      when g.unled then 'no_coach'
    end,
    g.can_remove_now,
    g.n_people,
    exists (select 1 from public.chat_group_hidden h where h.group_id = g.id and h.profile_id = v_me.id),
    (select count(*)::int from public.message_recipients r
      where r.profile_id = v_me.id and r.chat_group_id = g.id and r.unread
        and not public.chat_post_hidden_from_me(r.message_id)
        and not public.chat_post_blocked_for_me(r.message_id)),
    lp.created_at, lp.body, coalesce(lp.sender_name, 'Club')
  from mine g
  left join last_posts lp on lp.chat_group_id = g.id
  order by lp.created_at desc nulls last, g.group_name;
end;
$function$;


-- Whether only one post in the group has this time.
create or replace function pg_temp.speed_one_at(g uuid, at timestamptz) returns boolean language sql stable as
$f$ select count(*) <= 1 from public.messages m where m.chat_group_id = g and m.created_at = at $f$;

create temp table speed_answers (member uuid, old_rows bigint, new_rows bigint, differ bigint, single_differ bigint) on commit drop;
do $$
declare v uuid;
begin
  for v in select p.id from public.profiles p order by p.id loop
    perform set_config('request.jwt.claim.sub', v::text, true);
    create temp table speed_old on commit drop as select * from pg_temp.old_my_chat_groups();
    create temp table speed_new on commit drop as select * from public.my_chat_groups();
    create temp table speed_one on commit drop as
      select s.id, s.kind, s.name, s.team_id, s.is_member, s.can_post, s.read_only_reason,
        s.can_remove, s.member_count, s.hidden, s.unread_count, s.last_post_at, s.last_post, s.last_sender
      from public.chat_groups g, lateral public.my_chat_group(g.id) s;
    insert into speed_answers values (v,
      (select count(*) from speed_old),
      (select count(*) from speed_new),
      -- Every column; the last post's words and sender only where one post has
      -- that time (two posts in one instant may come in either order).
      (select count(*) from (
        (select id, kind, name, team_id, is_member, can_post, read_only_reason, can_remove,
           member_count, hidden, unread_count, last_post_at,
           case when pg_temp.speed_one_at(id, last_post_at) then last_post end,
           case when pg_temp.speed_one_at(id, last_post_at) then last_sender end from speed_old
         except all
         select id, kind, name, team_id, is_member, can_post, read_only_reason, can_remove,
           member_count, hidden, unread_count, last_post_at,
           case when pg_temp.speed_one_at(id, last_post_at) then last_post end,
           case when pg_temp.speed_one_at(id, last_post_at) then last_sender end from speed_new)
        union all
        (select id, kind, name, team_id, is_member, can_post, read_only_reason, can_remove,
           member_count, hidden, unread_count, last_post_at,
           case when pg_temp.speed_one_at(id, last_post_at) then last_post end,
           case when pg_temp.speed_one_at(id, last_post_at) then last_sender end from speed_new
         except all
         select id, kind, name, team_id, is_member, can_post, read_only_reason, can_remove,
           member_count, hidden, unread_count, last_post_at,
           case when pg_temp.speed_one_at(id, last_post_at) then last_post end,
           case when pg_temp.speed_one_at(id, last_post_at) then last_sender end from speed_old)) d),
      (select count(*) from ((select * from speed_new except all select * from speed_one)
        union all (select * from speed_one except all select * from speed_new)) d));
    drop table speed_old; drop table speed_new; drop table speed_one;
  end loop;
end $$;
select set_config('request.jwt.claim.sub', '', true);

select case when count(*) > 0 and sum(old_rows) > 0 and coalesce(sum(differ), 0) = 0 then 'PASS ' else 'FAIL ' end
  || 'faster my_chat_groups gives every member the same groups as before ('
  || count(*) || ' members, ' || sum(old_rows) || ' rows, ' || coalesce(sum(differ), 0) || ' different'
  || coalesce(': ' || string_agg(right(member::text, 4), ', ') filter (where differ > 0), '') || ')'
from speed_answers;
select case when count(*) > 0 and coalesce(sum(single_differ), 0) = 0 then 'PASS ' else 'FAIL ' end
  || 'my_chat_group gives each member the same row as their list, and nothing for other groups ('
  || coalesce(sum(single_differ), 0) || ' different'
  || coalesce(': ' || string_agg(right(member::text, 4), ', ') filter (where single_differ > 0), '') || ')'
from speed_answers;

-- my_chat_group_icons before 20261218100000.
create or replace function pg_temp.old_my_chat_group_icons()
 RETURNS TABLE(group_id uuid, icon text, colour text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select g.id, g.icon, g.colour
  from public.chat_groups g
  where (g.icon is not null or g.colour is not null)
    and g.deleted_at is null
    and public.chat_groups_on()
    and exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.status = 'approved'
    )
    and (
      -- Admins choose them, so are told every group's.
      public.is_admin()
      or (
        -- As my_chat_groups(): nothing for a child with no verified parent
        -- or guardian, or of a whole squad or team group that's turned off.
        not public.chat_minor_unguarded(auth.uid())
        and (g.kind <> 'team_all' or g.turned_on_at is not null)
        and (
          -- In it now: an automatic group shows once someone else is in it,
          -- and coaches and physios only when it has a physio.
          (
            auth.uid() in (select x from public.chat_group_people(g) x)
            and (g.kind = 'custom' or (select count(*) from public.chat_group_people(g) x) >= 2)
            and (g.kind <> 'team_physio' or exists (
              select 1 from public.chat_group_people(g) x
              join public.profiles p on p.id = x
              where 'physio' = any (public.roles_of(p.role, p.extra_roles))
            ))
          )
          -- Or left it, while they can still read a post in it.
          or exists (
            select 1 from public.message_recipients r
            where r.profile_id = auth.uid() and r.chat_group_id = g.id
              and public.is_message_recipient(r.message_id)
          )
          or exists (
            select 1 from public.messages m
            where m.chat_group_id = g.id and m.sender_id = auth.uid() and not public.is_stood_down() and public.has_open_account()
          )
        )
      )
    );
$function$;

-- Every group with a look, so every group counts. Rolled back at the end.
update public.chat_groups set colour = 'lime' where colour is null;
create temp table looks_answers (member uuid, old_rows bigint, differ bigint) on commit drop;
do $$
declare v uuid;
begin
  for v in select p.id from public.profiles p order by p.id loop
    perform set_config('request.jwt.claim.sub', v::text, true);
    insert into looks_answers values (v,
      (select count(*) from pg_temp.old_my_chat_group_icons()),
      (select count(*) from (
        (select * from pg_temp.old_my_chat_group_icons() except all select group_id, icon, colour from public.my_chat_group_icons())
        union all
        (select group_id, icon, colour from public.my_chat_group_icons() except all select * from pg_temp.old_my_chat_group_icons())) d));
  end loop;
end $$;
select set_config('request.jwt.claim.sub', '', true);
select case when count(*) > 0 and sum(old_rows) > 0 and coalesce(sum(differ), 0) = 0 then 'PASS ' else 'FAIL ' end
  || 'faster my_chat_group_icons tells every member the same looks as before ('
  || count(*) || ' members, ' || sum(old_rows) || ' rows, ' || coalesce(sum(differ), 0) || ' different'
  || coalesce(': ' || string_agg(right(member::text, 4), ', ') filter (where differ > 0), '') || ')'
from looks_answers;
rollback;
