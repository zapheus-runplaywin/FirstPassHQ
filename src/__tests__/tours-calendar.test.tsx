/**
 * Tours on the calendar (docs/specs/tours.md, TOUR-8): each tour the member
 * can see is one all-day entry, opened from the calendar to its roster. The
 * entry comes from the tour, so Edit takes an admin to the tour and tells
 * anyone else to ask an admin. The database decides which tours come back
 * (`tour_list`, supabase/tests/tours.sql); these hold the event page to it.
 */
import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import EventScreen from '@/app/event/[id]';
import type { Tour } from '@/lib/tours';
import { refreshEvents } from '@/lib/use-events';

import { clearCalls, rpcNames } from './helpers/calls';
import { openScreen, resetClub, setClubFeatures, settle, type PersonaName } from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({ on: true, permission: 'granted', save: jest.fn() })),
  useMessageNotifications: jest.fn(() => ({ settings: { messages: true, chat: true }, save: jest.fn() })),
  openNotificationSettings: jest.fn(),
  unregisterForPush: jest.fn(async () => {}),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));

jest.setTimeout(20000);

const placeholder = (route: string) =>
  function Shown() {
    return <Text>{`screen:${route}`}</Text>;
  };

const SCREENS = {
  'event/[id]': EventScreen,
  'tours/index': placeholder('tours'),
  'tours/roster': placeholder('roster'),
  'tours/edit': placeholder('edit'),
};

// Today, so the tour is inside the months the calendar loads.
const today = new Date();
const day = (offset: number) => {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const nationals: Tour = {
  id: 'tour1',
  name: 'Nationals',
  season: today.getFullYear(),
  starts_on: day(5),
  ends_on: day(14),
  teams: [{ id: 'team-open-a', name: 'Open A', can_run: false }],
};

beforeEach(() => {
  resetClub();
  setClubFeatures({ tours: true });
  clearCalls();
  refreshEvents('tour:tour1');
});

async function openEvent(who: PersonaName, tours: Tour[] = [nationals]) {
  await openScreen(who, SCREENS, `/event/${encodeURIComponent('tour:tour1')}`, {}, {
    rpcs: { tour_list: tours },
  });
  await settle(6);
}

const press = async (text: string) => {
  await fireEvent.press(screen.getByText(text));
  await settle(6);
};

describe('a tour on the calendar', () => {
  it('shows the tour and opens its roster', async () => {
    await openEvent('athlete');
    expect(screen.getByText('Nationals')).toBeTruthy();
    expect(screen.getByText('Touring: Open A.')).toBeTruthy();
    await press('Open the tour');
    expect(screen).toHavePathname('/tours/roster');
    expect(screen).toHaveSearchParams({ tour: 'tour1', team: 'team-open-a' });
  });

  it('opens the list of tours when more than one team is in view', async () => {
    await openEvent('admin', [
      { ...nationals, teams: [...nationals.teams!, { id: 'team-2', name: '20 & Under', can_run: false }] },
    ]);
    await press('Open the tour');
    expect(screen).toHavePathname('/tours');
  });

  it('takes an admin to the tour from Edit', async () => {
    await openEvent('admin');
    await press('Edit');
    expect(screen).toHavePathname('/tours/edit');
    expect(screen).toHaveSearchParams({ id: 'tour1' });
  });

  it('tells the touring team’s coaches and managers to ask an admin', async () => {
    for (const who of ['coach', 'manager'] as const) {
      await openEvent(who);
      expect(screen.queryByText(/Ask an admin to update/)).toBeNull();
      await press('Edit');
      expect(screen).toHavePathname(`/event/${'tour:tour1'}`);
      expect(screen.getByText(/only an admin can change a tour\. Ask an admin to update/)).toBeTruthy();
      refreshEvents('tour:tour1');
    }
  });

  it('gives athletes, parents and physios no Edit', async () => {
    for (const who of ['athlete', 'guardian', 'physio'] as const) {
      await openEvent(who);
      expect(screen.getByText('Open the tour')).toBeTruthy();
      expect(screen.queryByText('Edit')).toBeNull();
      refreshEvents('tour:tour1');
    }
  });

  it('gives a coach of another team no Edit', async () => {
    await openEvent('coach', [{ ...nationals, teams: [{ id: 'team-17u-a', name: '17 & Under A', can_run: false }] }]);
    expect(screen.queryByText('Edit')).toBeNull();
  });

  it('offers no copy or move and no session shortcuts', async () => {
    setClubFeatures({ tours: true, attendance: true, teamEvents: true });
    await openEvent('athlete');
    expect(screen.queryByText('Copy to another calendar')).toBeNull();
    expect(screen.queryByText('Copy or move')).toBeNull();
    expect(screen.queryByText('Can’t make it')).toBeNull();
  });

  it('is not on the calendar while Tours is off', async () => {
    setClubFeatures({ tours: false });
    await openEvent('admin');
    expect(rpcNames()).not.toContain('tour_list');
    expect(screen.getByText('This event is no longer on the calendar.')).toBeTruthy();
  });
});
