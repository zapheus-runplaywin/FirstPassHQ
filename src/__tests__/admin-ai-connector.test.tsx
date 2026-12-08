/**
 * Club setup > AI connector (src/app/admin/club/ai-connector.tsx), the admin
 * pilot of the connector for AI assistants (docs/specs/ai-connector.md).
 *
 * The rules: it starts off; any admin turns it on or off and the screen says
 * who did and when; the connector's address is offered only while it's on;
 * the screen says what an assistant can and can never see; every use is
 * listed for admins; a project where the database's fence isn't in place says
 * so. Only admins reach the screen (route-guards-roles covers that), and the
 * database decides everything else (supabase/tests/ai-connector.sql).
 */
import * as Clipboard from 'expo-clipboard';
import { act, fireEvent, screen } from 'expo-router/testing-library';

import AiConnectorScreen from '@/app/admin/club/ai-connector';
import type { ConnectorState } from '@/lib/ai-connector';
import { supabase } from '@/lib/supabase';

import { press, rpcsNamed } from './helpers/admin-screens';
import { openScreen, resetClub, type BackendOptions } from './helpers/harness';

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
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.setTimeout(20_000);

beforeEach(() => {
  resetClub();
  (supabase.rpc as jest.Mock).mockClear();
});

const OFF: ConnectorState = { on: false, changed_by_name: null, changed_at: null, ready: true, uses: [] };

const use = (i: number) => ({
  at: '2026-12-08T03:00:00Z',
  member_name: 'Alex Admin',
  tool: i % 2 ? 'members' : 'join_requests',
  rows: i,
});

async function open(start: ConnectorState, rpcErrors: BackendOptions['rpcErrors'] = {}) {
  let state = start;
  await openScreen('admin', { 'admin/club/ai-connector': AiConnectorScreen }, '/admin/club/ai-connector', {}, {
    rpcHandlers: {
      admin_ai_connector: () => state,
      admin_set_ai_connector: (args) => {
        state = {
          ...state,
          on: args.p_on === true,
          changed_by_name: 'Alex Admin',
          changed_at: '2026-12-08T04:00:00Z',
          uses: [
            { at: '2026-12-08T04:00:00Z', member_name: 'Alex Admin', tool: args.p_on ? 'turned on' : 'turned off', rows: 0 },
            ...state.uses,
          ],
        };
        return null;
      },
    },
    rpcErrors,
  });
}

describe('the AI connector screen', () => {
  it('starts off, offers no address and says what an assistant can and never sees', async () => {
    await open(OFF);
    expect(screen.getByText('Off. No admin has turned it on yet.')).toBeTruthy();
    expect(screen.getByLabelText('AI connector').props.value).toBe(false);
    expect(screen.queryByText('Copy address')).toBeNull();
    expect(screen.getByText(/once it matches the club’s PlayHQ export/)).toBeTruthy();
    expect(screen.getByText(/never sees a child’s name or details/)).toBeTruthy();
    expect(screen.getByText(/Committee members with a current check can connect for the reports too, except under 18s/)).toBeTruthy();
    expect(screen.getByText(/Committee members with a current\s+check can connect one for the reports, from Reports/)).toBeTruthy();
    expect(screen.getByText('No assistant has used it yet.')).toBeTruthy();
  });

  it('turns it on, says who did, and offers the club’s own connector address to copy', async () => {
    await open(OFF);
    await act(() => fireEvent(screen.getByLabelText('AI connector'), 'valueChange', true));
    expect(rpcsNamed('admin_set_ai_connector')).toEqual([['admin_set_ai_connector', { p_on: true }]]);
    expect(screen.getByText(/^On\. Alex Admin turned it on on /)).toBeTruthy();
    expect(screen.getByText('https://example.test/functions/v1/hq-mcp')).toBeTruthy();
    expect(screen.getByText('Alex Admin turned the connector on')).toBeTruthy();
    await press('Copy address');
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('https://example.test/functions/v1/hq-mcp');
    expect(screen.getByText('Address copied')).toBeTruthy();
  });

  it('turns it off again', async () => {
    await open({ ...OFF, on: true, changed_by_name: 'Blair Admin', changed_at: '2026-12-07T04:00:00Z' });
    expect(screen.getByText(/^On\. Blair Admin turned it on on /)).toBeTruthy();
    await act(() => fireEvent(screen.getByLabelText('AI connector'), 'valueChange', false));
    expect(rpcsNamed('admin_set_ai_connector')).toEqual([['admin_set_ai_connector', { p_on: false }]]);
    expect(screen.getByText(/^Off\. Alex Admin turned it off on /)).toBeTruthy();
    expect(screen.queryByText('Copy address')).toBeNull();
  });

  it('shows the database’s refusal', async () => {
    await open(OFF, { admin_set_ai_connector: 'Only admins can turn the AI connector on or off' });
    await act(() => fireEvent(screen.getByLabelText('AI connector'), 'valueChange', true));
    expect(screen.getByText('Only admins can turn the AI connector on or off')).toBeTruthy();
  });

  it('shows a refusal to load', async () => {
    await open(OFF, { admin_ai_connector: 'Only admins can see the AI connector' });
    expect(screen.getByText('Only admins can see the AI connector')).toBeTruthy();
  });

  it('says when the club isn’t ready for assistants yet', async () => {
    await open({ ...OFF, ready: false });
    expect(screen.getByText(/^Not ready in this club yet/)).toBeTruthy();
  });

  it('lists the latest uses, then every use on request', async () => {
    await open({ ...OFF, uses: Array.from({ length: 10 }, (_, i) => use(i + 1)) });
    expect(screen.getAllByText(/^Alex Admin’s assistant looked at/)).toHaveLength(8);
    expect(screen.getByText('Alex Admin’s assistant looked at members (1)')).toBeTruthy();
    await press('Show all 10');
    expect(screen.getAllByText(/^Alex Admin’s assistant looked at/)).toHaveLength(10);
    expect(screen.queryByText('Show all 10')).toBeNull();
  });
});
