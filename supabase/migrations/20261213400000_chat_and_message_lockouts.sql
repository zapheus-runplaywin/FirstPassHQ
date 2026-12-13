-- Closes five gaps found by security audit run 2 (13 December 2026; Matt
-- picked "High + chat/message mediums"). The shared tests behind them:
--
-- 1. A coach who is stood down, or whose check lapsed, and who an admin named
--    under People in an admin's chat group stayed in it: posted to children,
--    hid posts and saw the member list. The named people now pass the same
--    test as every other way into a group (MSG-7, MSG-15): nobody stood down,
--    and coaches and managers only while they could work with children.
-- 2. A coach whose check lapsed but who is also in the squad as a parent or
--    athlete counted as "the coach" in its chat groups: posted as staff, hid
--    posts, and let a child post with no cleared coach there. Being the coach
--    in a group (coach-led, hiding posts, a place in one's own right) now
--    needs chat_staff_ok, as being in the group already did (MSG-8, MSG-14).
-- 3. "Remove access" (status rejected) didn't shut the inbox: a removed
--    member still read old messages, chat posts and files, and a removed
--    sender still saw who answered what. Reading any message, as sender or
--    recipient, now needs an open account (ACC-13).
-- 4. Club messages sent to a child before a parent or guardian was linked
--    never reached that parent, though the child read them once unlocked. A
--    newly linked parent or guardian of a child under 18 now gets a copy of
--    every squad, team, role and club message the child has, as already
--    happened for chat posts (CS-16). Parents linked before this get the
--    copies they missed now, without a notification for each.
-- 5. A chat file's name was whatever the sender's app sent, so a PDF could
--    arrive named "Fixtures.exe". The database now works out the name itself:
--    safe characters only, ending in an extension of the kind it is (MSG-17).
--
-- Additive only: functions are replaced, one policy is tightened, and parents
-- get new copies of messages. No row is removed or changed.

begin;

-- ---------------------------------------------------------------------------
-- 3. An open account: approved, not removed
-- ---------------------------------------------------------------------------

create or replace function public.has_open_account()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.status = 'approved'
  );
$$;

comment on function public.has_open_account() is
  'Whether the signed-in member''s account is open (approved). A member an admin removed (rejected) reads no messages, sent or received (ACC-13).';

revoke execute on function public.has_open_account() from public, anon;
grant execute on function public.has_open_account() to authenticated;

-- Every way of reading a message checks it: as a recipient, as its sender,
-- and the messages table's own policy.
create or replace function public.is_message_recipient(p_message_id uuid)
returns boolean
language sql
stable security definer
set search_path = ''
as $function$
  -- A removed member reads nothing (ACC-13, 20261213400000).
  select public.has_open_account() and exists (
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

create or replace function public.is_message_sender(p_message_id uuid)
returns boolean
language sql
stable security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.messages
    where id = p_message_id and sender_id = auth.uid()
  ) and not public.is_stood_down() and public.has_open_account();
$function$;

alter policy "Senders and recipients see messages" on public.messages
  using (
    (sender_id = (select auth.uid()) and not (select public.is_stood_down())
      and (select public.has_open_account()))
    or public.is_message_recipient(id)
  );

-- The sender checks written out inside these functions.
CREATE OR REPLACE FUNCTION public.my_sent_messages()
 RETURNS TABLE(id uuid, body text, audience public.message_audience, audience_role public.app_role, audience_label text, created_at timestamp with time zone, recipient_count integer, read_count integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select
    m.id, m.body, m.audience, m.audience_role, m.audience_label, m.created_at,
    count(r.profile_id)::int,
    count(r.read_at)::int
  from public.messages m
  left join public.message_recipients r on r.message_id = m.id
  where m.sender_id = auth.uid() and not public.is_stood_down() and public.has_open_account()
    and m.audience <> 'chat'
    and not exists (select 1 from public.message_sender_archived a where a.message_id = m.id)
  group by m.id
  order by m.created_at desc
  limit 100;
$function$;

CREATE OR REPLACE FUNCTION public.my_archived_sent_messages(p_limit integer DEFAULT 100)
 RETURNS TABLE(id uuid, body text, audience public.message_audience, audience_role public.app_role, audience_label text, created_at timestamp with time zone, recipient_count integer, read_count integer, archived_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select
    m.id, m.body, m.audience, m.audience_role, m.audience_label, m.created_at,
    count(r.profile_id)::int,
    count(r.read_at)::int,
    a.archived_at
  from public.message_sender_archived a
  join public.messages m on m.id = a.message_id
  left join public.message_recipients r on r.message_id = m.id
  where a.profile_id = auth.uid() and m.sender_id = auth.uid()
    and not public.is_stood_down() and public.has_open_account()
    and m.audience <> 'chat'
  group by m.id, a.archived_at
  order by m.created_at desc
  limit least(greatest(coalesce(p_limit, 100), 1), 1000);
$function$;

CREATE OR REPLACE FUNCTION public.is_own_sent_message(p_message_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select auth.uid() is not null
    and not public.is_stood_down() and public.has_open_account()
    and exists (
      select 1 from public.messages m
      where m.id = p_message_id and m.sender_id = auth.uid() and m.audience <> 'chat'
    );
$function$;

CREATE OR REPLACE FUNCTION public.chat_group_posts(p_group_id uuid, p_before timestamp with time zone DEFAULT NULL::timestamp with time zone)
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
        (m.sender_id = auth.uid() and not public.is_stood_down() and public.has_open_account())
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

CREATE OR REPLACE FUNCTION public.chat_reaction_post_ok(p_message_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1
    from public.messages m
    where m.id = p_message_id
      and m.audience = 'chat'
      and m.chat_group_id is not null
      and m.removed_at is null
      and m.body_removed_at is null
      and not public.chat_post_blocked_for_me(m.id)
      and not public.chat_minor_unguarded(auth.uid())
      and (
        (m.sender_id = auth.uid() and not public.is_stood_down() and public.has_open_account())
        or (
          exists (
            select 1 from public.message_recipients r
            where r.message_id = m.id and r.profile_id = auth.uid() and r.chat_group_id = m.chat_group_id
          )
          and public.is_message_recipient(m.id)
        )
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.chat_file_message_visible(p_message_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1
    from public.messages m
    join public.chat_groups g on g.id = m.chat_group_id
    where m.id = p_message_id
      and m.audience = 'chat'
      and public.chat_files_in_group(g)
      and (
        (m.sender_id = auth.uid() and not public.is_stood_down() and public.has_open_account()
          and g.deleted_at is null
          and not (g.kind = 'team_all' and g.turned_on_at is null))
        or public.is_message_recipient(m.id)
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.my_chat_group_icons()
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

CREATE OR REPLACE FUNCTION public.raise_concern(p_body text, p_about_text text DEFAULT NULL::text, p_about_member_id uuid DEFAULT NULL::uuid, p_happened_on date DEFAULT NULL::date, p_involves_child text DEFAULT 'unsure'::text, p_contact_ok boolean DEFAULT false, p_contact_details text DEFAULT NULL::text, p_anonymous boolean DEFAULT false, p_context text DEFAULT NULL::text, p_message_id uuid DEFAULT NULL::uuid, p_about_member_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_me public.profiles;
  v_about uuid[];
  v_message public.messages;
  v_id uuid;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if not found then
    raise exception 'Sign in to raise a concern';
  end if;
  if coalesce(trim(p_body), '') = '' then
    raise exception 'Say what happened';
  end if;
  if length(p_body) > 5000 then
    raise exception 'Keep it under 5000 characters';
  end if;
  if p_happened_on > public.club_today() then
    raise exception 'The date can''t be in the future';
  end if;
  if (
    select count(*) from public.concerns
    where raised_by = auth.uid() and created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'You''ve raised 10 concerns today. Talk to a contact below, or call 000 if a child is in danger.';
  end if;
  -- The members named, in the order given, once each, who exist.
  select coalesce(array_agg(x.id order by x.n), '{}') into v_about
  from (
    select u.id, min(u.n) as n
    from unnest(coalesce(p_about_member_ids, '{}') || p_about_member_id) with ordinality u (id, n)
    join public.profiles p on p.id = u.id
    group by u.id
  ) x;
  if cardinality(v_about) > 10 then
    raise exception 'Name up to 10 people';
  end if;
  if p_message_id is not null then
    select * into v_message from public.messages m
    where m.id = p_message_id
      and ((m.sender_id = auth.uid() and not public.is_stood_down() and public.has_open_account())
        or public.is_message_recipient(m.id));
    if not found then
      raise exception 'That message isn''t available to report';
    end if;
  end if;

  insert into public.concerns (
    raised_by, raised_by_name, anonymous, contact_ok, contact_details,
    about_text, happened_on, body, involves_child, context,
    reported_message_id, reported_message_sender_name, reported_message_sent_at, reported_message_body
  )
  values (
    auth.uid(),
    public.display_name(v_me),
    coalesce(p_anonymous, false),
    coalesce(p_contact_ok, false) and not coalesce(p_anonymous, false),
    case when coalesce(p_contact_ok, false) and not coalesce(p_anonymous, false)
      then nullif(trim(left(p_contact_details, 300)), '') end,
    nullif(trim(left(p_about_text, 300)), ''),
    p_happened_on,
    trim(p_body),
    coalesce(p_involves_child, 'unsure'),
    nullif(trim(left(p_context, 300)), ''),
    v_message.id,
    case when v_message.id is not null then coalesce(v_message.sender_name, 'A former member') end,
    v_message.created_at,
    v_message.body
  )
  returning id into v_id;

  insert into public.concern_about_members (concern_id, member_id, member_name, named_by_raiser)
  select v_id, p.id, public.display_name(p), true
  from unnest(v_about) with ordinality u (id, n)
  join public.profiles p on p.id = u.id
  order by u.n;
  perform public.sync_concern_about(v_id);
  return v_id;
end;
$function$;

-- A group's newest post, shown in the list of groups, only from a copy the
-- member can still read.
CREATE OR REPLACE FUNCTION public.chat_groups_seen(p_only uuid)
 RETURNS TABLE(id uuid, kind text, name text, team_id uuid, is_member boolean, can_post boolean, read_only_reason text, can_remove boolean, member_count integer, hidden boolean, unread_count integer, last_post_at timestamp with time zone, last_post text, last_sender text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
      or (exists (
        select 1 from public.message_recipients r
        where r.message_id = m.id and r.profile_id = v_me.id and r.chat_group_id = m.chat_group_id
      ) and public.is_message_recipient(m.id)))
    order by m.created_at desc, m.id desc
    limit 1
  ) lp on true
  order by lp.created_at desc nulls last, g.group_name;
end;
$function$;

-- ---------------------------------------------------------------------------
-- 1. The people an admin names in a group pass the same test as the rest
-- ---------------------------------------------------------------------------

create or replace function public.chat_group_people(p_group public.chat_groups)
returns SETOF uuid
language sql
stable security definer
set search_path = ''
as $function$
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
    -- With squads or teams chosen, coaches, managers, physios, athletes and
    -- guardians are only those in them (below); admins, committee and
    -- statisticians stay club-wide (20261208100000).
    select p.id
    from public.profiles p
    where p_group.kind = 'custom'
      and public.roles_of(p.role, p.extra_roles) && (
        case
          when cardinality(p_group.team_ids) = 0 then array(
            select r from unnest(coalesce(p_group.club_roles, '{}') || p_group.roles) r
            -- Head or assistant coaches only: in the branch below.
            where not (r::text = 'coach' and cardinality(coalesce(p_group.coach_titles, '{}')) > 0)
          )
          else array(
            select r from unnest(coalesce(p_group.club_roles, '{}')) r
            where r::text not in ('coach', 'manager', 'physio', 'athlete', 'guardian')
          )
        end
      )
      and p.stood_down_at is null
      -- Coaches and managers only while they could work with children, as in
      -- every other group (MSG-7; before 20261208100000 a coach whose check
      -- had lapsed was still in a group of the club's coaches).
      and (
        not (public.roles_of(p.role, p.extra_roles) && array['coach', 'manager']::public.app_role[])
        or public.chat_staff_ok(p.id)
      )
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
      -- The roles chosen in them, under either heading; none for everyone.
      and (
        not ((p_group.roles || coalesce(p_group.club_roles, '{}'))
          && array['coach', 'manager', 'physio', 'athlete', 'guardian']::public.app_role[])
        or tm.team_role::text = any (
          (p_group.roles || coalesce(p_group.club_roles, '{}'))::text[]
        )
      )
      -- Head or assistant coaches only, when chosen.
      and (
        tm.team_role <> 'coach'
        or cardinality(coalesce(p_group.coach_titles, '{}')) = 0
        or tm.coach_title::text = any (p_group.coach_titles)
      )
      and (tm.team_role not in ('coach', 'manager') or public.chat_staff_ok(tm.profile_id))
    union all
    -- An admin's group of head or assistant coaches with no squad or team
    -- chosen: whoever holds that title in a current squad or team.
    select tm.profile_id
    from public.team_members tm
    join public.teams t on t.id = tm.team_id and not t.archived
    where p_group.kind = 'custom'
      and cardinality(p_group.team_ids) = 0
      and 'coach' = any (p_group.roles || coalesce(p_group.club_roles, '{}'))
      and tm.team_role = 'coach'
      and tm.coach_title::text = any (coalesce(p_group.coach_titles, '{}'))
      and public.chat_staff_ok(tm.profile_id)
    union all
    -- An admin's group with Guardians and squads or teams chosen: the
    -- verified parents and guardians of the athletes in them (20261208100000).
    select gs.guardian_id
    from public.team_members tm
    join public.teams t on t.id = tm.team_id and not t.archived
    join public.guardianships gs on gs.athlete_id = tm.profile_id
    join public.profiles gp on gp.id = gs.guardian_id
    where p_group.kind = 'custom'
      and tm.team_id = any (p_group.team_ids)
      and tm.team_role = 'athlete'
      and 'guardian' = any (p_group.roles || coalesce(p_group.club_roles, '{}'))
      and gp.verified_at is not null
      and 'guardian' = any (public.roles_of(gp.role, gp.extra_roles))
    union all
    -- An admin's group: the people named. Nobody stood down, and coaches and
    -- managers only while they could work with children, as in every other
    -- way in (MSG-15; before 20261213400000 a named coach stayed in whatever
    -- happened).
    select p.id
    from public.profiles p
    where p_group.kind = 'custom'
      and p.id = any (p_group.people)
      and p.stood_down_at is null
      and (
        not (public.roles_of(p.role, p.extra_roles) && array['coach', 'manager']::public.app_role[])
        or public.chat_staff_ok(p.id)
      )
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
-- 2. Being a group's coach needs a coach who could work with children
-- ---------------------------------------------------------------------------

create or replace function public.chat_group_coach_led(p_group public.chat_groups)
returns boolean
language sql
stable security definer
set search_path = ''
as $function$
  select p_group.kind in ('team_staff', 'team_captains', 'team_physio', 'team_all')
    and exists (
      select 1 from public.chat_group_people(p_group) x
      join public.team_members tm
        on tm.profile_id = x and tm.team_id = p_group.team_id and tm.team_role = 'coach'
      -- A coach who could work with children, not one in it as a parent.
      where public.chat_staff_ok(tm.profile_id)
    );
$function$;

create or replace function public.chat_can_remove(p_group public.chat_groups, p_profile_id uuid)
returns boolean
language sql
stable security definer
set search_path = ''
as $function$
  select exists (select 1 from public.chat_group_people(p_group) x where x = p_profile_id)
    and not public.chat_member_is_minor(p_profile_id)
    and case
      when p_group.kind in ('team_staff', 'team_captains', 'team_physio', 'team_all') then exists (
        select 1 from public.team_members tm
        where tm.team_id = p_group.team_id and tm.profile_id = p_profile_id and tm.team_role = 'coach'
      ) and public.chat_staff_ok(p_profile_id)
      when p_group.kind = 'custom' then exists (
        select 1 from public.profiles p
        where p.id = p_profile_id
          and (
            ('admin' = any (public.roles_of(p.role, p.extra_roles)) and p.stood_down_at is null)
            or ('coach' = any (public.roles_of(p.role, p.extra_roles)) and public.chat_staff_ok(p.id))
          )
      )
      else false
    end;
$function$;

create or replace function public.chat_group_in_own_role(p_group public.chat_groups, p_profile_id uuid)
returns boolean
language sql
stable security definer
set search_path = ''
as $function$
  select exists (
      select 1 from public.team_members tm
      where tm.team_id = p_group.team_id and tm.profile_id = p_profile_id
        and (
          tm.team_role = 'athlete'
          -- Staff only while they could work with children; otherwise a
          -- coach who is also a parent there is in it as a parent.
          or (tm.team_role in ('coach', 'manager', 'physio') and public.chat_staff_ok(p_profile_id))
        )
    );
$function$;

-- ---------------------------------------------------------------------------
-- 4. A newly linked parent or guardian gets the child's earlier messages
-- ---------------------------------------------------------------------------

-- Was chat posts only (20261124600000). Now every message the child has in
-- their own right, or sent, from squads, teams, roles and the club as well,
-- as send_group_message would have copied had the parent been linked then.
-- Club safeguarding notices (audience 'notice') are the child's own.
create or replace function public.chat_copies_for_new_guardian()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.chat_member_is_minor(new.athlete_id) then
    return null;
  end if;
  insert into public.message_recipients (message_id, profile_id, for_children, for_child_names)
  select m.id, new.guardian_id, array[new.athlete_id], array[public.member_display_name(new.athlete_id)]
  from public.messages m
  where m.audience <> 'notice'
    and m.sender_id is distinct from new.guardian_id
    and (
      m.sender_id = new.athlete_id
      or exists (
        select 1 from public.message_recipients r
        where r.message_id = m.id and r.profile_id = new.athlete_id
          and (
            -- A chat post in one of the child's groups.
            (m.audience = 'chat' and r.chat_group_id is not null)
            -- A squad, team, role or club message to the child themselves.
            or (m.audience <> 'chat' and r.for_children is null)
          )
      )
    )
  on conflict (message_id, profile_id) do update
    set for_children = public.message_recipients.for_children || excluded.for_children,
        for_child_names = public.message_recipients.for_child_names || excluded.for_child_names
    -- A guardian who got it in their own right keeps no children named, and
    -- a child already named isn't named twice.
    where public.message_recipients.for_children is not null
      and not (new.athlete_id = any (public.message_recipients.for_children));
  return null;
end;
$$;

revoke execute on function public.chat_copies_for_new_guardian() from public, anon, authenticated;

-- The parents and guardians linked already, to children under 18 now, get
-- the squad, team, role and club messages they missed. New copies only (a
-- parent who has a message already keeps their copy as it is), and none of
-- them sends a notification.
insert into public.message_recipients (message_id, profile_id, for_children, for_child_names, push_due)
select x.message_id, x.guardian_id, x.children, x.names, false
from (
  select m.id as message_id, g.guardian_id,
    array_agg(g.athlete_id order by public.member_display_name(g.athlete_id), g.athlete_id) as children,
    array_agg(public.member_display_name(g.athlete_id) order by public.member_display_name(g.athlete_id), g.athlete_id) as names
  from public.guardianships g
  join public.profiles gp on gp.id = g.guardian_id and gp.status = 'approved'
  join public.messages m
    on m.audience in ('club', 'role', 'group')
    and m.sender_id is distinct from g.guardian_id
    and (
      m.sender_id = g.athlete_id
      or exists (
        select 1 from public.message_recipients r
        where r.message_id = m.id and r.profile_id = g.athlete_id and r.for_children is null
      )
    )
  where public.chat_member_is_minor(g.athlete_id)
  group by m.id, g.guardian_id
) x
on conflict (message_id, profile_id) do nothing;

-- ---------------------------------------------------------------------------
-- 5. A chat file's name is worked out by the database
-- ---------------------------------------------------------------------------

-- The same rule as the app's nameForType (src/lib/chat-files.ts): letters,
-- digits, _ . - and spaces only (anything else becomes _), the last 100
-- characters, and ending in an extension of its kind, or one is added. So a
-- PDF named "Fixtures.exe" is kept as "Fixtures.exe.pdf" and only ever opens
-- as a PDF.
create or replace function public.chat_file_display_name(p_name text, p_type text)
returns text
language sql
immutable
set search_path = ''
as $$
  with safe as (
    select coalesce(nullif(right(regexp_replace(coalesce(p_name, ''), '[^A-Za-z0-9_. -]+', '_', 'g'), 100), ''), 'file') as name
  ), kind as (
    select case p_type
      when 'image/jpeg' then array['jpg', 'jpeg']
      when 'application/pdf' then array['pdf']
      when 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' then array['docx']
      when 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' then array['xlsx']
      when 'application/vnd.openxmlformats-officedocument.presentationml.presentation' then array['pptx']
      when 'text/plain' then array['txt']
      when 'text/csv' then array['csv']
    end as extensions
  )
  select case
    when k.extensions is null then s.name
    when lower(substring(s.name from '\.([A-Za-z0-9]+)$')) = any (k.extensions) then s.name
    else left(s.name, 95) || '.' || k.extensions[1]
  end
  from safe s, kind k;
$$;

revoke execute on function public.chat_file_display_name(text, text) from public, anon, authenticated;

create or replace function public.post_chat_files(p_group_id uuid, p_body text, p_files jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_group public.chat_groups;
  v_body text := btrim(coalesce(p_body, ''));
  v_count int := case when jsonb_typeof(p_files) = 'array' then jsonb_array_length(p_files) else 0 end;
  v_file jsonb;
  v_path text;
  v_type text;
  v_size bigint;
  v_photos int := 0;
  v_message_id uuid;
  v_order int := 0;
begin
  if v_count = 0 then
    raise exception 'Choose a photo or file first';
  end if;
  if v_count > 4 then
    raise exception 'A post can have up to 4 photos or files';
  end if;
  select * into v_group from public.chat_groups where id = p_group_id;
  if v_group.id is null then
    raise exception 'That group doesn''t exist';
  end if;
  if not public.chat_files_can_send_to(p_group_id) then
    if not public.chat_files_on() then
      raise exception 'Files and photos are turned off for the club';
    elsif not public.chat_files_in_group(v_group) then
      raise exception 'Files and photos are off in groups with members under 18';
    elsif public.chat_can_post(v_group, auth.uid()) and not public.is_stood_down() then
      raise exception 'Members under 18 can see files here but not send them';
    elsif v_group.closed_at is not null then
      raise exception 'This group is closed. Its posts are kept, but nobody can add to it';
    else
      raise exception 'You can''t post in this group';
    end if;
  end if;

  for v_file in select * from jsonb_array_elements(p_files) loop
    v_path := v_file ->> 'path';
    if v_path is null
      or (public.chat_file_path(v_path)).group_id is distinct from p_group_id
      or (public.chat_file_path(v_path)).uploader_id is distinct from auth.uid() then
      raise exception 'That file isn''t one you uploaded to this group';
    end if;
    if exists (select 1 from public.chat_files f where f.path = v_path) then
      raise exception 'That file is already in a post';
    end if;
    -- The size and type as stored, not as the phone said.
    select coalesce((o.metadata ->> 'size')::bigint, 0),
      coalesce(nullif(o.metadata ->> 'mimetype', ''), v_file ->> 'content_type')
    into v_size, v_type
    from storage.objects o
    where o.bucket_id = 'chat-files' and o.name = v_path;
    if not found then
      raise exception 'A file didn''t finish uploading. Try again';
    end if;
    if v_size > 10485760 then
      raise exception 'Files can be up to 10 MB';
    end if;
    if not public.chat_file_type_ok(v_type) then
      raise exception 'That kind of file can''t be sent. Send a photo, PDF, Word, Excel, PowerPoint or text file';
    end if;
    if not public.chat_file_name_ok(v_path, v_type) then
      raise exception 'That file''s name doesn''t match its kind. Send it again from the app';
    end if;
    if v_type like 'image/%' then
      v_photos := v_photos + 1;
    end if;
  end loop;

  v_message_id := public.post_to_chat_group(
    p_group_id,
    case when v_body = '' then public.chat_files_line(v_photos, v_count - v_photos) else v_body end
  );

  for v_file in select * from jsonb_array_elements(p_files) loop
    v_path := v_file ->> 'path';
    select coalesce((o.metadata ->> 'size')::bigint, 0),
      coalesce(nullif(o.metadata ->> 'mimetype', ''), v_file ->> 'content_type')
    into v_size, v_type
    from storage.objects o
    where o.bucket_id = 'chat-files' and o.name = v_path;
    insert into public.chat_files (
      message_id, group_id, uploaded_by, path, name, content_type, size_bytes,
      width, height, sort_order, auto_text
    ) values (
      v_message_id, p_group_id, auth.uid(), v_path,
      -- The name as the database works it out, not as the phone said
      -- (20261213400000; before, a PDF could arrive named "Fixtures.exe").
      public.chat_file_display_name(
        coalesce(nullif(btrim(v_file ->> 'name'), ''), (string_to_array(v_path, '/'))[4]), v_type
      ),
      v_type,
      -- A file whose stored size isn't known yet counts as the most allowed.
      case when v_size > 0 then v_size else 10485760 end,
      nullif(v_file ->> 'width', '')::int,
      nullif(v_file ->> 'height', '')::int,
      v_order,
      v_body = ''
    );
    v_order := v_order + 1;
  end loop;

  return v_message_id;
end;
$function$;

commit;
