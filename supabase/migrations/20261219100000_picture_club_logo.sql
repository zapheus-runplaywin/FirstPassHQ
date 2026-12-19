-- The club's logo as a member's picture (Matt, 19 December 2026: "Include
-- the club logo as an option also").
--
-- A member may now pick the club's own logo as their picture, as well as an
-- emoji from the set list. It is stored as the word 'club' in
-- profiles.picture_emoji and follows every rule an emoji does
-- (20261217300000_picture_emoji.sql): members under 18 only while
-- "Emoji pictures for under 18s" is on, shown only where the member's name
-- already shows, and opening nothing. The app shows it only while the club
-- has uploaded its own logo, and the member's initials otherwise.
--
-- Child safety (docs/security/privacy-and-social-media-assessment-2026-10-13.md,
-- section 2, "Emoji pictures", 19 December 2026): the club's logo is the same
-- for every member who picks it and says nothing about what a child looks
-- like or who they are; it is no photo and no upload.
--
-- Additive: the set list gains one choice, so every stored picture stays on
-- it and the check on profiles still holds. No stored rows change.

begin;

-- Keep in step with PICTURE_CHOICES in src/lib/picture-emoji.ts
-- (src/lib/__tests__/picture-emoji.test.ts compares them).
create or replace function public.picture_emoji_choices()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array[
    '🐶', '🐱', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐸', '🐧', '🦉', '🦅', '🐬', '🐢', '🦘', '🐝',
    '🏀', '🏐', '⚽', '🏈', '🏉', '🎾', '🏏', '🏑', '🏆', '🥇',
    '⭐', '🌈', '🔥', '⚡', '🌊', '🌻', '🍀', '🌙', '🌟',
    '🚀', '🎸', '🎯', '🍕', '🎨',
    'club'
  ]::text[];
$$;

revoke execute on function public.picture_emoji_choices() from public, anon;
grant execute on function public.picture_emoji_choices() to authenticated;

comment on column public.profiles.picture_emoji is
  'The member''s picture: an emoji from picture_emoji_choices(), or ''club'' for the club''s own logo. Shown only while picture_emoji_allowed() says so. Set with set_my_picture_emoji.';

commit;
