/**
 * Selector mode on a club tablet (SEL-37 to SEL-39): an admin starts it from a
 * round and is signed out, the tablet opens one round and nothing else, the
 * guest's PIN opens and signs, and Log out is the only way out. What the
 * tablet's token opens is the database's call (supabase/tests/selector-mode.sql).
 */
import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import AdminRoundScreen from '@/app/admin/assessments/round';
import SummaryScreen from '@/app/assessments/summary';
import AuditRoundScreen from '@/app/audits/round';
import SelectorModeScreen from '@/app/selector-mode';
import { makeCriteria } from '@/lib/assessments';
import { unregisterForPush } from '@/lib/push';
import { beginSelectorMode, inSelectorMode, logOutTablet, unlockTablet } from '@/lib/selector-tablet';
import { supabase } from '@/lib/supabase';

import { clearCalls, onlyRpcCall, rpcCalls } from './helpers/calls';
import { isDisabled, type } from './helpers/forms';
import { openRoute, openScreen, resetClub, setClubFeatures, settle, shownRoute, TABLET_ONLY, TEST_CLUB, type BackendOptions, type PersonaName } from './helpers/harness';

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
jest.mock('@/lib/log', () => ({ ...jest.requireActual('@/lib/log'), startAppLog: jest.fn() }));
jest.mock('@/components/brand-intro', () => ({ BrandIntro: () => null }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));

jest.setTimeout(20000);

const STARTED = { token: 'secret-token', round_id: 'r1', selector_name: 'Gale Guest', ends_at: '2026-10-18T06:00:00Z' };
const rpc = supabase.rpc as unknown as jest.Mock;
const auth = supabase.auth as unknown as { signOut: jest.Mock; getSession: jest.Mock };
const says = (state: string, more: object = {}) => ({ rpcs: { selector_mode_call: { state, ...more } } });
const placeholder = (route: string) =>
  function Shown() {
    return <Text>{`screen:${route}`}</Text>;
  };

async function press(text: string | RegExp) {
  await fireEvent.press(screen.getByText(text));
  await settle(3);
}

/** Leaves this device in selector mode with the PIN chosen, or not. */
async function begin(open = true) {
  await beginSelectorMode(TEST_CLUB.code, STARTED);
  if (!open) return;
  rpc.mockResolvedValueOnce({ data: { state: 'open' }, error: null });
  // The same answer moves it on from choosing a PIN.
  await unlockTablet('2580');
}

beforeEach(() => {
  resetClub();
  setClubFeatures({ selectionAssessments: true });
  clearCalls();
});

afterEach(async () => {
  rpc.mockResolvedValue({ data: { state: 'ended', how: 'logged_out' }, error: null });
  await act(() => logOutTablet());
});

describe('what the tablet opens', () => {
  it.each(['/', '/me', '/admin', '/messages', '/family', '/assessments', '/assessments/propose', '/assessments/feedback', '/sign-in', '/choose-club', '/club/OTHER'])(
    'goes to selector mode, never %s',
    async (url) => {
      await begin();
      await openRoute('signedOut', url);
      expect(shownRoute()).toBe('selector-mode');
    },
  );

  it.each(['round', 'athlete', 'observe', 'summary', 'signed', 'agree'])('opens the round’s %s screen', async (name) => {
    await begin();
    await openRoute('signedOut', `/assessments/${name}`);
    expect(shownRoute()).toBe(`assessments/${name}`);
  });

  it('opens nothing of the admin’s if their sign-in was left behind, and signs it out', async () => {
    await begin();
    await openRoute('admin', '/admin');
    expect(shownRoute()).toBe('selector-mode');
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it.each(['athlete', 'coach', 'admin', 'guest'] as PersonaName[])('never opens for a signed-in %s', async (who) => {
    for (const route of TABLET_ONLY) {
      await openRoute(who, `/${route}`);
      expect(shownRoute()).toBe('(tabs)/index');
    }
  });

  it('nor for a visitor', async () => {
    await openRoute('signedOut', '/selector-mode');
    expect(shownRoute()).toBe('sign-in');
  });
});

describe('the PIN', () => {
  it('is chosen before anything opens, twice the same', async () => {
    await begin(false);
    await openRoute('signedOut', '/');
    expect(screen.getByText('Choose your PIN')).toBeTruthy();
    expect(screen.getByText('Selector mode for Gale Guest')).toBeTruthy();
    expect(isDisabled('Use this PIN')).toBe(true);
    clearCalls();
    await type('PIN', '2580');
    await type('PIN again', '2581');
    await press('Use this PIN');
    expect(screen.getByText('The two PINs don’t match.')).toBeTruthy();
    expect(rpcCalls('selector_mode_call')).toEqual([]);
    rpc.mockResolvedValueOnce({ data: { state: 'open' }, error: null });
    await type('PIN again', '2580');
    await press('Use this PIN');
    expect(rpc).toHaveBeenLastCalledWith('selector_mode_call', { p_token: 'secret-token', p_call: 'set_pin', p_args: { p_pin: '2580' } });
    expect(screen.queryByText('Choose your PIN')).toBeNull();
    expect(shownRoute()).toBe('selector-mode');
  });

  it('takes numbers only', async () => {
    await begin(false);
    await openRoute('signedOut', '/');
    await type('PIN', '2a5-80 9');
    expect(screen.getByLabelText('PIN').props.value).toBe('2580');
  });

  it('is asked for after ten minutes untouched, over the screen as it was', async () => {
    await begin();
    await openRoute('signedOut', '/assessments/observe');
    rpc.mockResolvedValue({ data: { state: 'locked' }, error: null });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(9 * 60 * 1000);
    });
    expect(screen.queryByText('Enter your PIN')).toBeNull();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(2 * 60 * 1000);
    });
    expect(screen.getByText('Enter your PIN')).toBeTruthy();
    rpc.mockResolvedValue({ data: { state: 'pin_wrong', tries_left: 4 }, error: null });
    await type('PIN', '0001');
    await press('Open');
    expect(screen.getByText(/4 tries left/)).toBeTruthy();
    rpc.mockResolvedValue({ data: { state: 'open' }, error: null });
    await type('PIN', '2580');
    await press('Open');
    expect(screen.queryByText('Enter your PIN')).toBeNull();
    expect(shownRoute()).toBe('assessments/observe');
  });

  it('logs out by itself when its time is up, and sign-in is next', async () => {
    await beginSelectorMode(TEST_CLUB.code, { ...STARTED, ends_at: '2026-10-18T02:05:00Z' });
    rpc.mockResolvedValueOnce({ data: { state: 'open' }, error: null });
    await unlockTablet('2580');
    await openRoute('signedOut', '/assessments/round');
    rpc.mockResolvedValue({ data: { state: 'ended', how: 'time' }, error: null });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(6 * 60 * 1000);
    });
    expect(inSelectorMode()).toBe(false);
    expect(shownRoute()).toBe('sign-in');
  });
});

describe('Log out', () => {
  it('is asked twice, and nothing leads back', async () => {
    await begin();
    await openScreen('signedOut', { 'selector-mode': SelectorModeScreen, 'assessments/round': placeholder('round') }, '/selector-mode', {}, says('ended', { how: 'logged_out' }));
    expect(screen.getByText('Gale Guest')).toBeTruthy();
    expect(screen.getByText(/logs out by itself at/)).toBeTruthy();
    clearCalls();
    await press('Log out');
    await press('Stay');
    expect(rpcCalls('selector_mode_call')).toEqual([]);
    await press('Log out');
    await press('Yes, log out');
    await settle();
    expect(onlyRpcCall('selector_mode_call')).toMatchObject({ p_call: 'log_out' });
    expect(inSelectorMode()).toBe(false);
  });

  it('is there on the locked screen too, for a forgotten PIN', async () => {
    await begin(false);
    await openRoute('signedOut', '/');
    rpc.mockResolvedValue({ data: { state: 'ended', how: 'logged_out' }, error: null });
    await press('Log out');
    await press('Yes, log out');
    await settle();
    expect(shownRoute()).toBe('sign-in');
  });

  it('opens the one round', async () => {
    await begin();
    await openScreen('signedOut', { 'selector-mode': SelectorModeScreen, 'assessments/round': placeholder('round') }, '/selector-mode', {}, says('open'));
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await press('Open the round');
    expect(push).toHaveBeenCalledWith({ pathname: '/assessments/round', params: { id: 'r1' } });
    push.mockRestore();
  });
});

describe('signing on a tablet', () => {
  const summary = {
    round_id: 'r1', round_name: 'Round 1', team_name: 'Squad', closed: false, starts_on: '2026-10-05', ends_on: '2026-11-29',
    criteria: { ...makeCriteria([{ name: 'Technical ability', items: ['Passing'] }]), recommendations: [] },
    today: '2026-10-18', athlete_id: 'a1', athlete_name: 'Jordan Junior', my_name: 'Gale Guest',
    mine: { id: 's1', ratings: [{ item_key: 'passing', rating: 3 }], recommendation: null, strengths: 'Reads the play', priorities: '', comments: '', signed_at: null as string | null, notes: [] },
    prefill: [], my_observations: { total: 1, training: 1, game: 0, trial: 0, other: 0 }, last_reopened: null, can_reopen: false, others_signed: 0, others: [],
  };

  it('needs the guest’s PIN, sent with the summary and then cleared', async () => {
    await begin();
    await openScreen('signedOut', { 'assessments/summary': SummaryScreen }, '/assessments/summary?round=r1&athlete=a1', {}, { rpcs: { my_assessment_summary: summary } });
    for (let i = 0; i < 3 && !screen.queryByText('Sign my summary'); i += 1) await press('Next');
    await press('Sign my summary');
    expect(isDisabled('Sign and lock')).toBe(true);
    await type('Your PIN', '2580');
    await press('Sign and lock');
    expect(onlyRpcCall('save_assessment_summary')).toMatchObject({ p_sign: true, p_pin: '2580' });
  });

  it('offers no PDF, which would open the club’s own apps', async () => {
    await begin();
    await openScreen('signedOut', { 'assessments/summary': SummaryScreen }, '/assessments/summary?round=r1&athlete=a1', {}, {
      rpcs: { my_assessment_summary: { ...summary, mine: { ...summary.mine, signed_at: '2026-10-17T03:00:00Z' } } },
    });
    expect(screen.getByText(/It was signed in your name with your PIN/)).toBeTruthy();
    expect(screen.queryByText(/PDF/)).toBeNull();
  });
});

describe('an admin', () => {
  const member = (name: string, independent: boolean) => ({
    profile_id: name.toLowerCase(), name, added_at: '2026-10-04T01:00:00Z', added_by_name: 'Sample admin', removed_at: null, removed_by_name: null, independent, cleared: true, on_roster: false,
  });
  const round = (extra: object = {}) => ({
    id: 'r1', team_id: 't1', team_name: 'Squad', season: 2026, name: 'Round 1', phase: null, round_number: null, starts_on: '2026-10-05', ends_on: '2026-11-29',
    closed_at: null, created_at: '2026-10-04T01:00:00Z', athletes: 14, observations: 22, panel: [member('Casey', false), member('Gale', true)], ...extra,
  });
  const USED = {
    id: 't1', selector_name: 'Gale', started_by_name: 'Jo Admin', started_at: '2026-10-18T01:05:00Z', ends_at: '2026-10-18T05:05:00Z', ended_at: null, ended_how: null, signed: 2,
  };

  async function openPanel(options: BackendOptions = {}, shown = round()) {
    await openScreen('admin', { 'admin/assessments/round': AdminRoundScreen, 'admin/[id]': placeholder('member') }, '/admin/assessments/round?id=r1', {}, {
      ...options,
      rpcs: { admin_selection_rounds: [shown], admin_start_selector_mode: STARTED, admin_selection_panel_choices: [], ...options.rpcs },
    });
    await press(/^Selectors/);
    clearCalls();
  }

  it('starts it for the guest, off their own notifications and sign-in first', async () => {
    await openPanel();
    await press('Start selector mode on this tablet');
    expect(screen.getByText('For Gale')).toBeTruthy();
    expect(screen.getByText(/You will be signed out of this tablet/)).toBeTruthy();
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    await press('8 hours');
    await press('Start and sign me out');
    await settle();
    expect(onlyRpcCall('admin_start_selector_mode')).toEqual({ p_round_id: 'r1', p_selector_id: 'gale', p_hours: 8 });
    expect(unregisterForPush).toHaveBeenCalled();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(inSelectorMode()).toBe(true);
  });

  it('doesn’t start while the admin is still signed in here', async () => {
    await openPanel();
    await press('Start selector mode on this tablet');
    await press('Start and sign me out');
    await settle();
    expect(screen.getByText(/Couldn’t sign you out of this tablet/)).toBeTruthy();
    expect(inSelectorMode()).toBe(false);
  });

  it('stays signed in when the database refuses', async () => {
    await openPanel({ rpcErrors: { admin_start_selector_mode: 'Gale needs a current Working With Children Check first' } });
    auth.signOut.mockClear();
    await press('Start selector mode on this tablet');
    await press('Start and sign me out');
    expect(screen.getByText(/needs a current Working With Children Check/)).toBeTruthy();
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('isn’t offered it with no guest on the round, or once it is closed', async () => {
    await openPanel({}, round({ panel: [member('Casey', false)] }));
    expect(screen.queryByText(/Start selector mode/)).toBeNull();
    await openPanel({}, round({ closed_at: '2026-10-17T01:00:00Z' }));
    expect(screen.queryByText(/Start selector mode/)).toBeNull();
  });

  it('sees the tablets used, and ends one from here', async () => {
    await openPanel({ rpcs: { selection_round_tablets: [USED] } });
    expect(screen.getByText('Club tablets used')).toBeTruthy();
    expect(screen.getByText(/Started by Jo Admin .* in use until .* 2 summaries signed on it\./)).toBeTruthy();
    await press('End it from here');
    expect(onlyRpcCall('admin_end_selector_mode')).toEqual({ p_id: 't1' });
  });

  it('adds a guest with no account, then goes to their page for their check', async () => {
    await openPanel({ rpcs: { admin_add_guest_selector: 'new-guest' } });
    await press('Add a selector');
    await press('Add a guest with no account');
    await press('Add guest');
    expect(screen.getByText('Enter the guest’s name.')).toBeTruthy();
    await type('Full name', ' Gale Guest ');
    await type('Date of birth, checked against ID', '03/02/1980');
    await press('Add guest');
    expect(onlyRpcCall('admin_add_guest_selector')).toEqual({ p_full_name: 'Gale Guest', p_date_of_birth: '1980-02-03' });
    expect(screen.getByText('screen:member')).toBeTruthy();
  });
});

it('shows the round’s auditor who used a tablet, with nothing to press', async () => {
  await openScreen('committee', { 'audits/round': AuditRoundScreen }, '/audits/round?id=r1', {}, {
    rpcs: {
      auditor_selection_round: { id: 'r1', name: 'Round 1', team_name: 'Squad', starts_on: '2026-10-05', ends_on: '2026-11-29', closed: false, today: '2026-10-18', athletes: [], hidden: 0, panel: [], auditors: [] },
      selection_round_tablets: [
        { id: 't1', selector_name: 'Gale', started_by_name: 'Jo Admin', started_at: '2026-10-18T01:05:00Z', ends_at: '2026-10-18T05:05:00Z', ended_at: '2026-10-18T03:00:00Z', ended_how: 'logged_out', signed: 2 },
      ],
    },
  });
  await press('Selectors');
  expect(screen.getByText('Club tablets used')).toBeTruthy();
  expect(screen.getByText(/2 summaries signed on it/)).toBeTruthy();
  expect(screen.queryByText('End it from here')).toBeNull();
});
