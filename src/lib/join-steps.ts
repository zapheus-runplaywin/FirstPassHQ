/**
 * Asking to join the club, in short steps (src/app/join.tsx): which steps a
 * role goes through, what each is called, what each role means in a line,
 * and what is still missing on a step before the next one opens. The
 * database checks everything again when the request is sent.
 */
import { isMinor, isUnder13, parseDate, under13Message } from '@/lib/age';
import { looksLikeLinkCode } from '@/lib/guardian-links';
import { isTeamRole } from '@/lib/labels';
import { childDetailsProblem } from '@/lib/no-app-child';
import type { AppRole, VolunteerScreening } from '@/lib/types';

/**
 * One screen of the request: who you are, your role, what that role needs
 * (a squad, your child, or what you'll help with), what lets the club
 * confirm it's you, then everything read back before it's sent.
 */
export type JoinStep = 'you' | 'role' | 'details' | 'club' | 'send';

/** What each role is, in a line, under its name on the role step. */
export const joinRoleHelp: Partial<Record<AppRole, string>> = {
  athlete: 'You play or train with the club.',
  guardian: 'A parent or guardian of an athlete under 18.',
  coach: 'A head coach or assistant coach.',
  manager: 'A squad or team manager.',
  committee: 'A member of the club’s committee.',
  physio: 'One of the club’s physiotherapists.',
  statistician: 'You record live game stats in FirstPass Vantage.',
  studio:
    'You run the club’s live streams in FirstPass Studio. Not a club member: Studio only reads the club’s game stats, and you won’t see its members, calendar or messages.',
  guest: 'Anyone else the club lets in, such as a partner or sponsor. Guests are 18 or over.',
  volunteer:
    'You’re helping for a day or a short time, such as at a carnival or clinic. Not a club member.',
};

/** Whether a role picks a squad or team when asking to join. Parents follow their children. */
export function joinsAGroup(role: AppRole | null) {
  return role !== null && role !== 'guardian' && isTeamRole(role);
}

/** Whether a role has a step of its own between choosing it and confirming who you are. */
export function hasDetailsStep(role: AppRole | null) {
  return joinsAGroup(role) || role === 'guardian' || role === 'volunteer';
}

/** The steps someone asking for this role goes through, in order. */
export function joinSteps(role: AppRole | null): JoinStep[] {
  return hasDetailsStep(role)
    ? ['you', 'role', 'details', 'club', 'send']
    : ['you', 'role', 'club', 'send'];
}

/** What a step is called. `word` is "squad", or "team" in a club without squads. */
export function joinStepTitle(step: JoinStep, role: AppRole | null, word: 'squad' | 'team') {
  if (step === 'you') return 'About you';
  if (step === 'role') return 'Your role';
  if (step === 'club') return 'Confirm it’s you';
  if (step === 'send') return 'Check and send';
  if (role === 'guardian') return 'Your child';
  if (role === 'volunteer') return 'Helping out';
  return word === 'squad' ? 'Your squad' : 'Your team';
}

/** An athlete aged 13 to 17: a parent or guardian has to join too. */
export function isChildAthlete(role: AppRole | null, dateOfBirth: string) {
  const dob = parseDate(dateOfBirth);
  return role === 'athlete' && !!dob && isMinor(dob, false) && !isUnder13(dob);
}

/** Everything typed on the steps so far. */
export type JoinAnswers = {
  fullName: string;
  dateOfBirth: string;
  role: AppRole | null;
  guardianEmail: string;
  /** A parent's child won't use the app, so the club adds the child. */
  noApp: boolean;
  childName: string;
  childDob: string;
  childCode: string;
  task: string;
  from: string;
  until: string;
  screening: VolunteerScreening | null;
  cardNumber: string;
  playhqEmail: string;
  needsPassword: boolean;
  password: string;
};

/**
 * What still has to be fixed on a step before going on, or null. Someone
 * under 13 gets `under13Message`, the same words the database sends.
 */
export function joinStepProblem(step: JoinStep, a: JoinAnswers): string | null {
  if (step === 'you') {
    if (!a.fullName.trim()) return 'Please enter your name.';
    const dob = parseDate(a.dateOfBirth);
    if (!dob) return 'Please enter your date of birth as DD/MM/YYYY.';
    // Nobody under 13 joins this year (Matt, 18 November 2026).
    if (isUnder13(dob)) return under13Message;
    return null;
  }
  if (step === 'role') return a.role ? null : 'Please choose what best describes you.';
  if (step === 'details') {
    if (isChildAthlete(a.role, a.dateOfBirth) && !a.guardianEmail.trim()) {
      return 'Please enter the email of a parent or guardian.';
    }
    if (a.role === 'guardian' && a.noApp) return childDetailsProblem(a.childName, a.childDob);
    if (a.role === 'guardian' && a.childCode.trim() && !looksLikeLinkCode(a.childCode)) {
      return 'Enter the 6-letter code from your child’s app, such as 7KQ-4MD, or leave it blank.';
    }
    if (a.role === 'volunteer') {
      if (!a.task.trim()) return 'Please say what you’ll help with.';
      if (!parseDate(a.from) || !parseDate(a.until)) {
        return 'Please enter your first and last day as DD/MM/YYYY.';
      }
      if (!a.screening) return 'Please choose how you’re screened to work with children.';
      if (a.screening === 'card' && !a.cardNumber.trim()) {
        return 'Please enter your Working With Children Check card number.';
      }
    }
    return null;
  }
  if (step === 'club') {
    if (a.role === 'guardian' && !a.playhqEmail.trim()) {
      return 'Please enter the email you used to register with PlayHQ.';
    }
    if (a.needsPassword && !a.password.trim()) {
      return 'Please enter the club password. A club admin can give it to you.';
    }
    return null;
  }
  return null;
}

/** The first step with something still to fix, and what it is; null when the request can be sent. */
export function firstJoinProblem(a: JoinAnswers): { step: JoinStep; problem: string } | null {
  for (const step of joinSteps(a.role)) {
    const problem = joinStepProblem(step, a);
    if (problem) return { step, problem };
  }
  return null;
}
