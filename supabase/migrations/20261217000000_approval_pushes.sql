-- Members are told when they're approved (Matt, 17 December 2026, PUSH-9).
--
-- Until now someone waiting for approval found out only by opening the app
-- and pulling down on the waiting screen: their phone wasn't registered for
-- notifications until they were approved, so there was nowhere to send one.
-- The app now registers the phone while they wait (src/lib/push.ts), and an
-- admin approving them sends one notification, "You're approved".
--
-- - It keeps the quiet hours (PUSH-1): approved between 8 pm and 7 am club
--   time, it goes at 7 am.
-- - A child under 18 approved before a verified parent or guardian is linked
--   is still locked out, so they're told once the link unlocks them, not
--   before.
-- - Someone who opens the app as an approved member before it goes (after a
--   late-night approval, say) isn't told: register_push_device marks it done.
-- - Only phones registered when they're approved count. Someone on an older
--   app, which registered nothing while they waited, simply isn't told.
-- - Nothing private: the club's name only. A notice not sent within 30 days
--   (a child never linked) is forgotten.
--
-- Additive only: one new table reached only through functions, one trigger,
-- two new functions, register_push_device replaced with the same signature,
-- and one more scheduled job. No existing row is changed or removed.

begin;

-- One row per member approved with a phone registered: when, and when they
-- were told (or opened the app approved, which is as good).
create table if not exists public.approval_notices (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  approved_at timestamptz not null default now(),
  notified_at timestamptz
);
alter table public.approval_notices enable row level security;
-- Shut to AI assistants, like every table (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.approval_notices;
create policy "no AI assistant sign-ins" on public.approval_notices
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
-- Reached only through the functions below.
revoke all on table public.approval_notices from public, anon, authenticated;
grant all on table public.approval_notices to service_role;

-- Sends the approval notifications that are due, unless it is quiet hours.
-- Due means approved, not locked out as a child with no verified parent or
-- guardian yet, and not told already. Returns how many people were sent one.
-- Runs when a member is approved and from the scheduled job below.
create or replace function public.send_approval_pushes(p_now timestamptz default now())
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_messages jsonb;
  v_people int;
  v_batch jsonb;
  v_club text;
  i int := 0;
begin
  if public.push_quiet_hours(p_now) then
    return 0;
  end if;

  -- No longer approved, or waited more than 30 days: forget it.
  delete from public.approval_notices n
  where n.notified_at is null
    and (n.approved_at < p_now - interval '30 days'
      or not exists (
        select 1 from public.profiles p where p.id = n.profile_id and p.status = 'approved'
      ));

  select coalesce(nullif(trim(s.club_name), ''), 'the club')
  into v_club
  from public.club_settings s
  where s.id;

  with due as (
    update public.approval_notices n
    set notified_at = p_now
    from public.profiles p
    where p.id = n.profile_id
      and n.notified_at is null
      and p.status = 'approved'
      and not (public.is_minor(p.date_of_birth, p.under_17) and public.is_locked_child(p.id))
    returning n.profile_id
  )
  select jsonb_agg(jsonb_build_object(
      'to', t.token,
      'title', 'You''re approved',
      'body', 'Welcome to ' || coalesce(v_club, 'the club') || '. Open the app to get started.',
      'data', jsonb_build_object('kind', 'approved', 'href', '/', 'club', t.club_code),
      'sound', 'default'
    )),
    count(distinct d.profile_id)::int
  into v_messages, v_people
  from due d
  join public.push_tokens t on t.profile_id = d.profile_id;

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
revoke execute on function public.send_approval_pushes(timestamptz) from public, anon, authenticated;

-- When a member becomes approved with a phone registered, note it and send
-- what's due. Approved again later (after a rejection), they're told again.
create or replace function public.note_member_approved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved'
    and old.status is distinct from 'approved'
    and exists (select 1 from public.push_tokens t where t.profile_id = new.id)
  then
    insert into public.approval_notices (profile_id, approved_at, notified_at)
    values (new.id, now(), null)
    on conflict (profile_id) do update
      set approved_at = excluded.approved_at, notified_at = null;
    perform public.send_approval_pushes(now());
  end if;
  return new;
end;
$$;
revoke execute on function public.note_member_approved() from public, anon, authenticated;

drop trigger if exists member_approved_push on public.profiles;
create trigger member_approved_push
  after update of status on public.profiles
  for each row execute function public.note_member_approved();

-- As in 20261112050000_todo_push_notifications.sql, and now: a member who
-- opens the app approved and able to use it already knows, so a notice still
-- waiting for them (held over the quiet hours) is marked done.
create or replace function public.register_push_device(
  p_token text,
  p_platform text,
  p_club text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  if p_token !~ '^Expo(nent)?PushToken\[.+\]$' then
    raise exception 'Not an Expo push token';
  end if;
  if p_club is not null and p_club !~ '^[A-Z0-9]{1,20}$' then
    raise exception 'Not a club code';
  end if;
  insert into public.push_tokens (token, profile_id, platform, club_code, updated_at)
  values (p_token, auth.uid(), p_platform, p_club, now())
  on conflict (token) do update
    set profile_id = excluded.profile_id,
        platform = excluded.platform,
        club_code = excluded.club_code,
        updated_at = now();
  if public.is_approved() then
    update public.approval_notices
    set notified_at = now()
    where profile_id = auth.uid() and notified_at is null;
  end if;
end;
$$;
revoke execute on function public.register_push_device(text, text, text) from public, anon;
grant execute on function public.register_push_device(text, text, text) to authenticated;

-- Every 5 minutes, for notices held over the quiet hours and children
-- unlocked since. Scheduling again under the same name replaces the job.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('send-approval-pushes', '*/5 * * * *', 'select public.send_approval_pushes()');
  else
    raise notice 'pg_cron is not available here, so approval pushes are not scheduled';
  end if;
end;
$$;

commit;
