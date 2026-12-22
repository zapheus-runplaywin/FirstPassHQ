-- Set up your club ticks the season's start once an admin has chosen it
-- (Matt, 22 December 2026). Every club starts on May, so the month alone
-- can't say whether anyone chose it. Additive: one empty column, one new
-- function, and saving the month now also notes when. Older versions of the
-- app keep working.

alter table public.club_settings
  add column if not exists season_start_chosen_at timestamptz;

-- Whether an admin has chosen the month. A month other than May was chosen,
-- even if it was saved before this column was here.
create or replace function public.club_season_start_chosen()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s.season_start_chosen_at is not null or s.season_start_month <> 5
     from public.club_settings s where s.id),
    false);
$$;

revoke execute on function public.club_season_start_chosen() from public, anon;
grant execute on function public.club_season_start_chosen() to authenticated;

-- As in 20261222200000_report_gaps.sql, plus when it was chosen. It no longer
-- touches updated_at, which says the club's features have been looked at.
create or replace function public.admin_set_season_start_month(p_month integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change club settings';
  end if;
  if p_month is null or p_month not between 1 and 12 then
    raise exception 'Choose the month the season starts';
  end if;
  update public.club_settings
  set season_start_month = p_month, season_start_chosen_at = now()
  where id;
  return p_month;
end;
$$;

revoke execute on function public.admin_set_season_start_month(integer) from public, anon;
grant execute on function public.admin_set_season_start_month(integer) to authenticated;
