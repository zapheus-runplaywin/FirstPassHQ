-- Nobody changes their own athlete record in a squad or team with the powers
-- of another role (docs/specs/roles-and-access.md, ACC-19; Matt, 19 December
-- 2026: "An admin shouldn't be able to update things for themselves within
-- team they are an athlete in. For instance I'm in OpenA, so shouldn't be able
-- to edit absences for myself").
--
-- An admin who is also an athlete (Club options > Admins can also be
-- athletes) could mark their own attendance, place themselves in a squad or
-- team or change their selection there, make themselves captain, bring
-- themselves in for a tour or a game, and approve their own milestones. Each
-- now goes to someone else. Injuries, community hours, assessments, KPIs and
-- fitness results already refused a member acting on themselves.
--
-- 1. save_attendance() leaves out the caller's own mark: what was there stays
--    (or it stays not marked) and another coach, manager or admin marks
--    them. Left out rather than refused, so a register from an app that
--    still shows the caller's own buttons saves everyone else.
-- 2. admin_save_member(), admin_set_team_members() and admin_place_members()
--    refuse a save that changes the caller's own places as an athlete (which
--    squads and teams, their selection, a temporary place). A save that sends
--    them back unchanged, as the app does, goes through. Places as a coach,
--    manager or physio are not athlete records and are unchanged.
-- 3. set_group_captains() and admin_set_club_captains() refuse a save that
--    makes the caller a captain or vice captain, or takes it away.
-- 4. bring_in_for_tour(), take_off_tour(), set_not_touring(),
--    set_tour_elevated(), bring_in_for_game() and admin_set_play_up_played()
--    refuse the caller acting on themselves.
-- 5. admin_save_milestone() and admin_set_milestone_details() refuse the
--    caller's own milestones; taking one's own milestone down still works.
--    admin_set_award_nominee_removed() refuses the caller's own place on a
--    shortlist.
--
-- Each function keeps its name and arguments: the old body is renamed
-- *_before_own_record (callable only from here) and a new function with the
-- same signature checks, then calls it. Additive: functions only, no table
-- or row changes. Safe to run again.

begin;

-- ---------------------------------------------------------------------------
-- The caller's own athlete record in squads and teams, to compare before and
-- after a save: their athlete places with selection and any temporary place,
-- their squad and team captaincies, and their club captaincies.
-- ---------------------------------------------------------------------------
create or replace function public.own_team_record()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'places', coalesce((
      select jsonb_agg(jsonb_build_array(m.team_id, m.selection, m.temporary_place_id)
        order by m.team_id)
      from public.team_members m
      where m.profile_id = auth.uid() and m.team_role = 'athlete'
    ), '[]'::jsonb),
    'captains', coalesce((
      select jsonb_agg(jsonb_build_array(c.team_id, c.captain_role) order by c.team_id, c.captain_role)
      from public.team_captains c
      where c.profile_id = auth.uid()
    ), '[]'::jsonb),
    'club_captains', coalesce((
      select jsonb_agg(c.season order by c.season)
      from public.club_captains c
      where c.profile_id = auth.uid()
    ), '[]'::jsonb)
  );
$$;
revoke execute on function public.own_team_record() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Rename each function's current body out of the way, once.
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regprocedure('public.save_attendance_before_own_record(uuid, uuid, text, timestamptz, jsonb)') is null then
    alter function public.save_attendance(uuid, uuid, text, timestamptz, jsonb) rename to save_attendance_before_own_record;
  end if;
end;
$$;
revoke execute on function public.save_attendance_before_own_record(uuid, uuid, text, timestamptz, jsonb) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.admin_save_member_before_own_record(uuid, public.app_role, public.member_status, jsonb, boolean, uuid[], public.rejection_reason, public.app_role[], text)') is null then
    alter function public.admin_save_member(uuid, public.app_role, public.member_status, jsonb, boolean, uuid[], public.rejection_reason, public.app_role[], text) rename to admin_save_member_before_own_record;
  end if;
end;
$$;
revoke execute on function public.admin_save_member_before_own_record(uuid, public.app_role, public.member_status, jsonb, boolean, uuid[], public.rejection_reason, public.app_role[], text) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.admin_set_team_members_before_own_record(uuid, jsonb)') is null then
    alter function public.admin_set_team_members(uuid, jsonb) rename to admin_set_team_members_before_own_record;
  end if;
end;
$$;
revoke execute on function public.admin_set_team_members_before_own_record(uuid, jsonb) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.admin_place_members_before_own_record(uuid, uuid[])') is null then
    alter function public.admin_place_members(uuid, uuid[]) rename to admin_place_members_before_own_record;
  end if;
end;
$$;
revoke execute on function public.admin_place_members_before_own_record(uuid, uuid[]) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.set_group_captains_before_own_record(uuid, uuid, uuid[])') is null then
    alter function public.set_group_captains(uuid, uuid, uuid[]) rename to set_group_captains_before_own_record;
  end if;
end;
$$;
revoke execute on function public.set_group_captains_before_own_record(uuid, uuid, uuid[]) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.set_group_captains_before_own_record(uuid, uuid[], uuid[])') is null then
    alter function public.set_group_captains(uuid, uuid[], uuid[]) rename to set_group_captains_before_own_record;
  end if;
end;
$$;
revoke execute on function public.set_group_captains_before_own_record(uuid, uuid[], uuid[]) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.admin_set_club_captains_before_own_record(integer, uuid[])') is null then
    alter function public.admin_set_club_captains(integer, uuid[]) rename to admin_set_club_captains_before_own_record;
  end if;
end;
$$;
revoke execute on function public.admin_set_club_captains_before_own_record(integer, uuid[]) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.bring_in_for_tour_before_own_record(uuid, uuid, uuid)') is null then
    alter function public.bring_in_for_tour(uuid, uuid, uuid) rename to bring_in_for_tour_before_own_record;
  end if;
end;
$$;
revoke execute on function public.bring_in_for_tour_before_own_record(uuid, uuid, uuid) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.take_off_tour_before_own_record(uuid, uuid, uuid)') is null then
    alter function public.take_off_tour(uuid, uuid, uuid) rename to take_off_tour_before_own_record;
  end if;
end;
$$;
revoke execute on function public.take_off_tour_before_own_record(uuid, uuid, uuid) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.set_not_touring_before_own_record(uuid, uuid, uuid, boolean)') is null then
    alter function public.set_not_touring(uuid, uuid, uuid, boolean) rename to set_not_touring_before_own_record;
  end if;
end;
$$;
revoke execute on function public.set_not_touring_before_own_record(uuid, uuid, uuid, boolean) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.set_tour_elevated_before_own_record(uuid, uuid, uuid, boolean)') is null then
    alter function public.set_tour_elevated(uuid, uuid, uuid, boolean) rename to set_tour_elevated_before_own_record;
  end if;
end;
$$;
revoke execute on function public.set_tour_elevated_before_own_record(uuid, uuid, uuid, boolean) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.bring_in_for_game_before_own_record(uuid, uuid)') is null then
    alter function public.bring_in_for_game(uuid, uuid) rename to bring_in_for_game_before_own_record;
  end if;
end;
$$;
revoke execute on function public.bring_in_for_game_before_own_record(uuid, uuid) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.admin_set_play_up_played_before_own_record(uuid, boolean)') is null then
    alter function public.admin_set_play_up_played(uuid, boolean) rename to admin_set_play_up_played_before_own_record;
  end if;
end;
$$;
revoke execute on function public.admin_set_play_up_played_before_own_record(uuid, boolean) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.admin_save_milestone_before_own_record(uuid, text, integer, uuid, text, text, date, boolean)') is null then
    alter function public.admin_save_milestone(uuid, text, integer, uuid, text, text, date, boolean) rename to admin_save_milestone_before_own_record;
  end if;
end;
$$;
revoke execute on function public.admin_save_milestone_before_own_record(uuid, text, integer, uuid, text, text, date, boolean) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.admin_set_milestone_details_before_own_record(uuid, integer, integer)') is null then
    alter function public.admin_set_milestone_details(uuid, integer, integer) rename to admin_set_milestone_details_before_own_record;
  end if;
end;
$$;
revoke execute on function public.admin_set_milestone_details_before_own_record(uuid, integer, integer) from public, anon, authenticated;

do $$
begin
  if to_regprocedure('public.admin_set_award_nominee_removed_before_own_record(uuid, uuid, uuid, boolean)') is null then
    alter function public.admin_set_award_nominee_removed(uuid, uuid, uuid, boolean) rename to admin_set_award_nominee_removed_before_own_record;
  end if;
end;
$$;
revoke execute on function public.admin_set_award_nominee_removed_before_own_record(uuid, uuid, uuid, boolean) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. Attendance: the caller's own mark is left out.
-- ---------------------------------------------------------------------------
create or replace function public.save_attendance(
  p_session_id uuid, p_team_id uuid, p_name text, p_held_at timestamptz, p_marks jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_marks jsonb := p_marks;
begin
  if jsonb_typeof(p_marks) = 'array' then
    select coalesce(jsonb_agg(m), '[]'::jsonb) into v_marks
    from jsonb_array_elements(p_marks) as m
    where (m ->> 'profile_id') is distinct from auth.uid()::text;
  end if;
  return public.save_attendance_before_own_record(p_session_id, p_team_id, p_name, p_held_at, v_marks);
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Places in squads and teams.
-- ---------------------------------------------------------------------------
create or replace function public.admin_save_member(
  p_profile_id uuid,
  p_role public.app_role,
  p_status public.member_status,
  p_teams jsonb default '[]'::jsonb,
  p_under_17 boolean default false,
  p_guardian_ids uuid[] default '{}'::uuid[],
  p_rejection_reason public.rejection_reason default null,
  p_extra_roles public.app_role[] default '{}'::public.app_role[],
  p_guardian_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before jsonb := public.own_team_record();
begin
  perform public.admin_save_member_before_own_record(
    p_profile_id, p_role, p_status, p_teams, p_under_17, p_guardian_ids,
    p_rejection_reason, p_extra_roles, p_guardian_reason
  );
  if public.own_team_record() is distinct from v_before then
    raise exception 'Another admin needs to change your own squads and teams as an athlete'
      using errcode = '42501';
  end if;
end;
$$;

create or replace function public.admin_set_team_members(p_team_id uuid, p_members jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before jsonb := public.own_team_record();
begin
  perform public.admin_set_team_members_before_own_record(p_team_id, p_members);
  if public.own_team_record() is distinct from v_before then
    raise exception 'Another admin needs to change your own place in a team'
      using errcode = '42501';
  end if;
end;
$$;

create or replace function public.admin_place_members(p_squad_id uuid, p_profile_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before jsonb := public.own_team_record();
  v_count int;
begin
  v_count := public.admin_place_members_before_own_record(p_squad_id, p_profile_ids);
  if public.own_team_record() is distinct from v_before then
    raise exception 'Another admin needs to place you in a squad or team'
      using errcode = '42501';
  end if;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Captains.
-- ---------------------------------------------------------------------------
create or replace function public.set_group_captains(p_team_id uuid, p_captain_id uuid, p_vice_captain_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before jsonb := public.own_team_record();
begin
  perform public.set_group_captains_before_own_record(p_team_id, p_captain_id, p_vice_captain_ids);
  if public.own_team_record() is distinct from v_before then
    raise exception 'Another admin or a coach needs to choose you as a captain, or take it away'
      using errcode = '42501';
  end if;
end;
$$;

create or replace function public.set_group_captains(p_team_id uuid, p_captain_ids uuid[], p_vice_captain_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before jsonb := public.own_team_record();
begin
  perform public.set_group_captains_before_own_record(p_team_id, p_captain_ids, p_vice_captain_ids);
  if public.own_team_record() is distinct from v_before then
    raise exception 'Another admin or a coach needs to choose you as a captain, or take it away'
      using errcode = '42501';
  end if;
end;
$$;

create or replace function public.admin_set_club_captains(p_season integer, p_profile_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before jsonb := public.own_team_record();
begin
  perform public.admin_set_club_captains_before_own_record(p_season, p_profile_ids);
  if public.own_team_record() is distinct from v_before then
    raise exception 'Another admin needs to make you a club captain, or take it away'
      using errcode = '42501';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Tours and playing up.
-- ---------------------------------------------------------------------------
create or replace function public.bring_in_for_tour(p_tour_id uuid, p_team_id uuid, p_profile_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_profile_id = auth.uid() then
    raise exception 'Another admin or the head coach needs to bring you in for a tour'
      using errcode = '42501';
  end if;
  return public.bring_in_for_tour_before_own_record(p_tour_id, p_team_id, p_profile_id);
end;
$$;

create or replace function public.take_off_tour(p_tour_id uuid, p_team_id uuid, p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_profile_id = auth.uid() then
    raise exception 'Another admin or the head coach needs to take you off a tour'
      using errcode = '42501';
  end if;
  perform public.take_off_tour_before_own_record(p_tour_id, p_team_id, p_profile_id);
end;
$$;

create or replace function public.set_not_touring(p_tour_id uuid, p_team_id uuid, p_profile_id uuid, p_not_touring boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_profile_id = auth.uid() then
    raise exception 'Another admin or the head coach needs to mark whether you''re touring'
      using errcode = '42501';
  end if;
  perform public.set_not_touring_before_own_record(p_tour_id, p_team_id, p_profile_id, p_not_touring);
end;
$$;

create or replace function public.set_tour_elevated(p_tour_id uuid, p_team_id uuid, p_profile_id uuid, p_elevated boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_profile_id = auth.uid() then
    raise exception 'Another admin or the head coach needs to take you on a tour'
      using errcode = '42501';
  end if;
  perform public.set_tour_elevated_before_own_record(p_tour_id, p_team_id, p_profile_id, p_elevated);
end;
$$;

create or replace function public.bring_in_for_game(p_fixture_id uuid, p_profile_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_profile_id = auth.uid() then
    raise exception 'Another admin or the head coach needs to bring you in for a game'
      using errcode = '42501';
  end if;
  return public.bring_in_for_game_before_own_record(p_fixture_id, p_profile_id);
end;
$$;

create or replace function public.admin_set_play_up_played(p_play_up_id uuid, p_played boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.play_ups where id = p_play_up_id and profile_id = auth.uid()) then
    raise exception 'Another admin needs to record your own games played up'
      using errcode = '42501';
  end if;
  perform public.admin_set_play_up_played_before_own_record(p_play_up_id, p_played);
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Milestones and award shortlists.
-- ---------------------------------------------------------------------------
create or replace function public.admin_save_milestone(
  p_profile_id uuid, p_kind text, p_value integer, p_team_id uuid, p_team_name text,
  p_title text, p_achieved_on date, p_show boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_profile_id = auth.uid() then
    raise exception 'Another admin needs to approve or add your own milestones'
      using errcode = '42501';
  end if;
  return public.admin_save_milestone_before_own_record(
    p_profile_id, p_kind, p_value, p_team_id, p_team_name, p_title, p_achieved_on, p_show
  );
end;
$$;

create or replace function public.admin_set_milestone_details(p_profile_id uuid, p_club_since_year integer, p_games_before_hq integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_profile_id = auth.uid() then
    raise exception 'Another admin needs to change your own milestone details'
      using errcode = '42501';
  end if;
  perform public.admin_set_milestone_details_before_own_record(p_profile_id, p_club_since_year, p_games_before_hq);
end;
$$;

create or replace function public.admin_set_award_nominee_removed(p_award_id uuid, p_team_id uuid, p_nominee uuid, p_removed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_nominee = auth.uid() then
    raise exception 'Another admin needs to change whether you''re on the shortlist'
      using errcode = '42501';
  end if;
  perform public.admin_set_award_nominee_removed_before_own_record(p_award_id, p_team_id, p_nominee, p_removed);
end;
$$;

-- The app's role runs the new functions, as it ran the old ones.
revoke execute on function public.save_attendance(uuid, uuid, text, timestamptz, jsonb) from public, anon;
grant execute on function public.save_attendance(uuid, uuid, text, timestamptz, jsonb) to authenticated;
revoke execute on function public.admin_save_member(uuid, public.app_role, public.member_status, jsonb, boolean, uuid[], public.rejection_reason, public.app_role[], text) from public, anon;
grant execute on function public.admin_save_member(uuid, public.app_role, public.member_status, jsonb, boolean, uuid[], public.rejection_reason, public.app_role[], text) to authenticated;
revoke execute on function public.admin_set_team_members(uuid, jsonb) from public, anon;
grant execute on function public.admin_set_team_members(uuid, jsonb) to authenticated;
revoke execute on function public.admin_place_members(uuid, uuid[]) from public, anon;
grant execute on function public.admin_place_members(uuid, uuid[]) to authenticated;
revoke execute on function public.set_group_captains(uuid, uuid, uuid[]) from public, anon;
grant execute on function public.set_group_captains(uuid, uuid, uuid[]) to authenticated;
revoke execute on function public.set_group_captains(uuid, uuid[], uuid[]) from public, anon;
grant execute on function public.set_group_captains(uuid, uuid[], uuid[]) to authenticated;
revoke execute on function public.admin_set_club_captains(integer, uuid[]) from public, anon;
grant execute on function public.admin_set_club_captains(integer, uuid[]) to authenticated;
revoke execute on function public.bring_in_for_tour(uuid, uuid, uuid) from public, anon;
grant execute on function public.bring_in_for_tour(uuid, uuid, uuid) to authenticated;
revoke execute on function public.take_off_tour(uuid, uuid, uuid) from public, anon;
grant execute on function public.take_off_tour(uuid, uuid, uuid) to authenticated;
revoke execute on function public.set_not_touring(uuid, uuid, uuid, boolean) from public, anon;
grant execute on function public.set_not_touring(uuid, uuid, uuid, boolean) to authenticated;
revoke execute on function public.set_tour_elevated(uuid, uuid, uuid, boolean) from public, anon;
grant execute on function public.set_tour_elevated(uuid, uuid, uuid, boolean) to authenticated;
revoke execute on function public.bring_in_for_game(uuid, uuid) from public, anon;
grant execute on function public.bring_in_for_game(uuid, uuid) to authenticated;
revoke execute on function public.admin_set_play_up_played(uuid, boolean) from public, anon;
grant execute on function public.admin_set_play_up_played(uuid, boolean) to authenticated;
revoke execute on function public.admin_save_milestone(uuid, text, integer, uuid, text, text, date, boolean) from public, anon;
grant execute on function public.admin_save_milestone(uuid, text, integer, uuid, text, text, date, boolean) to authenticated;
revoke execute on function public.admin_set_milestone_details(uuid, integer, integer) from public, anon;
grant execute on function public.admin_set_milestone_details(uuid, integer, integer) to authenticated;
revoke execute on function public.admin_set_award_nominee_removed(uuid, uuid, uuid, boolean) from public, anon;
grant execute on function public.admin_set_award_nominee_removed(uuid, uuid, uuid, boolean) to authenticated;

commit;
