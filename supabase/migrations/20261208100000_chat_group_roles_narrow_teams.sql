-- Chat groups: in an admin's group, squad and team roles (coaches, managers,
-- physios, athletes, guardians) narrow the squads and teams chosen, instead
-- of adding every one of them across the club (Matt, 8 December 2026: "When adding a group for coaches and managers
-- with admin and also adding a team filter, only the team filter seemed to
-- work and I got all athletes in the group too").
--
-- Before this, Club roles, posts, squads and teams all added together
-- (20261125200000), so Admins, Coaches and Managers with OpenA chosen took in
-- every coach and manager in the club, every admin, and everyone in OpenA,
-- athletes included. Now, while any squad or team is chosen:
--
-- - Coaches, Managers, Physios, Athletes and Guardians (squad and team
--   roles) mean those in the chosen squads and teams: guardians are the
--   verified parents and guardians of their athletes. Roles chosen under
--   "Only these roles in them" by apps not yet updated count the same way.
-- - Admins, Committee and Statisticians (club roles) and club posts still
--   mean the whole club's (Matt, 8 December 2026: "Admin, committee and the
--   titled roles sit outside teams and squads. Across club.").
-- - With no squad or team role chosen, the chosen squads and teams still take
--   in everyone placed in them, as before.
--
-- Coaches can be narrowed to head coaches or assistant coaches (Matt, 8
-- December 2026: "We should be able to filter coaches further into head and
-- assistant coaches. Ie create a group for head coaches with admin."):
-- chat_groups.coach_titles, empty for every coach. With squads or teams
-- chosen, it's the coaches with that title in them; with none, everyone who
-- holds that title in a current squad or team. New admin_chat_group_preview
-- and admin_save_chat_group take it; the old ones still work for apps not yet
-- updated and leave it as it is. admin_chat_groups returns it too (dropped
-- and made again because its columns change; it holds no data).
--
-- With no squad or team chosen nothing changes, except that coaches and
-- managers chosen across the club now count only while they hold a current
-- check and aren't stood down, as in every other group (MSG-7). Who is in a group is worked
-- out each time from what was chosen, so groups saved before follow the new
-- rule at once. No rows are changed or deleted (the new column starts empty
-- for every group): posts already sent stay with whoever got them.

begin;

alter table public.chat_groups
  add column if not exists coach_titles text[] not null default '{}';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'chat_groups_coach_titles_known'
  ) then
    alter table public.chat_groups add constraint chat_groups_coach_titles_known
      check (coach_titles <@ array['head_coach', 'assistant_coach']);
  end if;
end;
$$;

create or replace function public.chat_group_people(p_group public.chat_groups)
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select distinct x.id
  from (
    -- Coaches of the squad or team, in every automatic team group.
    select tm.profile_id as id
    from public.team_members tm
    where p_group.kind in ('team_staff', 'team_captains', 'team_physio')
      and tm.team_id = p_group.team_id and tm.team_role = 'coach'
      and public.chat_staff_ok(tm.profile_id)
    union all
    -- A whole squad or team group, while an admin has it turned on
    -- (20261205100000): its athletes, coaches, managers and physios.
    select tm.profile_id
    from public.team_members tm
    where p_group.kind = 'team_all' and p_group.turned_on_at is not null
      and tm.team_id = p_group.team_id
      and (
        tm.team_role = 'athlete'
        -- Physios too, here only while they could work with children, since
        -- under 18s are in it (in the staff physio group there are none).
        or (tm.team_role in ('coach', 'manager', 'physio') and public.chat_staff_ok(tm.profile_id))
      )
    union all
    -- And, when the admin includes them, the verified parents and guardians
    -- of its athletes under 18, who read but don't post (chat_can_post).
    -- Parents of an athlete with no account are always in, acting for them.
    select gs.guardian_id
    from public.team_members tm
    join public.profiles c on c.id = tm.profile_id
    join public.guardianships gs on gs.athlete_id = c.id
    join public.profiles gp on gp.id = gs.guardian_id
    where p_group.kind = 'team_all' and p_group.turned_on_at is not null
      and tm.team_id = p_group.team_id and tm.team_role = 'athlete'
      and (
        (p_group.include_guardians and public.is_minor(c.date_of_birth, c.under_17))
        or c.no_sign_in
      )
      and gp.verified_at is not null
      and 'guardian' = any (public.roles_of(gp.role, gp.extra_roles))
    union all
    -- Its managers.
    select tm.profile_id
    from public.team_members tm
    where p_group.kind = 'team_staff'
      and tm.team_id = p_group.team_id and tm.team_role = 'manager'
      and public.chat_staff_ok(tm.profile_id)
    union all
    -- A team's captains and vice captains, while athletes in it.
    select tc.profile_id
    from public.team_captains tc
    join public.team_members tm
      on tm.team_id = tc.team_id and tm.profile_id = tc.profile_id and tm.team_role = 'athlete'
    where p_group.kind = 'team_captains' and tc.team_id = p_group.team_id
    union all
    -- Its physios, and every Head Physio.
    select tm.profile_id
    from public.team_members tm
    join public.profiles p on p.id = tm.profile_id and p.stood_down_at is null
    where p_group.kind = 'team_physio'
      and tm.team_id = p_group.team_id and tm.team_role = 'physio'
    union all
    select p.id
    from public.profiles p
    where p_group.kind = 'team_physio' and p.head_physio and p.stood_down_at is null
      and 'physio' = any (public.roles_of(p.role, p.extra_roles))
    union all
    -- Everyone managing a current squad or team.
    select tm.profile_id
    from public.team_members tm
    join public.teams t on t.id = tm.team_id and not t.archived
    where p_group.kind = 'managers' and tm.team_role = 'manager'
      and public.chat_staff_ok(tm.profile_id)
    union all
    -- An admin's group: roles across the club. Groups saved before
    -- 20261125200000 keep their roles there when no squads or teams are chosen.
    -- With squads or teams chosen, coaches, managers, physios, athletes and
    -- guardians are only those in them (below); admins, committee and
    -- statisticians stay club-wide (20261208100000).
    select p.id
    from public.profiles p
    where p_group.kind = 'custom'
      and public.roles_of(p.role, p.extra_roles) && (
        case
          when cardinality(p_group.team_ids) = 0 then array(
            select r from unnest(coalesce(p_group.club_roles, '{}') || p_group.roles) r
            -- Head or assistant coaches only: in the branch below.
            where not (r::text = 'coach' and cardinality(coalesce(p_group.coach_titles, '{}')) > 0)
          )
          else array(
            select r from unnest(coalesce(p_group.club_roles, '{}')) r
            where r::text not in ('coach', 'manager', 'physio', 'athlete', 'guardian')
          )
        end
      )
      and p.stood_down_at is null
      -- Coaches and managers only while they could work with children, as in
      -- every other group (MSG-7; before 20261208100000 a coach whose check
      -- had lapsed was still in a group of the club's coaches).
      and (
        not (public.roles_of(p.role, p.extra_roles) && array['coach', 'manager']::public.app_role[])
        or public.chat_staff_ok(p.id)
      )
    union all
    -- An admin's group: whoever is in the posts chosen now. The holders who
    -- can act, or the admins acting while none can (20261124200000).
    select h.profile_id
    from public.safeguarding_post_holders h
    where p_group.kind = 'custom'
      and h.post = any (coalesce(p_group.posts, '{}'))
      and public.in_safeguarding_post(h.post, h.profile_id)
    union all
    select p.id
    from public.profiles p
    cross join unnest(coalesce(p_group.posts, '{}')) x(post)
    where p_group.kind = 'custom'
      and x.post in ('child_safety_officer', 'complaints_manager', 'wwc_officer')
      and 'admin' = any (public.roles_of(p.role, p.extra_roles))
      and public.acting_in_safeguarding_post(x.post, p.id)
    union all
    -- The Head Physio.
    select p.id
    from public.profiles p
    where p_group.kind = 'custom'
      and 'head_physio' = any (coalesce(p_group.posts, '{}'))
      and p.head_physio and p.stood_down_at is null
      and 'physio' = any (public.roles_of(p.role, p.extra_roles))
    union all
    -- An admin's group: everyone in the squads or teams chosen, or only the
    -- roles chosen in them. A placement as a guardian doesn't count, as for
    -- squad and team messages.
    select tm.profile_id
    from public.team_members tm
    join public.teams t on t.id = tm.team_id and not t.archived
    where p_group.kind = 'custom'
      and tm.team_id = any (p_group.team_ids)
      and tm.team_role::text <> 'guardian'
      -- The roles chosen in them, under either heading; none for everyone.
      and (
        not ((p_group.roles || coalesce(p_group.club_roles, '{}'))
          && array['coach', 'manager', 'physio', 'athlete', 'guardian']::public.app_role[])
        or tm.team_role::text = any (
          (p_group.roles || coalesce(p_group.club_roles, '{}'))::text[]
        )
      )
      -- Head or assistant coaches only, when chosen.
      and (
        tm.team_role <> 'coach'
        or cardinality(coalesce(p_group.coach_titles, '{}')) = 0
        or tm.coach_title::text = any (p_group.coach_titles)
      )
      and (tm.team_role not in ('coach', 'manager') or public.chat_staff_ok(tm.profile_id))
    union all
    -- An admin's group of head or assistant coaches with no squad or team
    -- chosen: whoever holds that title in a current squad or team.
    select tm.profile_id
    from public.team_members tm
    join public.teams t on t.id = tm.team_id and not t.archived
    where p_group.kind = 'custom'
      and cardinality(p_group.team_ids) = 0
      and 'coach' = any (p_group.roles || coalesce(p_group.club_roles, '{}'))
      and tm.team_role = 'coach'
      and tm.coach_title::text = any (coalesce(p_group.coach_titles, '{}'))
      and public.chat_staff_ok(tm.profile_id)
    union all
    -- An admin's group with Guardians and squads or teams chosen: the
    -- verified parents and guardians of the athletes in them (20261208100000).
    select gs.guardian_id
    from public.team_members tm
    join public.teams t on t.id = tm.team_id and not t.archived
    join public.guardianships gs on gs.athlete_id = tm.profile_id
    join public.profiles gp on gp.id = gs.guardian_id
    where p_group.kind = 'custom'
      and tm.team_id = any (p_group.team_ids)
      and tm.team_role = 'athlete'
      and 'guardian' = any (p_group.roles || coalesce(p_group.club_roles, '{}'))
      and gp.verified_at is not null
      and 'guardian' = any (public.roles_of(gp.role, gp.extra_roles))
    union all
    -- An admin's group: the people named.
    select unnest(p_group.people)
    where p_group.kind = 'custom'
  ) x
  join public.profiles p on p.id = x.id
  where p.status = 'approved'
    -- Guests, temporary helpers and Studio on its own never get messages.
    and not (public.roles_of(p.role, p.extra_roles) <@ array['guest', 'volunteer', 'studio']::public.app_role[])
    -- A member under 18 with no verified parent or guardian stays in their
    -- groups, but the groups are hidden from them until one is linked
    -- (chat_minor_unguarded); the parent then gets copies of what was posted.
    -- An automatic team group only while its squad or team is current.
    and (
      p_group.team_id is null
      or exists (select 1 from public.teams t where t.id = p_group.team_id and not t.archived)
    )
    -- Coaches and captains: teams only (captains are chosen per team).
    and (
      p_group.kind <> 'team_captains'
      or exists (select 1 from public.teams t where t.id = p_group.team_id and t.kind = 'team')
    );
$function$;

revoke execute on function public.chat_group_people(public.chat_groups) from public, anon, authenticated;

-- Checks an admin's full choice, head and assistant coaches included. Titles
-- only mean something with Coaches chosen.
create or replace function public.chat_group_draft(
  p_name text,
  p_roles public.app_role[],
  p_team_ids uuid[],
  p_people uuid[],
  p_club_roles public.app_role[],
  p_posts text[],
  p_coach_titles text[]
)
returns public.chat_groups
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_group public.chat_groups;
begin
  v_group := public.chat_group_draft(p_name, p_roles, p_team_ids, p_people, p_club_roles, p_posts);
  if not coalesce(p_coach_titles, '{}') <@ array['head_coach', 'assistant_coach'] then
    raise exception 'Choose head coaches or assistant coaches';
  end if;
  v_group.coach_titles := case
    when 'coach' = any (v_group.roles || v_group.club_roles)
      then array(select distinct t from unnest(coalesce(p_coach_titles, '{}')) t order by t)
    else '{}'
  end;
  return v_group;
end;
$$;

revoke execute on function public.chat_group_draft(text, public.app_role[], uuid[], uuid[], public.app_role[], text[], text[]) from public, anon, authenticated;

create or replace function public.admin_chat_group_preview(
  p_roles public.app_role[],
  p_team_ids uuid[],
  p_people uuid[],
  p_club_roles public.app_role[],
  p_posts text[],
  p_coach_titles text[]
)
returns table (member_count int, under_18_count int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_group public.chat_groups;
begin
  if not public.is_admin() then
    raise exception 'Only admins can set up chat groups';
  end if;
  v_group := public.chat_group_draft('Preview', p_roles, p_team_ids, p_people, p_club_roles, p_posts, p_coach_titles);
  return query
  select count(*)::int, count(*) filter (where public.chat_member_is_minor(x))::int
  from public.chat_group_people(v_group) x;
end;
$$;

revoke execute on function public.admin_chat_group_preview(public.app_role[], uuid[], uuid[], public.app_role[], text[], text[]) from public, anon;
grant execute on function public.admin_chat_group_preview(public.app_role[], uuid[], uuid[], public.app_role[], text[], text[]) to authenticated;

-- Saves through the existing save, then sets the coach titles, in the same
-- transaction, so every check stays in one place.
create or replace function public.admin_save_chat_group(
  p_id uuid,
  p_name text,
  p_roles public.app_role[],
  p_team_ids uuid[],
  p_people uuid[],
  p_club_roles public.app_role[],
  p_posts text[],
  p_coach_titles text[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group public.chat_groups;
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can set up chat groups';
  end if;
  v_group := public.chat_group_draft(p_name, p_roles, p_team_ids, p_people, p_club_roles, p_posts, p_coach_titles);
  v_id := public.admin_save_chat_group(p_id, p_name, p_roles, p_team_ids, p_people, p_club_roles, p_posts);
  update public.chat_groups
  set coach_titles = v_group.coach_titles
  where id = v_id and kind = 'custom';
  return v_id;
end;
$$;

revoke execute on function public.admin_save_chat_group(uuid, text, public.app_role[], uuid[], uuid[], public.app_role[], text[], text[]) from public, anon;
grant execute on function public.admin_save_chat_group(uuid, text, public.app_role[], uuid[], uuid[], public.app_role[], text[], text[]) to authenticated;

-- Admins' groups, now with coach titles. Its columns change, so it's made
-- again; it holds no data.
drop function if exists public.admin_chat_groups();

create function public.admin_chat_groups()
returns table (
  id uuid,
  name text,
  roles public.app_role[],
  team_ids uuid[],
  people uuid[],
  member_count int,
  under_18_count int,
  post_count int,
  created_by_name text,
  created_at timestamptz,
  closed_at timestamptz,
  club_roles public.app_role[],
  posts text[],
  coach_titles text[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.name, g.roles, g.team_ids, g.people,
    (select count(*)::int from public.chat_group_people(g) x),
    (select count(*)::int from public.chat_group_people(g) x where public.chat_member_is_minor(x)),
    (select count(*)::int from public.messages m where m.chat_group_id = g.id),
    g.created_by_name, g.created_at, g.closed_at, g.club_roles, g.posts, g.coach_titles
  from public.chat_groups g
  where g.kind = 'custom' and public.is_admin()
  order by g.closed_at is not null, lower(g.name);
$$;

revoke execute on function public.admin_chat_groups() from public, anon;
grant execute on function public.admin_chat_groups() to authenticated;

commit;
