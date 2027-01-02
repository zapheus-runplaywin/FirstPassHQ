/**
 * Notifications, from Me & Help (src/app/notifications.tsx): a switch for each
 * kind a member can get, by role and by what the club uses (PUSH-5), what
 * always comes (PUSH-12), and when the daily reminder comes (PUSH-13).
 */
import { fireEvent, screen } from '@testing-library/react-native';

import NotificationsScreen from '@/app/notifications';

import { openScreen, resetClub, setClubFeatures, settle } from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useNotificationChoices: jest.fn(),
  openNotificationSettings: jest.fn(),
}));

const push = jest.requireMock('@/lib/push') as {
  useNotificationChoices: jest.Mock;
  openNotificationSettings: jest.Mock;
};
const save = jest.fn(async () => {});
const saveReminders = jest.fn(async () => {});
const load = jest.fn(async () => {});

const EVERYTHING = {
  messages: true, chatGroups: true, calendar: true, checkIns: true, dailyStreaks: true, goals: true, kpis: true,
  awards: true, surveys: true, sessionPlans: true, selectionAssessments: true, communityHours: true, tours: true,
  integrity: true, registers: true, celebrations: true,
};

type Who = Parameters<typeof openScreen>[0];

function saved(over: Record<string, unknown> = {}) {
  push.useNotificationChoices.mockReturnValue({
    choices: {}, reminders: 'morning', failed: false, permission: 'granted', load, save, saveReminders, ...over,
  });
}

async function open(who: Who) {
  await openScreen(who, { notifications: NotificationsScreen }, '/notifications');
}

const switches = () => screen.getAllByRole('switch').map((s) => s.props.accessibilityLabel);

beforeEach(() => {
  jest.clearAllMocks();
  resetClub();
  saved();
});

it('gives an athlete in a club that uses everything all eleven, in order', async () => {
  setClubFeatures(EVERYTHING);
  await open('athlete');
  expect(switches()).toEqual([
    'Messages', 'Chat group posts', 'Event changes', 'Check-ins and streaks', 'Goals and KPIs',
    'Awards and surveys', 'Selections and session plans', 'Community hours', 'Tours', 'Club jobs', 'Birthdays',
  ]);
});

it('gives a child under 18 their own', async () => {
  setClubFeatures(EVERYTHING);
  await open('minorAthlete');
  expect(switches()).toEqual(expect.arrayContaining(['Messages', 'Check-ins and streaks', 'Goals and KPIs']));
});

it('leaves out what the club doesn’t use, and says only what’s left', async () => {
  setClubFeatures({
    ...EVERYTHING, chatGroups: false, calendar: false, dailyStreaks: false, kpis: false, awards: false,
    sessionPlans: false, communityHours: false, tours: false, celebrations: false,
  });
  await open('athlete');
  expect(switches()).toEqual(['Messages', 'Check-ins', 'Goals', 'Surveys', 'Selections', 'Club jobs']);
});

it('has no switch for messages while Messages is off', async () => {
  setClubFeatures({ ...EVERYTHING, messages: false });
  await open('coach');
  expect(switches()).not.toContain('Messages');
  expect(switches()).not.toContain('Chat group posts');
});

it('gives a parent no goals or KPIs, and says their copies always come', async () => {
  setClubFeatures(EVERYTHING);
  await open('guardian');
  expect(switches()).not.toContain('Goals and KPIs');
  expect(screen.getByText(/your copies of messages to your child can’t be turned off/)).toBeTruthy();
});

it('names join requests and record keeping only for an admin', async () => {
  setClubFeatures(EVERYTHING);
  await open('admin');
  expect(screen.getByText(/^Join requests, .* and record keeping$/)).toBeTruthy();
  await open('coach');
  expect(screen.queryByText(/join requests/i)).toBeNull();
});

it.each<[string, Who]>([
  ['guest', 'guest'],
  ['temporary helper', 'volunteer'],
])('gives a %s no messages, chat, surveys or club jobs', async (_label, who) => {
  setClubFeatures(EVERYTHING);
  await open(who);
  const shown = switches();
  for (const title of ['Messages', 'Chat group posts', 'Awards and surveys', 'Club jobs']) {
    expect(shown).not.toContain(title);
  }
  expect(shown).toContain('Event changes');
});

it.each<[string, Who]>([
  ['athlete', 'athlete'],
  ['coach', 'coach'],
  ['admin', 'admin'],
])('tells a %s that safety always comes through, with no switch for it', async (_label, who) => {
  await open(who);
  expect(screen.getByText('Safety always comes through')).toBeTruthy();
  for (const title of switches()) expect(title).not.toMatch(/concern|injur|safety|check$/i);
});

it('shows what’s off, and saves one on its own', async () => {
  saved({ choices: { messages: false } });
  await open('coach');
  expect(screen.getByLabelText('Messages').props.value).toBe(false);
  await fireEvent(screen.getByLabelText('Event changes'), 'valueChange', false);
  await settle();
  expect(save.mock.calls).toEqual([['events', false]]);
});

it('lets them pick morning, afternoon or both while check-ins are on', async () => {
  await open('athlete');
  expect(screen.getByRole('button', { name: 'Morning', selected: true })).toBeTruthy();
  await fireEvent.press(screen.getByText('Both'));
  await settle();
  expect(saveReminders).toHaveBeenCalledWith('both');
  saved({ choices: { check_ins: false } });
  await open('athlete');
  expect(screen.queryByText('Afternoon')).toBeNull();
});

it('says why a save failed', async () => {
  save.mockRejectedValueOnce(new Error('Couldn’t reach the club'));
  await open('athlete');
  await fireEvent(screen.getByLabelText('Messages'), 'valueChange', false);
  await settle();
  expect(screen.getByText('Couldn’t reach the club')).toBeTruthy();
});

it('offers Try again when the choices didn’t load, with no switches to mislead', async () => {
  saved({ choices: null, failed: true });
  await open('athlete');
  expect(screen.queryAllByRole('switch')).toEqual([]);
  await fireEvent.press(screen.getByText('Try again'));
  expect(load).toHaveBeenCalled();
});

it('says when the phone blocks them, safety ones included', async () => {
  saved({ permission: 'denied' });
  await open('athlete');
  await fireEvent.press(screen.getByText('Open phone settings'));
  expect(push.openNotificationSettings).toHaveBeenCalled();
  expect(screen.getByText(/safety ones included/)).toBeTruthy();
});

it('has nothing to choose for someone waiting to be approved', async () => {
  await open('pending');
  expect(screen.queryAllByRole('switch')).toEqual([]);
});
