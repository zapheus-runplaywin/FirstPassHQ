-- Adds a parent's consent to celebrate their child's milestones.
--
-- Matt (11 December 2026, thread "Add club milestones and records"): the club
-- milestones wall shows a child's milestone only while a verified parent or
-- guardian has said yes, and then only to the child's own squads and teams
-- (first name only) and their parents. The consent is used in the next
-- migration, because a new enum value can't be used in the same transaction
-- that adds it.
--
-- Additive only: one new enum value. No rows change.

alter type public.consent_kind add value if not exists 'celebrate';
