-- member_display_name() gives a member's name, or their email when they have no
-- name saved. Any signed-in person, approved or not, who knew a member's
-- internal id could ask it straight from outside the app, though nothing in
-- the app does (found checking the Supabase Security Advisor, 1 January 2027).
--
-- Only the database's own functions need it, and each of them runs as the
-- database owner, so none of them changes. Changes who may call one function;
-- no data changes.
revoke execute on function public.member_display_name(uuid) from public, anon, authenticated;
