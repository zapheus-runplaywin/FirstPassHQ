/**
 * Community hours (docs/specs/community-hours.md): the words and sums the
 * screens show, and the to-dos on Today. Who may read and do what is the
 * database's call (supabase/tests/community-hours.sql).
 */
import {
  adjustmentLabel,
  appliesTo,
  appliesToLabel,
  athletesOnly,
  communityHoursLabel,
  formatHours,
  goalHours,
  hoursLabel,
  hoursNoun,
  hoursToDo,
  parseHours,
  progressFraction,
  progressHeadline,
  progressLine,
  statusText,
  targetLine,
  targetReached,
  type CommunityHoursHome,
  type CommunityHoursPerson,
} from '@/lib/community-hours';
import { communityHoursTodos } from '@/lib/todos';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn() }));

function person(extra: Partial<CommunityHoursPerson> = {}): CommunityHoursPerson {
  return {
    profile_id: 'me',
    full_name: 'Kai Senior',
    relation: 'self',
    target_hours: 4,
    extra_hours: 2,
    approved_hours: 2.5,
    pending_hours: 1,
    returned_count: 0,
    ...extra,
  };
}

function home(extra: Partial<CommunityHoursHome> = {}): CommunityHoursHome {
  return {
    season: 2026,
    target_hours: 4,
    extra_label: 'AUSTEAM',
    target_set: true,
    people: [person()],
    can_approve: false,
    to_approve: 0,
    sees_athletes: false,
    can_set: false,
    ...extra,
  };
}

describe('hours in words', () => {
  it.each([
    [1, '1 hour'],
    [0, '0 hours'],
    [1.5, '1.5 hours'],
    [4, '4 hours'],
    [0.5, '0.5 hours'],
  ])('%s is "%s"', (hours, label) => {
    expect(hoursLabel(hours)).toBe(label);
  });

  it('never shows a trailing .0, and reads a number sent as text', () => {
    expect(formatHours(4.0)).toBe('4');
    expect(formatHours('2.5' as unknown as number)).toBe('2.5');
    expect(formatHours(null as unknown as number)).toBe('0');
  });
});

describe('an athlete’s season', () => {
  it('aims for the club’s target plus their extra hours', () => {
    expect(goalHours(person())).toBe(6);
    expect(goalHours(person({ extra_hours: 0 }))).toBe(4);
  });

  it('counts only approved hours towards what is left', () => {
    expect(hoursToDo(person())).toBe(3.5);
    expect(hoursToDo(person({ approved_hours: 0, pending_hours: 6 }))).toBe(6);
  });

  it('never owes less than nothing', () => {
    expect(hoursToDo(person({ approved_hours: 9 }))).toBe(0);
  });

  it('reaches the target at exactly the target, not before', () => {
    expect(targetReached(person({ approved_hours: 5.5 }))).toBe(false);
    expect(targetReached(person({ approved_hours: 6 }))).toBe(true);
    expect(targetReached(person({ approved_hours: 7 }))).toBe(true);
  });

  it('has reached nothing while the club has no target', () => {
    expect(targetReached(person({ target_hours: 0, extra_hours: 0, approved_hours: 3 }))).toBe(false);
  });

  it('fills the bar by approved hours, from empty to full and no further', () => {
    expect(progressFraction(person({ approved_hours: 0 }))).toBe(0);
    expect(progressFraction(person({ approved_hours: 3 }))).toBe(0.5);
    expect(progressFraction(person({ approved_hours: 60 }))).toBe(1);
    expect(progressFraction(person({ target_hours: 0, extra_hours: 0 }))).toBe(0);
  });

  it('leads with hours approved out of the target', () => {
    expect(progressHeadline(person())).toBe('2.5 of 6 hours');
    expect(progressHeadline(person({ approved_hours: 1, target_hours: 1, extra_hours: 0 }))).toBe('1 of 1 hour');
  });

  it('with no target, says only the hours approved', () => {
    expect(progressHeadline(person({ target_hours: 0, extra_hours: 0, approved_hours: 1 }))).toBe('1 hour');
  });

  it('names extra hours the way the club does', () => {
    expect(targetLine(person(), 'AUSTEAM')).toBe('Target 4 hours + 2 AUSTEAM');
    expect(targetLine(person({ extra_hours: 0 }), 'AUSTEAM')).toBe('Target 4 hours');
    expect(targetLine(person({ target_hours: 0, extra_hours: 0 }), 'AUSTEAM')).toBeNull();
  });

  it('says what is left and what is waiting', () => {
    expect(progressLine(person())).toBe('3.5 to do this season · 1 hour waiting for approval');
    expect(progressLine(person({ pending_hours: 0 }))).toBe('3.5 to do this season');
    expect(progressLine(person({ approved_hours: 6, pending_hours: 1.5 }))).toBe('1.5 hours waiting for approval');
    expect(progressLine(person({ approved_hours: 6, pending_hours: 0 }))).toBe('');
  });
});

describe('a log’s status', () => {
  it('waits quietly, is done when approved, and needs the member when sent back', () => {
    expect(statusText({ status: 'pending', decided_by_name: null })).toEqual({ text: 'Waiting for approval', tone: 'quiet' });
    expect(statusText({ status: 'approved', decided_by_name: 'Harper Committee' })).toEqual({
      text: 'Approved by Harper Committee',
      tone: 'done',
    });
    expect(statusText({ status: 'approved', decided_by_name: null })).toEqual({ text: 'Approved', tone: 'done' });
    expect(statusText({ status: 'returned', decided_by_name: 'Harper Committee' })).toEqual({
      text: 'Sent back',
      tone: 'attention',
    });
    expect(statusText({ status: 'withdrawn', decided_by_name: null })).toEqual({ text: 'Withdrawn', tone: 'quiet' });
  });
});

describe('hours as typed', () => {
  it.each([
    ['1', 1],
    ['1.5', 1.5],
    [' 2 ', 2],
    ['0.5', 0.5],
    ['1,5', 1.5],
    ['24', 24],
  ])('takes "%s"', (text, hours) => {
    expect(parseHours(text)).toBe(hours);
  });

  it.each(['', 'two', '0', '0.3', '1.25', '24.5', '-1', '1.5.5', '1e1', '1000'])('refuses "%s"', (text) => {
    expect(parseHours(text)).toBeNull();
  });

  it('lets a target be nothing, and up to 500', () => {
    expect(parseHours('0', { min: 0, max: 500 })).toBe(0);
    expect(parseHours('500', { min: 0, max: 500 })).toBe(500);
    expect(parseHours('500.5', { min: 0, max: 500 })).toBeNull();
  });
});

describe('the card on the tabs', () => {
  it('leads with the member’s own hours', () => {
    expect(communityHoursLabel(home())).toBe('2.5 of 6 hours');
  });

  it('names a parent’s only child, or says children', () => {
    const child = person({ profile_id: 'c1', full_name: 'Jordan Junior', relation: 'guardian' });
    expect(communityHoursLabel(home({ people: [child] }))).toBe('Jordan Junior’s hours');
    expect(
      communityHoursLabel(home({ people: [child, { ...child, profile_id: 'c2', full_name: 'Sam Junior' }] })),
    ).toBe('Your children’s hours');
  });

  it('adds logs sent back and logs to approve', () => {
    expect(
      communityHoursLabel(home({ people: [person({ returned_count: 1 })], can_approve: true, to_approve: 3 })),
    ).toBe('2.5 of 6 hours · 1 sent back · 3 to approve');
  });

  it('for someone with no hours of their own, says whose they see', () => {
    expect(communityHoursLabel(home({ people: [], sees_athletes: true }))).toBe('Athletes’ hours this season');
    expect(communityHoursLabel(home({ people: [] }))).toBe('Hours this season');
    expect(communityHoursLabel(null)).toBe('');
  });
});

describe('an adjustment in words', () => {
  it('says hours added or taken away, in half hours', () => {
    expect(adjustmentLabel(2)).toBe('2 hours added');
    expect(adjustmentLabel(1)).toBe('1 hour added');
    expect(adjustmentLabel(-1.5)).toBe('1.5 hours taken away');
    expect(adjustmentLabel(-1)).toBe('1 hour taken away');
  });
});

describe('community hours to-dos', () => {
  it('has none when the feature is off or nothing waits', () => {
    expect(communityHoursTodos(null)).toEqual([]);
    expect(communityHoursTodos(home())).toEqual([]);
  });

  it('asks the committee to approve logs, counted, opening the list', () => {
    expect(communityHoursTodos(home({ people: [], to_approve: 1 }))).toEqual([
      {
        key: 'community-hours-approve',
        title: 'Approve 1 log of community hours',
        detail: 'Athletes are waiting to have their hours counted',
        href: '/community-hours/approve',
      },
    ]);
    expect(communityHoursTodos(home({ people: [], to_approve: 4 }))[0].title).toBe(
      'Approve 4 logs of community hours',
    );
  });

  it('tells an athlete a log was sent back, and opens their hours', () => {
    expect(communityHoursTodos(home({ people: [person({ returned_count: 1 })] }))).toEqual([
      {
        key: 'community-hours-returned-me',
        title: 'Fix your community hours',
        detail: 'The committee sent a log back',
        href: { pathname: '/community-hours/person', params: { profile: 'me' } },
      },
    ]);
  });

  it('carries an admin’s reminder for an athlete with hours left to log, opening their hours', () => {
    expect(
      communityHoursTodos(
        home({ reminders: [{ reminder_id: 'r1', profile_id: 'me', full_name: null, hours: 2.5 }] }),
      ),
    ).toEqual([
      {
        key: 'community-hours-reminder-r1-me',
        title: 'Log your community hours',
        detail: '2.5 hours left to reach this season’s target',
        href: { pathname: '/community-hours/person', params: { profile: 'me' } },
      },
    ]);
  });

  it('carries the reminder for a parent by the child’s name, one for each child', () => {
    const todos = communityHoursTodos(
      home({
        people: [],
        reminders: [
          { reminder_id: 'r1', profile_id: 'c1', full_name: 'Jordan Junior', hours: 1 },
          { reminder_id: 'r1', profile_id: 'c2', full_name: 'Sam Small', hours: 4 },
        ],
      }),
    );
    expect(todos.map((t) => t.title)).toEqual([
      'Log Jordan Junior’s community hours',
      'Log Sam Small’s community hours',
    ]);
    expect(todos[0].detail).toBe('1 hour left to reach this season’s target');
    // A newer reminder is a new to-do, so it can notify again.
    expect(todos[0].key).toBe('community-hours-reminder-r1-c1');
  });

  it('has no reminder to-do while no admin has sent one', () => {
    expect(communityHoursTodos(home({ reminders: [] }))).toEqual([]);
    expect(communityHoursTodos(home({ reminders: undefined }))).toEqual([]);
  });

  it('tells a parent by the child’s name, one to-do for each child', () => {
    const todos = communityHoursTodos(
      home({
        people: [
          person({ profile_id: 'c1', full_name: 'Jordan Junior', relation: 'guardian', returned_count: 2 }),
          person({ profile_id: 'c2', full_name: 'Sam Junior', relation: 'guardian', returned_count: 0 }),
        ],
      }),
    );
    expect(todos.map((t) => [t.key, t.title, t.detail])).toEqual([
      ['community-hours-returned-c1', 'Fix Jordan Junior’s community hours', 'The committee sent 2 logs back'],
    ]);
  });
});

// CH-22: an admin chooses who community hours apply to.
describe('who community hours apply to', () => {
  it('is athletes only until an admin chooses, and on an older database', () => {
    expect(appliesTo(home())).toEqual(['athlete']);
    expect(appliesTo(home({ applies_to: [] }))).toEqual(['athlete']);
    expect(appliesTo(null)).toEqual(['athlete']);
    expect(athletesOnly(home())).toBe(true);
  });

  it('keeps what the admin chose, and nothing it doesn’t know', () => {
    const roles = ['coach', 'physio'] as unknown as CommunityHoursHome['applies_to'];
    expect(appliesTo(home({ applies_to: roles }))).toEqual(['coach']);
    expect(athletesOnly(home({ applies_to: ['athlete', 'coach'] }))).toBe(false);
  });

  it('says who in words, in the order they’re offered', () => {
    expect(appliesToLabel(home())).toBe('athletes');
    expect(appliesToLabel(home({ applies_to: ['coach', 'athlete'] }))).toBe('athletes and coaches');
    expect(appliesToLabel(home({ applies_to: ['manager', 'coach', 'athlete'] }))).toBe(
      'athletes, coaches and managers',
    );
    expect(appliesToLabel(home({ applies_to: ['manager'] }))).toBe('managers');
  });

  it('calls them athletes while it is athletes only, and members once coaches or managers have hours', () => {
    expect(hoursNoun(home())).toBe('athletes');
    expect(hoursNoun(home(), 'one')).toBe('athlete');
    expect(hoursNoun(home({ applies_to: ['athlete', 'manager'] }))).toBe('members');
    expect(hoursNoun(home({ applies_to: ['coach'] }), 'one')).toBe('member');
  });

  it('names the committee’s card for members once coaches or managers have hours, and a coach’s for athletes', () => {
    const roles: CommunityHoursHome['applies_to'] = ['athlete', 'coach'];
    expect(communityHoursLabel(home({ people: [], sees_athletes: true, can_approve: true, applies_to: roles }))).toBe(
      'Members’ hours this season',
    );
    expect(communityHoursLabel(home({ people: [], sees_athletes: true, applies_to: roles }))).toBe(
      'Athletes’ hours this season',
    );
  });
});
