-- The FirstPass HQ connector for AI assistants: admin pilot
-- (docs/specs/ai-connector.md, rules AI-1 to AI-8).
--
-- An admin adds the club's connector (the hq-mcp edge function) to Claude or
-- another assistant, signs in with their own HQ account and approves it on the
-- club's approval page. Supabase's OAuth server then gives the assistant a
-- sign-in of that admin, marked with the assistant's client_id. Everything here
-- keeps such a sign-in to the connector's own read-only questions:
--
-- 1. is_agent_session(): true for a request made with an assistant's sign-in.
-- 2. agent_request_guard(), PostgREST's pre-request check: an assistant's
--    sign-in may call only /rpc/agent_* functions. Tables, every other
--    function and GraphQL are refused before they run.
-- 3. A restrictive policy "no AI assistant sign-ins" on every table with row
--    security, on the file store and on live updates, so nothing reaches an
--    assistant through Storage or Realtime either.
-- 4. The agent_* functions: six read-only questions and one write (approving
--    an adult's join request), admins only, only while an admin has turned the
--    connector on, only with the fence in place, and never a child's details.
--    Each use is written to ai_connector_log, which every admin reads.
--
-- Additive only: two columns with defaults, one new table, new functions and
-- new policies. Nothing is dropped, removed or overwritten.

begin;

-- The club's switch. Off until an admin turns it on (AI-2).
alter table public.club_settings
  add column if not exists ai_connector_on boolean not null default false,
  add column if not exists ai_connector_changed_by_name text,
  add column if not exists ai_connector_changed_at timestamptz;

-- Every use of the connector, and every time the switch changed (AI-6).
create table if not exists public.ai_connector_log (
  id bigint generated always as identity primary key,
  profile_id uuid references public.profiles (id) on delete set null,
  member_name text not null,
  tool text not null,
  client_id text,
  rows_returned integer not null default 0,
  at timestamptz not null default now()
);
create index if not exists ai_connector_log_at on public.ai_connector_log (at desc);
alter table public.ai_connector_log enable row level security;
-- Reached only through functions: admin_ai_connector reads it, the agent_*
-- functions and admin_set_ai_connector write it.
revoke all on table public.ai_connector_log from public, anon, authenticated;
grant all on table public.ai_connector_log to service_role;

-- 1. A request made with an AI assistant's sign-in. Supabase's OAuth server
-- puts the assistant's client_id in every token it issues; the app's own
-- sign-ins never carry one.
create or replace function public.is_agent_session()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'client_id', '') <> '';
$$;
-- Row security and the pre-request check call it for every request, as the
-- request's own role. It reads only the caller's own sign-in.
revoke execute on function public.is_agent_session() from public, anon;
grant execute on function public.is_agent_session() to authenticated;

-- 2. PostgREST runs this before every request (pgrst.db_pre_request). For the
-- app's own sign-ins it does nothing. For an assistant's it refuses anything
-- but a call to one of the connector's agent_* functions.
create or replace function public.agent_request_guard()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.is_agent_session()
    and coalesce(current_setting('request.path', true), '') !~ '^/rpc/agent_[a-z_]+$' then
    raise exception 'An AI assistant can only ask the FirstPass HQ connector''s own questions'
      using errcode = '42501';
  end if;
end;
$$;
-- PostgREST runs it as whichever role the request is (anon, authenticated or
-- the service role), so it keeps the default right to run for every role. It
-- returns nothing and reads only the caller's own sign-in, so it can't expose
-- data; scripts/check-migration-security.py allows it by name (PRE_REQUEST_CHECKS),
-- and supabase/tests/access-guards.sql lists it in anon_allowed. It is a
-- definer function so that signed-out visitors need no right to
-- is_agent_session.

-- PostgREST reads its settings from the authenticator role. If the project
-- doesn't allow the change, the connector stays shut (agent_fence_ready).
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticator') then
    begin
      alter role authenticator set pgrst.db_pre_request = 'public.agent_request_guard';
      perform pg_notify('pgrst', 'reload config');
    exception when insufficient_privilege then
      raise warning 'Could not set pgrst.db_pre_request; the AI connector stays shut';
    end;
  end if;
end;
$$;

-- Whether the pre-request check is in place. The connector refuses to answer
-- without it, so a project where it couldn't be set fails closed.
create or replace function public.agent_fence_ready()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from pg_catalog.pg_db_role_setting s
    join pg_catalog.pg_roles r on r.oid = s.setrole
    where r.rolname = 'authenticator'
      and 'pgrst.db_pre_request=public.agent_request_guard' = any (s.setconfig)
  );
$$;
revoke execute on function public.agent_fence_ready() from public, anon, authenticated;

-- 3. Nothing in a table, the file store or live updates reaches an assistant's
-- sign-in. A restrictive policy narrows every other policy on the table.
-- One statement per table, written out, so nothing runs as SQL built at run
-- time. supabase/tests/ai-connector.sql fails when a table with row security
-- is added without this policy: add it in that table's own migration.
create policy "no AI assistant sign-ins" on public.absence_categories as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.absence_reviews as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.ai_connector_log as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_criteria as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_criteria_set_events as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_criteria_set_groups as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_criteria_sets as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_feedback as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_feedback_events as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_observation_ratings as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_observations as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_release_events as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_releases as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_summaries as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.assessment_summary_events as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.attendance_absences as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.attendance_marks as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.attendance_sessions as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.award_ballots as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.award_candidates as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.award_groups as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.award_votes as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.awards as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.calendar_audiences as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.calendar_events as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.calendar_phone_links as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.calendars as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.chat_blocks as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.chat_group_hidden as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.chat_group_muted as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.chat_group_pinned as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.chat_groups as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.chat_reactions as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.check_ins as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.child_activity_seen as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.child_consents as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.club_captains as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.club_settings as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.club_setup_code_attempts as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.club_setup_codes as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.concern_about_members as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.concern_escalated_views as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.concern_escalations as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.concern_events as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.concern_guardian_views as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.concerns as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.conduct_acceptances as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.conflict_declarations as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.escalation_steps as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.event_change_notices as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.fixtures as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.former_partner_roles as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.game_events as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.game_goal_comments as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.game_goals as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.game_members as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.game_pair_attempts as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.game_snapshots as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.games as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.group_membership_changes as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.guardian_link_code_attempts as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.guardian_link_codes as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.guardian_link_requests as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.guardianship_history as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.guardianships as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.hq_calendar_events as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.injuries as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.injury_document_events as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.injury_log_seen as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.injury_photo_declarations as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.injury_updates as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.join_password_attempts as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.load_flag_reviews as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.medical_profiles as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.message_access_requests as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.message_access_views as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.message_recipients as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.message_sender_archived as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.messages as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.no_app_child_requests as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.personal_tasks as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.playhq_seasons as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.playhq_teams as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.policy_acknowledgements as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.policy_register as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.profiles as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.purge_runs as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.push_settings as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.push_todo_log as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.push_tokens as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.record_access_log as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.safeguarding_post_holders as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.safeguarding_settings as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.screening_notices as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.season_kpi_measures as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.season_kpi_review_notes as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.season_kpi_review_points as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.season_kpi_reviews as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.season_kpis as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.selection_round_auditors as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.selection_round_deletions as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.selection_round_events as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.selection_round_milestones as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.selection_round_panel as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.selection_rounds as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.session_logs as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.session_plan_files as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.session_plan_notices as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.session_plan_shares as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.session_plan_views as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.session_plans as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.stand_downs as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.survey_answers as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.survey_questions as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.survey_recipients as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.survey_responses as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.surveys as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.team_captains as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.team_game_goal_comments as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.team_game_goals as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.team_members as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.teams as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.training_certificates as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.training_requirement_teams as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.training_requirements as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.verification_codes as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.volunteer_exemptions as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.wwcc_applications as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on public.wwcc_submissions as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on storage.objects as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));
create policy "no AI assistant sign-ins" on realtime.messages as restrictive for all to authenticated
  using (not (select public.is_agent_session())) with check (not (select public.is_agent_session()));

-- The name members see for one another.
create or replace function public.agent_member_name(p_preferred text, p_full text, p_email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(nullif(trim(p_preferred), ''), nullif(trim(p_full), ''), p_email, 'A member');
$$;
revoke execute on function public.agent_member_name(text, text, text) from public, anon, authenticated;

-- Whether a member counts as a child for the connector: under 18 by the
-- recorded date of birth, else the one they gave when they asked to join, else
-- the under-18 box. Children are only ever counted (AI-4).
create or replace function public.agent_is_child(p_profile public.profiles)
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.is_minor(
    coalesce(p_profile.date_of_birth, p_profile.declared_date_of_birth),
    p_profile.under_17
  );
$$;
revoke execute on function public.agent_is_child(public.profiles) from public, anon, authenticated;

-- 4. Every agent_* function starts here: an assistant's sign-in, the fence in
-- place, the club's switch on, and the admin role at this moment (AI-1 to
-- AI-3). Refusals say why, so the assistant can tell the admin.
create or replace function public.agent_begin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_agent_session() then
    raise exception 'Only an AI assistant connected through the FirstPass HQ connector can ask this'
      using errcode = '42501';
  end if;
  if not public.agent_fence_ready() then
    raise exception 'The FirstPass HQ connector isn''t ready in this club yet'
      using errcode = '42501';
  end if;
  if not coalesce((select s.ai_connector_on from public.club_settings s where s.id), false) then
    raise exception 'An admin hasn''t turned on the AI connector for this club. It''s under Club setup › AI connector in FirstPass HQ'
      using errcode = '42501';
  end if;
  if not public.is_admin() then
    raise exception 'Only admins can use the FirstPass HQ connector for now'
      using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;
revoke execute on function public.agent_begin() from public, anon, authenticated;

create or replace function public.agent_log(p_tool text, p_rows integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.ai_connector_log (profile_id, member_name, tool, client_id, rows_returned)
  select p.id, public.agent_member_name(p.preferred_name, p.full_name, p.email), p_tool,
    nullif(auth.jwt() ->> 'client_id', ''), coalesce(p_rows, 0)
  from public.profiles p
  where p.id = auth.uid();
end;
$$;
revoke execute on function public.agent_log(text, integer) from public, anon, authenticated;

-- Adults who need a Working With Children Check and why it isn't current, or
-- 'current'. Exempt and application-in-progress count as sorted (AI-5).
create or replace function public.agent_check_status(p_profile public.profiles, p_days integer)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when coalesce(trim(p_profile.wwcc_exempt_reason), '') <> '' then 'exempt'
    when coalesce(trim(p_profile.wwcc_number), '') = '' then
      case when public.wwcc_application_valid(p_profile.id) then 'application in progress' else 'missing' end
    when p_profile.wwcc_expires_on is null then 'no expiry date recorded'
    when p_profile.wwcc_expires_on < public.club_today() then
      case when public.wwcc_application_valid(p_profile.id) then 'application in progress' else 'lapsed' end
    when p_profile.wwcc_expires_on <= public.club_today() + p_days then 'lapsing'
    else 'current'
  end;
$$;
revoke execute on function public.agent_check_status(public.profiles, integer) from public, anon, authenticated;

-- The roles that need a check in HQ (screening-checks.md). Temporary helpers
-- have their own screening and aren't listed here.
create or replace function public.agent_needs_check(p_profile public.profiles)
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.roles_of(p_profile.role, p_profile.extra_roles)
    && array['coach', 'manager', 'physio', 'committee', 'statistician', 'admin']::public.app_role[];
$$;
revoke execute on function public.agent_needs_check(public.profiles) from public, anon, authenticated;

-- Tool: club overview.
create or replace function public.agent_club_overview()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform public.agent_begin();

  select jsonb_build_object(
    'club', (select coalesce(nullif(trim(s.club_name), ''), 'The club') from public.club_settings s where s.id),
    'today', public.club_today(),
    'season', (select max(t.season) from public.teams t where not t.archived),
    'approved_members', (select count(*) from public.profiles p where p.status = 'approved'),
    'approved_members_under_18', (
      select count(*) from public.profiles p where p.status = 'approved' and public.agent_is_child(p)),
    'members_by_role', coalesce((
      select jsonb_object_agg(r.role, r.n order by r.role)
      from (
        select x.role::text as role, count(*) as n
        from public.profiles p
        cross join lateral unnest(public.roles_of(p.role, p.extra_roles)) as x(role)
        where p.status = 'approved'
        group by x.role
      ) r
    ), '{}'::jsonb),
    'join_requests_waiting', (
      select count(*) from public.profiles p
      where p.status = 'pending' and p.join_requested_at is not null and not public.agent_is_child(p)),
    'join_requests_waiting_under_18', (
      select count(*) from public.profiles p
      where p.status = 'pending' and p.join_requested_at is not null and public.agent_is_child(p)),
    'checks_to_sort_out', (
      select count(*) from public.profiles p
      where p.status = 'approved' and not public.agent_is_child(p) and public.agent_needs_check(p)
        and public.agent_check_status(p, 60) in ('missing', 'lapsed', 'lapsing', 'no expiry date recorded')),
    'squads', (select count(*) from public.teams t where not t.archived and t.kind = 'squad'),
    'teams', (select count(*) from public.teams t where not t.archived and t.kind = 'team'),
    'events_next_14_days', (
      select count(*) from public.hq_calendar_events e
      where e.status = 'on' and e.cancelled_at is null
        and e.starts_at >= now() and e.starts_at < now() + interval '14 days'),
    'note', 'Members under 18 are counted, never named. Open FirstPass HQ for anything about a child.'
  ) into v_result;

  perform public.agent_log('club_overview', 1);
  return v_result;
end;
$$;
revoke execute on function public.agent_club_overview() from public, anon;
grant execute on function public.agent_club_overview() to authenticated;

-- Tool: join requests waiting for an admin. Adults by name; children counted.
create or replace function public.agent_join_requests()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows jsonb;
  v_children integer;
begin
  perform public.agent_begin();

  select coalesce(jsonb_agg(jsonb_build_object(
      'name', public.agent_member_name(p.preferred_name, p.full_name, null),
      'full_name', nullif(trim(p.full_name), ''),
      'role_asked_for', p.requested_role,
      'squad_or_team_asked_for', t.name,
      'asked_on', (p.join_requested_at at time zone public.club_timezone())::date,
      -- What they gave, to match them in the club's PlayHQ export (AI-8).
      'sign_in_email', p.email,
      'playhq_email', nullif(trim(p.playhq_email), ''),
      'date_of_birth_given', coalesce(p.date_of_birth, p.declared_date_of_birth),
      'verified', p.verified_at is not null
    ) order by p.join_requested_at), '[]'::jsonb)
  into v_rows
  from public.profiles p
  left join public.teams t on t.id = p.requested_team_id
  where p.status = 'pending' and p.join_requested_at is not null and not public.agent_is_child(p);

  select count(*) into v_children
  from public.profiles p
  where p.status = 'pending' and p.join_requested_at is not null and public.agent_is_child(p);

  perform public.agent_log('join_requests', jsonb_array_length(v_rows));
  return jsonb_build_object(
    'adults_waiting', v_rows,
    'under_18_waiting', v_children,
    'note', 'Match each adult in the club''s PlayHQ export before approving: approve_join_request needs the date of birth PlayHQ has for them. Requests from under 18s are counted, never named, and are checked in FirstPass HQ.'
  );
end;
$$;
revoke execute on function public.agent_join_requests() from public, anon;
grant execute on function public.agent_join_requests() to authenticated;

-- Tool: adult members, optionally one role or one squad or team (by name).
create or replace function public.agent_members(p_role text default null, p_squad_or_team text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.app_role;
  v_rows jsonb;
  v_children integer;
begin
  perform public.agent_begin();

  if nullif(trim(p_role), '') is not null then
    if lower(trim(p_role)) not in ('admin', 'coach', 'manager', 'athlete', 'committee', 'guardian', 'guest',
        'physio', 'volunteer', 'statistician', 'studio') then
      raise exception 'Unknown role %. Use admin, coach, manager, athlete, committee, guardian, guest, physio, volunteer, statistician or studio', p_role
        using errcode = '22023';
    end if;
    v_role := lower(trim(p_role))::public.app_role;
  end if;

  with chosen as (
    select p.*
    from public.profiles p
    where p.status = 'approved'
      and (v_role is null or v_role = any (public.roles_of(p.role, p.extra_roles)))
      and (nullif(trim(p_squad_or_team), '') is null or exists (
        select 1 from public.team_members tm join public.teams t on t.id = tm.team_id
        where tm.profile_id = p.id and not t.archived
          and lower(t.name) = lower(trim(p_squad_or_team))))
  )
  select
    coalesce((
      select jsonb_agg(jsonb_build_object(
          'name', public.agent_member_name(c.preferred_name, c.full_name, null),
          'roles', to_jsonb(public.roles_of(c.role, c.extra_roles)),
          'title', nullif(trim(c.title), ''),
          'head_physio', case when c.head_physio then true end,
          'squads_and_teams', coalesce((
            select jsonb_agg(jsonb_build_object('name', t.name, 'as', tm.team_role, 'title', tm.coach_title)
              order by t.kind, t.name)
            from public.team_members tm join public.teams t on t.id = tm.team_id
            where tm.profile_id = c.id and not t.archived and tm.team_role <> 'guardian'
          ), '[]'::jsonb)
        ) order by public.agent_member_name(c.preferred_name, c.full_name, null))
      from chosen c where not public.agent_is_child(c)
    ), '[]'::jsonb),
    (select count(*) from chosen c where public.agent_is_child(c))
  into v_rows, v_children;

  perform public.agent_log('members', jsonb_array_length(v_rows));
  return jsonb_build_object(
    'adults', v_rows,
    'under_18_also_matching', v_children,
    'note', 'Adults only. Members under 18 are counted, never named. No contact details or dates of birth are shared.'
  );
end;
$$;
revoke execute on function public.agent_members(text, text) from public, anon;
grant execute on function public.agent_members(text, text) to authenticated;

-- Tool: adults whose Working With Children Check needs sorting out.
create or replace function public.agent_screening_checks(p_days integer default 60)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 60), 1), 365);
  v_rows jsonb;
begin
  perform public.agent_begin();

  select coalesce(jsonb_agg(x.item order by x.sort_status, x.name), '[]'::jsonb)
  into v_rows
  from (
    select
      public.agent_member_name(p.preferred_name, p.full_name, null) as name,
      s.status,
      case s.status when 'lapsed' then 0 when 'missing' then 1 when 'no expiry date recorded' then 2 else 3 end as sort_status,
      jsonb_build_object(
        'name', public.agent_member_name(p.preferred_name, p.full_name, null),
        'roles', to_jsonb(public.roles_of(p.role, p.extra_roles)),
        'check', s.status,
        'expires_on', case when s.status in ('lapsed', 'lapsing') then p.wwcc_expires_on end
      ) as item
    from public.profiles p
    cross join lateral (select public.agent_check_status(p, v_days) as status) s
    where p.status = 'approved' and not public.agent_is_child(p) and public.agent_needs_check(p)
      and s.status in ('missing', 'lapsed', 'lapsing', 'no expiry date recorded')
  ) x;

  perform public.agent_log('screening_checks', jsonb_array_length(v_rows));
  return jsonb_build_object(
    'checks_to_sort_out', v_rows,
    'lapsing_within_days', v_days,
    'note', 'Card numbers are never shared. Record or validate checks in FirstPass HQ.'
  );
end;
$$;
revoke execute on function public.agent_screening_checks(integer) from public, anon;
grant execute on function public.agent_screening_checks(integer) to authenticated;

-- Tool: this season's squads and teams, their adult staff and how many
-- athletes are in each.
create or replace function public.agent_squads_and_teams()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows jsonb;
begin
  perform public.agent_begin();

  select coalesce(jsonb_agg(jsonb_build_object(
      'name', t.name,
      'kind', t.kind,
      'season', t.season,
      'squad', sq.name,
      'athletes', (
        select count(*) from public.team_members tm where tm.team_id = t.id and tm.team_role = 'athlete'),
      'athletes_under_18', (
        select count(*) from public.team_members tm join public.profiles p on p.id = tm.profile_id
        where tm.team_id = t.id and tm.team_role = 'athlete' and public.agent_is_child(p)),
      'staff', coalesce((
        select jsonb_agg(jsonb_build_object(
            'name', public.agent_member_name(p.preferred_name, p.full_name, null),
            'as', tm.team_role, 'title', tm.coach_title)
          order by tm.team_role, p.full_name)
        from public.team_members tm join public.profiles p on p.id = tm.profile_id
        where tm.team_id = t.id and tm.team_role in ('coach', 'manager', 'physio')
          and not public.agent_is_child(p)
      ), '[]'::jsonb),
      'staff_under_18', (
        select count(*) from public.team_members tm join public.profiles p on p.id = tm.profile_id
        where tm.team_id = t.id and tm.team_role in ('coach', 'manager', 'physio') and public.agent_is_child(p))
    ) order by t.kind, t.sort_order, t.name), '[]'::jsonb)
  into v_rows
  from public.teams t
  left join public.teams sq on sq.id = t.squad_id
  where not t.archived;

  perform public.agent_log('squads_and_teams', jsonb_array_length(v_rows));
  return jsonb_build_object(
    'squads_and_teams', v_rows,
    'note', 'Athletes are counted, not named.'
  );
end;
$$;
revoke execute on function public.agent_squads_and_teams() from public, anon;
grant execute on function public.agent_squads_and_teams() to authenticated;

-- Tool: events kept in the app's calendars, from now to p_days ahead.
create or replace function public.agent_upcoming_events(p_days integer default 14)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 14), 1), 60);
  v_rows jsonb;
begin
  perform public.agent_begin();

  select coalesce(jsonb_agg(jsonb_build_object(
      'title', e.title,
      'calendar', c.name,
      'starts', e.starts_at at time zone public.club_timezone(),
      'ends', e.ends_at at time zone public.club_timezone(),
      'all_day', e.all_day,
      'place', nullif(trim(e.location), ''),
      'cancelled', e.cancelled_at is not null
    ) order by e.starts_at), '[]'::jsonb)
  into v_rows
  from public.hq_calendar_events e
  join public.calendars c on c.id = e.calendar_id
  where e.status = 'on'
    and e.starts_at >= now() - interval '6 hours'
    and e.starts_at < now() + make_interval(days => v_days);

  perform public.agent_log('upcoming_events', jsonb_array_length(v_rows));
  return jsonb_build_object(
    'events', v_rows,
    'days_ahead', v_days,
    'time_zone', public.club_timezone(),
    'note', 'Events kept in the app''s calendars only. Calendars linked from Outlook aren''t included.'
  );
end;
$$;
revoke execute on function public.agent_upcoming_events(integer) from public, anon;
grant execute on function public.agent_upcoming_events(integer) to authenticated;

-- Tool: approve one adult's join request, as they asked (AI-7, Matt 8
-- December 2026: "Also approve adults"), once they're matched in the club's
-- PlayHQ export (AI-8, Matt 8 December 2026: "New members need to be
-- validated properly"). The assistant gives the date of birth PlayHQ has for
-- them; it must be the one they gave. Then they're recorded as verified
-- against PlayHQ, with their date of birth checked, as an admin does in HQ. Only adults asking to be an athlete,
-- guest, coach, manager, physio or statistician, in the role and squad or team
-- they asked for. Everything else stays in HQ: children, parents and
-- guardians (verified in person first), admins, committee, temporary helpers
-- and Studio. admin_save_member makes the same checks as the app's Approve
-- button, so an athlete or guest still needs a date of birth an admin has
-- checked, and a coach with no current check can't act as one until it's
-- recorded.
create or replace function public.agent_approve_join_request(
  p_name text, p_playhq_date_of_birth date default null, p_playhq_details text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_matches integer;
  v_member public.profiles;
  v_team public.teams;
  v_name text;
  v_placements jsonb := '[]'::jsonb;
  v_given date;
begin
  perform public.agent_begin();

  if nullif(trim(p_name), '') is null then
    raise exception 'Give the name of the person whose request to approve, as join_requests lists it'
      using errcode = '22023';
  end if;

  select count(*) into v_matches
  from public.profiles p
  where p.status = 'pending' and p.join_requested_at is not null
    and (lower(public.agent_member_name(p.preferred_name, p.full_name, null)) = lower(trim(p_name))
      or lower(trim(p.full_name)) = lower(trim(p_name)));
  if v_matches = 0 then
    raise exception 'No join request from an adult called % is waiting', trim(p_name)
      using errcode = 'P0002';
  elsif v_matches > 1 then
    raise exception 'More than one join request is from someone called %. Approve the right one in FirstPass HQ', trim(p_name)
      using errcode = '22023';
  end if;

  select p.* into v_member
  from public.profiles p
  where p.status = 'pending' and p.join_requested_at is not null
    and (lower(public.agent_member_name(p.preferred_name, p.full_name, null)) = lower(trim(p_name))
      or lower(trim(p.full_name)) = lower(trim(p_name)));

  -- A child's request is never named or approved through the connector.
  if public.agent_is_child(v_member) then
    raise exception 'No join request from an adult called % is waiting', trim(p_name)
      using errcode = 'P0002';
  end if;
  if v_member.requested_role is null
     or v_member.requested_role not in ('athlete', 'guest', 'coach', 'manager', 'physio', 'statistician') then
    raise exception 'Requests to be % are approved in FirstPass HQ, not through the connector',
      coalesce(v_member.requested_role::text, 'a member without a role')
      using errcode = '42501';
  end if;

  -- Validated against PlayHQ: the same date of birth in both places.
  if p_playhq_date_of_birth is null then
    raise exception 'Match % in the club''s PlayHQ export first, and give the date of birth PlayHQ has for them', trim(p_name)
      using errcode = '22023';
  end if;
  v_given := coalesce(v_member.date_of_birth, v_member.declared_date_of_birth);
  if v_given is null then
    raise exception '% gave no date of birth. Check them in FirstPass HQ', trim(p_name)
      using errcode = '22023';
  end if;
  if v_given <> p_playhq_date_of_birth then
    raise exception 'The date of birth in PlayHQ isn''t the one % gave. Check them in FirstPass HQ', trim(p_name)
      using errcode = '22023';
  end if;
  if public.is_minor(p_playhq_date_of_birth, false) then
    raise exception 'No join request from an adult called % is waiting', trim(p_name)
      using errcode = 'P0002';
  end if;
  if v_member.date_of_birth is null then
    perform public.admin_set_member_details(
      v_member.id, p_playhq_date_of_birth, v_member.wwcc_number, v_member.wwcc_expires_on);
  end if;
  if v_member.verified_at is null then
    perform public.admin_record_verification(
      v_member.id, 'playhq',
      left('Matched in the club''s PlayHQ export (name and date of birth), through an AI assistant'
        || coalesce('. ' || nullif(trim(p_playhq_details), ''), ''), 500));
  end if;

  if v_member.requested_team_id is not null
     and v_member.requested_role in ('athlete', 'coach', 'manager', 'physio') then
    select t.* into v_team from public.teams t
    where t.id = v_member.requested_team_id and not t.archived;
    -- A team sits in a squad, and a member of a team is in its squad too.
    if v_team.id is not null then
      v_placements := jsonb_build_array(jsonb_build_object(
        'team_id', v_team.id, 'team_role', v_member.requested_role::text));
      if v_team.squad_id is not null then
        v_placements := jsonb_build_array(jsonb_build_object(
          'team_id', v_team.squad_id, 'team_role', v_member.requested_role::text)) || v_placements;
      end if;
    end if;
  end if;

  perform public.admin_save_member(
    v_member.id, v_member.requested_role, 'approved'::public.member_status, v_placements,
    false, '{}'::uuid[], null, '{}'::public.app_role[], null);

  v_name := public.agent_member_name(v_member.preferred_name, v_member.full_name, null);
  perform public.agent_log('approve_join_request', 1);
  return jsonb_build_object(
    'approved', v_name,
    'role', v_member.requested_role,
    'squad_or_team', v_team.name,
    'verified_against', 'PlayHQ',
    'note', case
      when v_member.requested_role in ('coach', 'manager', 'physio', 'statistician')
        and not public.is_cleared(v_member.id)
        then 'Approved. They have no current Working With Children Check, so they can''t act in this role until an admin records one in FirstPass HQ.'
      else 'Approved. They can use FirstPass HQ now.'
    end
  );
end;
$$;
revoke execute on function public.agent_approve_join_request(text, date, text) from public, anon;
grant execute on function public.agent_approve_join_request(text, date, text) to authenticated;

-- The admin screen: whether the connector is on, who changed it, whether the
-- fence is in place, and the last 100 uses (AI-6). Never through an assistant.
create or replace function public.admin_ai_connector()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.is_agent_session() or not public.is_admin() then
    raise exception 'Only admins can see the AI connector' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'on', coalesce(s.ai_connector_on, false),
      'changed_by_name', s.ai_connector_changed_by_name,
      'changed_at', s.ai_connector_changed_at,
      'ready', public.agent_fence_ready(),
      'uses', coalesce((
        select jsonb_agg(jsonb_build_object(
            'at', l.at, 'member_name', l.member_name, 'tool', l.tool, 'rows', l.rows_returned)
          order by l.at desc, l.id desc)
        from (select * from public.ai_connector_log order by at desc, id desc limit 100) l
      ), '[]'::jsonb)
    )
    from (select true as id) one
    left join public.club_settings s on s.id
  );
end;
$$;
revoke execute on function public.admin_ai_connector() from public, anon;
grant execute on function public.admin_ai_connector() to authenticated;

-- Turn the connector on or off for the club (AI-2). Turning it off refuses
-- every assistant's next call at once.
create or replace function public.admin_set_ai_connector(p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if public.is_agent_session() or not public.is_admin() then
    raise exception 'Only admins can turn the AI connector on or off' using errcode = '42501';
  end if;
  select public.agent_member_name(p.preferred_name, p.full_name, p.email) into v_name
  from public.profiles p where p.id = auth.uid();

  update public.club_settings
  set ai_connector_on = coalesce(p_on, false),
      ai_connector_changed_by_name = v_name,
      ai_connector_changed_at = now()
  where id;

  insert into public.ai_connector_log (profile_id, member_name, tool)
  values (auth.uid(), v_name, case when coalesce(p_on, false) then 'turned on' else 'turned off' end);
end;
$$;
revoke execute on function public.admin_set_ai_connector(boolean) from public, anon;
grant execute on function public.admin_set_ai_connector(boolean) to authenticated;

commit;
