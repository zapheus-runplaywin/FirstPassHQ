/**
 * Checking a member's Working With Children Check in steps
 * (src/app/admin/wwcc-check.tsx): what each step asks for before it lets the
 * admin on, what the last step sends to the database and in what order, a
 * card the member sent in (accepted or sent back), saving a card to check
 * later, and that a member's page open underneath shows what was recorded
 * without loading again. The rules each step checks are in
 * src/lib/__tests__/wwcc-check.test.ts; who the database lets record a card
 * is in supabase/tests/wwcc-records.sql and wwcc-self-submit.sql.
 */
import { router } from 'expo-router';
import { fireEvent, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import MemberScreen from '@/app/admin/[id]';
import WwccCheckScreen from '@/app/admin/wwcc-check';
import { localDay } from '@/lib/reports';
import { supabase } from '@/lib/supabase';
import type { Profile, WwccSubmission } from '@/lib/types';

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
// steps were opened from a link with nothing behind them, as here.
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

// Today is 18 October 2026. Sample coach's card on record is 1234567A, to 30/06/2029.
const COACH = p('coach');
const NO_CARD: Profile = { ...COACH, wwcc_number: null, wwcc_expires_on: null };
const LAPSED = p('coachExpiredCheck');

const sent = (extra: Partial<WwccSubmission> = {}): WwccSubmission => ({
  id: 'sub-1',
  profile_id: LAPSED.id,
  member_name: LAPSED.full_name ?? '',
  card_number: 'WWC7654321',
  expires_on: '2029-10-01',
  card_name: 'Sam Lapsed',
  submitted_at: '2026-10-17T00:00:00Z',
  ...extra,
});

function backend(target: Profile, submissions: WwccSubmission[], rpcErrors: BackendOptions['rpcErrors'] = {}) {
  return {
    tableHandlers: {
      profiles: (q) => (q.eq('id') === target.id ? [target] : q.eq('id') ? [] : [p('admin')]),
    },
    rpcs: {
      admin_wwcc_submissions: submissions,
      admin_volunteer_exemptions: [],
      admin_date_of_birth_record: null,
      admin_no_app_child_requests: [],
    },
    rpcErrors,
  } satisfies BackendOptions;
}

/** Opens the steps for `target` as an admin. */
async function openCheck(
  target: Profile,
  {
    submissions = [] as WwccSubmission[],
    rpcErrors = {} as BackendOptions['rpcErrors'],
    viewer = 'admin' as PersonaName,
    query = '',
  } = {},
) {
  await openScreen(
    viewer,
    { 'admin/wwcc-check': WwccCheckScreen },
    `/admin/wwcc-check?id=${target.id}${query}`,
    {},
    backend(target, submissions, rpcErrors),
  );
}

const step = (n: number, title: string) => {
  expect(screen.getByText(`Step ${n} of 4`)).toBeTruthy();
  expect(screen.getByText(title)).toBeTruthy();
};

const writeNames = () => adminWrites().map(([name]) => name);

/** Goes from the first step to Confirm for a card typed by the admin. */
async function toConfirm({ number = 'wwc7654321', expires = '01/10/2029', registered = 'Registered' } = {}) {
  await typeInto('Card number', number);
  await typeInto('Expires', expires);
  await press('Next');
  await press('Card sighted');
  await press('Next');
  await press(registered);
  await press('Next');
}

// ---------------------------------------------------------------------------

describe('a new member with no card', () => {
  it('starts at the card, and won’t go on without a number and a real expiry', async () => {
    await openCheck(NO_CARD);
    expect(screen.getByText('Sample coach')).toBeTruthy();
    step(1, 'The card');
    expect(
      screen.getByText('Ask them for their card, or a photo of it, and enter it as it’s printed.'),
    ).toBeTruthy();
    expect(screen.queryByText('Back')).toBeNull();

    await press('Next');
    expect(screen.getByText('Enter the card number.')).toBeTruthy();
    await typeInto('Card number', 'wwc7654321');
    await press('Next');
    expect(screen.getByText('Enter the expiry date on the card as DD/MM/YYYY.')).toBeTruthy();
    await typeInto('Expires', '31/02/2029');
    await press('Next');
    expect(screen.getByText('Enter the expiry date on the card as DD/MM/YYYY.')).toBeTruthy();
    step(1, 'The card');
    expect(adminWrites()).toEqual([]);
  });

  it.each([
    ['an expired card', '17/10/2026', 'That card expired on 17/10/2026. Ask them for their renewed card.'],
    [
      'a card that runs out more than three years from today',
      '19/10/2029',
      'A Working With Children Check lasts three years. Check the expiry date on the card.',
    ],
  ])('refuses %s at the first step', async (_label, expires, message) => {
    await openCheck(NO_CARD);
    await typeInto('Card number', 'WWC1');
    await typeInto('Expires', expires);
    await press('Next');
    expect(screen.getByText(message)).toBeTruthy();
    step(1, 'The card');
  });

  it('starts from the card number they gave when they asked to join', async () => {
    await openCheck({ ...NO_CARD, declared_wwcc_number: 'WWC555' });
    expect(fieldFor('Card number').props.value).toBe('WWC555');
    expect(
      screen.getByText(
        'They gave this card number when they asked to join. Ask for the card, or a photo of it, and enter it as it’s printed.',
      ),
    ).toBeTruthy();
  });

  it('asks how the card was checked and the name on it, then whether it is registered', async () => {
    await openCheck(NO_CARD);
    await typeInto('Card number', 'wwc7654321');
    await typeInto('Expires', '01/10/2029');
    await press('Next');

    step(2, 'Check it');
    // The name on the card starts as their name.
    expect(fieldFor('Name on the card').props.value).toBe('Sample coach');
    expect(screen.getByText('Checked online')).toBeTruthy();
    expect(screen.getByText('Card sighted')).toBeTruthy();
    expect(screen.getByText('Screening Unit letter')).toBeTruthy();
    await press('Next');
    expect(screen.getByText('Choose how you checked the card.')).toBeTruthy();
    await press('Checked online');
    await typeInto('Name on the card', ' ');
    await press('Next');
    expect(screen.getByText('Enter the name as it appears on the card.')).toBeTruthy();
    await typeInto('Name on the card', 'Sam A Coach');
    await press('Next');

    step(3, 'Register them with the Screening Unit');
    // The Screening Unit is who they're registered with; the club or its association does it.
    expect(
      screen.getByText(
        /the state government department that\s+issues the checks, that .* does child-related work connected with Sample Club\./,
      ),
    ).toBeTruthy();
    expect(screen.getByText(/signed in as the club or as its association: either is fine/)).toBeTruthy();
    expect(
      screen.getByText(/registering them with the Screening Unit, not with the club or the\s+association/),
    ).toBeTruthy();
    await press('Next');
    expect(screen.getByText('Choose whether they’re registered with the Screening Unit.')).toBeTruthy();
    await press('Not yet');
    await press('Next');

    step(4, 'Confirm');
    expect(screen.getByText('WWC7654321')).toBeTruthy();
    expect(screen.getByText('01/10/2029')).toBeTruthy();
    expect(screen.getByText('Sam A Coach')).toBeTruthy();
    expect(screen.getByText('Checked online')).toBeTruthy();
    expect(screen.getByText('Not yet')).toBeTruthy();
    // Nothing is recorded until the last step.
    expect(adminWrites()).toEqual([]);
  });

  it('records the card, then the check, and says what is still to do when it isn’t registered', async () => {
    await openCheck(NO_CARD);
    await toConfirm({ registered: 'Not yet' });
    await press('Record check');
    expect(adminWrites()).toEqual([
      [
        'admin_set_member_details',
        {
          p_profile_id: 'coach',
          // Their date of birth is left as it is.
          p_date_of_birth: '1990-05-05',
          p_wwcc_number: 'WWC7654321',
          p_wwcc_expires_on: '2029-10-01',
        },
      ],
      [
        'admin_validate_wwcc',
        { p_profile_id: 'coach', p_card_name: 'Sample coach', p_method: 'card_sighted', p_unit_linked: false },
      ],
    ]);
    const done = screen.getByText(
      'Check recorded. Still to do: register them with the Screening Unit, under Sample Club or its association. It stays on your to-do list until then.',
    );
    expect(toneOf(done)).toBe('attention');
    expect(screen.queryByText(/^Step /)).toBeNull();
    await press('Done');
    expect(left()).toEqual(['/admin']);
  });

  it('records a registered card as done', async () => {
    await openCheck(NO_CARD);
    await toConfirm();
    await press('Record check');
    expect(rpcsNamed('admin_validate_wwcc')[0][1]).toMatchObject({ p_unit_linked: true });
    const done = screen.getByText('Check recorded. Check the card again within a year, and when it’s renewed.');
    expect(toneOf(done)).toBe('done');
  });

  it('Back keeps what was typed at every step', async () => {
    await openCheck(NO_CARD);
    await toConfirm();
    await press('Back');
    step(3, 'Register them with the Screening Unit');
    await press('Back');
    step(2, 'Check it');
    await typeInto('Name on the card', 'Sam Coach');
    await press('Back');
    step(1, 'The card');
    expect(fieldFor('Card number').props.value).toBe('wwc7654321');
    expect(fieldFor('Expires').props.value).toBe('01/10/2029');
    await press('Next');
    expect(fieldFor('Name on the card').props.value).toBe('Sam Coach');
    await press('Next');
    await press('Next');
    step(4, 'Confirm');
    expect(screen.getByText('Yes')).toBeTruthy();
  });

  it('stops at the card when the database refuses it, and stays on Confirm', async () => {
    await openCheck(NO_CARD, { rpcErrors: { admin_set_member_details: 'Only admins can change members' } });
    await toConfirm();
    await press('Record check');
    expect(screen.getByText('Only admins can change members')).toBeTruthy();
    expect(writeNames()).toEqual(['admin_set_member_details']);
    step(4, 'Confirm');
  });

  it('shows a refused check and stays on Confirm', async () => {
    await openCheck(NO_CARD, { rpcErrors: { admin_validate_wwcc: 'Ask another admin to validate your card' } });
    await toConfirm();
    await press('Record check');
    expect(screen.getByText('Ask another admin to validate your card')).toBeTruthy();
    step(4, 'Confirm');
    expect(left()).toEqual([]);
  });

  it('opens the Screening Unit’s online services from the check and register steps', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await openCheck(NO_CARD);
    await typeInto('Card number', 'WWC1');
    await typeInto('Expires', '01/10/2029');
    await press('Next');
    await press('Open the Screening Unit’s online services');
    await press('Card sighted');
    await press('Next');
    await press('Open the Screening Unit’s online services');
    expect(open.mock.calls).toEqual([
      ['https://workingwithchildren.wa.gov.au/online-services'],
      ['https://workingwithchildren.wa.gov.au/online-services'],
    ]);
    open.mockRestore();
  });
});

describe('saving a card to check later', () => {
  it('saves only the card, and says it still needs checking', async () => {
    await openCheck(NO_CARD);
    await typeInto('Card number', 'wwc7654321');
    await typeInto('Expires', '01/10/2029');
    await press('Next');
    await press('Save the card, check it later');
    expect(writeNames()).toEqual(['admin_set_member_details']);
    const done = screen.getByText(
      'Card saved, not checked yet. It stays on your to-do list until you’ve checked it.',
    );
    expect(toneOf(done)).toBe('attention');
  });

  it('shows the database’s refusal', async () => {
    await openCheck(NO_CARD, { rpcErrors: { admin_set_member_details: 'Refused by the database' } });
    await typeInto('Card number', 'wwc7654321');
    await typeInto('Expires', '01/10/2029');
    await press('Next');
    await press('Save the card, check it later');
    expect(screen.getByText('Refused by the database')).toBeTruthy();
    step(2, 'Check it');
  });

  it('isn’t offered for the card already on record, which has nothing to save', async () => {
    await openCheck(COACH);
    await press('Next');
    step(2, 'Check it');
    expect(screen.queryByText('Save the card, check it later')).toBeNull();
  });
});

describe('checking the card on record again', () => {
  it('starts from that card, and records only the check', async () => {
    await openCheck(COACH);
    expect(fieldFor('Card number').props.value).toBe('1234567A');
    expect(fieldFor('Expires').props.value).toBe('30/06/2029');
    expect(
      screen.getByText(
        'This is the card on their record. If it has been renewed, change the number and expiry to the new card’s.',
      ),
    ).toBeTruthy();
    await press('Next');
    await press('Checked online');
    await press('Next');
    await press('Registered');
    await press('Next');
    await press('Record check');
    expect(adminWrites()).toEqual([
      [
        'admin_validate_wwcc',
        { p_profile_id: 'coach', p_card_name: 'Sample coach', p_method: 'online', p_unit_linked: true },
      ],
    ]);
  });

  it('starts with the name last recorded and the card still registered', async () => {
    await openCheck({
      ...COACH,
      wwcc_card_name: 'Sam A Coach',
      wwcc_validated_at: '2025-06-01T00:00:00Z',
      wwcc_unit_linked_at: '2025-06-02T00:00:00Z',
    });
    await press('Next');
    expect(fieldFor('Name on the card').props.value).toBe('Sam A Coach');
    await press('Card sighted');
    await press('Next');
    // Already registered, so there's nothing to choose.
    await press('Next');
    step(4, 'Confirm');
    expect(screen.getByText('Yes')).toBeTruthy();
  });

  it('a renewed card is saved first, as a new card', async () => {
    await openCheck(COACH);
    await toConfirm({ number: '7654321b', expires: '18/10/2029' });
    await press('Record check');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_validate_wwcc']);
    expect(adminWrites()[0][1]).toMatchObject({ p_wwcc_number: '7654321B', p_wwcc_expires_on: '2029-10-18' });
  });

  it('keeps a card recorded earlier with a longer expiry, as long as it isn’t changed', async () => {
    await openCheck({ ...COACH, wwcc_expires_on: '2030-03-01' });
    await press('Next');
    step(2, 'Check it');
  });

  it('asks for the renewed card when the one on record has expired', async () => {
    await openCheck(LAPSED);
    expect(
      screen.getByText(
        'Working With Children Check expired 01/01/2025. Enter the number and expiry of their renewed card.',
      ),
    ).toBeTruthy();
    await press('Next');
    expect(screen.getByText('That card expired on 01/01/2025. Ask them for their renewed card.')).toBeTruthy();
  });
});

describe('a card the member sent in', () => {
  it('shows what they sent, which can’t be changed here', async () => {
    await openCheck(LAPSED, { submissions: [sent()] });
    step(1, 'The card');
    expect(
      screen.getByText(new RegExp(`^They sent this card in on ${localDay('2026-10-17T00:00:00Z')}\\.`)),
    ).toBeTruthy();
    expect(screen.getByText('WWC7654321')).toBeTruthy();
    expect(screen.getByText('01/10/2029')).toBeTruthy();
    expect(screen.getByText('Sam Lapsed')).toBeTruthy();
    expect(screen.queryByPlaceholderText('As on the card')).toBeNull();
    expect(screen.queryByPlaceholderText('DD/MM/YYYY')).toBeNull();
  });

  it('accepting it records the card and the check together, with the name corrected', async () => {
    await openCheck(LAPSED, { submissions: [sent()] });
    await press('Next');
    expect(fieldFor('Name on the card').props.value).toBe('Sam Lapsed');
    expect(screen.queryByText('Save the card, check it later')).toBeNull();
    await typeInto('Name on the card', 'Sam A Lapsed');
    await press('Checked online');
    await press('Next');
    await press('Registered');
    await press('Next');
    expect(screen.getByText(/^Recording this accepts the card they sent in/)).toBeTruthy();
    await press('Record check');
    expect(adminWrites()).toEqual([
      [
        'admin_accept_wwcc_submission',
        { p_submission_id: 'sub-1', p_card_name: 'Sam A Lapsed', p_method: 'online', p_unit_linked: true },
      ],
    ]);
    expect(
      toneOf(screen.getByText('Card accepted and check recorded. Their roles that needed it start again now.')),
    ).toBe('done');
  });

  it('shows the database’s refusal', async () => {
    await openCheck(LAPSED, {
      submissions: [sent()],
      rpcErrors: { admin_accept_wwcc_submission: 'That card has expired. Send it back and ask for the new one' },
    });
    await press('Next');
    await press('Card sighted');
    await press('Next');
    await press('Not yet');
    await press('Next');
    await press('Record check');
    expect(screen.getByText('That card has expired. Send it back and ask for the new one')).toBeTruthy();
    step(4, 'Confirm');
  });

  it('sends it back with a note, from the first step or the second', async () => {
    await openCheck(LAPSED, { submissions: [sent()] });
    await press('Next');
    await press('Something’s wrong: send it back');
    expect(screen.getByText('Send the card back')).toBeTruthy();
    expect(screen.queryByText(/^Step /)).toBeNull();
    await typeInto('What they need to fix', 'The Unit shows a different expiry');
    await press('Send it back');
    expect(adminWrites()).toEqual([
      ['admin_return_wwcc_submission', { p_submission_id: 'sub-1', p_note: 'The Unit shows a different expiry' }],
    ]);
    expect(screen.getByText('Sent back. They’ll see your note and a to-do to send it again.')).toBeTruthy();
    await press('Done');
    expect(left()).toEqual(['/admin']);
  });

  it('needs the note the member reads, as the database says', async () => {
    await openCheck(LAPSED, {
      submissions: [sent()],
      rpcErrors: { admin_return_wwcc_submission: 'Say what they need to fix' },
    });
    await press('Something’s wrong: send it back');
    await press('Send it back');
    expect(screen.getByText('Say what they need to fix')).toBeTruthy();
  });

  it('cancelling a send-back goes back to the step it came from', async () => {
    await openCheck(LAPSED, { submissions: [sent()] });
    await press('Something’s wrong: send it back');
    await press('Cancel');
    step(1, 'The card');
    expect(adminWrites()).toEqual([]);
  });

  it('refuses a card they sent that has already expired, to send back', async () => {
    await openCheck(LAPSED, { submissions: [sent({ expires_on: '2026-10-01' })] });
    await press('Next');
    expect(screen.getByText('That card expired on 01/10/2026. Ask them for their renewed card.')).toBeTruthy();
    expect(screen.getByText('Something’s wrong: send it back')).toBeTruthy();
  });
});

describe('who can’t use the steps', () => {
  it('an admin can’t check their own card', async () => {
    await openCheck(p('admin'));
    expect(
      screen.getByText('Nobody checks their own card. Send yours in from Today, and another admin checks it.'),
    ).toBeTruthy();
    expect(screen.queryByText(/^Step /)).toBeNull();
    expect(screen.queryByText('Next')).toBeNull();
    await press('Back');
    expect(left()).toEqual(['/admin']);
  });

  it('says so when the member is gone', async () => {
    await openScreen(
      'admin',
      { 'admin/wwcc-check': WwccCheckScreen },
      '/admin/wwcc-check?id=nobody',
      {},
      backend(COACH, []),
    );
    expect(screen.getByText('Member not found. They may have been deleted.')).toBeTruthy();
    expect(screen.queryByText('Next')).toBeNull();
  });
});

describe('opened from a Screening Unit letter', () => {
  it('starts with the letter as how the card was checked', async () => {
    await openCheck(NO_CARD, { query: '&method=unit_letter' });
    await typeInto('Card number', 'WWC1');
    await typeInto('Expires', '01/10/2029');
    await press('Next');
    await press('Next');
    step(3, 'Register them with the Screening Unit');
  });

  it('ignores a way of checking that doesn’t exist', async () => {
    await openCheck(NO_CARD, { query: '&method=trust_me' });
    await typeInto('Card number', 'WWC1');
    await typeInto('Expires', '01/10/2029');
    await press('Next');
    await press('Next');
    expect(screen.getByText('Choose how you checked the card.')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// With the member's page underneath

describe('from a member’s page', () => {
  async function openMember(target: Profile, submissions: WwccSubmission[] = []) {
    // The real way back, to the page underneath.
    back.mockRestore();
    replace.mockRestore();
    await openScreen(
      'admin',
      { 'admin/[id]': MemberScreen, 'admin/wwcc-check': WwccCheckScreen },
      `/admin/${target.id}`,
      { teams: [], guardianships: [], guardian_link_requests: [], stand_downs: [], screening_notices: [] },
      backend(target, submissions),
    );
    await openFullRecord();
  }

  it('the button opens the steps, and the page shows the check when they’re done', async () => {
    await openMember(COACH);
    await fireEvent.press(screen.getByRole('tab', { name: 'Checks' }));
    expect(screen.getByText('Check not validated. Not registered with the Screening Unit.')).toBeTruthy();
    await press('Check their card again');
    expect(screen).toHavePathname('/admin/wwcc-check');
    step(1, 'The card');
    await toConfirm({ number: '7654321b', expires: '18/10/2029' });
    await press('Record check');
    await press('Done');

    expect(screen).toHavePathname('/admin/coach');
    // The new card and who checked it, without the page loading again.
    expect(screen.getByText('7654321B')).toBeTruthy();
    expect(screen.getByText('18/10/2029')).toBeTruthy();
    expect(
      screen.getByText(new RegExp(`^Card sighted on ${localDay(new Date().toISOString())} by Sample admin\\.`)),
    ).toBeTruthy();
    expect(screen.queryByText('Check not validated. Not registered with the Screening Unit.')).toBeNull();

    // Saving the page afterwards sends the new card, not the one it first loaded.
    (supabase.rpc as jest.Mock).mockClear();
    back = spyOnBack();
    await fireEvent.press(screen.getByText('Save changes'));
    expect(rpcsNamed('admin_set_member_details')[0][1]).toMatchObject({
      p_wwcc_number: '7654321B',
      p_wwcc_expires_on: '2029-10-18',
    });
  });

  it('a card saved to check later shows as not validated', async () => {
    await openMember({
      ...COACH,
      wwcc_validated_at: '2026-06-01T00:00:00Z',
      wwcc_validated_by: 'admin',
      wwcc_validation_method: 'online',
      wwcc_unit_linked_at: '2026-06-01T00:00:00Z',
    });
    await fireEvent.press(screen.getByRole('tab', { name: 'Checks' }));
    expect(screen.queryByText(/Check not validated/)).toBeNull();
    await press('Check their card again');
    await typeInto('Card number', '7654321B');
    await typeInto('Expires', '18/10/2029');
    await press('Next');
    await press('Save the card, check it later');
    await press('Done');
    expect(screen.getByText('7654321B')).toBeTruthy();
    expect(screen.getByText('Check not validated. Not registered with the Screening Unit.')).toBeTruthy();
  });
});
