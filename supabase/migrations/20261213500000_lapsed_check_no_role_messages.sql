-- A coach, manager or physio whose check has lapsed no longer reads squad,
-- team or role messages that reached them through that role, and gets no
-- notification of them (security audit run 2, item 10; Matt, 13 December
-- 2026: "10 change to no messages"). Their role is paused (WWC-2), as a
-- stood-down member's is (MSG-13), so it gives them no messages either. They
-- still read club messages, notices, messages to their other roles, their
-- copies as a parent, their squads' and teams' messages as an athlete or a
-- parent of one, and posts in chat groups they are still in (as a parent in a
-- whole squad or team group, say). Nothing is deleted: once the check is
-- renewed, or an application or exemption is recorded, the rest is back.
--
-- Before this, stand-down-messages.sql held that a lapsed coach still read
-- the coaches message; that check now says the opposite.
--
-- Additive only: two new functions and is_message_recipient replaced (its
-- body as 20261213400000 left it, with one more test at the end). Pushes
-- follow, since message_push_allowed asks is_message_recipient.

begin;

-- Whether the signed-in member holds a coach, manager or physio role that is
-- paused because they have no current check, lodged application or
-- exemption (WWC-2). Stood-down members are covered by is_stood_down().
create or replace function public.my_check_roles_paused()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.status = 'approved' and p.stood_down_at is null
      and public.roles_of(p.role, p.extra_roles) && array['coach', 'manager', 'physio']::public.app_role[]
      and not public.is_cleared(p.id)
  );
$$;

revoke execute on function public.my_check_roles_paused() from public, anon, authenticated;

-- Whether a message reached the signed-in member other than through a coach,
-- manager or physio role: a club message, a message to another of their
-- roles, a parent's copy, a squad or team message where they are an athlete
-- or a parent of one, or a post in a chat group they are in now (as a parent
-- in a whole squad or team group, say).
create or replace function public.reached_me_outside_check_roles(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.messages m
    join public.message_recipients r on r.message_id = m.id and r.profile_id = auth.uid()
    where m.id = p_message_id
      and (
        m.audience in ('club', 'notice')
        or (m.audience = 'role' and m.audience_role not in ('coach', 'manager', 'physio'))
        or r.for_children is not null
        or (m.audience = 'group' and exists (
          select 1 from public.team_members tm
          where tm.team_id = m.team_id
            and tm.team_role = 'athlete'
            and (tm.profile_id = auth.uid() or public.is_guardian_of(tm.profile_id))
        ))
        or (m.audience = 'chat' and r.chat_group_id is not null and exists (
          select 1 from public.chat_groups g
          where g.id = r.chat_group_id
            and auth.uid() in (select public.chat_group_people(g))
        ))
      )
  );
$$;

revoke execute on function public.reached_me_outside_check_roles(uuid) from public, anon, authenticated;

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
  ) and (
    -- A coach, manager or physio role paused for a lapsed check gives no
    -- messages either (WWC-2; Matt, 13 December 2026).
    not public.my_check_roles_paused() or public.reached_me_outside_check_roles(p_message_id)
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

commit;
