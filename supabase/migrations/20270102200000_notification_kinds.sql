-- Members choose which kinds of notification reach their phone, and nobody can
-- turn off the safety ones (Matt, 2 January 2027; docs/specs/notifications.md,
-- PUSH-5 and PUSH-12).
--
-- Until now one switch covered every to-do, so turning off reminders about
-- award votes also turned off new child safety concerns.
--
-- - push_settings.kinds_off lists the kinds a member turned off. Null means
--   they haven't used the new screen, and their old switches still decide.
-- - push_todo_kind says which kind a to-do is. A safety to-do, and any to-do
--   nobody has given a kind, has none, and is always sent.
-- - The functions older versions of the app call still work: their one To-do
--   switch now turns every kind of to-do on or off, but not the safety ones.
--
-- - Check-ins and streaks go out as one reminder in the morning (7 am), the
--   afternoon (4 pm) or both, as the member chooses, and only for what they
--   haven't done yet (PUSH-13). The daily check-in leaves the to-do job for it.
--
-- Additive only: new columns, new functions, and new versions of the
-- functions that send. No existing row is changed or removed.

begin;

alter table public.push_settings
  add column if not exists kinds_off text[],
  add column if not exists daily_reminders text not null default 'morning'
    check (daily_reminders in ('morning', 'afternoon', 'both')),
  add column if not exists reminders_looked_at timestamptz;

comment on column public.push_settings.kinds_off is
  'Kinds of notification the member turned off, besides messages, chat and events. Null: not chosen yet, so todos decides.';

comment on column public.push_settings.daily_reminders is
  'When the member is reminded of their check-in and daily actions: morning, afternoon or both.';
comment on column public.push_settings.reminders_looked_at is
  'When the daily reminder job last dealt with this member, so each morning or afternoon is dealt with once.';

-- The kinds that are made of to-dos, and what goes with them.
create or replace function public.push_todo_kinds()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['check_ins', 'goals', 'awards_surveys', 'selections', 'community_hours', 'tours', 'club_jobs'];
$$;
revoke execute on function public.push_todo_kinds() from public, anon, authenticated;

-- Which kind a to-do is, from its key. Null is a safety to-do: concerns,
-- checks, injuries and medical details, wellbeing and training load, blocks,
-- message access, and a parent's consent. A new to-do nobody lists here is
-- null too, so it's sent until someone decides (todo-push-parity.test.ts
-- asks them to).
create or replace function public.push_todo_kind(p_todo_key text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case split_part(p_todo_key, ':', 1)
    when 'check-in' then 'check_ins'
    when 'game-goals' then 'goals'
    when 'game-reflection' then 'goals'
    when 'team-goals' then 'goals'
    when 'goal-comments' then 'goals'
    when 'kpi-review' then 'goals'
    when 'kpi-confirm' then 'goals'
    when 'award-vote' then 'awards_surveys'
    when 'award-nominate' then 'awards_surveys'
    when 'survey' then 'awards_surveys'
    when 'selection-date' then 'selections'
    when 'selection-summaries' then 'selections'
    when 'selection-thin' then 'selections'
    when 'selection-sign-off' then 'selections'
    when 'selection-follow-up' then 'selections'
    when 'selector-agree' then 'selections'
    when 'team-proposal' then 'selections'
    when 'team-proposal-back' then 'selections'
    when 'squad-proposal' then 'selections'
    when 'community-hours-approve' then 'community_hours'
    when 'community-hours-returned' then 'community_hours'
    when 'community-hours-reminder' then 'community_hours'
    when 'community-opportunity-came' then 'community_hours'
    when 'community-opportunity-place' then 'community_hours'
    when 'community-opportunity-new' then 'community_hours'
    when 'tour-accept' then 'tours'
    when 'tour-today' then 'tours'
    when 'tour-handed-back' then 'tours'
    when 'training' then 'club_jobs'
    when 'training-certificate' then 'club_jobs'
    when 'conduct' then 'club_jobs'
    when 'policy' then 'club_jobs'
    when 'conflicts' then 'club_jobs'
    when 'absences-to-review' then 'club_jobs'
    when 'event-suggestions' then 'club_jobs'
    when 'event-declined' then 'club_jobs'
    when 'second-admin' then 'club_jobs'
    when 'records-removal-off' then 'club_jobs'
    when 'records-removal-stalled' then 'club_jobs'
    when 'inactive-members' then 'club_jobs'
  end;
$$;
revoke execute on function public.push_todo_kind(text) from public, anon, authenticated;

-- Whether a member gets a kind of notification. No kind is a safety one: yes,
-- always. Until they use the new screen, their old To-do switch decides for
-- every kind of to-do, and birthdays stop only when every old switch is off.
create or replace function public.push_kind_on(p_profile_id uuid, p_kind text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_kind is null or coalesce((
    select case
      when p_kind = 'messages' then s.messages
      when p_kind = 'chat' then s.chat
      when p_kind = 'events' then s.events
      when s.kinds_off is not null then not (p_kind = any (s.kinds_off))
      when p_kind = 'birthdays' then s.todos or s.messages or s.chat or s.events
      else s.todos
    end
    from public.push_settings s
    where s.profile_id = p_profile_id
  ), true);
$$;
revoke execute on function public.push_kind_on(uuid, text) from public, anon, authenticated;

-- The signed-in member's switches, one row each.
create or replace function public.my_notification_kinds()
returns table (kind text, is_on boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select k, public.push_kind_on(auth.uid(), k)
  from unnest(array['messages', 'chat', 'events'] || public.push_todo_kinds() || array['birthdays']) k
  where auth.uid() is not null;
$$;
revoke execute on function public.my_notification_kinds() from public, anon;
grant execute on function public.my_notification_kinds() to authenticated;

-- Turns one kind on or off for the signed-in member. The safety ones have no
-- kind, so there is nothing to ask for that would turn them off.
create or replace function public.set_notification_kind(p_kind text, p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_listed text[] := public.push_todo_kinds() || array['birthdays'];
  v_off text[];
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if p_on is null then
    raise exception 'Choose on or off';
  end if;
  if p_kind is null or not (p_kind = any (array['messages', 'chat', 'events'] || v_listed)) then
    raise exception 'Choose a kind of notification';
  end if;

  insert into public.push_settings (profile_id) values (auth.uid())
    on conflict (profile_id) do nothing;
  perform 1 from public.push_settings s where s.profile_id = auth.uid() for update;

  -- What the old switches meant, kept as the starting point.
  select coalesce(array_agg(k order by k), '{}') into v_off
  from unnest(v_listed) k
  where case when k = p_kind then not p_on else not public.push_kind_on(auth.uid(), k) end;

  update public.push_settings s
  set messages = case when p_kind = 'messages' then p_on else s.messages end,
      chat = case when p_kind = 'chat' then p_on else s.chat end,
      events = case when p_kind = 'events' then p_on else s.events end,
      kinds_off = v_off,
      -- What an older version of the app shows: on while any kind of to-do is.
      todos = not (v_off @> public.push_todo_kinds()),
      updated_at = now()
  where s.profile_id = auth.uid();
end;
$$;
revoke execute on function public.set_notification_kind(text, boolean) from public, anon;
grant execute on function public.set_notification_kind(text, boolean) to authenticated;

-- The one To-do switch older versions of the app have: every kind of to-do at
-- once. What built up while it was off is noted as it happens, so turning it
-- back on no longer starts the list afresh, which could miss a new concern.
create or replace function public.set_todo_notifications(p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  if p_on is null then
    raise exception 'Choose on or off';
  end if;
  insert into public.push_settings (profile_id, todos, updated_at)
  values (auth.uid(), p_on, now())
  on conflict (profile_id) do update
    set todos = excluded.todos,
        kinds_off = case
          when public.push_settings.kinds_off is null then null
          else array(
            select k from unnest(public.push_settings.kinds_off) k where not (k = any (public.push_todo_kinds()))
            union
            select k from unnest(public.push_todo_kinds()) k where not p_on
          )
        end,
        updated_at = now();
end;
$$;
revoke execute on function public.set_todo_notifications(boolean) from public, anon;
grant execute on function public.set_todo_notifications(boolean) to authenticated;

-- When the signed-in member is reminded of their check-in and daily actions.
create or replace function public.my_daily_reminders()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.daily_reminders from public.push_settings s where s.profile_id = auth.uid()), 'morning')
  where auth.uid() is not null;
$$;
revoke execute on function public.my_daily_reminders() from public, anon;
grant execute on function public.my_daily_reminders() to authenticated;

create or replace function public.set_daily_reminders(p_when text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if p_when is null or p_when not in ('morning', 'afternoon', 'both') then
    raise exception 'Choose morning, afternoon or both';
  end if;
  insert into public.push_settings (profile_id, daily_reminders) values (auth.uid(), p_when)
    on conflict (profile_id) do update set daily_reminders = p_when, updated_at = now();
end;
$$;
revoke execute on function public.set_daily_reminders(text) from public, anon;
grant execute on function public.set_daily_reminders(text) to authenticated;

-- Sends the morning reminder from 7 am and the afternoon one from 4 pm, club
-- time. Returns how many people were sent one. Everyone with a phone is dealt
-- with once each time, whether or not they're sent anything, so an action
-- added at 9 am or a switch changed at 5 pm never sets one off there and then.
-- It counts daily actions and never names them: they're private (TODO-8), and
-- a notification can show on a locked phone.
create or replace function public.send_daily_reminder_pushes(p_now timestamptz default now())
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_local timestamp := p_now at time zone public.club_timezone();
  v_slot text;
  v_from timestamptz;
  v_old_claims text;
  v_old_sub text;
  v_member record;
  v_check_in record;
  v_has_check_in boolean;
  v_actions int;
  v_title text;
  v_body text;
  v_href text;
  v_messages jsonb := '[]'::jsonb;
  v_people int := 0;
  v_batch jsonb;
  i int := 0;
begin
  if public.push_quiet_hours(p_now) then
    return 0;
  end if;
  -- A stopped job catches up until midday, and until the quiet hours.
  if extract(hour from v_local)::int < 12 then
    v_slot := 'morning';
    v_from := (v_local::date + time '07:00') at time zone public.club_timezone();
  elsif extract(hour from v_local)::int >= 16 then
    v_slot := 'afternoon';
    v_from := (v_local::date + time '16:00') at time zone public.club_timezone();
  else
    return 0;
  end if;

  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for v_member in
    select p.id, coalesce(s.daily_reminders, 'morning') as daily_reminders
    from public.profiles p
    left join public.push_settings s on s.profile_id = p.id
    where p.status = 'approved'
      and (s.reminders_looked_at is null or s.reminders_looked_at < v_from)
      and exists (select 1 from public.push_tokens t where t.profile_id = p.id)
  loop
    begin
      -- Two runs at once: the second finds it already dealt with.
      insert into public.push_settings (profile_id, reminders_looked_at) values (v_member.id, p_now)
        on conflict (profile_id) do update set reminders_looked_at = excluded.reminders_looked_at
        where public.push_settings.reminders_looked_at is null or public.push_settings.reminders_looked_at < v_from;
      if not found
        or v_member.daily_reminders not in (v_slot, 'both')
        or not public.push_kind_on(v_member.id, 'check_ins')
      then
        continue;
      end if;

      -- Still to do: gone from the to-do list once it's done.
      select m.title, m.detail, m.href into v_check_in
      from public.member_todos(v_member.id, p_now) m
      where public.push_todo_kind(m.todo_key) = 'check_ins' limit 1;
      v_has_check_in := found;

      perform set_config('request.jwt.claims',
        json_build_object('sub', v_member.id, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', v_member.id::text, true);
      select count(*)::int into v_actions
      from public.my_daily_actions() a where a.due_today and not a.done_today;

      if not v_has_check_in and v_actions = 0 then
        continue;
      end if;
      v_title := case when v_has_check_in then v_check_in.title
        else v_actions || case when v_actions = 1 then ' daily action' else ' daily actions' end || ' for today' end;
      v_body := case
        when v_has_check_in and v_actions > 0 then
          'And ' || v_actions || case when v_actions = 1 then ' daily action' else ' daily actions' end || ' for today'
        when v_has_check_in then v_check_in.detail
        else 'Open Today to tick ' || case when v_actions = 1 then 'it' else 'them' end || ' off' end;
      v_href := case when v_actions = 0 then v_check_in.href else '/' end;

      select v_messages || coalesce(jsonb_agg(jsonb_build_object(
          'to', t.token,
          'title', v_title,
          'body', v_body,
          'data', jsonb_build_object('kind', 'todo', 'href', v_href, 'club', t.club_code),
          'sound', 'default',
          'channelId', 'todos'
        )), '[]'::jsonb)
      into v_messages
      from public.push_tokens t
      where t.profile_id = v_member.id;
      v_people := v_people + 1;
    exception when others then
      -- One member's reminder failing mustn't stop everyone else's.
      raise warning 'Daily reminder for % failed: %', v_member.id, sqlerrm;
    end;
  end loop;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);

  -- Expo takes up to 100 messages per request. Sent once this commits.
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

  return v_people;
end;
$$;
revoke execute on function public.send_daily_reminder_pushes(timestamptz) from public, anon, authenticated;

-- Every 5 minutes. Scheduling again under the same name replaces the job.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('send-daily-reminder-pushes', '*/5 * * * *', 'select public.send_daily_reminder_pushes()');
  else
    raise notice 'pg_cron is not available here, so daily reminders are not scheduled';
  end if;
end;
$$;

-- To-dos: each kind on its own, and the safety ones always.
create or replace function public.send_todo_pushes(p_now timestamptz default now())
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_member record;
  v_count int;
  v_title text;
  v_body text;
  v_href text;
  v_list jsonb;
  v_text_list text;
  v_messages jsonb := '[]'::jsonb;
  v_sent int := 0;
  v_batch jsonb;
  i int;
begin
  -- Quiet hours. Anything still on the list goes out at 7 am.
  if public.push_quiet_hours(p_now) then
    return 0;
  end if;

  for v_member in
    select p.id, s.baseline_at
    from public.profiles p
    left join public.push_settings s on s.profile_id = p.id
    where p.status = 'approved'
      and exists (select 1 from public.push_tokens t where t.profile_id = p.id)
  loop
    begin
      select coalesce(jsonb_agg(to_jsonb(m)), '[]'::jsonb) into v_list
      from public.member_todos(v_member.id, p_now) m;

      if v_member.baseline_at is null then
        -- First look at this member's list: note what's there, send nothing.
        insert into public.push_todo_log (profile_id, todo_key, sent_at)
          select v_member.id, n.todo_key, p_now
          from jsonb_to_recordset(v_list) as n (todo_key text)
          on conflict (profile_id, todo_key) do nothing;
        insert into public.push_settings (profile_id, todos, baseline_at, updated_at)
          values (v_member.id, true, p_now, p_now)
          on conflict (profile_id) do update set baseline_at = p_now;
        continue;
      end if;

      select count(*)::int, min(n.title), min(n.detail), min(n.href),
        string_agg(n.title, ' · ' order by n.title)
      into v_count, v_title, v_body, v_href, v_text_list
      from jsonb_to_recordset(v_list) as n (todo_key text, title text, detail text, href text)
      where not exists (
        select 1 from public.push_todo_log l
        where l.profile_id = v_member.id and l.todo_key = n.todo_key
      )
      -- A kind they turned off isn't sent. Safety to-dos have no kind, so they always are.
      -- The daily check-in has its own reminder (send_daily_reminder_pushes).
      and public.push_todo_kind(n.todo_key) is distinct from 'check_ins'
      and public.push_kind_on(v_member.id, public.push_todo_kind(n.todo_key));

      if v_count > 0 then
        if v_count > 1 then
          v_title := v_count || ' new things to do';
          v_body := left(v_text_list, 300);
          v_href := '/';
        end if;

        select v_messages || coalesce(jsonb_agg(jsonb_build_object(
          'to', t.token,
          'title', v_title,
          'body', v_body,
          'data', jsonb_build_object('kind', 'todo', 'href', v_href, 'club', t.club_code),
          'sound', 'default',
          'channelId', 'todos'
        )), '[]'::jsonb)
        into v_messages
        from public.push_tokens t
        where t.profile_id = v_member.id;

        v_sent := v_sent + 1;
      end if;

      -- Noted whether or not it was sent, so turning a kind back on never
      -- sends what built up while it was off.
      insert into public.push_todo_log (profile_id, todo_key, sent_at)
        select v_member.id, n.todo_key, p_now
        from jsonb_to_recordset(v_list) as n (todo_key text)
        on conflict (profile_id, todo_key) do nothing;
    exception when others then
      -- One member's list failing mustn't stop everyone else's.
      raise warning 'To-do push for % failed: %', v_member.id, sqlerrm;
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

  -- Keys from long ago can't come back (they carry dates or ids), so the log
  -- only needs the last few months.
  delete from public.push_todo_log where sent_at < p_now - interval '120 days';

  return v_sent;
end;
$$;
revoke execute on function public.send_todo_pushes(timestamptz) from public, anon, authenticated;

-- Messages: as in 20261214300000, but a parent's copy and an HQ notification always go.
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
          -- A parent's copy, and a notice HQ sends by itself, can't be turned off.
          and (
            m.audience::text = 'notice'
            or coalesce(cardinality(r.for_children), 0) > 0
            or case when r.chat_group_id is null then v_member.messages_on else v_member.chat_on end
          )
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

-- Session plans: as in 20261120400000, for members who kept Selections and session plans on.
create or replace function public.send_held_session_plan_pushes(p_now timestamptz default now())
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_messages jsonb;
  v_people int;
  v_batch jsonb;
  i int := 0;
begin
  if public.push_quiet_hours(p_now) then
    return 0;
  end if;

  -- A plan that is no longer shared with someone isn't announced to them.
  -- Their notice is forgotten, so sharing it with them again later tells them.
  delete from public.session_plan_notices n
  where n.push_held
    and n.profile_id not in (select a from public.session_plan_audience(n.plan_id) as a);

  with due as (
    update public.session_plan_notices n
    set push_held = false, notified_at = p_now
    where n.push_held
    returning n.plan_id, n.profile_id
  ),
  per_person as (
    select d.profile_id,
      count(*)::int as plans,
      (array_agg(p.id order by p.session_on, p.title, p.id))[1] as plan_id,
      -- The lock screen shows only who shared it, the session's name and group.
      (array_agg(
        p.author_name || ' shared ' || p.title || ' (' || p.team_name || ', '
          || to_char(p.session_on, 'FMDy FMDD Mon') || ').'
        order by p.session_on, p.title, p.id
      ))[1] as one_body,
      string_agg(p.title, ' · ' order by p.session_on, p.title, p.id) as titles
    from due d
    join public.session_plans p on p.id = d.plan_id
    group by d.profile_id
  )
  select jsonb_agg(jsonb_build_object(
      'to', t.token,
      'title', case when pp.plans = 1 then 'New session plan'
        else pp.plans || ' new session plans' end,
      'body', case when pp.plans = 1 then pp.one_body else left(pp.titles, 300) end,
      'data', case when pp.plans = 1
        then jsonb_build_object('planId', pp.plan_id, 'club', t.club_code)
        else jsonb_build_object('href', '/session-plans', 'club', t.club_code) end,
      'sound', 'default'
    )),
    count(distinct pp.profile_id)::int
  into v_messages, v_people
  from per_person pp
  join public.push_tokens t on t.profile_id = pp.profile_id
  where public.push_kind_on(pp.profile_id, 'selections');

  -- Expo takes up to 100 messages per request. Sent once this commits.
  while i < coalesce(jsonb_array_length(v_messages), 0) loop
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

  return coalesce(v_people, 0);
end;
$$;
revoke execute on function public.send_held_session_plan_pushes(timestamptz) from public, anon, authenticated;

-- Join requests: as in 20261112050000, for admins who kept Club jobs on.
create or replace function public.notify_admins_of_join_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_messages jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', t.token,
    'title', 'New request to join',
    'body', coalesce(nullif(new.full_name, ''), new.email, 'Someone')
      || ' asked to join as '
      || coalesce(initcap(new.requested_role::text), 'a member')
      || '.',
    'data', jsonb_build_object(
      'kind', 'todo', 'memberId', new.id, 'href', '/admin/' || new.id, 'club', t.club_code
    ),
    'sound', 'default',
    'channelId', 'join-requests'
  ))
  into v_messages
  from public.push_tokens t
  join public.profiles p on p.id = t.profile_id
  where p.status = 'approved'
    and (p.role = 'admin' or 'admin' = any (p.extra_roles))
    and p.id <> new.id
    and public.push_kind_on(p.id, 'club_jobs');

  if v_messages is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_messages,
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
    );
  end if;
  return new;
end;
$$;
revoke execute on function public.notify_admins_of_join_request() from public, anon, authenticated;

-- Birthdays: as in 20261224100000, with a switch of its own.
create or replace function public.send_birthday_pushes(p_now timestamptz default now())
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_today date := public.club_today();
  v_old_claims text;
  v_old_sub text;
  v_club text;
  v_member record;
  v_family boolean;
  v_messages jsonb := '[]'::jsonb;
  v_people int := 0;
  v_batch jsonb;
  i int := 0;
begin
  if extract(hour from (p_now at time zone public.club_timezone()))::int not between 9 and 11
    or public.push_quiet_hours(p_now)
  then
    return 0;
  end if;

  select coalesce(nullif(trim(s.club_name), ''), 'the club')
  into v_club
  from public.club_settings s
  where s.id;

  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for v_member in
    with birthdays as (
      select p.id
      from public.profiles p
      where p.status = 'approved'
        and (
          to_char(p.date_of_birth, 'MM-DD') = to_char(v_today, 'MM-DD')
          -- Born on 29 February: 1 March in years without one, as in the app.
          or (
            to_char(p.date_of_birth, 'MM-DD') = '02-29'
            and to_char(v_today, 'MM-DD') = '03-01'
            and to_char(v_today - 1, 'MM-DD') = '02-28'
          )
        )
    ), people as (
      select b.id, true as own from birthdays b
      union all
      select g.guardian_id, false
      from public.guardianships g
      join birthdays b on b.id = g.athlete_id
    )
    select x.id, bool_or(x.own) as own
    from people x
    left join public.push_settings s on s.profile_id = x.id
    where exists (select 1 from public.push_tokens t where t.profile_id = x.id)
      and s.birthday_sent_on is distinct from v_today
      and public.push_kind_on(x.id, 'birthdays')
      and public.feature_on_for(x.id, 'celebrations', false)
    group by x.id
  loop
    begin
      -- Worked out as the member, so it matches the cards they see.
      perform set_config('request.jwt.claims',
        json_build_object('sub', v_member.id, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', v_member.id::text, true);
      if not public.is_approved() then
        continue;
      end if;
      v_family := exists (select 1 from public.my_childrens_birthdays());
      if not (v_member.own or v_family) then
        continue;
      end if;

      -- Two runs at once: the second finds it already noted, and sends nothing.
      insert into public.push_settings (profile_id, birthday_sent_on)
      values (v_member.id, v_today)
      on conflict (profile_id) do update
        set birthday_sent_on = excluded.birthday_sent_on
        where public.push_settings.birthday_sent_on is distinct from excluded.birthday_sent_on;
      if not found then
        continue;
      end if;

      select v_messages || coalesce(jsonb_agg(jsonb_build_object(
          'to', t.token,
          'title', case when v_member.own then 'Happy birthday!' else 'A birthday in your family today' end,
          'body', case when v_member.own then 'Have a great day, from everyone at '
            else 'Happy birthday from everyone at ' end || v_club || '.',
          'data', jsonb_build_object('kind', 'birthday', 'href', '/', 'club', t.club_code),
          'sound', 'default'
        )), '[]'::jsonb)
      into v_messages
      from public.push_tokens t
      where t.profile_id = v_member.id;
      v_people := v_people + 1;
    exception when others then
      -- One member's notification failing mustn't stop everyone else's.
      raise warning 'Birthday push for % failed: %', v_member.id, sqlerrm;
    end;
  end loop;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);

  -- Expo takes up to 100 messages per request. Sent once this commits.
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

  return v_people;
end;
$$;
revoke execute on function public.send_birthday_pushes(timestamptz) from public, anon, authenticated;

-- Selections: as in 20261227300000, for members who kept Selections and session plans on.
create or replace function public.send_selection_share_pushes(p_now timestamptz default now())
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_athletes uuid[];
  v_old_claims text;
  v_old_sub text;
  v_person record;
  v_messages jsonb := '[]'::jsonb;
  v_people int := 0;
  v_batch jsonb;
  i int := 0;
begin
  if public.push_quiet_hours(p_now) then
    return 0;
  end if;

  with due as (
    delete from public.selection_share_notices n where n.athlete_id is not null returning n.athlete_id
  )
  select array_agg(d.athlete_id) into v_athletes from due d;
  if v_athletes is null then
    return 0;
  end if;

  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for v_person in
    with people as (
      select a as id, a as athlete_id from unnest(v_athletes) a
      union
      select g.guardian_id, g.athlete_id from public.guardianships g where g.athlete_id = any (v_athletes)
    )
    select p.id, array_agg(p.athlete_id) as athletes
    from people p
    where exists (select 1 from public.push_tokens t where t.profile_id = p.id)
      and public.push_kind_on(p.id, 'selections')
    group by p.id
  loop
    begin
      -- Worked out as the person, so nobody is told about what they can't read.
      perform set_config('request.jwt.claims',
        json_build_object('sub', v_person.id, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', v_person.id::text, true);
      if not exists (
        select 1 from public.my_selection_feedback() f where f.athlete_id = any (v_person.athletes)
      ) and not exists (
        select 1 from jsonb_array_elements(public.my_released_assessments()) r
        where (r ->> 'athlete_id')::uuid = any (v_person.athletes)
      ) then
        continue;
      end if;
      select v_messages || coalesce(jsonb_agg(jsonb_build_object(
          'to', t.token,
          'title', 'There''s something new in Selections',
          'body', 'Open the app to read it.',
          'data', jsonb_build_object('kind', 'selection', 'href', '/selection', 'club', t.club_code),
          'sound', 'default'
        )), '[]'::jsonb)
      into v_messages
      from public.push_tokens t
      where t.profile_id = v_person.id;
      v_people := v_people + 1;
    exception when others then
      -- One person's notification failing mustn't stop everyone else's.
      raise warning 'Selection push for % failed: %', v_person.id, sqlerrm;
    end;
  end loop;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);

  -- Expo takes up to 100 messages per request. Sent once this commits.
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

  return v_people;
end;
$$;
revoke execute on function public.send_selection_share_pushes(timestamptz) from public, anon, authenticated;

commit;
