-- A new kind of line in an injury's history: a rehab plan is set (INJ-20).
-- On its own, because a new enum value can't be used in the transaction that
-- adds it. Additive: no stored row changes.
alter type public.injury_update_kind add value if not exists 'rehab_set';
