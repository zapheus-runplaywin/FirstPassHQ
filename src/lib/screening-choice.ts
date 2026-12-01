/**
 * Which Working With Children Check rule applies to a member, chosen by an
 * admin in short steps (src/app/admin/screening.tsx): what can apply to
 * someone in their roles, what each choice means in a line, which steps a
 * choice goes through, what is still missing on a step, and what recording
 * it changes. The database checks everything again when it is recorded.
 */
import { parseDate } from '@/lib/age';
import { rolesLabel } from '@/lib/labels';
import { canBeExempt, isDatedExemption, volunteerExemptionLabels, wwccRoles } from '@/lib/safety';
import type { AppRole, VolunteerExemptionBasis } from '@/lib/types';

/**
 * How someone is screened: a card, a lodged application, one of the four
 * volunteer exemptions, or an exemption an admin gives with a reason.
 */
export type ScreeningChoice = 'card' | 'application' | VolunteerExemptionBasis | 'reason';

/** One screen of the job: which rule, what that rule needs, then everything read back. */
export type ScreeningStep = 'which' | 'details' | 'confirm';

/** What decides the choices on offer. */
export type ScreeningFacts = {
  roles: AppRole[];
  /** Under 18. */
  minor: boolean;
  /** A child to volunteer for: one linked to them, or for a temporary helper any athlete under 18. */
  hasChild: boolean;
  /** A current card is on their record. */
  cardCurrent: boolean;
};

const isHelper = (roles: AppRole[]) => roles.includes('volunteer');

/** Roles that can be screened by a volunteer exemption instead of a card. */
export function canVolunteerExempt(roles: AppRole[]) {
  return isHelper(roles) || roles.some((r) => wwccRoles.includes(r) || r === 'statistician');
}

/** Whether there is anything to choose: guests and people in no screened role only ever show a card. */
export function hasScreeningChoice(roles: AppRole[]) {
  return canVolunteerExempt(roles) || canBeExempt(roles);
}

/** What each choice is called, as a row to tap and when read back. */
export const screeningChoiceLabels: Record<ScreeningChoice, string> = {
  card: 'Has a card',
  application: 'Has applied for a check',
  ...volunteerExemptionLabels,
  reason: 'Exempt, with a reason',
};

/** What each choice means, in a line under its name. */
export const screeningChoiceHelp: Record<ScreeningChoice, string> = {
  card: 'They hold a Working With Children Check card, or are getting one. You check the card in four steps.',
  application:
    'They’ve lodged an application, new or a renewal, and have the receipt. They can work while it’s assessed.',
  parent_volunteer:
    'A parent volunteering at the club their own child plays in. Lasts until the child turns 18 or leaves.',
  under_18_volunteer: 'A volunteer under 18 doesn’t need a check. Lasts until they turn 18.',
  short_term_visitor:
    'Someone who doesn’t normally live in WA, for the two weeks after they arrive. Once in any 12 months.',
  national_event:
    'Someone who doesn’t normally live in WA, for up to 30 days at a national event or tour. Once in any 12 months.',
  reason:
    'Their role never puts them with children, such as a treasurer who isn’t at training or games. You write why.',
};

/** The choices that can apply to someone, in the order they're offered. */
export function screeningChoices(facts: ScreeningFacts): ScreeningChoice[] {
  const { roles, minor, hasChild, cardCurrent } = facts;
  const volunteer = canVolunteerExempt(roles);
  const choices: ScreeningChoice[] = ['card'];
  // Someone with no current card who could be working on a lodged application.
  if (!cardCurrent && !minor && !isHelper(roles)) choices.push('application');
  if (volunteer && hasChild) choices.push('parent_volunteer');
  if (volunteer && minor) choices.push('under_18_volunteer');
  if (volunteer) choices.push('short_term_visitor', 'national_event');
  if (canBeExempt(roles)) choices.push('reason');
  return choices;
}

/**
 * Why a parent isn't offered the parent volunteer exemption, when they could
 * be once their child is linked; null when it is offered or can't apply.
 */
export function parentVolunteerHint(facts: ScreeningFacts): string | null {
  if (!canVolunteerExempt(facts.roles) || facts.hasChild) return null;
  return isHelper(facts.roles)
    ? 'Parent volunteer isn’t offered: the club has no approved athlete under 18 for them to be a parent of.'
    : 'A parent volunteering at their own child’s club? Link them to their child on the Family tab first, then come back.';
}

/** Whether a choice has a step of its own for what it needs. */
export function hasScreeningDetails(choice: ScreeningChoice | null) {
  return (
    choice === 'parent_volunteer' ||
    choice === 'short_term_visitor' ||
    choice === 'national_event' ||
    choice === 'reason'
  );
}

/** The steps a choice goes through, in order. */
export function screeningSteps(choice: ScreeningChoice | null): ScreeningStep[] {
  return hasScreeningDetails(choice) ? ['which', 'details', 'confirm'] : ['which', 'confirm'];
}

/** What a step is called. */
export function screeningStepTitle(step: ScreeningStep, choice: ScreeningChoice | null) {
  if (step === 'which') return 'Which rule applies?';
  if (step === 'confirm') return 'Confirm';
  if (choice === 'parent_volunteer') return 'Their child';
  if (choice === 'short_term_visitor') return 'When they arrived';
  if (choice === 'national_event') return 'The event or tour';
  return 'Why they’re exempt';
}

/** Everything chosen and typed on the steps so far. */
export type ScreeningAnswers = {
  choice: ScreeningChoice | null;
  childId: string | null;
  /** A visitor's arrival in WA, or the first day of the event or tour, as typed. */
  from: string;
  eventName: string;
  organiser: string;
  reason: string;
};

/** What still has to be fixed on a step before going on, or null. */
export function screeningProblem(step: ScreeningStep, a: ScreeningAnswers): string | null {
  if (step === 'which') return a.choice ? null : 'Choose the one that applies to them.';
  if (step !== 'details') return null;
  if (a.choice === 'parent_volunteer') {
    return a.childId ? null : 'Choose the child they volunteer for.';
  }
  if (a.choice === 'short_term_visitor') {
    return parseDate(a.from) ? null : 'Enter the day they arrived in WA as DD/MM/YYYY.';
  }
  if (a.choice === 'national_event') {
    if (!parseDate(a.from)) return 'Enter the first day of the event or tour as DD/MM/YYYY.';
    if (!a.eventName.trim() || !a.organiser.trim()) {
      return 'Enter the event or tour, and the body organising it.';
    }
    return null;
  }
  if (a.choice === 'reason') {
    return a.reason.trim() ? null : 'Write why they don’t need a Working With Children Check.';
  }
  return null;
}

/** What is on their record now. */
export type ScreeningNow = {
  /** The reason an admin exempted them, if one did. */
  reason: string | null;
  /** Their open volunteer exemption, if they have one. */
  exemption: {
    basis: VolunteerExemptionBasis;
    child_id: string | null;
    starts_on: string | null;
    event_name: string | null;
    organiser: string | null;
  } | null;
  /** They have an open lodged application. */
  hasApplication?: boolean;
};

/** The choice their record shows now: an exemption if they have one, otherwise a card. */
export function currentScreening(now: ScreeningNow): ScreeningChoice {
  if (now.exemption) return now.exemption.basis;
  if (now.reason) return 'reason';
  return now.hasApplication ? 'application' : 'card';
}

const isBasis = (choice: ScreeningChoice | null): choice is VolunteerExemptionBasis =>
  choice === 'parent_volunteer' ||
  choice === 'under_18_volunteer' ||
  choice === 'short_term_visitor' ||
  choice === 'national_event';

/**
 * What recording a choice does to their record: the volunteer exemption to
 * set, whether the open one ends, and the reason to write or clear. Each is
 * left out when the record already says it, so a choice that changes
 * nothing sends nothing.
 */
export type ScreeningChanges = {
  setExemption: {
    basis: VolunteerExemptionBasis;
    childId: string | null;
    startsOn: string | null;
    eventName: string | null;
    organiser: string | null;
  } | null;
  /** The note to end their open volunteer exemption with, or null to leave it. */
  endExemption: string | null;
  /** The reason to record, '' to clear it, or null to leave it. */
  reason: string | null;
};

export function screeningChanges(a: ScreeningAnswers, now: ScreeningNow): ScreeningChanges {
  const changes: ScreeningChanges = { setExemption: null, endExemption: null, reason: null };
  const { choice } = a;
  if (!choice) return changes;
  if (isBasis(choice)) {
    const dated = isDatedExemption(choice);
    const wanted = {
      basis: choice,
      childId: choice === 'parent_volunteer' ? a.childId : null,
      startsOn: dated ? (parseDate(a.from) ?? null) : null,
      eventName: choice === 'national_event' ? a.eventName.trim() || null : null,
      organiser: choice === 'national_event' ? a.organiser.trim() || null : null,
    };
    const open = now.exemption;
    const same =
      !!open &&
      open.basis === wanted.basis &&
      open.child_id === wanted.childId &&
      (open.starts_on ?? null) === wanted.startsOn &&
      (open.event_name ?? null) === wanted.eventName &&
      (open.organiser ?? null) === wanted.organiser;
    if (!same) changes.setExemption = wanted;
    if (now.reason) changes.reason = '';
    return changes;
  }
  if (now.exemption) {
    changes.endExemption =
      choice === 'reason' ? 'Changed to an exemption with a reason' : 'Changed to a Working With Children Check';
  }
  if (choice === 'reason') {
    if (a.reason.trim() !== (now.reason ?? '')) changes.reason = a.reason.trim();
  } else if (now.reason) {
    changes.reason = '';
  }
  return changes;
}

/** Whether recording would change anything. */
export function changesAnything(changes: ScreeningChanges) {
  return !!changes.setExemption || changes.endExemption !== null || changes.reason !== null;
}

/** The roles of theirs that wait on a check or an exemption, as "coach and statistician". */
function waitingRoles(roles: AppRole[]) {
  return rolesLabel(
    roles.filter((r) => wwccRoles.includes(r) || r === 'volunteer' || r === 'statistician'),
  ).toLowerCase();
}

/** What happens once a choice is recorded, read on the last step. */
export function screeningOutcome(choice: ScreeningChoice, roles: AppRole[], now: ScreeningNow): string {
  const ends = now.exemption
    ? ` Their ${volunteerExemptionLabels[now.exemption.basis].toLowerCase()} exemption ends.`
    : now.reason
      ? ' Their exemption with a reason ends.'
      : '';
  if (choice === 'card') {
    return `They need a current card on their record.${ends} Next, check their card: it takes four short steps.`;
  }
  if (choice === 'application') {
    return `They can work while the application is assessed, once it’s recorded.${ends} Next, on their Checks tab, record it under Check applied for: the receipt and the day they applied. Being supervised by someone with a check doesn’t count.`;
  }
  if (choice === 'reason') {
    return `They’re shown as exempt, with your name and today’s date, and aren’t asked for a card.${now.exemption ? ends : ''} Change this if their role changes.`;
  }
  const how = isHelper(roles)
    ? 'see Read the declaration in their Before you help steps'
    : 'get a to-do to accept the exemption declaration';
  const until =
    choice === 'parent_volunteer'
      ? 'when their child turns 18 or leaves'
      : choice === 'under_18_volunteer'
        ? 'when they turn 18'
        : 'after its last day';
  return `They’ll ${how}. Their ${waitingRoles(roles)} role starts when they do. It ends by itself ${until}.${now.reason ? ends : ''}`;
}

/** What the last step's button says. */
export function screeningButton(choice: ScreeningChoice, changes: ScreeningChanges) {
  const changing = changesAnything(changes);
  if (choice === 'card') return changing ? 'Record, then check their card' : 'Check their card';
  if (choice === 'application') return changing ? 'Record' : 'Done';
  return changing ? 'Record exemption' : 'Done';
}
