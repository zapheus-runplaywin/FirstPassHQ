-- The injury report follows the same rules as the injuries themselves (admin
-- reports review, Matt, 22 December 2026).
--
-- It checked only that the reader was an admin, so an admin whose Working
-- With Children Check had been lapsed or missing for 30 days, who can't open
-- an under 18's injury (INJ-9), still read it in the report. Now it lists
-- only the injuries the admin can open. Reading a child's injury in it is
-- logged for their parents, like opening one (CS-14).
--
-- It also says what a committee asks of it: whether the athlete is under 18,
-- a suspected concussion, their current squads and teams, and whether a
-- physio's clearance has been accepted for the record.
--
-- The Under 18s report counted check-in consent as missing even where Daily
-- check-ins is off and parents aren't asked for it (CS-12), so
-- admin_child_consents now says whether it is on for each child.
--
-- No table or row changes. The functions are dropped and created again only
-- because the columns they return change; the old ones keep their names, so
-- earlier versions of the app read them as before.
begin;

drop function if exists public.injury_report(date);

create function public.injury_report(p_since date)
returns table (
  id uuid,
  athlete_name text,
  athlete_email text,
  athlete_left_at timestamptz,
  body_area text,
  injured_on date,
  reported_at timestamptz,
  status public.injury_status,
  restrictions text,
  expected_return date,
  coach_endorsed_by_name text,
  cleared_by_name text,
  cleared_at timestamptz,
  update_count int,
  document_count int,
  under_18 boolean,
  concussion boolean,
  -- The athlete's current squads and teams.
  team_ids uuid[],
  -- For a cleared injury: 'waiting' for the committee to accept a physio's
  -- clearance, 'accepted' by them, or 'automatic' by HQ. Null otherwise.
  acceptance text,
  accepted_by_name text
)
language plpgsql
-- Writes the record views, so not stable.
volatile
security definer
set search_path = ''
as $$
declare
  child uuid;
begin
  if not public.is_admin() then
    return;
  end if;

  -- One view for each child listed, with no single injury named: write_record_access
  -- counts only under 18s, and repeats within 30 minutes once.
  for child in
    select distinct i.athlete_id
    from public.injuries i
    where i.athlete_left_at is null
      and (i.created_at >= p_since or i.status <> 'cleared' or i.cleared_at >= p_since)
      and public.can_view_injury_details(i.athlete_id)
  loop
    perform public.write_record_access(child, 'injury', null);
  end loop;

  return query
  select
    i.id,
    coalesce(nullif(p.full_name, ''), p.email, i.athlete_name),
    coalesce(p.email, i.athlete_email),
    i.athlete_left_at,
    i.body_area, i.injured_on,
    i.created_at, i.status, i.restrictions, i.expected_return,
    -- Names of people who have since left come from the injury's history.
    case when i.status in ('coach_endorsed', 'cleared') then coalesce(
      nullif(e.full_name, ''), e.email,
      (select u.author_name from public.injury_updates u
       where u.injury_id = i.id and u.kind = 'coach_endorsed'
       order by u.created_at desc limit 1)
    ) end,
    case when i.status = 'cleared' then coalesce(
      nullif(c.full_name, ''), c.email,
      (select u.author_name from public.injury_updates u
       where u.injury_id = i.id and u.kind = 'cleared'
       order by u.created_at desc limit 1)
    ) end,
    i.cleared_at,
    (select count(*)::int from public.injury_updates u where u.injury_id = i.id),
    (select count(u.document_path)::int from public.injury_updates u where u.injury_id = i.id),
    public.athlete_is_minor(i.athlete_id),
    i.concussion,
    array(
      select tm.team_id from public.team_members tm
      join public.teams t on t.id = tm.team_id
      where tm.profile_id = i.athlete_id and tm.team_role = 'athlete' and not t.archived
      order by tm.team_id
    ),
    case
      when i.status <> 'cleared' then null
      when i.accepted_automatically then 'automatic'
      when i.committee_accepted_at is not null then 'accepted'
      when public.injury_awaits_acceptance(i) then 'waiting'
    end,
    case when i.status = 'cleared' and not i.accepted_automatically then i.committee_accepted_by_name end
  from public.injuries i
  left join public.profiles p on p.id = i.athlete_id
  left join public.profiles e on e.id = i.coach_endorsed_by
  left join public.profiles c on c.id = i.cleared_by
  where public.can_view_injury_details(i.athlete_id)
    and (i.created_at >= p_since or i.status <> 'cleared' or i.cleared_at >= p_since)
  order by i.created_at desc;
end;
$$;

revoke execute on function public.injury_report(date) from public, anon;
grant execute on function public.injury_report(date) to authenticated;

drop function if exists public.admin_child_consents();

create function public.admin_child_consents()
returns table (athlete_id uuid, data boolean, health boolean, check_ins_on boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins see consents for every athlete';
  end if;
  return query
    select p.id, public.has_child_consent(p.id, 'data'), public.has_child_consent(p.id, 'health'),
      public.feature_on_for(p.id, 'checkIns')
    from public.profiles p
    where public.is_minor(p.date_of_birth, p.under_17);
end;
$$;

revoke execute on function public.admin_child_consents() from public, anon;
grant execute on function public.admin_child_consents() to authenticated;

commit;
