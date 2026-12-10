-- Faster chat group lists (Matt, 10 December 2026: "The performance of the
-- app seems to have dropped"; "moving into a conversation is slow and
-- sometimes is blank or has a 'failed to load' message").
--
-- my_chat_groups worked out every group's people (chat_group_people) three
-- times, for every group in the club, and then whether the member could post,
-- remove posts and so on for every group, including the many they aren't in.
-- The open group called it every 15 seconds to read one group, and
-- my_chat_group_icons (20261210200000) called it again, so each Inbox load and
-- each refresh of an open group ran it twice (20261211100000 stops that). On a club's small database that
-- took seconds and sometimes ran out of time, which showed as an empty Inbox
-- or "This group didn't load".
--
-- The rules don't change: the same groups, the same answers, row for row
-- (supabase/tests/chat-groups-speed.sql compares the old and new answers for
-- every kind of member). Now:
--   - each group's people are worked out once, and the member's own rights
--     only for the groups they see;
--   - the last post is the newest one the member may read, found per group
--     from the newest down, not by reading every post;
--   - groups the member could never be in are skipped before any of that;
--   - my_chat_group(id) answers for one group, for the open group, with its
--     icon and colour, so the open group needs neither list.
--
-- Additive: one new internal function and one new function for the app;
-- my_chat_groups rewritten with the same results (my_chat_group_icons no
-- longer calls it since 20261211100000). No table or row changes.

begin;

-- The signed-in member's chat groups, or just one of them (p_only), with
-- the same columns as my_chat_groups. Internal: the app calls my_chat_groups
-- and my_chat_group.
create or replace function public.chat_groups_seen(p_only uuid)
returns table (
  id uuid,
  kind text,
  name text,
  team_id uuid,
  is_member boolean,
  can_post boolean,
  read_only_reason text,
  can_remove boolean,
  member_count int,
  hidden boolean,
  unread_count int,
  last_post_at timestamptz,
  last_post text,
  last_sender text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_minor boolean;
  v_paused boolean;
begin
  select * into v_me from public.profiles p where p.id = auth.uid();
  if v_me.id is null or v_me.status <> 'approved' or not public.chat_groups_on()
     or public.chat_minor_unguarded(v_me.id) then
    return;
  end if;
  v_minor := public.is_minor(v_me.date_of_birth, v_me.under_17);
  v_paused := public.is_stood_down();

  return query
  with groups as materialized (
    -- Each group's people, worked out once.
    select g as grp, g.id, g.kind, g.team_id, g.closed_at,
      array(select x from public.chat_group_people(g) x) as people
    from public.chat_groups g
    -- A whole squad or team group is gone for everyone while it's turned off.
    -- A group an admin deleted is gone for good (20261208200000).
    where (g.kind <> 'team_all' or g.turned_on_at is not null)
      and g.deleted_at is null
      and (p_only is null or g.id = p_only)
      -- Only groups the member could be in or have been in. Everyone in an
      -- automatic group is placed in its squad or team, or (a whole squad or
      -- team group) a parent or guardian of an athlete in it, or (coaches and
      -- physios) the Head Physio (chat_group_people); the rest are found by
      -- their posts. Admins' groups and the managers' group are always worked
      -- out. This only skips groups that could never show.
      and (
        g.kind in ('custom', 'managers')
        or exists (
          select 1 from public.team_members tm
          where tm.team_id = g.team_id and tm.profile_id = v_me.id
        )
        or (g.kind = 'team_all' and exists (
          select 1 from public.guardianships gs
          join public.team_members tm on tm.profile_id = gs.athlete_id and tm.team_id = g.team_id
          where gs.guardian_id = v_me.id
        ))
        or (g.kind = 'team_physio' and v_me.head_physio)
        or exists (
          select 1 from public.message_recipients r
          where r.profile_id = v_me.id and r.chat_group_id = g.id
        )
        or exists (
          select 1 from public.messages m
          where m.chat_group_id = g.id and m.sender_id = v_me.id
        )
      )
  ),
  counted as (
    select g.*,
      v_me.id = any (g.people) as member,
      cardinality(g.people) as n_people,
      -- Only a coaches-and-physios group needs a physio in it.
      case when g.kind = 'team_physio' then exists (
        select 1 from unnest(g.people) x
        join public.profiles p on p.id = x
        where 'physio' = any (public.roles_of(p.role, p.extra_roles))
      ) else false end as has_physio
    from groups g
  ),
  mine as materialized (
    select g.*
    from counted g
    -- The same tests as before, each only when the one before it didn't
    -- already show the group.
    where case
      -- An automatic group shows once someone else is in it; a group an admin
      -- set up shows to its members straight away.
      when g.member and (g.n_people >= 2 or g.kind = 'custom')
        and (g.kind <> 'team_physio' or g.has_physio) then true
      -- A group the member has left, while they can still read a post in it
      -- (a stood-down coach can't).
      when exists (
        select 1 from public.message_recipients r
        where r.profile_id = v_me.id and r.chat_group_id = g.id
          and public.is_message_recipient(r.message_id)
      ) then true
      when not v_paused and exists (
        select 1 from public.messages m
        where m.chat_group_id = g.id and m.sender_id = v_me.id
      ) then true
      else false
    end
  ),
  shown as (
    -- The member's own rights, only for the groups they see.
    select g.*,
      public.chat_group_name(g.grp) as group_name,
      public.chat_can_post(g.grp, v_me.id) as can_post_now,
      public.chat_can_remove(g.grp, v_me.id) as can_remove_now,
      public.chat_group_reader_only(g.grp, v_me.id) as reader_only,
      public.chat_admin_group_unled(g.grp) as unled,
      public.chat_group_coach_led(g.grp) as coach_led
    from mine g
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
  from shown g
  -- The newest post the member may read, looked for from the newest down.
  left join lateral (
    select m.created_at, m.body, m.sender_name
    from public.messages m
    where m.chat_group_id = g.id
      and not public.chat_post_hidden_from_me(m.id)
      and not public.chat_post_blocked_for_me(m.id)
      and ((m.sender_id = v_me.id and not v_paused)
      or exists (
        select 1 from public.message_recipients r
        where r.message_id = m.id and r.profile_id = v_me.id and r.chat_group_id = m.chat_group_id
      ))
    order by m.created_at desc, m.id desc
    limit 1
  ) lp on true
  order by lp.created_at desc nulls last, g.group_name;
end;
$$;

revoke execute on function public.chat_groups_seen(uuid) from public, anon, authenticated;

-- The signed-in member's groups, as before.
create or replace function public.my_chat_groups()
returns table (
  id uuid,
  kind text,
  name text,
  team_id uuid,
  is_member boolean,
  can_post boolean,
  read_only_reason text,
  can_remove boolean,
  member_count int,
  hidden boolean,
  unread_count int,
  last_post_at timestamptz,
  last_post text,
  last_sender text
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  -- A new squad or team gets its automatic groups the first time anyone looks.
  if exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'approved')
     and public.chat_groups_on() then
    perform public.ensure_automatic_chat_groups();
  end if;
  return query select * from public.chat_groups_seen(null);
end;
$$;

revoke execute on function public.my_chat_groups() from public, anon;
grant execute on function public.my_chat_groups() to authenticated;

-- One of the signed-in member's groups, for the open group: the same row
-- my_chat_groups gives for it, with its icon and colour. Nothing when the
-- member can't see it.
create or replace function public.my_chat_group(p_group_id uuid)
returns table (
  id uuid,
  kind text,
  name text,
  team_id uuid,
  is_member boolean,
  can_post boolean,
  read_only_reason text,
  can_remove boolean,
  member_count int,
  hidden boolean,
  unread_count int,
  last_post_at timestamptz,
  last_post text,
  last_sender text,
  icon text,
  colour text
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.*, g.icon, g.colour
  from public.chat_groups_seen(p_group_id) s
  join public.chat_groups g on g.id = s.id
  where p_group_id is not null;
$$;

revoke execute on function public.my_chat_group(uuid) from public, anon;
grant execute on function public.my_chat_group(uuid) to authenticated;

commit;
