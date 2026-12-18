-- Quicker chat group looks (Matt, 18 December 2026: "I have 8 chat groups and
-- was going in and updating the colours and icons for each and started
-- experiencing delays to the page loads").
--
-- my_chat_group_icons, which every Inbox load calls, skipped a group with no
-- icon or colour straight away, but for each group that had one it worked out
-- the group's people up to three times, for every group in the club, including
-- the many the member could never be in. So every look an admin gave a group
-- made every member's Inbox slower: on the 200-member sample club a coach's,
-- manager's, athlete's or parent's call took 2 ms with no looks, 25 to 70 ms
-- with eight and 110 to 170 ms with fifty, as long as the list of groups
-- itself. Now: 13 to 22 ms with eight and 20 to 46 ms with fifty.
--
-- It now uses the way my_chat_groups was made faster in 20261211200000: each
-- group's people once, and only for groups the member could be in or has
-- posts in. Admins, who are told every group's look, skip all of it.
--
-- admin_chat_group(id) gives one group admins set up, with its look, for the
-- admin's page of that group, which read every group (with its people counted
-- twice and its posts counted) and every look to show one.
--
-- The rules don't change: a member is told the looks of exactly the groups
-- they could see before (supabase/tests/setup/same-chat-groups.sql keeps the
-- old function word for word and compares the two for every sample member).
--
-- One function replaced and one added. No table or row changes.

begin;

create or replace function public.my_chat_group_icons()
returns table (group_id uuid, icon text, colour text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_paused boolean;
begin
  select * into v_me from public.profiles p where p.id = auth.uid();
  if v_me.id is null or v_me.status <> 'approved' or not public.chat_groups_on() then
    return;
  end if;

  -- Admins choose them, so are told every group's.
  if public.is_admin() then
    return query
    select g.id, g.icon, g.colour
    from public.chat_groups g
    where (g.icon is not null or g.colour is not null) and g.deleted_at is null;
    return;
  end if;

  -- As my_chat_groups(): nothing for a child with no verified parent or guardian.
  if public.chat_minor_unguarded(v_me.id) then
    return;
  end if;
  v_paused := public.is_stood_down();

  return query
  with groups as materialized (
    -- Each group's people, worked out once, for groups with a look only.
    select g.id, g.kind, g.icon, g.colour,
      array(select x from public.chat_group_people(g) x) as people
    from public.chat_groups g
    where (g.icon is not null or g.colour is not null)
      and g.deleted_at is null
      -- A whole squad or team group is gone for everyone while it's turned off.
      and (g.kind <> 'team_all' or g.turned_on_at is not null)
      -- Only groups the member could be in or have been in, as in
      -- chat_groups_seen (20261211200000): this only skips groups that could
      -- never show.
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
  )
  select g.id, g.icon, g.colour
  from groups g
  where
    -- In it now: an automatic group shows once someone else is in it, and
    -- coaches and physios only when it has a physio.
    (
      v_me.id = any (g.people)
      and (g.kind = 'custom' or cardinality(g.people) >= 2)
      and (g.kind <> 'team_physio' or exists (
        select 1 from unnest(g.people) x
        join public.profiles p on p.id = x
        where 'physio' = any (public.roles_of(p.role, p.extra_roles))
      ))
    )
    -- Or left it, while they can still read a post in it.
    or exists (
      select 1 from public.message_recipients r
      where r.profile_id = v_me.id and r.chat_group_id = g.id
        and public.is_message_recipient(r.message_id)
    )
    or (not v_paused and public.has_open_account() and exists (
      select 1 from public.messages m
      where m.chat_group_id = g.id and m.sender_id = v_me.id
    ));
end;
$$;

revoke execute on function public.my_chat_group_icons() from public, anon;
grant execute on function public.my_chat_group_icons() to authenticated;

-- One group admins set up, as admin_chat_groups gives it, with its icon and
-- colour. Nothing for anyone but an admin, or for a deleted or automatic group.
create or replace function public.admin_chat_group(p_id uuid)
returns table (
  id uuid,
  name text,
  roles public.app_role[],
  team_ids uuid[],
  people uuid[],
  member_count int,
  under_18_count int,
  post_count int,
  created_by_name text,
  created_at timestamptz,
  closed_at timestamptz,
  club_roles public.app_role[],
  posts text[],
  coach_titles text[],
  icon text,
  colour text
)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.name, g.roles, g.team_ids, g.people,
    (select count(*)::int from public.chat_group_people(g) x),
    (select count(*)::int from public.chat_group_people(g) x where public.chat_member_is_minor(x)),
    (select count(*)::int from public.messages m where m.chat_group_id = g.id),
    g.created_by_name, g.created_at, g.closed_at, g.club_roles, g.posts, g.coach_titles,
    g.icon, g.colour
  from public.chat_groups g
  where g.id = p_id and g.kind = 'custom' and g.deleted_at is null and public.is_admin();
$$;

revoke execute on function public.admin_chat_group(uuid) from public, anon;
grant execute on function public.admin_chat_group(uuid) to authenticated;

commit;
