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

// ---------------------------------------------------------------------------
// Whether the selectors agree (SEL-33), and what an auditor compares (SEL-34)
// ---------------------------------------------------------------------------

/** How many of a round's selectors agree with what was proposed, its head coach included. */
export type Agreement = { agreed: number; disagreed: number; waiting: number };

/** One selector's answer. `agrees` is null until they give one. */
export type SelectorAnswer = {
  name: string | null;
  /** The head coach, who agrees by sending it. */
  proposed: boolean;
  agrees: boolean | null;
  reason: string | null;
  /** The reason names the reader's own child, so it isn't shown to them. */
  reason_hidden: boolean;
  answered_at: string | null;
};

/** The round's auditors, how many signed it off since it was proposed, and how many of those raised something still open. */
export type ProposalAudit = { auditors: number; signed: number; raised: number };

/** Where a proposal stands before it is confirmed. */
export type ProposalAnswers = {
  /** Null when it was sent before the selectors were asked. */
  agreement: Agreement | null;
  /** By name for the head coach and the round's auditors; null for an admin, who gets counts. */
  selectors: SelectorAnswer[] | null;
  /** For admins only. */
  audit: ProposalAudit | null;
};

/** What a selector is shown of a proposed squad or team. */
export type ProposalToAnswer = {
  id: string;
  team_id: string;
  team_name: string;
  kind: 'squad' | 'team';
  status: 'sent' | 'confirmed';
  sent_by_name: string | null;
  sent_by_me: boolean;
  sent_at: string;
  answered_at: string | null;
  changed: boolean;
  my_answer: { agrees: boolean; reason: string | null; answered_at: string } | null;
  athletes: { id: string; name: string | null; place: TeamSelection | null; left_to_admin: boolean }[];
};

export type RoundProposals = {
  /** Athletes the member hasn't signed for: nobody's place is shown until there are none. */
  left_to_sign: number;
  /** Athletes in the round the member never assesses: their own children. */
  hidden: number;
  proposals: ProposalToAnswer[];
};

/** Everything proposed from a round, as its auditor reads it. */
export type AuditedProposal = {
  id: string;
  team_name: string;
  kind: 'squad' | 'team';
  status: TeamProposal['status'];
  /** The one that stands for this squad or team: only it lists the athletes. */
  latest: boolean;
  sent_by_name: string | null;
  sent_at: string;
  answered_by_name: string | null;
  answered_at: string | null;
  changed: boolean;
  /** Null when it was sent before the selectors were asked. */
  agreement: Agreement | null;
  selectors: SelectorAnswer[];
  places_kept: boolean;
  athletes: {
    id: string;
    name: string | null;
    place: TeamSelection | null;
    confirmed_place: TeamSelection | null;
    signed: { name: string | null; recommendation: string | null }[];
  }[];
};

/** One athlete's place in a proposed squad or team, for the auditor. */
export type AuditedPlace = {
  team_name: string;
  kind: 'squad' | 'team';
  status: 'sent' | 'confirmed';
  place: TeamSelection | null;
  confirmed_place: TeamSelection | null;
  /** False for one confirmed before the places were kept. */
  places_kept: boolean;
};

/** The longest a selector's reason can be. */
export const REASON_MAX = 500;

/** "3 of 4 selectors agree. 1 doesn’t. 1 hasn’t answered." */
export function agreementLine({ agreed, disagreed, waiting }: Agreement) {
  const all = agreed + disagreed + waiting;
  if (all === 1) return 'The head coach is the only selector';
  return [
    `${agreed} of ${all} selectors ${agreed === 1 ? 'agrees' : 'agree'}`,
    disagreed > 0 ? `${disagreed} ${disagreed === 1 ? 'doesn’t' : 'don’t'}` : null,
    waiting > 0 ? `${waiting} ${waiting === 1 ? 'hasn’t' : 'haven’t'} answered` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Everyone asked has answered, and agrees. */
export const allAgree = (a: Agreement) => a.disagreed === 0 && a.waiting === 0;

/** Where the audit stands, for an admin about to confirm (SEL-35). */
export function auditLine({ auditors, signed, raised }: ProposalAudit): { text: string; ready: boolean } {
  if (signed === 0) {
    return auditors === 0
      ? { text: 'This round has no auditor, so nobody has checked it', ready: false }
      : { text: 'The auditor hasn’t signed off yet', ready: false };
  }
  if (raised > 0) return { text: 'An auditor signed off, and raised something that isn’t followed up yet', ready: false };
  return { text: 'An auditor has signed off', ready: true };
}

/** What an admin should know before they confirm, or null when there is nothing. It never stops them. */
export function beforeConfirming({ agreement, audit }: Pick<ProposalAnswers, 'agreement' | 'audit'>) {
  const lines = [
    audit && !auditLine(audit).ready ? auditLine(audit).text : null,
    agreement && !allAgree(agreement) ? agreementLine(agreement) : null,
  ].filter(Boolean);
  return lines.length > 0 ? `Before you confirm: ${lines.join('. ')}. The committee’s report shows this.` : null;
}

/** "Ola Selector doesn’t agree". */
export function answerLine(s: Pick<SelectorAnswer, 'name' | 'proposed' | 'agrees'>) {
  const name = s.name ?? 'A selector';
  if (s.proposed) return `${name} proposed it`;
  if (s.agrees === null) return `${name} hasn’t answered`;
  return `${name} ${s.agrees ? 'agrees' : 'doesn’t agree'}`;
}

/** What a place means: staying in a squad, or a place in a team. */
export function placeLabel(kind: 'squad' | 'team', place: TeamSelection | null) {
  if (kind === 'squad') return place ? 'Stays in the squad' : 'Not staying';
  if (!place) return 'Not in the team';
  return place === 'touring' ? 'Final team' : 'Training partner';
}

/** "Proposed: Final team. Confirmed: Training partner", and whether the two differ. */
export function auditedPlaceLine(p: Omit<AuditedPlace, 'team_name'>) {
  const proposed = placeLabel(p.kind, p.place);
  if (p.status !== 'confirmed') return { text: `Proposed: ${proposed}. Not confirmed yet`, differs: false };
  if (!p.places_kept) return { text: `Proposed: ${proposed}`, differs: false };
  const confirmed = placeLabel(p.kind, p.confirmed_place);
  if (confirmed === proposed) return { text: `Proposed and confirmed: ${proposed}`, differs: false };
  return { text: `Proposed: ${proposed}. Confirmed: ${confirmed}`, differs: true };
}

/** What happened to a proposal, for the auditor. */
export function auditedStatusLine(p: Pick<AuditedProposal, 'status' | 'sent_by_name' | 'sent_at' | 'answered_by_name' | 'answered_at' | 'changed'>) {
  const sentLine = `Sent by ${p.sent_by_name ?? 'the head coach'} ${day(p.sent_at)}`;
  const who = p.answered_by_name ?? 'an admin';
  switch (p.status) {
    case 'confirmed':
      return `${sentLine}. Confirmed by ${who} ${day(p.answered_at)}${p.changed ? ', with changes' : ''}`;
    case 'sent_back':
      return `${sentLine}. Sent back by ${who} ${day(p.answered_at)}`;
    case 'taken_back':
      return `${sentLine}. Taken back ${day(p.answered_at)}`;
    case 'replaced':
      return `${sentLine}. Replaced by a newer one ${day(p.answered_at)}`;
    default:
      return `${sentLine}. Waiting for an admin`;
  }
}
