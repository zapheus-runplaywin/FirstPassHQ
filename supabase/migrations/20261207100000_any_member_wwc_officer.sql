-- Any member can be the WWC Registration Officer, and the officer keeps the
-- club's card records (Matt, 7 December 2026: "it should be able to be
-- appointed to any member", then chose "Report plus card work": any adult
-- member with a check can hold it; they read the checks report, and record,
-- check and register cards; Screening Unit notices and stand-downs stay with
-- admins).
--
-- 1. Who can hold the post: replace_safeguarding_post, safeguarding_post_filled
--    and my_safeguarding_posts (all 20261121300000) drop the extra rule that
--    the WWC Registration Officer be an admin or committee member. Every holder
--    of every post is still an approved adult with a current check, not a
--    temporary helper, not stood down (can_be_safeguarding_contact).
-- 2. can_keep_wwcc_records(): an admin, or a WWC Registration Officer who can
--    act. can_read_checks_report(): a report reader (can_read_reports) or one
--    of them. The officer reads only what the Working With Children Checks
--    report shows, never the other reports.
-- 3. The checks report reads: checks_report_members (members whose roles
--    need a check, for an officer who isn't a report reader; everyone, as
--    report_members, for a report reader), admin_volunteer_exemptions,
--    admin_wwcc_applications (receipts stay admin only), admin_wwc_officers,
--    and read policies on stand_downs, screening_notices,
--    policy_acknowledgements and coach/manager/physio team_members rows.
-- 4. Card work: set_wwcc_card (card number and expiry only, never a date of
--    birth), admin_validate_wwcc, admin_wwcc_submissions,
--    admin_accept_wwcc_submission and admin_return_wwcc_submission now take
--    can_keep_wwcc_records(). Nobody checks or changes their own card.
--
-- Additive: replaced functions, two new functions and new read policies. No
-- rows are changed.

begin;

-- 1. Who can hold the post -----------------------------------------------------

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

create or replace function public.safeguarding_post_filled(p_post text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.safeguarding_post_holders h
    where h.post = p_post and public.can_be_safeguarding_contact(h.profile_id)
  );
$$;

revoke execute on function public.safeguarding_post_filled(text) from public, anon, authenticated;

create or replace function public.my_safeguarding_posts()
returns table (
  child_safety_officer boolean,
  complaints_manager boolean,
  wwc_registration_officer boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.holds_safeguarding_post('child_safety_officer', auth.uid()) and ok.contact,
    public.holds_safeguarding_post('complaints_manager', auth.uid()) and ok.contact,
    public.holds_safeguarding_post('wwc_officer', auth.uid()) and ok.contact
  from (select public.can_be_safeguarding_contact(auth.uid()) as contact) ok
  where auth.uid() is not null;
$$;

revoke execute on function public.my_safeguarding_posts() from public, anon;
grant execute on function public.my_safeguarding_posts() to authenticated;

-- 2. Who keeps the records and reads the checks report --------------------------

create or replace function public.can_keep_wwcc_records()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and (
    public.is_admin()
    or (public.holds_safeguarding_post('wwc_officer', auth.uid())
        and public.can_be_safeguarding_contact(auth.uid()))
  );
$$;

revoke execute on function public.can_keep_wwcc_records() from public, anon;
grant execute on function public.can_keep_wwcc_records() to authenticated;

create or replace function public.can_read_checks_report()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.can_read_reports() or public.can_keep_wwcc_records();
$$;

revoke execute on function public.can_read_checks_report() from public, anon;
grant execute on function public.can_read_checks_report() to authenticated;

-- 3. What the checks report reads -----------------------------------------------

-- Report readers get every approved member, as report_members. An officer who
-- isn't one gets only the members whose roles need a check.
create or replace function public.checks_report_members()
returns setof public.profiles
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.report_members() where public.can_read_reports()
  union all
  select (jsonb_populate_record(
    null::public.profiles,
    to_jsonb(p) - array['email', 'playhq_email', 'guardian_email', 'verification_note',
                        'rejection_reason', 'declared_date_of_birth', 'declared_wwcc_number']
  )).*
  from public.profiles p
  where p.status = 'approved'
    and not public.can_read_reports()
    and public.can_keep_wwcc_records()
    and public.roles_of(p.role, p.extra_roles)
      && array['admin', 'committee', 'coach', 'manager', 'physio', 'statistician', 'volunteer']::public.app_role[];
$$;

revoke execute on function public.checks_report_members() from public, anon;
grant execute on function public.checks_report_members() to authenticated;

create or replace function public.admin_volunteer_exemptions()
returns table (
  id uuid,
  profile_id uuid,
  basis public.volunteer_exemption,
  child_id uuid,
  child_name text,
  set_by_name text,
  set_at timestamptz,
  declared_at timestamptz,
  declaration_text text,
  ended_at timestamptz,
  ended_by_name text,
  end_note text,
  valid boolean,
  ends_on date,
  starts_on date,
  event_name text,
  organiser text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.id, e.profile_id, e.basis, e.child_id, e.child_name, e.set_by_name, e.set_at,
    e.declared_at, e.declaration_text, e.ended_at, e.ended_by_name, e.end_note,
    coalesce(s.valid, false),
    coalesce(s.ends_on, public.exemption_last_day(e.basis, e.starts_on)),
    e.starts_on, e.event_name, e.organiser
  from public.volunteer_exemptions e
  left join lateral public.volunteer_exemption_state(e.profile_id) s
    on s.exemption_id = e.id
  where public.can_read_checks_report()
  order by e.ended_at is not null, e.set_at desc;
$$;

revoke execute on function public.admin_volunteer_exemptions() from public, anon;
grant execute on function public.admin_volunteer_exemptions() to authenticated;

create or replace function public.admin_wwcc_applications()
returns table (
  id uuid,
  profile_id uuid,
  member_name text,
  application_number text,
  lodged_on date,
  kind text,
  receipt_path text,
  receipt_name text,
  recorded_at timestamptz,
  recorded_by_name text,
  declared_at timestamptz,
  checked_at timestamptz,
  checked_by_name text,
  check_due_on date,
  lapses_on date,
  status text,
  ended_at timestamptz,
  ended_reason text,
  ended_by_name text,
  end_note text
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.profile_id,
    coalesce(nullif(p.full_name, ''), p.email, 'Unnamed member'),
    a.application_number, a.lodged_on, a.kind,
    -- Only admins open receipts.
    case when public.is_admin() then a.receipt_path end,
    a.receipt_name,
    a.recorded_at, a.recorded_by_name, a.declared_at, a.checked_at, a.checked_by_name,
    (coalesce(a.checked_at, a.recorded_at) at time zone public.club_timezone())::date
      + public.wwcc_application_check_days(),
    (coalesce(a.checked_at, a.recorded_at) at time zone public.club_timezone())::date
      + public.wwcc_application_lapse_days(),
    public.wwcc_application_status(a),
    a.ended_at, a.ended_reason, a.ended_by_name, a.end_note
  from public.wwcc_applications a
  join public.profiles p on p.id = a.profile_id
  where public.can_read_checks_report()
    and (a.ended_at is null or a.ended_at > now() - interval '1 year')
  order by a.ended_at is not null, a.lodged_on desc;
$$;

revoke execute on function public.admin_wwcc_applications() from public, anon;
grant execute on function public.admin_wwcc_applications() to authenticated;

create or replace function public.admin_wwc_officers()
returns table (officer_id uuid, officer_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, public.display_name(p)
  from public.safeguarding_post_holders h
  join public.profiles p on p.id = h.profile_id
  where h.post = 'wwc_officer' and public.can_read_checks_report()
  order by 2, 1;
$$;

revoke execute on function public.admin_wwc_officers() from public, anon;
grant execute on function public.admin_wwc_officers() to authenticated;

drop policy if exists "WWC Registration Officers see stand-downs" on public.stand_downs;
create policy "WWC Registration Officers see stand-downs"
  on public.stand_downs for select to authenticated
  using ((select public.can_keep_wwcc_records()));

drop policy if exists "WWC Registration Officers see screening notices" on public.screening_notices;
create policy "WWC Registration Officers see screening notices"
  on public.screening_notices for select to authenticated
  using ((select public.can_keep_wwcc_records()));

drop policy if exists "WWC Registration Officers see policy acknowledgements" on public.policy_acknowledgements;
create policy "WWC Registration Officers see policy acknowledgements"
  on public.policy_acknowledgements for select to authenticated
  using ((select public.can_keep_wwcc_records()));

drop policy if exists "WWC Registration Officers see staff places" on public.team_members;
create policy "WWC Registration Officers see staff places"
  on public.team_members for select to authenticated
  using (team_role in ('coach', 'manager', 'physio') and (select public.can_keep_wwcc_records()));

-- 4. Card work ------------------------------------------------------------------

-- Saves the card number and expiry from the card steps, as admin_set_member_details
-- does for those two, and nothing else. A different card starts unchecked.
create or replace function public.set_wwcc_card(
  p_profile_id uuid,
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
begin
  if not public.can_keep_wwcc_records() then
    raise exception 'Only admins and the WWC Registration Officer can record a Working With Children Check';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'Ask someone else to record your card';
  end if;
  select * into v_member from public.profiles where id = p_profile_id;
  if not found or v_member.status <> 'approved' then
    raise exception 'Member not found';
  end if;
  v_new_card := v_member.wwcc_number is distinct from v_number
    or v_member.wwcc_expires_on is distinct from p_wwcc_expires_on;
  if v_new_card and p_wwcc_expires_on > (public.club_today() + interval '3 years')::date then
    raise exception 'A Working With Children Check lasts three years. Check the expiry date on the card';
  end if;
  if not v_new_card then
    return;
  end if;
  update public.profiles
  set wwcc_number = v_number,
      wwcc_expires_on = p_wwcc_expires_on,
      wwcc_validated_at = null,
      wwcc_validated_by = null,
      wwcc_validation_method = null,
      wwcc_unit_linked_at = null
  where id = p_profile_id;
end;
$$;

revoke execute on function public.set_wwcc_card(uuid, text, date) from public, anon;
grant execute on function public.set_wwcc_card(uuid, text, date) to authenticated;

create or replace function public.admin_validate_wwcc(
  p_profile_id uuid,
  p_card_name text,
  p_method text,
  p_unit_linked boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.profiles;
  v_card_name text := nullif(trim(p_card_name), '');
begin
  if not public.can_keep_wwcc_records() then
    raise exception 'Only admins and the WWC Registration Officer can validate a Working With Children Check';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'Ask another admin to validate your card';
  end if;
  select * into v_member from public.profiles where id = p_profile_id;
  if not found then
    raise exception 'Member not found';
  end if;
  if v_member.wwcc_number is null or v_member.wwcc_expires_on is null then
    raise exception 'Save their card number and expiry first';
  end if;
  if v_member.wwcc_expires_on < public.club_today() then
    raise exception 'That card has expired';
  end if;
  if v_card_name is null then
    raise exception 'Enter the name as it appears on the card';
  end if;
  if length(v_card_name) > 120 then
    raise exception 'Keep the name on the card to 120 characters';
  end if;
  if p_method is null or p_method not in ('online', 'card_sighted', 'unit_letter') then
    raise exception 'Choose how you checked the card';
  end if;

  update public.profiles
  set wwcc_card_name = v_card_name,
      wwcc_validated_at = now(),
      wwcc_validated_by = auth.uid(),
      wwcc_validation_method = p_method,
      wwcc_unit_linked_at = case
        when coalesce(p_unit_linked, false) then coalesce(wwcc_unit_linked_at, now())
      end
  where id = p_profile_id;
end;
$$;

revoke execute on function public.admin_validate_wwcc(uuid, text, text, boolean) from public, anon;
grant execute on function public.admin_validate_wwcc(uuid, text, text, boolean) to authenticated;

create or replace function public.admin_wwcc_submissions()
returns table (
  id uuid,
  profile_id uuid,
  member_name text,
  card_number text,
  expires_on date,
  card_name text,
  submitted_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.profile_id,
    coalesce(public.member_display_name(p.id), nullif(p.full_name, ''), p.email, 'Unnamed member'),
    s.card_number, s.expires_on, s.card_name, s.submitted_at
  from public.wwcc_submissions s
  join public.profiles p on p.id = s.profile_id
  where s.status = 'waiting' and public.can_keep_wwcc_records()
    -- Nobody accepts their own card (admin_accept_wwcc_submission).
    and s.profile_id is distinct from auth.uid()
  order by s.submitted_at;
$$;

revoke execute on function public.admin_wwcc_submissions() from public, anon;
grant execute on function public.admin_wwcc_submissions() to authenticated;

create or replace function public.admin_accept_wwcc_submission(
  p_submission_id uuid,
  p_card_name text,
  p_method text,
  p_unit_linked boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_submission public.wwcc_submissions;
  v_card_name text := nullif(trim(p_card_name), '');
begin
  if not public.can_keep_wwcc_records() then
    raise exception 'Only admins and the WWC Registration Officer can accept a Working With Children Check';
  end if;
  select * into v_submission from public.wwcc_submissions where id = p_submission_id;
  if not found then
    raise exception 'That card isn''t waiting to be checked';
  end if;
  if v_submission.profile_id = auth.uid() then
    raise exception 'Ask another admin to check your card';
  end if;
  if v_submission.status <> 'waiting' then
    raise exception 'That card isn''t waiting to be checked';
  end if;
  if v_submission.expires_on < public.club_today() then
    raise exception 'That card has expired. Send it back and ask for the new one';
  end if;
  if v_card_name is null then
    raise exception 'Enter the name as it appears on the card';
  end if;
  if length(v_card_name) > 120 then
    raise exception 'Keep the name on the card to 120 characters';
  end if;
  if p_method is null or p_method not in ('online', 'card_sighted', 'unit_letter') then
    raise exception 'Choose how you checked the card';
  end if;

  update public.profiles
  set wwcc_number = v_submission.card_number,
      wwcc_expires_on = v_submission.expires_on,
      wwcc_card_name = v_card_name,
      wwcc_validated_at = now(),
      wwcc_validated_by = auth.uid(),
      wwcc_validation_method = p_method,
      wwcc_unit_linked_at = case
        when coalesce(p_unit_linked, false) then
          case when wwcc_number is not distinct from v_submission.card_number
            then coalesce(wwcc_unit_linked_at, now()) else now() end
      end
  where id = v_submission.profile_id;

  -- The trigger below marks it recorded; this one was accepted.
  update public.wwcc_submissions
  set status = 'accepted', decided_at = now(), decided_by = auth.uid(),
      decided_by_name = public.my_display_name()
  where id = p_submission_id;
end;
$$;

create or replace function public.admin_return_wwcc_submission(p_submission_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note text := nullif(trim(p_note), '');
  v_submission public.wwcc_submissions;
begin
  if not public.can_keep_wwcc_records() then
    raise exception 'Only admins and the WWC Registration Officer can send a Working With Children Check back';
  end if;
  select * into v_submission from public.wwcc_submissions where id = p_submission_id;
  if not found or v_submission.status <> 'waiting' then
    raise exception 'That card isn''t waiting to be checked';
  end if;
  if v_submission.profile_id = auth.uid() then
    raise exception 'Ask another admin to check your card';
  end if;
  if v_note is null then
    raise exception 'Say what they need to fix';
  end if;
  if length(v_note) > 500 then
    raise exception 'Keep the note under 500 characters';
  end if;
  update public.wwcc_submissions
  set status = 'returned', decided_at = now(), decided_by = auth.uid(),
      decided_by_name = public.my_display_name(), return_note = v_note
  where id = p_submission_id;
end;
$$;

revoke execute on function public.admin_accept_wwcc_submission(uuid, text, text, boolean) from public, anon;
grant execute on function public.admin_accept_wwcc_submission(uuid, text, text, boolean) to authenticated;
revoke execute on function public.admin_return_wwcc_submission(uuid, text) from public, anon;
grant execute on function public.admin_return_wwcc_submission(uuid, text) to authenticated;

commit;
