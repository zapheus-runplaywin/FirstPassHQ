-- Inverted colours for a chat group's circle (Matt, 17 December 2026:
-- "Rather than have a solid icon, instead have the ability to invert the
-- colours so the icon is transparent on the solid colour background. Toggle
-- on or off.").
--
-- An admin switches **Invert colours** on or off for a group: on, the circle
-- is filled with the group's colour and its icon is cut out of it, showing
-- what is behind the circle. The app no longer offers the solid circle (a
-- circle of colour with nothing in it); a group that already has one keeps
-- its row as it is, and the app draws it as the group icon inverted.
-- (docs/specs/messages-and-chat.md, MSG-19.)
--
-- Additive: one column with a default, one new function. my_chat_group_icons
-- and my_chat_group are recreated with the same rows and rules and one more
-- column, inverted (a function's columns can't change in place). Nothing is
-- rewritten: every group starts not inverted.

begin;

alter table public.chat_groups add column if not exists icon_inverted boolean not null default false;

-- Switches a chat group's inverted colours on or off. Admins only.
create or replace function public.admin_set_chat_group_inverted(p_group_id uuid, p_inverted boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can choose a chat group''s icon';
  end if;
  if not public.chat_groups_on() then
    raise exception 'Chat groups are turned off for the club';
  end if;
  update public.chat_groups
    set icon_inverted = coalesce(p_inverted, false), updated_at = now()
    where id = p_group_id;
  if not found then
    raise exception 'That group doesn''t exist';
  end if;
end;
$$;

revoke execute on function public.admin_set_chat_group_inverted(uuid, boolean) from public, anon;
grant execute on function public.admin_set_chat_group_inverted(uuid, boolean) to authenticated;

-- As 20261213400000_chat_and_message_lockouts.sql, with inverted, and a
-- group that is only inverted counts as having a look.
drop function if exists public.my_chat_group_icons();

create function public.my_chat_group_icons()
returns table (group_id uuid, icon text, colour text, inverted boolean)
language sql
stable
security definer
set search_path = ''
as $function$
  select g.id, g.icon, g.colour, g.icon_inverted
  from public.chat_groups g
  where (g.icon is not null or g.colour is not null or g.icon_inverted)
    and g.deleted_at is null
    and public.chat_groups_on()
    and exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.status = 'approved'
    )
    and (
      -- Admins choose them, so are told every group's.
      public.is_admin()
      or (
        -- As my_chat_groups(): nothing for a child with no verified parent
        -- or guardian, or of a whole squad or team group that's turned off.
        not public.chat_minor_unguarded(auth.uid())
        and (g.kind <> 'team_all' or g.turned_on_at is not null)
        and (
          -- In it now: an automatic group shows once someone else is in it,
          -- and coaches and physios only when it has a physio.
          (
            auth.uid() in (select x from public.chat_group_people(g) x)
            and (g.kind = 'custom' or (select count(*) from public.chat_group_people(g) x) >= 2)
            and (g.kind <> 'team_physio' or exists (
              select 1 from public.chat_group_people(g) x
              join public.profiles p on p.id = x
              where 'physio' = any (public.roles_of(p.role, p.extra_roles))
            ))
          )
          -- Or left it, while they can still read a post in it.
          or exists (
            select 1 from public.message_recipients r
            where r.profile_id = auth.uid() and r.chat_group_id = g.id
              and public.is_message_recipient(r.message_id)
          )
          or exists (
            select 1 from public.messages m
            where m.chat_group_id = g.id and m.sender_id = auth.uid() and not public.is_stood_down() and public.has_open_account()
          )
        )
      )
    );
$function$;

revoke execute on function public.my_chat_group_icons() from public, anon;
grant execute on function public.my_chat_group_icons() to authenticated;

-- As 20261211200000_faster_chat_groups.sql, with inverted.
drop function if exists public.my_chat_group(uuid);

create function public.my_chat_group(p_group_id uuid)
returns table (
  id uuid,
  kind text,
  name text,
  team_id uuid,
  is_member boolean,
  can_post boolean,
  read_only_reason text,
  can_remove boolean,
  member_count int,
  hidden boolean,
  unread_count int,
  last_post_at timestamptz,
  last_post text,
  last_sender text,
  icon text,
  colour text,
  inverted boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.*, g.icon, g.colour, g.icon_inverted
  from public.chat_groups_seen(p_group_id) s
  join public.chat_groups g on g.id = s.id
  where p_group_id is not null;
$$;

revoke execute on function public.my_chat_group(uuid) from public, anon;
grant execute on function public.my_chat_group(uuid) to authenticated;

commit;
