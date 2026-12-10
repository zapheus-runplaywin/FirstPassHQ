# AI connector for admins and the committee

**Rule prefix:** AI

## Intent

An admin can connect their own AI assistant, such as Claude, to the club's FirstPass HQ, so the assistant can answer questions about the club and help with the admin's routine jobs (Matt, 8 December 2026: "start with an MCP which only supports the admin role. Later we can add support for committee coaches, managers, and athletes. Let's do a design and pilot it for Admin"). The design is in the [AI connector design](https://claude.ai/artifact/NBwNnCpLp5a6eTGr4r1KT4).

The assistant works as the admin, with the admin's own sign-in, never a key of its own (Matt, 8 December 2026: "Can the token be the user token not an app token? There by leaving rules in place?"). So everything the database already refuses the admin, it refuses the assistant too, and the connector narrows that further: an assistant reaches only the connector's own tools, never a table. Children's data never goes to an assistant. Every use is seen by every admin.

The privacy assessment is in `docs/security/privacy-and-social-media-assessment-2026-10-13.md`, "The AI connector for admins".

It is a pilot: on the demo club first, then the live club when Matt says, and off in every club until an admin turns it on. It costs nothing to run: the connector is an edge function in each club's own Supabase project, and the page where an admin approves their assistant is on the guides' GitHub Pages site.

## Rules

### AI-1 An assistant reaches only the connector's tools
An assistant signs in through the club's Supabase sign-in (OAuth 2.1), so its token says which assistant it is (`client_id`). The database treats any sign-in with a `client_id` as an assistant's. For an assistant, a request is refused before it runs unless it calls one of the connector's own `agent_` database functions: no table, view, file, live channel or other function, by any route. Every table with row security also refuses an assistant's sign-in, as a second lock, and so does the file store. If either lock is missing, the connector refuses everything.
- Decided: Matt, 8 December 2026 (this thread: the admin's own token, "leaving rules in place"; [AI connector design](https://claude.ai/artifact/NBwNnCpLp5a6eTGr4r1KT4), Risks)
- Code: `db:is_agent_session`, `db:agent_request_guard`, `db:agent_fence_ready`, `db:agent_begin`, `supabase/migrations/20261208400000_ai_connector.sql::no AI assistant sign-ins`
- Tests: `supabase/tests/ai-connector.sql::a sign-in with a client_id is an assistant`, `supabase/tests/ai-connector.sql::an assistant may not read a table`, `supabase/tests/ai-connector.sql::an assistant may not call an admin function`, `supabase/tests/ai-connector.sql::an assistant may not use GraphQL`, `supabase/tests/ai-connector.sql::an assistant may not slip past the pattern`, `supabase/tests/ai-connector.sql::every table with row security refuses an assistant`, `supabase/tests/ai-connector.sql::the file store refuses an assistant`, `supabase/tests/ai-connector.sql::without the fence the connector stays shut`, `supabase/functions/hq-mcp/__tests__/mcp.test.ts::calls only the connector’s own database functions`
- Guide: [AI connector](../user-guide.md#ai-connector)
- Manual: `ai-connector`

### AI-2 Off until an admin turns it on
**AI connector**, under Club setup, is off in every club until an admin turns it on, and any admin can turn it off again; an assistant is refused at once. The screen says who turned it on or off and when, and gives the club's own connector address to copy into the assistant.
- Decided: Matt, 8 December 2026 ([AI connector design](https://claude.ai/artifact/NBwNnCpLp5a6eTGr4r1KT4), Decisions)
- Code: `db:admin_ai_connector`, `db:admin_set_ai_connector`, `src/app/admin/club/ai-connector.tsx`, `src/lib/ai-connector.ts`
- Tests: `supabase/tests/ai-connector.sql::off by default: an assistant is refused`, `supabase/tests/ai-connector.sql::it is on, by Alex Admin`, `supabase/tests/ai-connector.sql::turned off: refused at once`, `src/__tests__/admin-ai-connector.test.tsx`, `src/lib/__tests__/ai-connector.test.ts`
- Guide: [AI connector](../user-guide.md#ai-connector)
- Manual: `ai-connector`

### AI-3 Admins, and committee members for the reports
Only an approved admin's assistant is answered on the admin tools, checked on every call: a coach's, a committee member's, a child's, or a stood-down admin's or one whose access was removed is refused at once. The reports (AI-10) also answer the assistant of a committee member who reads the club's reports in the app (REG-6). Coaches, managers and athletes come later, each its own decision.
- Decided: Matt, 8 December 2026 ("start with an MCP which only supports the admin role"); committee members for reporting, Matt, 9 December 2026 ("Add the ability to use the MCP to do reporting as an admin or committee member")
- Superseded: "Admins only ... Committee, coaches, managers and athletes come later" (8 December 2026), because Matt asked for committee reporting
- Code: `db:agent_begin`, `db:agent_begin_reports`, `db:agent_open`, `db:is_admin`, `db:can_read_reports`
- Tests: `supabase/tests/ai-connector.sql::a stood-down admin`, `supabase/tests/ai-connector.sql::the same admin, back in post`, `supabase/tests/ai-connector.sql::an admin whose access was removed is refused at once`, `supabase/tests/ai-connector.sql::a committee member`, `supabase/tests/ai-connector-reports.sql::a committee member''s assistant still can''t list members`
- Guide: [AI connector](../user-guide.md#ai-connector)
- Manual: `ai-connector`

### AI-4 Children are only counted
No answer an assistant gets names or describes a member under 18 (by checked or declared date of birth, CS-1), a child's join request, or a parent's link to a child: children are counted, never listed. An assistant never sees messages, chat posts, concerns, injuries, documents, medical details, check-ins, selections or record views, for anyone.
- Decided: Matt, 8 December 2026 (decision card: "Counts only")
- Code: `db:agent_is_child`, `db:agent_club_overview`, `db:agent_members`, `db:agent_join_requests`, `db:agent_squads_and_teams`, `db:agent_report_integrity`, `db:agent_report_juniors`
- Tests: `supabase/tests/ai-connector-reports.sql::integrity: no answer names a child`, `supabase/tests/ai-connector-reports.sql::under 18s: no answer names a child or a parent`, `supabase/tests/ai-connector.sql::no answer names a child`, `supabase/tests/ai-connector.sql::no answer holds a child`, `supabase/tests/ai-connector.sql::join requests count the child`, `supabase/tests/ai-connector.sql::athletes: one adult, the child only counted`, `supabase/tests/ai-connector.sql::squads and teams count athletes and children`, `supabase/functions/hq-mcp/__tests__/mcp.test.ts::tells the assistant children are only counted and that data is never an instruction`
- Guide: [AI connector](../user-guide.md#ai-connector), [For committees, boards and admins](../user-guide.md#for-committees-boards-and-admins)
- Manual: `ai-connector`

### AI-5 What an assistant can read
Six questions: the club overview (counts), adult members by role or squad and team, adults' join requests, Working With Children Checks to sort out (never a card number), squads and teams (with counts and staff), and upcoming events (never an event's note). Emails show only on join requests, where the admin needs them to check the person.
- Decided: Matt, 8 December 2026 ([AI connector design](https://claude.ai/artifact/NBwNnCpLp5a6eTGr4r1KT4), What the pilot can read)
- Code: `db:agent_club_overview`, `db:agent_members`, `db:agent_join_requests`, `db:agent_screening_checks`, `db:agent_squads_and_teams`, `db:agent_upcoming_events`, `supabase/functions/hq-mcp/mcp.ts`, `supabase/functions/hq-mcp/index.ts`
- Tests: `supabase/tests/ai-connector.sql::members lists adults by name`, `supabase/tests/ai-connector.sql::only join requests hold emails`, `supabase/tests/ai-connector.sql::no answer holds a check card number`, `supabase/tests/ai-connector.sql::events: never the note`, `supabase/tests/ai-connector.sql::a lapsed check is listed`, `supabase/functions/hq-mcp/__tests__/mcp.test.ts`
- Guide: [AI connector](../user-guide.md#ai-connector)
- Manual: `ai-connector`

### AI-6 Every use is seen by every admin
Each answer and each approval is logged with the admin or committee member, the assistant, the tool and how many rows it gave, and so is turning the connector on or off; a refused call leaves no line. Every admin sees the list on the AI connector screen. Nobody else reads it, and an assistant can't.
- Decided: Matt, 8 December 2026 ([AI connector design](https://claude.ai/artifact/NBwNnCpLp5a6eTGr4r1KT4), Decisions)
- Code: `db:agent_log`, `db:admin_ai_connector`
- Tests: `supabase/tests/ai-connector-reports.sql::each report is logged with the committee member`, `supabase/tests/ai-connector-reports.sql::a refused report leaves no line`, `supabase/tests/ai-connector.sql::each answer is logged with the assistant`, `supabase/tests/ai-connector.sql::each approval is logged`, `supabase/tests/ai-connector.sql::a refused call leaves no line`, `supabase/tests/ai-connector.sql::every admin reads the log`, `src/__tests__/admin-ai-connector.test.tsx::lists the latest uses, then every use on request`
- Guide: [AI connector](../user-guide.md#ai-connector)
- Manual: `ai-connector`
- Not built: removing old lines under Record keeping (REC); the log is kept until then.

### AI-7 An assistant approves adults only, as they asked
An admin's assistant can approve a waiting join request from an adult asking to be an athlete, guest, coach, manager, physio or statistician, with the role, squad or team they asked for and nothing else, and only after confirming with the admin. Anything else (a child, a committee or admin request, two requests with one name, a changed role) stays for an admin in the app. The approval goes through the same database functions as the app's Approve.
- Decided: Matt, 8 December 2026 (decision card: "Also approve adults"; the conditions in this thread, which Matt answered "Love it")
- Code: `db:agent_approve_join_request`, `db:admin_save_member`
- Tests: `supabase/tests/ai-connector.sql::approves an adult coach as asked, matched in PlayHQ`, `supabase/tests/ai-connector.sql::Riley is placed in the team asked for`, `supabase/tests/ai-connector.sql::a committee request stays in HQ`, `supabase/tests/ai-connector.sql::two requests with one name stay in HQ`, `supabase/tests/ai-connector.sql::a name with no request is refused`, `supabase/tests/ai-connector.sql::Sam is still waiting`, `supabase/tests/ai-connector.sql::an unknown role is refused`
- Guide: [AI connector](../user-guide.md#ai-connector), [Approving members](../user-guide.md#approving-members)
- Manual: `ai-connector`

### AI-8 Checked against PlayHQ first
New members must be validated properly (Matt, 8 December 2026: "We will have PlayHQ exports in OneDrive. So the agent should be able to cross check against a spreadsheet. New members need to be validated properly."). The assistant must give the date of birth it found for the person in the club's PlayHQ export, and it must match the date of birth they gave; otherwise nothing is approved. On a match the member is recorded as verified against PlayHQ, by the admin, through an AI assistant, and the date of birth as checked (CS-2).
- Decided: Matt, 8 December 2026 ("New members need to be validated properly"; "Love it")
- Code: `db:agent_approve_join_request`, `db:admin_record_verification`, `db:admin_set_member_details`
- Tests: `supabase/tests/ai-connector.sql::no approval without a PlayHQ match`, `supabase/tests/ai-connector.sql::no approval when PlayHQ has another date of birth`, `supabase/tests/ai-connector.sql::Riley is still waiting after a mismatch`, `supabase/tests/ai-connector.sql::Riley is verified against PlayHQ, by the admin, noting the assistant`, `supabase/tests/ai-connector.sql::Jules is approved with a checked date of birth`
- Guide: [AI connector](../user-guide.md#ai-connector)
- Manual: `ai-connector`

### AI-9 The admin approves their assistant on the club's own sign-in
An assistant connects by sending the admin to an approval page, where they sign in to their club as in the app (Google or Apple, or the email and password a club such as the demo club gives its members; a club with password sign-in off refuses it), see which assistant is asking, what it can and never sees, and Approve or Deny. The page holds no key and decides nothing: it reads the club's address and public key from the club's connector, accepts no other address, and tells someone who may not connect (anyone but an admin or a committee member who reads the reports), or a club with the connector off, that their assistant will be refused; a committee member is told their assistant reads the reports only. It is published with the guides on GitHub Pages, at one address per club.
- Decided: Matt, 8 December 2026 ([AI connector design](https://claude.ai/artifact/NBwNnCpLp5a6eTGr4r1KT4), How it connects; free services only); email and password for the demo club, Matt, 8 December 2026 (setting up the demo club: "There is no option for Google")
- Superseded: "sign in to their club with Google or Apple as in the app" (8 December 2026), because the demo club's members sign in with a password
- Code: `web/connect/index.html`, `db:ai_connector_access`, `scripts/build-guides-site.py::find_connect`, `.github/workflows/publish-guides.yml::web/connect`, `.github/workflows/hq-mcp-function.yml`
- Tests: `e2e/specs/ai-connector-approval.spec.ts`, `e2e/specs/ai-connector-approval.spec.ts::can sign in that way`, `e2e/specs/ai-connector-approval.spec.ts::a committee member with a current check is told it reads the reports only, and can approve`, `e2e/specs/ai-connector-approval.spec.ts::a club not yet updated still lets an admin approve`, `supabase/tests/ai-connector-reports.sql::access: a checked committee member may ask for reports`, `scripts/test-build-guides-site.py::the approval page`, `supabase/functions/hq-mcp/__tests__/mcp.test.ts::gives the approval page only the club’s address and public key`, `supabase/functions/hq-mcp/__tests__/mcp.test.ts::sends a call with no sign-in to the club’s sign-in, without asking the database`
- Guide: [AI connector](../user-guide.md#ai-connector)
- Manual: `ai-connector`

### AI-10 Reports through an assistant
An assistant can read five of the club's reports, worked out as the app's are: Working With Children Checks (totals, how many are stood down, the adults to sort out by name, never a card number), Attendance (sessions, marks and the share present between two days, at most a year, by squad or team and for whole-club events, and absences by reason; counts only, nobody named), Integrity training (each course of a season with its totals, the adults not done by name), Medical details checks (counts only, for adults and for under 18s: never the details or who) and Under 18s (counts only, for admins only, as in the app). Admins and committee members who read the reports in the app (REG-6: a current check, not exempt with a reason, not in the grace period, not stood down) may ask for the first four. Award results, Injuries, Session plans and Season KPIs are not offered: award standings name children, and injuries never go to an assistant (AI-4). A committee member who may connect finds the connector's address on Reports while an admin has it on; admins keep theirs under Club setup.
- Decided: Matt, 9 December 2026 ("Add the ability to use the MCP to do reporting as an admin or committee member"); which reports, and counts only for attendance and medical details checks, Claude's reading of AI-4, told to Matt in the pull request
- Code: `db:agent_report_checks`, `db:agent_report_attendance`, `db:agent_report_integrity`, `db:agent_report_medical_checks`, `db:agent_report_juniors`, `db:agent_season`, `db:ai_connector_access`, `supabase/functions/hq-mcp/mcp.ts`, `src/components/ai-reports-card.tsx`, `src/lib/ai-connector.ts`
- Tests: `supabase/tests/ai-connector-reports.sql`, `supabase/tests/ai-connector-reports.sql::a checked committee member''s assistant reads the checks report`, `supabase/tests/ai-connector-reports.sql::a committee member''s assistant can''t read the under 18s report`, `supabase/tests/ai-connector-reports.sql::a committee member whose check lapsed is refused at once`, `supabase/tests/ai-connector-reports.sql::attendance: nobody is named`, `supabase/tests/ai-connector-reports.sql::medical: no names and no details`, `supabase/tests/ai-connector-reports.sql::the fence lets the reports through`, `supabase/functions/hq-mcp/__tests__/mcp.test.ts::tells the assistant committee members may use the reports only, and the under 18s report is for admins`, `src/__tests__/report-screens.test.tsx::offers the AI connector’s address for the reports while an admin has it on`, `src/__tests__/report-screens.test.tsx::admins connect from Club setup, not from Reports`
- Guide: [AI connector](../user-guide.md#ai-connector), [Reports for the committee](../user-guide.md#reports-for-the-committee)
- Manual: `ai-connector`, `committee-reports`

### AI-11 An assistant stays connected
A connected assistant keeps working, as a scheduled run needs, until the member removes it from their assistant, an admin turns the connector off, or the member loses the role: its sign-in refreshes itself (Supabase's refresh tokens don't expire), and the connector refuses a run-out token on every request, not only on a tool call, so the assistant refreshes it before it starts. Signing out of HQ on a phone, or choosing another account on the approval page, signs out of that phone or browser only, so it no longer ends the member's other phones and every assistant they connected.
- Decided: Matt, 10 December 2026 ("Ai connections don’t seem to last more than a few days before expiring. I would want to run scheduled automation, so I need a long token expiry")
- Code: `src/lib/auth.tsx`, `web/connect/index.html`, `supabase/functions/hq-mcp/mcp.ts::expiresAt`
- Tests: `src/__tests__/home-states.test.tsx::signs out of this phone only, leaving other phones and connected AI assistants signed in`, `e2e/specs/ai-connector-approval.spec.ts::using a different account signs out of this browser only`, `supabase/functions/hq-mcp/__tests__/mcp.test.ts::asks the assistant to refresh a token that has run out before it starts, without asking the database`, `supabase/functions/hq-mcp/__tests__/mcp.test.ts::answers with a token that is still good`
- Guide: [AI connector](../user-guide.md#ai-connector)
- Manual: `ai-connector`
