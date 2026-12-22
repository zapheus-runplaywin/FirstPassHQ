/**
 * A parent's children in Family ("Your children" in section 5 of
 * docs/user-guide.md): what each child's card says, and what the child's page
 * links to. Who may open each linked screen is that screen's rule, tested
 * with the screen; this only checks what is offered and in what order.
 */
import type { CalendarEvent } from '@/lib/calendar';
import {
  changesLabel,
  childLinks,
  childStatus,
  childWeekLines,
  toMyChild,
  type ChildFacts,
  type ChildWeek,
  type MyChild,
} from '@/lib/children';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn() }));

const CHILD: MyChild = {
  id: 'child-1',
  name: 'Sample Child',
  data: true,
  health: true,
  canConsent: true,
  checkInsOn: true,
  needsConsent: false,
  consentDetail: '',
};

const QUIET: ChildFacts = { newActivity: 0, injuries: [], medicalReviews: [] };
const ALL_ON = { goals: true, attendance: true, checkIns: true };

describe('a child from the database', () => {
  it('keeps their consents and works out whether one is needed', () => {
    expect(
      toMyChild({
        athlete_id: 'c1',
        full_name: 'Fifteen Locked',
        data: false,
        health: true,
        publish: false,
        can_consent: true,
      } as never),
    ).toEqual({
      id: 'c1',
      name: 'Fifteen Locked',
      data: false,
      health: true,
      canConsent: true,
      checkInsOn: true,
      needsConsent: true,
      consentDetail: 'Choose who sees their check-ins',
    });
  });

  it('names a child with no name on file', () => {
    expect(toMyChild({ athlete_id: 'c1', full_name: null } as never).name).toBe('Unnamed athlete');
  });
});

describe('a child’s card', () => {
  it('asks nothing of the parent while all is quiet, and leaves consent already chosen to their page', () => {
    expect(childStatus(CHILD, QUIET)).toEqual([]);
  });

  it('draws the eye to consent that still has to be given', () => {
    const child = {
      ...CHILD,
      data: false,
      needsConsent: true,
      consentDetail: 'Choose who sees their check-ins',
    };
    expect(childStatus(child, QUIET)).toEqual([
      { key: 'consent', text: 'Choose who sees their check-ins', attention: true },
    ]);
  });

  it('says a parent not verified yet is waiting on an admin', () => {
    const child = { ...CHILD, data: false, health: false, canConsent: false };
    expect(childStatus(child, QUIET)).toEqual([
      { key: 'consent', text: 'Waiting for an admin to verify you', attention: false },
    ]);
  });

  it('adds the child’s own current injuries, never a sibling’s', () => {
    const facts: ChildFacts = {
      ...QUIET,
      injuries: [
        { athlete_id: 'child-1', waiting_for_me: false },
        { athlete_id: 'child-1', waiting_for_me: true },
        { athlete_id: 'child-2', waiting_for_me: true },
      ],
    };
    expect(childStatus(CHILD, facts)).toEqual([
      { key: 'injuries', text: '2 current injuries · 1 waiting for you', attention: true },
    ]);
    expect(childStatus({ ...CHILD, id: 'child-3' }, facts)).toEqual([]);
  });

  it('says when medical details need adding or their yearly check, for that child only', () => {
    const facts: ChildFacts = {
      ...QUIET,
      medicalReviews: [
        { athlete_id: 'child-1', status: 'missing', due_on: null },
        { athlete_id: 'child-2', status: 'due_soon', due_on: '2026-11-02' },
      ] as ChildFacts['medicalReviews'],
    };
    expect(childStatus(CHILD, facts)).toEqual([
      { key: 'medical', text: 'Medical details to add', attention: true },
    ]);
    expect(childStatus({ ...CHILD, id: 'child-2' }, facts)[0].text).toMatch(
      /^Medical details to check by .*2026$/,
    );
  });

  it('counts the changes since the parent last looked', () => {
    expect(childStatus(CHILD, { ...QUIET, newActivity: 1 })).toEqual([
      { key: 'changes', text: '1 change since you last looked', attention: true },
    ]);
    expect(changesLabel(3)).toBe('3 changes since you last looked');
  });

  it('keeps the lines in one order: consent, injuries, medical, changes', () => {
    const facts: ChildFacts = {
      newActivity: 2,
      injuries: [{ athlete_id: 'child-1', waiting_for_me: false }],
      medicalReviews: [{ athlete_id: 'child-1', status: 'missing', due_on: null }] as ChildFacts['medicalReviews'],
    };
    expect(childStatus({ ...CHILD, needsConsent: true }, facts).map((l) => l.key)).toEqual([
      'consent',
      'injuries',
      'medical',
      'changes',
    ]);
  });
});

describe('how a child is going, on their card', () => {
  const NOW = new Date(2026, 11, 22, 9);
  const SINCE = '2026-12-16';
  const training = {
    id: 'e1',
    title: 'Training',
    start: new Date(2026, 11, 22, 18),
    end: new Date(2026, 11, 22, 19),
    allDay: false,
    clubWide: false,
    teamIds: ['squad-1'],
  } as CalendarEvent;
  const WEEK: ChildWeek = {
    teamIds: ['squad-1'],
    attendance: [...Array(11).fill({ present: true }), { present: false }],
    checkInDays: ['2026-12-15', '2026-12-16', '2026-12-18', '2026-12-19', '2026-12-21', '2026-12-22'],
  };
  const lines = (
    week: ChildWeek | undefined = WEEK,
    over: Partial<Parameters<typeof childWeekLines>[2]> = {},
    child = CHILD,
  ) =>
    childWeekLines(child, week, {
      features: ALL_ON,
      events: [training],
      injuries: [],
      now: NOW,
      since: SINCE,
      ...over,
    }).map((l) => [l.label, l.value]);

  it('says what’s next, attendance, days checked in and no injuries, in that order', () => {
    expect(lines()).toEqual([
      ['Next', expect.stringMatching(/^Training, today 6:00.PM$/i)],
      ['Attendance, 4 weeks', '11 of 12 sessions'],
      // The day before the seven isn't counted.
      ['Checked in', '5 of the last 7 days'],
      ['Injuries', 'None current'],
    ]);
  });

  it('keeps each line’s place while it loads, and claims nothing yet', () => {
    expect(childWeekLines(CHILD, undefined, { features: ALL_ON, events: null, injuries: null, now: NOW, since: SINCE })).toEqual([
      { key: 'next', label: 'Next', value: null },
      { key: 'attendance', label: 'Attendance, 4 weeks', value: null },
      { key: 'checkIns', label: 'Checked in', value: null },
    ]);
  });

  it('leaves out what couldn’t be read, rather than saying there is none', () => {
    expect(lines({ teamIds: null, attendance: null, checkInDays: null }, { injuries: null })).toEqual([]);
  });

  it('leaves out attendance with no sessions, and check-ins from a child who never does them', () => {
    expect(lines({ ...WEEK, attendance: [], checkInDays: [] }).map(([label]) => label)).toEqual([
      'Next',
      'Injuries',
    ]);
  });

  it('says when a child who does check in hasn’t this week', () => {
    expect(lines({ ...WEEK, checkInDays: ['2026-12-01'] })[2]).toEqual([
      'Checked in',
      'Not in the last 7 days',
    ]);
  });

  it('leaves out what the club, or the child’s own switch, has off', () => {
    const off = { features: { attendance: false, checkIns: false } };
    expect(lines(WEEK, off).map(([label]) => label)).toEqual(['Next', 'Injuries']);
    expect(lines(WEEK, {}, { ...CHILD, checkInsOn: false }).map(([label]) => label)).not.toContain(
      'Checked in',
    );
  });

  it('never says none current of a child with an injury, and a sibling’s isn’t theirs', () => {
    expect(lines(WEEK, { injuries: [{ athlete_id: 'child-1' }] }).map(([l]) => l)).not.toContain('Injuries');
    expect(lines(WEEK, { injuries: [{ athlete_id: 'child-2' }] }).map(([l]) => l)).toContain('Injuries');
  });

  it('says so with nothing on the calendar for them', () => {
    expect(lines({ ...WEEK, teamIds: ['squad-2'] })[0]).toEqual(['Next', 'Nothing on the calendar']);
  });
});

describe('a child’s page', () => {
  const links = (over: Partial<Parameters<typeof childLinks>[1]> = {}, child = CHILD) =>
    childLinks(child, { features: ALL_ON, injuries: true, verified: true, facts: QUIET, ...over });

  it('offers everything a verified parent had on Home, in one order', () => {
    expect(links().map((l) => l.title)).toEqual([
      'Attendance',
      'Game goals',
      'Check-ins',
      'Injuries',
      'Consent',
      'Medical and emergency',
      'What’s changed',
      'Who has viewed their records',
    ]);
  });

  it('opens the screens those cards always opened, for this child', () => {
    expect(Object.fromEntries(links().map((l) => [l.key, l.href]))).toEqual({
      attendance: { pathname: '/attendance/family/[id]', params: { id: 'child-1', name: 'Sample Child' } },
      goals: {
        pathname: '/goals/athlete/[id]',
        params: { id: 'child-1', name: 'Sample Child', view: 'guardian' },
      },
      checkIns: { pathname: '/check-ins/athlete/[id]', params: { id: 'child-1', name: 'Sample Child' } },
      injuries: '/injuries',
      consent: { pathname: '/consent/[id]', params: { id: 'child-1' } },
      medical: { pathname: '/medical/[id]', params: { id: 'child-1' } },
      changes: { pathname: '/activity/[id]', params: { id: 'child-1', name: 'Sample Child' } },
      records: { pathname: '/records/[id]', params: { id: 'child-1', name: 'Sample Child' } },
    });
  });

  describe('community hours, as an athlete has theirs in Team', () => {
    const person = (over = {}) => ({
      profile_id: 'child-1',
      full_name: 'Sample Child',
      relation: 'guardian' as const,
      target_hours: 6,
      extra_hours: 0,
      approved_hours: 2.5,
      pending_hours: 0,
      returned_count: 0,
      ...over,
    });

    it('follows Injuries, saying where the child stands, and opens the child’s hours', () => {
      const all = links({ facts: { ...QUIET, communityHours: [person()] } });
      expect(all.map((l) => l.key).slice(3, 5)).toEqual(['injuries', 'communityHours']);
      const hours = all.find((l) => l.key === 'communityHours')!;
      expect(hours.detail).toBe('2.5 of 6 hours');
      expect(hours.attention).toBe(false);
      expect(hours.href).toEqual({ pathname: '/community-hours/person', params: { profile: 'child-1' } });
    });

    it('says how many logs were sent back', () => {
      const hours = links({ facts: { ...QUIET, communityHours: [person({ returned_count: 2 })] } }).find(
        (l) => l.key === 'communityHours',
      )!;
      expect(hours.detail).toBe('2.5 of 6 hours · 2 sent back');
      expect(hours.attention).toBe(true);
    });

    it('is left out for a child the database doesn’t list, and while the club has it off', () => {
      expect(links({ facts: { ...QUIET, communityHours: [person({ profile_id: 'child-2' })] } }).map((l) => l.key)).not.toContain('communityHours');
      expect(links({ facts: { ...QUIET, communityHours: [person({ relation: 'self' })] } }).map((l) => l.key)).not.toContain('communityHours');
      expect(links({ facts: { ...QUIET, communityHours: [] } }).map((l) => l.key)).not.toContain('communityHours');
    });
  });

  it('keeps medical details and record views for a verified parent', () => {
    const keys = links({ verified: false }).map((l) => l.key);
    expect(keys).not.toContain('medical');
    expect(keys).not.toContain('records');
    expect(keys).toEqual(['attendance', 'goals', 'checkIns', 'injuries', 'consent', 'changes']);
  });

  it.each([
    ['attendance', { goals: true, attendance: false, checkIns: true }],
    ['goals', { goals: false, attendance: true, checkIns: true }],
    ['checkIns', { goals: true, attendance: true, checkIns: false }],
  ] as const)('leaves %s out while the club has it switched off', (key, features) => {
    const keys = links({ features }).map((l) => l.key);
    expect(keys).not.toContain(key);
    expect(keys).toHaveLength(7);
  });

  it('leaves Injuries out while it is off or the parent may not see injuries', () => {
    expect(links({ injuries: false }).map((l) => l.key)).not.toContain('injuries');
  });

  it('always offers consent and what has changed', () => {
    const keys = links({
      features: { goals: false, attendance: false, checkIns: false },
      injuries: false,
      verified: false,
    }).map((l) => l.key);
    expect(keys).toEqual(['consent', 'changes']);
  });

  it('says where consent stands, and draws the eye when it is needed', () => {
    const consent = (child: MyChild) => links({}, child).find((l) => l.key === 'consent')!;
    expect(consent(CHILD)).toMatchObject({ detail: 'Check-ins: yes · Injuries: yes', attention: false });
    expect(consent({ ...CHILD, health: false, needsConsent: true })).toMatchObject({
      detail: 'Check-ins: yes · Injuries: not given',
      attention: true,
    });
  });

  it('counts new changes on What’s changed, and says so', () => {
    const changes = links({ facts: { ...QUIET, newActivity: 4 } }).find((l) => l.key === 'changes')!;
    expect(changes.badge).toBe(4);
    expect(changes.detail).toBe('4 changes since you last looked');
    expect(links().find((l) => l.key === 'changes')!.detail).toBe(
      'People around them, consents and shared documents',
    );
  });

  // Each row leads with where things stand when there is something to say,
  // and otherwise a few words on what it opens (the screen explains the rest).
  it('says how many sessions the child was at in the last four weeks', () => {
    const attendance = (sessions: { present: boolean }[] | null) =>
      links({ facts: { ...QUIET, attendance: sessions } }).find((l) => l.key === 'attendance')!.detail;
    expect(attendance([{ present: true }, { present: false }, { present: true }])).toBe(
      'At 2 of 3 sessions in 4 weeks',
    );
    expect(attendance([{ present: true }])).toBe('At 1 of 1 session in 4 weeks');
    // No sessions yet, or the count hasn't loaded: what the row opens.
    expect(attendance([])).toBe('Their sessions and absences');
    expect(attendance(null)).toBe('Their sessions and absences');
    expect(links().find((l) => l.key === 'attendance')!.detail).toBe('Their sessions and absences');
  });

  it('keeps every row’s words short', () => {
    for (const link of links()) expect(link.detail.length).toBeLessThanOrEqual(52);
  });

  it('shows this child’s injuries on Injuries, with those waiting for the parent', () => {
    const injuries = links({
      facts: {
        ...QUIET,
        injuries: [
          { athlete_id: 'child-1', waiting_for_me: true },
          { athlete_id: 'child-2', waiting_for_me: true },
        ],
      },
    }).find((l) => l.key === 'injuries')!;
    expect(injuries).toMatchObject({
      detail: '1 current injury · 1 waiting for you',
      attention: true,
      badge: 1,
    });
    expect(links().find((l) => l.key === 'injuries')).toMatchObject({
      detail: 'No current injuries',
      attention: false,
      badge: 0,
    });
  });

  it('says when medical details need the parent', () => {
    const medical = links({
      facts: {
        ...QUIET,
        medicalReviews: [{ athlete_id: 'child-1', status: 'missing', due_on: null }] as ChildFacts['medicalReviews'],
      },
    }).find((l) => l.key === 'medical')!;
    expect(medical).toMatchObject({ detail: 'Medical details to add', attention: true });
    expect(links().find((l) => l.key === 'medical')).toMatchObject({
      detail: 'Emergency contacts and medical details',
      attention: false,
    });
  });
});
