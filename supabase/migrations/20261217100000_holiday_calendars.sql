-- Holiday calendars (CAL-12, Matt 17 December 2026): an admin marks a
-- calendar as a holiday calendar. Its events stay on the calendar, but Today
-- shows them in a small card above Next up instead of in Next up.
--
-- Adds one column with a default, so every calendar stays as it was (not a
-- holiday calendar). Admins already change calendars directly under the
-- "Admins manage calendars" rule; members read the column through the rule
-- that already lets them see the calendar. No rows are read, changed or
-- deleted. Safe to re-run.

begin;

alter table public.calendars
  add column if not exists holiday boolean not null default false;

comment on column public.calendars.holiday is
  'A holiday calendar: its events show in the small card above Next up on Today, not in Next up (CAL-12).';

commit;
