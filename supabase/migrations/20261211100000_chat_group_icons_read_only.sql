-- my_chat_group_icons without a write (follow-up to 20261210200000).
--
-- The function is marked stable, so the app's call runs in a read-only
-- transaction. It found the member's groups by calling my_chat_groups(), which
-- first makes sure every automatic group exists (an insert). For a member who
-- isn't an admin that insert was refused ("cannot execute INSERT in a
-- read-only transaction"), so they never got their groups' icons and saw the
-- default one. Admins were unaffected: their half of the check comes first.
--
-- It now works out which groups the member can see with the same rule as
-- my_chat_groups(), read only, and without that function's heavier sums
-- (unread counts, latest posts). supabase/tests/chat-group-icons.sql holds the
-- two to the same groups for every kind of member.
--
-- One function replaced. No table or row changes.

begin;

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
            where m.chat_group_id = g.id and m.sender_id = auth.uid() and not public.is_stood_down()
          )
        )
      )
    );
$$;

revoke execute on function public.my_chat_group_icons() from public, anon;
grant execute on function public.my_chat_group_icons() to authenticated;

commit;
