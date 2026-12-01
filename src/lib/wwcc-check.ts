import { formatDate, parseDate } from '@/lib/age';
import { clubToday } from '@/lib/club-time';
import { roleLabels } from '@/lib/labels';
import { rolesOf } from '@/lib/roles';
import { barringNotices, wwccRecordIssues, wwccStatus } from '@/lib/safety';
import type {
  AppRole,
  Profile,
  ScreeningNoticeKind,
  WwccSubmission,
  WwccValidationMethod,
} from '@/lib/types';

/**
 * The two jobs an admin does with a Working With Children Check, as steps
 * (pilot feedback, 1 December 2026: it wasn't clear what checking a card
 * needs). Checking a card, when someone joins, renews or is due again:
 * src/app/admin/wwcc-check.tsx. Recording a notice the Screening Unit sent
 * about a member: src/app/admin/screening-notice.tsx. The rules themselves
 * are the database's (`admin_set_member_details`, `admin_validate_wwcc`,
 * `admin_accept_wwcc_submission`, `admin_record_screening_notice`); this
 * file only says what each step asks for and what recording it will do.
 */

/**
 * The Screening Unit's online services: "Check WWC Card validity" and
 * "Register card holders" are both there.
 */
export const SCREENING_UNIT_SERVICES_URL = 'https://workingwithchildren.wa.gov.au/online-services';

// ---------------------------------------------------------------------------
// Checking a card

export const CHECK_STEPS = ['card', 'check', 'register', 'confirm'] as const;
export type CheckStep = (typeof CHECK_STEPS)[number];

export const checkStepTitles: Record<CheckStep, string> = {
  card: 'The card',
  check: 'Check it',
  register: 'Register them with the Screening Unit',
  confirm: 'Confirm',
};

/**
 * Where a member's card is up to, which decides how the steps start:
 * `sent` a card they sent in is waiting; `first` no card is recorded;
 * `renew` the recorded card has expired or runs out soon; `again` a current
 * card to check again.
 */
export type CheckStart = 'sent' | 'first' | 'renew' | 'again';

type CardFields = Pick<Profile, 'wwcc_number' | 'wwcc_expires_on'>;

export function checkStart(member: CardFields, submission: WwccSubmission | null): CheckStart {
  if (submission) return 'sent';
  const status = wwccStatus(member).kind;
  if (status === 'missing') return 'first';
  if (status === 'expired' || status === 'expiring') return 'renew';
  return 'again';
}

/** The button on a member's Checks tab that opens the steps. */
export const checkButtonTitles: Record<CheckStart, string> = {
  sent: 'Check the card they sent in',
  first: 'Add and check their card',
  renew: 'Record their renewed card',
  again: 'Check their card again',
};

/**
 * Whether the member's card needs an admin now, so the button is the main
 * one on the page: a card sent in, no current card, or a current card never
 * checked, checked over a year ago or not registered with the Screening Unit.
 */
export function checkNeeded(
  member: CardFields & Pick<Profile, 'wwcc_validated_at' | 'wwcc_unit_linked_at'>,
  submission: WwccSubmission | null,
): boolean {
  return checkStart(member, submission) !== 'again' || wwccRecordIssues(member).length > 0;
}

/** Today plus three years: the latest day a card can expire. */
export function latestExpiry(today: string = clubToday()): string {
  const year = Number(today.slice(0, 4)) + 3;
  // 29 February has no day three years on: the card runs out on the 28th.
  const rest = today.slice(4) === '-02-29' ? '-02-28' : today.slice(4);
  return `${year}${rest}`;
}

/**
 * Why the card typed at the first step can't go on, or null. A card the
 * member already has recorded keeps its expiry, however far away, as long as
 * neither the number nor the date is changed.
 */
export function cardProblem(
  number: string,
  expiresText: string,
  saved: CardFields,
  today: string = clubToday(),
): string | null {
  if (!number.trim()) return 'Enter the card number.';
  const expires = parseDate(expiresText);
  if (!expires) return 'Enter the expiry date on the card as DD/MM/YYYY.';
  if (expires < today) {
    return `That card expired on ${formatDate(expires)}. Ask them for their renewed card.`;
  }
  if (!sameCard(number, expires, saved) && expires > latestExpiry(today)) {
    return 'A Working With Children Check lasts three years. Check the expiry date on the card.';
  }
  return null;
}

/** Whether the number and expiry are the ones already recorded for them. */
export function sameCard(number: string, expires: string | null, saved: CardFields): boolean {
  return (
    number.trim().toUpperCase() === (saved.wwcc_number ?? '') &&
    expires === (saved.wwcc_expires_on ?? null)
  );
}

/** Why the second step can't go on, or null. */
export function checkProblem(cardName: string, method: WwccValidationMethod | null): string | null {
  if (!method) return 'Choose how you checked the card.';
  if (!cardName.trim()) return 'Enter the name as it appears on the card.';
  return null;
}

/** What each way of checking a card means, under its name at the second step. */
export const checkMethodHelp: Record<WwccValidationMethod, string> = {
  online:
    'You used Check WWC Card validity on the Screening Unit’s website, and it says the card is valid.',
  card_sighted: 'You held the card, or they showed it to you, and it’s theirs.',
  unit_letter: 'The club has the Screening Unit’s letter saying their card was issued.',
};

// ---------------------------------------------------------------------------
// A notice from the Screening Unit

/** What each kind of notice means, under its name. */
export const noticeHelp: Record<ScreeningNoticeKind, string> = {
  interim_negative_notice:
    'The Unit is still deciding. They must not do child-related work until it has.',
  negative_notice: 'The Unit has decided they can’t do child-related work.',
  interstate_decision:
    'Another state or territory has refused, suspended or cancelled their check, so they can’t hold a WA card.',
  card_cancelled: 'Their card no longer counts.',
  other:
    'Anything else the Unit sends about them, such as an application withdrawn or a change of details.',
};

/**
 * Roles a barring notice stands a member down from at once. Same list as
 * `public.admin_record_screening_notice` in the database.
 */
export const noticeStandDownRoles: AppRole[] = [
  'coach',
  'manager',
  'physio',
  'committee',
  'admin',
  'volunteer',
  'statistician',
  'studio',
];

/**
 * What recording a notice of this kind does to the member: `stand-down` it
 * stands them down now, `already` they're stood down already and stay so,
 * `record` it's only kept on their record.
 */
export type NoticeEffect = 'stand-down' | 'already' | 'record';

type NoticeMember = Pick<Profile, 'role' | 'extra_roles' | 'stood_down_at'>;

export function noticeEffect(kind: ScreeningNoticeKind, member: NoticeMember): NoticeEffect {
  if (!barringNotices.includes(kind)) return 'record';
  if (member.stood_down_at) return 'already';
  return rolesStoodDown(member).length > 0 ? 'stand-down' : 'record';
}

/** The roles a barring notice would stop, in the order the member holds them. */
export function rolesStoodDown(member: Pick<Profile, 'role' | 'extra_roles'>): AppRole[] {
  return rolesOf(member).filter((r) => noticeStandDownRoles.includes(r));
}

/** What recording the notice will do, in a sentence the admin reads before confirming. */
export function noticeEffectText(
  kind: ScreeningNoticeKind,
  member: NoticeMember,
  name: string,
): string {
  const effect = noticeEffect(kind, member);
  if (effect === 'stand-down') {
    const stopped = rolesStoodDown(member).map((r) => roleLabels[r].toLowerCase());
    return (
      `Recording this stands ${name} down straight away. Their ${listOf(stopped)} ` +
      `${stopped.length === 1 ? 'role stops' : 'roles stop'} and they’re taken out of this ` +
      'season’s squads and teams until an admin lifts the stand-down.'
    );
  }
  if (effect === 'already') {
    return `${name} is already stood down and stays stood down. The notice is kept on their record.`;
  }
  return barringNotices.includes(kind)
    ? `${name} holds no role that a stand-down pauses, so nothing else changes. The notice is kept on their record: don’t give them a role that works with children.`
    : `The notice is kept on ${name}’s record. Nothing else changes.`;
}

/** Whether the governing body has to be told about a notice of this kind. */
export function mustTellGoverningBody(kind: ScreeningNoticeKind): boolean {
  return barringNotices.includes(kind);
}

/** Why the "when it arrived" step can't go on, or null. */
export function noticeProblem(
  receivedText: string,
  action: string,
  today: string = clubToday(),
): string | null {
  const received = parseDate(receivedText);
  if (!received) return 'Enter the date it arrived as DD/MM/YYYY.';
  if (received > today) return 'The date it arrived can’t be after today.';
  if (!action.trim()) return 'Write what the club did about it.';
  return null;
}

/** "a", "a and b", "a, b and c". */
function listOf(words: string[]): string {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
