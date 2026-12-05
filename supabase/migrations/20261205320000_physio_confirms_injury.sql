-- The physio confirms the injury, with a prognosis (Matt, 5 December 2026:
-- "When the physio acknowledges the injury they may not have seen the report
-- but the history says acknowledge the report which isn't true. The main use
-- would be the physio acknowledging that they were at training and did a
-- preliminary assessment and can confirm the injury, and prognosis (weeks
-- out). Later they might review a report if it is uploaded. And again when
-- they do the clearance they will have the report available.")
--
-- The step added in 20261205310000_physio_acknowledgement.sql stays the same
-- in who may take it and what it records (once, who and when), but it is the
-- physio confirming the injury from their own assessment, not acknowledging a
-- report. It can now set the prognosis: when the athlete is expected back,
-- which updates the injury and goes in the history with the physio's notes.
-- The to-do and its push say "Confirm ...'s injury".
--
-- acknowledge_injury is dropped and made again with one more argument, which
-- has a default, so the app that shipped with the last migration calls it the
-- same way. member_todos is made again with the new wording. Additive
-- otherwise: no columns, and no rows are changed or removed.

begin;

drop function if exists public.acknowledge_injury(uuid, text);
create or replace function public.acknowledge_injury(
  p_injury_id uuid,
  p_notes text default null,
  p_expected_return date default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_injury public.injuries;
begin
  select * into v_injury from public.injuries where id = p_injury_id for update;
  if v_injury.id is null or v_injury.athlete_left_at is not null
     or not public.can_acknowledge_injury(v_injury.athlete_id) then
    raise exception 'Only the athlete’s physios can confirm an injury';
  end if;
  if v_injury.physio_acknowledged_at is not null then
    raise exception '% already confirmed this injury',
      coalesce(v_injury.physio_acknowledged_by_name, 'A physio');
  end if;
  if v_injury.status = 'cleared' then
    raise exception 'This injury is already cleared';
  end if;
  if p_expected_return is not null and p_expected_return < v_injury.injured_on then
    raise exception 'They can’t be back before the day they were injured';
  end if;

  update public.injuries
  set physio_acknowledged_by = auth.uid(),
      physio_acknowledged_by_name = public.my_display_name(),
      physio_acknowledged_at = now(),
      expected_return = coalesce(p_expected_return, expected_return)
  where id = p_injury_id;

  insert into public.injury_updates (
    injury_id, author_id, author_name, author_role, kind, notes, expected_return
  )
  values (
    p_injury_id, auth.uid(), public.my_display_name(), 'physio', 'physio_acknowledged',
    nullif(trim(p_notes), ''), p_expected_return
  );
end;
$$;
revoke execute on function public.acknowledge_injury(uuid, text, date) from public, anon;
grant execute on function public.acknowledge_injury(uuid, text, date) to authenticated;

create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
begin
  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);

  for r in select * from public.member_todos_before_physio_ack(p_profile_id, p_now) loop
    todo_key := r.todo_key; title := r.title; detail := r.detail; href := r.href;
    return next;
  end loop;

  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  -- A new injury for one of the physio's athletes to confirm, once each. No
  -- injury details: a notification can show on a locked phone.
  if public.is_approved()
     and coalesce((public.member_features() ->> 'injuries')::boolean, true) then
    for r in
      select * from public.visible_injuries()
      where can_acknowledge and status = 'injured'
    loop
      todo_key := 'injury-acknowledge:' || r.id;
      title := 'Confirm ' || coalesce(r.athlete_name, 'an athlete') || '’s injury';
      detail := 'A new injury for you to confirm';
      href := '/injuries/' || r.id;
      return next;
    end loop;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;

revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

commit;
