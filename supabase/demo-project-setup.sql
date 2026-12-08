-- Gets a brand-new DEMO project ready for supabase/demo-club.sql: the demo
-- club's own free Supabase project, in its own account, after Deploy
-- migrations has given it every migration (docs/environments.md, "The demo
-- club"). The "Reset demo club" workflow runs this before every reset:
--
--   psql -v ON_ERROR_STOP=1 -f supabase/demo-project-setup.sql
--
-- What it does:
--   - when the database already holds supabase/test-data.sql's sample people
--     (approved @example.com profiles), nothing: the reset can go ahead;
--   - otherwise, only when nobody but sample and demo people has ever signed
--     in (a brand-new demo project), it makes an Open Squad for this season
--     if there are no squads at all, and then runs supabase/test-data.sql to
--     fill the club with its sample people and games;
--   - otherwise it stops without changing anything: a database with real
--     accounts and no sample people looks like a real club.
--
-- Run it from the repository's root folder, as the workflow does, so the
-- \i below finds test-data.sql.

\set ON_ERROR_STOP on

select exists (
  select 1 from public.profiles
  where status = 'approved' and email like '%@example.com'
) as has_sample_people \gset

\if :has_sample_people
  \echo 'The sample people are already here, so the project is ready for the demo club.'
\else
  begin;
  do $$
  declare
    v_real int;
  begin
    select count(*) into v_real
    from public.profiles
    where coalesce(email, '') not like '%@example.com'
      and coalesce(email, '') not like '%@demo.firstpass.example';
    if v_real > 0 then
      raise exception 'This database has % real accounts and none of the sample people, so it looks like a real club. The demo club only goes on its own brand-new demo project.', v_real;
    end if;

    -- test-data.sql puts its sample people in this season's squads.
    if not exists (select 1 from public.teams where kind = 'squad' and not archived) then
      insert into public.teams (name, kind, season, sort_order)
      values ('Open Squad', 'squad', extract(year from now())::int, 50);
    end if;
  end;
  $$;
  commit;

  \i supabase/test-data.sql
  \echo 'The new demo project has its sample people.'
\endif
