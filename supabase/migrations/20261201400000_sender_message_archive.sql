-- Senders archive the messages they sent (Matt, 1 December 2026: "Allow
-- author to archive").
--
-- Since the one Inbox (20261201300000_chat_group_mute_and_inbox.sql) a
-- member's sent messages sit in their Inbox, marked Sent. Archiving worked
-- only on a recipient's own copy (archive_message, 20261121100000), and the
-- sender has no copy, so what they sent stayed in their Inbox for good.
--
-- This adds a sender's own archive:
--
-- - message_sender_archived: one row for each sent message its sender has
--   archived. It is a separate table, not a column on messages, because
--   recipients can read their messages' rows and shouldn't learn that the
--   sender tidied one away. Reached only through the functions below.
-- - archive_sent_message / move_sent_message_to_inbox: the sender archives a
--   message they sent, or brings it back. Only the sender's own messages,
--   never a chat group post (those live in their group), and nothing for a
--   member who is stood down, as Sent shows them nothing either.
-- - my_sent_messages now leaves out what the sender archived (same columns,
--   so apps not yet updated keep working); my_archived_sent_messages lists
--   those; sent_message_archived says whether one message is archived, for
--   the open message's button.
--
-- Archive only, as ever: nothing is deleted. Recipients' copies, parents'
-- copies, answers to a question and read receipts don't change; the sender
-- still opens an archived message and sees its receipts and answers.
--
-- Additive: one new table with its grants, new functions, and a replaced
-- function with the same signature and columns. No stored rows change.

begin;

create table if not exists public.message_sender_archived (
  message_id uuid primary key references public.messages (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  archived_at timestamptz not null default now()
);

create index if not exists message_sender_archived_profile_idx
  on public.message_sender_archived (profile_id, archived_at desc);

-- Reached only through the functions below.
alter table public.message_sender_archived enable row level security;
revoke all on public.message_sender_archived from public, anon, authenticated;
grant all on public.message_sender_archived to service_role;

-- Whether the signed-in member sent this message (not a group post) and may
-- see what they sent.
create or replace function public.is_own_sent_message(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and not public.is_stood_down()
    and exists (
      select 1 from public.messages m
      where m.id = p_message_id and m.sender_id = auth.uid() and m.audience <> 'chat'
    );
$$;

revoke execute on function public.is_own_sent_message(uuid) from public, anon, authenticated;

-- Moves a message the member sent to their Archived. Archiving twice keeps
-- the first time. Anyone else's message, or a group post, is left alone.
create or replace function public.archive_sent_message(p_message_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.message_sender_archived (message_id, profile_id)
  select p_message_id, auth.uid()
  where public.is_own_sent_message(p_message_id)
  on conflict (message_id) do nothing;
$$;

revoke execute on function public.archive_sent_message(uuid) from public, anon;
grant execute on function public.archive_sent_message(uuid) to authenticated;

-- Brings a message the member sent back to their Inbox.
create or replace function public.move_sent_message_to_inbox(p_message_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.message_sender_archived
  where message_id = p_message_id
    and profile_id = auth.uid()
    and public.is_own_sent_message(p_message_id);
$$;

revoke execute on function public.move_sent_message_to_inbox(uuid) from public, anon;
grant execute on function public.move_sent_message_to_inbox(uuid) to authenticated;

-- Whether the member archived this message they sent. False for anyone
-- else's message.
create or replace function public.sent_message_archived(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_own_sent_message(p_message_id)
    and exists (
      select 1 from public.message_sender_archived a
      where a.message_id = p_message_id and a.profile_id = auth.uid()
    );
$$;

revoke execute on function public.sent_message_archived(uuid) from public, anon;
grant execute on function public.sent_message_archived(uuid) to authenticated;

-- Sent lists messages, not group posts, which show in their group, and not
-- the ones the sender archived.
create or replace function public.my_sent_messages()
returns table (
  id uuid,
  body text,
  audience public.message_audience,
  audience_role public.app_role,
  audience_label text,
  created_at timestamptz,
  recipient_count integer,
  read_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    m.id, m.body, m.audience, m.audience_role, m.audience_label, m.created_at,
    count(r.profile_id)::int,
    count(r.read_at)::int
  from public.messages m
  left join public.message_recipients r on r.message_id = m.id
  where m.sender_id = auth.uid() and not public.is_stood_down()
    and m.audience <> 'chat'
    and not exists (select 1 from public.message_sender_archived a where a.message_id = m.id)
  group by m.id
  order by m.created_at desc
  limit 100;
$$;

-- The messages the member sent and archived, newest first, with when each
-- was archived.
create or replace function public.my_archived_sent_messages(p_limit integer default 100)
returns table (
  id uuid,
  body text,
  audience public.message_audience,
  audience_role public.app_role,
  audience_label text,
  created_at timestamptz,
  recipient_count integer,
  read_count integer,
  archived_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    m.id, m.body, m.audience, m.audience_role, m.audience_label, m.created_at,
    count(r.profile_id)::int,
    count(r.read_at)::int,
    a.archived_at
  from public.message_sender_archived a
  join public.messages m on m.id = a.message_id
  left join public.message_recipients r on r.message_id = m.id
  where a.profile_id = auth.uid() and m.sender_id = auth.uid()
    and not public.is_stood_down()
    and m.audience <> 'chat'
  group by m.id, a.archived_at
  order by m.created_at desc
  limit least(greatest(coalesce(p_limit, 100), 1), 1000);
$$;

revoke execute on function public.my_archived_sent_messages(integer) from public, anon;
grant execute on function public.my_archived_sent_messages(integer) to authenticated;

commit;
