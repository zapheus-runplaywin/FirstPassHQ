-- Two new kinds of entry in an injury's history (Matt, 5 December 2026):
-- a physio acknowledging the report, and the athlete or a parent saying
-- whether the athlete has seen a physio, and who. What they do is in the
-- next migration, because a new enum value can't be used in the same
-- transaction that adds it.
--
-- Additive only: two new enum values. No rows change.

alter type public.injury_update_kind add value if not exists 'physio_acknowledged';
alter type public.injury_update_kind add value if not exists 'physio_seen';
