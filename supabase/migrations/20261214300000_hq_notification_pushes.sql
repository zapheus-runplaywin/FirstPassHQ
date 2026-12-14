-- What HQ sends by itself is an HQ notification, never a broadcast (Matt, 13
-- December 2026: "Only use broadcast for human initiated messages. System
-- messages should say “hq notification” or something like that").
--
-- The app tags these notices (audience 'notice': a parent or guardian linked
-- or unlinked, a child left with no verified parent, a child who now signs in
-- for themselves) HQ notification in the Inbox. Their push now says the same:
-- "HQ notification" over "From Club safeguarding. Open it in Messages",
-- instead of "Message from Club safeguarding". Messages a person sent keep
-- "Message from <name>", and several at once keep "N new messages".
--
-- Additive only: send_message_pushes replaced with the same signature, its
-- body as 20261130100000_message_push_notifications.sql left it, with one
-- more case for a notice. No table or stored row changes.

begin;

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
        elsif v_first.audience = 'notice' then
          -- Sent by HQ itself: an HQ notification, never a broadcast.
          v_kind := 'message';
          v_title := 'HQ notification';
          v_body := 'From ' || v_first.sender_name || '. Open it in Messages';
          v_href := '/messages/' || v_first.message_id;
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

commit;
