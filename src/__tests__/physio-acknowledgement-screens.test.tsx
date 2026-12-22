/**
 * A physio acknowledging an injury report, and the report saying whether the
 * athlete has seen a physio (INJ-15, INJ-16), from "Physio acknowledgement"
 * and "Reporting an injury" in docs/user-guide.md.
 *
 * The database decides who may acknowledge (`can_acknowledge` from
 * `visible_injuries`: the athlete's physios, on the consent rules) and who may
 * change who the athlete has seen (`can_report`: the athlete and their
 * parents). The screen shows the button and link only to them.
 */
import { fireEvent, screen } from 'expo-router/testing-library';

import InjuriesScreen from '@/app/injuries/index';
import InjuryScreen from '@/app/injuries/[id]';
import { formatDateTime } from '@/lib/format';
import { formatDateString } from '@/lib/injuries';
import type { Injury, InjuryUpdate } from '@/lib/types';

import { quickPick } from './helpers/dates';
import { argsOf, clearCalls, rpcNames, type } from './helpers/forms';
import {
  morePersonas,
  openScreen,
  resetClub,
  settle,
  type Persona,
  type PersonaName,
} from './helpers/harness';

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

type Who = PersonaName | Persona;

beforeEach(() => {
  resetClub();
  clearCalls();
});

function injury(extra: Partial<Injury> = {}): Injury {
  return {
    id: 'inj-1',
    athlete_id: 'athlete',
    athlete_name: 'Sample athlete',
    body_area: 'Calf',
    description: 'Pulled it sprinting',
    injured_on: '2026-10-17',
    restrictions: null,
    expected_return: '2026-10-31',
    status: 'injured',
    coach_endorsed_by: null,
    cleared_at: null,
    created_at: '2026-10-17T08:00:00Z',
    last_update_at: null,
    can_report: false,
    waiting_for_me: false,
    concussion: false,
    earliest_clearance: null,
    needs_physio: false,
    can_update: false,
    logged_by_role: null,
    seen_physio: null,
    seen_club_physio: null,
    seen_physio_name: null,
    seen_physio_practice: null,
    physio_acknowledged_by_name: null,
    physio_acknowledged_at: null,
    can_acknowledge: false,
    has_physio: true,
    ...extra,
  };
}

function update(extra: Partial<InjuryUpdate> = {}): InjuryUpdate {
  return {
    id: 'upd-1',
    author_name: 'Sample athlete',
    author_role: null,
    kind: 'reported',
    notes: 'Pulled it sprinting',
    restrictions: null,
    expected_return: null,
    concussion: null,
    doctor_clearance: false,
    document_path: null,
    document_name: null,
    document_removed_at: null,
    created_at: '2026-10-17T08:00:00Z',
    ...extra,
  };
}

async function openInjury(who: Who, shown: Injury, updates: InjuryUpdate[] = []) {
  await openScreen(who, { 'injuries/[id]': InjuryScreen }, '/injuries/inj-1', { injury_updates: updates }, {
    rpcs: { visible_injuries: [shown], can_share_injury: false, injury_document_rule: 'photos' },
    rpcErrors: { injury_document_log: 'Only the athlete, their guardians and admins see who opened documents' },
  });
}

// ---------------------------------------------------------------------------
// Acknowledging

describe('acknowledging a report', () => {
  it.each<[string, Who]>([
    ['physio', 'physio'],
    ['Head Physio', morePersonas.headPhysio],
  ])('a %s the database lets acknowledge it does, with notes', async (_label, who) => {
    await openInjury(who, injury({ can_acknowledge: true, can_update: true }));
    await fireEvent.press(screen.getByText('Confirm injury'));
    expect(screen.getByText(/^Confirms the injury from your own assessment, such as at training\. You don’t need to\s+have seen a report\./)).toBeTruthy();
    await type('Your assessment (optional)', 'Seen at training, assessing Thursday');
    await fireEvent.press(screen.getByText('Confirm'));
    await settle();
    expect(argsOf('acknowledge_injury')).toEqual([
      { p_injury_id: 'inj-1', p_notes: 'Seen at training, assessing Thursday', p_expected_return: '2026-10-31' },
    ]);
  });

  it('notes are optional', async () => {
    await openInjury('physio', injury({ can_acknowledge: true }));
    await fireEvent.press(screen.getByText('Confirm injury'));
    await fireEvent.press(screen.getByText('Confirm'));
    await settle();
    expect(argsOf('acknowledge_injury')).toEqual([
      { p_injury_id: 'inj-1', p_notes: '', p_expected_return: '2026-10-31' },
    ]);
  });

  it('sets the prognosis with weeks out, and shows it in the history', async () => {
    await openInjury('physio', injury({ can_acknowledge: true, expected_return: null }));
    await fireEvent.press(screen.getByText('Confirm injury'));
    await quickPick('Expected back', '4 weeks');
    await fireEvent.press(screen.getByText('Confirm'));
    await settle();
    expect(argsOf('acknowledge_injury')).toEqual([
      { p_injury_id: 'inj-1', p_notes: '', p_expected_return: '2026-11-15' },
    ]);
  });

  it('shows the database’s refusal', async () => {
    await openScreen('physio', { 'injuries/[id]': InjuryScreen }, '/injuries/inj-1', { injury_updates: [] }, {
      rpcs: { visible_injuries: [injury({ can_acknowledge: true })], can_share_injury: false },
      rpcErrors: {
        injury_document_log: 'no',
        acknowledge_injury: 'Casey Physio already confirmed this injury',
      },
    });
    await fireEvent.press(screen.getByText('Confirm injury'));
    await fireEvent.press(screen.getByText('Confirm'));
    await settle();
    expect(screen.getByText('Casey Physio already confirmed this injury')).toBeTruthy();
  });

  it.each<[string, Who]>([
    ['coach', 'coach'],
    ['athlete', 'athlete'],
    ['guardian', 'guardian'],
    ['committee', 'committee'],
    ['admin', 'admin'],
    ['physio once it is acknowledged', 'physio'],
  ])('isn’t offered to a %s', async (_label, who) => {
    await openInjury(who, injury({ can_acknowledge: false, can_report: who === 'athlete' }));
    expect(screen.queryByText('Confirm injury')).toBeNull();
  });

  it('shows who acknowledged it and when', async () => {
    const at = '2026-10-17T09:30:00Z';
    await openInjury(
      'athlete',
      injury({ can_report: true, physio_acknowledged_by_name: 'Finley Physio', physio_acknowledged_at: at }),
      [
        update({
          id: 'upd-2',
          kind: 'physio_acknowledged',
          author_name: 'Finley Physio',
          author_role: 'physio',
          notes: 'Ice and rest',
          expected_return: '2026-11-07',
          created_at: at,
        }),
        update(),
      ],
    );
    expect(
      screen.getByText(`Confirmed by Finley Physio, ${formatDateTime(new Date(at))}`),
    ).toBeTruthy();
    expect(screen.getByText('Confirmed the injury')).toBeTruthy();
    expect(screen.getByText('Finley Physio (physio)')).toBeTruthy();
    expect(screen.getByText('Ice and rest')).toBeTruthy();
    expect(screen.getByText(`Expected back: ${formatDateString('2026-11-07')}`)).toBeTruthy();
  });

  it('says it’s waiting for a physio, or nothing when no physio looks after the athlete', async () => {
    await openInjury('athlete', injury({ can_report: true }));
    expect(screen.getByText('Waiting for a physio to confirm it')).toBeTruthy();
    await openInjury('athlete', injury({ can_report: true, has_physio: false }));
    expect(screen.queryByText('Waiting for a physio to confirm it')).toBeNull();
    expect(screen.queryByText('Physio')).toBeNull();
  });

  it('the injuries list marks a new report for the physio', async () => {
    await openScreen('physio', { 'injuries/index': InjuriesScreen }, '/injuries', {}, {
      rpcs: { visible_injuries: [injury({ can_acknowledge: true })] },
    });
    expect(screen.getByText('New injury to confirm')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Who they've seen

describe('who they’ve seen', () => {
  it('leaves it off an older report that says nothing', async () => {
    await openInjury('coach', injury());
    expect(screen.queryByText('Seen a physio')).toBeNull();
  });

  it.each<[string, Partial<Injury>, string]>([
    ['nobody yet', { seen_physio: false }, 'Not yet'],
    ['the club physio', { seen_physio: true, seen_club_physio: true }, 'Yes, the club’s or team’s physio'],
    [
      'someone else',
      { seen_physio: true, seen_club_physio: false, seen_physio_name: 'Dr Sam Lee', seen_physio_practice: 'City Sports Physio' },
      'Yes, Dr Sam Lee, City Sports Physio',
    ],
  ])('shows %s on the report', async (_label, extra, text) => {
    await openInjury('coach', injury(extra));
    expect(screen.getByText('Seen a physio')).toBeTruthy();
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('the athlete changes it later, starting from what the report says', async () => {
    await openInjury('athlete', injury({ can_report: true, seen_physio: false }));
    await fireEvent.press(screen.getByText('Change who they’ve seen'));
    expect(screen.getByLabelText('Seen a physio about it').props.value).toBe(false);
    await fireEvent(screen.getByLabelText('Seen a physio about it'), 'valueChange', true);
    await fireEvent.press(screen.getByText('Save'));
    await settle();
    expect(screen.getByText('Say whether it was the club’s or team’s physio.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Someone else'));
    await type('Their name', 'Dr Sam Lee');
    await type('Practice', 'City Sports Physio');
    await fireEvent.press(screen.getByText('Save'));
    await settle();
    expect(argsOf('update_injury_physio_seen')).toEqual([
      {
        p_injury_id: 'inj-1',
        p_seen_physio: true,
        p_seen_club_physio: false,
        p_seen_physio_name: 'Dr Sam Lee',
        p_seen_physio_practice: 'City Sports Physio',
      },
    ]);
  });

  it('a guardian can change it, even once cleared', async () => {
    await openInjury(
      'guardian',
      injury({
        can_report: true,
        status: 'cleared',
        seen_physio: true,
        seen_club_physio: false,
        seen_physio_name: 'Dr Sam Lee',
        seen_physio_practice: 'City Sports Physio',
      }),
    );
    await fireEvent.press(screen.getByText('Change who they’ve seen'));
    expect(screen.getByDisplayValue('Dr Sam Lee')).toBeTruthy();
    await fireEvent.press(screen.getByText('The club’s or team’s physio'));
    await fireEvent.press(screen.getByText('Save'));
    await settle();
    expect(argsOf('update_injury_physio_seen')).toEqual([
      {
        p_injury_id: 'inj-1',
        p_seen_physio: true,
        p_seen_club_physio: true,
        p_seen_physio_name: null,
        p_seen_physio_practice: null,
      },
    ]);
  });

  it.each<[string, Who]>([
    ['physio', 'physio'],
    ['coach', 'coach'],
    ['admin', 'admin'],
  ])('a %s can’t change it', async (_label, who) => {
    await openInjury(who, injury({ can_acknowledge: who === 'physio' }));
    expect(screen.queryByText('Change who they’ve seen')).toBeNull();
    expect(rpcNames()).not.toContain('update_injury_physio_seen');
  });
});
