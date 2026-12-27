-- Opening a selection round in short steps (Matt, 27 December 2026, items 5
-- and 6 of the selections review): the round, its usual dates, its selectors
-- and its auditors are chosen first, read back, then saved together or not at
-- all. Nothing here loosens a rule: each part goes through the function an
-- admin already used for it, with that function's own checks.

begin;

-- Who could be a selector or an auditor of a round for this squad or team,
-- before the round is there to ask about.
create or replace function public.admin_selection_setup_people(p_team_id uuid)
returns table (
  profile_id uuid,
  name text,
  roles public.app_role[],
  cleared boolean,
  -- A coach of the group with a current check: on the panel when it opens.
  starts_on_panel boolean,
  can_select boolean,
  can_audit boolean,
  audited_last boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_last uuid;
begin
  if not public.is_admin() or not public.selection_assessments_on() then
    raise exception 'Only admins can open a selection round';
  end if;
  select r.id into v_last from public.selection_rounds r
  where r.team_id = p_team_id
  order by r.starts_on desc, r.created_at desc limit 1;
  return query
  select x.id, x.display, x.held, x.is_clear,
    x.coaches_group and public.can_join_selection_panel(x.id),
    x.selects, x.audits,
    v_last is not null and exists (
      select 1 from public.selection_round_auditors a
      where a.round_id = v_last and a.profile_id = x.id and a.removed_at is null
    )
  from (
    select p.id, public.display_name(p) as display, array[p.role] || p.extra_roles as held,
      public.is_cleared(p.id) as is_clear,
      exists (
        select 1 from public.team_members m
        where m.profile_id = p.id and m.team_id = p_team_id and m.team_role = 'coach'
      ) as coaches_group,
      exists (select 1 from unnest(array[p.role] || p.extra_roles) r where r in ('coach', 'admin', 'guest'))
        or exists (select 1 from public.team_members m where m.profile_id = p.id and m.team_role = 'coach') as selects,
      'committee' = any (array[p.role] || p.extra_roles) as audits
    from public.profiles p
    where p.status = 'approved'
      and p.stood_down_at is null
      and not public.is_minor(p.date_of_birth, p.under_17)
  ) x
  where x.selects or x.audits
  order by x.display;
end;
$$;
revoke execute on function public.admin_selection_setup_people(uuid) from public, anon;
grant execute on function public.admin_selection_setup_people(uuid) to authenticated;

-- Adds several dates to a round at once: [{"title", "due_on", "shared"}].
create or replace function public.admin_add_selection_dates(p_round_id uuid, p_dates jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_date record;
  v_added integer := 0;
begin
  if not public.is_admin() or not public.selection_assessments_on() then
    raise exception 'Only admins can change a selection round’s dates';
  end if;
  for v_date in
    select d.title, d.due_on, d.shared
    from jsonb_to_recordset(coalesce(p_dates, '[]'::jsonb)) as d(title text, due_on date, shared boolean)
    order by d.due_on
  loop
    -- A date nobody said who sees stays with the panel.
    perform public.admin_save_selection_milestone(null, p_round_id, v_date.title, v_date.due_on,
      coalesce(v_date.shared, false));
    v_added := v_added + 1;
  end loop;
  return v_added;
end;
$$;
revoke execute on function public.admin_add_selection_dates(uuid, jsonb) from public, anon;
grant execute on function public.admin_add_selection_dates(uuid, jsonb) to authenticated;

-- Opens a round with its dates, extra selectors and auditors. The group's
-- coaches with a current check are on the panel already, as before.
create or replace function public.admin_set_up_selection_round(
  p_team_id uuid,
  p_name text,
  p_starts_on date,
  p_ends_on date,
  p_set_id uuid,
  p_phase integer,
  p_round_number integer,
  p_dates jsonb default '[]'::jsonb,
  p_selectors uuid[] default '{}',
  p_auditors uuid[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_person uuid;
begin
  v_id := public.admin_open_selection_round(p_team_id, p_name, p_starts_on, p_ends_on, p_set_id, p_phase, p_round_number);
  perform public.admin_add_selection_dates(v_id, p_dates);
  foreach v_person in array coalesce(p_selectors, '{}') loop
    perform public.admin_add_selection_panel_member(v_id, v_person);
  end loop;
  foreach v_person in array coalesce(p_auditors, '{}') loop
    perform public.admin_add_selection_auditor(v_id, v_person);
  end loop;
  return v_id;
end;
$$;
revoke execute on function public.admin_set_up_selection_round(uuid, text, date, date, uuid, integer, integer, jsonb, uuid[], uuid[]) from public, anon;
grant execute on function public.admin_set_up_selection_round(uuid, text, date, date, uuid, integer, integer, jsonb, uuid[], uuid[]) to authenticated;

commit;
