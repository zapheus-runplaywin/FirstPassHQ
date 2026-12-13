-- Grant only what a row rule backs (Matt's decision of 14 December 2026,
-- flaw 2 in docs/architecture/review-2026-12-05.md).
--
-- Every table has two locks. A grant says which kinds of action a role may
-- try at all; a row level security rule then says which rows. On 40 tables
-- signed-in members still held insert, update and delete, and on 8 of them
-- select too, with no rule for that action. With no rule the action finds no
-- rows, so nothing is open today, but row level security was the only lock:
-- one loose rule added later, or row level security switched off on one
-- table, and the grant would open it at once.
--
-- This migration takes those grants away, so each table keeps only the
-- actions a rule decides. What the app, Vantage, Vision, Studio and the
-- edge functions do is unchanged:
--
-- - The app writes directly only to absence_categories, calendars,
--   personal_tasks, teams and team_members (all backed by rules, none
--   touched here) and reads the other tables it reads through their read
--   rules, which keep their select grant.
-- - Everything else goes through security definer functions, which run as
--   their owner and need no grant. The security invoker functions that touch
--   these tables (the to-do builders and push senders) can't be called by
--   members; they run under definer functions or the timed jobs.
-- - No rule on any table reads the 8 tables that lose select.
-- - Edge functions use the service role, which keeps every table.
--
-- It also takes away from signed-out visitors (anon) everything, and from
-- signed-in members truncate, references and trigger, on every table.
-- Projects created before 30 October 2026 may still hold Supabase's old
-- default grants for these; truncate skips row level security altogether.
--
-- A last step revokes any other grant that has no rule behind it, so a
-- project that drifted from the migrations ends up the same; it says what it
-- revoked. supabase/tests/table-grants.sql now fails any grant without a
-- rule.
--
-- Only revokes; no rows are read, changed or deleted. Safe to re-run.

begin;

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

-- No rule lets a member add, change or delete rows in these tables.
revoke insert, update, delete on table
  public.attendance_marks,
  public.attendance_sessions,
  public.award_ballots,
  public.award_candidates,
  public.award_groups,
  public.award_votes,
  public.awards,
  public.check_ins,
  public.child_consents,
  public.club_captains,
  public.club_settings,
  public.concern_events,
  public.concerns,
  public.fixtures,
  public.game_goal_comments,
  public.game_goals,
  public.guardianship_history,
  public.guardianships,
  public.injuries,
  public.injury_document_events,
  public.injury_photo_declarations,
  public.injury_updates,
  public.message_recipients,
  public.messages,
  public.playhq_seasons,
  public.playhq_teams,
  public.policy_acknowledgements,
  public.push_tokens,
  public.safeguarding_settings,
  public.screening_notices,
  public.stand_downs,
  public.team_captains,
  public.team_game_goal_comments,
  public.team_game_goals,
  public.training_certificates,
  public.training_requirement_teams,
  public.training_requirements,
  public.verification_codes,
  public.volunteer_exemptions
from authenticated;

-- Members read their own profile through a rule; profiles are made and
-- removed by functions.
revoke insert, update, delete on table public.profiles from authenticated;

-- No rule lets a member read these tables; the app reads them through
-- functions only.
revoke select on table
  public.child_consents,
  public.club_settings,
  public.concern_events,
  public.concerns,
  public.injury_document_events,
  public.injury_photo_declarations,
  public.safeguarding_settings,
  public.verification_codes
from authenticated;

-- Anything else a project still grants members with no permissive rule
-- behind it (none on a project built from the migrations).
do $$
declare
  t record;
  action text;
  command "char";
begin
  for t in
    select c.oid, c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relrowsecurity
  loop
    foreach action in array array['select', 'insert', 'update', 'delete'] loop
      command := case action when 'select' then 'r' when 'insert' then 'a' when 'update' then 'w' else 'd' end;
      if has_table_privilege('authenticated', t.oid, action)
        and not exists (
          select 1 from pg_policy p
          where p.polrelid = t.oid and p.polpermissive and p.polcmd in (command, '*')
            and (0 = any(p.polroles) or 'authenticated'::regrole::oid = any(p.polroles)))
      then
        execute format('revoke %s on table public.%I from authenticated', action, t.relname);
        raise notice 'revoked % on public.% from authenticated (no rule)', action, t.relname;
      end if;
    end loop;
  end loop;
end $$;

commit;
