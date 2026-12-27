-- Before an admin closes a selection round, how many of its athletes the head
-- coach has told nothing yet (Matt, 27 December 2026, item 1 of the
-- selections review). Closing stops feedback and releases, so the app says
-- this first. Two counts and no names: nothing about any one athlete is read.
create or replace function public.admin_selection_round_not_told(p_round_id uuid)
returns table (athletes integer, not_told integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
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
  join public.team_members m on m.team_id = r.team_id and m.team_role = 'athlete'
  where r.id = p_round_id;
end;
$$;
revoke execute on function public.admin_selection_round_not_told(uuid) from public, anon;
grant execute on function public.admin_selection_round_not_told(uuid) to authenticated;
