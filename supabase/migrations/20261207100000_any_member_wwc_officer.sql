-- Any member can be the WWC Registration Officer (Matt, 7 December 2026: "it
-- should be able to be appointed to any member"). Until now
-- replace_safeguarding_post (20261121300000_several_safeguarding_contacts_and_
-- about_people.sql) also required an admin or committee member for that post;
-- this drops only that extra rule. Every holder of every post still has to be
-- an approved adult with a current check who isn't a temporary helper or stood
-- down (can_be_safeguarding_contact), as the other two posts already do.
-- Additive: one replaced function. No rows are changed.

begin;

create or replace function public.replace_safeguarding_post(p_post text, p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[] := array(select distinct x from unnest(coalesce(p_ids, '{}')) x where x is not null);
  v_first uuid := (select x from unnest(coalesce(p_ids, '{}')) with ordinality u (x, n) where x is not null order by n limit 1);
  v_label text := case p_post
    when 'child_safety_officer' then 'Child Safety Officer'
    when 'complaints_manager' then 'Complaints Manager'
    else 'WWC Registration Officer' end;
  v_new uuid;
begin
  if cardinality(v_ids) > 5 then
    raise exception 'Name up to 5 people as %', v_label;
  end if;
  for v_new in
    select x from unnest(v_ids) x
    where not public.holds_safeguarding_post(p_post, x)
  loop
    if not public.can_be_safeguarding_contact(v_new) then
      raise exception 'Each % must be an approved adult with a current Working With Children Check', v_label;
    end if;
  end loop;

  delete from public.safeguarding_post_holders h
  where h.post = p_post and not (h.profile_id = any (v_ids));
  insert into public.safeguarding_post_holders (post, profile_id, added_by)
  select p_post, x, auth.uid() from unnest(v_ids) x
  on conflict (post, profile_id) do nothing;

  if p_post = 'child_safety_officer' then
    update public.safeguarding_settings set child_safety_officer_id = v_first where id;
  elsif p_post = 'complaints_manager' then
    update public.safeguarding_settings set complaints_manager_id = v_first where id;
  else
    update public.safeguarding_settings set wwc_officer_id = v_first where id;
  end if;
end;
$$;

revoke execute on function public.replace_safeguarding_post(text, uuid[]) from public, anon, authenticated;

commit;
