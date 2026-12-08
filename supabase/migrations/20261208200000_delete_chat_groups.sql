-- Chat groups: admins can delete a group they set up, for good (Matt, 8
-- December 2026: "Allow Admins to delete groups, but warn that this is perm
-- without an undo.").
--
-- Deleting takes the group away from everyone, its members, the admins'
-- list and the name check, and nothing can change it afterwards: no reopening,
-- renaming or saving (a trigger refuses any change to who is in a deleted
-- group, its name, or whether it's open). Only
-- groups an admin set up can be deleted; automatic and whole squad or team
-- groups can't.
--
-- Its posts are messages, so they are kept like every message (MSG-3) for the
-- keep periods in Keeping records (REC-1), for the Child Safety Officer and
-- Complaints Manager's message access and for concerns. Members' own copies
-- disappear with the group; a parent's copy of their child's post stays in
-- their inbox, as when a whole squad or team group is turned off.
--
-- Adds three nullable columns. No rows are changed or deleted.

begin;

alter table public.chat_groups
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references public.profiles (id) on delete set null,
  add column if not exists deleted_by_name text;

-- Nothing changes a deleted group.
create or replace function public.chat_group_deleted_stays()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Who is in it, its name and whether it's open stay as they were. (Removing
  -- a deleted account's id, as account deletion does, still works.)
  if old.deleted_at is not null and (
    (new.name, new.roles, new.team_ids, new.club_roles, new.posts, new.coach_titles,
      new.closed_at, new.deleted_at, new.kind)
    is distinct from
    (old.name, old.roles, old.team_ids, old.club_roles, old.posts, old.coach_titles,
      old.closed_at, old.deleted_at, old.kind)
  ) then
    raise exception 'This group was deleted and can''t be changed';
  end if;
  return new;
end;
$$;

revoke execute on function public.chat_group_deleted_stays() from public, anon, authenticated;

drop trigger if exists chat_group_deleted_stays on public.chat_groups;
create trigger chat_group_deleted_stays
  before update on public.chat_groups
  for each row execute function public.chat_group_deleted_stays();

create or replace function public.admin_delete_chat_group(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group public.chat_groups;
begin
  if not public.is_admin() then
    raise exception 'Only admins can delete chat groups';
  end if;
  select * into v_group from public.chat_groups g where g.id = p_id;
  if v_group.id is null or v_group.kind <> 'custom' then
    raise exception 'Only groups admins set up can be deleted';
  end if;
  if v_group.deleted_at is not null then
    raise exception 'This group was already deleted';
  end if;
  update public.chat_groups
  set deleted_at = now(),
    deleted_by = auth.uid(),
    deleted_by_name = public.member_display_name(auth.uid()),
    closed_at = coalesce(closed_at, now()),
    updated_at = now()
  where id = p_id;
end;
$$;

revoke execute on function public.admin_delete_chat_group(uuid) from public, anon;
grant execute on function public.admin_delete_chat_group(uuid) to authenticated;

-- The four places a group shows: a member's list, its posts, its members, and
-- a member's own copy of a post. As before, plus deleted groups gone.
create or replace function public.my_chat_groups()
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

create or replace function public.chat_group_posts(p_group_id uuid, p_before timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(id uuid, sender_id uuid, sender_name text, body text, created_at timestamp with time zone, mine boolean, body_removed boolean, removed_by_name text, read_count integer, recipient_count integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select * from (
    select m.id, m.sender_id, coalesce(m.sender_name, 'Club'),
      m.body,
      m.created_at,
      m.sender_id = auth.uid(),
      m.body_removed_at is not null,
      case when m.removed_at is not null then coalesce(m.removed_by_name, 'a coach') end,
      case when m.sender_id = auth.uid() then
        (select count(r.read_at)::int from public.message_recipients r where r.message_id = m.id) end,
      case when m.sender_id = auth.uid() then
        (select count(*)::int from public.message_recipients r where r.message_id = m.id) end
    from public.messages m
    where m.chat_group_id = p_group_id
      and (p_before is null or m.created_at < p_before)
      and not public.chat_post_hidden_from_me(m.id)
      and not public.chat_post_blocked_for_me(m.id)
      and public.chat_groups_on()
      and not exists (
        select 1 from public.chat_groups g
        where g.id = p_group_id
          and ((g.kind = 'team_all' and g.turned_on_at is null) or g.deleted_at is not null)
      )
      and not public.chat_minor_unguarded(auth.uid())
      and (
        (m.sender_id = auth.uid() and not public.is_stood_down())
        or (
          exists (
            select 1 from public.message_recipients r
            where r.message_id = m.id and r.profile_id = auth.uid() and r.chat_group_id = p_group_id
          )
          and public.is_message_recipient(m.id)
        )
      )
    order by m.created_at desc
    limit 50
  ) latest
  order by created_at;
$function$;

create or replace function public.chat_group_members(p_group_id uuid)
 RETURNS TABLE(profile_id uuid, full_name text, detail text, under_18 boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_group public.chat_groups;
  v_me public.profiles;
begin
  select * into v_group from public.chat_groups g where g.id = p_group_id;
  select * into v_me from public.profiles p where p.id = auth.uid();
  if v_group.id is null or v_me.id is null or v_me.status <> 'approved'
     or not public.chat_groups_on() or v_group.deleted_at is not null then
    return;
  end if;
  if not (
    (v_me.id in (select x from public.chat_group_people(v_group) x)
      and not public.is_minor(v_me.date_of_birth, v_me.under_17))
    or (v_group.kind = 'custom' and public.is_admin())
  ) then
    return;
  end if;

  return query
  select p.id, public.member_display_name(p.id),
    case
      when v_group.kind = 'custom' then null
      when v_group.kind = 'team_all' and not public.chat_group_in_own_role(v_group, p.id) then (
        -- "Parent or guardian of Jordan", and "posts for Sam" for a child under 18 with no account.
        select 'Parent or guardian of '
          || string_agg(public.member_display_name(c.id), ', ' order by public.member_display_name(c.id))
          || coalesce('; posts for ' || string_agg(public.member_display_name(c.id), ', '
            order by public.member_display_name(c.id)) filter (where c.no_sign_in and public.is_minor(c.date_of_birth, c.under_17)), '')
        from public.guardianships gs
        join public.team_members tm
          on tm.profile_id = gs.athlete_id and tm.team_id = v_group.team_id and tm.team_role = 'athlete'
        join public.profiles c on c.id = gs.athlete_id
        where gs.guardian_id = p.id
          and (public.is_minor(c.date_of_birth, c.under_17) or c.no_sign_in)
      )
      when v_group.kind = 'managers' then (
        select 'Manager, ' || string_agg(t.name, ', ' order by t.sort_order, t.name)
        from public.team_members tm join public.teams t on t.id = tm.team_id and not t.archived
        where tm.profile_id = p.id and tm.team_role = 'manager'
      )
      when exists (
        select 1 from public.team_captains tc
        where tc.team_id = v_group.team_id and tc.profile_id = p.id and v_group.kind = 'team_captains'
      ) then (
        select case tc.captain_role when 'captain' then 'Captain' else 'Vice captain' end
        from public.team_captains tc where tc.team_id = v_group.team_id and tc.profile_id = p.id
      )
      when exists (
        select 1 from public.team_members tm
        where tm.team_id = v_group.team_id and tm.profile_id = p.id
          and tm.team_role in ('coach', 'manager', 'physio')
      ) then (
        select string_agg(
          case tm.team_role when 'coach' then 'Coach' when 'manager' then 'Manager' else 'Physio' end,
          ', ')
        from public.team_members tm
        where tm.team_id = v_group.team_id and tm.profile_id = p.id
          and tm.team_role in ('coach', 'manager', 'physio')
      )
      when p.head_physio then 'Head Physio'
    end,
    public.is_minor(p.date_of_birth, p.under_17)
  from public.chat_group_people(v_group) x
  join public.profiles p on p.id = x
  order by 2;
end;
$function$;

create or replace function public.is_message_recipient(p_message_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.message_recipients
    where message_id = p_message_id and profile_id = auth.uid()
  ) and not exists (
    -- Guests and temporary volunteers never see messages, including ones
    -- from before. Members who are only physios see messages to their role,
    -- and whole-club messages only while admins send them those.
    select 1 from public.profiles
    where id = auth.uid()
      and (role in ('guest', 'volunteer') or (
        public.is_view_only_member(role, extra_roles)
        and not public.physios_get_club_messages()
        and not exists (
          select 1 from public.messages m
          where m.id = p_message_id
            and ((m.audience = 'role' and m.audience_role = 'physio')
              -- Physios in a squad or team get its messages.
              or m.audience = 'group'
              -- And the posts of chat groups they're in.
              or m.audience = 'chat')
        )
      ))
  ) and (
    not public.is_stood_down() or public.reached_me_outside_paused_roles(p_message_id)
  ) and not public.is_locked_child(auth.uid())
    -- Group posts stay hidden from a member under 18 until a verified parent
    -- or guardian is linked.
    and not (
      public.chat_minor_unguarded(auth.uid())
      and exists (select 1 from public.messages m where m.id = p_message_id and m.audience = 'chat')
    )
    -- A group post a coach hid stays only with its author, the group's
    -- coaches and the author's parents.
    and not public.chat_post_hidden_from_me(p_message_id)
    -- A member's own copy of a post in a whole squad or team group an admin
    -- turned off (20261205100000). A parent's copy in their inbox stays.
    and not exists (
      select 1
      from public.message_recipients r
      join public.chat_groups g on g.id = r.chat_group_id
      where r.message_id = p_message_id and r.profile_id = auth.uid()
        and ((g.kind = 'team_all' and g.turned_on_at is null) or g.deleted_at is not null)
    );
$function$;

-- Admins' list leaves deleted groups out.
create or replace function public.admin_chat_groups()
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
  coach_titles text[]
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
    g.created_by_name, g.created_at, g.closed_at, g.club_roles, g.posts, g.coach_titles
  from public.chat_groups g
  where g.kind = 'custom' and g.deleted_at is null and public.is_admin()
  order by g.closed_at is not null, lower(g.name);
$$;

commit;
