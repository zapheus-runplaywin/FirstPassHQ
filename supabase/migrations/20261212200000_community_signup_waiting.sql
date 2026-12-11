-- Adds "waiting" to the states a sign-up to a community hours opportunity can
-- be in: on the waiting list of a full opportunity.
--
-- Matt (12 December 2026, thread "Add a community hours marketplace"): "Go for
-- part 3", the waiting list, the calendar and the report (community hours
-- design, build order). The value is used in the next migration, because a new
-- enum value can't be used in the same transaction that adds it.
--
-- Additive only: one new enum value. No rows change.

alter type public.community_signup_status add value if not exists 'waiting';
