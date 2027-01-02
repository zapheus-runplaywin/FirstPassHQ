/**
 * Rehab exercises on the screens: the injury's page, the whole plan, adding
 * one, and the daily list (docs/specs/injuries-and-medical.md, INJ-20 to
 * INJ-24). Who may see or do what is the database's:
 * supabase/tests/rehab-exercises.sql.
 */
import { router } from 'expo-router';
import { fireEvent, screen } from 'expo-router/testing-library';

import InjuryScreen from '@/app/injuries/[id]';
import RehabPlanScreen from '@/app/injuries/rehab';
import RehabExerciseScreen from '@/app/injuries/rehab-exercise';
import RehabTodayScreen from '@/app/rehab/[athlete]';
import type { InjuryRehab, RehabExercise, RehabPerson, RehabPlan } from '@/lib/rehab';

import { argsOf, clearCalls, rpcNames, type } from './helpers/forms';
import { openScreen, resetClub, setClubFeatures, settle, type BackendOptions, type PersonaName } from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({ on: true, permission: 'granted', save: jest.fn() })),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));

const exercise = (id: string, name: string, extra: Partial<RehabExercise> = {}): RehabExercise => ({
  id, name, how: '3 sets of 10', days: [1, 2, 3, 4, 5, 6, 7], starts_on: '2026-12-20', stopped_on: null,
  stopped_by_name: null, stop_reason: null, replaced: false, added_by_name: 'Finley Physio',
  recent: [{ day: '2027-01-01', done: true, by: null }], ...extra,
});
const plan = (source: 'club' | 'family', exercises: RehabExercise[], extra: Partial<RehabPlan> = {}): RehabPlan => ({
  source, review_on: '2099-01-16', set_by_name: 'Finley Physio', due: 12, done: 9, exercises, ...extra,
});
const CLUB = plan('club', [exercise('c1', 'Calf raises')]);
const FAMILY = plan('family', [exercise('f1', 'Band pulls', { added_by_name: 'Logan Parent' })]);
const rehab = (side: InjuryRehab['side'], plans: RehabPlan[], extra: Partial<InjuryRehab> = {}): InjuryRehab => ({
  injury_id: 'inj-1', athlete_id: 'kai', athlete_name: 'Kai Senior', side, open: true, can_start: true, plans, ...extra,
});
const INJURY = {
  id: 'inj-1', athlete_id: 'kai', athlete_name: 'Kai Senior', body_area: 'Calf', description: '', injured_on: '2026-12-20',
  restrictions: null, expected_return: '2027-02-01', status: 'injured', can_report: false, can_update: true,
  waiting_for_me: false, concussion: false, earliest_clearance: null,
};
const CHANGES = ['save_rehab_exercise', 'stop_rehab_exercise', 'review_rehab_plan', 'tick_rehab_exercise'];

const backend = (answer: InjuryRehab | null, people: RehabPerson[] = [], errors: Record<string, string> = {}): BackendOptions => ({
  rpcs: { visible_injuries: [INJURY], can_share_injury: false, injury_rehab: answer, rehab_home: { people, reviews: [] }, ...Object.fromEntries(CHANGES.map((c) => [c, null])) },
  rpcErrors: errors,
});
const openInjury = (who: PersonaName, answer: InjuryRehab | null) =>
  openScreen(who, { 'injuries/[id]': InjuryScreen }, '/injuries/inj-1', { injury_updates: [] }, backend(answer));
const openPlan = (who: PersonaName, answer: InjuryRehab | null, errors = {}) =>
  openScreen(who, { 'injuries/rehab': RehabPlanScreen }, '/injuries/rehab?id=inj-1', {}, backend(answer, [], errors));
const openForm = (who: PersonaName, answer: InjuryRehab | null, query = '', errors = {}) =>
  openScreen(who, { 'injuries/rehab-exercise': RehabExerciseScreen }, `/injuries/rehab-exercise?id=inj-1${query}`, {}, backend(answer, [], errors));

let back: jest.SpyInstance;
let push: jest.SpyInstance;
beforeEach(() => {
  resetClub();
  setClubFeatures({ rehabExercises: true });
  clearCalls();
  back = jest.spyOn(router, 'back').mockImplementation(() => {});
  push = jest.spyOn(router, 'push').mockImplementation(() => {});
});
afterEach(() => {
  back.mockRestore();
  push.mockRestore();
});

describe('on the injury’s page', () => {
  it('offers a physio to set some, and a family to add another physio’s', async () => {
    await openInjury('physio', rehab('club', []));
    await fireEvent.press(screen.getByText('Set rehab exercises'));
    expect(push).toHaveBeenCalledWith({ pathname: '/injuries/rehab-exercise', params: { id: 'inj-1' } });
    await openInjury('guardian', rehab('family', [CLUB]));
    expect(screen.getByText('Add another physio’s exercises')).toBeTruthy();
  });

  it('sums up each plan, and opens it', async () => {
    await openInjury('physio', rehab('club', [CLUB, FAMILY]));
    expect(screen.getByText('From the physio: 1 exercise')).toBeTruthy();
    expect(screen.getByText('Added by the family: 1 exercise')).toBeTruthy();
    expect(screen.getAllByText(/^Done on 9 of 12 days · Review by /)).toHaveLength(2);
    expect(screen.queryByText('Set rehab exercises')).toBeNull();
    await fireEvent.press(screen.getByText('See the exercises'));
    expect(push).toHaveBeenCalledWith({ pathname: '/injuries/rehab', params: { id: 'inj-1' } });
  });

  it('keeps the counts in view while a physio writes a clearance', async () => {
    await openInjury('physio', rehab('club', [CLUB]));
    await fireEvent.press(screen.getByText('Clear to play'));
    expect(screen.getByText('Your assessment')).toBeTruthy();
    expect(screen.getByText(/^Done on 9 of 12 days/)).toBeTruthy();
  });

  it('shows nothing where the database answers nothing, such as for a coach', async () => {
    await openInjury('coach', null);
    expect(screen.queryByText('Rehab exercises')).toBeNull();
  });

  it('isn’t asked for while the switch is off', async () => {
    setClubFeatures({ rehabExercises: false });
    await openInjury('physio', rehab('club', [CLUB]));
    expect(rpcNames()).not.toContain('injury_rehab');
    expect(screen.queryByText('Rehab exercises')).toBeNull();
  });
});

describe('the whole plan', () => {
  it('a physio changes their own side, and only stops the family’s, saying why', async () => {
    await openPlan('physio', rehab('club', [CLUB, FAMILY]));
    expect(screen.getByText('Not checked by a club physio.')).toBeTruthy();
    expect(screen.getByLabelText('Change Calf raises')).toBeTruthy();
    expect(screen.queryByLabelText('Change Band pulls')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Stop Band pulls'));
    await fireEvent.press(screen.getByText('Stop this exercise'));
    await settle();
    expect(screen.getByText('Say why, for the family to read.')).toBeTruthy();
    expect(rpcNames()).not.toContain('stop_rehab_exercise');
    await type('Why, for the family to read', 'Too early');
    await fireEvent.press(screen.getByText('Stop this exercise'));
    await settle();
    expect(argsOf('stop_rehab_exercise')).toEqual([{ p_exercise_id: 'f1', p_reason: 'Too early' }]);
  });

  it('a family changes only what it added', async () => {
    await openPlan('guardian', rehab('family', [CLUB, FAMILY]));
    expect(screen.queryByLabelText('Change Calf raises')).toBeNull();
    expect(screen.queryByLabelText('Stop Calf raises')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Change Band pulls'));
    expect(push).toHaveBeenCalledWith({ pathname: '/injuries/rehab-exercise', params: { id: 'inj-1', exercise: 'f1' } });
  });

  it('records that it was opened, for an under 18’s parents to see', async () => {
    await openPlan('physio', rehab('club', [CLUB]));
    expect(argsOf('log_record_view')[0]).toMatchObject({ p_subject_id: 'kai', p_kind: 'injury', p_record_id: 'inj-1' });
  });

  it('is kept going once its review date has passed', async () => {
    await openPlan('physio', rehab('club', [{ ...CLUB, review_on: '2020-12-31' }]));
    expect(screen.getByText(/^Stopped on its review date/)).toBeTruthy();
    expect(screen.getByText('Keep, change or end them?')).toBeTruthy();
    await fireEvent.press(screen.getByText(/^Keep until /));
    await settle();
    expect(argsOf('review_rehab_plan')).toEqual([{ p_injury_id: 'inj-1', p_review_on: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) }]);
  });

  it('is ended after a second tap', async () => {
    await openPlan('physio', rehab('club', [CLUB]));
    await fireEvent.press(screen.getByText('Change the review date or end them'));
    await fireEvent.press(screen.getByText('End these exercises'));
    expect(rpcNames()).not.toContain('review_rehab_plan');
    await fireEvent.press(screen.getByText('End them'));
    await settle();
    expect(argsOf('review_rehab_plan')).toEqual([{ p_injury_id: 'inj-1', p_review_on: null }]);
  });

  it('can only be read once the injury is cleared', async () => {
    await openPlan('physio', rehab('club', [CLUB], { open: false, can_start: false }));
    expect(screen.getByText('Calf raises')).toBeTruthy();
    for (const gone of ['Stop', 'Change', 'Add an exercise']) expect(screen.queryByText(gone)).toBeNull();
  });

  it('shows a former member’s exercises without counts', async () => {
    await openPlan('admin', rehab(null, [CLUB], { open: false, can_start: false }));
    expect(screen.getByText('Calf raises')).toBeTruthy();
    expect(screen.queryByText(/^Done on/)).toBeNull();
  });

  it('keeps the reason for one that was stopped', async () => {
    const stopped = exercise('f1', 'Band pulls', { stopped_on: '2027-01-01', stopped_by_name: 'Finley Physio', stop_reason: 'Too early' });
    await openPlan('guardian', rehab('family', [plan('family', [stopped])]));
    await fireEvent.press(screen.getByText('Stopped or changed (1)'));
    expect(screen.getByText('“Too early”')).toBeTruthy();
    expect(screen.getByText('Ended')).toBeTruthy();
  });

  it('says so when it can’t be seen, or didn’t load', async () => {
    await openPlan('coach', null);
    expect(screen.getByText('These exercises aren’t available.')).toBeTruthy();
    await openPlan('physio', null, { injury_rehab: 'No connection' });
    expect(screen.getByText('No connection')).toBeTruthy();
  });
});

describe('adding and changing one', () => {
  it('adds one, then another, keeping the days', async () => {
    await openForm('physio', rehab('club', []));
    await fireEvent.press(screen.getByText('Save'));
    expect(screen.getByText('Name the exercise.')).toBeTruthy();
    await type('Exercise', ' Calf raises ');
    await type('How to do it (optional)', '3 sets of 10');
    await fireEvent.press(screen.getByText('Save and add another'));
    await settle();
    expect(argsOf('save_rehab_exercise')).toEqual([
      { p_injury_id: 'inj-1', p_exercise_id: null, p_name: 'Calf raises', p_how: '3 sets of 10', p_days: [1, 2, 3, 4, 5, 6, 7] },
    ]);
    expect(screen.getByText('Added Calf raises')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
    await type('Exercise', 'Balance');
    await fireEvent.press(screen.getByText('Save'));
    await settle();
    expect(argsOf('save_rehab_exercise')[1]).toMatchObject({ p_name: 'Balance', p_how: null });
    expect(back).toHaveBeenCalled();
  });

  it('needs a day', async () => {
    await openForm('physio', rehab('club', []));
    await type('Exercise', 'Balance');
    await fireEvent.press(screen.getByText('Some days'));
    await fireEvent.press(screen.getByText('Save'));
    expect(screen.getByText('Pick at least one day.')).toBeTruthy();
    expect(rpcNames()).not.toContain('save_rehab_exercise');
  });

  it('tells a family how theirs is marked, and nothing about streaks', async () => {
    await openForm('guardian', rehab('family', []));
    expect(screen.getByText(/added\s+by the family, not checked by a club physio/)).toBeTruthy();
    expect(screen.queryByText(/streak/)).toBeNull();
  });

  it('changes one from what it says now, and shows a refusal', async () => {
    await openForm('physio', rehab('club', [CLUB]), '&exercise=c1', { save_rehab_exercise: 'This injury is cleared' });
    expect(screen.getByDisplayValue('Calf raises')).toBeTruthy();
    expect(screen.queryByText('Save and add another')).toBeNull();
    await fireEvent.press(screen.getByText('Save'));
    await settle();
    expect(argsOf('save_rehab_exercise')[0]).toMatchObject({ p_exercise_id: 'c1' });
    expect(screen.getByText('This injury is cleared')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('isn’t there for one that was stopped, or someone who can’t', async () => {
    await openForm('physio', rehab('club', [CLUB]), '&exercise=gone');
    expect(screen.getByText('This exercise isn’t available.')).toBeTruthy();
    await openForm('coach', null);
    expect(screen.getByText('This exercise isn’t available.')).toBeTruthy();
  });
});

describe('the daily list', () => {
  const tick = (id: string, name: string, done = false) => ({ id, injury_id: 'inj-1', name, how: null, source: 'club' as const, done });
  const KAI: RehabPerson = {
    athlete_id: 'kai', athlete_name: 'Kai Senior', acts: true, today_on: '2027-01-04',
    today: [tick('c1', 'Calf raises'), { ...tick('f1', 'Band pulls', true), source: 'family' }],
    yesterday: [tick('c1', 'Calf raises')], week_due: 6, week_done: 5,
  };
  const open = (who: PersonaName, people: RehabPerson[], errors = {}) =>
    openScreen(who, { 'rehab/[athlete]': RehabTodayScreen }, '/rehab/kai', {}, backend(null, people, errors));

  it('has the week’s count, the fixed line, and today’s and yesterday’s', async () => {
    await open('guardian', [KAI]);
    expect(screen.getByText('Kai Senior')).toBeTruthy();
    expect(screen.getByText('Done on 5 of 6 days this week')).toBeTruthy();
    expect(screen.getByText('Stop if it hurts more than usual, and tell your physio.')).toBeTruthy();
    expect(screen.getByText(/^Yesterday, .*3/)).toBeTruthy();
    expect(screen.getByText('Added by the family, not checked by a club physio')).toBeTruthy();
    expect(screen.queryByText(/streak|miss|calf injury/i)).toBeNull();
  });

  it('ticks today’s, takes one back, and ticks yesterday’s late', async () => {
    await open('guardian', [KAI]);
    const raises = () => screen.getAllByLabelText('Tick off Calf raises');
    await fireEvent.press(raises()[0]);
    await settle();
    await fireEvent.press(screen.getByLabelText('Put back Band pulls'));
    await settle();
    await fireEvent.press(raises()[1]);
    await settle();
    expect(argsOf('tick_rehab_exercise')).toEqual([
      { p_exercise_id: 'c1', p_day: '2027-01-04', p_done: true },
      { p_exercise_id: 'f1', p_day: '2027-01-04', p_done: false },
      { p_exercise_id: 'c1', p_day: '2027-01-03', p_done: true },
    ]);
  });

  it('puts a tick back and says why when it isn’t saved', async () => {
    await open('guardian', [{ ...KAI, yesterday: [] }], { tick_rehab_exercise: 'This injury is cleared' });
    await fireEvent.press(screen.getByLabelText('Tick off Calf raises'));
    await settle();
    expect(screen.getByText('This injury is cleared')).toBeTruthy();
    expect(screen.getByLabelText('Tick off Calf raises')).toBeTruthy();
  });

  it('says so on a rest day, and with no plan', async () => {
    await open('guardian', [{ ...KAI, today: [], yesterday: [] }]);
    expect(screen.getByText('Nothing to do today.')).toBeTruthy();
    await open('guardian', []);
    expect(screen.getByText('There are no exercises to do at the moment.')).toBeTruthy();
  });
});
