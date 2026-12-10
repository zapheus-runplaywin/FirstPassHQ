-- A member pins up to five chat groups to the top of their Inbox, up from
-- three (Matt, 10 December 2026: "Allow a user to pin more than 3 groups,
-- make it 5 max"; docs/specs/messages-and-chat.md, MSG-5).
--
-- Only the limit and its message change. No table, column or row changes, so
-- nothing already pinned moves.
begin;

create or replace function public.set_chat_group_pinned(p_group_id uuid, p_pinned boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if not public.chat_groups_on() then
    raise exception 'Chat groups are turned off for the club';
  end if;
  if p_pinned is null then
    raise exception 'Choose pinned or not';
  end if;
  if not exists (select 1 from public.chat_groups where id = p_group_id) then
    raise exception 'That group doesn''t exist';
  end if;
  if p_pinned then
    if not exists (
      select 1 from public.chat_group_pinned where group_id = p_group_id and profile_id = auth.uid()
    ) and (select count(*) from public.chat_group_pinned where profile_id = auth.uid()) >= 5 then
      raise exception 'You can pin up to 5 groups. Unpin one first.';
    end if;
    insert into public.chat_group_pinned (group_id, profile_id)
    values (p_group_id, auth.uid())
    on conflict do nothing;
  else
    delete from public.chat_group_pinned where group_id = p_group_id and profile_id = auth.uid();
  end if;
end;
$$;

revoke execute on function public.set_chat_group_pinned(uuid, boolean) from public, anon;
grant execute on function public.set_chat_group_pinned(uuid, boolean) to authenticated;

commit;
