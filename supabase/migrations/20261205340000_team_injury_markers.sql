-- Injured athletes shown to their team's staff (Matt, 5 December 2026: "it
-- would be good to show injured athletes elsewhere if it makes sense ...
-- Just not shown outside the team, committee, admin, physios and child
-- safety officer for under 18", and on the choice card, "Team staff only").
--
-- team_injury_markers(team) gives one marker per athlete of a squad or team
-- (and, for a team picked from a squad, the squad's athletes): Injured while
-- they have an open injury, or Cleared for 14 days after their last one was
-- cleared. No body area, description or anything else from the record: the
-- same fact the attendance registers already show (injured_on).
--
-- Who gets them: the squad's or team's coaches and managers (leads_group, so
-- not while stood down or without a check), the athlete's physios
-- (physio_looks_after), and committee members and admins who see that
-- athlete's injuries (committee_sees_injuries_of, so an under 18's only for
-- those cleared to work with children). Nobody else, and never teammates.
-- For an athlete under 18 it waits for a parent's consent for injuries, as
-- the status beside a name always has, except for admins.
--
-- Additive: one new function. No tables, and no rows are changed.

begin;

create or replace function public.team_injury_markers(p_team_id uuid)
returns table (athlete_id uuid, marker text, since date)
language sql
stable
security definer
set search_path = ''
as $$
  with grp as (
    select t.id, t.squad_id from public.teams t where t.id = p_team_id
  ),
  athletes as (
    select distinct tm.profile_id
    from public.team_members tm, grp
    where tm.team_role = 'athlete'
      and (tm.team_id = grp.id or tm.team_id = grp.squad_id)
  ),
  allowed as (
    select a.profile_id
    from athletes a, grp
    where public.is_approved() and a.profile_id <> auth.uid() and (
      public.leads_group(grp.id)
      or (grp.squad_id is not null and public.leads_group(grp.squad_id))
      or public.physio_looks_after(a.profile_id)
      or public.committee_sees_injuries_of(a.profile_id)
    )
    -- An under 18's marker waits for a parent's consent for injuries, as
    -- their injuries do (CS-11); admins see them anyway, as they do now.
    and (public.has_child_consent(a.profile_id, 'health') or public.has_role('admin'))
  ),
  open_injury as (
    select i.athlete_id, min(i.injured_on) as since
    from public.injuries i
    join allowed a on a.profile_id = i.athlete_id
    where i.status <> 'cleared' and i.athlete_left_at is null
    group by i.athlete_id
  ),
  recently_cleared as (
    select i.athlete_id,
      max((i.cleared_at at time zone public.club_timezone())::date) as since
    from public.injuries i
    join allowed a on a.profile_id = i.athlete_id
    where i.status = 'cleared' and i.athlete_left_at is null
      and (i.cleared_at at time zone public.club_timezone())::date >= public.club_today() - 14
    group by i.athlete_id
  )
  select o.athlete_id, 'injured', o.since from open_injury o
  union all
  select c.athlete_id, 'cleared', c.since from recently_cleared c
  where not exists (select 1 from open_injury o where o.athlete_id = c.athlete_id);
$$;
revoke execute on function public.team_injury_markers(uuid) from public, anon;
grant execute on function public.team_injury_markers(uuid) to authenticated;

commit;
