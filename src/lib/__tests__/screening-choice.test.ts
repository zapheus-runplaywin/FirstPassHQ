/**
 * Which Working With Children Check rule applies to a member, chosen in
 * steps (src/lib/screening-choice.ts): the choices offered to each kind of
 * member, the steps each choice goes through, what each step still needs,
 * what recording a choice sends, and the words on the last step. The screen
 * is in src/__tests__/screening-screen.test.tsx; who the database lets
 * record an exemption is in supabase/tests/volunteer-exemptions.sql and
 * admins-wwcc.sql.
 */
import {
  canVolunteerExempt,
  changesAnything,
  currentScreening,
  hasScreeningChoice,
  hasScreeningDetails,
  parentVolunteerHint,
  screeningButton,
  screeningChanges,
  screeningChoiceHelp,
  screeningChoiceLabels,
  screeningChoices,
  screeningOutcome,
  screeningProblem,
  screeningSteps,
  screeningStepTitle,
  type ScreeningAnswers,
  type ScreeningChoice,
  type ScreeningFacts,
  type ScreeningNow,
} from '@/lib/screening-choice';
import type { AppRole } from '@/lib/types';

const facts = (roles: AppRole[], extra: Partial<ScreeningFacts> = {}): ScreeningFacts => ({
  roles,
  minor: false,
  hasChild: false,
  cardCurrent: false,
  ...extra,
});

const answers = (extra: Partial<ScreeningAnswers> = {}): ScreeningAnswers => ({
  choice: null,
  childId: null,
  from: '',
  eventName: '',
  organiser: '',
  reason: '',
  ...extra,
});

const NOTHING: ScreeningNow = { reason: null, exemption: null };
const PARENT: ScreeningNow = {
  reason: null,
  exemption: { basis: 'parent_volunteer', child_id: 'child', starts_on: null, event_name: null, organiser: null },
};
const VISITOR: ScreeningNow = {
  reason: null,
  exemption: {
    basis: 'short_term_visitor',
    child_id: null,
    starts_on: '2026-10-10',
    event_name: null,
    organiser: null,
  },
};
const REASON: ScreeningNow = { reason: 'Treasurer only', exemption: null };

describe('who has a choice at all', () => {
  it.each<[AppRole[], boolean, boolean]>([
    // roles, a volunteer exemption can apply, there is something to choose
    [['coach'], true, true],
    [['manager'], true, true],
    [['physio'], true, true],
    [['statistician'], true, true],
    [['volunteer'], true, true],
    [['committee'], false, true],
    [['admin'], false, true],
    [['committee', 'coach'], true, true],
    [['guardian', 'statistician'], true, true],
    [['athlete'], false, false],
    [['guardian'], false, false],
    [['guest'], false, false],
    [['studio'], false, false],
  ])('%j: volunteer exemption %s, a choice %s', (roles, volunteer, choice) => {
    expect(canVolunteerExempt(roles)).toBe(volunteer);
    expect(hasScreeningChoice(roles)).toBe(choice);
  });
});

describe('the choices offered', () => {
  it('offers an adult coach who isn’t a parent a card, an application and the two visitor exemptions', () => {
    expect(screeningChoices(facts(['coach']))).toEqual([
      'card',
      'application',
      'short_term_visitor',
      'national_event',
    ]);
  });

  it('adds parent volunteer once they have a child here', () => {
    expect(screeningChoices(facts(['coach'], { hasChild: true }))).toEqual([
      'card',
      'application',
      'parent_volunteer',
      'short_term_visitor',
      'national_event',
    ]);
  });

  it('offers someone under 18 the under-18 exemption, and never an application', () => {
    expect(screeningChoices(facts(['coach'], { minor: true }))).toEqual([
      'card',
      'under_18_volunteer',
      'short_term_visitor',
      'national_event',
    ]);
    expect(screeningChoices(facts(['coach']))).not.toContain('under_18_volunteer');
  });

  it('leaves out an application for someone whose card is current', () => {
    expect(screeningChoices(facts(['coach'], { cardCurrent: true }))).toEqual([
      'card',
      'short_term_visitor',
      'national_event',
    ]);
  });

  it('offers a committee member or admin a card, an application or exempt with a reason only', () => {
    for (const role of ['committee', 'admin'] as const) {
      expect(screeningChoices(facts([role], { hasChild: true, minor: false }))).toEqual([
        'card',
        'application',
        'reason',
      ]);
    }
  });

  it('offers a statistician both the volunteer exemptions and exempt with a reason', () => {
    expect(screeningChoices(facts(['statistician'], { hasChild: true }))).toEqual([
      'card',
      'application',
      'parent_volunteer',
      'short_term_visitor',
      'national_event',
      'reason',
    ]);
  });

  it.each<[AppRole[]]>([[['committee', 'coach']], [['admin', 'physio']], [['statistician', 'manager']]])(
    'never offers exempt with a reason to %j, who also works with children',
    (roles) => {
      expect(screeningChoices(facts(roles))).not.toContain('reason');
    },
  );

  it('offers a temporary helper no application: they’re approved with a card or an exemption', () => {
    expect(screeningChoices(facts(['volunteer'], { hasChild: true }))).toEqual([
      'card',
      'parent_volunteer',
      'short_term_visitor',
      'national_event',
    ]);
  });

  it('offers someone with nothing to choose a card only', () => {
    expect(screeningChoices(facts(['guest']))).toEqual(['card', 'application']);
    expect(screeningChoices(facts(['guest'], { cardCurrent: true }))).toEqual(['card']);
  });

  it('names and explains every choice', () => {
    const all: ScreeningChoice[] = [
      'card',
      'application',
      'parent_volunteer',
      'under_18_volunteer',
      'short_term_visitor',
      'national_event',
      'reason',
    ];
    for (const choice of all) {
      expect(screeningChoiceLabels[choice].length).toBeGreaterThan(3);
      expect(screeningChoiceHelp[choice]).toMatch(/\.$/);
    }
    expect(screeningChoiceLabels.card).toBe('Has a card');
    expect(screeningChoiceLabels.application).toBe('Has applied for a check');
    expect(screeningChoiceLabels.parent_volunteer).toBe('Parent volunteer');
    expect(screeningChoiceLabels.reason).toBe('Exempt, with a reason');
    expect(screeningChoiceHelp.short_term_visitor).toMatch(/two weeks after they arrive\. Once in any 12 months/);
    expect(screeningChoiceHelp.national_event).toMatch(/up to 30 days/);
  });
});

describe('why parent volunteer isn’t offered', () => {
  it('tells an admin to link the child first', () => {
    expect(parentVolunteerHint(facts(['coach']))).toMatch(/Link them to their child on the Family tab first/);
  });

  it('says a helper has no child to choose when the club has no athlete under 18', () => {
    expect(parentVolunteerHint(facts(['volunteer']))).toMatch(/no approved athlete under 18/);
  });

  it('says nothing once it is offered, or to someone it can’t apply to', () => {
    expect(parentVolunteerHint(facts(['coach'], { hasChild: true }))).toBeNull();
    expect(parentVolunteerHint(facts(['committee']))).toBeNull();
  });
});

describe('the steps', () => {
  it.each<[ScreeningChoice | null, boolean]>([
    [null, false],
    ['card', false],
    ['application', false],
    ['under_18_volunteer', false],
    ['parent_volunteer', true],
    ['short_term_visitor', true],
    ['national_event', true],
    ['reason', true],
  ])('%s has a step of its own: %s', (choice, details) => {
    expect(hasScreeningDetails(choice)).toBe(details);
    expect(screeningSteps(choice)).toEqual(details ? ['which', 'details', 'confirm'] : ['which', 'confirm']);
  });

  it('names each step', () => {
    expect(screeningStepTitle('which', null)).toBe('Which rule applies?');
    expect(screeningStepTitle('confirm', 'card')).toBe('Confirm');
    expect(screeningStepTitle('details', 'parent_volunteer')).toBe('Their child');
    expect(screeningStepTitle('details', 'short_term_visitor')).toBe('When they arrived');
    expect(screeningStepTitle('details', 'national_event')).toBe('The event or tour');
    expect(screeningStepTitle('details', 'reason')).toBe('Why they’re exempt');
  });
});

describe('what a step still needs', () => {
  it('needs a choice first', () => {
    expect(screeningProblem('which', answers())).toBe('Choose the one that applies to them.');
    expect(screeningProblem('which', answers({ choice: 'card' }))).toBeNull();
  });

  it('needs the child a parent volunteers for', () => {
    expect(screeningProblem('details', answers({ choice: 'parent_volunteer' }))).toBe(
      'Choose the child they volunteer for.',
    );
    expect(screeningProblem('details', answers({ choice: 'parent_volunteer', childId: 'c' }))).toBeNull();
  });

  it('needs the day a visitor arrived, as a real date', () => {
    const problem = 'Enter the day they arrived in WA as DD/MM/YYYY.';
    expect(screeningProblem('details', answers({ choice: 'short_term_visitor' }))).toBe(problem);
    expect(screeningProblem('details', answers({ choice: 'short_term_visitor', from: '31/02/2026' }))).toBe(problem);
    expect(screeningProblem('details', answers({ choice: 'short_term_visitor', from: '10/10/2026' }))).toBeNull();
  });

  it('needs a national event’s first day, name and organiser', () => {
    const event = answers({ choice: 'national_event' });
    expect(screeningProblem('details', event)).toBe('Enter the first day of the event or tour as DD/MM/YYYY.');
    expect(screeningProblem('details', { ...event, from: '01/11/2026' })).toBe(
      'Enter the event or tour, and the body organising it.',
    );
    expect(screeningProblem('details', { ...event, from: '01/11/2026', eventName: 'Nationals', organiser: ' ' })).toBe(
      'Enter the event or tour, and the body organising it.',
    );
    expect(screeningProblem('details', { ...event, from: '01/11/2026', eventName: ' ', organiser: 'NA' })).toBe(
      'Enter the event or tour, and the body organising it.',
    );
    expect(
      screeningProblem('details', { ...event, from: '01/11/2026', eventName: 'Nationals', organiser: 'NA' }),
    ).toBeNull();
  });

  it('needs a reason, not just spaces', () => {
    const problem = 'Write why they don’t need a Working With Children Check.';
    expect(screeningProblem('details', answers({ choice: 'reason', reason: '   ' }))).toBe(problem);
    expect(screeningProblem('details', answers({ choice: 'reason', reason: 'Treasurer only' }))).toBeNull();
  });

  it('asks nothing more of a card, an application or an under-18 volunteer, or on the last step', () => {
    for (const choice of ['card', 'application', 'under_18_volunteer'] as const) {
      expect(screeningProblem('details', answers({ choice }))).toBeNull();
    }
    expect(screeningProblem('confirm', answers())).toBeNull();
  });
});

describe('what their record shows now', () => {
  it('is their open exemption, then a reason, then an application, then a card', () => {
    expect(currentScreening(PARENT)).toBe('parent_volunteer');
    expect(currentScreening({ ...PARENT, reason: 'Treasurer only' })).toBe('parent_volunteer');
    expect(currentScreening(REASON)).toBe('reason');
    expect(currentScreening({ ...NOTHING, hasApplication: true })).toBe('application');
    expect(currentScreening(NOTHING)).toBe('card');
  });
});

describe('what recording a choice sends', () => {
  const NONE = { setExemption: null, endExemption: null, reason: null };

  it('sends nothing without a choice, or for a card or application with nothing to end', () => {
    expect(screeningChanges(answers(), NOTHING)).toEqual(NONE);
    expect(screeningChanges(answers({ choice: 'card' }), NOTHING)).toEqual(NONE);
    expect(screeningChanges(answers({ choice: 'application' }), NOTHING)).toEqual(NONE);
    expect(changesAnything(NONE)).toBe(false);
  });

  it('records a parent volunteer for the chosen child, with no dates', () => {
    const changes = screeningChanges(
      answers({ choice: 'parent_volunteer', childId: 'child', from: '10/10/2026', eventName: 'x', organiser: 'y' }),
      NOTHING,
    );
    expect(changes).toEqual({
      ...NONE,
      setExemption: { basis: 'parent_volunteer', childId: 'child', startsOn: null, eventName: null, organiser: null },
    });
    expect(changesAnything(changes)).toBe(true);
  });

  it('records an under-18 volunteer with nothing else', () => {
    expect(screeningChanges(answers({ choice: 'under_18_volunteer', childId: 'child' }), NOTHING).setExemption).toEqual({
      basis: 'under_18_volunteer',
      childId: null,
      startsOn: null,
      eventName: null,
      organiser: null,
    });
  });

  it('records a visitor from the day they arrived, and no child or event', () => {
    expect(
      screeningChanges(
        answers({ choice: 'short_term_visitor', from: '10/10/2026', childId: 'child', eventName: 'x' }),
        NOTHING,
      ).setExemption,
    ).toEqual({
      basis: 'short_term_visitor',
      childId: null,
      startsOn: '2026-10-10',
      eventName: null,
      organiser: null,
    });
  });

  it('records a national event with its first day, name and organiser, trimmed', () => {
    expect(
      screeningChanges(
        answers({ choice: 'national_event', from: '01/11/2026', eventName: ' Nationals ', organiser: ' NA ' }),
        NOTHING,
      ).setExemption,
    ).toEqual({
      basis: 'national_event',
      childId: null,
      startsOn: '2026-11-01',
      eventName: 'Nationals',
      organiser: 'NA',
    });
  });

  it('sends nothing when the exemption on their record is the same', () => {
    expect(screeningChanges(answers({ choice: 'parent_volunteer', childId: 'child' }), PARENT)).toEqual(NONE);
    expect(screeningChanges(answers({ choice: 'short_term_visitor', from: '10/10/2026' }), VISITOR)).toEqual(NONE);
  });

  it('records it again when the child, the day or the kind changed', () => {
    expect(screeningChanges(answers({ choice: 'parent_volunteer', childId: 'other' }), PARENT).setExemption).toMatchObject({
      childId: 'other',
    });
    expect(
      screeningChanges(answers({ choice: 'short_term_visitor', from: '11/10/2026' }), VISITOR).setExemption,
    ).toMatchObject({ startsOn: '2026-10-11' });
    expect(
      screeningChanges(answers({ choice: 'short_term_visitor', from: '10/10/2026' }), PARENT).setExemption,
    ).toMatchObject({ basis: 'short_term_visitor' });
  });

  it('ends an open exemption when a card or application applies instead', () => {
    for (const choice of ['card', 'application'] as const) {
      expect(screeningChanges(answers({ choice }), PARENT)).toEqual({
        ...NONE,
        endExemption: 'Changed to a Working With Children Check',
      });
    }
  });

  it('clears a reason when a card, an application or a volunteer exemption applies instead', () => {
    expect(screeningChanges(answers({ choice: 'card' }), REASON)).toEqual({ ...NONE, reason: '' });
    expect(screeningChanges(answers({ choice: 'application' }), REASON)).toEqual({ ...NONE, reason: '' });
    expect(screeningChanges(answers({ choice: 'short_term_visitor', from: '10/10/2026' }), REASON)).toMatchObject({
      reason: '',
      endExemption: null,
      setExemption: { basis: 'short_term_visitor' },
    });
  });

  it('writes a reason trimmed, and ends a volunteer exemption it replaces', () => {
    expect(screeningChanges(answers({ choice: 'reason', reason: '  Opens games only  ' }), NOTHING)).toEqual({
      ...NONE,
      reason: 'Opens games only',
    });
    expect(screeningChanges(answers({ choice: 'reason', reason: 'Opens games only' }), VISITOR)).toEqual({
      setExemption: null,
      endExemption: 'Changed to an exemption with a reason',
      reason: 'Opens games only',
    });
  });

  it('sends nothing for the same reason, and the new one when it changed', () => {
    expect(screeningChanges(answers({ choice: 'reason', reason: ' Treasurer only ' }), REASON)).toEqual(NONE);
    expect(screeningChanges(answers({ choice: 'reason', reason: 'Secretary only' }), REASON).reason).toBe(
      'Secretary only',
    );
  });
});

describe('the last step', () => {
  it('says a card is checked next, and what ends', () => {
    expect(screeningOutcome('card', ['coach'], NOTHING)).toBe(
      'They need a current card on their record. Next, check their card: it takes four short steps.',
    );
    expect(screeningOutcome('card', ['coach'], PARENT)).toMatch(/Their parent volunteer exemption ends\. Next, check/);
    expect(screeningOutcome('card', ['committee'], REASON)).toMatch(/Their exemption with a reason ends\./);
  });

  it('says where an application is recorded, and that supervision doesn’t count', () => {
    const text = screeningOutcome('application', ['coach'], NOTHING);
    expect(text).toMatch(/record it under Check applied for: the receipt and the day they applied/);
    expect(text).toMatch(/Being supervised by someone with a check doesn’t count\.$/);
    expect(screeningOutcome('application', ['coach'], VISITOR)).toMatch(/Their short-term visitor exemption ends\./);
  });

  it('says a reason is kept with the admin’s name, and ends a volunteer exemption', () => {
    expect(screeningOutcome('reason', ['committee'], NOTHING)).toBe(
      'They’re shown as exempt, with your name and today’s date, and aren’t asked for a card. Change this if their role changes.',
    );
    expect(screeningOutcome('reason', ['statistician'], VISITOR)).toMatch(/Their short-term visitor exemption ends\./);
    // Changing the reason ends nothing.
    expect(screeningOutcome('reason', ['committee'], REASON)).not.toMatch(/ends\./);
  });

  it.each<[ScreeningChoice, RegExp]>([
    ['parent_volunteer', /It ends by itself when their child turns 18 or leaves\./],
    ['under_18_volunteer', /It ends by itself when they turn 18\./],
    ['short_term_visitor', /It ends by itself after its last day\./],
    ['national_event', /It ends by itself after its last day\./],
  ])('says when a %s exemption ends, and that it waits for their declaration', (choice, ends) => {
    const text = screeningOutcome(choice, ['coach', 'guardian'], NOTHING);
    expect(text).toMatch(/^They’ll get a to-do to accept the exemption declaration\. Their coach role starts when they do\./);
    expect(text).toMatch(ends);
  });

  it('names every role that waits, and a helper’s own steps', () => {
    expect(screeningOutcome('short_term_visitor', ['manager', 'statistician'], NOTHING)).toMatch(
      /Their manager, statistician role starts when they do/,
    );
    expect(screeningOutcome('short_term_visitor', ['volunteer'], NOTHING)).toMatch(
      /^They’ll see Read the declaration in their Before you help steps\. Their temporary helper role/,
    );
    expect(screeningOutcome('short_term_visitor', ['statistician'], REASON)).toMatch(
      /Their exemption with a reason ends\.$/,
    );
  });

  it('names the button for what it does', () => {
    const none = { setExemption: null, endExemption: null, reason: null };
    const ending = { ...none, endExemption: 'x' };
    const setting = screeningChanges(answers({ choice: 'under_18_volunteer' }), NOTHING);
    expect(screeningButton('card', none)).toBe('Check their card');
    expect(screeningButton('card', ending)).toBe('Record, then check their card');
    expect(screeningButton('application', none)).toBe('Done');
    expect(screeningButton('application', { ...none, reason: '' })).toBe('Record');
    expect(screeningButton('under_18_volunteer', setting)).toBe('Record exemption');
    expect(screeningButton('reason', { ...none, reason: 'Treasurer only' })).toBe('Record exemption');
    expect(screeningButton('parent_volunteer', none)).toBe('Done');
  });
});
