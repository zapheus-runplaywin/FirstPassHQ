-- Celebration cards on Today (Matt, 23 December 2026: "Add Christmas, new year
-- and birthday tiles"; docs/specs/app-design.md, UI-21).
--
-- A verified parent or guardian's children under 18 whose birthday is today,
-- on the club's day, for the birthday card on the parent's own Today. It gives
-- the first name (or preferred name) only: never the date or the age, and
-- never another family's child. Members work out their own birthday from their
-- own details, so nothing here tells anyone about anybody else. Nobody gets
-- anything until an admin turns on Celebration cards, which starts off.
--
-- Adds one function. No table, column or row changes.

begin;

create or replace function public.my_childrens_birthdays()
returns table (athlete_id uuid, first_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id,
    coalesce(nullif(trim(p.preferred_name), ''), split_part(trim(p.full_name), ' ', 1))
  from public.my_athletes() a
  join public.profiles p on p.id = a.profile_id
  cross join (select public.club_today() as today) d
  where not public.is_agent_session()
    and public.is_approved()
    and public.feature_on_for(auth.uid(), 'celebrations', false)
    and public.is_verified_guardian_of(p.id)
    and p.date_of_birth is not null
    and (
      to_char(p.date_of_birth, 'MM-DD') = to_char(d.today, 'MM-DD')
      -- Born on 29 February: 1 March in years without one, as in the app.
      or (
        to_char(p.date_of_birth, 'MM-DD') = '02-29'
        and to_char(d.today, 'MM-DD') = '03-01'
        and to_char(d.today - 1, 'MM-DD') = '02-28'
      )
    )
  order by p.date_of_birth, p.full_name;
$$;

revoke execute on function public.my_childrens_birthdays() from public, anon;
grant execute on function public.my_childrens_birthdays() to authenticated;

commit;
