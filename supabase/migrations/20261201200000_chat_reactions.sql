-- Reactions in chat groups (Matt, 1 December 2026: "Add the ability to react
-- to messages in chats. Allow admin to enable and disable the sub-feature for
-- chats. Also allow a toggle that excludes the sub feature for chats including
-- minors. Guardians don't count as a minor.").
--
-- A member reacts to a post in one of their chat groups with one of seven set
-- reactions (thumbs up, thumbs down, heart, laugh, wow, clap, fire), or the
-- club's own reaction when an admin has chosen one (Matt, 1 December 2026:
-- "add a 'special' club emoji ... For Thunder we want a lightning bolt"), one
-- per post: picking another swaps it, picking the same one again takes it
-- away. No written replies, no pictures, and nothing outside the group.
--
-- The club's own reaction is stored on a post as 'club' and shows as whatever
-- emoji the club has now (club_settings.chat_reaction_emoji), picked by an
-- admin from a set list, so nobody can add an emoji the club hasn't vetted.
-- With none chosen, 'club' reactions don't show and can't be made.
--
-- Two club switches, both stored with the club's features (like "squads"),
-- both under Chat groups in Club features:
--   * features.chatReactions: reactions on or off. Off until an admin turns
--     it on. Chat groups (and Messages) must be on too, so a chat groups pilot
--     covers reactions as well.
--   * features.chatReactionsUnder18: whether reactions also work in groups
--     with a member under 18 in them. Off unless an admin turns it on, so by
--     default a group with a child in it has no reactions at all, from anyone.
--     A parent or guardian is an adult and never makes a group "a group with a
--     child in it"; their copies of posts sit in their own inbox.
-- Turning either off hides reactions already made (nothing is deleted), and
-- turning it back on brings them back.
--
-- Child safety (docs/security/privacy-and-social-media-assessment-2026-10-13.md,
-- section 2, "Reactions in chat groups", reassessed 1 December 2026): where an
-- admin lets reactions into groups with children,
--   * a member under 18 reacts only where they may post (their own squad's or
--     team's automatic groups while a coach is in them, with a verified parent
--     or guardian linked); in admins' groups they read only, as for posts;
--   * reactions are counts on the post inside the group; members under 18
--     see the counts and their own reaction, never who else reacted (as they
--     don't see who is in a group);
--   * a child's parents and guardians see what their child reacted to on
--     their copy of the post;
--   * no reaction on a post a coach hid, or one whose text the keep period
--     removed; and reactions never send a push or count as unread;
--   * a block hides the blocked member's reactions too, but never from a
--     parent's copy.
--
-- Reactions are kept with the post and go when it goes (or with the member's
-- account), like the read receipts.
--
-- Additive: one new table (reached only through the functions below), one new
-- nullable column on club_settings, and new functions. No stored rows change.

begin;

-- ---------------------------------------------------------------------------
-- 1. Table
-- ---------------------------------------------------------------------------

create table if not exists public.chat_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  reaction text not null
    check (reaction in ('thumbs_up', 'thumbs_down', 'heart', 'laugh', 'wow', 'clap', 'fire', 'club')),
  created_at timestamptz not null default now(),
  -- One reaction per member per post.
  primary key (message_id, profile_id)
);

create index if not exists chat_reactions_profile_idx on public.chat_reactions (profile_id);

alter table public.chat_reactions enable row level security;
-- Reached only through the functions below.
revoke all on public.chat_reactions from public, anon, authenticated;
grant all on public.chat_reactions to service_role;

-- The club's own reaction, one of a set list (src/lib/chat-reactions.ts,
-- CLUB_REACTION_CHOICES, which a test keeps in step with this list).
alter table public.club_settings
  add column if not exists chat_reaction_emoji text;

alter table public.club_settings drop constraint if exists club_settings_chat_reaction_emoji;
alter table public.club_settings add constraint club_settings_chat_reaction_emoji
  check (chat_reaction_emoji is null or chat_reaction_emoji in (
    '⚡', '🏆', '🥇', '⭐', '🌟', '💪', '🙌', '🎉', '🎯', '🚀', '🏀', '🏐',
    '⚽', '🏉', '🏏', '🏑', '🦅', '🐯', '🦁', '🐺', '🦈', '🐝', '🐊', '🌊'
  ));

-- The club's own reaction, or null when an admin hasn't chosen one. Any
-- signed-in member reads it, to show it.
create or replace function public.chat_club_reaction()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.chat_reaction_emoji from public.club_settings s where s.id;
$$;

revoke execute on function public.chat_club_reaction() from public, anon;
grant execute on function public.chat_club_reaction() to authenticated;

-- An admin chooses the club's own reaction, or (null) takes it away. Posts
-- that had it keep it, hidden, and show it again if the club chooses one.
create or replace function public.admin_set_chat_club_reaction(p_emoji text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change club settings';
  end if;
  begin
    update public.club_settings set chat_reaction_emoji = nullif(btrim(p_emoji), ''), updated_at = now() where id;
  exception when check_violation then
    raise exception 'Choose one of the club reactions';
  end;
end;
$$;

revoke execute on function public.admin_set_chat_club_reaction(text) from public, anon;
grant execute on function public.admin_set_chat_club_reaction(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Where reactions work
-- ---------------------------------------------------------------------------

-- Whether reactions are on for the signed-in member: chat groups on, and the
-- club's Reactions switch on. Not for the app to call (the app reads the
-- club's features).
create or replace function public.chat_reactions_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.chat_groups_on()
    and coalesce((public.member_features() ->> 'chatReactions')::boolean, false);
$$;

revoke execute on function public.chat_reactions_on() from public, anon, authenticated;

-- Whether a member under 18 is in a group now. Parents and guardians are
-- adults, and are never in a group because of their child. Not for the app
-- to call.
create or replace function public.chat_group_has_minor(p_group public.chat_groups)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.chat_group_people(p_group) x
    where public.chat_member_is_minor(x)
  );
$$;

revoke execute on function public.chat_group_has_minor(public.chat_groups) from public, anon, authenticated;

-- Whether reactions show in a group: reactions on, and either no member
-- under 18 in it or the club lets reactions into groups with children. Not
-- for the app to call.
create or replace function public.chat_reactions_allowed(p_group public.chat_groups)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.chat_reactions_on()
    and (
      coalesce((public.member_features() ->> 'chatReactionsUnder18')::boolean, false)
      or not public.chat_group_has_minor(p_group)
    );
$$;

revoke execute on function public.chat_reactions_allowed(public.chat_groups) from public, anon, authenticated;

-- Whether the signed-in member sees a group post in their group, as
-- chat_group_posts lists it, and the post can carry reactions (not hidden by
-- a coach, its text not removed). Not for the app to call.
create or replace function public.chat_reaction_post_ok(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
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
        (m.sender_id = auth.uid() and not public.is_stood_down())
        or (
          exists (
            select 1 from public.message_recipients r
            where r.message_id = m.id and r.profile_id = auth.uid() and r.chat_group_id = m.chat_group_id
          )
          and public.is_message_recipient(m.id)
        )
      )
  );
$$;

revoke execute on function public.chat_reaction_post_ok(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. What the app calls
-- ---------------------------------------------------------------------------

-- Reactions in a group for the signed-in member:
--   'on'        reactions show and the member can react;
--   'read_only' reactions show, but the member can't react (a member under
--               18 in an admin's group, a closed group, or one they left);
--   'under_18'  off in this group because a member under 18 is in it;
--   'off'       reactions are off for the club (or chat groups are).
create or replace function public.chat_group_reaction_status(p_group_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not public.chat_reactions_on() then 'off'
    when g.id is null then 'off'
    when not public.chat_reactions_allowed(g) then 'under_18'
    when public.chat_can_post(g, auth.uid()) and not public.is_stood_down() then 'on'
    else 'read_only'
  end
  from (select 1) one
  left join public.chat_groups g on g.id = p_group_id;
$$;

revoke execute on function public.chat_group_reaction_status(uuid) from public, anon;
grant execute on function public.chat_group_reaction_status(uuid) to authenticated;

-- The signed-in member reacts to a group post, changes their reaction, or
-- (with p_reaction null) takes it away.
create or replace function public.set_chat_reaction(p_message_id uuid, p_reaction text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_group public.chat_groups;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if v_me.id is null or v_me.status <> 'approved' then
    raise exception 'Only approved members can react to posts';
  end if;
  if not public.chat_reactions_on() then
    raise exception 'Reactions are turned off for the club';
  end if;
  select g.* into v_group
  from public.messages m
  join public.chat_groups g on g.id = m.chat_group_id
  where m.id = p_message_id and m.audience = 'chat';
  if v_group.id is null or not public.chat_reaction_post_ok(p_message_id) then
    raise exception 'You can react only to posts in your groups';
  end if;
  if not public.chat_reactions_allowed(v_group) then
    raise exception 'Reactions are off in groups with members under 18';
  end if;
  if v_group.closed_at is not null then
    raise exception 'This group is closed. Its posts are kept, but nobody can add to it';
  end if;
  if public.is_stood_down() or not public.chat_can_post(v_group, v_me.id) then
    raise exception 'You can read this group but not react in it';
  end if;

  if p_reaction is null then
    delete from public.chat_reactions where message_id = p_message_id and profile_id = v_me.id;
    return;
  end if;
  if p_reaction not in ('thumbs_up', 'thumbs_down', 'heart', 'laugh', 'wow', 'clap', 'fire', 'club') then
    raise exception 'Choose one of the reactions';
  end if;
  if p_reaction = 'club' and public.chat_club_reaction() is null then
    raise exception 'The club hasn''t chosen a reaction of its own';
  end if;
  insert into public.chat_reactions (message_id, profile_id, reaction)
  values (p_message_id, v_me.id, p_reaction)
  on conflict (message_id, profile_id)
  do update set reaction = excluded.reaction, created_at = now();
end;
$$;

revoke execute on function public.set_chat_reaction(uuid, text) from public, anon;
grant execute on function public.set_chat_reaction(uuid, text) to authenticated;

-- How many of each reaction the posts in a group have, as the signed-in
-- member sees them, and which one is theirs. Counts only: who reacted shows
-- on the post itself (chat_post_reactions), and never to members under 18.
-- Reactions from someone the member blocked don't count for them.
create or replace function public.chat_group_reactions(p_group_id uuid, p_message_ids uuid[])
returns table (message_id uuid, reaction text, reaction_count int, mine boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select r.message_id, r.reaction, count(*)::int, bool_or(r.profile_id = auth.uid())
  from public.chat_groups g
  join public.messages m on m.chat_group_id = g.id
  join public.chat_reactions r on r.message_id = m.id
  where g.id = p_group_id
    and m.id = any (p_message_ids)
    and public.chat_reactions_allowed(g)
    and public.chat_reaction_post_ok(m.id)
    and (r.reaction <> 'club' or public.chat_club_reaction() is not null)
    and (
      r.profile_id = auth.uid()
      or not exists (
        select 1 from public.chat_blocks b
        where b.blocker_id = auth.uid() and b.blocked_id = r.profile_id and b.unblocked_at is null
      )
    )
  group by r.message_id, r.reaction
  order by r.message_id, count(*) desc, r.reaction;
$$;

revoke execute on function public.chat_group_reactions(uuid, uuid[]) from public, anon;
grant execute on function public.chat_group_reactions(uuid, uuid[]) to authenticated;

-- Who reacted to one post, for its own page:
--   * an adult in the group sees everyone's reaction (bar anyone they
--     blocked);
--   * a member under 18 sees only their own;
--   * a parent or guardian with a copy of the post sees their own children's
--     reactions to it, whatever any block says.
create or replace function public.chat_post_reactions(p_message_id uuid)
returns table (reaction text, full_name text, mine boolean, child boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with post as (
    select m.id
    from public.messages m
    join public.chat_groups g on g.id = m.chat_group_id
    where m.id = p_message_id
      and m.audience = 'chat'
      and m.removed_at is null
      and m.body_removed_at is null
      and public.chat_reactions_allowed(g)
  ),
  -- The children a parent's copy of this post is for.
  my_children as (
    select unnest(mr.for_children) as child_id
    from public.message_recipients mr
    join post on post.id = mr.message_id
    where mr.profile_id = auth.uid() and mr.for_children is not null
      and public.is_message_recipient(mr.message_id)
  )
  select r.reaction,
    coalesce(public.member_display_name(r.profile_id), 'A member'),
    r.profile_id = auth.uid(),
    r.profile_id in (select child_id from my_children)
  from post
  join public.chat_reactions r on r.message_id = post.id
  where (r.reaction <> 'club' or public.chat_club_reaction() is not null)
  and ((
      -- In the group.
      public.chat_reaction_post_ok(post.id)
      and (
        r.profile_id = auth.uid()
        or (
          not public.chat_member_is_minor(auth.uid())
          and not exists (
            select 1 from public.chat_blocks b
            where b.blocker_id = auth.uid() and b.blocked_id = r.profile_id and b.unblocked_at is null
          )
        )
      )
    )
    -- A parent's copy: their own children's reactions.
    or r.profile_id in (select child_id from my_children)
  )
  order by r.profile_id = auth.uid() desc, r.created_at;
$$;

revoke execute on function public.chat_post_reactions(uuid) from public, anon;
grant execute on function public.chat_post_reactions(uuid) to authenticated;

commit;
