-- A barring Screening Unit notice stands down every role a stand-down pauses.
--
-- Recording an interim negative notice, negative notice, interstate decision
-- or cancelled card stands the member down at once. The roles it did that
-- for were listed when stand-downs covered coaches, managers, physios,
-- committee members, admins and temporary helpers. Statisticians (22 October
-- 2026) and Studio operators (13 November 2026) can be stood down by hand
-- since then, but a notice about someone holding only one of those roles was
-- recorded without standing them down: an admin had to notice and do it.
--
-- Now the notice stands down anyone `admin_stand_down` can stand down, the
-- same eight roles, so the app can tell the admin exactly what recording a
-- notice will do before they confirm it (src/lib/wwcc-check.ts,
-- `noticeStandDownRoles`).
--
-- The function is copied exactly from `20261122300000_club_time_zone.sql`
-- with only that list of roles changed. Same signature, so its grants stay.
-- Functions only: no table or row is changed, and nobody already recorded is
-- stood down by this migration.

begin;

create or replace function public.admin_record_screening_notice(
  p_profile_id uuid,
  p_kind text,
  p_received_on date,
  p_action text
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_member public.profiles;
  v_action text := nullif(trim(p_action), '');
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can record a Screening Unit notice';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'Ask another admin to do this';
  end if;
  select * into v_member from public.profiles where id = p_profile_id;
  if not found then
    raise exception 'Member not found';
  end if;
  if p_kind is null or p_kind not in (
    'interim_negative_notice', 'negative_notice', 'interstate_decision', 'card_cancelled', 'other'
  ) then
    raise exception 'Choose what kind of notice it is';
  end if;
  if p_received_on is null or p_received_on > public.club_today() or p_received_on < date '2000-01-01' then
    raise exception 'Enter the date the notice arrived';
  end if;
  if v_action is null then
    raise exception 'Say what the club did about it';
  end if;
  if length(v_action) > 1000 then
    raise exception 'Keep it under 1000 characters';
  end if;

  insert into public.screening_notices (
    profile_id, member_name, kind, received_on, action, recorded_by, recorded_by_name
  )
  values (
    p_profile_id,
    coalesce(nullif(v_member.full_name, ''), v_member.email, 'Unnamed member'),
    p_kind, p_received_on, v_action, auth.uid(), public.my_display_name()
  )
  returning id into v_id;

  -- Every role admin_stand_down pauses.
  if p_kind <> 'other' and v_member.stood_down_at is null
     and public.roles_of(v_member.role, v_member.extra_roles)
       && array[
         'coach', 'manager', 'physio', 'committee', 'admin', 'volunteer', 'statistician', 'studio'
       ]::public.app_role[] then
    perform public.admin_stand_down(
      p_profile_id,
      case when p_kind = 'card_cancelled' then 'other' else p_kind end,
      case when p_kind = 'card_cancelled'
        then 'Card cancelled or suspended by the Screening Unit. ' || v_action
        else v_action
      end
    );
  end if;
  return v_id;
end;
$function$;

commit;
