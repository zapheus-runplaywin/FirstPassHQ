-- A happy birthday notification at 9 am (Matt, 24 December 2026: "Let's have
-- the notification go out at 9am to be safe and just do happy birthday";
-- docs/specs/notifications.md, PUSH-10).
--
-- - It goes to the people who get a birthday card on Today (UI-21) and nobody
--   else: the member whose birthday it is and, for a child under 18, their own
--   verified parents and guardians. Only while Celebration cards is on for
--   them, which starts off.
-- - 9 am in the club's time zone. If the job was stopped it catches up until
--   midday, then leaves it for the year.
-- - One each a day: someone with a birthday on their child's birthday, or
--   with twins, gets one.
-- - It can show on a locked phone, so it names the club and nobody else: no
--   child's name, no date and no age.
-- - Someone who turned every kind of notification off gets none.
--
-- Additive only: one nullable column, one function and one scheduled job. No
-- existing row is changed or removed.

begin;

-- The club day a member was last sent one, so it never goes twice.
alter table public.push_settings
  add column if not exists birthday_sent_on date;

-- Sends today's birthday notifications from 9 am until midday, club time.
-- Returns how many people were sent one. Runs from the scheduled job below.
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
      and (coalesce(s.todos, true) or coalesce(s.messages, true)
        or coalesce(s.chat, true) or coalesce(s.events, true))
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

-- Every 5 minutes, because 9 am moves with the club's time zone; outside 9 am
-- to midday it does nothing. Scheduling again under the same name replaces it.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('send-birthday-pushes', '*/5 * * * *', 'select public.send_birthday_pushes()');
  else
    raise notice 'pg_cron is not available here, so birthday pushes are not scheduled';
  end if;
end;
$$;

commit;
