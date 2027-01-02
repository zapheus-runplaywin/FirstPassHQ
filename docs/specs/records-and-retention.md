# Records and retention

**Rule prefix:** REC

## Intent

A club keeps records about children and adults: health information, safeguarding records, messages. Records aren't kept forever (child-safety finding 11), but nothing is removed unless the club chooses to, and safeguarding evidence outlives the people it is about. Removal happens only in the nightly clean-up, only once an admin turns on "Remove old records", and never for anyone named in a concern. The promises FirstPass makes about a club's data are in `docs/data-handling.md`.

## Rules

### REC-1 Keep periods
Each kind of record has a keep period the club chooses under Keeping records, with these defaults: daily check-ins 1 year (3 or 6 months, 1 or 2 years); game goals, athletes' KPIs, attendance and training certificates 1 year (1 to 5 years); message text 3 years (1 to 7); message text involving a child 7 years (3 to 15, never shorter than other messages; the message, who it went to and who read it are kept); who viewed a child's records 7 years (3 to 15); injury documents, and the days rehab exercises were ticked off (INJ-24), 1 year after clearance (90 days, 1 or 3 years); cleared injuries 7 years (3 to 10); safeguarding records 30 years (7 to 45, or for good); award votes 1 year and awards 10 years or for good; medical details without their yearly check 2 years (2 to 7); selection rounds 1 year (up to 7); tours, with their rosters, tasks and brought-in places, 1 year after the tour's last day (2, 3 or 5 years, or for good); playing up, every play-up, its report history and the places given for games, 7 years after the game (3, 5 or 10 years, or for good); milestones for good (or 5, 10 or 20 years after the day reached); surveys by their own period. Concerns are never removed. The page lists each period as a row under who it's about (children, athletes, all members) and marks one that isn't the recommended period, saying what is.
- Decided: Matt, 13 October 2026, child-safety finding 11 (#107); new choices 16 October 2026, thread "Record retention periods review" (#135); gaps 17 October 2026 (#146); medical #175; selection rounds #282; tours, playing up and milestones 14 December 2026, thread "Review docs and specs against the code" ("Add keep periods with defaults"); rows by who they're about, with the mark, Matt, 22 December 2026, UX review item 10 ("Build all 16")
- Code: `db:record_retention`, `db:more_record_retention`, `db:admin_set_record_retention_all`, `db:retention_choice_ok`, `db:child_messages_keep_months`, `db:tours_play_ups_milestones_keep_months`, `db:admin_set_tours_play_ups_milestones_keep_months`, `db:purge_expired_records_before_tours_keep`, `src/components/record-retention.tsx`
- Tests: `supabase/tests/tours-play-ups-milestones-keep.sql::an admin sees the defaults: tours 1 year, playing up 7 years, milestones for good`, `supabase/tests/tours-play-ups-milestones-keep.sql::the tour past a year; the one held for Jordan and the recent one stay`, `supabase/tests/tours-play-ups-milestones-keep.sql::milestones are kept for good by default`, `supabase/tests/retention-choices.sql::unsaved club gets new defaults`, `supabase/tests/retention-choices.sql::message to a child at 4 years kept`, `supabase/tests/retention-choices.sql::message to a child past 7 years removed`, `supabase/tests/retention-gaps.sql::unsaved club gets defaults (7y, 30y, 1y, 10y)`, `supabase/tests/retention-gaps.sql::safeguarding 5 years refused`, `supabase/tests/record-retention.sql::old message recipient and read time kept`, `supabase/tests/legal-hold.sql::attendance for 20 years is refused`, `src/__tests__/admin-club-settings.test.tsx::marks only the periods that differ from the recommended one, saying what that is`, `src/__tests__/admin-club-settings.test.tsx::groups the periods by who they’re about, each on a row with its choices closed`
- Guide: [Record keeping](../user-guide.md#record-keeping)
- Manual: `keeping-records`

### REC-2 Nothing is removed until an admin turns on "Remove old records"
"Remove old records" starts off. While it's off the clean-up removes nothing and says so; a club that has never saved its periods sees the defaults. Admins are reminded while old records are kept forever.
- Decided: Matt, 13 October 2026 (#107); reminder #117
- Code: `db:purge_expired_records`, `db:admin_set_record_retention`
- Tests: `supabase/tests/record-retention.sql::nothing removed while off`, `supabase/tests/record-retention.sql::purge while off reports off`, `supabase/tests/retention-choices.sql::purge off while unsaved`
- Guide: [Record keeping](../user-guide.md#record-keeping)
- Manual: `keeping-records`

### REC-3 The nightly clean-up says when it last ran
The nightly clean-up (the `purge-expired-injuries` edge function, on a GitHub schedule) records each run: when, whether it finished, where it stopped, what it removed. Admins see when it last ran and get a to-do when "Remove old records" is on and it hasn't finished for 2 days. The status never shows what was removed.
- Decided: Matt, 23 October 2026 (#176, C16: "Record runs, warn admins")
- Code: `db:record_purge_run`, `db:removal_run_status`, `src/lib/purge-runs.ts`, `.github/workflows/purge-expired-injuries.yml`
- Tests: `supabase/tests/purge-runs.sql::not overdue while Remove old records is off`, `supabase/tests/purge-runs.sql::switched on 49 hours ago, never run: overdue`, `supabase/tests/purge-runs.sql::the status never shows what was removed`, `src/lib/__tests__/purge-runs.test.ts`
- Guide: [Record keeping](../user-guide.md#record-keeping)
- Manual: `keeping-records`

### REC-4 Leaving members' safeguarding evidence stays
When a member is deleted, their attendance marks, training certificates (with files), message receipts, consents, code of conduct acceptances, policy acknowledgements, exemptions, stand-downs, Screening Unit notices, guardian link history and record views stay under their old id with their name, until their own keep period removes them. Injury records stay too (INJ-10).
- Decided: Matt, 17 October 2026, thread "Any data not covered by existing purge rules?" (#146)
- Code: `db:keep_records_of_leaving_member`, `db:keep_safeguarding_records_of_deleted_member`
- Tests: `supabase/tests/retention-gaps.sql::attendance mark kept with name`, `supabase/tests/retention-gaps.sql::certificate kept with its file`, `supabase/tests/retention-gaps.sql::conduct acceptance kept`, `supabase/tests/retention-gaps.sql::exemption kept and ended`
- Guide: [Record keeping](../user-guide.md#record-keeping)
- Manual: `keeping-records`

### REC-5 People who never became members are removed
Join requests turned down 90 days ago, requests left unanswered for 90 days, and temporary helpers a year after their end date are removed. Admins get a list and a to-do for members with no squad, team or club role for 2 years.
- Decided: Matt, 17 October 2026 (#146)
- Code: `db:admin_inactive_members`, `db:purge_expired_records`
- Tests: `supabase/tests/retention-gaps.sql`
- Guide: [Record keeping](../user-guide.md#record-keeping)
- Manual: `keeping-records`

### REC-6 Legal hold
Nothing about a member named in a concern is removed while the concern stands (SG-10), including their selection rounds and medical details, their play-ups and milestones, and any tour they were on.
- Decided: Matt, 23 October 2026, customer review C7 (#172)
- Code: `db:on_legal_hold`
- Tests: `supabase/tests/legal-hold.sql::a member named in a concern is on hold`, `supabase/tests/legal-hold.sql::safeguarding records for 45 years are allowed`
- Guide: [Record keeping](../user-guide.md#record-keeping)
- Manual: `keeping-records`

### REC-7 Deleting your account
Anyone can delete their own account from My account, and admins can delete another member. Deleting removes the sign-in, profile and what hangs off it (places, guardian links, push tokens, receipts); messages they sent stay with their name, and the records in REC-4 stay. A member on legal hold can't delete their own account. Deleting an account that signed in with Apple also revokes the app's Apple sign-in (the `revoke-apple` edge function). Signing in again later means asking to join again.
- Decided: Matt, 7 October 2026 (#25); My account 26 November (#315); Apple revoke 17 November 2026 (#221)
- Code: `db:delete_my_account`, `db:admin_delete_member`, `db:delete_member_now`, `supabase/functions/revoke-apple/index.ts`, `supabase/functions/revoke-apple/revoke.ts`, `src/app/delete-account.tsx`, `.github/workflows/revoke-apple-function.yml`
- Tests: `supabase/tests/legal-hold.sql::Kai, not on hold, can delete their own account`, `supabase/tests/access-guards.sql::deleting a member at once is not for members`, `supabase/functions/revoke-apple/__tests__/revoke.test.ts`, `src/__tests__/account-screens.test.tsx::opens the delete screen from Delete my account, deleting nothing itself`
- Guide: [Deleting your account](../user-guide.md#deleting-your-account)
- Manual: `delete-account`, `your-account`

### REC-8 FirstPass's promises about a club's data
FirstPass tells a club's admins within 72 hours of learning their data may have been exposed; makes a full copy of a club's data within 14 days of a written request (not a button in the app, so no one admin can take every child's records); keeps a log by hand each time FirstPass opens a club's data and emails the admins; and deletes the club's project only once the club confirms it has its copy.
- Decided: Matt, 23 October 2026 (#176, customer review C12, C13, C15)
- Code: `docs/data-handling.md::Within 14 days`, `scripts/export-club-data.sh`
- Tests: `scripts/test-export-club-data.sh`
- Guide: [13. Your club's data](../user-guide.md#13-your-clubs-data)
- Manual: `club-data`
