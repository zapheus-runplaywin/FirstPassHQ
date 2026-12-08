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
  Partial<
    Pick<
      Injury,
      | 'needs_physio'
      | 'concussion'
      | 'earliest_clearance'
      | 'cleared_by_physio'
      | 'committee_accepted_at'
      | 'accepted_automatically'
    >
  > & {
    /** One of the athlete's physios started clearance themselves (`physioStarted`). */
    physio_started?: boolean;
    /** This member is one of the athlete's physios, so their sign-off clears the athlete. */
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

/**
 * One of the athlete's physios cleared them to play, and a committee member
 * hasn't yet accepted it for the record (Matt, 5 December 2026).
 */
export function awaitsAcceptance(
  facts: Pick<ClearanceFacts, 'status' | 'cleared_by_physio' | 'committee_accepted_at'>,
) {
  return facts.status === 'cleared' && !!facts.cleared_by_physio && !facts.committee_accepted_at;
}

function title(key: ClearanceStepKey, facts: ClearanceFacts) {
  const byPhysio = facts.status === 'cleared' && !!facts.cleared_by_physio;
  switch (key) {
    case 'reported':
      return 'Injury reported';
    case 'asked':
      return facts.physio_started ? 'Started by their physio' : 'Clearance asked for';
    case 'endorsed':
      if (byPhysio) return 'Cleared to play by their physio';
      return facts.needs_physio ? 'Endorsed by a physio' : 'Endorsed by a coach or physio';
    case 'accepted':
      if (byPhysio && facts.accepted_automatically) {
        return 'Accepted for the record by HQ, after governance checks';
      }
      return byPhysio ? 'Accepted by the committee, for the record' : 'Accepted by the committee';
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
 * for (Matt, 5 December 2026): the latest sign-off is a physio's, with no
 * request for clearance since the last one was sent back.
 */
export function physioStarted(
  status: InjuryStatus,
  updates: Pick<InjuryUpdate, 'kind' | 'author_role' | 'created_at'>[],
) {
  if (status !== 'coach_endorsed' && status !== 'cleared') return false;
  let asked = false;
  let started = false;
  for (const u of [...updates].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    if (u.kind === 'sent_back') asked = false;
    if (u.kind === 'clearance_requested') asked = true;
    if (u.kind === 'coach_endorsed') started = u.author_role === 'physio' && !asked;
  }
  return started;
}

/** Whose turn it is, for the step to do next. */
function nextDetail(facts: ClearanceFacts, sentBack: boolean, formatDate: (day: string) => string) {
  switch (facts.status) {
    case 'injured': {
      const again = sentBack ? 'It was sent back: the note is in the history below. ' : '';
      if (facts.can_sign_off) {
        return `${again}Next: you clear them to play once they’re fit, or the athlete or a parent or guardian asks for clearance.`;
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
      if (facts.waiting_for_me && facts.can_sign_off) {
        return 'Next: you clear them to play, or send it back.';
      }
      if (facts.waiting_for_me) return 'Next: you endorse it, or send it back.';
      return facts.needs_physio
        ? 'Next: one of the athlete’s physios endorses it.'
        : 'Next: one of the athlete’s coaches or a physio endorses it.';
    case 'coach_endorsed':
      if (facts.waiting_for_me) {
        return 'Next: you accept it, or send it back. Accepting it clears the athlete to play.';
      }
      return 'Next: a committee member accepts it. It has to be someone other than the coach or physio who endorsed it.';
    case 'cleared':
      if (!awaitsAcceptance(facts)) return null;
      if (facts.waiting_for_me) {
        return 'They’re cleared to play. Next: you accept it for the record, or send it back, which makes them injured again.';
      }
      return 'They’re cleared to play. Next: a committee member accepts it for the record. It has to be someone other than the physio who cleared them.';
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
  const done = awaitsAcceptance(facts) ? 3 : doneAt[facts.status];
  // The athlete or a guardian asks; whoever it waits for endorses or accepts.
  const yours =
    facts.status === 'injured' ? facts.can_report || !!facts.can_sign_off : facts.waiting_for_me;
  // A physio's endorsement clears the athlete, so step 3 reads that way for them.
  return order.map((key, i) => {
    const state = i < done ? 'done' : i === done ? 'next' : 'later';
    return {
      key,
      title: title(key, facts),
      state,
      detail: state === 'next' ? nextDetail(facts, sentBack, formatDate) : null,
      yours: state === 'next' && yours,
    };
  });
}

/** How far along it is, such as "2 of 4 done". */
export function clearanceSummary(
  facts: InjuryStatus | Pick<ClearanceFacts, 'status' | 'cleared_by_physio' | 'committee_accepted_at'>,
) {
  const f = typeof facts === 'string' ? { status: facts } : facts;
  return `${awaitsAcceptance(f) ? 3 : doneAt[f.status]} of ${order.length} done`;
}
