-- Files and photos in chat groups (Matt, 9 December 2026: "Add a toggled
-- feature to allow files and images in the chat feature. To save space can we
-- reduce the file size on the images and have a file limit for the feature of
-- up to 10mb. Call out any performance issue risks. Also allow the admin to
-- Limit under 18s"; "When clicking on an image open it larger/fullscreen";
-- "Allow docs and images to be downloaded").
--
-- A member who may post in a group can add up to four photos or files to a
-- post. The app shrinks photos before they leave the phone (longest side
-- 1600 pixels, JPEG), and nothing over 10 MB is taken: the app refuses it,
-- the storage bucket refuses it, and post_chat_files() checks the stored size
-- again. Photos, PDFs, Word, Excel and PowerPoint files, and plain text or CSV
-- only: no videos or audio.
--
-- Safe files only (cyber risks, Matt, 9 December 2026):
--   * Every photo is redrawn as a new JPEG on the phone, which keeps only the
--     pixels: location and other EXIF data never leave the phone, and only
--     image/jpeg is stored for photos (no PNG, HEIC, GIF or SVG).
--   * Documents are PDF and the modern Office formats (.docx, .xlsx, .pptx),
--     which can't hold macros; the older .doc, .xls and .ppt, macro-enabled
--     files, HTML, SVG, programs and archives are refused.
--   * The app checks a file's first bytes match its type before it uploads;
--     here the type must be on the list and the file name must end in that
--     type's extension (chat_file_name_ok), so a file is always stored,
--     served and opened as what it says it is.
--
-- Two club settings, on club_settings (not the features list, so a save of
-- another settings page can never turn them off), both under Club setup >
-- Chat groups > Files and photos:
--   * chat_files: on or off. Off until an admin turns it on. Chat groups (and
--     Messages) must be on too, so a chat groups pilot covers files as well.
--   * chat_files_under_18, what happens in a group with a member under 18 in
--     it (parents and guardians are adults and never make a group one):
--       'left_out' (the default): no files or photos in that group, from
--                  anyone;
--       'see_only': adults send them, and members under 18 see them but
--                  can't send any (nor can a parent posting for a child with
--                  no account, who posts as the child);
--       'send':     members under 18 send them too, only where they may post.
-- Turning either off hides files already sent (nothing is deleted), and
-- turning it back on brings them back.
--
-- Child safety (docs/security/privacy-and-social-media-assessment-2026-10-13.md,
-- section 2, "Files and photos in chat groups", assessed 9 December 2026):
--   * a file or photo is part of a post: it reaches exactly who the post
--     reaches, parents' copies included, and nobody outside the group;
--   * a coach who hides a post hides its files with it (MSG-10); its author,
--     the coaches and the author's parents still see them;
--   * files go with the post's text when the club's keep period removes it;
--   * a safeguarding officer with approved access to a member's messages
--     (SG-9) sees the files of the posts that access covers;
--   * links to files last minutes, are made only for those who may see them,
--     and the bucket is private.
--
-- Additive: one new table (reached only through the functions below), two new
-- club_settings columns with defaults, a new private storage bucket and its
-- policies, and new functions. No stored rows change.

begin;

-- ---------------------------------------------------------------------------
-- 1. Settings
-- ---------------------------------------------------------------------------

alter table public.club_settings
  add column if not exists chat_files boolean not null default false;
alter table public.club_settings
  add column if not exists chat_files_under_18 text not null default 'left_out';

alter table public.club_settings drop constraint if exists club_settings_chat_files_under_18;
alter table public.club_settings add constraint club_settings_chat_files_under_18
  check (chat_files_under_18 in ('left_out', 'see_only', 'send'));

-- The club's file settings, for the admins' settings page.
create or replace function public.chat_files_settings()
returns table (files_on boolean, under_18 text)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(s.chat_files, false), coalesce(s.chat_files_under_18, 'left_out')
  from (select 1) one
  left join public.club_settings s on s.id
  where public.is_approved();
$$;

revoke execute on function public.chat_files_settings() from public, anon;
grant execute on function public.chat_files_settings() to authenticated;

-- An admin turns files on or off, and says what happens in groups with
-- members under 18. Either may be left null to keep what's saved.
create or replace function public.admin_set_chat_files(p_on boolean, p_under_18 text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change club settings';
  end if;
  if p_under_18 is not null and p_under_18 not in ('left_out', 'see_only', 'send') then
    raise exception 'Choose what happens in groups with under 18s';
  end if;
  update public.club_settings
  set chat_files = coalesce(p_on, chat_files),
      chat_files_under_18 = coalesce(p_under_18, chat_files_under_18),
      updated_at = now()
  where id;
end;
$$;

revoke execute on function public.admin_set_chat_files(boolean, text) from public, anon;
grant execute on function public.admin_set_chat_files(boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Table and bucket
-- ---------------------------------------------------------------------------

create table if not exists public.chat_files (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  uploaded_by uuid references public.profiles (id) on delete set null,
  -- <group id>/<uploader id>/<upload id>/<file name> in the chat-files bucket.
  path text not null unique,
  name text not null check (length(name) between 1 and 200),
  content_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  -- A photo's size in pixels, to draw its space before it loads.
  width int check (width is null or width > 0),
  height int check (height is null or height > 0),
  sort_order smallint not null default 0,
  -- True when the post had no words of its own, so its text is the line
  -- post_chat_files() wrote ("Sent a photo") and the app needn't show it.
  auto_text boolean not null default false,
  created_at timestamptz not null default now(),
  -- When the keep period removed the file (with its post's text).
  removed_at timestamptz
);

create index if not exists chat_files_message_idx on public.chat_files (message_id);
create index if not exists chat_files_group_idx on public.chat_files (group_id);

alter table public.chat_files enable row level security;
-- Like every table since the AI connector (AI-1): an assistant's sign-in reaches no row.
drop policy if exists "no AI assistant sign-ins" on public.chat_files;
create policy "no AI assistant sign-ins" on public.chat_files as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
-- Reached only through the functions below.
revoke all on public.chat_files from public, anon, authenticated;
grant all on public.chat_files to service_role;

-- Private: files are reached only through short-lived signed links. 10 MB each.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-files', 'chat-files', false, 10485760,
  array[
    'image/jpeg',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'text/csv'
  ]
)
on conflict (id) do nothing;

-- The same list, for post_chat_files(). Kept in step with the bucket above
-- and CHAT_FILE_TYPES in src/lib/chat-files.ts (a test checks both).
create or replace function public.chat_file_type_ok(p_type text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_type in (
    'image/jpeg',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'text/csv'
  );
$$;

revoke execute on function public.chat_file_type_ok(text) from public, anon, authenticated;

-- The file name (the last part of its path) ends in the extension of its
-- type, so nobody stores "drill.html" or "plan.pdf.exe" labelled as a PDF.
-- Kept in step with nameForType in src/lib/chat-files.ts.
create or replace function public.chat_file_name_ok(p_path text, p_type text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(lower(substring(split_part(p_path, '/', 4) from '\.([A-Za-z0-9]+)$')) = any (
    case p_type
      when 'image/jpeg' then array['jpg', 'jpeg']
      when 'application/pdf' then array['pdf']
      when 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' then array['docx']
      when 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' then array['xlsx']
      when 'application/vnd.openxmlformats-officedocument.presentationml.presentation' then array['pptx']
      when 'text/plain' then array['txt']
      when 'text/csv' then array['csv']
      else array[]::text[]
    end), false);
$$;

revoke execute on function public.chat_file_name_ok(text, text) from public, anon, authenticated;

-- A stored file's path is <group id>/<uploader id>/<upload id>/<file name>.
-- Returns its group and uploader, or nulls when the path isn't that shape.
create or replace function public.chat_file_path(p_name text, out group_id uuid, out uploader_id uuid)
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_parts text[] := string_to_array(p_name, '/');
  v_uuid constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
begin
  if coalesce(array_length(v_parts, 1), 0) <> 4
    or v_parts[1] !~ v_uuid or v_parts[2] !~ v_uuid or v_parts[3] !~ v_uuid
    or v_parts[4] = '' then
    return;
  end if;
  group_id := v_parts[1]::uuid;
  uploader_id := v_parts[2]::uuid;
end;
$$;

revoke execute on function public.chat_file_path(text) from public, anon;
grant execute on function public.chat_file_path(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Where files work
-- ---------------------------------------------------------------------------

-- Files on for the signed-in member: chat groups on, and the club's switch.
-- Not for the app to call (the app asks each group, below).
create or replace function public.chat_files_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.chat_groups_on()
    and coalesce((select s.chat_files from public.club_settings s where s.id), false);
$$;

revoke execute on function public.chat_files_on() from public, anon, authenticated;

-- What the club does in groups with a member under 18.
create or replace function public.chat_files_under_18()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.chat_files_under_18 from public.club_settings s where s.id), 'left_out');
$$;

revoke execute on function public.chat_files_under_18() from public, anon, authenticated;

-- Whether files show in a group: on, and either no member under 18 in it or
-- the club lets files into groups with children.
create or replace function public.chat_files_in_group(p_group public.chat_groups)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.chat_files_on()
    and (public.chat_files_under_18() <> 'left_out' or not public.chat_group_has_minor(p_group));
$$;

revoke execute on function public.chat_files_in_group(public.chat_groups) from public, anon, authenticated;

-- Whether a member may send files in a group: files show there, they may
-- post there, and they aren't under 18 (nor posting for a child with no
-- account) unless the club lets under 18s send them.
create or replace function public.chat_files_can_send(p_group public.chat_groups, p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.chat_files_in_group(p_group)
    and p_group.deleted_at is null
    and not (p_group.kind = 'team_all' and p_group.turned_on_at is null)
    and public.chat_can_post(p_group, p_profile_id)
    and (
      public.chat_files_under_18() = 'send'
      or (
        not public.chat_member_is_minor(p_profile_id)
        and (
          p_group.kind <> 'team_all'
          or public.chat_group_in_own_role(p_group, p_profile_id)
          or not public.chat_group_acts_for(p_group, p_profile_id, true)
        )
      )
    );
$$;

revoke execute on function public.chat_files_can_send(public.chat_groups, uuid) from public, anon, authenticated;

-- The signed-in member may upload into this group's folder now.
create or replace function public.chat_files_can_send_to(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.chat_groups g
    where g.id = p_group_id
      and public.is_approved()
      and not public.is_stood_down()
      and public.chat_files_can_send(g, auth.uid())
  );
$$;

revoke execute on function public.chat_files_can_send_to(uuid) from public, anon;
grant execute on function public.chat_files_can_send_to(uuid) to authenticated;

-- Files in a group for the signed-in member:
--   'send'         files show and the member can add them;
--   'see_under_18' files show; the member posts but can't add them (under 18,
--                  or posting for a child, where the club lets only adults);
--   'see'          files show; the member doesn't post here;
--   'under_18'     off in this group because a member under 18 is in it;
--   'off'          off for the club (or chat groups are).
create or replace function public.chat_group_file_status(p_group_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not public.chat_files_on() or g.id is null then 'off'
    when not public.chat_files_in_group(g) then 'under_18'
    when public.chat_files_can_send_to(g.id) then 'send'
    when public.chat_can_post(g, auth.uid()) and not public.is_stood_down() then 'see_under_18'
    else 'see'
  end
  from (select 1) one
  left join public.chat_groups g on g.id = p_group_id;
$$;

revoke execute on function public.chat_group_file_status(uuid) from public, anon;
grant execute on function public.chat_group_file_status(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Who sees a file
-- ---------------------------------------------------------------------------

-- Whether the signed-in member sees a post's files as a member: they sent it
-- (and the group is still there), or it reached them (is_message_recipient
-- already leaves out hidden posts, stood-down roles, deleted groups and a
-- child with no verified parent), and files show in its group.
create or replace function public.chat_file_message_visible(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.messages m
    join public.chat_groups g on g.id = m.chat_group_id
    where m.id = p_message_id
      and m.audience = 'chat'
      and public.chat_files_in_group(g)
      and (
        (m.sender_id = auth.uid() and not public.is_stood_down()
          and g.deleted_at is null
          and not (g.kind = 'team_all' and g.turned_on_at is null))
        or public.is_message_recipient(m.id)
      )
  );
$$;

revoke execute on function public.chat_file_message_visible(uuid) from public, anon, authenticated;

-- Whether an open message access request of the signed-in safeguarding
-- officer covers this post (SG-9): it was sent or received by the member the
-- request is about, between its dates.
create or replace function public.chat_file_open_access(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.my_safeguarding_post() is not null and exists (
    select 1
    from public.message_access_requests r
    join public.messages m on m.id = p_message_id
    where r.requested_by = auth.uid()
      and r.status = 'approved'
      and r.access_expires_at > now()
      and (m.sender_id = r.subject_id or exists (
        select 1 from public.message_recipients mr
        where mr.message_id = m.id and mr.profile_id = r.subject_id
      ))
      and (m.created_at at time zone public.club_timezone())::date
          between r.from_date and r.to_date
  );
$$;

revoke execute on function public.chat_file_open_access(uuid) from public, anon, authenticated;

-- Whether the signed-in member may open a stored file: it belongs to a post
-- and isn't removed, and they see that post's files.
create or replace function public.chat_file_visible(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.chat_files f
    where f.path = p_path
      and f.removed_at is null
      and (public.chat_file_message_visible(f.message_id) or public.chat_file_open_access(f.message_id))
  );
$$;

revoke execute on function public.chat_file_visible(text) from public, anon;
grant execute on function public.chat_file_visible(text) to authenticated;

-- A file the signed-in member uploaded that no post holds yet, which they may
-- take away again (a post that failed, or a file they took off before posting).
create or replace function public.chat_file_unposted_mine(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (public.chat_file_path(p_path)).uploader_id = auth.uid()
    and not exists (select 1 from public.chat_files f where f.path = p_path);
$$;

revoke execute on function public.chat_file_unposted_mine(text) from public, anon;
grant execute on function public.chat_file_unposted_mine(text) to authenticated;

drop policy if exists "Members who may send files upload them to their group" on storage.objects;
create policy "Members who may send files upload them to their group"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-files'
    and (public.chat_file_path(name)).uploader_id = auth.uid()
    and public.chat_files_can_send_to((public.chat_file_path(name)).group_id)
  );

-- Uploaders also see what they uploaded and haven't posted yet, so they can
-- take it back (the storage API needs to see a file to remove it).
drop policy if exists "Whoever sees a post sees its files" on storage.objects;
create policy "Whoever sees a post sees its files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-files'
    and (public.chat_file_visible(name) or public.chat_file_unposted_mine(name))
  );

drop policy if exists "Members take back files they haven't posted" on storage.objects;
create policy "Members take back files they haven't posted"
  on storage.objects for delete to authenticated
  using (bucket_id = 'chat-files' and public.chat_file_unposted_mine(name));

-- ---------------------------------------------------------------------------
-- 5. What the app calls
-- ---------------------------------------------------------------------------

-- The line a post with files but no words of its own carries, for the Inbox,
-- notifications and parents' copies: "Sent a photo", "Sent 2 photos and a file".
create or replace function public.chat_files_line(p_photos int, p_files int)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'Sent ' || concat_ws(' and ',
    case when p_photos = 1 then 'a photo' when p_photos > 1 then p_photos || ' photos' end,
    case when p_files = 1 then 'a file' when p_files > 1 then p_files || ' files' end);
$$;

revoke execute on function public.chat_files_line(int, int) from public, anon;
grant execute on function public.chat_files_line(int, int) to authenticated;

-- Posts to a group with up to four files the member has already uploaded
-- into the group's folder. p_files is a list of
-- {"path", "name", "content_type", "width", "height"}. Words are optional;
-- without them the post says what was sent. Returns the post.
create or replace function public.post_chat_files(p_group_id uuid, p_body text, p_files jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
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
      left(coalesce(nullif(btrim(v_file ->> 'name'), ''), (string_to_array(v_path, '/'))[4]), 200),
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
$$;

revoke execute on function public.post_chat_files(uuid, text, jsonb) from public, anon;
grant execute on function public.post_chat_files(uuid, text, jsonb) to authenticated;

-- The files of the given posts that the signed-in member sees, in order.
create or replace function public.chat_post_files(p_message_ids uuid[])
returns table (
  id uuid,
  message_id uuid,
  path text,
  name text,
  content_type text,
  size_bytes bigint,
  width int,
  height int,
  auto_text boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select f.id, f.message_id, f.path, f.name, f.content_type, f.size_bytes, f.width, f.height, f.auto_text
  from public.chat_files f
  where f.message_id = any (p_message_ids[1:200])
    and f.removed_at is null
    and public.chat_file_message_visible(f.message_id)
  order by f.message_id, f.sort_order;
$$;

revoke execute on function public.chat_post_files(uuid[]) from public, anon;
grant execute on function public.chat_post_files(uuid[]) to authenticated;

-- The files of one post under an open message access request (SG-9). The
-- opening is logged by open_accessed_message, which the app calls first.
create or replace function public.accessed_message_files(p_request_id uuid, p_message_id uuid)
returns table (
  id uuid,
  message_id uuid,
  path text,
  name text,
  content_type text,
  size_bytes bigint,
  width int,
  height int,
  auto_text boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_request public.message_access_requests := public.message_access_open_request(p_request_id);
begin
  if not public.chat_file_open_access(p_message_id) then
    raise exception 'That message isn''t covered by this request';
  end if;
  return query
  select f.id, f.message_id, f.path, f.name, f.content_type, f.size_bytes, f.width, f.height, f.auto_text
  from public.chat_files f
  where f.message_id = p_message_id and f.removed_at is null
  order by f.sort_order;
end;
$$;

revoke execute on function public.accessed_message_files(uuid, uuid) from public, anon;
grant execute on function public.accessed_message_files(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Keep periods and tidying up
-- ---------------------------------------------------------------------------

-- For the daily removal run (supabase/functions/purge-expired-injuries):
-- files whose post's text the keep period removed, and files nobody posted
-- (a post that failed, or a post that went with a deleted account) once a day
-- old. The run removes them from storage, then mark_removed_chat_files().
create or replace function public.expired_chat_files()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select f.path
  from public.chat_files f
  join public.messages m on m.id = f.message_id
  where f.removed_at is null and m.body_removed_at is not null
  union
  select o.name
  from storage.objects o
  where o.bucket_id = 'chat-files'
    and o.created_at < now() - interval '1 day'
    and not exists (select 1 from public.chat_files f where f.path = o.name);
$$;

revoke execute on function public.expired_chat_files() from public, anon, authenticated;
grant execute on function public.expired_chat_files() to service_role;

-- Marks the files the run removed. Their names stay with the post.
create or replace function public.mark_removed_chat_files()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  update public.chat_files f
  set removed_at = now()
  from public.messages m
  where m.id = f.message_id
    and f.removed_at is null
    and m.body_removed_at is not null
    and not exists (
      select 1 from storage.objects o where o.bucket_id = 'chat-files' and o.name = f.path
    );
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.mark_removed_chat_files() from public, anon, authenticated;
grant execute on function public.mark_removed_chat_files() to service_role;

commit;
