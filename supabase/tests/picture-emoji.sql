-- Tests for 20261217300000_picture_emoji.sql and
-- 20261219100000_picture_club_logo.sql: an emoji, or the club's logo, as a
-- member's picture.
-- Run on a database with the migrations and seed-members.sql loaded. Prints
-- one line per check.
--
-- The rules under test, each for every kind of member, both ways:
--   - only an emoji from the set list, the club's logo ('club'), or none;
--   - adults (athletes, coaches, parents, admins) always may pick one;
--   - a member under 18 may pick one only while the club's "Emoji pictures
--     for under 18s" switch is on, which starts off; a parent is an adult;
--   - turning the switch off hides a child's emoji from everyone and deletes
--     nothing; turning it on brings it back;
--   - anyone may take theirs away, switch on or off;
--   - only approved members pick one or see others', and only the emoji;
--   - members can't write the column directly.
--
-- Casey (11) coach, Jordan (31, 14 years old), Kai (32, adult athlete),
-- Logan (41, Jordan's parent), Alex (01) admin.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.as_member(n text) returns void language sql as
$$ select set_config('request.jwt.claim.sub', case when n = '' then '' else '00000000-0000-0000-0000-0000000000' || n end, false) $$;
create or replace function pg_temp.id(n text) returns uuid language sql as
$$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create or replace function pg_temp.ok(label text, actual boolean, expected boolean) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual::text, 'null') || ')' $$;
create or replace function pg_temp.eq(label text, actual text, expected text) returns text language sql as
$$ select case when actual is not distinct from expected then 'PASS ' else 'FAIL ' end || label || ' (got ' || coalesce(actual, 'null') || ')' $$;
create or replace function pg_temp.pick(emoji text) returns text language plpgsql as
$$ begin perform public.set_my_picture_emoji(emoji); return 'picked';
   exception when others then return 'refused: ' || sqlerrm; end $$;
-- The pictures the signed-in member sees for these members, such as
-- "Casey 🐶, Jordan 🦘".
create or replace function pg_temp.seen(names text[]) returns text language sql as
$$ select coalesce(string_agg(split_part(p.full_name, ' ', 1) || ' ' || e.emoji, ', ' order by p.full_name), '')
   from public.member_picture_emojis(array(select pg_temp.id(n) from unnest(names) n)) e
   join public.profiles p on p.id = e.id $$;
create or replace function pg_temp.stored(n text) returns text language sql security definer as
$$ select picture_emoji from public.profiles where id = pg_temp.id(n) $$;
create or replace function pg_temp.features(patch jsonb) returns void language sql security definer as
$$ update public.club_settings set features = coalesce(features, '{}') || patch where id $$;

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
select pg_temp.ok('anon can call none of it', bool_or(has_function_privilege('anon', f, 'execute')), false)
from unnest(array['public.set_my_picture_emoji(text)', 'public.member_picture_emojis(uuid[])',
  'public.picture_emoji_choices()', 'public.picture_emoji_allowed(public.profiles)']) f;
select pg_temp.ok('members can pick and read pictures', bool_and(has_function_privilege('authenticated', f, 'execute')), true)
from unnest(array['public.set_my_picture_emoji(text)', 'public.member_picture_emojis(uuid[])',
  'public.picture_emoji_choices()']) f;
select pg_temp.ok('the inner rule isn''t for the app to call',
  has_function_privilege('authenticated', 'public.picture_emoji_allowed(public.profiles)', 'execute'), false);
select pg_temp.ok('members can''t write the column directly',
  has_column_privilege('authenticated', 'public.profiles', 'picture_emoji', 'update'), false);
select pg_temp.eq('the set list has 40 emoji and the club''s logo', array_length(public.picture_emoji_choices(), 1)::text, '41');
select pg_temp.ok('every choice on the list is different',
  (select count(distinct e) from unnest(public.picture_emoji_choices()) e) = 41, true);
select pg_temp.eq('the club''s logo comes last', (public.picture_emoji_choices())[41], 'club');

-- ---------------------------------------------------------------------------
-- Adults always pick one, from the list only
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.eq('Casey the coach picks the dog', pg_temp.pick('🐶'), 'picked');
select pg_temp.eq('it''s saved', pg_temp.stored('11'), '🐶');
select pg_temp.eq('Casey can''t pick one off the list', pg_temp.pick('😈'), 'refused: Pick one of the emoji on the list');
select pg_temp.eq('nor any text', pg_temp.pick('Casey'), 'refused: Pick one of the emoji on the list');
select pg_temp.eq('the dog is kept', pg_temp.stored('11'), '🐶');
select pg_temp.eq('Casey swaps it for the fire', pg_temp.pick('🔥'), 'picked');
select pg_temp.eq('the fire is saved', pg_temp.stored('11'), '🔥');
select pg_temp.as_member('32');
select pg_temp.eq('Kai, an adult athlete, picks the kangaroo', pg_temp.pick('🦘'), 'picked');
select pg_temp.as_member('41');
select pg_temp.eq('Logan, a parent, picks the koala', pg_temp.pick('🐨'), 'picked');
select pg_temp.as_member('01');
select pg_temp.eq('Alex the admin picks the club''s logo', pg_temp.pick('club'), 'picked');
select pg_temp.eq('the club''s logo is saved', pg_temp.stored('01'), 'club');
select pg_temp.eq('but not in capitals or any other word', pg_temp.pick('Club'), 'refused: Pick one of the emoji on the list');
select pg_temp.eq('Alex the admin picks the trophy', pg_temp.pick('🏆'), 'picked');

-- ---------------------------------------------------------------------------
-- A member under 18: only with the switch on
-- ---------------------------------------------------------------------------
select pg_temp.as_member('31');
select pg_temp.eq('with the switch never set, Jordan (14) can''t pick one', pg_temp.pick('🐬'),
  'refused: Your club hasn''t turned on emoji pictures for members under 18');
select pg_temp.eq('nothing is saved for Jordan', pg_temp.stored('31'), null);
select pg_temp.eq('nor the club''s logo', pg_temp.pick('club'),
  'refused: Your club hasn''t turned on emoji pictures for members under 18');
select pg_temp.features('{"pictureEmojiUnder18": false}');
select pg_temp.eq('switch off: Jordan still can''t', pg_temp.pick('🐬'),
  'refused: Your club hasn''t turned on emoji pictures for members under 18');
select pg_temp.features('{"pictureEmojiUnder18": true}');
select pg_temp.eq('switch on: Jordan picks the club''s logo', pg_temp.pick('club'), 'picked');
select pg_temp.as_member('11');
select pg_temp.eq('and Casey sees it', pg_temp.seen(array['31']), 'Jordan club');
select pg_temp.as_member('31');
select pg_temp.eq('switch on: Jordan picks the dolphin', pg_temp.pick('🐬'), 'picked');
select pg_temp.eq('Jordan still can''t pick one off the list', pg_temp.pick('💋'), 'refused: Pick one of the emoji on the list');

-- ---------------------------------------------------------------------------
-- Who sees what
-- ---------------------------------------------------------------------------
select pg_temp.as_member('11');
select pg_temp.eq('switch on: Casey sees everyone''s, Jordan''s too',
  pg_temp.seen(array['01', '11', '31', '32', '41']), 'Alex 🏆, Casey 🔥, Jordan 🐬, Kai 🦘, Logan 🐨');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan sees the same', pg_temp.seen(array['11', '31', '41']), 'Casey 🔥, Jordan 🐬, Logan 🐨');
select pg_temp.as_member('11');
select pg_temp.eq('members who haven''t picked one aren''t listed', pg_temp.seen(array['13', '14']), '');
select pg_temp.features('{"pictureEmojiUnder18": false}');
select pg_temp.eq('switch off: Jordan''s is hidden from Casey', pg_temp.seen(array['11', '31']), 'Casey 🔥');
select pg_temp.as_member('41');
select pg_temp.eq('and from Jordan''s parent', pg_temp.seen(array['31', '41']), 'Logan 🐨');
select pg_temp.as_member('31');
select pg_temp.eq('and from Jordan', pg_temp.seen(array['31']), '');
select pg_temp.eq('but nothing is deleted', pg_temp.stored('31'), '🐬');
select pg_temp.eq('Jordan can''t swap it while off', pg_temp.pick('🐢'),
  'refused: Your club hasn''t turned on emoji pictures for members under 18');
select pg_temp.features('{"pictureEmojiUnder18": true}');
select pg_temp.as_member('11');
select pg_temp.eq('switch on again: Jordan''s is back', pg_temp.seen(array['31']), 'Jordan 🐬');
select pg_temp.features('{"pictureEmojiUnder18": false}');
select pg_temp.as_member('31');
select pg_temp.eq('Jordan can take theirs away while the switch is off', pg_temp.pick(null), 'picked');
select pg_temp.eq('gone', pg_temp.stored('31'), null);

select pg_temp.as_member('32');
select pg_temp.eq('Kai takes theirs away with a blank', pg_temp.pick('  '), 'picked');
select pg_temp.eq('Kai''s is gone', pg_temp.stored('32'), null);

-- ---------------------------------------------------------------------------
-- Not approved, not signed in
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, email_confirmed_at)
values ('00000000-0000-0000-0000-000000000099', 'waiting@example.test', now());
select pg_temp.as_member('99');
select pg_temp.eq('someone waiting to join can''t pick one', pg_temp.pick('🐶'),
  'refused: Only approved members of the club can pick a picture');
select pg_temp.eq('nor see anyone''s', pg_temp.seen(array['11', '41']), '');
select pg_temp.as_member('');
select pg_temp.eq('signed out: nothing', pg_temp.seen(array['11', '41']), '');

-- ---------------------------------------------------------------------------
-- The database refuses a value off the list, whoever writes it
-- ---------------------------------------------------------------------------
select pg_temp.ok('the column takes only emoji from the list', (
  select count(*) = 1 from pg_constraint
  where conname = 'profiles_picture_emoji_from_list' and conrelid = 'public.profiles'::regclass), true);
