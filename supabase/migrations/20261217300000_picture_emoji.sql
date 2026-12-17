-- An emoji as a member's picture (Matt, 17 December 2026: "Allow generic
-- emojis for members to use as a profile pic"; picked "Everyone, admin switch
-- for kids").
--
-- A member picks one emoji from a set list as their picture. It shows in the
-- round circle before their name on Today and, in place of their initials,
-- beside their name in Messages and chat groups. Nothing else: no photos, no
-- uploads, no profile to open, and tapping someone's picture does nothing.
--
-- Members 18 and over may always pick one. Members under 18 may pick one only
-- while the club's switch features.pictureEmojiUnder18 is on ("Emoji
-- pictures for under 18s" in Club features). It starts off. Parents and
-- guardians are adults. Turning the switch off hides every child's emoji at
-- once (nothing is deleted) and turning it back on brings them back.
--
-- Child safety (docs/security/privacy-and-social-media-assessment-2026-10-13.md,
-- section 2, "Emoji pictures", assessed 17 December 2026): an emoji from the
-- club's set list shows nothing of what a child looks like or who they are,
-- can't be uploaded, searched or found, and opens nothing; it shows only where
-- the child's name already shows to people who already get their messages.
--
-- Additive: one new nullable column on profiles (members change it only
-- through set_my_picture_emoji), new functions. No stored rows change.

begin;

-- The set list. Generic and the same for every club: animals, sport, nature
-- and a few things, never a face, a flag, a skin tone or a hand sign. Keep it
-- in step with PICTURE_EMOJI in src/lib/picture-emoji.ts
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
    '🚀', '🎸', '🎯', '🍕', '🎨'
  ]::text[];
$$;

revoke execute on function public.picture_emoji_choices() from public, anon;
grant execute on function public.picture_emoji_choices() to authenticated;

alter table public.profiles add column if not exists picture_emoji text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_picture_emoji_from_list' and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles add constraint profiles_picture_emoji_from_list
      check (picture_emoji is null or picture_emoji = any (public.picture_emoji_choices()));
  end if;
end $$;

comment on column public.profiles.picture_emoji is
  'The emoji the member picked as their picture, from picture_emoji_choices(). Shown only while picture_emoji_allowed() says so. Set with set_my_picture_emoji.';

-- Whether a member's emoji shows, and whether they may pick one: always for
-- someone 18 or over, and for someone under 18 only while the club's
-- "Emoji pictures for under 18s" switch is on for them. Not for the app to
-- call.
create or replace function public.picture_emoji_allowed(p_profile public.profiles)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not public.is_minor(p_profile.date_of_birth, p_profile.under_17)
    or public.feature_on_for(p_profile.id, 'pictureEmojiUnder18', false);
$$;

revoke execute on function public.picture_emoji_allowed(public.profiles) from public, anon, authenticated;

-- The signed-in member picks an emoji from the set list, or none (null or
-- blank) to go back to the plain icon. Anyone may take theirs away, even
-- while the switch is off.
create or replace function public.set_my_picture_emoji(p_emoji text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_emoji text := nullif(trim(coalesce(p_emoji, '')), '');
begin
  if not public.is_approved() then
    raise exception 'Only approved members of the club can pick a picture';
  end if;
  select * into v_me from public.profiles where id = auth.uid() for update;
  if v_emoji is not null then
    if not (v_emoji = any (public.picture_emoji_choices())) then
      raise exception 'Pick one of the emoji on the list';
    end if;
    if not public.picture_emoji_allowed(v_me) then
      raise exception 'Your club hasn''t turned on emoji pictures for members under 18';
    end if;
  end if;
  update public.profiles set picture_emoji = v_emoji where id = v_me.id;
end;
$$;

revoke execute on function public.set_my_picture_emoji(text) from public, anon;
grant execute on function public.set_my_picture_emoji(text) to authenticated;

-- The pictures of the members named, for the circles beside their names in
-- Messages and chat groups: only those with one picked that shows now. An
-- approved member's app asks for the senders on its own screen; at most 500
-- at a time. Gives nothing but the emoji.
create or replace function public.member_picture_emojis(p_ids uuid[])
returns table (id uuid, emoji text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.picture_emoji
  from public.profiles p
  where public.is_approved()
    and p.id = any ((coalesce(p_ids, '{}'::uuid[]))[1:500])
    and p.picture_emoji is not null
    and public.picture_emoji_allowed(p);
$$;

revoke execute on function public.member_picture_emojis(uuid[]) from public, anon;
grant execute on function public.member_picture_emojis(uuid[]) to authenticated;

commit;
