/**
 * Where an injury is up to on the way back to playing, and who acts next.
 *
 * Getting cleared takes four steps, in order: the injury is reported, the
 * athlete or a parent or guardian asks for clearance, a coach or physio
 * endorses it, and a committee member accepts it. The injury's status says
 * how many are done; this turns it into the list the injury screen shows
 * (src/components/clearance-progress.tsx), with one line under the step to do
 * next saying whose turn it is. The database decides who may do each step.
 */
import type { Injury, InjuryStatus, InjuryUpdate } from '@/lib/types';

export type ClearanceStepKey = 'reported' | 'asked' | 'endorsed' | 'accepted';

export type ClearanceStep = {
  key: ClearanceStepKey;
  title: string;
  state: 'done' | 'next' | 'later';
  /** For the step to do next: whose turn it is. */
  detail: string | null;
  /** The step to do next is this member's to do. */
  yours: boolean;
};

export type ClearanceFacts = Pick<Injury, 'status' | 'can_report' | 'waiting_for_me'> &
  Partial<Pick<Injury, 'needs_physio' | 'concussion' | 'earliest_clearance'>> & {
    /** One of the athlete's physios started clearance themselves (`physioStarted`). */
    physio_started?: boolean;
    /** This member is one of the athlete's physios and can sign off clearance. */
    can_sign_off?: boolean;
  };

const order: ClearanceStepKey[] = ['reported', 'asked', 'endorsed', 'accepted'];

/** How many of the four steps each status has behind it. */
const doneAt: Record<InjuryStatus, number> = {
  injured: 1,
  clearance_requested: 2,
  coach_endorsed: 3,
  cleared: 4,
};

function title(key: ClearanceStepKey, needsPhysio: boolean, physioStarted: boolean) {
  switch (key) {
    case 'reported':
      return 'Injury reported';
    case 'asked':
      return physioStarted ? 'Started by their physio' : 'Clearance asked for';
    case 'endorsed':
      if (physioStarted) return 'Signed off by their physio';
      return needsPhysio ? 'Endorsed by a physio' : 'Endorsed by a coach or physio';
    case 'accepted':
      return 'Accepted by the committee';
  }
}

/**
 * The last clearance was sent back and hasn't been asked for again. Physio
 * updates since don't change that.
 */
export function wasSentBack(
  status: InjuryStatus,
  updates: Pick<InjuryUpdate, 'kind' | 'created_at'>[],
) {
  if (status !== 'injured') return false;
  const latest = updates
    .filter((u) => u.kind === 'sent_back' || u.kind === 'clearance_requested')
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return latest?.kind === 'sent_back';
}

/**
 * One of the athlete's physios signed off clearance without it being asked
 * for (Matt, 5 December 2026): the latest request or endorsement is a
 * physio's sign-off, which the history marks as the physio's.
 */
export function physioStarted(
  status: InjuryStatus,
  updates: Pick<InjuryUpdate, 'kind' | 'author_role' | 'created_at'>[],
) {
  if (status !== 'coach_endorsed' && status !== 'cleared') return false;
  const latest = updates
    .filter((u) => u.kind === 'clearance_requested' || u.kind === 'coach_endorsed')
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return latest?.kind === 'coach_endorsed' && latest.author_role === 'physio';
}

/** Whose turn it is, for the step to do next. */
function nextDetail(facts: ClearanceFacts, sentBack: boolean, formatDate: (day: string) => string) {
  switch (facts.status) {
    case 'injured': {
      const again = sentBack ? 'It was sent back: the note is in the history below. ' : '';
      if (facts.can_sign_off) {
        return `${again}Next: you sign off their clearance once they’re fit to play, or the athlete or a parent or guardian asks for it.`;
      }
      if (!facts.can_report) {
        return `${again}Next: the athlete or a parent or guardian asks for clearance${sentBack ? ' again' : ''}.`;
      }
      if (facts.concussion) {
        const from = facts.earliest_clearance
          ? ` After a concussion that can be from ${formatDate(facts.earliest_clearance)}.`
          : '';
        return `${again}Next: you ask for clearance${sentBack ? ' again' : ''}, with a doctor’s clearance.${from}`;
      }
      return `${again}Next: you ask for clearance${sentBack ? ' again' : ''} once the injury has healed, with proof such as a letter from a physio or doctor.`;
    }
    case 'clearance_requested':
      if (facts.waiting_for_me) return 'Next: you endorse it, or send it back.';
      return facts.needs_physio
        ? 'Next: one of the athlete’s physios endorses it.'
        : 'Next: one of the athlete’s coaches or a physio endorses it.';
    case 'coach_endorsed':
      if (facts.waiting_for_me) {
        return 'Next: you accept it, or send it back. Accepting it clears the athlete to play.';
      }
      return facts.physio_started
        ? 'Next: a committee member accepts it. It has to be someone other than the physio who signed it off.'
        : 'Next: a committee member accepts it. It has to be someone other than the coach or physio who endorsed it.';
    case 'cleared':
      return null;
  }
}

/**
 * The four steps, with which are done and whose turn the next one is.
 * `formatDate` writes a day such as 2026-11-21 the way the screen shows dates.
 */
export function clearanceSteps(
  facts: ClearanceFacts,
  sentBack = false,
  formatDate: (day: string) => string = (day) => day,
): ClearanceStep[] {
  const done = doneAt[facts.status];
  // The athlete or a guardian asks; whoever it waits for endorses or accepts.
  const yours =
    facts.status === 'injured' ? facts.can_report || !!facts.can_sign_off : facts.waiting_for_me;
  return order.map((key, i) => {
    const state = i < done ? 'done' : i === done ? 'next' : 'later';
    return {
      key,
      title: title(key, facts.needs_physio === true, facts.physio_started === true),
      state,
      detail: state === 'next' ? nextDetail(facts, sentBack, formatDate) : null,
      yours: state === 'next' && yours,
    };
  });
}

/** How far along it is, such as "2 of 4 done". */
export function clearanceSummary(status: InjuryStatus) {
  return `${doneAt[status]} of ${order.length} done`;
}
