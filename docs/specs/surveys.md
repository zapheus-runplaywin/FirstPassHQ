# Surveys and polls

**Rule prefix:** SUR

## Intent

Clubs ask their members things: a survey from the committee about the season, a coach's quick poll about training, a captain finding a night everyone is free. Anonymity, when promised, must be real: nobody can ever see who gave an anonymous answer, not even by watching results change. And the club can always see what coaches ask children.

## Rules

### SUR-1 Who sends surveys
The committee and admins send surveys to everyone, a role, or a squad or team. Coaches and managers send surveys and quick polls to the squads and teams they lead. Captains and vice captains send polls with choices only to their squad or team. Athletes don't make surveys. Questions can't change once sent. A survey opens and closes on set days; whoever made it, or an admin, can close it early or change the closing day.
- Decided: Matt, 17 October 2026 (#145)
- Code: `db:create_survey`, `db:manage_surveys`, `db:can_manage_surveys`, `db:set_survey_closing`, `src/lib/surveys.ts`
- Tests: `supabase/tests/surveys.sql::athlete made a survey`, `supabase/tests/survey-result-targets.sql::coach cannot close`, `src/lib/__tests__/surveys.test.ts`, `src/__tests__/survey-new-screen.test.tsx`
- Guide: [Surveys](../user-guide.md#surveys)
- Manual: `club-surveys`, `squad-surveys`

### SUR-2 Anonymous, named or name optional
Each survey is anonymous (nobody can ever see who answered what), named, or name optional (each member chooses). An anonymous answer, or an optional one without a name, is stored with no member, name or time; whether someone answered is kept with no time, so it can't be lined up with an answer. Nothing about an anonymous answer goes in the record access log or an export.
- Decided: Matt, 17 October 2026 (#145)
- Code: `db:submit_survey_response`, `db:survey_export`
- Tests: `supabase/tests/surveys.sql::anonymous response carries who or when`, `supabase/tests/surveys.sql::anonymous export carries names or times`, `supabase/tests/surveys.sql::anonymous results were logged`, `e2e/specs/survey.spec.ts::an anonymous survey says so, offers no name choice and sends no name`, `e2e/specs/survey.spec.ts::an athlete answers a name-optional survey and gives their name`
- Guide: [Surveys](../user-guide.md#surveys)
- Manual: `answering-surveys`, `safe-surveys`

### SUR-3 When results show
Anonymous and name-optional results show only once the survey has closed or everyone has answered, and only with at least 3 answers; free text is listed alphabetically; nobody is told who has or hasn't answered, only how many. Named results show once 3 have answered, unless the survey is marked "Everyone must answer" (hidden until all have) or is a club survey with a target of 20%, 50% or 80%. Whatever the target, results show once the survey closes.
- Decided: Matt, 17 October 2026 (#145, #147: "Matt kept this rule")
- Code: `db:survey_results`, `db:survey_results_wait`, `db:survey_min_responses`
- Tests: `supabase/tests/surveys.sql::anonymous results shown while open`, `supabase/tests/surveys.sql::named results hidden`, `supabase/tests/survey-result-targets.sql::must hidden after everyone answered`, `supabase/tests/survey-result-targets.sql::anonymous club survey kept a percentage`, `src/lib/__tests__/survey-reports.test.ts`
- Guide: [Surveys for the club](../user-guide.md#surveys-for-the-club)
- Manual: `club-surveys`

### SUR-4 Who sees results
The committee and admins see results of their surveys. A coach's or manager's short poll (up to 5 questions with choices or ratings) can stay with them while they still lead the group with a current check; anything longer, or with a written answer, always goes to admins too, so the club sees what coaches ask children. Coaches can also share results with admins, or admins and the committee. A captain's poll is seen by the captain and the group's coaches and managers. Members never see each other's answers.
- Decided: Matt, 17 October 2026 (#145, #147)
- Code: `db:survey_can_see_results`, `db:survey_group_results`, `db:survey_leads_group`
- Tests: `supabase/tests/surveys.sql::athlete read results`, `supabase/tests/survey-result-targets.sql::non-recipient read group results`, `supabase/tests/survey-result-targets.sql::group results name people %`
- Guide: [Surveys and polls for your squad or team](../user-guide.md#surveys-and-polls-for-your-squad-or-team)
- Manual: `squad-surveys`

### SUR-5 Parents answer for a child under 18
A survey to a child under 18 sends their parents a copy naming the child; a parent can answer on the child's behalf, and reads only named answers. A coach who is a parent answers in their own right. Survey answers end at 18 (CS-9).
- Decided: Matt, 17 to 19 October 2026 (#145, #157)
- Code: `db:submit_survey_response_for_child`
- Tests: `supabase/tests/surveys.sql::parent copy does not name the child`, `supabase/tests/surveys.sql::coach-parent should answer in own right`, `supabase/tests/surveys.sql::parent read anonymous answers`
- Guide: [Your child's surveys](../user-guide.md#your-childs-surveys)
- Manual: `answering-surveys`

### SUR-6 Reports and keep periods
Results export as PDF and Excel. Surveys are kept for the club's survey keep period, removed only while "Remove old records" is on.
- Decided: Matt, 17 October 2026 (#145); keep periods #146
- Code: `db:survey_export`, `db:purge_expired_surveys`, `db:survey_retention`, `src/lib/xlsx.ts`
- Tests: `supabase/tests/surveys.sql::admin cannot export`, `supabase/tests/legal-hold.sql::members still cannot run the survey clean-up`, `src/lib/__tests__/xlsx.test.ts`, `src/__tests__/surveys-screens.test.tsx`
- Guide: [Surveys for the club](../user-guide.md#surveys-for-the-club)
- Manual: `club-surveys`
