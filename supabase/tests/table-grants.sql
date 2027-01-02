-- Tests for 20261021000000_explicit_table_grants.sql. The local stubs grant
-- nothing on public, like a Supabase project since it stopped granting new
-- tables automatically (30 October 2026), so every privilege here comes from
-- the migrations. Run on a fresh database with the migrations and
-- seed-members.sql loaded. Prints one line per check.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned

create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.none(label text, q text) returns text language plpgsql as
$$ declare found text; begin
     execute 'select string_agg(x, '', '' order by x) from (' || q || ') t(x)' into found;
     return case when found is null then 'PASS ' || label else 'FAIL ' || label || ': ' || found end;
   end $$;
create or replace function pg_temp.privs(r text, t text) returns text language sql as
$$ select coalesce(string_agg(p, ',' order by array_position(array['select','insert','update','delete'], p)), '')
   from unnest(array['select','insert','update','delete']) p
   where has_table_privilege(r, ('public.' || t)::regclass, p) $$;
create temp view public_tables as
  select c.oid, c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm');

-- Tables the app reaches only through functions: earlier migrations revoked
-- them from the app's roles on purpose, so they must stay ungranted.
create temp table through_functions(name text);
insert into through_functions values
  ('absence_reviews'), ('assessment_criteria'), ('assessment_criteria_set_events'), ('assessment_criteria_set_groups'), ('assessment_criteria_sets'), ('selection_round_events'), ('assessment_summaries'), ('assessment_summary_events'), ('assessment_feedback'), ('assessment_feedback_events'), ('assessment_observation_ratings'), ('assessment_observations'), ('attendance_absences'), ('child_activity_seen'), ('club_setup_code_attempts'), ('club_setup_codes'), ('concern_about_members'), ('concern_escalated_views'), ('concern_escalations'), ('concern_guardian_views'), ('conduct_acceptances'), ('conflict_declarations'),
  ('calendar_phone_links'), ('chat_blocks'), ('chat_files'), ('chat_reactions'), ('chat_group_hidden'), ('chat_group_muted'), ('chat_group_pinned'), ('chat_groups'), ('former_partner_roles'), ('game_day_cards'), ('game_pair_attempts'), ('group_membership_changes'), ('guardian_link_code_attempts'), ('guardian_link_codes'), ('injury_log_seen'), ('clearance_governance_checks'),
  ('event_change_notices'), ('join_password_attempts'), ('load_flag_reviews'), ('medical_profiles'), ('message_access_requests'), ('message_access_views'), ('message_sender_archived'), ('no_app_child_requests'), ('policy_register'), ('purge_runs'), ('push_settings'), ('push_todo_log'), ('record_access_log'), ('safeguarding_post_holders'), ('season_kpi_measures'), ('selection_round_milestones'), ('selection_round_panel'), ('selection_round_auditors'), ('selection_round_deletions'), ('assessment_releases'), ('assessment_release_events'), ('selection_share_notices'), ('team_proposals'), ('team_proposal_places'), ('team_proposal_answers'), ('team_proposal_confirmed_places'), ('team_proposal_reasons'), ('selector_tablets'), ('selection_round_leavers'), ('selection_round_findings'), ('selection_rounds'),
  ('season_kpi_review_notes'), ('season_kpi_review_points'), ('season_kpi_reviews'), ('season_kpis'),
  ('approval_notices'), ('session_plan_notices'), ('session_plan_views'), ('survey_answers'), ('survey_questions'),
  ('survey_recipients'), ('survey_responses'), ('surveys'), ('escalation_steps'), ('wwcc_applications'),
  ('wwcc_submissions'), ('ai_connector_log'), ('team_kits'), ('milestones'), ('date_of_birth_corrections'),
  ('community_hour_entries'), ('community_hour_extras'), ('community_hour_seasons'), ('community_hour_reminders'), ('community_hour_adjustments'),
  ('community_opportunities'), ('community_opportunity_signups'), ('community_opportunity_looks'),
  ('fitness_tests'), ('fitness_results'), ('fitness_goals'), ('fitness_club_records'),
  ('daily_actions'), ('daily_action_skips'), ('daily_action_ticks'),
  ('rehab_plans'), ('rehab_exercises'), ('rehab_ticks'), ('rehab_gaps'),
  ('tours'), ('tour_teams'), ('tour_tasks'), ('tour_task_days'),
  ('team_temporary_places'), ('tour_not_touring'), ('tour_elevated'), ('play_up_moves'), ('play_ups'), ('play_up_history'),
  ('award_nominations'), ('award_nominee_removals'),
  -- No read rule, so no grant at all since 20261214000000 (Matt, 14 December 2026).
  ('child_consents'), ('club_settings'), ('concern_events'), ('concerns'),
  ('injury_document_events'), ('injury_photo_declarations'), ('safeguarding_settings'), ('verification_codes');

-- Every other table is granted to signed-in members. A new table whose
-- migration forgot its grant shows up here.
select pg_temp.none('every other table is granted to signed-in members',
  $$select relname from public_tables
    where relname not in (select name from through_functions)
      and not has_table_privilege('authenticated', oid, 'select')$$);
select pg_temp.none('tables reached through functions stay closed to signed-in members',
  $$select relname from public_tables
    where relname in (select name from through_functions)
      and has_table_privilege('authenticated', oid, 'select,insert,update,delete')$$);
select pg_temp.none('the list of tables reached through functions names real tables',
  $$select name from through_functions where name not in (select relname from public_tables)$$);
select pg_temp.none('every table has row level security on',
  $$select t.relname from public_tables t join pg_class c on c.oid = t.oid
    where c.relkind = 'r' and not c.relrowsecurity$$);

-- Sequences: a serial column's sequence needs usage for anyone who inserts
-- into its table (identity columns don't). Today public has none; this
-- catches the first one added without its grant.
select pg_temp.none('signed-in members can use the sequence of every table they insert into',
  $$select s.relname from pg_class s
      join pg_namespace n on n.oid = s.relnamespace
      join pg_depend d on d.objid = s.oid and d.classid = 'pg_class'::regclass and d.deptype = 'a'
      join pg_class t on t.oid = d.refobjid
    where n.nspname = 'public' and s.relkind = 'S'
      and has_table_privilege('authenticated', t.oid, 'insert')
      and case when s.relkind = 'S' then not has_sequence_privilege('authenticated', s.oid, 'usage') end$$);
select pg_temp.none('signed-out visitors get no sequence',
  $$select s.relname from pg_class s join pg_namespace n on n.oid = s.relnamespace
    where n.nspname = 'public' and case when s.relkind = 'S' then has_sequence_privilege('anon', s.oid, 'usage,select,update') end$$);

-- Signed-out visitors get no table.
select pg_temp.none('signed-out visitors get no table',
  $$select relname from public_tables
    where has_table_privilege('anon', oid, 'select,insert,update,delete,truncate,references,trigger')$$);

-- Signed-in members never get truncate (it skips row level security),
-- references or trigger.
select pg_temp.none('signed-in members can''t truncate, reference or add triggers',
  $$select relname from public_tables
    where has_table_privilege('authenticated', oid, 'truncate,references,trigger')$$);

-- The edge functions' service role reaches every table.
select pg_temp.none('the service role reaches every table',
  $$select relname from public_tables
    where not has_table_privilege('service_role', oid, 'select,insert,update,delete')$$);

-- Tables with narrower grants keep exactly what they have on live.
select pg_temp.ok('profiles: read only (made, changed and removed through functions)',
  pg_temp.privs('authenticated', 'profiles') = 'select', true);
select pg_temp.ok('games are read-only to members',
  pg_temp.privs('authenticated', 'games') = 'select', true);
select pg_temp.ok('game events are read-only to members',
  pg_temp.privs('authenticated', 'game_events') = 'select', true);
select pg_temp.ok('session plans are read-only to members',
  pg_temp.privs('authenticated', 'session_plans') = 'select', true);
select pg_temp.ok('session plan files are read-only to members',
  pg_temp.privs('authenticated', 'session_plan_files') = 'select', true);
select pg_temp.ok('absence reasons can''t be deleted by members',
  pg_temp.privs('authenticated', 'absence_categories') = 'select,insert,update', true);
select pg_temp.ok('injuries: read only, row level security decides rows; changes go through functions',
  pg_temp.privs('authenticated', 'injuries') = 'select', true);
select pg_temp.ok('calendars keep every action their rules decide',
  pg_temp.privs('authenticated', 'calendars') = 'select,insert,update,delete', true);

-- Grant only what a rule backs (Matt, 14 December 2026): every action
-- signed-in members are granted on a table has a permissive row level
-- security rule for it, so row level security is never the only lock.
select pg_temp.none('every grant signed-in members hold has a rule for that action',
  $$select t.relname || ' ' || a.action
      from public_tables t
      cross join (values ('select', 'r'), ('insert', 'a'), ('update', 'w'), ('delete', 'd')) a(action, command)
     where has_table_privilege('authenticated', t.oid, a.action)
       and not exists (
         select 1 from pg_policy p
          where p.polrelid = t.oid and p.polpermissive and p.polcmd in (a.command::"char", '*')
            and (0 = any(p.polroles) or 'authenticated'::regrole::oid = any(p.polroles)))$$);

-- Signed in as a member, a table read works through the grant and row level
-- security still filters: an athlete sees their own injury, not Jordan's.
insert into public.injuries (athlete_id, body_area, description, injured_on) values
  ('00000000-0000-0000-0000-000000000031', 'Ankle', 'Rolled ankle', public.club_today() - 3),
  ('00000000-0000-0000-0000-000000000032', 'Knee', 'Sore knee', public.club_today() - 3);
do $$ begin
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000032', false);
end $$;
set role authenticated;
select pg_temp.ok('a signed-in athlete reads their own injury',
  (select count(*) = 1 from public.injuries where athlete_id = auth.uid()), true);
select pg_temp.ok('row level security still hides another athlete''s injury',
  not exists (select 1 from public.injuries where athlete_id <> auth.uid()), true);
select pg_temp.ok('a signed-in member can''t empty a table',
  has_table_privilege('public.injuries', 'truncate'), false);
reset role;
