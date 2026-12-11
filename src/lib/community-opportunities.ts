import { formatTime } from '@/lib/clock';
import { hoursLabel } from '@/lib/community-hours';
import { formatDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';

/**
 * Community hours opportunities: things the committee posts that athletes
 * sign up to (docs/specs/community-hours.md). The database decides who may
 * read and do what; this file loads what the screens show and holds the
 * words they use.
 */

export type SignupStatus = 'awaiting_parent' | 'confirmed' | 'declined' | 'withdrawn';

/** Someone the member acts for on an opportunity: themselves, or their child. */
export type OpportunityPerson = {
  profile_id: string;
  full_name: string;
  relation: 'self' | 'guardian';
  is_child: boolean;
  signup_id: string | null;
  status: SignupStatus | null;
  /** Whether they came, once the committee has said. */
  attended: boolean | null;
};

export type Opportunity = {
  id: string;
  title: string;
  details: string | null;
  place: string;
  starts_at: string;
  ends_at: string;
  /** The club's own day and times, such as "2026-12-13", "10:00" and "12:00". */
  day: string;
  start_time: string;
  end_time: string;
  hours: number;
  /** Null: no limit. */
  places: number | null;
  taken: number;
  outside: boolean;
  organiser: string | null;
  supervisor_name: string | null;
  takes_minors: boolean;
  cancelled: boolean;
  started: boolean;
  ended: boolean;
  /** The committee, admins and the named club adult read who signed up. */
  sees_names: boolean;
  /** Sign-ups waiting for this member to say who came. */
  to_confirm: number;
  people: OpportunityPerson[];
};

export type Opportunities = {
  can_post: boolean;
  opportunities: Opportunity[];
};

/** One sign-up, as the committee, admins and the named club adult read it. */
export type OpportunitySignup = {
  id: string;
  profile_id: string;
  full_name: string;
  is_child: boolean;
  status: SignupStatus;
  /** Who signed them up, when it wasn't them. */
  signed_by_name: string | null;
  attended: boolean | null;
  can_decide: boolean;
};

export const TITLE_MAX = 80;
export const PLACE_MAX = 120;
export const DETAILS_MAX = 1000;

/** Such as "Sun 13 Dec 2026 · 10:00 am – 12:00 pm". */
export function whenLine(o: Pick<Opportunity, 'day' | 'start_time' | 'end_time'>) {
  return `${formatDateString(o.day)} · ${formatTime(o.start_time)} – ${formatTime(o.end_time)}`;
}

export function isFull(o: Pick<Opportunity, 'places' | 'taken'>) {
  return o.places !== null && o.taken >= o.places;
}

/** Such as "3 of 10 places taken", "Full" or "4 signed up". Never who. */
export function placesLine(o: Pick<Opportunity, 'places' | 'taken'>) {
  if (o.places === null) return o.taken === 0 ? 'Nobody signed up yet' : `${o.taken} signed up`;
  if (isFull(o)) return `Full · ${o.places} ${o.places === 1 ? 'place' : 'places'}`;
  return `${o.taken} of ${o.places} ${o.places === 1 ? 'place' : 'places'} taken`;
}

/** Such as "2 hours each". */
export function hoursLine(o: Pick<Opportunity, 'hours'>) {
  return `${hoursLabel(o.hours)} each`;
}

/** Who runs it and who from the club will be there, for one run outside the club. */
export function runByLine(o: Pick<Opportunity, 'outside' | 'organiser' | 'supervisor_name'>) {
  if (!o.outside) return null;
  const by = `Run by ${o.organiser ?? 'someone outside the club'}, not the club`;
  return o.supervisor_name ? `${by}. ${o.supervisor_name} from the club will be there` : by;
}

export type Tone = 'quiet' | 'attention' | 'done';

/**
 * Where one person stands on an opportunity, in words, and what they can do.
 * `action` is the one thing offered: sign up, a parent's answer, or withdraw.
 */
export function personState(
  o: Pick<Opportunity, 'cancelled' | 'started' | 'takes_minors' | 'places' | 'taken'>,
  p: OpportunityPerson,
): {
  text: string | null;
  tone: Tone;
  action: 'sign-up' | 'answer' | 'withdraw' | null;
} {
  const own = p.relation === 'self';
  const name = p.full_name;
  if (p.status === 'confirmed') {
    if (p.attended === true) {
      return { text: own ? 'You came. Your hours are logged' : `${name} came. Their hours are logged`, tone: 'done', action: null };
    }
    if (p.attended === false) {
      return { text: own ? 'Marked as not there' : `${name} was marked as not there`, tone: 'quiet', action: null };
    }
    if (o.cancelled) return { text: null, tone: 'quiet', action: null };
    return {
      text: own ? 'You have a place' : `${name} has a place`,
      tone: 'done',
      action: o.started ? null : 'withdraw',
    };
  }
  if (o.cancelled || o.started) return { text: null, tone: 'quiet', action: null };
  if (p.status === 'awaiting_parent') {
    return own
      ? { text: 'Waiting for a parent or guardian to say yes. No place is held yet', tone: 'attention', action: 'withdraw' }
      : { text: `${name} asked to sign up`, tone: 'attention', action: 'answer' };
  }
  if (p.is_child && !o.takes_minors) {
    return { text: own ? 'This one is for athletes 18 and over' : `${name} can’t sign up: this one is for athletes 18 and over`, tone: 'quiet', action: null };
  }
  if (isFull(o)) {
    return { text: p.status === 'declined' && own ? 'A parent or guardian said no. It’s full now' : 'It’s full', tone: 'quiet', action: null };
  }
  if (p.status === 'declined') {
    return { text: own ? 'A parent or guardian said no' : `You said no for ${name}`, tone: 'quiet', action: own ? null : 'sign-up' };
  }
  return { text: p.status === 'withdrawn' ? (own ? 'You withdrew' : `${name} was withdrawn`) : null, tone: 'quiet', action: 'sign-up' };
}

/** The button that signs someone up, such as "Sign up" or "Sign Noah up". */
export function signUpTitle(p: OpportunityPerson, several: boolean) {
  if (p.relation === 'self') return p.is_child ? 'Ask to sign up' : several ? 'Sign myself up' : 'Sign up';
  return `Sign ${firstName(p.full_name)} up`;
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

/** The one line a card on the list shows about the member's own people, if any. */
export function myLine(o: Opportunity): { text: string; tone: Tone } | null {
  for (const p of o.people) {
    const state = personState(o, p);
    if (p.status === 'awaiting_parent' || p.status === 'confirmed') {
      if (state.text) return { text: state.text, tone: state.tone };
    }
  }
  return null;
}

/** Upcoming first, soonest at the top; then what has finished, newest first. */
export function sortOpportunities(list: Opportunity[]) {
  const upcoming = list.filter((o) => !o.ended).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = list.filter((o) => o.ended).sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  return { upcoming, past };
}

/** Places as typed: empty for no limit, or 1 to 500. `undefined` when it isn't either. */
export function parsePlaces(text: string): number | null | undefined {
  const t = text.trim();
  if (t === '') return null;
  if (!/^\d{1,3}$/.test(t)) return undefined;
  const n = Number(t);
  return n >= 1 && n <= 500 ? n : undefined;
}

export async function fetchOpportunities() {
  const { data, error } = await supabase.rpc('community_opportunities');
  if (error) throw error;
  return (data as Opportunities | null) ?? null;
}

export async function fetchOpportunitySignups(opportunityId: string) {
  const { data, error } = await supabase.rpc('community_opportunity_signups_of', {
    p_opportunity_id: opportunityId,
  });
  if (error) throw error;
  return (data as OpportunitySignup[] | null) ?? [];
}

export async function fetchOpportunityAdults() {
  const { data, error } = await supabase.rpc('community_opportunity_adults');
  if (error) throw error;
  return (data as { id: string; full_name: string }[] | null) ?? [];
}

/** Opening the list means nothing on it is new to the member any more. */
export async function markOpportunitiesSeen() {
  await supabase.rpc('mark_community_opportunities_seen');
}

export type OpportunityForm = {
  id: string | null;
  title: string;
  details: string;
  place: string;
  day: string;
  start: string;
  end: string;
  hours: number;
  places: number | null;
  outside: boolean;
  organiser: string;
  supervisorId: string | null;
};

/** Each of these returns what went wrong, or null when it saved. */
export async function saveOpportunity(form: OpportunityForm) {
  const { error } = await supabase.rpc('save_community_opportunity', {
    p_id: form.id,
    p_title: form.title,
    p_details: form.details,
    p_place: form.place,
    p_day: form.day,
    p_start: form.start,
    p_end: form.end,
    p_hours: form.hours,
    p_places: form.places,
    p_outside: form.outside,
    p_organiser: form.outside ? form.organiser : null,
    p_supervisor_id: form.supervisorId,
  });
  return error?.message ?? null;
}

export async function cancelOpportunity(id: string) {
  const { error } = await supabase.rpc('cancel_community_opportunity', { p_id: id });
  return error?.message ?? null;
}

export async function signUpForOpportunity(opportunityId: string, profileId: string) {
  const { error } = await supabase.rpc('sign_up_for_community_opportunity', {
    p_opportunity_id: opportunityId,
    p_profile_id: profileId,
  });
  return error?.message ?? null;
}

export async function answerSignup(signupId: string, yes: boolean) {
  const { error } = await supabase.rpc('answer_community_signup', {
    p_signup_id: signupId,
    p_yes: yes,
  });
  return error?.message ?? null;
}

export async function withdrawFromOpportunity(signupId: string) {
  const { error } = await supabase.rpc('withdraw_from_community_opportunity', {
    p_signup_id: signupId,
  });
  return error?.message ?? null;
}

export async function confirmAttendance(signupId: string, attended: boolean) {
  const { error } = await supabase.rpc('confirm_community_attendance', {
    p_signup_id: signupId,
    p_attended: attended,
  });
  return error?.message ?? null;
}
