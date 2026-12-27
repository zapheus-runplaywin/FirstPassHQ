/**
 * What everyone signed, and the team a head coach proposes from a round
 * (SEL-26, SEL-27). Who may read or send either is the database's call
 * (supabase/tests/selection-proposed-teams.sql).
 */
import { formatDateString, toDateString } from '@/lib/injuries';
import type { TeamSelection } from '@/lib/types';

/** One athlete the member has signed for, with who else signed, by name. */
export type SignedAthlete = {
  athlete_id: string;
  name: string | null;
  signed: { name: string | null; mine: boolean; recommendation: string | null }[];
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export type ProposedPlace = { athlete_id: string; selection: TeamSelection };

/** Places by athlete: someone with none isn't in the team. */
export type Places = Record<string, TeamSelection | undefined>;

export type TeamProposal = {
  id: string;
  status: 'sent' | 'replaced' | 'taken_back' | 'sent_back' | 'confirmed';
  sent_by_name: string | null;
  sent_at: string;
  answered_by_name: string | null;
  answered_at: string | null;
  places: ProposedPlace[];
};

/** A team of the round's squad, or the round's own team, with the last thing its head coach sent. */
export type ProposableTeam = {
  team_id: string;
  team_name: string;
  /** 'squad': the round's own squad, where a place means staying in it (SEL-29). Missing from an older database. */
  kind?: 'squad' | 'team';
  proposal: TeamProposal | null;
};

/** The proposal waiting for an admin on a team. */
export type WaitingProposal = {
  id: string;
  round_name: string;
  sent_by_name: string | null;
  sent_at: string;
  places: ProposedPlace[];
  /** The head coach's own child, or the head coach: the admin decides their place. */
  left_to_you: { id: string; name: string | null }[];
};

/** "Casey Coach: Final team", or that a selector signed without one. */
export function signedLine(signed: SignedAthlete['signed'][number]) {
  return `${signed.name ?? 'A selector'}${signed.mine ? ' (you)' : ''}: ${signed.recommendation ?? 'no recommendation'}`;
}

export function placesOf(proposal: Pick<TeamProposal, 'places'> | null): Places {
  return Object.fromEntries((proposal?.places ?? []).map((p) => [p.athlete_id, p.selection]));
}

/** What is sent: a place for each athlete who has one, leaving out anyone no longer in the round. */
export function toProposedPlaces(athletes: { id: string; place?: TeamSelection }[]): ProposedPlace[] {
  return athletes.flatMap((a) => (a.place ? [{ athlete_id: a.id, selection: a.place }] : []));
}

/** "24 staying · 6 not staying". */
export function stayingLine(staying: number, leaving: number) {
  return `${staying} staying · ${leaving} not staying`;
}

/** Everyone who stays under a proposal: who was proposed, and whoever is left to the admin until they choose. */
export function stayingUnder(proposal: Pick<WaitingProposal, 'places' | 'left_to_you'>) {
  return new Set([...proposal.places.map((p) => p.athlete_id), ...proposal.left_to_you.map((a) => a.id)]);
}

/** Said before a squad is cut: who leaves, by name, and that someone should have told them first. */
export function cutWarning(names: string[]) {
  if (names.length === 0) return 'Everyone stays in the squad.';
  return `Leaving: ${names.join(', ')}. They and their parents stop seeing the squad as soon as you confirm. Check the head coach has talked to them first.`;
}

/** "12 final team · 1 training partner". */
export function placesLine(picks: (string | undefined)[]) {
  const count = (pick: TeamSelection) => picks.filter((p) => p === pick).length;
  return `${count('touring')} final team · ${plural(count('training_partner'), 'training partner', 'training partners')}`;
}

const day = (at: string | null) => (at ? formatDateString(toDateString(new Date(at))) : '');

/** Where a proposed team stands, for the head coach who sent it, or null when nothing was sent. */
export function proposalStatusLine(proposal: TeamProposal | null) {
  if (!proposal) return null;
  const who = proposal.answered_by_name ?? 'An admin';
  switch (proposal.status) {
    case 'sent':
      return `Sent ${day(proposal.sent_at)}, waiting for an admin`;
    case 'sent_back':
      return `${who} sent it back ${day(proposal.answered_at)}. Talk to them, then send it again.`;
    case 'confirmed':
      return `${who} confirmed it ${day(proposal.answered_at)}`;
    default:
      return null;
  }
}

/**
 * What naming a team changes, by name, before it is saved: null when nothing
 * does. `before` and `after` are each person's pick ('out' when not in it).
 */
export function teamChanges(
  people: { profile_id: string; full_name: string | null }[],
  before: Record<string, string>,
  after: Record<string, string>,
) {
  const names = (test: (was: string, is: string) => boolean) =>
    people
      .filter((p) => test(before[p.profile_id] ?? 'out', after[p.profile_id] ?? 'out'))
      .map((p) => p.full_name ?? 'Unnamed member');
  const joining = names((was, is) => was === 'out' && is !== 'out');
  const leaving = names((was, is) => was !== 'out' && is === 'out');
  const moving = names((was, is) => was !== is && was !== 'out' && is !== 'out');
  return [
    joining.length ? `Joining: ${joining.join(', ')}.` : null,
    leaving.length ? `Leaving: ${leaving.join(', ')}.` : null,
    moving.length ? `New place: ${moving.join(', ')}.` : null,
  ]
    .filter(Boolean)
    .join(' ') || null;
}

/** Said before a team is saved: they see it at once, so someone should have told them first. */
export const TELL_THEM_FIRST =
  'Everyone in the team sees it as soon as you save. Check the head coach has talked to the athletes first, those who missed out too.';
