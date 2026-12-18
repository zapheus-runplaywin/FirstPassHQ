-- An admin records their own date of birth (Matt, 18 December 2026).
--
-- The first admin had no date of birth on record and nobody else to enter
-- it, so they couldn't be given the athlete role. An admin may now record
-- their own date when it makes them 18 or over and no other admin has
-- recorded one for them. It is kept as recorded by themselves, and every
-- other admin is told, so it can be checked against PlayHQ or ID. A date
-- under 18, or a change to one another admin recorded, still needs another
-- admin (admin_set_member_details).
--
-- Additive: one new function. admin_set_member_details is unchanged, so an
-- app without this update behaves as before.

begin;

create or replace function public.admin_set_my_date_of_birth(p_date_of_birth date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_name text;
  v_message_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can record their own date of birth here';
  end if;
  select * into v_me from public.profiles where id = auth.uid();
  if not found or v_me.status <> 'approved' then
    raise exception 'Only admins can record their own date of birth here';
  end if;
  if p_date_of_birth is null then
    raise exception 'Enter your date of birth';
  end if;
  if p_date_of_birth > public.club_today() or p_date_of_birth < date '1900-01-01' then
    raise exception 'That date of birth doesn''t look right';
  end if;
  if public.is_minor(p_date_of_birth, false) then
    raise exception 'A date of birth under 18 is recorded by another admin';
  end if;
  if v_me.date_of_birth is not null
     and v_me.date_of_birth_recorded_by is distinct from auth.uid() then
    raise exception 'Another admin recorded your date of birth. Ask another admin to correct it';
  end if;
  if v_me.date_of_birth is not distinct from p_date_of_birth then
    return;
  end if;

  update public.profiles
  set date_of_birth = p_date_of_birth,
      date_of_birth_recorded_by = auth.uid(),
      date_of_birth_recorded_at = now()
  where id = auth.uid();

  -- Nobody checked it, so every other admin is told.
  v_name := coalesce(public.member_display_name(auth.uid()), 'An admin');
  insert into public.messages (sender_id, sender_name, body, audience, audience_label)
  values (
    null,
    'Club safeguarding',
    v_name || ' recorded their own date of birth as ' || to_char(p_date_of_birth, 'DD/MM/YYYY')
    || ' on ' || to_char(public.club_today(), 'DD/MM/YYYY') || '. Nobody else has checked it. '
    || 'If it''s wrong, check it against PlayHQ or ID and correct it on their page.',
    'notice',
    'Admins'
  )
  returning id into v_message_id;
  insert into public.message_recipients (message_id, profile_id)
  select v_message_id, p.id from public.profiles p
  where p.status = 'approved'
    and p.id <> auth.uid()
    and 'admin' = any (public.roles_of(p.role, p.extra_roles))
  on conflict do nothing;
end;
$$;

revoke execute on function public.admin_set_my_date_of_birth(date) from public, anon;
grant execute on function public.admin_set_my_date_of_birth(date) to authenticated;

commit;
