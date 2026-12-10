-- An icon and a colour for a chat group (Matt, 10 December 2026: "allow a
-- custom icon instead of the 'group icon' default"; "Include block colour
-- (solid circle) as well as icons."; "Also allow icons to be different
-- colours."; "Maybe limit it to the same colours that are available for
-- calendars"; chose "Admin picks from a set list").
--
-- An admin picks, for any chat group, automatic or their own, an icon from a
-- set list (or 'solid', a solid circle of block colour) and one of the twelve
-- calendar colours; everyone in the group then sees it in place of the default
-- group icon, in the Inbox and at the top of the group. It is never a photo
-- or an upload, and it belongs to the group, not to a member, so the rule
-- against profile pictures for under 18s is untouched
-- (docs/specs/messages-and-chat.md, MSG-19). The app keeps the same lists in
-- src/lib/chat-group-icons.ts and src/constants/calendar-colors.ts.
--
-- Additive: two nullable columns, two new functions. Nothing is rewritten.

begin;

alter table public.chat_groups add column if not exists icon text;

alter table public.chat_groups drop constraint if exists chat_groups_icon_choice;
alter table public.chat_groups add constraint chat_groups_icon_choice
  check (icon is null or icon in (
    'solid', 'star', 'award', 'flag', 'target', 'heart', 'shield', 'activity',
    'calendar', 'clipboard', 'briefcase', 'bell', 'home', 'smile', 'trending-up',
    'book-open', 'camera', 'video', 'phone', 'mail', 'radio', 'grid', 'play', 'map-pin'
  ));

alter table public.chat_groups add column if not exists colour text;

alter table public.chat_groups drop constraint if exists chat_groups_colour_choice;
alter table public.chat_groups add constraint chat_groups_colour_choice
  check (colour is null or colour in (
    'yellow', 'blue', 'green', 'pink', 'orange', 'violet',
    'light_blue', 'dark_blue', 'red', 'lime', 'teal', 'magenta'
  ));

-- A solid circle is a circle of colour, so it needs one.
alter table public.chat_groups drop constraint if exists chat_groups_solid_has_colour;
alter table public.chat_groups add constraint chat_groups_solid_has_colour
  check (icon is distinct from 'solid' or colour is not null);

-- Sets a chat group's icon and colour together; null or '' takes either away.
-- Admins only.
create or replace function public.admin_set_chat_group_icon(p_group_id uuid, p_icon text, p_colour text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_icon text := nullif(btrim(coalesce(p_icon, '')), '');
  v_colour text := nullif(btrim(coalesce(p_colour, '')), '');
begin
  if not public.is_admin() then
    raise exception 'Only admins can choose a chat group''s icon';
  end if;
  if not public.chat_groups_on() then
    raise exception 'Chat groups are turned off for the club';
  end if;
  if v_icon = 'solid' and v_colour is null then
    raise exception 'Choose a colour for the solid circle';
  end if;
  begin
    update public.chat_groups set icon = v_icon, colour = v_colour, updated_at = now() where id = p_group_id;
  exception when check_violation then
    raise exception 'Choose an icon and a colour from the list';
  end;
  if not found then
    raise exception 'That group doesn''t exist';
  end if;
end;
$$;

revoke execute on function public.admin_set_chat_group_icon(uuid, text, text) from public, anon;
grant execute on function public.admin_set_chat_group_icon(uuid, text, text) to authenticated;

-- The icons of the signed-in member's chat groups: only groups they can see,
-- and only those an admin gave an icon or a colour. An admin, who chooses
-- them, is told every group's (never a deleted group's).
create or replace function public.my_chat_group_icons()
returns table (group_id uuid, icon text, colour text)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.icon, g.colour
  from public.chat_groups g
  where (g.icon is not null or g.colour is not null)
    and (
      (public.is_admin() and g.deleted_at is null)
      or g.id in (select m.id from public.my_chat_groups() m)
    );
$$;

revoke execute on function public.my_chat_group_icons() from public, anon;
grant execute on function public.my_chat_group_icons() to authenticated;

commit;
