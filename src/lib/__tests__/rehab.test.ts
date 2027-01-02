import { childLinks, type MyChild } from '@/lib/children';
import {
  activeExercises,
  dayLetter,
  dayMarkLabel,
  daysLabel,
  planCount,
  planLapsed,
  reviewLabel,
  stoppedLabel,
  weekCount,
  withRehabTick,
  type RehabExercise,
  type RehabPerson,
  type RehabPlan,
} from '@/lib/rehab';
import { buildTodos } from '@/lib/todos';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn(), useFeature: jest.fn() }));

const exercise = (extra: Partial<RehabExercise> = {}): RehabExercise => ({
  id: 'e1', name: 'Calf raises', how: '3 sets of 10', days: [1, 3, 5], starts_on: '2027-01-01',
  stopped_on: null, stopped_by_name: null, stop_reason: null, replaced: false, added_by_name: 'Finley Physio', recent: [], ...extra,
});
const plan = (extra: Partial<RehabPlan> = {}): RehabPlan => ({
  source: 'club', review_on: '2027-01-16', set_by_name: 'Finley Physio', due: 12, done: 9, exercises: [exercise()], ...extra,
});
const tick = (id: string, done = false) => ({ id, injury_id: 'i1', name: id, how: null, source: 'club' as const, done });
const person = (extra: Partial<RehabPerson> = {}): RehabPerson => ({
  athlete_id: 'kai', athlete_name: 'Kai Senior', acts: true, today_on: '2027-01-04',
  today: [tick('a'), tick('b')], yesterday: [tick('a')], week_due: 6, week_done: 5, ...extra,
});
const todos = (userId: string, rehab: Parameters<typeof buildTodos>[0]['rehab']) =>
  buildTodos({
    userId, injuries: [], pendingCount: 0, needsCheckIn: false, flaggedAthletes: 0, rehab,
    today: new Date(2027, 0, 4, 12),
  });

describe('the words', () => {
  it('names the days', () => {
    expect(daysLabel([1, 2, 3, 4, 5, 6, 7])).toBe('Every day');
    expect(daysLabel([5, 1, 3])).toBe('Mon, Wed, Fri');
  });

  it('counts days plainly, with no streak and nothing missed', () => {
    expect(planCount(plan())).toBe('Done on 9 of 12 days');
    expect(planCount(plan({ due: 1, done: 0 }))).toBe('Done on 0 of 1 day');
    expect(planCount(plan({ due: 0, done: 0 }))).toBe('No days counted yet');
    expect(weekCount(person())).toBe('Done on 5 of 6 days this week');
    expect(weekCount(person({ week_due: 1, week_done: 1 }))).toBe('Done on 1 of 1 day this week');
    expect(weekCount(person({ week_due: 0, week_done: 0 }))).toBe('Nothing to do this week');
    expect(`${planCount(plan())} ${weekCount(person())}`).not.toMatch(/streak|miss/i);
  });

  it('runs to the end of its review date, and says when that stopped it', () => {
    expect(planLapsed(plan(), '2027-01-16')).toBe(false);
    expect(planLapsed(plan(), '2027-01-17')).toBe(true);
    expect(reviewLabel(plan(), '2027-01-04')).toMatch(/^Review by .*16/);
    expect(reviewLabel(plan(), '2027-01-17')).toMatch(/^Stopped on its review date, .*16/);
    const ended = plan({ exercises: [exercise({ stopped_on: '2027-01-10' })] });
    expect(planLapsed(ended, '2027-01-17')).toBe(false);
    expect(activeExercises(ended)).toEqual([]);
  });

  it('says who stopped or changed one', () => {
    const at = { stopped_on: '2027-01-10', stopped_by_name: 'Finley Physio' };
    expect(stoppedLabel(exercise(at))).toMatch(/^Stopped .* by Finley Physio$/);
    expect(stoppedLabel(exercise({ ...at, replaced: true, stopped_by_name: null }))).toMatch(/^Changed [^b]*$/);
  });

  it('marks each day, and who ticked it for them', () => {
    expect(['2027-01-04', '2027-01-10'].map(dayLetter)).toEqual(['M', 'S']);
    expect(dayMarkLabel({ day: '2027-01-04', done: true, by: 'Logan Parent' })).toMatch(/, done by Logan Parent$/);
    expect(dayMarkLabel({ day: '2027-01-04', done: true, by: null })).toMatch(/, done$/);
    expect(dayMarkLabel({ day: '2027-01-04', done: false, by: null })).toMatch(/, not ticked$/);
  });

  it('ticks only the day that was tapped', () => {
    const after = withRehabTick(person(), 'a', 'yesterday', true);
    expect(after.yesterday[0].done).toBe(true);
    expect(after.today.every((t) => !t.done)).toBe(true);
  });
});

describe('the to-dos', () => {
  it('is one for all of today’s exercises, never with a warning', () => {
    const list = todos('kai', { people: [person()], reviews: [] });
    expect(list).toEqual([
      { key: 'rehab-kai', title: 'Do today’s rehab exercises', detail: '2 to tick off', href: { pathname: '/rehab/[athlete]', params: { athlete: 'kai' } } },
    ]);
    expect(list[0].alert).toBeUndefined();
  });

  it('counts down, and goes once all are ticked or on a rest day', () => {
    expect(todos('kai', { people: [person({ today: [tick('a', true), tick('b')] })], reviews: [] })[0].detail).toBe('1 of 2 left');
    expect(todos('kai', { people: [person({ today: [tick('a', true)] })], reviews: [] })).toEqual([]);
    expect(todos('kai', { people: [person({ today: [] })], reviews: [] })).toEqual([]);
  });

  it('is a parent’s only for a child with no sign-in', () => {
    expect(todos('logan', { people: [person()], reviews: [] })[0].title).toBe('Do Kai Senior’s rehab exercises');
    expect(todos('logan', { people: [person({ acts: false })], reviews: [] })).toEqual([]);
  });

  it('asks for a review by its date', () => {
    const review = { injury_id: 'i1', athlete_id: 'kai', athlete_name: 'Kai Senior', source: 'club' as const, review_on: '2027-01-06' };
    const [physio] = todos('finley', { people: [], reviews: [review] });
    expect(physio).toMatchObject({ key: 'rehab-review-i1-club', title: 'Review Kai Senior’s rehab exercises', dueOn: '2027-01-06' });
    const [own] = todos('kai', { people: [], reviews: [{ ...review, source: 'family' }] });
    expect(own.title).toBe('Check your rehab exercises are up to date');
  });
});

describe('a child’s page in Family', () => {
  const child: MyChild = { id: 'kai', name: 'Kai', data: true, health: true, canConsent: true, checkInsOn: true, needsConsent: false, consentDetail: '' };
  const links = (rehab?: RehabPerson[]) =>
    childLinks(child, {
      features: { goals: false, attendance: false, checkIns: false }, injuries: true, verified: true,
      facts: { newActivity: 0, injuries: [], medicalReviews: [], rehab },
    });

  it('links to the exercises only while that child has some', () => {
    expect(links([person()]).find((l) => l.key === 'rehab')).toMatchObject({
      detail: 'Done on 5 of 6 days this week', href: { pathname: '/rehab/[athlete]', params: { athlete: 'kai' } },
    });
    expect(links([person({ athlete_id: 'sam' })]).some((l) => l.key === 'rehab')).toBe(false);
    expect(links().some((l) => l.key === 'rehab')).toBe(false);
  });
});
