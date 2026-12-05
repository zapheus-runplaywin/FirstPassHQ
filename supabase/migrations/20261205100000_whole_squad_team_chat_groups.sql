-- Whole squad and whole team chat groups (Matt, 5 December 2026: "Let's add a
-- feature in Chat Groups to turn on a chat group per team and per squad. Put
-- it in a submenu under Chat Groups. Each squad and team can be turned on and
-- off by admin, with a warning if there are unread messages. Ensure groups
-- with under 18s get a warning when turned on also, and include their
-- guardian in the chat if enabled.").
--
-- Until now the automatic groups of a squad or team were for its staff
-- (coaches and managers, coaches and physios, coaches and captains), and
-- athletes only met in groups an admin set up, where under 18s read only.
-- This adds a fourth automatic kind, 'team_all': everyone in one squad or
-- team. Unlike the others it is never made on its own: an admin turns it on,
-- one squad or team at a time, in Club setup > Chat groups > Squad and team
-- groups (admin_set_team_chat_group).
--
-- Who is in it, worked out afresh for every post (chat_group_people):
--   * the squad's or team's athletes, and its coaches, managers and physios
--     with a current check (chat_staff_ok, as in the other automatic groups;
--     physios too here, as the group has children in it);
--   * when the admin includes them (on unless they turn it off), the verified
--     parents and guardians of its athletes under 18. They read every post
--     but don't post or react (chat_group_reader_only, chat_can_post). A
--     parent who is also an athlete, coach, manager or physio of that squad or
--     team posts in that role;
--   * always, the verified parents and guardians of its athletes with no
--     account of their own (profiles.no_sign_in). They act for the child
--     (Matt, 5 December 2026: "Read only unless their child doesn't have an
--     account, then they are acting on behalf of. I expect this is likely for
--     children under 15 as many do not have phones"): they post and react,
--     named "Pat for Jordan", and for a child under 18 only while a coach is
--     in the group, as the child would.
--
-- Child safety (docs/security/privacy-and-social-media-assessment-2026-10-13.md,
-- section 2, "Whole squad and team groups", reassessed 5 December 2026). The
-- rules for under 18s in automatic groups (MSG-8 to MSG-12) all apply:
--   * a member under 18 posts only while one of its coaches is in it
--     (chat_group_coach_led now counts 'team_all'), and only with a verified
--     parent or guardian linked; their groups stay hidden until one is;
--   * every post in it still reaches the parents of each member under 18. A
--     parent who is in the group reads it there, once; one who isn't gets the
--     usual copy in their inbox, naming the child (post_to_chat_group already
--     sends one copy per person);
--   * the group's coaches hide posts, blocking and reactions work as in other
--     groups (reactions are left out of groups with under 18s by default);
--   * an under 18 never sees who else is in it (chat_group_members).
--
-- Turning a group off (turned_on_at null) hides it from everyone and stops
-- posts. Nothing is deleted: its posts stay messages, kept for the keep
-- periods and open to the Child Safety Officer's message access, and they
-- come back if it is turned on again. Admins see how many unread posts its
-- members have before they turn it off (admin_team_chat_groups).
--
-- Additive only: three new columns with defaults, two widened checks, new and
-- replaced functions. No rows change.

begin;

alter table public.chat_groups
  add column if not exists turned_on_at timestamptz,
  add column if not exists turned_on_by_name text,
  add column if not exists include_guardians boolean not null default true;

comment on column public.chat_groups.turned_on_at is
  'A whole squad or team group (kind team_all): when an admin turned it on; null while it is off.';
comment on column public.chat_groups.include_guardians is
  'A whole squad or team group: whether the verified parents and guardians of its athletes under 18 are in it, read only.';

alter table public.chat_groups drop constraint if exists chat_groups_kind_check;
alter table public.chat_groups add constraint chat_groups_kind_check
  check (kind in ('team_staff', 'team_captains', 'team_physio', 'team_all', 'managers', 'custom'));
alter table public.chat_groups drop constraint if exists chat_groups_team_kinds;
alter table public.chat_groups add constraint chat_groups_team_kinds
  check ((kind in ('team_staff', 'team_captains', 'team_physio', 'team_all')) = (team_id is not null));

-- ---------------------------------------------------------------------------
-- A parent or guardian acting for their child in a whole squad or team group:
-- the child is one of its athletes and has no account of their own
-- (profiles.no_sign_in, 20261120000000). With p_minor_only, only a child
-- under 18 counts.
-- ---------------------------------------------------------------------------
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
        and (not p_minor_only or public.is_minor(c.date_of_birth, c.under_17))
    );
$$;

revoke execute on function public.chat_group_acts_for(public.chat_groups, uuid, boolean) from public, anon, authenticated;

-- Whether someone is in a whole squad or team group in no role of their own
-- there: an athlete's, coach's, manager's or physio's place in that squad or
-- team, or acting for a child of theirs with no account (Matt, 5 December
-- 2026: "Read only unless their child doesn't have an account, then they are
-- acting on behalf of"). A parent or guardian in it only because their child
-- is reads every post but doesn't post or react.
create or replace function public.chat_group_in_own_role(p_group public.chat_groups, p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1 from public.team_members tm
      where tm.team_id = p_group.team_id and tm.profile_id = p_profile_id
        and tm.team_role in ('athlete', 'coach', 'manager', 'physio')
    );
$$;

revoke execute on function public.chat_group_in_own_role(public.chat_groups, uuid) from public, anon, authenticated;

create or replace function public.chat_group_reader_only(p_group public.chat_groups, p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_group.kind = 'team_all'
    and not public.chat_group_in_own_role(p_group, p_profile_id)
    and not public.chat_group_acts_for(p_group, p_profile_id);
$$;

revoke execute on function public.chat_group_reader_only(public.chat_groups, uuid) from public, anon, authenticated;

revoke execute on function public.chat_group_reader_only(public.chat_groups, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
create or replace function public.chat_group_people(p_group chat_groups)
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select distinct x.id
  from (
    -- Coaches of the squad or team, in every automatic team group.
    select tm.profile_id as id
    from public.team_members tm
    where p_group.kind in ('team_staff', 'team_captains', 'team_physio')
      and tm.team_id = p_group.team_id and tm.team_role = 'coach'
      and public.chat_staff_ok(tm.profile_id)
    union all
    -- A whole squad or team group, while an admin has it turned on
    -- (20261205100000): its athletes, coaches, managers and physios.
    select tm.profile_id
    from public.team_members tm
    where p_group.kind = 'team_all' and p_group.turned_on_at is not null
      and tm.team_id = p_group.team_id
      and (
        tm.team_role = 'athlete'
        -- Physios too, here only while they could work with children, since
        -- under 18s are in it (in the staff physio group there are none).
        or (tm.team_role in ('coach', 'manager', 'physio') and public.chat_staff_ok(tm.profile_id))
      )
    union all
    -- And, when the admin includes them, the verified parents and guardians
    -- of its athletes under 18, who read but don't post (chat_can_post).
    -- Parents of an athlete with no account are always in, acting for them.
    select gs.guardian_id
    from public.team_members tm
    join public.profiles c on c.id = tm.profile_id
    join public.guardianships gs on gs.athlete_id = c.id
    join public.profiles gp on gp.id = gs.guardian_id
    where p_group.kind = 'team_all' and p_group.turned_on_at is not null
      and tm.team_id = p_group.team_id and tm.team_role = 'athlete'
      and (
        (p_group.include_guardians and public.is_minor(c.date_of_birth, c.under_17))
        or c.no_sign_in
      )
      and gp.verified_at is not null
      and 'guardian' = any (public.roles_of(gp.role, gp.extra_roles))
    union all
    -- Its managers.
    select tm.profile_id
    from public.team_members tm
    where p_group.kind = 'team_staff'
      and tm.team_id = p_group.team_id and tm.team_role = 'manager'
      and public.chat_staff_ok(tm.profile_id)
    union all
    -- A team's captains and vice captains, while athletes in it.
    select tc.profile_id
    from public.team_captains tc
    join public.team_members tm
      on tm.team_id = tc.team_id and tm.profile_id = tc.profile_id and tm.team_role = 'athlete'
    where p_group.kind = 'team_captains' and tc.team_id = p_group.team_id
    union all
    -- Its physios, and every Head Physio.
    select tm.profile_id
    from public.team_members tm
    join public.profiles p on p.id = tm.profile_id and p.stood_down_at is null
    where p_group.kind = 'team_physio'
      and tm.team_id = p_group.team_id and tm.team_role = 'physio'
    union all
    select p.id
    from public.profiles p
    where p_group.kind = 'team_physio' and p.head_physio and p.stood_down_at is null
      and 'physio' = any (public.roles_of(p.role, p.extra_roles))
    union all
    -- Everyone managing a current squad or team.
    select tm.profile_id
    from public.team_members tm
    join public.teams t on t.id = tm.team_id and not t.archived
    where p_group.kind = 'managers' and tm.team_role = 'manager'
      and public.chat_staff_ok(tm.profile_id)
    union all
    -- An admin's group: roles across the club. Groups saved before
    -- 20261125200000 keep their roles there when no squads or teams are chosen.
    select p.id
    from public.profiles p
    where p_group.kind = 'custom'
      and public.roles_of(p.role, p.extra_roles) && (
        coalesce(p_group.club_roles, '{}')
        || case when cardinality(p_group.team_ids) = 0 then p_group.roles else '{}' end
      )
      and p.stood_down_at is null
    union all
    -- An admin's group: whoever is in the posts chosen now. The holders who
    -- can act, or the admins acting while none can (20261124200000).
    select h.profile_id
    from public.safeguarding_post_holders h
    where p_group.kind = 'custom'
      and h.post = any (coalesce(p_group.posts, '{}'))
      and public.in_safeguarding_post(h.post, h.profile_id)
    union all
    select p.id
    from public.profiles p
    cross join unnest(coalesce(p_group.posts, '{}')) x(post)
    where p_group.kind = 'custom'
      and x.post in ('child_safety_officer', 'complaints_manager', 'wwc_officer')
      and 'admin' = any (public.roles_of(p.role, p.extra_roles))
      and public.acting_in_safeguarding_post(x.post, p.id)
    union all
    -- The Head Physio.
    select p.id
    from public.profiles p
    where p_group.kind = 'custom'
      and 'head_physio' = any (coalesce(p_group.posts, '{}'))
      and p.head_physio and p.stood_down_at is null
      and 'physio' = any (public.roles_of(p.role, p.extra_roles))
    union all
    -- An admin's group: everyone in the squads or teams chosen, or only the
    -- roles chosen in them. A placement as a guardian doesn't count, as for
    -- squad and team messages.
    select tm.profile_id
    from public.team_members tm
    join public.teams t on t.id = tm.team_id and not t.archived
    where p_group.kind = 'custom'
      and tm.team_id = any (p_group.team_ids)
      and tm.team_role::text <> 'guardian'
      and (cardinality(p_group.roles) = 0 or tm.team_role::text = any (p_group.roles::text[]))
      and (tm.team_role not in ('coach', 'manager') or public.chat_staff_ok(tm.profile_id))
    union all
    -- An admin's group: the people named.
    select unnest(p_group.people)
    where p_group.kind = 'custom'
  ) x
  join public.profiles p on p.id = x.id
  where p.status = 'approved'
    -- Guests, temporary helpers and Studio on its own never get messages.
    and not (public.roles_of(p.role, p.extra_roles) <@ array['guest', 'volunteer', 'studio']::public.app_role[])
    -- A member under 18 with no verified parent or guardian stays in their
    -- groups, but the groups are hidden from them until one is linked
    -- (chat_minor_unguarded); the parent then gets copies of what was posted.
    -- An automatic team group only while its squad or team is current.
    and (
      p_group.team_id is null
      or exists (select 1 from public.teams t where t.id = p_group.team_id and not t.archived)
    )
    -- Coaches and captains: teams only (captains are chosen per team).
    and (
      p_group.kind <> 'team_captains'
      or exists (select 1 from public.teams t where t.id = p_group.team_id and t.kind = 'team')
    );
$function$;

-- ---------------------------------------------------------------------------
create or replace function public.chat_group_coach_led(p_group chat_groups)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select p_group.kind in ('team_staff', 'team_captains', 'team_physio', 'team_all')
    and exists (
      select 1 from public.chat_group_people(p_group) x
      join public.team_members tm
        on tm.profile_id = x and tm.team_id = p_group.team_id and tm.team_role = 'coach'
    );
$function$;

-- ---------------------------------------------------------------------------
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
    );
$function$;

-- ---------------------------------------------------------------------------
create or replace function public.chat_can_remove(p_group chat_groups, p_profile_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from public.chat_group_people(p_group) x where x = p_profile_id)
    and not public.chat_member_is_minor(p_profile_id)
    and case
      when p_group.kind in ('team_staff', 'team_captains', 'team_physio', 'team_all') then exists (
        select 1 from public.team_members tm
        where tm.team_id = p_group.team_id and tm.profile_id = p_profile_id and tm.team_role = 'coach'
      )
      when p_group.kind = 'custom' then exists (
        select 1 from public.profiles p
        where p.id = p_profile_id
          and public.roles_of(p.role, p.extra_roles) && array['coach', 'admin']::public.app_role[]
      )
      else false
    end;
$function$;

-- ---------------------------------------------------------------------------
create or replace function public.chat_group_name(p_group chat_groups)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case p_group.kind
    when 'custom' then p_group.name
    when 'managers' then 'All managers'
    when 'team_all' then coalesce(
      (select t.name || case when t.kind = 'team' then ' whole team' else ' whole squad' end
       from public.teams t where t.id = p_group.team_id),
      'A whole squad or team')
    else coalesce((select t.name from public.teams t where t.id = p_group.team_id), 'A squad or team')
      || case p_group.kind
        when 'team_staff' then ' coaches and managers'
        when 'team_captains' then ' coaches and captains'
        else ' coaches and physios'
      end
  end;
$function$;

-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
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
        where g.id = p_group_id and g.kind = 'team_all' and g.turned_on_at is null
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

-- ---------------------------------------------------------------------------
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
        -- "Parent or guardian of Jordan", and "posts for Sam" for a child with no account.
        select 'Parent or guardian of '
          || string_agg(public.member_display_name(c.id), ', ' order by public.member_display_name(c.id))
          || coalesce('; posts for ' || string_agg(public.member_display_name(c.id), ', '
            order by public.member_display_name(c.id)) filter (where c.no_sign_in), '')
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

-- ---------------------------------------------------------------------------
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
        and g.kind = 'team_all' and g.turned_on_at is null
    );
$function$;

-- ---------------------------------------------------------------------------
-- Admins: every current squad and team, whether its whole group is on, who
-- would be in it, and how many unread posts its members have.
-- ---------------------------------------------------------------------------
create or replace function public.admin_team_chat_groups()
returns table (
  team_id uuid,
  team_name text,
  team_kind text,
  squad_id uuid,
  group_id uuid,
  is_on boolean,
  include_guardians boolean,
  turned_on_at timestamptz,
  turned_on_by_name text,
  member_count integer,
  under_18_count integer,
  guardian_count integer,
  coach_count integer,
  post_count integer,
  unread_posts integer,
  unread_people integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_team public.teams;
  v_group public.chat_groups;
  v_draft public.chat_groups;
begin
  if not public.is_admin() then
    return;
  end if;
  for v_team in
    select * from public.teams t where not t.archived order by t.kind, t.sort_order, t.name
  loop
    select * into v_group from public.chat_groups g where g.kind = 'team_all' and g.team_id = v_team.id;
    -- Who would be in it if it were on now, with the guardians as chosen.
    v_draft := null;
    v_draft.kind := 'team_all';
    v_draft.team_id := v_team.id;
    v_draft.turned_on_at := now();
    v_draft.include_guardians := coalesce(v_group.include_guardians, true);
    v_draft.closed_at := null;

    team_id := v_team.id;
    team_name := v_team.name;
    team_kind := v_team.kind::text;
    squad_id := v_team.squad_id;
    group_id := v_group.id;
    is_on := v_group.turned_on_at is not null;
    include_guardians := v_draft.include_guardians;
    turned_on_at := v_group.turned_on_at;
    turned_on_by_name := v_group.turned_on_by_name;
    select count(*)::int,
      count(*) filter (where public.chat_member_is_minor(x))::int,
      count(*) filter (where not public.chat_group_in_own_role(v_draft, x))::int
    into member_count, under_18_count, guardian_count
    from public.chat_group_people(v_draft) x;
    select count(*)::int into coach_count
    from public.chat_group_people(v_draft) x
    join public.team_members tm on tm.profile_id = x and tm.team_id = v_team.id and tm.team_role = 'coach';
    select count(*)::int into post_count from public.messages m where m.chat_group_id = v_group.id;
    select count(*)::int, count(distinct r.profile_id)::int
    into unread_posts, unread_people
    from public.message_recipients r
    where v_group.id is not null and r.chat_group_id = v_group.id and r.unread;
    return next;
  end loop;
end;
$$;

revoke execute on function public.admin_team_chat_groups() from public, anon;
grant execute on function public.admin_team_chat_groups() to authenticated;

-- An admin turns a squad's or team's whole group on or off, and chooses
-- whether its under 18s' parents and guardians are in it. Turning it off
-- keeps every post; turning it on again brings them back.
create or replace function public.admin_set_team_chat_group(
  p_team_id uuid,
  p_on boolean,
  p_include_guardians boolean default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
begin
  if not public.is_admin() then
    raise exception 'Only admins can turn squad and team groups on or off';
  end if;
  if p_on is null then
    raise exception 'Choose on or off';
  end if;
  if not exists (select 1 from public.teams t where t.id = p_team_id and not t.archived) then
    raise exception 'That squad or team isn''t current';
  end if;
  select * into v_me from public.profiles p where p.id = auth.uid();

  insert into public.chat_groups (kind, team_id, turned_on_at, turned_on_by_name, include_guardians)
  values (
    'team_all',
    p_team_id,
    case when p_on then now() end,
    case when p_on then coalesce(nullif(v_me.full_name, ''), v_me.email) end,
    coalesce(p_include_guardians, true)
  )
  on conflict (kind, team_id) where kind <> 'custom'
  do update set
    turned_on_at = case
      when p_on then coalesce(public.chat_groups.turned_on_at, now())
    end,
    turned_on_by_name = case
      when not p_on then null
      when public.chat_groups.turned_on_at is null then excluded.turned_on_by_name
      else public.chat_groups.turned_on_by_name
    end,
    include_guardians = coalesce(p_include_guardians, public.chat_groups.include_guardians),
    updated_at = now();
end;
$$;

revoke execute on function public.admin_set_team_chat_group(uuid, boolean, boolean) from public, anon;
grant execute on function public.admin_set_team_chat_group(uuid, boolean, boolean) to authenticated;

commit;
