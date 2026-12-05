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
-- only while the child has no account of their own. A parent entering their
-- child's new link code says it's their child with no account, and the new
-- sign-in moves onto the child's record (move_child_onto_new_account).
--
-- Decision 7 is wording in the app only.
--
-- Additive: three new functions and five replaced ones; no rows change
-- here. move_child_onto_new_account, when a parent uses it, removes only the
-- child's new, empty account record (Matt chose this, 5 December 2026).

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

-- ---------------------------------------------------------------------------
-- A child with no account gets one of their own (Matt, 5 December 2026: "a
-- parent stops acting if the child creates an account"; "Parent links it on
-- approval": when the parent enters their child's new link code, they say
-- it's the child already in the club with no account).
--
-- Rather than copy the child's history onto a second record, the new sign-in
-- moves onto the child's existing record: its email, password and Google or
-- Apple sign-in go across, the new, empty record is removed, and the child
-- signs in again to find their own squads, teams, records and parents
-- unchanged. From then the child is no longer "no account", so their parents
-- stop acting for them (chat_group_acts_for) and read only.
-- ---------------------------------------------------------------------------

-- The signed-in parent's children with no account, under 18, that a new
-- account could move onto.
create or replace function public.my_no_app_children()
returns table (id uuid, full_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, public.member_display_name(c.id)
  from public.guardianships gs
  join public.profiles me on me.id = gs.guardian_id
    and me.status = 'approved' and me.verified_at is not null
  join public.profiles c on c.id = gs.athlete_id
    and c.no_sign_in and c.status = 'approved'
    and public.is_minor(c.date_of_birth, c.under_17)
  where gs.guardian_id = auth.uid()
  order by 2;
$$;

revoke execute on function public.my_no_app_children() from public, anon;
grant execute on function public.my_no_app_children() to authenticated;

-- The parent enters the code their child sees in the app and names which of
-- their no-account children it is. Returns null when done, or why not.
create or replace function public.move_child_onto_new_account(p_code text, p_child_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_child public.profiles;
  v_new public.profiles;
  v_auth auth.users;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_row public.guardian_link_codes;
  v_max_failures constant integer := 5;
  v_window constant interval := interval '1 hour';
  v_failures integer;
  v_oldest timestamptz;
  v_name text;
  v_message_id uuid;
  t text;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null then
    raise exception 'Not signed in';
  end if;
  select * into v_child from public.profiles where id = p_child_id;
  if v_child.id is null or not v_child.no_sign_in or v_child.status <> 'approved'
     or not public.is_minor(v_child.date_of_birth, v_child.under_17)
     or v_me.status <> 'approved' or v_me.verified_at is null
     or not exists (
       select 1 from public.guardianships where guardian_id = v_me.id and athlete_id = v_child.id
     ) then
    raise exception 'Only a verified parent or guardian of a child with no account can do this';
  end if;
  v_name := public.member_display_name(v_child.id);

  select count(*), min(attempted_at) into v_failures, v_oldest
  from public.guardian_link_code_attempts
  where profile_id = v_me.id and attempted_at > now() - v_window;
  if v_failures >= v_max_failures then
    return 'Too many wrong codes. Try again in '
      || greatest(1, ceil(extract(epoch from (v_oldest + v_window - now())) / 60))::integer
      || ' minutes.';
  end if;

  select c.* into v_row from public.guardian_link_codes c
  where c.code = v_code and c.used_at is null and c.replaced_at is null and c.expires_at > now()
    and c.athlete_id not in (v_me.id, v_child.id)
    and public.waits_for_guardian(c.athlete_id);
  if v_row.id is null then
    insert into public.guardian_link_code_attempts (profile_id) values (v_me.id);
    return 'That code isn’t right, or it has expired. Check it with ' || v_name
      || ', or ask them to make a new one.';
  end if;

  select * into v_new from public.profiles where id = v_row.athlete_id;
  if v_new.no_sign_in or v_new.status not in ('pending', 'approved')
     or coalesce(v_new.requested_role, v_new.role) <> 'athlete'
     or v_new.role not in ('athlete', 'guest') or cardinality(coalesce(v_new.extra_roles, '{}')) > 0 then
    return 'That code isn’t from a new athlete account. Ask a club admin.';
  end if;
  if coalesce(v_new.date_of_birth, v_new.declared_date_of_birth) is distinct from v_child.date_of_birth then
    return 'The date of birth on the new account isn’t ' || v_name
      || '’s. If it is them, ask a club admin to check their date of birth.';
  end if;
  if public.on_legal_hold(v_new.id) then
    return 'A club admin needs to look at this account first. Ask a club admin.';
  end if;

  select * into v_auth from auth.users where id = v_new.id;
  -- Google, Apple and two-step sign-ins move with the account, where the
  -- database has them.
  foreach t in array array['identities', 'mfa_factors'] loop
    if to_regclass('auth.' || t) is not null then
      execute format('update auth.%I set user_id = $1 where user_id = $2', t)
        using v_child.id, v_new.id;
    end if;
  end loop;
  -- The new, empty record goes; its sessions end, so the child signs in again.
  delete from auth.users where id = v_new.id;
  delete from public.profiles where id = v_new.id;

  update auth.users
  set email = v_auth.email,
      email_confirmed_at = v_auth.email_confirmed_at,
      encrypted_password = v_auth.encrypted_password,
      raw_app_meta_data = coalesce(v_auth.raw_app_meta_data, '{}'::jsonb) - 'no_sign_in',
      banned_until = null,
      updated_at = now()
  where id = v_child.id;
  update public.profiles
  set no_sign_in = false,
      email = v_new.email
  where id = v_child.id;

  -- Admins, the child's parents and the child are told.
  insert into public.messages (sender_id, sender_name, body, audience, audience_label)
  values (
    null,
    'Club safeguarding',
    v_name || ' now signs in with their own account. '
      || coalesce(nullif(trim(v_me.full_name), ''), v_me.email) || ', their parent or guardian, confirmed it was them on '
      || to_char(public.club_today(), 'DD/MM/YYYY') || '. Their squads, teams and records are unchanged, '
      || 'and their parents now read their groups rather than posting for them. '
      || 'If this isn''t right, tell the club''s Child Safety Officer or an admin.',
    'notice',
    'Parents and guardians of ' || v_name
  )
  returning id into v_message_id;
  insert into public.message_recipients (message_id, profile_id)
  select v_message_id, r.id
  from (
    select p.id from public.profiles p
    where p.status = 'approved' and p.stood_down_at is null
      and 'admin' = any (public.roles_of(p.role, p.extra_roles))
    union
    select gs.guardian_id from public.guardianships gs where gs.athlete_id = v_child.id
    union
    select v_child.id
  ) r
  on conflict do nothing;

  return null;
end;
$$;

revoke execute on function public.move_child_onto_new_account(text, uuid) from public, anon;
grant execute on function public.move_child_onto_new_account(text, uuid) to authenticated;

commit;
