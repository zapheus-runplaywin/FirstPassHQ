-- Selections: cutting a squad (Matt, 27 December 2026: "Those, plus fitness
-- results and Video").
--
-- 1. A round keeps everyone who was in it: an athlete who leaves the squad or
--    team stays in the rounds they were in, so their summaries can be finished
--    and feedback shared after a cut (SEL-28).
-- 2. An admin cuts a squad on one screen, from who the head coach proposes
--    stays or by hand (SEL-29).
-- 3. A round's selectors see an athlete's test results from the days of the
--    round (SEL-30, FIT-6).
-- 4. Video is a place something was seen (SEL-2).
--
-- Additive: one new table, new functions, one more value a check allows, and
-- functions made again to read a round's athletes from one place. No row is
-- changed or removed by this migration.

begin;

-- ---------------------------------------------------------------------------
-- 1. A round's athletes, those who have left included
-- ---------------------------------------------------------------------------

create table if not exists public.selection_round_leavers (
  round_id uuid not null references public.selection_rounds (id) on delete cascade,
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  left_at timestamptz not null default now(),
  primary key (round_id, athlete_id)
);
create index if not exists selection_round_leavers_athlete on public.selection_round_leavers (athlete_id);
alter table public.selection_round_leavers enable row level security;
-- Shut to AI assistants, like every table (AI-1).
drop policy if exists "no AI assistant sign-ins" on public.selection_round_leavers;
create policy "no AI assistant sign-ins" on public.selection_round_leavers
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
-- Reached only through the functions below.
revoke all on table public.selection_round_leavers from public, anon, authenticated;
grant all on table public.selection_round_leavers to service_role;

-- Everyone in a round: who is in its squad or team now, and who was during it
-- and has left. The one place a round's athletes are read from.
create or replace function public.selection_round_people(p_round_id uuid)
returns table (profile_id uuid, left_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select m.profile_id, null::date
  from public.selection_rounds r
  join public.team_members m on m.team_id = r.team_id and m.team_role = 'athlete'
  where r.id = p_round_id
  union all
  select k.athlete_id, public.club_day(k.left_at)
  from public.selection_round_leavers k
  where k.round_id = p_round_id and not exists (
    select 1
    from public.selection_rounds r
    join public.team_members m on m.team_id = r.team_id and m.team_role = 'athlete'
    where r.id = p_round_id and m.profile_id = k.athlete_id
  );
$$;
revoke execute on function public.selection_round_people(uuid) from public, anon, authenticated;

-- Leaving a squad or team, however it happens, keeps the athlete in its rounds
-- that had started and that they were in, or were written about in. A deleted
-- account leaves nothing behind.
create or replace function public.keep_in_selection_rounds()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.selection_round_leavers (round_id, athlete_id)
  select r.id, old.profile_id
  from public.selection_rounds r
  where r.team_id = old.team_id
    and r.starts_on <= public.club_today()
    and (
      public.club_day(old.created_at) <= r.ends_on
      or exists (select 1 from public.assessment_observations o where o.round_id = r.id and o.athlete_id = old.profile_id)
      or exists (select 1 from public.assessment_summaries s where s.round_id = r.id and s.athlete_id = old.profile_id)
    )
    and exists (select 1 from public.profiles p where p.id = old.profile_id)
  on conflict (round_id, athlete_id) do update set left_at = excluded.left_at;
  return old;
end;
$$;
revoke execute on function public.keep_in_selection_rounds() from public, anon, authenticated;
drop trigger if exists team_members_keep_in_rounds on public.team_members;
create trigger team_members_keep_in_rounds
  after delete on public.team_members
  for each row when (old.team_role = 'athlete' and old.temporary_place_id is null)
  execute function public.keep_in_selection_rounds();

-- The functions that read a round's athletes, each as it was with that one
-- read changed.
create or replace function public.in_selection_round(p_round_id uuid, p_athlete_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
  select exists (
    select 1 from public.selection_round_people(p_round_id) m where m.profile_id = p_athlete_id
  );
$$;
revoke execute on function public.in_selection_round(uuid, uuid) from public, anon, authenticated;

create or replace function public.selection_auditors_json(p_round_id uuid, p_with_ids boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'name', coalesce(public.member_display_name(a.profile_id), a.profile_name),
      'added_at', a.added_at,
      'added_by_name', a.added_by_name,
      'removed_at', a.removed_at,
      'removed_by_name', a.removed_by_name,
      'can_audit', a.profile_id is not null and public.can_audit_selections(a.profile_id),
      'own_children', (
        select count(*)::int
        from public.guardianships g
        join public.selection_round_people(a.round_id) m on m.profile_id = g.athlete_id
        where g.guardian_id = a.profile_id
      ),
      'is_admin', exists (
        select 1 from public.profiles p where p.id = a.profile_id and 'admin' = any (array[p.role] || p.extra_roles)
      ),
      'other_rounds', (
        select count(*)::int from public.selection_round_auditors o
        join public.selection_rounds r on r.id = o.round_id
        where o.profile_id = a.profile_id and o.removed_at is null and o.round_id <> a.round_id and r.closed_at is null
      )
    ) || case when p_with_ids then jsonb_build_object('profile_id', a.profile_id) else '{}'::jsonb end
    order by (a.removed_at is not null), a.added_at, a.profile_name), '[]'::jsonb)
  from public.selection_round_auditors a
  where a.round_id = p_round_id;
$$;
revoke execute on function public.selection_auditors_json(uuid, boolean) from public, anon, authenticated;

create or replace function public.selection_round_sheet(p_round_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_round public.selection_rounds;
begin
  if not public.on_selection_panel(p_round_id) then
    raise exception 'You aren’t on this round’s panel';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id;

  return jsonb_build_object(
    'id', v_round.id,
    'name', v_round.name,
    'description', v_round.description,
    'team_name', coalesce((select t.name from public.teams t where t.id = v_round.team_id), v_round.team_name),
    'starts_on', v_round.starts_on,
    'ends_on', v_round.ends_on,
    'closed', v_round.closed_at is not null,
    'criteria', v_round.criteria,
    'phase', v_round.phase,
    'round_number', v_round.round_number,
    'criteria_set_name', coalesce(v_round.criteria_set_name,
      (select s.name from public.assessment_criteria_sets s where s.legacy limit 1)),
    'today', public.club_today(),
    -- Athletes hidden from this member because they are their own child.
    'hidden', (
      select count(*)::int from public.selection_round_people(v_round.id) m
      where not public.can_assess_athlete(p_round_id, m.profile_id)
    ),
    'athletes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'name', public.display_name(p),
        'left', m.left_on is not null,
        'is_minor', public.is_minor(p.date_of_birth, p.under_17),
        'observations', (
          select count(*)::int from public.assessment_observations o
          where o.round_id = p_round_id and o.athlete_id = p.id
        ),
        'my_observations', (
          select count(*)::int from public.assessment_observations o
          where o.round_id = p_round_id and o.athlete_id = p.id and o.author_id = auth.uid()
        ),
        'assessors', (
          select count(distinct coalesce(o.author_id::text, o.author_name))::int from public.assessment_observations o
          where o.round_id = p_round_id and o.athlete_id = p.id
        ),
        'groups_covered', (
          select count(distinct i.group_key)::int
          from public.assessment_observations o
          join public.assessment_observation_ratings ra on ra.observation_id = o.id
          join public.selection_round_items(p_round_id) i on i.item_key = ra.item_key
          where o.round_id = p_round_id and o.athlete_id = p.id
        ),
        'last_observed_on', (
          select max(o.observed_on) from public.assessment_observations o
          where o.round_id = p_round_id and o.athlete_id = p.id
        )
      ) order by public.display_name(p))
      from public.selection_round_people(v_round.id) m
      join public.profiles p on p.id = m.profile_id
      where public.can_assess_athlete(p_round_id, m.profile_id)
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.selection_round_sheet(uuid) from public, anon;
grant execute on function public.selection_round_sheet(uuid) to authenticated;

create or replace function public.selection_round_summaries(p_round_id uuid)
 RETURNS TABLE(athlete_id uuid, mine text, signed integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
begin
  if not public.on_selection_panel(p_round_id) then
    raise exception 'You are not on this round’s panel';
  end if;
  return query
  select a.profile_id,
    coalesce((
      select case when s.signed_at is not null then 'signed' else 'draft' end
      from public.assessment_summaries s
      where s.round_id = p_round_id and s.athlete_id = a.profile_id and s.author_id = auth.uid()
    ), 'none'),
    (select count(*)::int from public.assessment_summaries s
      where s.round_id = p_round_id and s.athlete_id = a.profile_id and s.signed_at is not null)
  from public.selection_rounds r
  join public.selection_round_people(r.id) a on true
  where r.id = p_round_id and public.can_assess_athlete(p_round_id, a.profile_id);
end;
$$;
revoke execute on function public.selection_round_summaries(uuid) from public, anon;
grant execute on function public.selection_round_summaries(uuid) to authenticated;

create or replace function public.my_selection_rounds()
 RETURNS TABLE(id uuid, name text, team_name text, starts_on date, ends_on date, closed_at timestamp with time zone, athletes integer, my_observations integer, phase smallint, round_number smallint, criteria_set_name text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
  select r.id, r.name, coalesce(t.name, r.team_name), r.starts_on, r.ends_on, r.closed_at,
    (select count(*)::int from public.selection_round_people(r.id) m
      where public.can_assess_athlete(r.id, m.profile_id)),
    (select count(*)::int from public.assessment_observations o
      where o.round_id = r.id and o.author_id = auth.uid()),
    r.phase, r.round_number,
    coalesce(r.criteria_set_name, (select s.name from public.assessment_criteria_sets s where s.legacy limit 1))
  from public.selection_rounds r
  left join public.teams t on t.id = r.team_id
  where public.on_selection_panel(r.id)
  order by (r.closed_at is not null), r.starts_on, r.name;
$$;
revoke execute on function public.my_selection_rounds() from public, anon;
grant execute on function public.my_selection_rounds() to authenticated;

create or replace function public.my_selection_audits()
 RETURNS TABLE(id uuid, name text, phase smallint, round_number smallint, team_name text, starts_on date, ends_on date, closed_at timestamp with time zone, criteria_set_name text, athletes integer, observations integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
  select r.id, r.name, r.phase, r.round_number, coalesce(t.name, r.team_name), r.starts_on, r.ends_on, r.closed_at,
    coalesce(r.criteria_set_name, (select s.name from public.assessment_criteria_sets s where s.legacy limit 1)),
    (select count(*)::int from public.selection_round_people(r.id) m
      where public.can_audit_athlete(r.id, m.profile_id)),
    (select count(*)::int from public.assessment_observations o
      where o.round_id = r.id and public.can_audit_athlete(r.id, o.athlete_id))
  from public.selection_rounds r
  left join public.teams t on t.id = r.team_id
  where public.audits_selection_round(r.id)
  order by (r.closed_at is not null), r.starts_on, r.name;
$$;
revoke execute on function public.my_selection_audits() from public, anon;
grant execute on function public.my_selection_audits() to authenticated;

create or replace function public.auditor_selection_round(p_round_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_round public.selection_rounds;
begin
  if not public.audits_selection_round(p_round_id) then
    raise exception 'You don’t audit this round';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id;
  return jsonb_build_object(
    'id', v_round.id,
    'name', v_round.name,
    'phase', v_round.phase,
    'round_number', v_round.round_number,
    'team_name', coalesce((select t.name from public.teams t where t.id = v_round.team_id), v_round.team_name),
    'starts_on', v_round.starts_on,
    'ends_on', v_round.ends_on,
    'closed', v_round.closed_at is not null,
    'criteria', v_round.criteria,
    'criteria_set_name', coalesce(v_round.criteria_set_name,
      (select s.name from public.assessment_criteria_sets s where s.legacy limit 1)),
    'criteria_set_version', v_round.criteria_set_version,
    'today', public.club_today(),
    'hidden', (
      select count(*)::int from public.selection_round_people(v_round.id) m
      where not public.can_audit_athlete(p_round_id, m.profile_id)
    ),
    'panel', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', coalesce(public.member_display_name(m.profile_id), m.profile_name),
        'added_at', m.added_at, 'added_by_name', m.added_by_name,
        'removed_at', m.removed_at, 'removed_by_name', m.removed_by_name,
        'independent', m.profile_id is not null and public.is_independent_selector(m.profile_id)
      ) order by (m.removed_at is not null), m.added_at, m.profile_name)
      from public.selection_round_panel m where m.round_id = p_round_id
    ), '[]'::jsonb),
    'auditors', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', coalesce(public.member_display_name(a.profile_id), a.profile_name),
        'added_at', a.added_at, 'added_by_name', a.added_by_name,
        'removed_at', a.removed_at, 'removed_by_name', a.removed_by_name
      ) order by (a.removed_at is not null), a.added_at, a.profile_name)
      from public.selection_round_auditors a where a.round_id = p_round_id
    ), '[]'::jsonb),
    'athletes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'name', public.display_name(p),
        'is_minor', public.is_minor(p.date_of_birth, p.under_17),
        'observations', (
          select count(*)::int from public.assessment_observations o
          where o.round_id = p_round_id and o.athlete_id = p.id
        ),
        'selectors', (
          select count(distinct coalesce(o.author_id::text, o.author_name))::int from public.assessment_observations o
          where o.round_id = p_round_id and o.athlete_id = p.id
        ),
        'summaries_signed', (
          select count(*)::int from public.assessment_summaries s
          where s.round_id = p_round_id and s.athlete_id = p.id and s.signed_at is not null
        ),
        'selectors_on_panel', (
          select count(*)::int from public.selection_round_panel m
          where m.round_id = p_round_id and m.removed_at is null
        ),
        'left', m.left_on is not null,
        'feedback', coalesce((
          select case when f.shared_at is not null then 'shared' else 'draft' end
          from public.assessment_feedback f where f.round_id = p_round_id and f.athlete_id = p.id
          order by f.updated_at desc limit 1
        ), 'none')
      ) order by public.display_name(p))
      from public.selection_round_people(v_round.id) m
      join public.profiles p on p.id = m.profile_id
      where public.can_audit_athlete(p_round_id, m.profile_id)
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.auditor_selection_round(uuid) from public, anon;
grant execute on function public.auditor_selection_round(uuid) to authenticated;

create or replace function public.admin_selection_rounds()
 RETURNS TABLE(id uuid, team_id uuid, team_name text, season integer, name text, starts_on date, ends_on date, closed_at timestamp with time zone, created_at timestamp with time zone, athletes integer, observations integer, panel jsonb, criteria_set_id uuid, criteria_set_name text, criteria_set_version integer, can_change_criteria boolean, phase smallint, round_number smallint, auditors integer, description text, can_delete boolean, can_change_team boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
begin
  if not public.is_admin() or not public.selection_assessments_on() then
    raise exception 'Only admins can see the selection rounds';
  end if;
  return query
  select r.id, r.team_id, coalesce(t.name, r.team_name), r.season, r.name, r.starts_on, r.ends_on,
    r.closed_at, r.created_at,
    (select count(*)::int from public.selection_round_people(r.id) m),
    (select count(*)::int from public.assessment_observations o where o.round_id = r.id),
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'profile_id', m.profile_id,
        'name', coalesce(public.member_display_name(m.profile_id), m.profile_name),
        'added_at', m.added_at,
        'added_by_name', m.added_by_name,
        'removed_at', m.removed_at,
        'removed_by_name', m.removed_by_name,
        'declared_conflict', exists (
          select 1 from public.conflict_declarations d
          where d.profile_id = m.profile_id and d.season = r.season and d.has_conflict
        ),
        'can_assess', m.profile_id is not null and public.can_join_selection_panel(m.profile_id),
        'independent', m.profile_id is not null and public.is_independent_selector(m.profile_id),
        'own_children', (
          select count(*)::int
          from public.guardianships g
          join public.selection_round_people(r.id) a on a.profile_id = g.athlete_id
          where g.guardian_id = m.profile_id
        )
      ) order by (m.removed_at is not null), m.added_at, m.profile_name)
      from public.selection_round_panel m where m.round_id = r.id
    ), '[]'::jsonb),
    r.criteria_set_id,
    coalesce(r.criteria_set_name, (select s.name from public.assessment_criteria_sets s where s.legacy limit 1)),
    r.criteria_set_version,
    r.closed_at is null
      and not exists (select 1 from public.assessment_observations o where o.round_id = r.id)
      and not exists (select 1 from public.assessment_summaries su where su.round_id = r.id),
    r.phase, r.round_number,
    (select count(*)::int from public.selection_round_auditors a where a.round_id = r.id and a.removed_at is null),
    r.description,
    not public.selection_round_running(r) and not public.selection_round_has_assessments(r.id),
    r.closed_at is null and not public.selection_round_has_assessments(r.id)
  from public.selection_rounds r
  left join public.teams t on t.id = r.team_id
  order by (r.closed_at is not null), r.starts_on desc, r.created_at desc;
end;
$$;
revoke execute on function public.admin_selection_rounds() from public, anon;
grant execute on function public.admin_selection_rounds() to authenticated;

create or replace function public.admin_selection_audit(p_round_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_round public.selection_rounds;
  v_groups int;
  v_athletes int;
  v_child uuid;
begin
  if not public.can_read_selection_audit(p_round_id) then
    raise exception 'Only admins can build the selection audit report';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id;
  if v_round.id is null then
    raise exception 'Round not found';
  end if;
  v_groups := jsonb_array_length(v_round.criteria -> 'groups');
  select count(*)::int into v_athletes
  from public.selection_round_people(v_round.id) m;

  for v_child in
    select m.profile_id from public.selection_round_people(v_round.id) m
  loop
    perform public.write_record_access(v_child, 'assessment_audit', p_round_id);
  end loop;

  return jsonb_build_object(
    'auditors', public.selection_auditors_json(p_round_id, false),
    'round', jsonb_build_object(
      'id', v_round.id,
      'name', v_round.name,
      'team_name', coalesce((select t.name from public.teams t where t.id = v_round.team_id), v_round.team_name),
      'season', v_round.season,
      'starts_on', v_round.starts_on,
      'ends_on', v_round.ends_on,
      'opened_at', v_round.created_at,
      'opened_by_name', v_round.created_by_name,
      'closed_at', v_round.closed_at,
      'closed_by_name', public.member_display_name(v_round.closed_by),
      'criteria_groups', v_groups,
      'criteria_items', (select count(*)::int from public.selection_round_items(p_round_id)),
      'athletes', v_athletes,
      'observations', (select count(*)::int from public.assessment_observations o where o.round_id = p_round_id),
      'today', public.club_today()
    ),
    'panel', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', coalesce(public.member_display_name(m.profile_id), m.profile_name),
        'added_at', m.added_at,
        'added_by_name', m.added_by_name,
        'removed_at', m.removed_at,
        'removed_by_name', m.removed_by_name,
        'declared_conflict', exists (
          select 1 from public.conflict_declarations d
          where d.profile_id = m.profile_id and d.season = v_round.season and d.has_conflict
        ),
        'can_assess', m.profile_id is not null and public.can_join_selection_panel(m.profile_id),
        'independent', m.profile_id is not null and public.is_independent_selector(m.profile_id),
        'own_children', (
          select count(*)::int
          from public.guardianships g
          join public.selection_round_people(v_round.id) a on a.profile_id = g.athlete_id
          where g.guardian_id = m.profile_id
        )
      ) order by m.added_at, m.profile_name)
      from public.selection_round_panel m where m.round_id = p_round_id
    ), '[]'::jsonb),
    -- Everyone who is on the panel now or wrote anything, by name.
    'selectors', coalesce((
      select jsonb_agg(to_jsonb(s) - 'profile_id' order by s.name)
      from (
        select
          n.profile_id,
          n.name,
          n.on_panel,
          count(o.id)::int as observations,
          count(distinct o.athlete_id)::int as athletes_covered,
          (
            select count(distinct i.group_key)::int
            from public.assessment_observations o2
            join public.assessment_observation_ratings ra on ra.observation_id = o2.id
            join public.selection_round_items(p_round_id) i on i.item_key = ra.item_key
            where o2.round_id = p_round_id
              and (o2.author_id = n.profile_id
                or (n.profile_id is null and o2.author_id is null and o2.author_name = n.name))
          ) as groups_covered,
          min(o.observed_on) as first_on,
          max(o.observed_on) as last_on,
          count(distinct date_trunc('week', o.observed_on::timestamp))::int as weeks_active,
          count(o.id) filter (where o.context = 'training')::int as training,
          count(o.id) filter (where o.context = 'game')::int as game,
          count(o.id) filter (where o.context = 'trial')::int as trial,
          count(o.id) filter (where o.context = 'video')::int as video,
          count(o.id) filter (where o.context = 'other')::int as other,
          count(o.id) filter (where o.note is null)::int as without_evidence,
          count(o.id) filter (where o.observed_on < public.club_day(o.created_at) - 7)::int as written_late,
          count(o.id) filter (where o.corrects_id is not null)::int as corrections
        from (
          select m.profile_id, coalesce(public.member_display_name(m.profile_id), m.profile_name) as name,
            true as on_panel
          from public.selection_round_panel m
          where m.round_id = p_round_id and m.removed_at is null
          union all
          select distinct x.author_id, coalesce(public.member_display_name(x.author_id), x.author_name), false
          from public.assessment_observations x
          where x.round_id = p_round_id
            and not exists (
              select 1 from public.selection_round_panel m
              where m.round_id = p_round_id and m.removed_at is null
                and (m.profile_id = x.author_id
                  or (m.profile_id is null and x.author_id is null and m.profile_name = x.author_name))
            )
        ) n
        left join public.assessment_observations o
          on o.round_id = p_round_id
          and (o.author_id = n.profile_id
            or (n.profile_id is null and o.author_id is null and o.author_name = n.name))
        group by n.profile_id, n.name, n.on_panel
      ) s
    ), '[]'::jsonb),
    'athletes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', public.display_name(p),
        'is_minor', public.is_minor(p.date_of_birth, p.under_17),
        'observations', (
          select count(*)::int from public.assessment_observations o
          where o.round_id = p_round_id and o.athlete_id = p.id
        ),
        'selectors', (
          select count(distinct coalesce(o.author_id::text, o.author_name))::int from public.assessment_observations o
          where o.round_id = p_round_id and o.athlete_id = p.id
        ),
        'groups_covered', (
          select count(distinct i.group_key)::int
          from public.assessment_observations o
          join public.assessment_observation_ratings ra on ra.observation_id = o.id
          join public.selection_round_items(p_round_id) i on i.item_key = ra.item_key
          where o.round_id = p_round_id and o.athlete_id = p.id
        ),
        'last_observed_on', (
          select max(o.observed_on) from public.assessment_observations o
          where o.round_id = p_round_id and o.athlete_id = p.id
        )
      ) order by public.display_name(p))
      from public.selection_round_people(v_round.id) m
      join public.profiles p on p.id = m.profile_id
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.admin_selection_audit(uuid) from public, anon;
grant execute on function public.admin_selection_audit(uuid) to authenticated;

create or replace function public.admin_selection_summaries(p_round_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_round public.selection_rounds;
  v_child uuid;
begin
  if not public.can_read_selection_audit(p_round_id) then
    raise exception 'Only admins can see who has signed';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id;
  if v_round.id is null then
    raise exception 'Round not found';
  end if;
  for v_child in
    select m.profile_id from public.selection_round_people(v_round.id) m
  loop
    perform public.write_record_access(v_child, 'assessment_audit', p_round_id);
  end loop;

  return jsonb_build_object(
    'ends_on', v_round.ends_on,
    'closed', v_round.closed_at is not null,
    'selectors', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', n.name,
        'on_panel', n.on_panel,
        -- Athletes in the round who aren't the selector or their own child.
        'athletes', (
          select count(*)::int from public.selection_round_people(v_round.id) a
          where a.profile_id is distinct from n.profile_id
            and not exists (
              select 1 from public.guardianships g
              where g.guardian_id = n.profile_id and g.athlete_id = a.profile_id
            )
        ),
        'signed', (
          select count(*)::int from public.assessment_summaries s
          where s.round_id = p_round_id and s.author_id = n.profile_id and s.signed_at is not null
        ),
        'signed_late', (
          select count(*)::int from public.assessment_summaries s
          where s.round_id = p_round_id and s.author_id = n.profile_id and s.signed_at is not null
            and coalesce((select e.late from public.assessment_summary_events e
              where e.summary_id = s.id and e.kind = 'signed' order by e.at desc, e.id desc limit 1), false)
        ),
        'drafts', (
          select count(*)::int from public.assessment_summaries s
          where s.round_id = p_round_id and s.author_id = n.profile_id and s.signed_at is null
        ),
        'reopened', (
          select count(*)::int from public.assessment_summary_events e
          join public.assessment_summaries s on s.id = e.summary_id
          where s.round_id = p_round_id and s.author_id = n.profile_id and e.kind = 'reopened'
        )
      ) order by n.on_panel desc, n.name)
      from (
        select m.profile_id, coalesce(public.member_display_name(m.profile_id), m.profile_name) as name,
          true as on_panel
        from public.selection_round_panel m
        where m.round_id = p_round_id and m.removed_at is null and m.profile_id is not null
        union
        select s.author_id, coalesce(public.member_display_name(s.author_id), s.author_name), false
        from public.assessment_summaries s
        where s.round_id = p_round_id and s.author_id is not null
          and not exists (
            select 1 from public.selection_round_panel m
            where m.round_id = p_round_id and m.removed_at is null and m.profile_id = s.author_id
          )
      ) n
    ), '[]'::jsonb),
    'signed', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'selector_name', coalesce(public.member_display_name(s.author_id), s.author_name),
        'athlete_name', public.member_display_name(s.athlete_id),
        'signed_at', s.signed_at,
        'late', coalesce((select e.late from public.assessment_summary_events e
              where e.summary_id = s.id and e.kind = 'signed' order by e.at desc, e.id desc limit 1), false)
      ) order by coalesce(public.member_display_name(s.author_id), s.author_name), public.member_display_name(s.athlete_id))
      from public.assessment_summaries s
      where s.round_id = p_round_id and s.signed_at is not null
    ), '[]'::jsonb),
    'reopenings', coalesce((
      select jsonb_agg(jsonb_build_object(
        'selector_name', coalesce(public.member_display_name(s.author_id), s.author_name),
        'athlete_name', public.member_display_name(s.athlete_id),
        'by_name', e.by_name,
        'at', e.at
      ) order by e.at)
      from public.assessment_summary_events e
      join public.assessment_summaries s on s.id = e.summary_id
      where s.round_id = p_round_id and e.kind = 'reopened'
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.admin_selection_summaries(uuid) from public, anon;
grant execute on function public.admin_selection_summaries(uuid) to authenticated;

create or replace function public.admin_selection_feedback(p_round_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_round public.selection_rounds;
  v_child uuid;
begin
  if not public.can_read_selection_audit(p_round_id) then
    raise exception 'Only admins can see the feedback record';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id;
  if v_round.id is null then
    raise exception 'Round not found';
  end if;
  for v_child in
    select m.profile_id from public.selection_round_people(v_round.id) m
  loop
    perform public.write_record_access(v_child, 'assessment_audit', p_round_id);
  end loop;

  return jsonb_build_object(
    'athletes', (
      select count(*)::int from public.selection_round_people(v_round.id) m
    ),
    'shared', coalesce((
      select jsonb_agg(jsonb_build_object(
        'athlete_name', public.member_display_name(f.athlete_id),
        'shared_at', f.shared_at,
        'shared_by_name', (
          select e.by_name from public.assessment_feedback_events e
          where e.feedback_id = f.id and e.kind = 'shared' order by e.at desc, e.id desc limit 1
        ),
        'seen_at', f.seen_at,
        'withdrawn', (
          select count(*)::int from public.assessment_feedback_events e
          where e.feedback_id = f.id and e.kind = 'withdrawn'
        )
      ) order by public.member_display_name(f.athlete_id))
      from public.assessment_feedback f
      where f.round_id = p_round_id
        and exists (select 1 from public.assessment_feedback_events e where e.feedback_id = f.id)
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.admin_selection_feedback(uuid) from public, anon;
grant execute on function public.admin_selection_feedback(uuid) to authenticated;

create or replace function public.admin_selection_releases(p_round_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_round public.selection_rounds;
  v_child uuid;
begin
  if not public.can_read_selection_audit(p_round_id) then
    raise exception 'Only admins and this round’s auditors can see the release record';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id;
  if v_round.id is null then
    raise exception 'Round not found';
  end if;
  for v_child in
    select m.profile_id from public.selection_round_people(v_round.id) m
  loop
    perform public.write_record_access(v_child, 'assessment_audit', p_round_id);
  end loop;

  return jsonb_build_object(
    'athletes', (
      select count(*)::int from public.selection_round_people(v_round.id) m
    ),
    'released', coalesce((
      select jsonb_agg(jsonb_build_object(
        'athlete_name', public.member_display_name(x.athlete_id),
        'released_at', x.released_at,
        'released_by_name', (
          select e.by_name from public.assessment_release_events e
          where e.release_id = x.id and e.kind = 'released' order by e.at desc, e.id desc limit 1
        ),
        'seen_at', x.seen_at,
        'withdrawn', (
          select count(*)::int from public.assessment_release_events e
          where e.release_id = x.id and e.kind = 'withdrawn'
        ),
        'groups', jsonb_array_length(coalesce(x.parts -> 'groups', '[]'::jsonb)),
        'groups_total', jsonb_array_length(coalesce(v_round.criteria -> 'groups', '[]'::jsonb)),
        'strengths', coalesce((x.parts ->> 'strengths')::boolean, false),
        'priorities', coalesce((x.parts ->> 'priorities')::boolean, false),
        'comments', coalesce((x.parts ->> 'comments')::boolean, false),
        'recommendation', coalesce((x.parts ->> 'recommendation')::boolean, false)
      ) order by public.member_display_name(x.athlete_id))
      from public.assessment_releases x
      where x.round_id = p_round_id
        and exists (select 1 from public.assessment_release_events e where e.release_id = x.id)
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.admin_selection_releases(uuid) from public, anon;
grant execute on function public.admin_selection_releases(uuid) to authenticated;

create or replace function public.admin_selection_round_not_told(p_round_id uuid)
 RETURNS TABLE(athletes integer, not_told integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
begin
  if not public.is_admin() or not public.selection_assessments_on() then
    raise exception 'Only admins can close a selection round';
  end if;
  if not exists (select 1 from public.selection_rounds r where r.id = p_round_id) then
    raise exception 'Round not found';
  end if;
  return query
  select count(*)::int,
    (count(*) filter (where
      not exists (
        select 1 from public.assessment_feedback f
        where f.round_id = p_round_id and f.athlete_id = m.profile_id and f.shared_at is not null
      )
      and not exists (
        select 1 from public.assessment_releases x
        where x.round_id = p_round_id and x.athlete_id = m.profile_id and x.released_at is not null
      )
    ))::int
  from public.selection_rounds r
  join public.selection_round_people(r.id) m on true
  where r.id = p_round_id;
end;
$$;
revoke execute on function public.admin_selection_round_not_told(uuid) from public, anon;
grant execute on function public.admin_selection_round_not_told(uuid) to authenticated;

create or replace function public.admin_selection_register(p_season integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_season integer;
begin
  if not public.is_admin() or not public.selection_assessments_on() then
    raise exception 'Only admins can see the selection register';
  end if;
  v_season := coalesce(p_season,
    (select max(t.season) from public.teams t where not t.archived),
    (select max(r.season) from public.selection_rounds r));

  return jsonb_build_object(
    'season', v_season,
    'today', public.club_today(),
    'seasons', (
      select coalesce(jsonb_agg(x.season order by x.season desc), '[]'::jsonb)
      from (
        select distinct r.season from public.selection_rounds r where r.season is not null
        union select v_season where v_season is not null
      ) x
    ),
    'groups', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'name', t.name, 'kind', t.kind, 'squad_id', t.squad_id,
        'athletes', (select count(*)::int from public.team_members m where m.team_id = t.id and m.team_role = 'athlete')
      ) order by t.sort_order, t.name)
      from public.teams t where t.season = v_season and not t.archived
    ), '[]'::jsonb),
    'rounds', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id,
        'team_id', r.team_id,
        'team_name', coalesce(t.name, r.team_name),
        'name', r.name,
        'phase', r.phase,
        'round_number', r.round_number,
        'starts_on', r.starts_on,
        'ends_on', r.ends_on,
        'last_day', public.selection_round_last_day(r.ends_on, r.closed_at),
        'closed_at', r.closed_at,
        'opened_at', r.created_at,
        'opened_by_name', r.created_by_name,
        'criteria_set_id', r.criteria_set_id,
        'criteria_set_name', coalesce(r.criteria_set_name,
          (select s.name from public.assessment_criteria_sets s where s.legacy limit 1)),
        'criteria_set_version', r.criteria_set_version,
        'set_fits', (
          select case when s.id is null or g.id is null or s.archived_at is not null then null
            else s.for_all or exists (
              select 1 from public.assessment_criteria_set_groups x
              left join public.teams sq on sq.id = g.squad_id
              where x.set_id = s.id
                and (x.team_id in (g.id, g.squad_id)
                  or lower(x.team_name) in (lower(g.name), lower(sq.name)))
            ) end
          from (select 1) one
          left join public.assessment_criteria_sets s on s.id = r.criteria_set_id
          left join public.teams g on g.id = r.team_id
        ),
        'panel', coalesce((
          select jsonb_agg(jsonb_build_object(
            'name', coalesce(public.member_display_name(m.profile_id), m.profile_name),
            'independent', m.profile_id is not null and public.is_independent_selector(m.profile_id)
          ) order by coalesce(public.member_display_name(m.profile_id), m.profile_name))
          from public.selection_round_panel m where m.round_id = r.id and m.removed_at is null
        ), '[]'::jsonb),
        'declared_conflicts', (
          select count(*)::int from public.selection_round_panel m
          where m.round_id = r.id and m.removed_at is null
            and exists (
              select 1 from public.conflict_declarations d
              where d.profile_id = m.profile_id and d.season = r.season and d.has_conflict
            )
        ),
        'auditors', coalesce((
          select jsonb_agg(coalesce(public.member_display_name(a.profile_id), a.profile_name)
            order by coalesce(public.member_display_name(a.profile_id), a.profile_name))
          from public.selection_round_auditors a where a.round_id = r.id and a.removed_at is null
        ), '[]'::jsonb),
        'athletes', (select count(*)::int from public.selection_round_people(r.id) m),
        'observations', (select count(*)::int from public.assessment_observations o where o.round_id = r.id),
        'athletes_observed', (
          select count(*)::int from public.selection_round_people(r.id) m
          where exists (select 1 from public.assessment_observations o where o.round_id = r.id and o.athlete_id = m.profile_id)
        ),
        'summaries_signed', (
          select count(*)::int from public.assessment_summaries s where s.round_id = r.id and s.signed_at is not null
        ),
        'summaries_expected', (
          select coalesce(sum((
            select count(*)::int from public.selection_round_people(r.id) a
            where a.profile_id is distinct from p.profile_id
              and not exists (
                select 1 from public.guardianships g
                where g.guardian_id = p.profile_id and g.athlete_id = a.profile_id
              )
          )), 0)::int
          from public.selection_round_panel p
          where p.round_id = r.id and p.removed_at is null and p.profile_id is not null
        ),
        'feedback_shared', (
          select count(*)::int from public.assessment_feedback f where f.round_id = r.id and f.shared_at is not null
        ),
        'released', (
          select count(*)::int from public.assessment_releases x where x.round_id = r.id and x.released_at is not null
        ),
        'clashes', case when r.team_id is null then '[]'::jsonb else coalesce((
          select jsonb_agg(jsonb_build_object('round_name', c.round_name, 'starts_on', c.starts_on, 'last_day', c.last_day))
          from public.selection_round_clashes(r.team_id, r.starts_on,
            public.selection_round_last_day(r.ends_on, r.closed_at), r.id) c
        ), '[]'::jsonb) end
      ) order by coalesce(t.name, r.team_name), r.starts_on)
      from public.selection_rounds r
      left join public.teams t on t.id = r.team_id
      where r.season = v_season
    ), '[]'::jsonb),
    'sets', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'name', s.name,
        'for_label', public.criteria_set_for_label(s.id),
        'version', s.version,
        'archived_at', s.archived_at,
        'rounds_season', (
          select count(*)::int from public.selection_rounds r
          where r.season = v_season
            and (r.criteria_set_id = s.id or (r.criteria_set_id is null and s.legacy))
        ),
        'rounds_ever', public.criteria_set_rounds(s.id)
      ) order by (s.archived_at is not null), s.name)
      from public.assessment_criteria_sets s
    ), '[]'::jsonb),
    'set_events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'set_name', e.set_name, 'kind', e.kind, 'version', e.version, 'detail', e.detail,
        'by_name', e.by_name, 'at', e.at
      ) order by e.at desc, e.id)
      from public.assessment_criteria_set_events e
    ), '[]'::jsonb),
    'round_events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'round_id', e.round_id, 'kind', e.kind, 'detail', e.detail, 'by_name', e.by_name, 'at', e.at
      ) order by e.at desc, e.id)
      from public.selection_round_events e
      join public.selection_rounds r on r.id = e.round_id
      where r.season = v_season and e.kind <> 'opened'
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.admin_selection_register(integer) from public, anon;
grant execute on function public.admin_selection_register(integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Video, beside training, a game, a trial and other
-- ---------------------------------------------------------------------------

alter table public.assessment_observations drop constraint if exists assessment_observations_context_check;
alter table public.assessment_observations add constraint assessment_observations_context_check
  check (context in ('training', 'game', 'trial', 'video', 'other'));

create or replace function public.save_assessment_observation(p_id uuid, p_round_id uuid, p_athlete_id uuid, p_context text, p_observed_on date, p_note text, p_ratings jsonb, p_corrects_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_round public.selection_rounds;
  v_old public.assessment_observations;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
  v_id uuid;
  r jsonb;
  v_keys text[] := '{}';
  v_rated boolean := false;
begin
  if not public.can_assess_athlete(p_round_id, p_athlete_id) then
    raise exception 'You can’t assess this athlete';
  end if;
  select * into v_round from public.selection_rounds x where x.id = p_round_id;
  if v_round.closed_at is not null then
    raise exception 'This round is closed';
  end if;
  if p_context is null or p_context not in ('training', 'game', 'trial', 'video', 'other') then
    raise exception 'Choose where you saw it';
  end if;
  if p_observed_on is null then
    raise exception 'Choose the day you saw it';
  end if;
  if p_observed_on > public.club_today() then
    raise exception 'The day can’t be in the future';
  end if;
  if p_observed_on < v_round.starts_on then
    raise exception 'The round started on %', to_char(v_round.starts_on, 'FMDD Mon YYYY');
  end if;
  if p_observed_on > v_round.ends_on then
    raise exception 'The round ended on %. Choose a day in the round.', to_char(v_round.ends_on, 'FMDD Mon YYYY');
  end if;
  if length(coalesce(v_note, '')) > 1000 then
    raise exception 'Keep the evidence to 1,000 characters';
  end if;

  if p_ratings is null or jsonb_typeof(p_ratings) <> 'array' or jsonb_array_length(p_ratings) = 0 then
    raise exception 'Choose at least one of the criteria';
  end if;
  for r in select * from jsonb_array_elements(p_ratings) loop
    if not exists (
      select 1 from public.selection_round_items(p_round_id) i where i.item_key = r ->> 'item_key'
    ) then
      raise exception 'That isn’t one of this round’s criteria';
    end if;
    if (r ->> 'item_key') = any (v_keys) then
      raise exception 'A criterion is listed twice';
    end if;
    v_keys := v_keys || (r ->> 'item_key');
    if jsonb_typeof(r -> 'rating') = 'number' then
      if (r ->> 'rating') not in ('1', '2', '3') then
        raise exception 'A rating is one of the three steps on the scale';
      end if;
      v_rated := true;
    elsif r -> 'rating' is not null and jsonb_typeof(r -> 'rating') <> 'null' then
      raise exception 'A rating is one of the three steps on the scale';
    end if;
  end loop;
  if v_note is null and not v_rated then
    raise exception 'Write what you saw, or rate at least one of the criteria';
  end if;

  if p_corrects_id is not null and not exists (
    select 1 from public.assessment_observations o
    where o.id = p_corrects_id and o.round_id = p_round_id and o.athlete_id = p_athlete_id
      and o.id is distinct from p_id
  ) then
    raise exception 'The observation this corrects isn’t in this athlete’s assessment';
  end if;

  if p_id is null then
    insert into public.assessment_observations (round_id, athlete_id, author_id, author_name, context,
      observed_on, note, corrects_id)
    values (p_round_id, p_athlete_id, auth.uid(), coalesce(public.member_display_name(auth.uid()), 'Member'),
      p_context, p_observed_on, v_note, p_corrects_id)
    returning id into v_id;
  else
    select * into v_old from public.assessment_observations o
    where o.id = p_id and o.round_id = p_round_id and o.athlete_id = p_athlete_id;
    if v_old.id is null or v_old.author_id is distinct from auth.uid() then
      raise exception 'You can only change your own observations';
    end if;
    if not public.observation_is_open(v_old.created_at) then
      raise exception 'This observation can’t be changed any more. Add a correction instead.';
    end if;
    update public.assessment_observations o
    set context = p_context, observed_on = p_observed_on, note = v_note, corrects_id = p_corrects_id,
      updated_at = now()
    where o.id = p_id;
    delete from public.assessment_observation_ratings ra where ra.observation_id = p_id;
    v_id := p_id;
  end if;

  insert into public.assessment_observation_ratings (observation_id, item_key, rating)
  select v_id, x ->> 'item_key',
    case when jsonb_typeof(x -> 'rating') = 'number' then (x ->> 'rating')::smallint end
  from jsonb_array_elements(p_ratings) x;

  return v_id;
end;
$$;
revoke execute on function public.save_assessment_observation(uuid, uuid, uuid, text, date, text, jsonb, uuid) from public, anon;
grant execute on function public.save_assessment_observation(uuid, uuid, uuid, text, date, text, jsonb, uuid) to authenticated;

create or replace function public.my_assessment_summary(p_round_id uuid, p_athlete_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_round public.selection_rounds;
  v_mine public.assessment_summaries;
  v_signed boolean;
begin
  if not public.can_assess_athlete(p_round_id, p_athlete_id) then
    raise exception 'You can’t see this athlete’s assessment';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id;
  select * into v_mine from public.assessment_summaries s
  where s.round_id = p_round_id and s.athlete_id = p_athlete_id and s.author_id = auth.uid();
  v_signed := v_mine.signed_at is not null;

  perform public.write_record_access(p_athlete_id, 'assessment', p_round_id);

  return jsonb_build_object(
    'round_id', v_round.id,
    'round_name', v_round.name,
    'team_name', v_round.team_name,
    'closed', v_round.closed_at is not null,
    'starts_on', v_round.starts_on,
    'ends_on', v_round.ends_on,
    'criteria', v_round.criteria,
    'today', public.club_today(),
    'athlete_id', p_athlete_id,
    'athlete_name', public.member_display_name(p_athlete_id),
    'my_name', public.member_display_name(auth.uid()),
    'mine', case when v_mine.id is null then null else jsonb_build_object(
      'id', v_mine.id,
      'ratings', v_mine.ratings,
      'recommendation', v_mine.recommendation,
      'strengths', v_mine.strengths,
      'priorities', v_mine.priorities,
      'comments', v_mine.comments,
      'notes', v_mine.notes,
      'signed_at', v_mine.signed_at,
      'updated_at', v_mine.updated_at
    ) end,
    -- The selector's own latest step for each item they have rated.
    'prefill', coalesce((
      select jsonb_agg(jsonb_build_object('item_key', l.item_key, 'rating', l.rating) order by l.item_key)
      from (
        select distinct on (ra.item_key) ra.item_key, ra.rating
        from public.assessment_observations o
        join public.assessment_observation_ratings ra on ra.observation_id = o.id
        where o.round_id = p_round_id and o.athlete_id = p_athlete_id
          and o.author_id = auth.uid() and ra.rating is not null
        order by ra.item_key, o.observed_on desc, o.created_at desc
      ) l
    ), '[]'::jsonb),
    'my_observations', (
      select jsonb_build_object(
        'total', count(*)::int,
        'training', (count(*) filter (where o.context = 'training'))::int,
        'game', (count(*) filter (where o.context = 'game'))::int,
        'trial', (count(*) filter (where o.context = 'trial'))::int,
        'video', (count(*) filter (where o.context = 'video'))::int,
        'other', (count(*) filter (where o.context = 'other'))::int
      )
      from public.assessment_observations o
      where o.round_id = p_round_id and o.athlete_id = p_athlete_id and o.author_id = auth.uid()
    ),
    'last_reopened', (
      select jsonb_build_object('by_name', e.by_name, 'at', e.at)
      from public.assessment_summary_events e
      where e.summary_id = v_mine.id and e.kind = 'reopened'
      order by e.at desc limit 1
    ),
    'can_reopen', public.leads_selection_round(p_round_id) and v_round.closed_at is null,
    'others_signed', (
      select count(*)::int from public.assessment_summaries s
      where s.round_id = p_round_id and s.athlete_id = p_athlete_id
        and s.author_id is distinct from auth.uid() and s.signed_at is not null
    ),
    -- Hidden until the selector has signed their own, so each view is independent.
    'others', case when not v_signed then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'author_name', coalesce(public.member_display_name(s.author_id), s.author_name),
        'ratings', s.ratings,
        'recommendation', s.recommendation,
        'strengths', s.strengths,
        'priorities', s.priorities,
        'comments', s.comments,
        'notes', s.notes,
        'signed_at', s.signed_at
      ) order by s.signed_at)
      from public.assessment_summaries s
      where s.round_id = p_round_id and s.athlete_id = p_athlete_id
        and s.author_id is distinct from auth.uid() and s.signed_at is not null
    ), '[]'::jsonb) end
  );
end;
$$;
revoke execute on function public.my_assessment_summary(uuid, uuid) from public, anon;
grant execute on function public.my_assessment_summary(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Test results from the days of a round, for its selectors
-- ---------------------------------------------------------------------------

-- Checked results only, for an athlete the member can assess: never a lift for
-- an under 18 (FIT-7), never a lift for body weight, and nothing from outside
-- the round. In the order the tests are listed, never ranked (FIT-8).
create or replace function public.athlete_round_tests(p_round_id uuid, p_athlete_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_assess_athlete(p_round_id, p_athlete_id) then
    raise exception 'You can’t see this athlete’s assessment';
  end if;
  if not public.fitness_tests_on() then
    return '[]'::jsonb;
  end if;
  perform public.write_record_access(p_athlete_id, 'assessment', p_round_id);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', f.id, 'test_name', t.name, 'kind', t.kind, 'done_on', f.done_on, 'value', f.value, 'reps', f.reps
    ) order by t.sort_order, t.name, f.done_on desc, f.created_at desc)
    from public.selection_rounds r
    join public.fitness_results f on f.athlete_id = p_athlete_id and f.done_on between r.starts_on and r.ends_on
    join public.fitness_tests t on t.id = f.test_id
    where r.id = p_round_id and f.checked
      and not (t.kind = 'lift' and public.athlete_is_minor(p_athlete_id))
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.athlete_round_tests(uuid, uuid) from public, anon;
grant execute on function public.athlete_round_tests(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Who stays in a squad: proposed by its head coach, confirmed by an admin
-- ---------------------------------------------------------------------------

create or replace function public.selection_round_proposals(p_round_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.leads_selection_round(p_round_id) then
    raise exception 'Only the head coach can propose a team';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'team_id', t.id,
      'team_name', t.name,
      'kind', t.kind,
      'proposal', (
        select jsonb_build_object(
          'id', p.id,
          'status', p.status,
          'sent_by_name', coalesce(public.member_display_name(p.sent_by), p.sent_by_name),
          'sent_at', p.sent_at,
          'answered_by_name', coalesce(public.member_display_name(p.answered_by), p.answered_by_name),
          'answered_at', p.answered_at,
          -- An athlete the member can't assess (their own child) is left out.
          'places', coalesce((
            select jsonb_agg(jsonb_build_object('athlete_id', x.athlete_id, 'selection', x.selection))
            from public.team_proposal_places x
            where x.proposal_id = p.id and public.can_assess_athlete(p_round_id, x.athlete_id)
          ), '[]'::jsonb)
        )
        from public.team_proposals p
        where p.team_id = t.id and p.round_id = p_round_id
        order by p.sent_at desc limit 1
      )
    ) order by t.kind = 'team', lower(t.name))
    from public.selection_rounds r
    join public.teams t on not t.archived and (t.id = r.team_id or t.squad_id = r.team_id)
    where r.id = p_round_id
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.selection_round_proposals(uuid) from public, anon;
grant execute on function public.selection_round_proposals(uuid) to authenticated;

create or replace function public.propose_team(p_round_id uuid, p_team_id uuid, p_places jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round public.selection_rounds;
  v_team public.teams;
  v_id uuid;
begin
  if not public.leads_selection_round(p_round_id) then
    raise exception 'Only the head coach can propose a team';
  end if;
  select * into v_round from public.selection_rounds r where r.id = p_round_id;
  if v_round.closed_at is not null then
    raise exception 'This round is closed. An admin can open it again.';
  end if;
  -- Locked, so two sent at once leave one waiting.
  select * into v_team from public.teams t where t.id = p_team_id for update;
  if v_team.id is null or v_team.archived
     or not (v_team.id = v_round.team_id or v_team.squad_id is not distinct from v_round.team_id) then
    raise exception 'This team is not part of the round’s squad';
  end if;
  if p_places is null or jsonb_typeof(p_places) <> 'array' or jsonb_array_length(p_places) = 0 then
    raise exception 'Choose at least one athlete';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_places) x
    where coalesce(x ->> 'selection', '') not in ('touring', 'training_partner')
  ) then
    raise exception 'Choose Final team or Training partner for each athlete';
  end if;
  if (select count(*) <> count(distinct x ->> 'athlete_id') from jsonb_array_elements(p_places) x) then
    raise exception 'An athlete can have one place in a team';
  end if;
  -- A squad after its cut is who stays, with no training partners.
  if v_team.kind = 'squad' and exists (
    select 1 from jsonb_array_elements(p_places) x where x ->> 'selection' <> 'touring'
  ) then
    raise exception 'A squad has no training partners';
  end if;
  -- Someone already cut can still be assessed in this round, but not picked.
  if exists (
    select 1 from jsonb_array_elements(p_places) x
    where not public.can_assess_athlete(p_round_id, (x ->> 'athlete_id')::uuid)
      or not exists (
        select 1 from public.team_members m
        where m.team_id = v_round.team_id and m.team_role = 'athlete' and m.profile_id::text = x ->> 'athlete_id'
      )
  ) then
    raise exception 'You can only propose athletes you can assess in this round';
  end if;

  update public.team_proposals p set status = 'replaced', answered_at = now()
  where p.team_id = p_team_id and p.status = 'sent';
  insert into public.team_proposals (round_id, team_id, team_name, sent_by, sent_by_name)
  values (p_round_id, p_team_id, v_team.name, auth.uid(), coalesce(public.member_display_name(auth.uid()), 'Head coach'))
  returning id into v_id;
  insert into public.team_proposal_places (proposal_id, athlete_id, selection)
  select v_id, (x ->> 'athlete_id')::uuid, (x ->> 'selection')::public.team_selection
  from jsonb_array_elements(p_places) x;
  return v_id;
end;
$$;
revoke execute on function public.propose_team(uuid, uuid, jsonb) from public, anon;
grant execute on function public.propose_team(uuid, uuid, jsonb) to authenticated;

-- Takes the athletes who missed out from a squad and its teams, all or none,
-- and answers the head coach's proposal if there was one. Their rounds keep
-- them (above), and they stay members of the club.
create or replace function public.admin_cut_squad(p_squad_id uuid, p_leaving uuid[], p_proposal_id uuid default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_squad public.teams;
  v_leaving uuid[] := coalesce((select array_agg(distinct x) from unnest(p_leaving) x), '{}');
  v_differs boolean := false;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change who is in a squad';
  end if;
  select * into v_squad from public.teams t where t.id = p_squad_id for update;
  if v_squad.id is null or v_squad.kind <> 'squad' or v_squad.archived then
    raise exception 'Squad not found';
  end if;
  if auth.uid() = any (v_leaving) then
    raise exception 'Another admin needs to change your own place in a squad' using errcode = '42501';
  end if;
  if cardinality(v_leaving) = 0 and p_proposal_id is null then
    raise exception 'Choose who isn’t staying';
  end if;
  if (select count(*) from public.team_members m
      where m.team_id = p_squad_id and m.team_role = 'athlete' and m.temporary_place_id is null
        and m.profile_id = any (v_leaving)) <> cardinality(v_leaving) then
    raise exception 'Someone you chose has already left the squad. Open it again.';
  end if;
  if p_proposal_id is not null then
    perform 1 from public.team_proposals p
    where p.id = p_proposal_id and p.team_id = p_squad_id and p.status = 'sent' for update;
    if not found then
      raise exception 'What the head coach proposed was changed or taken back. Open the squad again.';
    end if;
    -- Changed when someone proposed to stay leaves, or someone left out stays.
    -- The head coach's own child isn't theirs to propose, so doesn't count.
    v_differs := exists (
      select 1
      from public.team_members m
      join public.team_proposals p on p.id = p_proposal_id
      where m.team_id = p_squad_id and m.team_role = 'athlete' and m.temporary_place_id is null
        and m.profile_id is distinct from p.sent_by
        and not exists (
          select 1 from public.guardianships g where g.guardian_id = p.sent_by and g.athlete_id = m.profile_id
        )
        and (m.profile_id = any (v_leaving)) = exists (
          select 1 from public.team_proposal_places x where x.proposal_id = p.id and x.athlete_id = m.profile_id
        )
    );
  end if;

  delete from public.team_captains c
  using public.teams t
  where t.id = c.team_id and (t.id = p_squad_id or t.squad_id = p_squad_id) and c.profile_id = any (v_leaving);
  delete from public.team_members m
  using public.teams t
  where t.id = m.team_id and (t.id = p_squad_id or t.squad_id = p_squad_id)
    and m.team_role = 'athlete' and m.temporary_place_id is null and m.profile_id = any (v_leaving);

  if p_proposal_id is not null then
    update public.team_proposals p
    set status = 'confirmed', answered_by = auth.uid(),
      answered_by_name = public.member_display_name(auth.uid()), answered_at = now(), changed = v_differs
    where p.id = p_proposal_id;
  end if;
  return cardinality(v_leaving);
end;
$$;
revoke execute on function public.admin_cut_squad(uuid, uuid[], uuid) from public, anon;
grant execute on function public.admin_cut_squad(uuid, uuid[], uuid) to authenticated;

create or replace function public.my_selection_todos()
 RETURNS TABLE(kind text, round_id uuid, round_name text, milestone_id uuid, title text, due_on date, athletes integer, for_admin boolean, team_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
  with rounds as (
    select r.id, r.name, r.starts_on, r.ends_on, r.team_id,
      public.on_selection_panel(r.id) as on_panel,
      (public.is_admin() and public.selection_assessments_on()) as is_admin
    from public.selection_rounds r
    where r.closed_at is null
  )
  select 'date', r.id, r.name, m.id, m.title, m.due_on, null::int, not r.on_panel, null::uuid
  from rounds r
  join public.selection_round_milestones m on m.round_id = r.id
  where (r.on_panel or r.is_admin)
    and m.removed_at is null and m.done_at is null
    and m.due_on <= public.club_today() + 7
  union all
  select 'thin', r.id, r.name, null::uuid, null::text, r.ends_on, t.athletes, false, null::uuid
  from rounds r
  cross join lateral (
    select count(*)::int as athletes
    from public.selection_round_people(r.id) a
    where a.left_on is null and public.can_assess_athlete(r.id, a.profile_id)
      and not exists (
        select 1 from public.assessment_observations o
        where o.round_id = r.id and o.athlete_id = a.profile_id
      )
  ) t
  where r.on_panel
    and public.club_today() between greatest(r.starts_on, r.ends_on - 14) and r.ends_on
    and t.athletes > 0
  union all
  select 'summaries', r.id, r.name, null::uuid, null::text, r.ends_on, u.athletes, false, null::uuid
  from rounds r
  cross join lateral (
    select count(*)::int as athletes
    from public.selection_round_people(r.id) a
    where public.can_assess_athlete(r.id, a.profile_id)
      -- Someone who left is asked about only if they were written about.
      and (a.left_on is null or exists (
        select 1 from public.assessment_observations o
        where o.round_id = r.id and o.athlete_id = a.profile_id
      ))
      and not exists (
        select 1 from public.assessment_summaries s
        where s.round_id = r.id and s.athlete_id = a.profile_id
          and s.author_id = auth.uid() and s.signed_at is not null
      )
  ) u
  where r.on_panel
    and public.club_today() >= r.ends_on - 7
    and u.athletes > 0
  union all
  -- A team, or a squad after its cut, that a head coach proposed, waiting for an admin.
  select case when t.kind = 'squad' then 'proposal_cut' else 'proposal' end, p.round_id, r.name, p.id, coalesce(t.name, p.team_name),
    (p.sent_at at time zone public.club_timezone())::date, null::int, true, p.team_id
  from public.team_proposals p
  join public.selection_rounds r on r.id = p.round_id
  join public.teams t on t.id = p.team_id
  where p.status = 'sent' and not t.archived
    and public.is_admin() and public.selection_assessments_on()
  union all
  -- One an admin sent back, until its head coach sends that team again.
  select 'proposal_back', p.round_id, r.name, p.id, coalesce(t.name, p.team_name),
    (p.answered_at at time zone public.club_timezone())::date, null::int, false, p.team_id
  from public.team_proposals p
  join rounds r on r.id = p.round_id
  join public.teams t on t.id = p.team_id
  where p.status = 'sent_back' and not t.archived and p.sent_by = auth.uid()
    and public.leads_selection_round(p.round_id)
    and not exists (
      select 1 from public.team_proposals n where n.team_id = p.team_id and n.sent_at > p.sent_at
    )
  order by 6, 3;
$$;
revoke execute on function public.my_selection_todos() from public, anon;
grant execute on function public.my_selection_todos() to authenticated;

create or replace function public.member_todos(p_profile_id uuid, p_now timestamptz default now())
returns table (todo_key text, title text, detail text, href text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_old_claims text;
  v_old_sub text;
  r record;
begin
  return query select * from public.member_todos_before_team_proposals(p_profile_id, p_now);

  v_old_claims := current_setting('request.jwt.claims', true);
  v_old_sub := current_setting('request.jwt.claim.sub', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_profile_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_profile_id::text, true);

  if public.is_approved() then
    for r in select * from public.my_selection_todos() t where t.kind in ('proposal', 'proposal_cut', 'proposal_back') loop
      if r.kind = 'proposal' then
        todo_key := 'team-proposal:' || r.milestone_id;
        title := 'Check a proposed team: ' || r.title;
        detail := 'The head coach sent it. It goes live when you confirm it';
        href := '/admin/team/' || r.team_id;
      elsif r.kind = 'proposal_cut' then
        todo_key := 'squad-proposal:' || r.milestone_id;
        title := 'Check who stays in ' || r.title;
        detail := 'The head coach sent it. Nobody leaves until you confirm it';
        href := '/admin/cut/' || r.team_id;
      else
        todo_key := 'team-proposal-back:' || r.milestone_id;
        title := 'What you proposed came back: ' || r.title;
        detail := 'Talk to the admin, then send it again';
        href := '/assessments/propose?round=' || r.round_id || '&team=' || r.team_id;
      end if;
      return next;
    end loop;
  end if;

  perform set_config('request.jwt.claims', coalesce(v_old_claims, ''), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_old_sub, ''), true);
end;
$$;
revoke execute on function public.member_todos(uuid, timestamptz) from public, anon, authenticated;

commit;
