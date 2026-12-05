-- Decisions from the messages and chat rules review (Matt, 5 December 2026).
--
-- Decision 1: admin groups with children need a coach or admin in them (Matt, 5 December
-- 2026, deciding mismatch 1 of the messages and chat rules review: "Can
-- adults post in admin groups with children but no coach?" "Need a coach or
-- admin in it").
--
-- An admin's group can take people from anywhere in the club (club-wide
-- roles, posts, squads, named people). Members under 18 already read only
-- there. Until now any adult in it could still post where those children
-- read, with no coach present. Now, while a member under 18 is in an
-- admin's group, nobody posts in it unless a coach (with a current check,
-- not stood down) or an admin is among its members; everyone reads only
-- meanwhile, told why. The automatic groups are unchanged: they already
-- let a child post only while a coach is in them, and their adults are
-- the squad's own staff.
--
-- Decision 4 (Matt, 5 December 2026, "Stop at 18"): a parent acts for a
-- child with no account only until the child turns 18, then reads only, and
-- only while the child has no account of their own.
--
-- Additive: one new function and five replaced ones; no rows change.

begin;

-- Whether an admin's group has a member under 18 and no coach or admin in it.
create or replace function public.chat_admin_group_unled(p_group public.chat_groups)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_group.kind = 'custom'
    and public.chat_group_has_minor(p_group)
    and not exists (
      select 1
      from public.chat_group_people(p_group) x
      join public.profiles p on p.id = x
      where ('admin' = any (public.roles_of(p.role, p.extra_roles)) and p.stood_down_at is null)
        or ('coach' = any (public.roles_of(p.role, p.extra_roles)) and public.chat_staff_ok(p.id))
    );
$$;

revoke execute on function public.chat_admin_group_unled(public.chat_groups) from public, anon, authenticated;

-- Decision 4 (Matt, 5 December 2026, "Stop at 18"): a parent acts for a
-- child with no account only while the child is under 18. From the child's
-- 18th birthday the parent stays in the group but reads only. Acting also
-- needs the child to have no account (no_sign_in); Matt, same day: "a parent
-- stops acting if the child creates an account". p_minor_only is kept for
-- callers but every child it counts is now under 18.
create or replace function public.chat_group_acts_for(
  p_group public.chat_groups,
  p_profile_id uuid,
  p_minor_only boolean default false
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_group.kind = 'team_all'
    and exists (
      select 1
      from public.team_members tm
      join public.profiles c on c.id = tm.profile_id and c.no_sign_in
      join public.guardianships gs on gs.athlete_id = c.id and gs.guardian_id = p_profile_id
      join public.profiles gp on gp.id = gs.guardian_id
        and gp.status = 'approved' and gp.verified_at is not null
      where tm.team_id = p_group.team_id and tm.team_role = 'athlete'
        and public.is_minor(c.date_of_birth, c.under_17)
    );
$$;

revoke execute on function public.chat_group_acts_for(public.chat_groups, uuid, boolean) from public, anon, authenticated;

create or replace function public.chat_can_post(p_group chat_groups, p_profile_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select p_group.closed_at is null
    and exists (select 1 from public.chat_group_people(p_group) x where x = p_profile_id)
    and (not public.chat_member_is_minor(p_profile_id)
      or (public.chat_group_coach_led(p_group) and not public.chat_minor_unguarded(p_profile_id)))
    -- In a whole squad or team group, parents and guardians read only,
    -- unless they act for a child with no account. Acting for a child under
    -- 18, they post only while a coach is in it, as the child would.
    and not public.chat_group_reader_only(p_group, p_profile_id)
    and (
      p_group.kind <> 'team_all'
      or public.chat_group_in_own_role(p_group, p_profile_id)
      or not public.chat_group_acts_for(p_group, p_profile_id, true)
      or public.chat_group_coach_led(p_group)
    )
    -- In an admin's group with a member under 18, nobody posts unless a
    -- coach or admin is in it (Matt, 5 December 2026).
    and not public.chat_admin_group_unled(p_group);
$function$;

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
    -- Its posts are kept, and come back if an admin turns it on again.
    where g.kind <> 'team_all' or g.turned_on_at is not null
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

create or replace function public.post_to_chat_group(p_group_id uuid, p_body text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_body text := btrim(coalesce(p_body, ''));
  v_sender public.profiles;
  v_group public.chat_groups;
  v_message_id uuid;
  v_count int;
begin
  select * into v_sender from public.profiles where id = auth.uid();
  if v_sender.id is null or v_sender.status <> 'approved' then
    raise exception 'Only approved members can post in groups';
  end if;
  if not public.chat_groups_on() then
    raise exception 'Chat groups are turned off for the club';
  end if;
  select * into v_group from public.chat_groups where id = p_group_id;
  if v_group.id is null then
    raise exception 'That group doesn''t exist';
  end if;
  if v_group.kind = 'team_all' and v_group.turned_on_at is null then
    raise exception 'An admin turned this group off. Its posts are kept, but nobody can add to it';
  end if;
  if v_group.closed_at is not null then
    raise exception 'This group is closed. Its posts are kept, but nobody can add to it';
  end if;
  if not exists (select 1 from public.chat_group_people(v_group) x where x = v_sender.id) then
    raise exception 'You''re not in this group';
  end if;
  if public.chat_group_reader_only(v_group, v_sender.id) then
    raise exception 'Parents and guardians read this group but don''t post in it';
  end if;
  if public.chat_admin_group_unled(v_group) and not public.chat_member_is_minor(v_sender.id) then
    raise exception 'Members under 18 are in this group, so posting needs a coach or admin in it';
  end if;
  if not public.chat_can_post(v_group, v_sender.id) and public.chat_group_acts_for(v_group, v_sender.id, true) then
    raise exception 'You can post for your child here only while a coach is in the group';
  end if;
  if not public.chat_can_post(v_group, v_sender.id) then
    raise exception 'Members under 18 can post only in their own squad''s or team''s groups while a coach is in them';
  end if;
  if v_body = '' then
    raise exception 'Write a message first';
  end if;
  if length(v_body) > 4000 then
    raise exception 'Messages can be up to 4000 characters';
  end if;

  insert into public.messages (sender_id, sender_name, body, audience, audience_label, chat_group_id)
  values (
    v_sender.id,
    coalesce(nullif(v_sender.full_name, ''), v_sender.email)
      -- A parent acting for their child with no account posts as "Pat for Jordan".
      || coalesce((
        select ' for ' || string_agg(public.member_display_name(c.id), ' and ' order by public.member_display_name(c.id))
        from public.team_members tm
        join public.profiles c on c.id = tm.profile_id and c.no_sign_in
        join public.guardianships gs on gs.athlete_id = c.id and gs.guardian_id = v_sender.id
        where v_group.kind = 'team_all' and tm.team_id = v_group.team_id and tm.team_role = 'athlete'
          and public.is_minor(c.date_of_birth, c.under_17)
          and not public.chat_group_in_own_role(v_group, v_sender.id)
      ), ''),
    v_body,
    'chat',
    public.chat_group_name(v_group),
    v_group.id
  )
  returning id into v_message_id;

  with people as (
    select x as id from public.chat_group_people(v_group) x
  )
  insert into public.message_recipients (
    message_id, profile_id, for_children, for_child_names, chat_group_id, inbox_state
  )
  select
    v_message_id,
    r.id,
    case when bool_or(r.child_id is null) then null
      else array_agg(r.child_id order by r.child_name, r.child_id) end,
    case when bool_or(r.child_id is null) then null
      else array_agg(r.child_name order by r.child_name, r.child_id) end,
    -- Members' own copies belong in Groups; a parent's copy in their Inbox.
    case when bool_or(r.child_id is null) then v_group.id end,
    -- A member who hid the group gets the post already marked read. Their
    -- receipt (read_at) stays empty until they open the group.
    case when bool_or(r.child_id is null) and exists (
      select 1 from public.chat_group_hidden h where h.group_id = v_group.id and h.profile_id = r.id
    ) then 'read' end
  from (
    select p.id, null::uuid as child_id, null::text as child_name from people p
    union all
    -- Parents and guardians of members under 18, the sender included, so a
    -- child's own posts reach their parents too.
    select g.guardian_id, c.id, public.member_display_name(c.id)
    from people pe
    join public.profiles c on c.id = pe.id
    join public.guardianships g on g.athlete_id = c.id
    join public.profiles gp on gp.id = g.guardian_id and gp.status = 'approved'
    where public.is_minor(c.date_of_birth, c.under_17)
  ) r
  where r.id <> v_sender.id
  group by r.id;

  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'Nobody else is in this group yet';
  end if;

  return v_message_id;
end;
$function$;

-- Decision 4: "posts for Sam" only while Sam is under 18.
CREATE OR REPLACE FUNCTION public.chat_group_members(p_group_id uuid)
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
     or not public.chat_groups_on() then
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

commit;
