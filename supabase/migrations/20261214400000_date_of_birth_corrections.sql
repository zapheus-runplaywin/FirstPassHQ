-- A date of birth an admin corrects to show a member is younger than they
-- said (Matt, 14 December 2026, thread "Explain under-18 date of birth
-- correction": "Fix it"; "A child pretending to be older than 13 is a big red
-- flag and must be acted upon with caution"; "ensure there is a warning to
-- make sure Admin verifies the account if it gets changed to being the
-- parent account").
--
-- 1. Under 13 by the checked date: an approved member who signs in is locked
--    (is_locked_child) until they turn 13, whoever is linked. Before, the
--    under-13 rule ran only on a first approval, so a member corrected to 12
--    would use the app once a parent was linked. A child who never signs in
--    (no_sign_in) is unchanged. lacks_verified_guardian keeps the old meaning
--    of is_locked_child (no verified parent) for the admin to-do count and
--    the "last parent left" notice.
-- 2. A correction that makes a member younger than the date they gave or had
--    (18 or over to under 18, or 13 or over to under 13) is kept in
--    date_of_birth_corrections, and every admin and Child Safety Officer is
--    sent a safeguarding notice that treats it as a red flag. Parents already
--    linked are told when it locks their child until 13. A locked child's
--    waiting screen says why (my_lock_reason).
-- 3. admin_set_guardian_email: an admin records a parent's email for a child
--    who gave none (an adult's join request keeps none).
-- 4. A block an adult made on someone later found to be under 18 no longer
--    hides them, as an adult can't block a member under 18 (MSG-11).
-- 5. admin_set_member_details refuses a date that would break the roles the
--    member holds now (a parent, guest or manager under 18, a member under 13
--    with a role other than athlete), so a refused save never leaves a new
--    date behind.
-- 6. An account corrected to under 18 becomes a parent or guardian account
--    only once an admin has verified who uses it after the correction
--    (needs_verifying_since_correction, admin_save_member); a PlayHQ or ID
--    check may then be recorded again over the earlier one, which is kept in
--    the note.
--
-- Additive: a new table, new functions, and replaced functions
-- (is_locked_child from 20261101000000, chat_minor_unguarded from
-- 20261124600000, chat_post_blocked_for_me and chat_member_blocked from
-- 20261125400000, admin_set_member_details from 20261122300000,
-- admin_record_verification from 20261013050000, admin_safety_todos from
-- 20261201100000, guardianship_changed from 20261122300000, admin_save_member
-- from 20261213100000). No rows are changed.

begin;

-- ---------------------------------------------------------------------------
-- Corrections kept
-- ---------------------------------------------------------------------------

create table if not exists public.date_of_birth_corrections (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  -- What they had told the club, or the date on record before.
  claimed_date_of_birth date not null,
  date_of_birth date not null,
  -- 'under_18' or 'under_13': the line the correction crossed.
  crossed text not null check (crossed in ('under_18', 'under_13')),
  was_approved boolean not null,
  corrected_by uuid references public.profiles (id) on delete set null,
  corrected_by_name text,
  corrected_at timestamptz not null default now()
);
create index if not exists date_of_birth_corrections_profile_idx
  on public.date_of_birth_corrections (profile_id, corrected_at desc);
comment on table public.date_of_birth_corrections is
  'Each time an admin corrected a member''s date of birth to show them under 18 or under 13 when they had said otherwise. Reached only through functions.';
alter table public.date_of_birth_corrections enable row level security;
drop policy if exists "no AI assistant sign-ins" on public.date_of_birth_corrections;
create policy "no AI assistant sign-ins" on public.date_of_birth_corrections
  as restrictive for all to authenticated
  using (not public.is_agent_session()) with check (not public.is_agent_session());
revoke all on public.date_of_birth_corrections from public, anon, authenticated;
grant all on public.date_of_birth_corrections to service_role;

-- ---------------------------------------------------------------------------
-- Who is locked
-- ---------------------------------------------------------------------------

-- An approved athlete under 18 with no approved, verified parent or guardian
-- linked: what is_locked_child meant before 14 December 2026.
create or replace function public.lacks_verified_guardian(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_profile_id and p.status = 'approved'
      and 'athlete' = any (public.roles_of(p.role, p.extra_roles))
      and public.is_minor(p.date_of_birth, p.under_17)
      and not exists (
        select 1
        from public.guardianships g
        join public.profiles gp on gp.id = g.guardian_id
        where g.athlete_id = p.id
          and gp.status = 'approved'
          and gp.verified_at is not null
          and 'guardian' = any (public.roles_of(gp.role, gp.extra_roles))
      )
  );
$$;
revoke execute on function public.lacks_verified_guardian(uuid) from public, anon, authenticated;

-- An approved athlete who signs in and is under 13 by the checked date.
create or replace function public.is_locked_under_13(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_profile_id and p.status = 'approved'
      and not p.no_sign_in
      and 'athlete' = any (public.roles_of(p.role, p.extra_roles))
      and public.is_under_13(p.date_of_birth)
  );
$$;
revoke execute on function public.is_locked_under_13(uuid) from public, anon, authenticated;

-- Locked: no verified parent or guardian yet, or under 13 and signing in
-- (until their 13th birthday, whoever is linked).
create or replace function public.is_locked_child(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.lacks_verified_guardian(p_profile_id) or public.is_locked_under_13(p_profile_id);
$$;
revoke execute on function public.is_locked_child(uuid) from public, anon, authenticated;

-- A child's groups are hidden while they're locked, for either reason.
create or replace function public.chat_minor_unguarded(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.chat_member_is_minor(p_profile_id)
    and (
      not exists (
        select 1
        from public.guardianships g
        join public.profiles gp on gp.id = g.guardian_id
        where g.athlete_id = p_profile_id
          and gp.status = 'approved'
          and gp.verified_at is not null
          and 'guardian' = any (public.roles_of(gp.role, gp.extra_roles))
      )
      or public.is_locked_under_13(p_profile_id)
    );
$$;
revoke execute on function public.chat_minor_unguarded(uuid) from public, anon, authenticated;

-- Why the signed-in member is locked: 'under_13', 'date_of_birth_corrected'
-- (an admin corrected their date to show they're under 18), 'no_guardian',
-- or null when they aren't.
create or replace function public.my_lock_reason()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when auth.uid() is null or not public.is_locked_child(auth.uid()) then null
    when public.is_locked_under_13(auth.uid()) then 'under_13'
    when exists (select 1 from public.date_of_birth_corrections c where c.profile_id = auth.uid())
      then 'date_of_birth_corrected'
    else 'no_guardian'
  end;
$$;
revoke execute on function public.my_lock_reason() from public, anon;
grant execute on function public.my_lock_reason() to authenticated;

-- ---------------------------------------------------------------------------
-- A parent's account after a correction
-- ---------------------------------------------------------------------------

-- Whether the member's date of birth was corrected to under 18 or 13 and no
-- admin has verified who uses the account since.
create or replace function public.needs_verifying_since_correction(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.date_of_birth_corrections c
    join public.profiles p on p.id = c.profile_id
    where c.profile_id = p_profile_id
      and (p.verified_at is null or p.verified_at <= c.corrected_at)
  );
$$;
revoke execute on function public.needs_verifying_since_correction(uuid) from public, anon, authenticated;

-- For the admin's member page: the last correction, and whether the account
-- needs verifying again before it can be a parent or guardian account.
create or replace function public.admin_date_of_birth_corrections(p_profile_id uuid)
returns table (
  claimed_date_of_birth date,
  date_of_birth date,
  crossed text,
  corrected_by_name text,
  corrected_at timestamptz,
  needs_verifying boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.claimed_date_of_birth, c.date_of_birth, c.crossed, c.corrected_by_name, c.corrected_at,
    public.needs_verifying_since_correction(c.profile_id)
  from public.date_of_birth_corrections c
  where c.profile_id = p_profile_id and public.is_admin()
  order by c.corrected_at desc;
$$;
revoke execute on function public.admin_date_of_birth_corrections(uuid) from public, anon;
grant execute on function public.admin_date_of_birth_corrections(uuid) to authenticated;

-- A PlayHQ or ID check, as in 20261013050000. An existing verification is
-- never overwritten, except one from before a correction to a child's date
-- of birth: it is checked again, and the earlier one is kept in the note.
create or replace function public.admin_record_verification(
  p_profile_id uuid,
  p_method text,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note text := nullif(trim(p_note), '');
begin
  if not public.is_admin() then
    raise exception 'Only admins can verify members';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'Ask another admin to verify you';
  end if;
  if p_method is null or p_method not in ('playhq', 'id_sighted') then
    raise exception 'Choose how you checked who they are';
  end if;
  if v_note is null then
    raise exception 'Write what you checked, for example which PlayHQ registration matched';
  end if;
  if length(v_note) > 500 then
    raise exception 'Keep the note under 500 characters';
  end if;
  update public.profiles
  set verified_at = now(), verified_by = auth.uid(),
      verification_method = p_method,
      verification_note = case
        when verified_at is null then v_note
        else v_note || ' (Verified again after their date of birth was corrected. Before: '
          || coalesce(verification_method, 'unknown') || ' on '
          || to_char(verified_at at time zone public.club_timezone(), 'DD/MM/YYYY')
          || coalesce(': ' || verification_note, '') || ')'
      end
  where id = p_profile_id
    and (verified_at is null or public.needs_verifying_since_correction(p_profile_id));
  if not found then
    raise exception 'They''re already verified, or not a member';
  end if;
  delete from public.verification_codes where profile_id = p_profile_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Blocks
-- ---------------------------------------------------------------------------

-- As in 20261125400000. An adult's block on someone under 18 doesn't count:
-- an adult can't block a member under 18, and one found to be a child after
-- the block (their date of birth corrected) is no longer hidden by it.
create or replace function public.chat_post_blocked_for_me(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.messages m
    join public.chat_blocks b
      on b.blocked_id = m.sender_id and b.blocker_id = auth.uid() and b.unblocked_at is null
    where m.id = p_message_id
      and m.audience = 'chat'
      and not (public.chat_member_is_minor(b.blocked_id) and not public.chat_member_is_minor(b.blocker_id))
  );
$$;
revoke execute on function public.chat_post_blocked_for_me(uuid) from public, anon, authenticated;

create or replace function public.chat_member_blocked(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.chat_blocks b
    where b.blocker_id = auth.uid() and b.blocked_id = p_profile_id and b.unblocked_at is null
      and not (public.chat_member_is_minor(b.blocked_id) and not public.chat_member_is_minor(b.blocker_id))
  );
$$;

-- ---------------------------------------------------------------------------
-- A parent's email for a child
-- ---------------------------------------------------------------------------

-- Records, or clears, the email of a parent or guardian for an athlete under
-- 18, so an admin can reach them. Used when an admin corrects an adult's date
-- of birth: an adult's join request keeps no parent's email.
create or replace function public.admin_set_guardian_email(p_profile_id uuid, p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
begin
  if not public.is_admin() then
    raise exception 'Only admins can change members';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'Ask another admin to change your details';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = p_profile_id
      and public.is_minor(p.date_of_birth, p.under_17)
  ) then
    raise exception 'Only members under 18 have a parent or guardian''s email';
  end if;
  if v_email is not null
     and (v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254) then
    raise exception 'That parent or guardian email doesn''t look right';
  end if;
  update public.profiles set guardian_email = v_email where id = p_profile_id;
end;
$$;
revoke execute on function public.admin_set_guardian_email(uuid, text) from public, anon;
grant execute on function public.admin_set_guardian_email(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Recording a date of birth
-- ---------------------------------------------------------------------------

-- As in 20261122300000, plus: a date that breaks the roles they hold now is
-- refused before anything is saved, and a date that makes them younger than
-- they said is kept and sent to admins and Child Safety Officers as a red
-- flag (and to their parents, when it locks them until 13).
create or replace function public.admin_set_member_details(
  p_profile_id uuid,
  p_date_of_birth date,
  p_wwcc_number text,
  p_wwcc_expires_on date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_number text := nullif(upper(trim(p_wwcc_number)), '');
  v_member public.profiles;
  v_new_card boolean;
  v_roles public.app_role[];
  v_problem text;
  v_claimed date;
  v_crossed text;
  v_name text;
  v_by text := coalesce(public.member_display_name(auth.uid()), 'An admin');
  v_age int;
  v_thirteenth date;
  v_has_parent boolean;
  v_body text;
  v_message_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change members';
  end if;
  if p_date_of_birth is not null
     and (p_date_of_birth > public.club_today() or p_date_of_birth < date '1900-01-01') then
    raise exception 'That date of birth doesn''t look right';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'Ask another admin to change your date of birth or card details';
  end if;
  select * into v_member from public.profiles where id = p_profile_id;
  if not found then
    raise exception 'Member not found';
  end if;
  v_new_card := v_member.wwcc_number is distinct from v_number
    or v_member.wwcc_expires_on is distinct from p_wwcc_expires_on;
  -- Cards last three years, so a later expiry is a typing mistake.
  if v_new_card and p_wwcc_expires_on > (public.club_today() + interval '3 years')::date then
    raise exception 'A Working With Children Check lasts three years. Check the expiry date on the card';
  end if;

  -- A new date must suit the roles they hold now, or the save of their roles
  -- that follows would be refused with the new date already kept.
  if v_member.status = 'approved' and p_date_of_birth is distinct from v_member.date_of_birth then
    v_roles := public.roles_of(v_member.role, v_member.extra_roles);
    v_problem := public.role_combination_problem(v_roles, p_date_of_birth, false);
    if v_problem is null and 'guest' = any (v_roles) and public.is_minor(p_date_of_birth, false) then
      v_problem := 'Guests must be 18 or over';
    end if;
    if v_problem is null and not v_member.no_sign_in and public.is_under_13(p_date_of_birth)
       and v_roles <> array['athlete']::public.app_role[] then
      v_problem := 'Members under 13 can only be athletes';
    end if;
    if v_problem is not null
       and v_problem is distinct from public.role_combination_problem(v_roles, v_member.date_of_birth, false) then
      raise exception '%. Change their roles and save first, then correct their date of birth', v_problem;
    end if;
  end if;

  -- Younger than they said: 18 or over to under 18, or 13 or over to under
  -- 13. A child who never signs in was added with the date a parent gave.
  v_claimed := coalesce(v_member.date_of_birth, v_member.declared_date_of_birth);
  if p_date_of_birth is not null and v_claimed is not null and not v_member.no_sign_in
     and (v_member.status = 'approved' or v_member.join_requested_at is not null) then
    v_crossed := case
      when public.is_under_13(p_date_of_birth) and not public.is_under_13(v_claimed) then 'under_13'
      when public.is_minor(p_date_of_birth, false) and not public.is_minor(v_claimed, false) then 'under_18'
    end;
  end if;

  update public.profiles
  set date_of_birth_recorded_by = case
        when date_of_birth is distinct from p_date_of_birth then auth.uid()
        else date_of_birth_recorded_by
      end,
      date_of_birth_recorded_at = case
        when date_of_birth is distinct from p_date_of_birth then now()
        else date_of_birth_recorded_at
      end,
      date_of_birth = p_date_of_birth,
      wwcc_number = v_number,
      wwcc_expires_on = p_wwcc_expires_on,
      -- A different card hasn't been validated or linked yet.
      wwcc_validated_at = case when v_new_card then null else wwcc_validated_at end,
      wwcc_validated_by = case when v_new_card then null else wwcc_validated_by end,
      wwcc_validation_method = case when v_new_card then null else wwcc_validation_method end,
      wwcc_unit_linked_at = case when v_new_card then null else wwcc_unit_linked_at end
  where id = p_profile_id;

  if v_crossed is null then
    return;
  end if;

  insert into public.date_of_birth_corrections (
    profile_id, claimed_date_of_birth, date_of_birth, crossed, was_approved, corrected_by, corrected_by_name
  )
  values (
    p_profile_id, v_claimed, p_date_of_birth, v_crossed, v_member.status = 'approved', auth.uid(), v_by
  );

  -- A child giving an older age is a red flag (Matt, 14 December 2026): every
  -- admin and Child Safety Officer is told at once.
  v_name := coalesce(public.member_display_name(p_profile_id), 'A member');
  v_age := extract(year from age(public.club_today(), p_date_of_birth))::int;
  v_thirteenth := (p_date_of_birth + interval '13 years')::date;
  v_has_parent := not public.lacks_verified_guardian(p_profile_id)
    and exists (select 1 from public.guardianships g where g.athlete_id = p_profile_id);
  v_body := 'Safeguarding red flag. ' || v_name || ' told the club they were born on '
    || to_char(v_claimed, 'DD/MM/YYYY') || ', but ' || v_by || ' checked and recorded '
    || to_char(p_date_of_birth, 'DD/MM/YYYY') || ' on ' || to_char(public.club_today(), 'DD/MM/YYYY')
    || ', so they are ' || v_age || '. '
    || case
      when v_crossed = 'under_13' and v_member.status = 'approved' then
        'FirstPass HQ is for members aged 13 and over, so their app is locked until they turn 13 on '
        || to_char(v_thirteenth, 'DD/MM/YYYY') || ', whoever is linked to them. '
      when v_crossed = 'under_13' then
        'FirstPass HQ is for members aged 13 and over: decline their request to join. '
      when v_member.status = 'approved' then
        'They’re under 18 with no verified parent or guardian linked, so their app is locked: they '
        || 'see only a link code to share with a parent or guardian. '
      else
        'Approve them only as an athlete under 18: they stay locked until a verified parent or '
        || 'guardian is linked. '
    end
    || 'A child giving an older age must be handled with care. Contact their parent or guardian, '
    || 'check who has been in touch with them through the club, and raise a concern if anything '
    || 'worries you. If the account turns out to be a parent’s, verify who uses it again before '
    || 'making it a parent or guardian account.';

  insert into public.messages (sender_id, sender_name, body, audience, audience_label)
  values (null, 'Club safeguarding', v_body, 'notice', 'Admins and Child Safety Officers')
  returning id into v_message_id;
  insert into public.message_recipients (message_id, profile_id)
  select v_message_id, p.id from public.profiles p
  where p.status = 'approved'
    and (
      'admin' = any (public.roles_of(p.role, p.extra_roles))
      or exists (
        select 1 from public.safeguarding_post_holders h
        where h.profile_id = p.id and h.post = 'child_safety_officer'
      )
    )
  on conflict do nothing;

  -- Parents already linked learn that their child is locked until 13.
  if v_crossed = 'under_13' and v_member.status = 'approved' and v_has_parent then
    insert into public.messages (sender_id, sender_name, body, audience, audience_label)
    values (
      null,
      'Club safeguarding',
      v_by || ' corrected ' || v_name || '’s date of birth to ' || to_char(p_date_of_birth, 'DD/MM/YYYY')
      || ' after checking it. FirstPass HQ is for members aged 13 and over, so ' || v_name
      || '’s app is locked until they turn 13 on ' || to_char(v_thirteenth, 'DD/MM/YYYY')
      || '. You still see their records and the club’s messages to them in the Family tab. '
      || 'If this isn''t right, tell the club''s Child Safety Officer or an admin.',
      'notice',
      'Parents and guardians of ' || v_name
    )
    returning id into v_message_id;
    insert into public.message_recipients (message_id, profile_id)
    select v_message_id, g.guardian_id
    from public.guardianships g
    join public.profiles gp on gp.id = g.guardian_id and gp.status = 'approved'
    where g.athlete_id = p_profile_id
    on conflict do nothing;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Replaced to keep their meaning: "no verified parent", not "locked"
-- ---------------------------------------------------------------------------

-- As in 20261201100000, counting children with no verified parent or guardian
-- (lacks_verified_guardian), not children locked until 13 who have one.
CREATE OR REPLACE FUNCTION public.admin_safety_todos()
 RETURNS TABLE(wwcc_missing integer, wwcc_expiring integer, minors_without_guardian integer, turning_18 integer, exemptions_ending integer, athletes_without_date_of_birth integer, wwcc_to_validate integer, wwcc_to_link integer, notices_to_report integer, wwc_officer_missing integer, wwcc_people integer, child_safety_officer_missing integer, complaints_manager_missing integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with members as (
    select p.*, public.roles_of(p.role, p.extra_roles) as roles,
      -- A temporary helper needs a check only while helping: not before
      -- their first day, nor after their last.
      public.needs_wwcc(public.roles_of(p.role, p.extra_roles), p.wwcc_exempt_reason)
        and not (p.role = 'volunteer'
          and (p.volunteer_until < public.club_today() or p.volunteer_from > public.club_today()))
        -- The admin's own check is for another admin to record, validate and
        -- register: they get "Add your Working With Children Check" instead.
        and p.id is distinct from auth.uid() as needs_check
    from public.profiles p
    where p.status = 'approved' and public.is_admin()
  )
  select
    count(*) filter (
      where m.needs_check and not public.is_cleared(m.id)
    )::int,
    count(*) filter (
      where m.needs_check
        and public.has_current_wwcc(m.id)
        and m.wwcc_expires_on < public.club_today() + 60
        and not (m.role = 'volunteer' and m.wwcc_expires_on >= m.volunteer_until)
    )::int,
    -- Locked: under 18 with no approved, verified parent or guardian linked.
    count(*) filter (
      where 'athlete' = any (m.roles) and public.is_minor(m.date_of_birth, m.under_17)
        and public.lacks_verified_guardian(m.id)
    )::int,
    count(*) filter (
      where 'athlete' = any (m.roles) and m.date_of_birth is not null
        and public.is_minor(m.date_of_birth, m.under_17)
        and m.date_of_birth <= public.club_today() - interval '18 years' + interval '30 days'
    )::int,
    count(*) filter (
      where m.needs_check
        and not public.has_current_wwcc(m.id)
        and exists (
          select 1 from public.volunteer_exemption_state(m.id) s
          where s.valid and s.ends_on < public.club_today() + 60
            and s.basis not in ('short_term_visitor', 'national_event')
            and not (m.role = 'volunteer' and s.ends_on > m.volunteer_until)
        )
    )::int,
    count(*) filter (
      where 'athlete' = any (m.roles) and m.date_of_birth is null
    )::int,
    count(*) filter (
      where m.needs_check
        and public.has_current_wwcc(m.id)
        and (m.wwcc_validated_at is null or m.wwcc_validated_at < now() - interval '1 year')
    )::int,
    count(*) filter (
      where m.needs_check
        and public.has_current_wwcc(m.id)
        and m.wwcc_unit_linked_at is null
    )::int,
    (select count(*) from public.screening_notices n
     where n.kind in ('interim_negative_notice', 'negative_notice', 'interstate_decision', 'card_cancelled')
       and n.governing_body_told_on is null and public.is_admin())::int,
    (select count(*) from (select 1) one
     where public.is_admin() and not exists (
       select 1 from public.safeguarding_post_holders h where h.post = 'wwc_officer'))::int,
    -- Members behind wwcc_missing, wwcc_expiring, wwcc_to_validate or
    -- wwcc_to_link, each counted once. Keep these in step with those counts.
    count(*) filter (
      where m.needs_check and (
        not public.is_cleared(m.id)
        or (public.has_current_wwcc(m.id) and (
          (m.wwcc_expires_on < public.club_today() + 60
            and not (m.role = 'volunteer' and m.wwcc_expires_on >= m.volunteer_until))
          or m.wwcc_validated_at is null
          or m.wwcc_validated_at < now() - interval '1 year'
          or m.wwcc_unit_linked_at is null))
      )
    )::int,
    (select count(*) from (select 1) one
     where public.is_admin() and not public.safeguarding_post_filled('child_safety_officer'))::int,
    (select count(*) from (select 1) one
     where public.is_admin() and not public.safeguarding_post_filled('complaints_manager'))::int
  from members m;
$function$;


-- As in 20261122300000: the "last parent left" notice is for a child left with
-- no verified parent or guardian, not one locked until 13.
CREATE OR REPLACE FUNCTION public.guardianship_changed()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_guardian_id uuid := case when tg_op = 'INSERT' then new.guardian_id else old.guardian_id end;
  v_athlete_id uuid := case when tg_op = 'INSERT' then new.athlete_id else old.athlete_id end;
  v_change text := case when tg_op = 'INSERT' then 'linked' else 'unlinked' end;
  v_guardian text := coalesce(public.member_display_name(v_guardian_id), 'A former member');
  v_athlete public.profiles;
  v_athlete_name text := coalesce(public.member_display_name(v_athlete_id), 'A former member');
  v_by text := public.member_display_name(auth.uid());
  v_reason text := nullif(current_setting('app.guardian_reason', true), '');
  v_recipients uuid[];
  v_message_id uuid;
begin
  insert into public.guardianship_history (
    guardian_id, guardian_name, athlete_id, athlete_name, change, reason, changed_by, changed_by_name
  )
  values (
    v_guardian_id, v_guardian, v_athlete_id, v_athlete_name, v_change, v_reason, auth.uid(), v_by
  );

  -- Linked: their request to be linked is done.
  if tg_op = 'INSERT' then
    delete from public.guardian_link_requests
    where guardian_id = new.guardian_id and athlete_id = new.athlete_id;
  end if;

  -- No notice when the child is leaving or has left the club, or isn't
  -- approved.
  select * into v_athlete from public.profiles where id = v_athlete_id;
  if v_athlete.id is null or v_athlete.status <> 'approved'
     or v_athlete_id::text = current_setting('app.deleting_profile', true) then
    return null;
  end if;

  -- The child's last verified parent or guardian went (unlinked, no longer
  -- approved, or deleted their account), so the child is locked again: every
  -- admin is told.
  if tg_op = 'DELETE'
     and exists (select 1 from public.profiles where id = v_guardian_id and verified_at is not null)
     and public.lacks_verified_guardian(v_athlete_id) then
    insert into public.messages (sender_id, sender_name, body, audience, audience_label)
    values (
      null,
      'Club safeguarding',
      case when v_athlete.no_sign_in then
        -- A child who doesn't use the app has no app to lock and no link
        -- code: only an admin can link another parent or guardian.
        v_athlete_name || ' is under 18, doesn’t use the app, and no longer has a verified parent '
        || 'or guardian linked (' || v_guardian || ' was the last). Nobody can report their '
        || 'absences or injuries, give consent or answer surveys for them until one is. Link '
        || 'another parent or guardian from ' || v_athlete_name || '’s page in Members.'
      else
        v_athlete_name || ' is under 18 and no longer has a verified parent or guardian linked ('
        || v_guardian || ' was the last). Their app is locked until one is: they see only a link '
        || 'code to share with a parent or guardian. Approve the parent or guardian who enters it, '
        || 'or link one from ' || v_athlete_name || '’s page in Members.'
      end,
      'notice',
      'Admins'
    )
    returning id into v_message_id;
    insert into public.message_recipients (message_id, profile_id)
    select v_message_id, p.id from public.profiles p
    where p.status = 'approved' and 'admin' = any (public.roles_of(p.role, p.extra_roles))
    on conflict do nothing;
  end if;

  select coalesce(array_agg(g.guardian_id), '{}') into v_recipients
  from public.guardianships g
  join public.profiles p on p.id = g.guardian_id and p.status = 'approved'
  where g.athlete_id = v_athlete_id;
  if cardinality(v_recipients) = 0 then
    return null;
  end if;
  if v_athlete.date_of_birth is not null
     and v_athlete.date_of_birth <= public.club_today() - interval '13 years' then
    v_recipients := v_recipients || v_athlete.id;
  end if;

  insert into public.messages (sender_id, sender_name, body, audience, audience_label)
  values (
    null,
    'Club safeguarding',
    case v_change
      when 'linked' then
        v_guardian || ' is now linked to ' || v_athlete_name || ' as a parent or guardian. '
        || 'Guardians can see ' || v_athlete_name
        || '''s injuries, check-ins, goals and messages from the club.'
      else
        v_guardian || ' is no longer linked to ' || v_athlete_name || ' as a parent or guardian.'
    end
    || case when v_by is not null
         then ' Changed by ' || v_by || ' on '
           || to_char(now() at time zone public.club_timezone(), 'DD/MM/YYYY') || '.'
         else '' end
    || ' If this isn''t right, tell the club''s Child Safety Officer or an admin.',
    'notice',
    'Parents and guardians of ' || v_athlete_name
  )
  returning id into v_message_id;

  insert into public.message_recipients (message_id, profile_id)
  select v_message_id, r from unnest(v_recipients) as r
  on conflict do nothing;

  return null;
end;
$function$;


-- As in 20261213100000, plus the check for an account corrected to under 18.
create or replace function public.admin_save_member(p_profile_id uuid, p_role app_role, p_status member_status, p_teams jsonb DEFAULT '[]'::jsonb, p_under_17 boolean DEFAULT false, p_guardian_ids uuid[] DEFAULT '{}'::uuid[], p_rejection_reason rejection_reason DEFAULT NULL::rejection_reason, p_extra_roles app_role[] DEFAULT '{}'::app_role[], p_guardian_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_roles public.app_role[] := public.roles_of(p_role, coalesce(p_extra_roles, '{}'));
  v_extra public.app_role[];
  v_default_team_role public.team_role;
  v_placements jsonb;
  v_date_of_birth date;
  v_under_17 boolean;
  v_problem text;
  v_guardian_ids uuid[] := coalesce(p_guardian_ids, '{}');
  v_was_committee boolean;
  v_was_admin boolean;
  v_was_statistician boolean;
  v_was_guardian boolean;
  v_verified boolean;
  v_current_guardians uuid[];
  v_new_guardians uuid[];
  v_exempt_reason text;
  v_volunteer public.profiles;
  v_teams jsonb;
  v_followed uuid[] := '{}';
  v_was_approved boolean;
  v_declared_date_of_birth date;
  v_no_sign_in boolean;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change members';
  end if;
  if p_status = 'approved' and not exists (
    select 1 from public.profiles where id = p_profile_id and nullif(trim(full_name), '') is not null
  ) then
    raise exception 'They have no name yet. Ask them to add their name before approving them';
  end if;
  v_extra := v_roles[2:];
  select
    date_of_birth,
    status = 'approved' and 'committee' = any (public.roles_of(role, extra_roles)),
    status = 'approved' and 'admin' = any (public.roles_of(role, extra_roles)),
    status = 'approved' and 'statistician' = any (public.roles_of(role, extra_roles)),
    status = 'approved' and 'guardian' = any (public.roles_of(role, extra_roles)),
    verified_at is not null,
    wwcc_exempt_reason,
    status = 'approved',
    declared_date_of_birth,
    no_sign_in
  into v_date_of_birth, v_was_committee, v_was_admin, v_was_statistician, v_was_guardian, v_verified, v_exempt_reason,
    v_was_approved, v_declared_date_of_birth, v_no_sign_in
  from public.profiles where id = p_profile_id;
  -- Nobody under 13 joins this year (Matt, 18 November 2026), whichever date
  -- says so: the one the admin checked or the one given at join. Members
  -- already approved keep their approval, but their app is locked until they
  -- turn 13 (is_locked_child, 14 December 2026). A child who never signs in
  -- (added by admin_add_no_app_child) may be under 13 (19 November 2026).
  if p_status = 'approved' and not coalesce(v_was_approved, false)
     and not coalesce(v_no_sign_in, false)
     and (public.is_under_13(v_date_of_birth) or public.is_under_13(v_declared_date_of_birth)) then
    raise exception 'They''re under 13. FirstPass HQ is for members aged 13 and over, so decline their request';
  end if;
  v_under_17 := 'athlete' = any (v_roles) and public.is_minor(v_date_of_birth, p_under_17);

  -- Admins don't change their own roles or approval: another admin does
  -- (Matt, 1 December 2026). Picking which role they hold shows first (the
  -- main role) is still theirs. As the admin saving is always an admin and
  -- can't take that away from themselves, the club always keeps one admin.
  if p_profile_id = auth.uid() then
    if p_status is distinct from 'approved'
       or not exists (
         select 1 from public.profiles me
         where me.id = auth.uid() and me.status = 'approved'
           and (select array_agg(distinct x order by x) from unnest(public.roles_of(me.role, me.extra_roles)) as x)
             = (select array_agg(distinct x order by x) from unnest(v_roles) as x)
       ) then
      raise exception 'Another admin needs to change your roles';
    end if;
  end if;
  if coalesce(v_no_sign_in, false) and v_roles <> array['athlete']::public.app_role[] then
    raise exception 'A child who doesn''t use the app can only be an athlete';
  end if;
  v_problem := public.role_combination_problem(v_roles, v_date_of_birth, p_under_17);
  if v_problem is not null then
    raise exception '%', v_problem;
  end if;
  if jsonb_typeof(p_teams) <> 'array' then
    raise exception 'p_teams must be a JSON array';
  end if;
  if cardinality(v_guardian_ids) > 0 and not v_under_17 then
    raise exception 'Only athletes under 18 have guardians';
  end if;
  if p_profile_id = any (v_guardian_ids) then
    raise exception 'A member cannot be their own guardian';
  end if;
  if exists (
    select 1 from unnest(v_guardian_ids) as g (id)
    where not exists (
      select 1 from public.profiles p
      where p.id = g.id and p.status = 'approved'
        and (p.role = 'guardian' or 'guardian' = any (p.extra_roles))
    )
  ) then
    raise exception 'Guardians must be approved members with the Guardian role';
  end if;
  -- Links that already exist are kept; new ones need a verified guardian.
  if exists (
    select 1 from unnest(v_guardian_ids) as g (id)
    join public.profiles p on p.id = g.id
    where p.verified_at is null
      and not exists (
        select 1 from public.guardianships l
        where l.guardian_id = g.id and l.athlete_id = p_profile_id
      )
  ) then
    raise exception 'Verify a guardian (code in person, or checked against PlayHQ) before linking them to a child';
  end if;
  -- Whether an athlete is a child is never guessed: approving one needs the
  -- date of birth an admin has checked.
  if p_status = 'approved' and 'athlete' = any (v_roles) and v_date_of_birth is null then
    raise exception 'Add their date of birth, checked against PlayHQ or ID, before approving an athlete';
  end if;
  -- Guests get no child-safety protections (no guardian link, copies or
  -- consents), so the Guest role is for adults (Matt, 19 October 2026).
  if p_status = 'approved' and 'guest' = any (v_roles) then
    if v_date_of_birth is null then
      raise exception 'Add their date of birth, checked against PlayHQ or ID, before approving a guest';
    end if;
    if public.is_minor(v_date_of_birth, false) then
      raise exception 'Guests must be 18 or over. Approve them as an athlete with a parent or guardian linked instead';
    end if;
  end if;
  -- An athlete under 18 can be approved before a guardian is linked: they're
  -- locked (is_locked_child) until a verified guardian is (Matt, 20 October
  -- 2026).
  -- An account an admin corrected to a child's date of birth may really be
  -- a parent's, or a child's who gave an older age (Matt, 14 December 2026:
  -- "ensure there is a warning to make sure Admin verifies the account if it
  -- gets changed to being the parent account"). It becomes a parent or
  -- guardian account only once an admin has verified who uses it after the
  -- correction, whatever verification it had before.
  if p_status = 'approved' and 'guardian' = any (v_roles) and not coalesce(v_was_guardian, false)
     and public.needs_verifying_since_correction(p_profile_id) then
    raise exception 'Their date of birth was corrected to show they''re under 18. Before this becomes a parent or guardian account, verify again who uses it (their code in person, or checked against PlayHQ or ID)';
  end if;
  -- A parent or guardian is approved after their child: verified, with at
  -- least one approved child who gave them their code or is linked to them.
  -- Guardians approved before keep their approval.
  if p_status = 'approved' and 'guardian' = any (v_roles) and not coalesce(v_was_guardian, false) then
    if not coalesce(v_verified, false) then
      raise exception 'Verify who they are (their code in person, or checked against PlayHQ or ID) before approving a parent or guardian';
    end if;
    if not exists (
      select 1 from (
        select r.athlete_id from public.guardian_link_requests r where r.guardian_id = p_profile_id
        union
        select g.athlete_id from public.guardianships g where g.guardian_id = p_profile_id
      ) c
      join public.profiles child on child.id = c.athlete_id
      where child.status = 'approved'
        and 'athlete' = any (public.roles_of(child.role, child.extra_roles))
        and public.is_minor(child.date_of_birth, child.under_17)
    ) then
      if exists (select 1 from public.guardian_link_requests r where r.guardian_id = p_profile_id) then
        raise exception 'Approve their child first. A parent or guardian is approved after at least one of their children';
      end if;
      if exists (select 1 from public.no_app_child_requests r where r.guardian_id = p_profile_id) then
        raise exception 'Add their child who won’t use the app first, under Children to add on this page. They''re approved with them';
      end if;
      raise exception 'They haven’t entered their child’s link code yet. Their child sees the code in the app; a parent or guardian needs at least one approved child before they''re approved';
    end if;
  end if;
  -- A coach, manager, physio, committee member or statistician can be
  -- approved with no Working With Children Check recorded (Matt, 29 November
  -- 2026: admins were typing made-up card details with a short expiry to get
  -- past this). They are then treated exactly as a member whose card is
  -- missing: has_role() keeps a coach, manager or physio role paused until a
  -- current check is recorded by an admin (or an application or volunteer
  -- exemption applies), committee and statistician roles follow their checks
  -- dates, and the admin's to-do list, the WWCC report and the member's own
  -- "Add your card" to-do ask for the card. Nobody is treated as cleared.
  -- Admins still need a check, an application or an exemption first: they
  -- can read every child's records and an admin role is never paused for a
  -- missing card. Admins approved before this keep their access; the to-do
  -- list asks for their check.
  if p_status = 'approved' and 'admin' = any (v_roles) and not coalesce(v_was_admin, false)
     and public.needs_wwcc(v_roles, v_exempt_reason)
     and not public.has_current_wwcc(p_profile_id)
     and not public.wwcc_application_open(p_profile_id) then
    raise exception 'Record a current Working With Children Check or an application they''ve lodged, or exempt them with a reason, before making them an admin';
  end if;
  -- A temporary helper is approved once they've accepted the club's
  -- policies and a check or an accepted exemption covers every day they'll
  -- help. One already approved keeps their approval.
  if p_status = 'approved' and 'volunteer' = any (v_roles) then
    select * into v_volunteer from public.profiles where id = p_profile_id;
    if not (v_volunteer.status = 'approved' and v_volunteer.role = 'volunteer') then
      if public.volunteer_details_problem(
           v_volunteer.volunteer_task, v_volunteer.volunteer_from, v_volunteer.volunteer_until
         ) is not null then
        raise exception 'Add what they''ll help with and their first and last day before approving a temporary helper';
      end if;
      if v_volunteer.volunteer_until < public.club_today() then
        raise exception 'Their last day has passed. Change their dates before approving them.';
      end if;
      if not public.has_acknowledged_policies(p_profile_id) then
        raise exception 'They need to accept the club''s code of conduct and safeguarding policy in the app before you approve them';
      end if;
      if not public.volunteer_covered(p_profile_id, v_volunteer.volunteer_from, v_volunteer.volunteer_until) then
        raise exception 'Record a current Working With Children Check that lasts to their last day, or an exemption they''ve accepted that covers all their dates, before approving a temporary helper';
      end if;
    end if;
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_teams) as t
    where not exists (
      select 1 from public.teams g where g.id = (t ->> 'team_id')::uuid and not g.archived
    )
  ) then
    raise exception 'Members can only be added to this season''s squads and teams';
  end if;

  update public.profiles
  set role = p_role,
      extra_roles = v_extra,
      status = p_status,
      under_17 = v_under_17,
      rejection_reason = case when p_status = 'rejected' then p_rejection_reason end
  where id = p_profile_id;
  if not found then
    raise exception 'Member not found';
  end if;

  -- Guardian links: only the ones that change are added or removed, so the
  -- history (written by a trigger) shows real changes, with the reason.
  if length(p_guardian_reason) > 500 then
    raise exception 'Keep the reason under 500 characters';
  end if;
  perform set_config('app.guardian_reason', coalesce(nullif(trim(p_guardian_reason), ''), ''), true);
  select coalesce(array_agg(guardian_id order by guardian_id), '{}') into v_current_guardians
  from public.guardianships where athlete_id = p_profile_id;
  select coalesce(array_agg(distinct g.id order by g.id), '{}') into v_new_guardians
  from unnest(case when p_status = 'approved' then v_guardian_ids else '{}'::uuid[] end) as g (id);
  -- A parent who is also an admin doesn't decide who else is their child's
  -- guardian: another admin does.
  if v_current_guardians is distinct from v_new_guardians
     and auth.uid() = any (v_current_guardians || v_new_guardians) then
    raise exception 'You''re one of their guardians, so another admin needs to change who their guardians are';
  end if;
  delete from public.guardianships
  where athlete_id = p_profile_id and not guardian_id = any (v_new_guardians);
  if not 'guardian' = any (v_roles) or p_status <> 'approved' then
    delete from public.guardianships where guardian_id = p_profile_id;
  end if;
  insert into public.guardianships (guardian_id, athlete_id)
  select g.id, p_profile_id from unnest(v_new_guardians) as g (id)
  on conflict do nothing;
  -- A parent or guardian approved now is linked to the approved children who
  -- gave them their code.
  if p_status = 'approved' and 'guardian' = any (v_roles) and not coalesce(v_was_guardian, false) then
    perform set_config('app.guardian_reason', 'Entered the child’s link code', true);
    insert into public.guardianships (guardian_id, athlete_id)
    select p_profile_id, r.athlete_id
    from public.guardian_link_requests r
    join public.profiles child on child.id = r.athlete_id
    where r.guardian_id = p_profile_id
      and child.status = 'approved'
      and 'athlete' = any (public.roles_of(child.role, child.extra_roles))
      and public.is_minor(child.date_of_birth, child.under_17)
    on conflict do nothing;
  end if;
  perform set_config('app.guardian_reason', '', true);


  if p_status <> 'approved' then
    delete from public.team_members m
    using public.teams g
    where m.profile_id = p_profile_id and g.id = m.team_id and not g.archived;
    return;
  end if;

  -- A guardian's placement in a squad or team their child under 18 is in is
  -- the database's (guardians follow their child into teams, 20 October, and
  -- squads, 20261101000000), not the admin's.
  -- The member page sends it back like any other, so it is set aside here:
  -- it stays without the squad (guardian data audit, 29 October: saving a
  -- guardian or a coach-parent failed the squad rules below) and isn't
  -- removed by a save that leaves it out.
  if 'guardian' = any (v_roles) then
    select coalesce(array_agg(distinct a.team_id), '{}') into v_followed
    from public.guardianships l
    join public.profiles c on c.id = l.athlete_id
    join public.team_members a on a.profile_id = l.athlete_id and a.team_role = 'athlete'
    join public.teams t on t.id = a.team_id and not t.archived
    where l.guardian_id = p_profile_id
      and public.is_minor(c.date_of_birth, c.under_17);
  end if;
  select coalesce(jsonb_agg(t), '[]'::jsonb) into v_teams
  from jsonb_array_elements(p_teams) as t
  where not (t ->> 'team_role' = 'guardian'
             and (t ->> 'team_id')::uuid = any (v_followed));

  if jsonb_array_length(v_teams) > 0 then
    select r::text::public.team_role into v_default_team_role
    from unnest(v_roles) with ordinality as x (r, n)
    where r in ('coach', 'manager', 'athlete', 'guardian', 'physio')
    order by n
    limit 1;
    if v_default_team_role is null then
      raise exception 'Only coaches, managers, physios, athletes and guardians can be added to a squad or team';
    end if;
  end if;

  select coalesce(jsonb_agg(t || jsonb_build_object(
    'team_role', coalesce(t ->> 'team_role', v_default_team_role::text),
    'kind', g.kind,
    'squad_id', g.squad_id
  )), '[]'::jsonb)
  into v_placements
  from jsonb_array_elements(v_teams) as t
  join public.teams g on g.id = (t ->> 'team_id')::uuid;

  if exists (
    select 1 from jsonb_array_elements(v_placements) as p
    where not (p ->> 'team_role')::public.app_role = any (v_roles)
       or p ->> 'team_role' not in ('coach', 'manager', 'athlete', 'guardian', 'physio')
  ) then
    raise exception 'Give them that role before adding them to a squad or team with it';
  end if;

  if exists (
    select 1 from jsonb_array_elements(v_placements) as p
    where p ->> 'squad_id' is not null
      and not exists (
        select 1 from jsonb_array_elements(v_placements) as s
        where s ->> 'team_id' = p ->> 'squad_id'
      )
  ) then
    raise exception 'Add them to the squad before naming them in one of its teams';
  end if;
  if exists (
    select 1 from jsonb_array_elements(v_placements) as p
    join jsonb_array_elements(v_placements) as s on s ->> 'team_id' = p ->> 'squad_id'
    where p ->> 'team_role' <> s ->> 'team_role'
  ) then
    raise exception 'Their role in a team must match their role in its squad';
  end if;

  -- Only the placements that change are removed and added, so a save that
  -- changes nothing doesn't tell parents their child left their team and
  -- rejoined it (What's changed). A followed team stays unless the admin
  -- names the guardian in it in another role (a coach-parent made its coach).
  delete from public.team_members m
  using public.teams g
  where m.profile_id = p_profile_id and g.id = m.team_id and not g.archived
    and m.temporary_place_id is null
    and not exists (
      select 1 from jsonb_array_elements(v_placements) as p
      where (p ->> 'team_id')::uuid = m.team_id and p ->> 'team_role' = m.team_role::text
    )
    and not (
      m.team_role = 'guardian'
      and m.team_id = any (v_followed)
      and not exists (
        select 1 from jsonb_array_elements(v_placements) as p
        where (p ->> 'team_id')::uuid = m.team_id
      )
    );

  update public.team_members m
  set coach_title = case when p ->> 'team_role' = 'coach'
        then coalesce((p ->> 'coach_title')::public.coach_title, 'head_coach')
      end,
      selection = case when p ->> 'team_role' = 'athlete' and p ->> 'kind' = 'team'
        then coalesce((p ->> 'selection')::public.team_selection, 'touring')
      end
  from jsonb_array_elements(v_placements) as p
  where m.profile_id = p_profile_id
    and m.team_id = (p ->> 'team_id')::uuid
    and m.team_role::text = p ->> 'team_role'
    and (m.coach_title is distinct from case when p ->> 'team_role' = 'coach'
           then coalesce((p ->> 'coach_title')::public.coach_title, 'head_coach') end
      or m.selection is distinct from case when p ->> 'team_role' = 'athlete' and p ->> 'kind' = 'team'
           then coalesce((p ->> 'selection')::public.team_selection, 'touring') end);

  insert into public.team_members (team_id, profile_id, team_role, coach_title, selection)
  select
    (p ->> 'team_id')::uuid,
    p_profile_id,
    (p ->> 'team_role')::public.team_role,
    case when p ->> 'team_role' = 'coach'
      then coalesce((p ->> 'coach_title')::public.coach_title, 'head_coach')
    end,
    case when p ->> 'team_role' = 'athlete' and p ->> 'kind' = 'team'
      then coalesce((p ->> 'selection')::public.team_selection, 'touring')
    end
  from jsonb_array_elements(v_placements) as p
  where not exists (
    select 1 from public.team_members m
    where m.team_id = (p ->> 'team_id')::uuid and m.profile_id = p_profile_id
  );

  -- A parent or guardian is placed in their children's squads and teams, so
  -- one approved now, or saved after a coaching place ended, is with them.
  if 'guardian' = any (v_roles) then
    perform public.place_guardians_with_athlete(m.team_id, g.athlete_id)
    from public.guardianships g
    join public.team_members m on m.profile_id = g.athlete_id and m.team_role = 'athlete'
    join public.teams t on t.id = m.team_id and not t.archived
    where g.guardian_id = p_profile_id;
  end if;
end;
$$;


commit;
