import type { CalendarEvent } from '@/lib/calendar';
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

export type SignupStatus = 'awaiting_parent' | 'confirmed' | 'waiting' | 'declined' | 'withdrawn';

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
  /** Their turn on the waiting list, from 1, while they're on it. */
  turn?: number | null;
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
  /** How many are on the waiting list. Missing on an older database. */
  waiting?: number;
  /** Whether the member is the club adult named on it. */
  supervising?: boolean;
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

/** Such as "3 of 10 places taken", "Full · 3 places · 2 waiting" or "4 signed up". Never who. */
export function placesLine(o: Pick<Opportunity, 'places' | 'taken' | 'waiting'>) {
  if (o.places === null) return o.taken === 0 ? 'Nobody signed up yet' : `${o.taken} signed up`;
  if (isFull(o)) {
    const full = `Full · ${o.places} ${o.places === 1 ? 'place' : 'places'}`;
    return o.waiting ? `${full} · ${o.waiting} waiting` : full;
  }
  return `${o.taken} of ${o.places} ${o.places === 1 ? 'place' : 'places'} taken`;
}

/** 1st, 2nd, 3rd, 4th, 11th, 21st. */
export function ordinal(n: number) {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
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
  /** `wait`: sign up to a full one, which joins its waiting list. */
  action: 'sign-up' | 'wait' | 'answer' | 'withdraw' | null;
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
  if (p.status === 'waiting') {
    const turn = p.turn ? `${ordinal(p.turn)} on the waiting list` : 'on the waiting list';
    return {
      text: own ? `You’re ${turn}. You’ll get a place if one opens` : `${name} is ${turn}`,
      tone: 'attention',
      action: 'withdraw',
    };
  }
  if (p.status === 'awaiting_parent') {
    if (own) return { text: 'Waiting for a parent or guardian to say yes. No place is held yet', tone: 'attention', action: 'withdraw' };
    return {
      text: isFull(o)
        ? `${name} asked to sign up. It’s full, so a yes puts them on the waiting list`
        : `${name} asked to sign up`,
      tone: 'attention',
      action: 'answer',
    };
  }
  if (p.is_child && !o.takes_minors) {
    return { text: own ? 'This one is for athletes 18 and over' : `${name} can’t sign up: this one is for athletes 18 and over`, tone: 'quiet', action: null };
  }
  if (isFull(o)) {
    if (p.status === 'declined' && own) return { text: 'A parent or guardian said no', tone: 'quiet', action: null };
    return {
      text: p.status === 'declined' ? `You said no for ${name}. It’s full now` : 'It’s full',
      tone: 'quiet',
      action: 'wait',
    };
  }
  if (p.status === 'declined') {
    return { text: own ? 'A parent or guardian said no' : `You said no for ${name}`, tone: 'quiet', action: own ? null : 'sign-up' };
  }
  return { text: p.status === 'withdrawn' ? (own ? 'You withdrew' : `${name} was withdrawn`) : null, tone: 'quiet', action: 'sign-up' };
}

/** The button that joins the waiting list of a full opportunity. */
export function waitTitle(p: OpportunityPerson, several: boolean) {
  if (p.relation === 'self') {
    return p.is_child ? 'Ask to join the waiting list' : several ? 'Put myself on the waiting list' : 'Join the waiting list';
  }
  return `Put ${firstName(p.full_name)} on the waiting list`;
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
    if (p.status === 'awaiting_parent' || p.status === 'confirmed' || p.status === 'waiting') {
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

/** The calendar id every opportunity shows under, and the start of each one's event id. */
export const OPPORTUNITY_CALENDAR = 'community-hours';
const EVENT_PREFIX = 'opportunity:';

/** The opportunity behind a calendar event, or null for any other event. */
export function opportunityIdOf(event: Pick<CalendarEvent, 'id'>) {
  return event.id.startsWith(EVENT_PREFIX) ? event.id.slice(EVENT_PREFIX.length) : null;
}

/**
 * The opportunities that belong on the member's calendar: the ones they or
 * their child hold a place on, and the ones they're the club adult for. Not
 * a sign-up still waiting for a parent or on the waiting list: no place yet.
 * A cancelled one stays, struck through, so families see it isn't on.
 */
export function opportunityEvents(data: Opportunities | null, color: string): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (const o of data?.opportunities ?? []) {
    const going = o.people.filter((p) => p.status === 'confirmed');
    if (going.length === 0 && !o.supervising) continue;
    const children = going.filter((p) => p.relation !== 'self').map((p) => firstName(p.full_name));
    const who = [
      going.some((p) => p.relation === 'self') ? 'You have a place.' : null,
      children.length > 0 ? `${children.join(' and ')} ${children.length === 1 ? 'has' : 'have'} a place.` : null,
      o.supervising ? 'You’re the club adult who will be there.' : null,
    ].filter(Boolean);
    events.push({
      id: `${EVENT_PREFIX}${o.id}`,
      title: o.title,
      start: new Date(o.starts_at),
      end: new Date(o.ends_at),
      allDay: false,
      location: o.place,
      description: [who.join(' '), `${hoursLine(o)}.`, runByLine(o) ? `${runByLine(o)}.` : null, o.details]
        .filter(Boolean)
        .join('\n'),
      calendarId: OPPORTUNITY_CALENDAR,
      calendarName: 'Community hours',
      clubWide: false,
      color,
      cancelled: o.cancelled || undefined,
    });
  }
  return events;
}

/** One opportunity in numbers, for the season's report. No names. */
export type OpportunityReportRow = {
  id: string;
  title: string;
  place: string;
  day: string;
  hours: number;
  places: number | null;
  outside: boolean;
  cancelled: boolean;
  ended: boolean;
  signed_up: number;
  waiting: number;
  came: number;
  absent: number;
  unconfirmed: number;
};

export async function fetchOpportunitiesReport() {
  const { data, error } = await supabase.rpc('community_opportunities_report');
  if (error) throw error;
  return (data as OpportunityReportRow[] | null) ?? [];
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
