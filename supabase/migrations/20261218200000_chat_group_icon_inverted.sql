-- Inverted colours for a chat group's circle (Matt, 17 December 2026:
-- "Rather than have a solid icon, instead have the ability to invert the
-- colours so the icon is transparent on the solid colour background. Toggle
-- on or off.").
--
-- An admin switches **Invert colours** on or off for a group: on, the circle
-- is filled with the group's colour and its icon is cut out of it, showing
-- what is behind the circle. The app no longer offers the solid circle (a
-- circle of colour with nothing in it); a group that already has one keeps
-- its row as it is, and the app draws it as the group icon inverted.
-- (docs/specs/messages-and-chat.md, MSG-19.)
--
-- Additive: one column with a default, one new function. my_chat_group_icons,
-- my_chat_group and admin_chat_group are recreated with the same rows and
-- rules and one more column, inverted (a function's columns can't change in place). Nothing is
-- rewritten: every group starts not inverted.

begin;

alter table public.chat_groups add column if not exists icon_inverted boolean not null default false;

-- Switches a chat group's inverted colours on or off. Admins only.
create or replace function public.admin_set_chat_group_inverted(p_group_id uuid, p_inverted boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can choose a chat group''s icon';
  end if;
  if not public.chat_groups_on() then
    raise exception 'Chat groups are turned off for the club';
  end if;
  update public.chat_groups
    set icon_inverted = coalesce(p_inverted, false), updated_at = now()
    where id = p_group_id;
  if not found then
    raise exception 'That group doesn''t exist';
  end if;
end;
$$;

revoke execute on function public.admin_set_chat_group_inverted(uuid, boolean) from public, anon;
grant execute on function public.admin_set_chat_group_inverted(uuid, boolean) to authenticated;

-- As 20261218100000_quicker_chat_group_looks.sql, with inverted, and a
-- group that is only inverted counts as having a look.
drop function if exists public.my_chat_group_icons();

create function public.my_chat_group_icons()
returns table (group_id uuid, icon text, colour text, inverted boolean)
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
    select g.id, g.icon, g.colour, g.icon_inverted
    from public.chat_groups g
    where (g.icon is not null or g.colour is not null or g.icon_inverted) and g.deleted_at is null;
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
    select g.id, g.kind, g.icon, g.colour, g.icon_inverted,
      array(select x from public.chat_group_people(g) x) as people
    from public.chat_groups g
    where (g.icon is not null or g.colour is not null or g.icon_inverted)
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
  select g.id, g.icon, g.colour, g.icon_inverted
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

-- As 20261211200000_faster_chat_groups.sql, with inverted.
drop function if exists public.my_chat_group(uuid);

create function public.my_chat_group(p_group_id uuid)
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
  colour text,
  inverted boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.*, g.icon, g.colour, g.icon_inverted
  from public.chat_groups_seen(p_group_id) s
  join public.chat_groups g on g.id = s.id
  where p_group_id is not null;
$$;

revoke execute on function public.my_chat_group(uuid) from public, anon;
grant execute on function public.my_chat_group(uuid) to authenticated;

-- As 20261218100000_quicker_chat_group_looks.sql, with inverted.
drop function if exists public.admin_chat_group(uuid);

create function public.admin_chat_group(p_id uuid)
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
  colour text,
  inverted boolean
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
    g.icon, g.colour, g.icon_inverted
  from public.chat_groups g
  where g.id = p_id and g.kind = 'custom' and g.deleted_at is null and public.is_admin();
$$;

revoke execute on function public.admin_chat_group(uuid) from public, anon;
grant execute on function public.admin_chat_group(uuid) to authenticated;

commit;
