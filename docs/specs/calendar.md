# Calendar

**Rule prefix:** CAL

## Intent

Members see the club's events in one calendar: club and committee calendars, their squad's and team's events, and PlayHQ fixtures. Calendars are shown on a need-to-know basis (Matt, 21 November 2026). Each calendar has one home, either a Microsoft 365 link the app reads or a calendar kept in the app, so the club has a single source of truth.

## Rules

### CAL-1 Twelve months each way
The calendar reaches back 12 months and no further, and Load more reaches up to 12 months ahead. Up next shows events at the same time or straight after one another together. Today, beside List and Month, always takes the calendar back to today (this week in the list, this month with today chosen in the month view).
- Decided: Matt, 7 October 2026 (#20, #51 "go back 12 months, and no further"); together 1 December 2026 (#355); Today 4 December 2026 ("add a today button to the calendar so the user can quickly get back to a known reference point")
- Code: `src/lib/calendar.ts`, `src/lib/use-events.ts`, `src/lib/today.ts`
- Tests: `src/__tests__/calendar-screens.test.tsx::Load more reaches three months further, up to 12 months ahead`, `src/__tests__/calendar-screens.test.tsx::stepping back a month loads the past 12 months, and chooses its 1st`, `src/lib/__tests__/calendar.test.ts`, `src/lib/__tests__/calendar.property.test.ts`, `src/lib/__tests__/today.test.ts::shows two events at the same time together`, `src/__tests__/calendar-screens.test.tsx::is always beside List and Month, and takes the list back to this week from another one`, `src/__tests__/calendar-screens.test.tsx::Today goes back to this month from another one`, `src/__tests__/calendar-screens.test.tsx::Today chooses today again after another day was tapped`
- Guide: [Calendar](../user-guide.md#calendar)
- Manual: `calendar`

### CAL-2 Who sees each calendar
An admin picks who sees each calendar from any mix of: everyone in the club (approved members, not temporary helpers), roles (committee, coaches, managers, physios, statisticians, athletes, parents, guests), safeguarding posts, and squads and teams. A member sees it if they match any one; admins see every calendar. A new calendar is shown to nobody but admins until the admin picks. A role counts only while usable, so a coach whose check lapsed sees only club calendars.
- Decided: Matt, 21 November 2026 (#271: "We should have a need to know basis")
- Code: `db:can_see_calendar`, `db:calendar_audience_from_columns`, `db:admin_save_calendar`, `src/lib/calendar-audience.ts`
- Tests: `supabase/tests/calendar-audiences.sql::an old club calendar is shown to nobody until an admin picks`, `supabase/tests/calendar-audiences.sql::a coach whose check lapsed sees only the club calendars (squad calendars need a check)`, `supabase/tests/calendar-audiences.sql::a guest sees the club and guests`, `supabase/tests/calendar-audiences.sql::a temporary helper sees none, as before`, `src/lib/__tests__/calendar-audience.test.ts`
- Guide: [Calendars](../user-guide.md#calendars)
- Manual: `calendars-admin`

### CAL-3 Linked calendars are checked when saved
A linked calendar must be an https:// or webcal:// link that downloads a calendar file the app can read; the link is checked when saved, and Outlook's web page link is named as the wrong one. Each calendar has a colour; squads and teams take the ones no calendar uses.
- Decided: Matt, 7 October 2026 (#3, #18 colours); link check 21 November 2026 (#267)
- Code: `src/lib/calendar-url.ts`, `src/lib/group-colours.ts`
- Tests: `src/lib/__tests__/calendar-url.test.ts::refuses something that isn’t an https:// or webcal:// link without downloading it`, `supabase/tests/calendar-audiences.sql::the link must still be https or webcal`, `src/lib/__tests__/group-colours.test.ts`, `src/__tests__/admin-calendars-fixtures.test.tsx::offers twelve colours, and says squads and teams take the ones no calendar uses`
- Guide: [Calendars](../user-guide.md#calendars)
- Manual: `calendars-admin`

### CAL-4 Squad and team events made in the app
Off until an admin turns on "Squad and team events". Then a squad's or team's coaches and managers (while they may work with children) add, change, cancel, bring back and remove its events, once or weekly; admins can for any group. Everyone in the group sees them (a child with no verified parent sees none); an event can be for coaches and managers only. The committee, other groups, guests and helpers don't see them. Team colours are set by the app, so nobody picks them.
- Decided: Matt, 27 November 2026 (#328: "admin wouldn't be controlling it, so colours might clash"), design https://claude.ai/artifact/DUJGVLaof21NwHBYKCx4vi
- Code: `db:save_team_event`, `db:team_events_between`, `db:can_manage_team_events`, `db:team_events_on`, `src/lib/team-events.ts`, `src/components/team-event-manage.tsx`
- Tests: `supabase/tests/team-events.sql::squad and team events start off`, `supabase/tests/team-events.sql::a coach whose check has lapsed sees none`, `supabase/tests/team-events.sql::the committee sees none`, `supabase/tests/team-events.sql::nobody writes to the table directly`, `src/lib/__tests__/team-events.test.ts`, `src/__tests__/team-events-screens.test.tsx::colours nobody has to pick`
- Guide: [Adding events for your squad or team](../user-guide.md#adding-events-for-your-squad-or-team)
- Manual: `team-events`

### CAL-5 Calendars kept in the app, one home each
An admin can keep a calendar in the app, new or moved in from its link (the link is read one last time, its events copied in, and the link put aside, kept). From then on it's changed in the app only. Admins manage its events. Coaches, managers and committee members who see it can suggest events when it takes suggestions; a suggestion is seen only by its maker and admins until an admin accepts or declines it.
- Decided: Matt, 27 November 2026 (#329: "an import from ics is a better starting point")
- Code: `db:admin_save_hq_calendar`, `db:admin_move_calendar_into_hq`, `db:save_hq_event`, `db:decide_event_suggestion`, `db:can_suggest_event`, `src/lib/calendar-import.ts`
- Tests: `supabase/tests/hq-calendars.sql::a calendar in the app has no link`, `supabase/tests/hq-calendars.sql::a coach suggests for the club calendar`, `supabase/tests/hq-calendars.sql::and a committee member, but not for the calendar that takes none`, `src/lib/__tests__/hq-calendar-events.test.ts`, `src/__tests__/hq-calendar-screens.test.tsx`
- Guide: [Calendars kept in the app](../user-guide.md#calendars-kept-in-the-app)
- Manual: `calendar-events-admin`, `suggesting-events`

### CAL-6 A phone link for a club-wide calendar
An admin can turn on one read-only phone link for a calendar kept in the app and shown to everyone in the club; the link is the key. It gives each event's name, time, place and whether it's cancelled, from 3 months back to 12 months ahead, never a note, who added it or a suggestion. It stops at once when turned off or reset, the calendar stops being club-wide or is deleted, or Calendar is off. The `calendar-feed` edge function serves it. Links for squad and team calendars are for later.
- Decided: Matt, 27 November 2026 (#331)
- Code: `supabase/functions/calendar-feed/index.ts`, `supabase/functions/calendar-feed/feed.ts`, `db:calendar_phone_feed`, `db:admin_set_calendar_phone_link`, `src/lib/calendar-phone-link.ts`, `.github/workflows/calendar-feed-function.yml`
- Tests: `supabase/tests/calendar-phone-links.sql::a calendar shown to the committee only can`, `supabase/tests/calendar-phone-links.sql::never a note, a reason or anyone`, `supabase/tests/calendar-phone-links.sql::the feed reaches 3 months back, no further`, `supabase/tests/calendar-phone-links.sql::the old link stops working at once`, `supabase/tests/calendar-phone-links.sql::with the Calendar feature off the link gives nothing`, `supabase/functions/calendar-feed/__tests__/feed.test.ts`, `src/lib/__tests__/calendar-phone-link.test.ts`
- Guide: [Calendars kept in the app](../user-guide.md#calendars-kept-in-the-app-1)
- Manual: `calendar-phone-link`
- Not built: phone links for squad and team calendars.

### CAL-7 This event, this and following events, or all events
A weekly event added in the app (a squad's or team's, or one on a calendar kept in the app) asks the question phone calendars ask when it is changed, cancelled, put back on or removed: this event, this and following events, or all events. Weeks that have already started stay as they were, except the one opened. The other weeks take only what was changed, so a week changed on its own keeps its other differences and a cancelled week stays cancelled; moving the day moves every week it reaches by the same number of days, on the club's clock. This and following, or all events, can also move the last week: weeks are added like the opened one (up to a year from it and 12 months from today), or the weeks after it that haven't started are removed. Who may do each is unchanged (CAL-4, CAL-5). Moving a calendar in keeps each weekly repeat (every week, by its day of the week) together; other repeats come in as separate events.
- Decided: Matt, 4 December 2026 ("Add the ability to edit or delete a single event in a series. Use common standards so it is intuitive"; yes to all six recommendations)
- Code: `db:change_team_event`, `db:change_hq_event`, `db:cancel_team_events`, `db:restore_team_events`, `db:remove_team_events`, `db:cancel_hq_events`, `db:restore_hq_events`, `db:remove_hq_events`, `db:moved_event_times`, `db:admin_move_calendar_into_hq`, `src/lib/team-events.ts`, `src/components/team-event-manage.tsx`, `src/app/event/edit.tsx`, `src/lib/calendar.ts`, `src/lib/calendar-import.ts`
- Tests: `supabase/tests/repeating-event-choices.sql::the gym week keeps its name and place, the cancelled week stays cancelled, past weeks are untouched`, `supabase/tests/repeating-event-choices.sql::each week moves two days and keeps its own name and place; past weeks don''t move`, `supabase/tests/repeating-event-choices.sql::ending it sooner removes the weeks after the new last one`, `supabase/tests/repeating-event-choices.sql::an athlete can''t change the following weeks`, `supabase/tests/repeating-event-choices.sql::nor another squad''s coach`, `supabase/tests/repeating-event-choices.sql::a coach can''t change the club calendar''s weeks`, `supabase/tests/repeating-event-choices.sql::the weekly repeat is one series`, `supabase/tests/repeating-event-choices.sql::a week moved across the start of daylight saving keeps 6 pm`, `src/lib/__tests__/team-events.test.ts::uses the words other calendars use, in their order`, `src/lib/__tests__/calendar.test.ts::keeps a weekly repeat together by its day of the week, for moving a calendar into the app`, `src/__tests__/team-events-screens.test.tsx::asks which weeks before saving a change to a weekly event`, `src/__tests__/team-events-screens.test.tsx::a new last week changes this and following events or all of them, never just this one`, `src/__tests__/hq-calendar-screens.test.tsx::an admin changes all events of a weekly one`
- Guide: [Adding events for your squad or team](../user-guide.md#adding-events-for-your-squad-or-team)
- Manual: `team-events`, `calendar-events-admin`

### CAL-8 Times are chosen with the phone's own time picker
An event's Starts and Finishes start empty, with no example time, and are chosen with the phone's own time picker: Android's clock dialog, or iPhone wheels (5-minute steps) under the times with Done, one field at a time. A blank Starts opens on 6:00 pm and a blank Finishes an hour after the start. The 1 hour, 1½ hours and 2 hours buttons stay. In a web browser, which has no picker, the times are typed as before.
- Decided: Matt, 4 December 2026 (blank fields: "give the event times a blank field instead of having an example as it is confusing"; chose "Phone's own time picker"; "I like the suggested lengths when inputting the start time. That's a time saver")
- Code: `src/components/time-field.tsx`, `src/app/event/edit.tsx`
- Tests: `src/__tests__/team-events-screens.test.tsx::starts blank, with no example time`, `src/__tests__/team-events-screens.test.tsx::on an iPhone, tapping Starts shows the wheels on 6:00 pm and takes that time`, `src/__tests__/team-events-screens.test.tsx::on Android, tapping a field opens the clock dialog and takes what’s chosen`, `src/__tests__/team-events-screens.test.tsx::the length buttons still set the finish`, `src/__tests__/team-events-screens.test.tsx::on the web, the times are typed, and a time it can’t read is refused`
- Guide: [Adding events for your squad or team](../user-guide.md#adding-events-for-your-squad-or-team)
- Manual: `team-events`

### CAL-9 Copy or move an event or series to another calendar
An event made in the app can be copied or moved to a squad, team or calendar kept in the app, for this event, this and following events or all events. A move needs the right to change the event where it is and takes only weeks that haven't started (an event that has started can only be copied); a copy needs only to see the event, can include weeks gone and leaves out cancelled weeks apart from the one opened. The destination must be a squad or team the member may change, or a calendar kept in the app: admins add to it, coaches, managers and committee members who may suggest copy there as a suggestion and can't move there. A calendar linked from Microsoft 365 and PlayHQ fixtures are never destinations (one home each); an Outlook event is copied by opening the add form filled in from it. Several weeks stay one series; "coaches and managers only" carries over between squads and teams and is dropped on a club calendar. A move tells those who saw the event where it went ("moved to 17 & Under") through the grouped event change notification (PUSH-8); the new home is not told.
- Decided: Matt, 4 December 2026 ("Add the ability to copy/move and event or series to another calendar"); the rules above were recommended to him the same day
- Code: `db:copy_or_move_events`, `db:event_scope_ids`, `db:send_event_change_pushes`, `src/app/event/copy.tsx`, `src/app/event/[id].tsx`, `src/app/event/edit.tsx`, `src/lib/event-targets.ts`, `src/lib/club-time.ts`
- Tests: `supabase/tests/copy-move-events.sql::the head coach copies all events to his team: past weeks too, the cancelled one left out`, `supabase/tests/copy-move-events.sql::an admin moves this and following events to the other squad: only weeks to come, the cancelled one still cancelled`, `supabase/tests/copy-move-events.sql::nor move one that has started`, `supabase/tests/copy-move-events.sql::the head coach can''t move an event onto the club calendar`, `supabase/tests/copy-move-events.sql::he copies it there as a suggestion`, `supabase/tests/copy-move-events.sql::a linked calendar is never a destination`, `supabase/tests/copy-move-events.sql::another squad''s coach can''t copy an event he can''t see`, `supabase/tests/event-change-pushes.sql::the squad hears where it went, and it opens the calendar`, `supabase/tests/event-change-pushes.sql::the other squad is not told about its new event`, `supabase/tests/event-change-pushes.sql::one notification for both`, `src/__tests__/team-events-screens.test.tsx::an admin moves all events of a weekly one to another team`, `src/__tests__/team-events-screens.test.tsx::a coach copies one to a club calendar as a suggestion`, `src/__tests__/team-events-screens.test.tsx::an event from another calendar is copied by opening the add form filled in from it`
- Guide: [Copying or moving an event to another calendar](../user-guide.md#copying-or-moving-an-event-to-another-calendar)
- Manual: `team-events`

### CAL-10 Month shows the chosen day's events only
Under the month grid, Month lists only the chosen day's events, never the rest of the month; List is where events show across the weeks. A day is always chosen: today when Month opens on this month, the 1st when the arrows move to another month, and the day tapped in List's week strip when switching from List and that day is in the month. Tapping a day chooses it (tapping it again keeps it), and a day with nothing on says so by name ("Nothing on today.", "Nothing on Thursday 22 October.").
- Decided: Matt, 4 December 2026 ("Change it so month view only shows the day's events if selected. It is confusing to list things that aren't on the selected day. There is a list view for showing the events like that.")
- Superseded: Month listed the whole month's events, a tapped day narrowed it, and tapping it again or "Show all of <month>" widened it back (Matt, 8 October 2026, #60), replaced by the chosen day only (4 December 2026)
- Code: `src/app/(tabs)/calendar.tsx`, `src/lib/format.ts`, `src/components/month-grid.tsx`
- Tests: `src/__tests__/calendar-screens.test.tsx::shows only today’s events to start with, never the rest of the month`, `src/__tests__/calendar-screens.test.tsx::shows a tapped day’s events only, and says when a day has none`, `src/__tests__/calendar-screens.test.tsx::keeps the day tapped in the week strip when switching to Month`, `src/lib/__tests__/format.test.ts::monthViewDay`
- Guide: [Calendar](../user-guide.md#calendar)
- Manual: `calendar`

### CAL-11 An event over several days shows on every day it covers
An event that runs over several days (all day, or timed past midnight) shows on each of those days, not only its first: a dot under each day in the month grid and week strip, in the chosen day's list in Month, and under each day in List from the day the list starts. Away from its first day it says which day it is ("Day 2 of 3"). An all-day event ends the day before its end date, as calendar files have it; a timed one ending at midnight stays on its own day. Today's Up next already counted an all-day event on each day it covers.
- Decided: Matt, 4 December 2026 ("Events that span multiple days only show on the start day. In screenshot Canberra Trip is configured across 3 days from Feb 5-7. But only shows as a dot on Feb 5")
- Code: `src/lib/format.ts`, `src/components/agenda.tsx`, `src/app/(tabs)/calendar.tsx`, `src/lib/today.ts`
- Tests: `src/__tests__/calendar-screens.test.tsx::shows on every day it covers in the month view, saying which day it is`, `src/__tests__/calendar-screens.test.tsx::is listed under each day from today, not only the day it began`, `src/lib/__tests__/format.test.ts::events over several days`
- Guide: [Calendar](../user-guide.md#calendar)
- Manual: `calendar`

### CAL-12 Holidays and tours show above Next up, not in it
An admin can mark any calendar as a **Holiday calendar** (Administration > Calendars, on its card, saved as it's switched; off for every calendar until then). Its events stay on the calendar as they are, but Today leaves them, and tours (TOUR-8), out of Next up and the list under it, and shows them instead in a small card above Next up: each holiday or tour that is on, or starts within the next 7 days, up to three, ones on now first, with which day it is ("Day 3 of 10 · until Sun 24 Jan") or when it starts ("Starts tomorrow · to Fri 8 Jan"). Tapping one opens it. Only admins change the mark; members who see the calendar read it. With Calendar off the card isn't there.
- Decided: Matt, 17 December 2026, thread "Add holiday calendar card on Today" ("Allow a calendar to be added as a holiday calendar. This doesn't show on Up Next like other calendar events. Instead add a small card above up next while there is a holiday event. Also include tours to show in this way.")
- Code: `src/lib/today.ts::awayEvents`, `src/lib/today.ts::awayLabel`, `src/lib/today.ts::upcoming`, `src/components/home/today.tsx::AwayCard`, `src/lib/use-events.ts::markHolidays`, `src/app/admin/calendars.tsx::HolidaySwitch`
- Tests: `supabase/tests/holiday-calendars.sql::a new calendar is not a holiday calendar`, `supabase/tests/holiday-calendars.sql::a coach can''t mark a calendar as holidays`, `supabase/tests/holiday-calendars.sql::nor an athlete`, `supabase/tests/holiday-calendars.sql::an athlete who sees it reads that it is a holiday calendar`, `supabase/tests/holiday-calendars.sql::renaming keeps it a holiday calendar`, `src/lib/__tests__/today.test.ts::leaves holidays and tours out of Up next and the list under it`, `src/lib/__tests__/today.test.ts::shows the one on now, then those starting within the week, soonest first`, `src/lib/__tests__/today.test.ts::a holiday or tour never shows in Up next, and everything else shows as it would without them`, `src/__tests__/today-away-card.test.tsx::shows a holiday that is on in a small card above Next up, not in Next up`, `src/__tests__/today-away-card.test.tsx::shows a tour in the card, not in Next up, and opens it`, `src/__tests__/admin-calendars-fixtures.test.tsx::marks a calendar as a holiday calendar straight away (CAL-12)`
- Guide: [Today](../user-guide.md#today), [Calendars](../user-guide.md#calendars)
- Manual: `calendars-admin`

### CAL-13 An all-day event runs from a first day to a last day, up to a year
An all-day event made in the app (a squad's or team's, or one on a calendar kept in the app) has a first day and a last day, picked from a month calendar, and can run for up to a year: its last day at most 365 days after its first, so 366 days in all. The form says how many days it runs for. A timed event stays on one day. Moving the first day keeps the event's length.
- Decided: Matt, 17 December 2026, thread "Allow events up to one year" ("Events are limited to 14 days, it should just have a start and finish date and allow anything up to 1 year.")
- Superseded: up to 14 days, chosen one day at a time (#328, 27 November 2026; never a spec rule)
- Code: `db:save_team_event`, `db:save_hq_event`, `src/lib/team-events.ts::latestLastDay`, `src/app/event/edit.tsx::DateField`
- Tests: `supabase/tests/team-events.sql::an event can run for a whole year`, `supabase/tests/team-events.sql::but not more than a year in all`, `supabase/tests/hq-calendars.sql::an all-day event can run for a whole year`, `supabase/tests/hq-calendars.sql::but not more than a year`, `src/lib/__tests__/team-events.test.ts::asks for a last day on or after the first, and up to a year in all`, `src/__tests__/team-events-screens.test.tsx::an all-day event can run for months, up to a year and no further`, `src/__tests__/team-events-screens.test.tsx::a longer event keeps its length when its first day moves`
- Guide: [Adding events for your squad or team](../user-guide.md#adding-events-for-your-squad-or-team)
- Manual: `team-events`

### CAL-14 The calendar's controls take one row, and adding is always in reach
List, Month, Today and one filter button share a row above the calendar. The filter button says which calendars are showing (All to start with); a tap opens the choices under it (All, Club, and each squad's, team's or other calendar by name) and choosing one closes them. A squad or team is one choice, whether its events come from a linked calendar, its coaches or PlayHQ. Adding is a floating button in the bottom corner, like New message in Messages: Add an event, or Suggest an event for a member who can only suggest. Only members who may add or suggest see it, and the list leaves room under its last event so the button never covers one. An event's place has its own line under the time, up to two lines long.
- Decided: Matt, 22 December 2026, UX review item 11 ("Build all 16")
- Superseded: a full-width Add an event button and a row of filter chips above the events (the same team twice when its events came from two places), and the place after the time on one line, cut short on a phone
- Code: `src/app/(tabs)/calendar.tsx`, `src/components/agenda.tsx::AgendaRow`, `src/components/messages/parts.tsx::ComposeButton`
- Tests: `src/__tests__/calendar-screens.test.tsx::keeps the filter behind one button that says what’s showing, and closes it on a choice`, `src/__tests__/calendar-screens.test.tsx::offers a team once when its training and its PlayHQ matches come from different places, and shows both`, `src/__tests__/calendar-screens.test.tsx::gives the place its own line, apart from the time`, `src/__tests__/team-events-screens.test.tsx::has one Add an event button, in the list and in the month`, `src/__tests__/hq-calendar-screens.test.tsx`
- Guide: [Calendar](../user-guide.md#calendar)
- Manual: `calendar`
