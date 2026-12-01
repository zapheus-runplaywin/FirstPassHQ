/**
 * Recording a Screening Unit notice in steps
 * (src/app/admin/screening-notice.tsx): finding the member when the notice
 * arrives first, what each step asks for, what the last look says recording
 * it will do to each kind of member, what is sent to the database, and
 * recording the day the governing body was told. What a notice does to each
 * kind of member is in src/lib/__tests__/wwcc-check.test.ts and, for the
 * database, supabase/tests/screening-notice-roles.sql.
 */
import { router } from 'expo-router';
import { fireEvent, screen } from 'expo-router/testing-library';

import MemberScreen from '@/app/admin/[id]';
import ScreeningNoticeScreen from '@/app/admin/screening-notice';
import WwccCheckScreen from '@/app/admin/wwcc-check';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

import {
  adminWrites,
  fieldFor,
  openFullRecord,
  press,
  rpcsNamed,
  spyOnBack,
  typeInto,
} from './helpers/admin-screens';
import {
  openScreen,
  personas,
  resetClub,
  toneOf,
  type BackendOptions,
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

jest.setTimeout(20_000);

// Leaving goes back to where the admin came from, or to Members when the
// steps were opened with nothing behind them, as here.
let back: jest.SpyInstance;
let replace: jest.SpyInstance;
const left = () => [...back.mock.calls.map(() => 'back'), ...replace.mock.calls.map(([to]) => to)];

beforeEach(() => {
  resetClub();
  (supabase.rpc as jest.Mock).mockClear();
  back = spyOnBack();
  replace = jest.spyOn(router, 'replace').mockImplementation(() => {});
});

afterEach(() => {
  back.mockRestore();
  replace.mockRestore();
});

const p = (name: PersonaName) => personas[name].profile!;

const COACH = p('coach');
const STATISTICIAN = p('statistician');
const GUARDIAN = p('guardian');
const STOOD_DOWN = p('stoodDownCoach');
const CLUB = [p('admin'), COACH, STATISTICIAN, GUARDIAN, STOOD_DOWN, p('athlete')];

const CONTACTS = {
  child_safety_officer_id: null,
  child_safety_officer_name: null,
  complaints_manager_id: null,
  complaints_manager_name: null,
  governing_body_name: 'Netball WA',
  governing_body_phone: '08 9380 3700',
  governing_body_url: null,
  policy_url: null,
};

function backend({
  rpcErrors = {} as BackendOptions['rpcErrors'],
  contacts = CONTACTS as typeof CONTACTS | null,
} = {}) {
  return {
    tableHandlers: {
      profiles: (q) => {
        const id = q.eq('id');
        return id ? CLUB.filter((m) => m.id === id) : CLUB;
      },
    },
    rpcs: {
      // The database answers with the new notice's id.
      admin_record_screening_notice: 'notice-9',
      safeguarding_contacts: contacts ? [contacts] : [],
      admin_wwcc_submissions: [],
      admin_volunteer_exemptions: [],
      admin_date_of_birth_record: null,
      admin_no_app_child_requests: [],
    },
    rpcErrors,
  } satisfies BackendOptions;
}

/** Opens the steps as an admin: about `target`, or with nobody chosen yet. */
async function openNotice(target: Profile | null, options: Parameters<typeof backend>[0] = {}) {
  await openScreen(
    'admin',
    { 'admin/screening-notice': ScreeningNoticeScreen, 'admin/wwcc-check': WwccCheckScreen },
    target ? `/admin/screening-notice?id=${target.id}` : '/admin/screening-notice',
    {},
    backend(options),
  );
}

const step = (n: number, of: number, title: string) => {
  expect(screen.getByText(`Step ${n} of ${of}`)).toBeTruthy();
  expect(screen.getByText(title)).toBeTruthy();
};

// ---------------------------------------------------------------------------

describe('a notice that arrives before the member is found', () => {
  it('starts by finding who it’s about, and won’t go on with nobody chosen', async () => {
    await openNotice(null);
    step(1, 4, 'Who it’s about');
    await press('Next');
    expect(screen.getByText('Choose who the notice is about.')).toBeTruthy();
    step(1, 4, 'Who it’s about');

    await typeInto('Search members', 'zz');
    expect(
      screen.getByText('Nobody matches “zz”. A notice can only be recorded about an approved member.'),
    ).toBeTruthy();
    await typeInto('Search members', 'coach');
    expect(screen.getByText('Sample coach')).toBeTruthy();
    expect(screen.getByText('Sample stood-down-coach')).toBeTruthy();
  });

  it('never offers the admin themselves', async () => {
    await openNotice(null);
    await typeInto('Search members', 'Sample');
    expect(screen.queryByText('Sample admin')).toBeNull();
  });

  it('goes through what it says, when it arrived and a last look, then stands a coach down', async () => {
    await openNotice(null);
    await typeInto('Search members', 'Sample coach');
    await press('Sample coach');
    await press('Next');

    step(2, 4, 'What the notice says');
    expect(screen.getByText('Interim negative notice')).toBeTruthy();
    expect(screen.getByText('Interstate decision')).toBeTruthy();
    expect(screen.getByText('Card cancelled or suspended')).toBeTruthy();
    expect(screen.getByText('Other notice')).toBeTruthy();
    // Every barring kind says it stands this member down.
    expect(screen.getAllByText(/Stands them down straight away\.$/)).toHaveLength(4);
    await press('Next');
    expect(screen.getByText('Choose what kind of notice it is.')).toBeTruthy();
    await press('Negative notice');
    await press('Next');

    step(3, 4, 'When it arrived');
    // Dated today unless changed.
    expect(fieldFor('Date it arrived').props.value).toBe('18/10/2026');
    await press('Next');
    expect(screen.getByText('Write what the club did about it.')).toBeTruthy();
    await typeInto('Date it arrived', 'yesterday');
    await typeInto('What the club did', 'Removed from coaching the same day');
    await press('Next');
    expect(screen.getByText('Enter the date it arrived as DD/MM/YYYY.')).toBeTruthy();
    await typeInto('Date it arrived', '19/10/2026');
    await press('Next');
    expect(screen.getByText('The date it arrived can’t be after today.')).toBeTruthy();
    await typeInto('Date it arrived', '15/10/2026');
    await press('Next');

    step(4, 4, 'Confirm');
    expect(screen.getByText('Negative notice')).toBeTruthy();
    expect(screen.getByText('15/10/2026')).toBeTruthy();
    expect(screen.getByText('Removed from coaching the same day')).toBeTruthy();
    const effect = screen.getByText(
      'Recording this stands Sample coach down straight away. Their coach role stops and they’re taken out of this season’s squads and teams until an admin lifts the stand-down.',
    );
    expect(toneOf(effect)).toBe('attention');
    expect(screen.getByText(/^After this, tell Netball WA in writing/)).toBeTruthy();
    // Nothing is recorded until the last step.
    expect(adminWrites()).toEqual([]);

    await press('Record notice and stand down');
    expect(adminWrites()).toEqual([
      [
        'admin_record_screening_notice',
        {
          p_profile_id: 'coach',
          p_kind: 'negative_notice',
          p_received_on: '2026-10-15',
          p_action: 'Removed from coaching the same day',
        },
      ],
    ]);
    expect(toneOf(screen.getByText('Notice recorded. Sample coach is stood down.'))).toBe('done');
  });
});

/** Goes from the kind to having recorded it, for a notice about a known member. */
async function record(kind: string, button = 'Record notice') {
  await press(kind);
  await press('Next');
  await typeInto('What the club did', 'Removed the same day');
  await press('Next');
  await press(button);
}

describe('telling the governing body', () => {
  it('asks for the day they were told, then records it against the notice', async () => {
    await openNotice(COACH);
    await record('Interim negative notice', 'Record notice and stand down');
    expect(screen.getByText('Next: tell the governing body')).toBeTruthy();
    expect(screen.getByText(/^Tell Netball WA in writing/)).toBeTruthy();
    expect(screen.getByText('Netball WA: (08) 9380 3700')).toBeTruthy();
    expect(fieldFor('Date you told them').props.value).toBe('18/10/2026');

    await typeInto('Date you told them', '');
    await press('Governing body told');
    expect(screen.getByText('Enter the date you told them as DD/MM/YYYY.')).toBeTruthy();
    expect(rpcsNamed('admin_screening_notice_reported')).toEqual([]);

    await typeInto('Date you told them', '17/10/2026');
    await press('Governing body told');
    expect(rpcsNamed('admin_screening_notice_reported')).toEqual([
      ['admin_screening_notice_reported', { p_notice_id: 'notice-9', p_told_on: '2026-10-17' }],
    ]);
    expect(screen.getByText('Recorded: Netball WA told on 17/10/2026.')).toBeTruthy();
    expect(screen.queryByText('Governing body told')).toBeNull();
    await press('Done');
    expect(left()).toEqual(['/admin']);
  });

  it('can be left for later, when it stays on the to-do list', async () => {
    await openNotice(COACH);
    await record('Card cancelled or suspended', 'Record notice and stand down');
    await press('I’ll do this later');
    expect(rpcsNamed('admin_screening_notice_reported')).toEqual([]);
    expect(left()).toEqual(['/admin']);
  });

  it('shows the database’s refusal', async () => {
    await openNotice(COACH, { rpcErrors: { admin_screening_notice_reported: 'That’s before the notice arrived' } });
    await record('Negative notice', 'Record notice and stand down');
    await press('Governing body told');
    expect(screen.getByText('That’s before the notice arrived')).toBeTruthy();
    expect(screen.getByText('Next: tell the governing body')).toBeTruthy();
  });

  it('says "the governing body" when the club hasn’t named one', async () => {
    await openNotice(COACH, { contacts: null });
    await record('Negative notice', 'Record notice and stand down');
    expect(screen.getByText(/^Tell the governing body in writing/)).toBeTruthy();
  });
});

describe('a notice about a member whose page it was opened from', () => {
  it('skips finding them: three steps, with their name on each', async () => {
    await openNotice(COACH);
    step(1, 3, 'What the notice says');
    expect(screen.getByText('Sample coach')).toBeTruthy();
    expect(screen.queryByText('Search members')).toBeNull();
    expect(screen.queryByText('Back')).toBeNull();
  });

  it('an Other notice is only kept: no stand-down, nothing to tell the governing body', async () => {
    await openNotice(COACH);
    await press('Other notice');
    await press('Next');
    await typeInto('Date it arrived', '12/10/2026');
    await typeInto('What the club did', 'Filed the letter');
    await press('Next');
    const effect = screen.getByText('The notice is kept on Sample coach’s record. Nothing else changes.');
    expect(toneOf(effect)).toBe('plain');
    expect(screen.queryByText(/^After this, tell/)).toBeNull();
    expect(screen.queryByText('Record notice and stand down')).toBeNull();
    await press('Record notice');
    expect(rpcsNamed('admin_record_screening_notice')[0][1]).toEqual({
      p_profile_id: 'coach',
      p_kind: 'other',
      p_received_on: '2026-10-12',
      p_action: 'Filed the letter',
    });
    expect(screen.getByText('Notice recorded. It’s kept on their record.')).toBeTruthy();
    expect(screen.queryByText('Next: tell the governing body')).toBeNull();
    await press('Done');
    expect(left()).toEqual(['/admin']);
  });

  it('stands a statistician down, the same as a coach', async () => {
    await openNotice(STATISTICIAN);
    expect(screen.getAllByText(/Stands them down straight away\.$/)).toHaveLength(4);
    await press('Interstate decision');
    await press('Next');
    await typeInto('What the club did', 'Taken off the scoring roster');
    await press('Next');
    expect(screen.getByText(/^Recording this stands Sample statistician down straight away\. Their statistician role stops/)).toBeTruthy();
    await press('Record notice and stand down');
    expect(screen.getByText('Notice recorded. Sample statistician is stood down.')).toBeTruthy();
  });

  it('a guardian holds nothing to stand down: the notice is kept, with a warning', async () => {
    await openNotice(GUARDIAN);
    expect(screen.queryByText(/Stands them down straight away\.$/)).toBeNull();
    await press('Negative notice');
    await press('Next');
    await typeInto('What the club did', 'Told; not volunteering');
    await press('Next');
    expect(
      screen.getByText(
        'Sample guardian holds no role that a stand-down pauses, so nothing else changes. The notice is kept on their record: don’t give them a role that works with children.',
      ),
    ).toBeTruthy();
    await press('Record notice');
    expect(screen.getByText('Notice recorded. It’s kept on their record.')).toBeTruthy();
    // A barring notice is still reported to the governing body.
    expect(screen.getByText('Next: tell the governing body')).toBeTruthy();
  });

  it('someone already stood down stays so', async () => {
    await openNotice(STOOD_DOWN);
    expect(screen.getAllByText(/They’re already stood down\.$/)).toHaveLength(4);
    await press('Negative notice');
    await press('Next');
    await typeInto('What the club did', 'Confirmed removal');
    await press('Next');
    expect(
      screen.getByText(
        'Sample stood-down-coach is already stood down and stays stood down. The notice is kept on their record.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText('Record notice and stand down')).toBeNull();
  });

  it('Back keeps what was chosen and typed', async () => {
    await openNotice(COACH);
    await press('Negative notice');
    await press('Next');
    await typeInto('What the club did', 'Removed the same day');
    await press('Next');
    await press('Back');
    step(2, 3, 'When it arrived');
    expect(fieldFor('What the club did').props.value).toBe('Removed the same day');
    await press('Back');
    step(1, 3, 'What the notice says');
    await press('Next');
    await press('Next');
    step(3, 3, 'Confirm');
    expect(screen.getByText('Negative notice')).toBeTruthy();
  });

  it('shows a refused notice and stays on Confirm', async () => {
    await openNotice(COACH, { rpcErrors: { admin_record_screening_notice: 'Only admins can record a Screening Unit notice' } });
    await record('Negative notice', 'Record notice and stand down');
    expect(screen.getByText('Only admins can record a Screening Unit notice')).toBeTruthy();
    step(3, 3, 'Confirm');
    expect(screen.queryByText(/^Notice recorded/)).toBeNull();
  });

  it('a letter saying their card was issued goes to checking the card, with the letter as how', async () => {
    replace.mockRestore();
    await openNotice(COACH);
    await press('Check their card instead');
    expect(screen).toHavePathname('/admin/wwcc-check');
    expect(screen).toHavePathnameWithParams('/admin/wwcc-check?id=coach&method=unit_letter');
    replace = jest.spyOn(router, 'replace').mockImplementation(() => {});
  });

  it('an admin can’t record one about themselves', async () => {
    await openNotice(p('admin'));
    expect(
      screen.getByText('You can’t record a notice about yourself. Give it to another admin to record.'),
    ).toBeTruthy();
    expect(screen.queryByText('Next')).toBeNull();
  });

  it('says so when the member is gone', async () => {
    await openScreen(
      'admin',
      { 'admin/screening-notice': ScreeningNoticeScreen },
      '/admin/screening-notice?id=nobody',
      {},
      backend(),
    );
    expect(screen.getByText('Member not found. They may have been deleted.')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// With the member's page underneath

describe('from a member’s page', () => {
  it('Record a notice opens the steps for them, and the page loads again once they’re stood down', async () => {
    back.mockRestore();
    replace.mockRestore();
    await openScreen(
      'admin',
      { 'admin/[id]': MemberScreen, 'admin/screening-notice': ScreeningNoticeScreen },
      '/admin/coach',
      { teams: [], guardianships: [], guardian_link_requests: [], stand_downs: [], screening_notices: [] },
      backend(),
    );
    await openFullRecord();
    const loads = () =>
      (supabase.from as jest.Mock).mock.calls.filter(([table]) => table === 'profiles').length;
    await fireEvent.press(screen.getByRole('tab', { name: 'Checks' }));
    await press('Record a notice');
    expect(screen).toHavePathname('/admin/screening-notice');
    step(1, 3, 'What the notice says');
    const before = loads();
    await record('Negative notice', 'Record notice and stand down');
    // Their page underneath reads them again: a stand-down takes their squads and teams away.
    expect(loads()).toBeGreaterThan(before);
    await press('I’ll do this later');
    expect(screen).toHavePathname('/admin/coach');
  });
});
