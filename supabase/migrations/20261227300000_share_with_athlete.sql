-- Share with athlete, and a notification when something is ready to read
-- (Matt, 27 December 2026, "All 14 changes", selections review items 11 and
-- 12; docs/specs/selection-assessments.md SEL-24, docs/specs/notifications.md
-- PUSH-11).
--
-- Until now the head coach wrote feedback on one screen and released parts of
-- their signed summary on another, and each was shared by itself. They are now
-- one screen, so they are shared, and taken back, together or not at all:
-- half of it never reaches an athlete because the second call failed. Who may
-- do it, what an athlete can be shown and what is kept for the audit don't
-- change: both functions go through the ones that decide that already.
--
-- The athlete and, for a child under 18, their verified parents and guardians
-- are then told there is something new in Selections, all in the same run.
--
-- - It can show on a locked phone, so it says only that: no name, round,
--   coach or word of what was shared.
-- - It goes only to someone who can open and read it, worked out as them, so
--   it matches what Selection shows. A child locked out until a parent is
--   verified isn't told, and nobody is told about something taken back first.
-- - It keeps the quiet hours (PUSH-1) and the To-do notifications switch.
-- - Several things shared in one run, or with two children, are one
--   notification each person.
--
-- Additive only: one new table reached only through functions, two triggers,
-- four functions and one scheduled job. No existing row is changed.

begin;

-- ---------------------------------------------------------------------------
-- Sharing, and taking back, in one go
-- ---------------------------------------------------------------------------

-- Shares the head coach's words, parts of their signed summary (p_parts), or
-- both, with one athlete. Null for either leaves that part as it is.
create or replace function public.share_with_athlete(
  p_round_id uuid,
  p_athlete_id uuid,
  p_went_well text default null,
  p_work_on text default null,
  p_parts jsonb default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_words boolean := trim(coalesce(p_went_well, '')) <> '' or trim(coalesce(p_work_on, '')) <> '';
begin
  if not (public.leads_selection_round(p_round_id) and public.can_assess_athlete(p_round_id, p_athlete_id)) then
    raise exception 'Only the head coach can share with this athlete';
  end if;
  if not v_words and p_parts is null then
    raise exception 'Write something, or add part of your summary, before you share';
  end if;
  if v_words then
    perform public.save_assessment_feedback(p_round_id, p_athlete_id, p_went_well, p_work_on, true);
  end if;
  if p_parts is not null then
    perform public.release_assessment(p_round_id, p_athlete_id, p_parts);
  end if;
end;
$$;
revoke execute on function public.share_with_athlete(uuid, uuid, text, text, jsonb) from public, anon;
grant execute on function public.share_with_athlete(uuid, uuid, text, text, jsonb) to authenticated;

-- Takes back everything shared with one athlete in a round.
create or replace function public.take_back_from_athlete(p_round_id uuid, p_athlete_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_words boolean;
  v_parts boolean;
begin
  if not (public.leads_selection_round(p_round_id) and public.can_assess_athlete(p_round_id, p_athlete_id)) then
    raise exception 'Only the head coach can take this back';
  end if;
  v_words := exists (
    select 1 from public.assessment_feedback f
    where f.round_id = p_round_id and f.athlete_id = p_athlete_id and f.shared_at is not null
  );
  v_parts := exists (
    select 1 from public.assessment_releases x
    where x.round_id = p_round_id and x.athlete_id = p_athlete_id and x.released_at is not null
  );
  if not v_words and not v_parts then
    raise exception 'Nothing is shared with this athlete';
  end if;
  if v_words then
    perform public.withdraw_assessment_feedback(p_round_id, p_athlete_id);
  end if;
  if v_parts then
    perform public.withdraw_assessment_release(p_round_id, p_athlete_id);
  end if;
end;
$$;
revoke execute on function public.take_back_from_athlete(uuid, uuid) from public, anon;
grant execute on function public.take_back_from_athlete(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Telling the athlete and their parents
-- ---------------------------------------------------------------------------

-- An athlete something was shared with since the last run. Emptied by it.
create table if not exists public.selection_share_notices (
  athlete_id uuid primary key references public.profiles (id) on delete cascade,
  shared_at timestamptz not null default now()
);
alter table public.selection_share_notices enable row level security;
-- Shut to AI assistants, like every table (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.selection_share_notices;
create policy "no AI assistant sign-ins" on public.selection_share_notices
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
-- Reached only through the functions below.
revoke all on table public.selection_share_notices from public, anon, authenticated;
grant all on table public.selection_share_notices to service_role;

-- Notes that something became readable: shared_at on feedback, released_at on
-- a release. Taking back, reading and drafts note nothing.
create or replace function public.note_selection_shared()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_column text := tg_argv[0];
begin
  if to_jsonb(new) ->> v_column is not null
    and (tg_op = 'INSERT' or to_jsonb(old) ->> v_column is null)
  then
    insert into public.selection_share_notices (athlete_id, shared_at)
    values (new.athlete_id, now())
    on conflict (athlete_id) do update set shared_at = excluded.shared_at;
  end if;
  return new;
end;
$$;
revoke execute on function public.note_selection_shared() from public, anon, authenticated;

drop trigger if exists selection_feedback_shared on public.assessment_feedback;
create trigger selection_feedback_shared
  after insert or update of shared_at on public.assessment_feedback
  for each row execute function public.note_selection_shared('shared_at');
drop trigger if exists selection_assessment_released on public.assessment_releases;
create trigger selection_assessment_released
  after insert or update of released_at on public.assessment_releases
  for each row execute function public.note_selection_shared('released_at');

-- Sends what's due, unless it is quiet hours. Returns how many people were
-- sent one. Runs from the scheduled job below.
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
    left join public.push_settings s on s.profile_id = p.id
    where exists (select 1 from public.push_tokens t where t.profile_id = p.id)
      and coalesce(s.todos, true)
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

-- Every 5 minutes. Scheduling again under the same name replaces the job.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('send-selection-share-pushes', '*/5 * * * *', 'select public.send_selection_share_pushes()');
  else
    raise notice 'pg_cron is not available here, so selection pushes are not scheduled';
  end if;
end;
$$;

commit;
