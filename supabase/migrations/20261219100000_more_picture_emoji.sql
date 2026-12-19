-- 64 more emoji for members' pictures (Matt, 19 December 2026: "Can we add
-- some more emojis?", then "Add some transport ones and more nature to get it
-- over 100"), making 104 on the set list from
-- 20261217300000_picture_emoji.sql. Animals, sport, nature, transport and a
-- few things, never a face, person, hand, flag or skin tone.
-- Every rule stays as it was (members under 18 only while "Emoji pictures
-- for under 18s" is on, shown only where the name already shows, opening
-- nothing).
--
-- Child safety (docs/security/privacy-and-social-media-assessment-2026-10-13.md,
-- section 2, "Emoji pictures", 19 December 2026): the new emoji are vetted
-- like the first 40 and say nothing about what a child looks like or who they
-- are.
--
-- Additive: the set list only gains emoji, so every stored picture stays on
-- it and the check on profiles still holds. No stored rows change.

begin;

-- Keep in step with PICTURE_EMOJI in src/lib/picture-emoji.ts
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
    '🐴', '🦄', '🐙', '🦈', '🐳', '🦋', '🐞', '🦒', '🐘', '🦓', '🐺', '🦜', '🐊', '🦔',
    '⚾', '🥎', '🏓', '🏸', '🏒', '⛳', '🎳', '🥏', '🏹', '🥅',
    '🌸', '🌵', '🌴', '🍁', '🌋', '🌺', '🍄', '🌍',
    '🎧', '🎮', '🎲', '🧩', '💎', '🎈', '🍩', '🍉',
    '🚗', '🚌', '🚑', '🚒', '🚜', '🚲', '🛵', '🚂', '🚁', '⛵', '🚤', '🛸',
    '🌲', '🌳', '🌷', '🌹', '🌼', '🍂', '🌾', '🌿', '🐚', '🌕', '🌱', '🌏'
  ]::text[];
$$;

revoke execute on function public.picture_emoji_choices() from public, anon;
grant execute on function public.picture_emoji_choices() to authenticated;

commit;
