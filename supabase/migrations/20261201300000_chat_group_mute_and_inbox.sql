-- Chat groups in the Inbox (Matt, 1 December 2026: "Do the group messages
-- need to be outside of the inbox?", then "Rather than long press use the
-- swipe convention like WhatsApp").
--
-- The app now lists a member's chat groups in their Inbox beside their
-- messages, newest first, and each row swipes to show More and Archive. This
-- adds what those need, and changes no stored rows:
--
-- 1. Mute: a member mutes a group for themselves. A muted group still shows
--    in the Inbox with its unread count; only its notifications stop.
--    message_push_allowed (20261130100000_message_push_notifications.sql)
--    learns to leave muted groups out. A parent's copy of their child's
--    post is a message in their own inbox, not a post in a group they're in,
--    so muting never stops it.
-- 2. Pin: a member pins a group to the top of their own Inbox ("2 and 3
--    are also good ideas", Matt, 1 December 2026). Up to three, as in
--    WhatsApp, so the top of the Inbox stays short.
-- 3. Read and unread from the Inbox, without touching anyone's receipt
--    (`read_at` still only ever means the member opened it):
--    - set_message_inbox_read: one message, read or unread, in the member's
--      own list only;
--    - set_chat_group_inbox_read: one group, read (every post) or unread
--      (its newest post the member can see);
--    - mark_inbox_read: "Mark all read" for messages and groups together.
--      mark_all_messages_read is kept, unchanged, for apps not yet updated.
--
-- Archiving a group is the existing set_chat_group_hidden (the app now calls
-- hidden groups archived). Nothing here changes who is in a group, who can
-- post, who sees a post or a parent's copy (AGENTS.md, "No social media
-- features for children"): every function changes only the signed-in
-- member's own rows.

begin;

-- ---------------------------------------------------------------------------
-- 1. Mute
-- ---------------------------------------------------------------------------

create table if not exists public.chat_group_muted (
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  muted_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);

create index if not exists chat_group_muted_profile_idx on public.chat_group_muted (profile_id);

alter table public.chat_group_muted enable row level security;
-- Reached only through the functions below.
revoke all on public.chat_group_muted from public, anon, authenticated;
grant all on public.chat_group_muted to service_role;

-- The groups the signed-in member muted.
create or replace function public.my_muted_chat_groups()
returns table (group_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select m.group_id from public.chat_group_muted m where m.profile_id = auth.uid();
$$;

revoke execute on function public.my_muted_chat_groups() from public, anon;
grant execute on function public.my_muted_chat_groups() to authenticated;

-- Mutes a group's notifications for the signed-in member, or turns them back on.
create or replace function public.set_chat_group_muted(p_group_id uuid, p_muted boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if not public.chat_groups_on() then
    raise exception 'Chat groups are turned off for the club';
  end if;
  if p_muted is null then
    raise exception 'Choose muted or not';
  end if;
  if not exists (select 1 from public.chat_groups where id = p_group_id) then
    raise exception 'That group doesn''t exist';
  end if;
  if p_muted then
    insert into public.chat_group_muted (group_id, profile_id)
    values (p_group_id, auth.uid())
    on conflict do nothing;
  else
    delete from public.chat_group_muted where group_id = p_group_id and profile_id = auth.uid();
  end if;
end;
$$;

revoke execute on function public.set_chat_group_muted(uuid, boolean) from public, anon;
grant execute on function public.set_chat_group_muted(uuid, boolean) to authenticated;

-- As in 20261130100000_message_push_notifications.sql, plus: nothing for a
-- post in a group the member muted.
create or replace function public.message_push_allowed(
  p_message_id uuid,
  p_profile_id uuid,
  p_chat_group_id uuid
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  v_ok boolean;
begin
  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  v_ok := public.is_approved() and public.is_message_recipient(p_message_id);
  if v_ok and p_chat_group_id is not null then
    v_ok := public.chat_groups_on()
      and not public.chat_post_hidden_from_me(p_message_id)
      and not public.chat_post_blocked_for_me(p_message_id)
      and not exists (
        select 1 from public.chat_group_hidden h
        where h.group_id = p_chat_group_id and h.profile_id = p_profile_id
      )
      and not exists (
        select 1 from public.chat_group_muted m
        where m.group_id = p_chat_group_id and m.profile_id = p_profile_id
      );
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
  return coalesce(v_ok, false);
end;
$$;

revoke execute on function public.message_push_allowed(uuid, uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Pin
-- ---------------------------------------------------------------------------

create table if not exists public.chat_group_pinned (
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  pinned_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);

create index if not exists chat_group_pinned_profile_idx on public.chat_group_pinned (profile_id);

alter table public.chat_group_pinned enable row level security;
-- Reached only through the functions below.
revoke all on public.chat_group_pinned from public, anon, authenticated;
grant all on public.chat_group_pinned to service_role;

-- The groups the signed-in member pinned, first pinned first.
create or replace function public.my_pinned_chat_groups()
returns table (group_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select p.group_id from public.chat_group_pinned p
  where p.profile_id = auth.uid()
  order by p.pinned_at, p.group_id;
$$;

revoke execute on function public.my_pinned_chat_groups() from public, anon;
grant execute on function public.my_pinned_chat_groups() to authenticated;

-- Pins a group to the top of the signed-in member's Inbox, or unpins it.
create or replace function public.set_chat_group_pinned(p_group_id uuid, p_pinned boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if not public.chat_groups_on() then
    raise exception 'Chat groups are turned off for the club';
  end if;
  if p_pinned is null then
    raise exception 'Choose pinned or not';
  end if;
  if not exists (select 1 from public.chat_groups where id = p_group_id) then
    raise exception 'That group doesn''t exist';
  end if;
  if p_pinned then
    if not exists (
      select 1 from public.chat_group_pinned where group_id = p_group_id and profile_id = auth.uid()
    ) and (select count(*) from public.chat_group_pinned where profile_id = auth.uid()) >= 3 then
      raise exception 'You can pin up to 3 groups. Unpin one first.';
    end if;
    insert into public.chat_group_pinned (group_id, profile_id)
    values (p_group_id, auth.uid())
    on conflict do nothing;
  else
    delete from public.chat_group_pinned where group_id = p_group_id and profile_id = auth.uid();
  end if;
end;
$$;

revoke execute on function public.set_chat_group_pinned(uuid, boolean) from public, anon;
grant execute on function public.set_chat_group_pinned(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Read and unread from the Inbox
-- ---------------------------------------------------------------------------

-- One message read or unread in the member's own list. Nobody's receipt
-- changes, and an archived copy stays archived.
create or replace function public.set_message_inbox_read(p_message_id uuid, p_read boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if p_read is null then
    raise exception 'Choose read or unread';
  end if;
  update public.message_recipients
  set inbox_state = case when p_read then 'read' else 'unread' end
  where message_id = p_message_id
    and profile_id = auth.uid()
    and unread is distinct from not p_read;
end;
$$;

revoke execute on function public.set_message_inbox_read(uuid, boolean) from public, anon;
grant execute on function public.set_message_inbox_read(uuid, boolean) to authenticated;

-- A group read (every post) or unread (its newest post the member can see)
-- in the member's own list. Nobody's receipt changes.
create or replace function public.set_chat_group_inbox_read(p_group_id uuid, p_read boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if not public.chat_groups_on() then
    raise exception 'Chat groups are turned off for the club';
  end if;
  if p_read is null then
    raise exception 'Choose read or unread';
  end if;
  if p_read then
    update public.message_recipients
    set inbox_state = 'read'
    where profile_id = auth.uid() and chat_group_id = p_group_id and unread;
  else
    update public.message_recipients r
    set inbox_state = 'unread'
    where r.ctid = (
      select r2.ctid
      from public.message_recipients r2
      join public.messages m on m.id = r2.message_id
      where r2.profile_id = auth.uid()
        and r2.chat_group_id = p_group_id
        and public.is_message_recipient(r2.message_id)
        and not public.chat_post_hidden_from_me(r2.message_id)
        and not public.chat_post_blocked_for_me(r2.message_id)
      order by m.created_at desc
      limit 1
    );
  end if;
end;
$$;

revoke execute on function public.set_chat_group_inbox_read(uuid, boolean) from public, anon;
grant execute on function public.set_chat_group_inbox_read(uuid, boolean) to authenticated;

-- "Mark all read" for the Inbox, messages and groups together. Archived
-- groups' posts are read already. Nobody's receipt changes.
create or replace function public.mark_inbox_read()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows integer;
begin
  if auth.uid() is null then
    return 0;
  end if;
  update public.message_recipients
  set inbox_state = 'read'
  where profile_id = auth.uid()
    and unread
    and archived_at is null;
  get diagnostics v_rows = row_count;
  return v_rows;
end;
$$;

revoke execute on function public.mark_inbox_read() from public, anon;
grant execute on function public.mark_inbox_read() to authenticated;

commit;
