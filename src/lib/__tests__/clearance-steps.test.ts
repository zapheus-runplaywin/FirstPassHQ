/**
 * Where an injury is up to on the way back to playing, and whose turn it is
 * (src/lib/clearance-steps.ts).
 */
import {
  awaitsAcceptance,
  clearanceSteps,
  clearanceSummary,
  physioStarted,
  wasSentBack,
  type ClearanceFacts,
} from '@/lib/clearance-steps';
import type { InjuryStatus } from '@/lib/types';

function facts(extra: Partial<ClearanceFacts> = {}): ClearanceFacts {
  return {
    status: 'injured',
    can_report: false,
    waiting_for_me: false,
    ...extra,
  };
}

const states = (f: ClearanceFacts) => clearanceSteps(f).map((s) => s.state);
const next = (f: ClearanceFacts, sentBack = false) =>
  clearanceSteps(f, sentBack).find((s) => s.state === 'next');

describe('the four steps', () => {
  it('are always the same four, in order', () => {
    expect(clearanceSteps(facts()).map((s) => s.title)).toEqual([
      'Injury reported',
      'Clearance asked for',
      'Endorsed by a coach or physio',
      'Accepted by the committee',
    ]);
  });

  it('name a physio alone when only a physio can endorse it', () => {
    expect(clearanceSteps(facts({ needs_physio: true }))[2].title).toBe('Endorsed by a physio');
  });

  it.each<[InjuryStatus, string[], string]>([
    ['injured', ['done', 'next', 'later', 'later'], '1 of 4 done'],
    ['clearance_requested', ['done', 'done', 'next', 'later'], '2 of 4 done'],
    ['coach_endorsed', ['done', 'done', 'done', 'next'], '3 of 4 done'],
    ['cleared', ['done', 'done', 'done', 'done'], '4 of 4 done'],
  ])('%s has the right steps behind it', (status, expected, summary) => {
    expect(states(facts({ status }))).toEqual(expected);
    expect(clearanceSummary(status)).toBe(summary);
  });

  it('say whose turn it is under the next step only', () => {
    for (const status of ['injured', 'clearance_requested', 'coach_endorsed'] as const) {
      const steps = clearanceSteps(facts({ status }));
      expect(steps.filter((s) => s.detail).map((s) => s.state)).toEqual(['next']);
    }
    expect(clearanceSteps(facts({ status: 'cleared' })).every((s) => s.detail === null)).toBe(true);
  });
});

describe('whose turn it is while injured', () => {
  it('is the athlete’s or a guardian’s, told as "you"', () => {
    const step = next(facts({ can_report: true }))!;
    expect(step.key).toBe('asked');
    expect(step.yours).toBe(true);
    expect(step.detail).toBe(
      'Next: you ask for clearance once the injury has healed, with proof such as a letter from a physio or doctor.',
    );
  });

  it('tells everyone else who asks', () => {
    const step = next(facts())!;
    expect(step.yours).toBe(false);
    expect(step.detail).toBe('Next: the athlete or a parent or guardian asks for clearance.');
  });

  it('is never someone the clearance would later wait for', () => {
    // waiting_for_me is about endorsing and accepting, not asking.
    expect(next(facts({ waiting_for_me: true }))!.yours).toBe(false);
  });

  it('asks for a doctor’s clearance after a concussion, from the first day it can be', () => {
    const step = clearanceSteps(
      facts({
        can_report: true,
        concussion: true,
        earliest_clearance: '2026-11-21',
      }),
      false,
      (day) => day.split('-').reverse().join('/'),
    )[1];
    expect(step.detail).toBe(
      'Next: you ask for clearance, with a doctor’s clearance. After a concussion that can be from 21/11/2026.',
    );
    expect(next(facts({ can_report: true, concussion: true, earliest_clearance: null }))!.detail).toBe(
      'Next: you ask for clearance, with a doctor’s clearance.',
    );
  });

  it('says when the last clearance was sent back', () => {
    expect(next(facts({ can_report: true }), true)!.detail).toBe(
      'It was sent back: the note is in the history below. Next: you ask for clearance again once the injury has healed, with proof such as a letter from a physio or doctor.',
    );
    expect(next(facts(), true)!.detail).toBe(
      'It was sent back: the note is in the history below. Next: the athlete or a parent or guardian asks for clearance again.',
    );
    expect(next(facts({ can_report: true, concussion: true }), true)!.detail).toBe(
      'It was sent back: the note is in the history below. Next: you ask for clearance again, with a doctor’s clearance.',
    );
  });
});

describe('whose turn it is once clearance is asked for', () => {
  const requested = facts({ status: 'clearance_requested' });

  it('is a coach’s or physio’s', () => {
    const step = next(requested)!;
    expect(step.key).toBe('endorsed');
    expect(step.yours).toBe(false);
    expect(step.detail).toBe('Next: one of the athlete’s coaches or a physio endorses it.');
  });

  it('is a physio’s alone when only a physio can endorse it', () => {
    expect(next({ ...requested, needs_physio: true })!.detail).toBe(
      'Next: one of the athlete’s physios endorses it.',
    );
  });

  it('is "yours" for whoever it waits for', () => {
    const step = next({
      ...requested,
      waiting_for_me: true,
      needs_physio: true,
    })!;
    expect(step.yours).toBe(true);
    expect(step.detail).toBe('Next: you endorse it, or send it back.');
  });

  it('isn’t the athlete’s or guardian’s turn, though it is their injury', () => {
    expect(next({ ...requested, can_report: true })!.yours).toBe(false);
  });
});

describe('whose turn it is once it’s endorsed', () => {
  const endorsed = facts({ status: 'coach_endorsed' });

  it('is a committee member’s, and not whoever endorsed it', () => {
    const step = next(endorsed)!;
    expect(step.key).toBe('accepted');
    expect(step.yours).toBe(false);
    expect(step.detail).toBe(
      'Next: a committee member accepts it. It has to be someone other than the coach or physio who endorsed it.',
    );
  });

  it('is "yours" for whoever it waits for, with what accepting does', () => {
    const step = next({ ...endorsed, waiting_for_me: true })!;
    expect(step.yours).toBe(true);
    expect(step.detail).toBe(
      'Next: you accept it, or send it back. Accepting it clears the athlete to play.',
    );
  });
});

describe('a physio clears them to play', () => {
  const at = (
    kind: 'clearance_requested' | 'coach_endorsed' | 'sent_back',
    day: number,
    author_role: 'physio' | null = null,
  ) => ({
    kind,
    author_role,
    created_at: `2026-10-${String(day).padStart(2, '0')}T08:00:00Z`,
  });
  const byPhysio = facts({
    status: 'cleared',
    cleared_by_physio: true,
    committee_accepted_at: null,
  });

  it('is the physio’s turn too while injured, told as "you"', () => {
    const step = next(facts({ can_sign_off: true }))!;
    expect(step.yours).toBe(true);
    expect(step.detail).toBe(
      'Next: you clear them to play once they’re fit, or the athlete or a parent or guardian asks for clearance.',
    );
  });

  it('tells a physio a clearance waiting for them clears the athlete', () => {
    const step = next(
      facts({
        status: 'clearance_requested',
        waiting_for_me: true,
        can_sign_off: true,
      }),
    )!;
    expect(step.detail).toBe('Next: you clear them to play, or send it back.');
  });

  it('is cleared, with the committee accepting it for the record next', () => {
    const steps = clearanceSteps({ ...byPhysio, physio_started: true });
    expect(steps.map((s) => s.title)).toEqual([
      'Injury reported',
      'Started by their physio',
      'Cleared to play by their physio',
      'Accepted by the committee, for the record',
    ]);
    expect(steps.map((s) => s.state)).toEqual(['done', 'done', 'done', 'next']);
    expect(steps[3].detail).toBe(
      'They’re cleared to play. Next: a committee member accepts it for the record. It has to be someone other than the physio who cleared them.',
    );
    expect(clearanceSummary(byPhysio)).toBe('3 of 4 done');
  });

  it('is "yours" for the committee member it waits for', () => {
    const step = next({ ...byPhysio, waiting_for_me: true })!;
    expect(step.yours).toBe(true);
    expect(step.detail).toBe(
      'They’re cleared to play. Next: you accept it for the record, or send it back, which makes them injured again.',
    );
  });

  it('is all done once accepted', () => {
    const accepted = {
      ...byPhysio,
      committee_accepted_at: '2026-10-21T08:00:00Z',
    };
    expect(awaitsAcceptance(accepted)).toBe(false);
    expect(next(accepted)).toBeUndefined();
    expect(clearanceSummary(accepted)).toBe('4 of 4 done');
  });

  it('isn’t waiting for acceptance when the committee cleared it', () => {
    expect(awaitsAcceptance(facts({ status: 'cleared' }))).toBe(false);
  });

  it('was started by the physio when nobody asked first', () => {
    expect(physioStarted('cleared', [at('coach_endorsed', 5, 'physio')])).toBe(true);
    const history = [at('clearance_requested', 2), at('sent_back', 3), at('coach_endorsed', 5, 'physio')];
    expect(physioStarted('cleared', history)).toBe(true);
  });

  it('wasn’t when the athlete asked and the physio cleared it, in any order', () => {
    const history = [at('coach_endorsed', 5, 'physio'), at('clearance_requested', 4)];
    expect(physioStarted('cleared', history)).toBe(false);
    const coach = [at('clearance_requested', 4), at('coach_endorsed', 5)];
    expect(physioStarted('coach_endorsed', coach)).toBe(false);
  });

  it('isn’t while injured or asked for', () => {
    expect(physioStarted('injured', [at('coach_endorsed', 5, 'physio')])).toBe(false);
    expect(physioStarted('clearance_requested', [at('coach_endorsed', 5, 'physio')])).toBe(false);
  });
});

describe('once cleared', () => {
  it('is nobody’s turn', () => {
    const steps = clearanceSteps(facts({ status: 'cleared', can_report: true, waiting_for_me: true }));
    expect(steps.some((s) => s.yours)).toBe(false);
    expect(next(facts({ status: 'cleared' }))).toBeUndefined();
  });
});

describe('sent back', () => {
  const at = (kind: 'sent_back' | 'clearance_requested' | 'physio_update' | 'reported', day: number) => ({
    kind,
    created_at: `2026-10-${String(day).padStart(2, '0')}T08:00:00Z`,
  });

  it('is when the latest of asking and sending back is a send-back', () => {
    expect(wasSentBack('injured', [at('reported', 1), at('clearance_requested', 5), at('sent_back', 6)])).toBe(true);
  });

  it('whatever order the history comes in', () => {
    expect(wasSentBack('injured', [at('sent_back', 6), at('clearance_requested', 5), at('reported', 1)])).toBe(true);
  });

  it('still counts after a physio update', () => {
    expect(wasSentBack('injured', [at('clearance_requested', 5), at('sent_back', 6), at('physio_update', 7)])).toBe(true);
  });

  it('isn’t when nothing was ever sent back', () => {
    expect(wasSentBack('injured', [at('reported', 1), at('physio_update', 2)])).toBe(false);
    expect(wasSentBack('injured', [])).toBe(false);
  });

  it('ends when clearance is asked for again', () => {
    const history = [at('clearance_requested', 5), at('sent_back', 6), at('clearance_requested', 8)];
    expect(wasSentBack('clearance_requested', history)).toBe(false);
    // Even if the status hadn't caught up.
    expect(wasSentBack('injured', history)).toBe(false);
  });

  it.each<InjuryStatus>(['clearance_requested', 'coach_endorsed', 'cleared'])(
    'never applies while %s',
    (status) => {
      expect(wasSentBack(status, [at('sent_back', 6)])).toBe(false);
    },
  );
});

describe('a clearance HQ accepted after governance checks (Matt, 8 December 2026)', () => {
  it('is all done, with HQ named on the last step', () => {
    const steps = clearanceSteps({
      status: 'cleared',
      can_report: false,
      waiting_for_me: false,
      cleared_by_physio: true,
      committee_accepted_at: '2026-12-08T08:00:00Z',
      accepted_automatically: true,
    });
    expect(steps.every((s) => s.state === 'done')).toBe(true);
    expect(steps.at(-1)!.title).toBe('Accepted for the record by HQ, after governance checks');
  });

  it('names the committee when a committee member accepted it', () => {
    const steps = clearanceSteps({
      status: 'cleared',
      can_report: false,
      waiting_for_me: false,
      cleared_by_physio: true,
      committee_accepted_at: '2026-12-08T08:00:00Z',
      accepted_automatically: false,
    });
    expect(steps.at(-1)!.title).toBe('Accepted by the committee, for the record');
  });
});
