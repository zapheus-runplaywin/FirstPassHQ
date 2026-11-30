-- Push notifications for new messages and chat group posts, and the to-dos
-- that weren't pushed yet (Matt, 30 November 2026: "Let's turn on
-- notifications").
--
-- 1. Messages. Each new copy of a message (message_recipients) is marked
--    push_due. A job every minute sends one notification per member for
--    what's new: their own messages, the copies a parent or guardian gets of
--    their child's messages, and posts in chat groups. It keeps the club's
--    quiet hours (push_quiet_hours, 8 pm to 7 am): a message sent then waits
--    for 7 am. Anything not sent within 13 hours is dropped, so a stopped job
--    never sends a backlog. Nothing goes to a copy the member has already
--    read or archived, a post a coach removed, a post by someone the member
--    blocked, a group they hid, or anything the app wouldn't show them
--    (is_message_recipient: guests, locked children, stood-down roles, and a
--    child's group posts while no verified parent is linked). A blocked
--    author's post still reaches a parent's copy, because blocking never
--    hides a parent's copy.
--
--    Notifications can show on a locked phone and their text leaves the
--    club's database, so they never include a message's words: only who it
--    is from, the group, and for a parent the child it was sent to.
--
--    Members turn each kind off in Your details: push_settings.messages and
--    push_settings.chat (both on until changed).
--
-- 2. To-dos. member_todos gains the home screen to-dos added since it was
--    last brought up to date: suggested events and declined suggestions,
--    message access requests, "Add a second admin" and the selection round
--    dates, summaries and thin rounds.
--
-- Additive only: new columns with defaults, a new index, and new or replaced
-- functions. Existing rows are not changed; existing copies of messages get
-- push_due false, so nothing already sent is pushed.

begin;

-- ---------------------------------------------------------------------------
-- 1. Switches and the due mark
-- ---------------------------------------------------------------------------

alter table public.push_settings
  add column if not exists messages boolean not null default true,
  add column if not exists chat boolean not null default true;

-- Existing copies take false; copies made from now on take true.
alter table public.message_recipients
  add column if not exists push_due boolean not null default false;
alter table public.message_recipients
  alter column push_due set default true;

comment on column public.message_recipients.push_due is
  'Whether this copy still waits for its push notification (send_message_pushes).';

create index if not exists message_recipients_push_due_idx
  on public.message_recipients (profile_id) where push_due;

-- The signed-in member's three switches.
create or replace function public.my_notification_settings()
returns table (todos boolean, messages boolean, chat boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(s.todos, true), coalesce(s.messages, true), coalesce(s.chat, true)
  from (select auth.uid() as id) me
  left join public.push_settings s on s.profile_id = me.id
  where me.id is not null;
$$;

revoke execute on function public.my_notification_settings() from public, anon;
grant execute on function public.my_notification_settings() to authenticated;

-- Turns message or chat group notifications on or off for the signed-in member.
create or replace function public.set_message_notifications(p_kind text, p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if p_on is null then
    raise exception 'Choose on or off';
  end if;
  if p_kind is null or p_kind not in ('messages', 'chat') then
    raise exception 'Choose messages or chat';
  end if;
  insert into public.push_settings (profile_id, messages, chat, updated_at)
    values (auth.uid(), case when p_kind = 'messages' then p_on else true end,
      case when p_kind = 'chat' then p_on else true end, now())
    on conflict (profile_id) do update
      set messages = case when p_kind = 'messages' then p_on else public.push_settings.messages end,
          chat = case when p_kind = 'chat' then p_on else public.push_settings.chat end,
          updated_at = now();
end;
$$;

revoke execute on function public.set_message_notifications(text, boolean) from public, anon;
grant execute on function public.set_message_notifications(text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Who may be told about a copy
-- ---------------------------------------------------------------------------

-- Whether the member would see this copy in the app now, worked out as the
-- member, the way member_todos does. p_own_post: the member's own copy of a
-- chat group post (shown in Groups), as opposed to a parent's copy.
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
      );
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
  return coalesce(v_ok, false);
end;
$$;

revoke execute on function public.message_push_allowed(uuid, uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Sending
-- ---------------------------------------------------------------------------

create or replace function public.send_message_pushes(p_now timestamptz default now())
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_member record;
  v_count int;
  v_first record;
  v_senders text[];
  v_title text;
  v_body text;
  v_href text;
  v_kind text;
  v_messages jsonb := '[]'::jsonb;
  v_sent int := 0;
  v_batch jsonb;
  i int;
begin
  -- One run at a time, so a slow run and the next can't both send.
  if not pg_try_advisory_xact_lock(hashtext('send_message_pushes')) then
    return 0;
  end if;
  -- Quiet hours: what's new waits for 7 am.
  if public.push_quiet_hours(p_now) then
    return 0;
  end if;

  -- Too old to be news: never sent.
  update public.message_recipients r
    set push_due = false
    where r.push_due and r.created_at <= p_now - interval '13 hours';

  for v_member in
    select r.profile_id, coalesce(s.messages, true) as messages_on, coalesce(s.chat, true) as chat_on
    from public.message_recipients r
    left join public.push_settings s on s.profile_id = r.profile_id
    where r.push_due
    group by r.profile_id, s.messages, s.chat
  loop
    begin
      create temp table if not exists pg_temp.message_push_wanted (
        message_id uuid, created_at timestamptz, chat_group_id uuid, for_child_names text[],
        sender_name text, audience text, has_question boolean, group_name text
      ) on commit drop;
      truncate pg_temp.message_push_wanted;

      insert into pg_temp.message_push_wanted
        select r.message_id, r.created_at, r.chat_group_id, r.for_child_names,
          coalesce(nullif(btrim(m.sender_name), ''), 'The club'), m.audience::text,
          m.answer_options is not null,
          (select public.chat_group_name(g) from public.chat_groups g where g.id = r.chat_group_id)
        from public.message_recipients r
        join public.messages m on m.id = r.message_id
        where r.profile_id = v_member.profile_id
          and r.push_due
          and r.unread
          and r.archived_at is null
          and m.removed_at is null
          and m.sender_id is distinct from r.profile_id
          and case when r.chat_group_id is null then v_member.messages_on else v_member.chat_on end
          and public.message_push_allowed(r.message_id, r.profile_id, r.chat_group_id);

      -- Everything due for this member has had its turn, sent or not.
      update public.message_recipients r
        set push_due = false
        where r.profile_id = v_member.profile_id and r.push_due;

      select count(*)::int into v_count from pg_temp.message_push_wanted;
      if v_count = 0 then
        continue;
      end if;

      if v_count = 1 then
        select * into v_first from pg_temp.message_push_wanted;
        if v_first.chat_group_id is not null then
          v_kind := 'chat';
          v_title := coalesce(v_first.group_name, 'Chat group');
          v_body := 'New post from ' || v_first.sender_name;
          v_href := '/messages/group/' || v_first.chat_group_id;
        else
          v_kind := 'message';
          v_title := 'Message from ' || v_first.sender_name;
          v_body := case
            when v_first.for_child_names is not null and cardinality(v_first.for_child_names) > 0 then
              'Your copy of a message to ' || array_to_string(v_first.for_child_names, ' and ')
            when v_first.has_question then 'It has a question for you to answer'
            else 'Open it in Messages'
          end;
          v_href := '/messages/' || v_first.message_id;
        end if;
      else
        select array_agg(w.sender_name order by w.first_at) into v_senders
        from (
          select sender_name, min(created_at) as first_at
          from pg_temp.message_push_wanted group by sender_name
        ) w;
        v_kind := 'messages';
        v_title := v_count || ' new messages';
        v_body := 'From ' || case
          when cardinality(v_senders) = 1 then v_senders[1]
          when cardinality(v_senders) = 2 then v_senders[1] || ' and ' || v_senders[2]
          when cardinality(v_senders) = 3 then v_senders[1] || ', ' || v_senders[2] || ' and ' || v_senders[3]
          else v_senders[1] || ', ' || v_senders[2] || ' and ' || (cardinality(v_senders) - 2) || ' others'
        end;
        v_href := '/messages';
      end if;

      select v_messages || coalesce(jsonb_agg(jsonb_build_object(
        'to', t.token,
        'title', v_title,
        'body', left(v_body, 300),
        'data', jsonb_build_object('kind', v_kind, 'href', v_href, 'club', t.club_code),
        'sound', 'default',
        'channelId', 'messages'
      )), '[]'::jsonb)
      into v_messages
      from public.push_tokens t
      where t.profile_id = v_member.profile_id;
      if exists (select 1 from public.push_tokens t where t.profile_id = v_member.profile_id) then
        v_sent := v_sent + 1;
      end if;
    exception when others then
      -- One member's messages failing mustn't stop everyone else's.
      raise warning 'Message push for % failed: %', v_member.profile_id, sqlerrm;
    end;
  end loop;

  -- Expo takes up to 100 messages per request. Sent once this commits.
  i := 0;
  while i < jsonb_array_length(v_messages) loop
    select jsonb_agg(m) into v_batch
    from (
      select m from jsonb_array_elements(v_messages) with ordinality as e(m, n)
      where n > i and n <= i + 100
    ) batch;
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_batch,
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
    );
    i := i + 100;
  end loop;

  return v_sent;
end;
$$;

revoke execute on function public.send_message_pushes(timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. To-dos added to the home screen since member_todos was last brought up
--    to date (src/lib/todos.ts)
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'member_todos_before_events'
  ) then
    alter function public.member_todos(uuid, timestamptz) rename to member_todos_before_events;
  end if;
end;
$$;

revoke execute on function public.member_todos_before_events(uuid, timestamptz) from public, anon, authenticated;

-- As before, plus the message access, second admin, suggested event and
-- selection round to-dos. Keys say when to send again: a new request or
-- suggestion carries a newer time.
create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
  v_n int;
  v_newest timestamptz;
  v_today date;
begin
  return query select * from public.member_todos_before_events(p_profile_id, p_now);

  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  if public.is_approved() then
    v_today := (p_now at time zone public.club_timezone())::date;

    -- A safeguarding officer is waiting to look into a concern.
    select count(*)::int, max(q.created_at) into v_n, v_newest
    from public.message_access_requests q
    where q.status = 'pending' and public.message_access_can_decide(q);
    if v_n > 0 then
      todo_key := 'message-access-decide:' || (extract(epoch from v_newest) * 1000000)::bigint;
      title := 'Answer ' || v_n || case when v_n = 1 then ' request' else ' requests' end || ' to read messages';
      detail := 'From the Child Safety Officer or Complaints Manager, for a concern';
      href := '/concerns/message-access';
      return next;
    end if;

    -- The officer's own approved access, while it lasts.
    for r in
      select q.id from public.message_access_requests q
      where q.requested_by = p_profile_id and q.status = 'approved' and q.access_expires_at > p_now
        and public.my_safeguarding_post() is not null
      order by q.decided_at desc
      limit 1
    loop
      todo_key := 'message-access-open:' || r.id;
      title := 'Read the messages you were approved to read';
      detail := 'Your access lasts 24 hours from approval';
      href := '/concerns/message-access';
      return next;
    end loop;

    -- The only admin.
    if (select t.only_one_admin from public.message_access_todo() t) then
      todo_key := 'second-admin';
      title := 'Add a second admin';
      detail := 'A backup when you''re away, and someone to verify your own check';
      href := '/admin';
      return next;
    end if;

    if public.calendar_on() then
      -- Suggested events waiting for an admin, a repeating one counted once.
      if public.is_admin() then
        select count(distinct coalesce(e.series_id, e.id))::int, max(e.created_at) into v_n, v_newest
        from public.hq_calendar_events e
        where e.status = 'suggested' and e.ends_at > p_now;
        if v_n > 0 then
          todo_key := 'event-suggestions:' || (extract(epoch from v_newest) * 1000000)::bigint;
          title := 'Answer ' || v_n || ' suggested ' || case when v_n = 1 then 'event' else 'events' end;
          detail := 'Add them to the calendar, or decline with a reason';
          href := '/admin/event-suggestions';
          return next;
        end if;
      end if;

      -- The member's own suggestions an admin declined, the first of each series.
      for r in
        select distinct on (coalesce(e.series_id, e.id)) e.id, e.title
        from public.hq_calendar_events e
        where e.status = 'declined' and e.created_by = p_profile_id and e.ends_at > p_now
        order by coalesce(e.series_id, e.id), e.starts_at
      loop
        todo_key := 'event-declined:' || r.id;
        title := '“' || r.title || '” wasn’t added to the calendar';
        detail := 'See why, then clear it away';
        href := '/event/' || r.id;
        return next;
      end loop;
    end if;

    -- Selection rounds.
    for r in select * from public.my_selection_todos() loop
      if r.kind = 'date' then
        todo_key := 'selection-date:' || r.milestone_id;
        title := coalesce(r.title, 'Selection date') || ': ' || r.round_name;
        detail := case when r.due_on < v_today then 'Was due ' else 'Due ' end
          || to_char(r.due_on, 'FMDy FMDD Mon YYYY')
          || case when r.for_admin then '. Mark it done when it is' else '' end;
        href := case when r.for_admin then '/admin/assessments/round?id=' else '/assessments/round?id=' end || r.round_id;
        return next;
      elsif r.kind = 'summaries' then
        v_n := coalesce(r.athletes, 0);
        todo_key := 'selection-summaries:' || r.round_id;
        title := 'Sign your ' || case when v_n = 1 then 'summary' else v_n || ' summaries' end || ': ' || r.round_name;
        detail := case when r.due_on < v_today then 'The round ended ' else 'The round ends ' end
          || to_char(r.due_on, 'FMDy FMDD Mon YYYY');
        href := '/assessments/round?id=' || r.round_id;
        return next;
      elsif r.kind = 'thin' then
        v_n := coalesce(r.athletes, 0);
        todo_key := 'selection-thin:' || r.round_id;
        title := v_n || case when v_n = 1 then ' athlete has' else ' athletes have' end
          || ' nothing written yet: ' || r.round_name;
        detail := 'The round ends ' || to_char(r.due_on, 'FMDy FMDD Mon YYYY');
        href := '/assessments/round?id=' || r.round_id;
        return next;
      end if;
    end loop;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;

revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Every minute
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    if not exists (select 1 from cron.job where jobname = 'send-message-pushes') then
      perform cron.schedule('send-message-pushes', '* * * * *', 'select public.send_message_pushes()');
    end if;
  else
    raise notice 'pg_cron is not available here, so message pushes are not scheduled';
  end if;
end;
$$;

commit;
