/**
 * Selector mode's client side (SEL-37 to SEL-39): every question goes with the
 * tablet's token, a locked screen holds what was asked until the PIN is
 * entered, and logging out forgets everything. What the token opens is the
 * database's call (supabase/tests/selector-mode.sql).
 */
import { guestDetailsProblem, roundTabletLine, type RoundTablet } from '@/lib/selector-mode';
import type * as Tablet from '@/lib/selector-tablet';
import { setClubTimeZone } from '@/lib/club-time';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useFeature: jest.fn(), useClub: jest.fn() }));

const STARTED = { token: 'secret-token', round_id: 'r1', selector_name: 'Gale Guest', ends_at: '2026-10-18T06:00:00Z' };
const KEY = 'selector-mode-CLUB';

let tablet: typeof Tablet;
let rpc: jest.Mock;
let routeRpcs: jest.Mock;
let storage: { getItem: jest.Mock; setItem: jest.Mock; removeItem: jest.Mock };
const reply = (state: string, more: object = {}) => ({ data: { state, ...more }, error: null });
const status = () => (tablet.inSelectorMode() ? JSON.parse(storage.setItem.mock.calls[0]?.[1] ?? '{}') : null);
const tick = () => new Promise((go) => setTimeout(go, 0));

beforeEach(() => {
  jest.resetModules();
  jest.clearAllMocks();
  /* eslint-disable @typescript-eslint/no-require-imports */
  const client = require('@/lib/supabase');
  tablet = require('@/lib/selector-tablet');
  /* eslint-enable @typescript-eslint/no-require-imports */
  rpc = client.supabase.rpc;
  rpc.mockReset();
  routeRpcs = client.routeRpcs;
  storage = client.secretStorage;
  storage.getItem.mockReset().mockResolvedValue(null);
});

async function opened() {
  await tablet.beginSelectorMode('CLUB', STARTED);
  rpc.mockResolvedValueOnce(reply('open'));
  await tablet.choosePin('2580');
  rpc.mockClear();
}

it('keeps the token in the device’s secret storage and sends every question through it', async () => {
  await opened();
  expect(status()).toMatchObject({ token: 'secret-token', roundId: 'r1', selectorName: 'Gale Guest' });
  expect(routeRpcs).toHaveBeenLastCalledWith(tablet.tabletRpc);
  rpc.mockResolvedValueOnce(reply('open', { data: { id: 'r1' } }));
  expect(await tablet.tabletRpc('selection_round_sheet', { p_round_id: 'r1' })).toEqual({ data: { id: 'r1' }, error: null });
  expect(rpc.mock.calls).toEqual([
    ['selector_mode_call', { p_token: 'secret-token', p_call: 'selection_round_sheet', p_args: { p_round_id: 'r1' } }],
  ]);
});

it('gives one row where a screen asks for one', async () => {
  await opened();
  rpc.mockResolvedValue(reply('open', { data: [{ sessions: 3 }] }));
  expect((await tablet.tabletRpc('athlete_round_attendance').maybeSingle()).data).toEqual({ sessions: 3 });
  rpc.mockResolvedValue(reply('open', { data: [] }));
  expect((await tablet.tabletRpc('athlete_round_attendance').maybeSingle()).data).toBeNull();
});

it('passes on what the database refused, and says so with no connection', async () => {
  await opened();
  rpc.mockResolvedValueOnce({ data: null, error: { message: 'This round is closed' } });
  expect((await tablet.tabletRpc('save_assessment_observation')).error?.message).toBe('This round is closed');
  rpc.mockRejectedValueOnce(new Error('offline'));
  expect((await tablet.tabletRpc('save_assessment_observation')).error?.message).toMatch(/Couldn’t reach the club/);
});

it('asks again once the PIN is entered, so nothing typed is lost', async () => {
  await opened();
  rpc.mockResolvedValueOnce(reply('locked'));
  const saving = tablet.tabletRpc('save_assessment_observation', { p_note: 'Long note' });
  await tick();
  expect(rpc).toHaveBeenCalledTimes(1);
  rpc.mockResolvedValueOnce(reply('open'));
  rpc.mockResolvedValueOnce(reply('open', { data: 'saved-id' }));
  expect(await tablet.unlockTablet('2580')).toBeNull();
  expect(await saving).toEqual({ data: 'saved-id', error: null });
  expect(rpc.mock.calls[2][1]).toMatchObject({ p_call: 'save_assessment_observation', p_args: { p_note: 'Long note' } });
});

it('locks at once, asks nothing while locked, and an answer already on its way doesn’t open it', async () => {
  await opened();
  let land: (value: unknown) => void = () => {};
  rpc.mockReturnValueOnce(new Promise((go) => (land = go)));
  const late = tablet.checkTablet();
  rpc.mockResolvedValueOnce(reply('locked'));
  await tablet.lockTablet();
  land(reply('open'));
  await late;
  const calls = rpc.mock.calls.length;
  void tablet.tabletRpc('selection_round_sheet');
  await tick();
  expect(rpc).toHaveBeenCalledTimes(calls);
});

it('counts down wrong PINs, for opening and for signing', async () => {
  await opened();
  rpc.mockResolvedValueOnce(reply('pin_wrong', { tries_left: 4 }));
  expect(await tablet.unlockTablet('0001')).toBe('That PIN isn’t right. 4 tries left before this tablet logs out.');
  rpc.mockResolvedValueOnce(reply('pin_wrong', { tries_left: 1 }));
  expect((await tablet.tabletRpc('save_assessment_summary', { p_sign: true })).error?.message).toMatch(/1 try left/);
  expect(tablet.inSelectorMode()).toBe(true);
});

it.each([
  ['time', /time was up/],
  ['tries', /too many wrong PINs/],
  ['admin', /An admin ended/],
  ['replaced', /another tablet/],
  ['not_selector', /An admin can check/],
])('forgets the tablet when the club says it ended (%s), and says why', async (how, note) => {
  await opened();
  rpc.mockResolvedValueOnce(reply('ended', { how }));
  expect((await tablet.tabletRpc('selection_round_sheet')).error?.message).toMatch(/has ended/);
  expect(tablet.inSelectorMode()).toBe(false);
  expect(storage.removeItem).toHaveBeenCalledWith(KEY);
  expect(routeRpcs).toHaveBeenLastCalledWith(null);
  expect(tablet.endedLine(how)).toMatch(note);
});

it('logs out with no connection too, and lets go of what was waiting', async () => {
  await opened();
  rpc.mockResolvedValueOnce(reply('locked'));
  await tablet.lockTablet();
  const held = tablet.tabletRpc('selection_round_sheet');
  rpc.mockRejectedValueOnce(new Error('offline'));
  await tablet.logOutTablet();
  expect((await held).error?.message).toMatch(/has ended/);
  expect(tablet.inSelectorMode()).toBe(false);
  expect(storage.removeItem).toHaveBeenCalledWith(KEY);
  expect(tablet.endedLine('logged_out')).toBeNull();
});

it('opens locked after the app was closed, and finds out if it has ended since', async () => {
  storage.getItem.mockResolvedValue(JSON.stringify({ ...STARTED, club: 'CLUB', status: 'open' }));
  rpc.mockResolvedValueOnce(reply('ended', { how: 'time' }));
  await tablet.loadSelectorTablet('CLUB');
  expect(rpc.mock.calls[0][1]).toMatchObject({ p_token: 'secret-token', p_call: 'lock' });
  expect(tablet.inSelectorMode()).toBe(false);
});

it('is off when nothing was saved, or what was saved can’t be read', async () => {
  await tablet.loadSelectorTablet('CLUB');
  expect(tablet.inSelectorMode()).toBe(false);
  storage.getItem.mockResolvedValue('not json');
  await tablet.loadSelectorTablet('OTHER');
  expect(tablet.inSelectorMode()).toBe(false);
  expect(rpc).not.toHaveBeenCalled();
});

it('refuses a PIN that is short, easy to guess or typed differently twice', () => {
  expect(tablet.pinProblem('12')).toBe('Enter 4 numbers.');
  for (const easy of ['1111', '1234', '7890', '4321']) expect(tablet.pinProblem(easy)).toMatch(/harder to guess/);
  expect(tablet.pinProblem('2580', '2581')).toMatch(/don’t match/);
  expect(tablet.pinProblem('2580', '2580')).toBeNull();
});

describe('what admins and auditors read', () => {
  const used: RoundTablet = {
    id: 't1', selector_name: 'Gale Guest', started_by_name: 'Jo Admin', started_at: '2026-10-18T01:05:00Z', ends_at: '2026-10-18T05:05:00Z',
    ended_at: '2026-10-18T03:40:00Z', ended_how: 'logged_out', signed: 6,
  };
  beforeEach(() => setClubTimeZone('Australia/Perth'));

  it('says who started it, how it ended and how many were signed', () => {
    expect(roundTabletLine(used)).toBe('Started by Jo Admin on Sun 18 Oct at 9:05 am, logged out Sun 18 Oct at 11:40 am. 6 summaries signed on it.');
    expect(roundTabletLine({ ...used, ended_at: null, ended_how: null, signed: 1 })).toBe(
      'Started by Jo Admin on Sun 18 Oct at 9:05 am, in use until Sun 18 Oct at 1:05 pm. 1 summary signed on it.',
    );
  });

  it('asks for a guest’s name and date of birth', () => {
    expect(guestDetailsProblem(' ', '03/02/1980')).toMatch(/name/);
    expect(guestDetailsProblem('Gale', '1980')).toMatch(/date of birth/);
    expect(guestDetailsProblem('Gale', '03/02/1980')).toBeNull();
  });
});
