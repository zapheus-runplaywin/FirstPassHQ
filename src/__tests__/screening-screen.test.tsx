/**
 * Choosing which Working With Children Check rule applies to a member, in
 * steps (src/app/admin/screening.tsx): the choices each kind of member is
 * offered, what each step asks for before it lets the admin on, what the
 * last step sends to the database and in what order, and where the admin
 * goes next. The rules are in src/lib/__tests__/screening-choice.test.ts;
 * who the database lets record an exemption is in
 * supabase/tests/volunteer-exemptions.sql and admins-wwcc.sql.
 */
import { router } from 'expo-router';
import { screen } from 'expo-router/testing-library';

import ScreeningScreen from '@/app/admin/screening';
import { dateFieldText } from '@/components/date-field';
import { supabase } from '@/lib/supabase';
import type { Profile, VolunteerExemption } from '@/lib/types';

import { dateShown, pickDay } from './helpers/dates';
import { adminWrites, press, rpcsNamed, spyOnBack, typeInto } from './helpers/admin-screens';
import {
  morePersonas,
  openScreen,
  personas,
  resetClub,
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

// Today is 18 October 2026. Sample coach has a current card; the others below have none.
const COACH = p('coach');
const NO_CARD: Profile = { ...COACH, wwcc_number: null, wwcc_expires_on: null };
const CHILD: Profile = { ...morePersonas.under18Athlete.profile, full_name: 'Sample Child' };
const COACH_PARENT = morePersonas.coachGuardian.profile;
const COMMITTEE: Profile = { ...p('committee'), wwcc_number: null, wwcc_expires_on: null };
const STATISTICIAN = p('statistician');
const HELPER = p('volunteer');

const PARENT_EXEMPTION: VolunteerExemption = {
  id: 'ex-1',
  profile_id: COACH_PARENT.id,
  basis: 'parent_volunteer',
  child_id: CHILD.id,
  child_name: 'Sample Child',
  set_by_name: 'Sample admin',
  set_at: '2026-09-01T00:00:00Z',
  declared_at: '2026-09-02T00:00:00Z',
  declaration_text: null,
  ended_at: null,
  ended_by_name: null,
  end_note: null,
  valid: true,
  ends_on: null,
  starts_on: null,
  event_name: null,
  organiser: null,
};

/** Opens the steps for `target` as an admin. */
async function openSteps(
  target: Profile,
  {
    children = [] as Profile[],
    people = [] as Profile[],
    exemptions = [] as VolunteerExemption[],
    rpcErrors = {} as BackendOptions['rpcErrors'],
    viewer = 'admin' as PersonaName,
    query = '',
  } = {},
) {
  await openScreen(
    viewer,
    { 'admin/screening': ScreeningScreen },
    `/admin/screening?id=${target.id}${query}`,
    {},
    {
      tableHandlers: {
        profiles: (q) =>
          q.eq('id') === target.id ? [target] : q.eq('id') ? [] : [...children, ...people],
        guardianships: () => children.map((c) => ({ guardian_id: target.id, athlete_id: c.id })),
      },
      rpcs: { admin_volunteer_exemptions: exemptions },
      rpcErrors,
    } satisfies BackendOptions,
  );
}

const step = (n: number, of: number, title: string) => {
  expect(screen.getByText(`Step ${n} of ${of}`)).toBeTruthy();
  expect(screen.getByText(title)).toBeTruthy();
};

const ALL = [
  'Has a card',
  'Has applied for a check',
  'Parent volunteer',
  'Under-18 volunteer',
  'Short-term visitor',
  'National event or tour',
  'Exempt, with a reason',
];
const offered = () => ALL.filter((label) => screen.queryByText(label));
const writeNames = () => adminWrites().map(([name]) => name);

// ---------------------------------------------------------------------------

describe('the choices each kind of member is offered', () => {
  it('offers a coach with a current card a card and the visitor exemptions, each saying what it means', async () => {
    await openSteps(COACH);
    expect(screen.getByText('Sample coach')).toBeTruthy();
    step(1, 2, 'Which rule applies?');
    expect(offered()).toEqual(['Has a card', 'Short-term visitor', 'National event or tour']);
    expect(screen.getByText(/You check the card in four steps\./)).toBeTruthy();
    expect(screen.getByText(/for the two weeks after they arrive\. Once in any 12 months\./)).toBeTruthy();
    expect(screen.getByText(/Being supervised by someone with a check doesn’t count\./)).toBeTruthy();
    // Why a parent isn't offered their exemption yet.
    expect(screen.getByText(/Link them to their child on the Family tab first/)).toBeTruthy();
    expect(screen.queryByText('Back')).toBeNull();
  });

  it('offers a coach with no card an application too', async () => {
    await openSteps(NO_CARD);
    expect(offered()).toEqual([
      'Has a card',
      'Has applied for a check',
      'Short-term visitor',
      'National event or tour',
    ]);
  });

  it('offers a coach who is a parent of a child here the parent volunteer exemption', async () => {
    await openSteps(COACH_PARENT, { children: [CHILD] });
    expect(offered()).toContain('Parent volunteer');
    expect(screen.queryByText(/Link them to their child/)).toBeNull();
  });

  it('offers an under-18 coach the under-18 exemption', async () => {
    await openSteps({ ...CHILD, id: 'young-coach', extra_roles: ['coach'] });
    expect(offered()).toEqual([
      'Has a card',
      'Under-18 volunteer',
      'Short-term visitor',
      'National event or tour',
    ]);
  });

  it('offers a committee member a card, an application or exempt with a reason', async () => {
    await openSteps(COMMITTEE);
    expect(offered()).toEqual(['Has a card', 'Has applied for a check', 'Exempt, with a reason']);
    expect(screen.queryByText(/Link them to their child/)).toBeNull();
  });

  it('never offers exempt with a reason to a committee member who also coaches', async () => {
    await openSteps({ ...COMMITTEE, extra_roles: ['coach'] });
    expect(offered()).not.toContain('Exempt, with a reason');
  });

  it('offers a statistician the visitor exemptions and exempt with a reason', async () => {
    await openSteps(STATISTICIAN);
    expect(offered()).toEqual([
      'Has a card',
      'Has applied for a check',
      'Short-term visitor',
      'National event or tour',
      'Exempt, with a reason',
    ]);
  });

  it('uses the roles the member’s page passed, when they aren’t saved yet', async () => {
    // A guest the admin is making a committee member: the exemption comes before the role is saved.
    await openSteps({ ...p('guest') }, { query: '&roles=committee' });
    expect(offered()).toContain('Exempt, with a reason');
  });

  it('ignores roles it doesn’t know', async () => {
    await openSteps(COMMITTEE, { query: '&roles=wizard' });
    expect(offered()).toEqual(['Has a card', 'Has applied for a check', 'Exempt, with a reason']);
  });
});

describe('going through the steps', () => {
  it('won’t go on without a choice', async () => {
    await openSteps(COACH);
    await press('Next');
    expect(screen.getByText('Choose the one that applies to them.')).toBeTruthy();
    step(1, 2, 'Which rule applies?');
    expect(adminWrites()).toEqual([]);
  });

  it('sends a card straight on to the card check, recording nothing', async () => {
    await openSteps(COACH);
    await press('Has a card');
    await press('Next');
    step(2, 2, 'Confirm');
    expect(
      screen.getByText('They need a current card on their record. Next, check their card: it takes four short steps.'),
    ).toBeTruthy();
    await press('Check their card');
    expect(adminWrites()).toEqual([]);
    expect(replace).toHaveBeenCalledWith({ pathname: '/admin/wwcc-check', params: { id: COACH.id } });
  });

  it('says where an application is recorded, and leaves', async () => {
    await openSteps(NO_CARD);
    await press('Has applied for a check');
    await press('Next');
    expect(screen.getByText(/record it under Check applied for: the receipt and the day they applied/)).toBeTruthy();
    await press('Done');
    expect(adminWrites()).toEqual([]);
    expect(left()).toHaveLength(1);
  });

  it('needs the day a visitor arrived in WA, reads it back, then records it', async () => {
    await openSteps(COACH);
    await press('Short-term visitor');
    await press('Next');
    step(2, 3, 'When they arrived');
    await press('Next');
    expect(screen.getByText('Choose the day they arrived in WA.')).toBeTruthy();
    await pickDay('Day they arrived in WA', '2026-10-10');
    await press('Next');
    step(3, 3, 'Confirm');
    expect(screen.getByText('Short-term visitor')).toBeTruthy();
    expect(screen.getByText('10/10/2026')).toBeTruthy();
    expect(screen.getByText(/Their coach role starts when they do\. It ends by itself after its last day\./)).toBeTruthy();
    // Nothing is recorded until the last button.
    expect(adminWrites()).toEqual([]);
    await press('Record exemption');
    expect(writeNames()).toEqual(['admin_set_volunteer_exemption']);
    expect(rpcsNamed('admin_set_volunteer_exemption')[0][1]).toEqual({
      p_profile_id: 'coach',
      p_basis: 'short_term_visitor',
      p_child_id: null,
      p_starts_on: '2026-10-10',
      p_event_name: null,
      p_organiser: null,
    });
    expect(
      screen.getByText('Exemption recorded. It starts once they accept the declaration in the app.'),
    ).toBeTruthy();
    expect(screen.queryByText('Check their card')).toBeNull();
    await press('Done');
    expect(left()).toHaveLength(1);
  });

  it('goes back a step without losing what was typed', async () => {
    await openSteps(COACH);
    await press('Short-term visitor');
    await press('Next');
    await pickDay('Day they arrived in WA', '2026-10-10');
    await press('Next');
    await press('Back');
    step(2, 3, 'When they arrived');
    expect(dateShown('Day they arrived in WA')).toBe(dateFieldText('2026-10-10'));
  });

  it('needs a national event’s first day, name and organiser, and sends them trimmed', async () => {
    await openSteps(p('manager'));
    await press('National event or tour');
    await press('Next');
    step(2, 3, 'The event or tour');
    await press('Next');
    expect(screen.getByText('Choose the first day of the event or tour.')).toBeTruthy();
    await pickDay('First day of the event or tour', '2026-11-01');
    await press('Next');
    expect(screen.getByText('Enter the event or tour, and the body organising it.')).toBeTruthy();
    await typeInto('Event or tour', ' National championships ');
    await typeInto('Organised by', ' Netball Australia ');
    await press('Next');
    await press('Record exemption');
    expect(rpcsNamed('admin_set_volunteer_exemption')[0][1]).toEqual({
      p_profile_id: 'manager',
      p_basis: 'national_event',
      p_child_id: null,
      p_starts_on: '2026-11-01',
      p_event_name: 'National championships',
      p_organiser: 'Netball Australia',
    });
  });

  it('needs the child a parent volunteers for, then records the exemption for that child', async () => {
    await openSteps(COACH_PARENT, { children: [CHILD] });
    await press('Parent volunteer');
    await press('Next');
    step(2, 3, 'Their child');
    await press('Next');
    expect(screen.getByText('Choose the child they volunteer for.')).toBeTruthy();
    await press('Sample Child');
    await press('Next');
    expect(screen.getByText(/It ends by itself when their child turns 18 or leaves\./)).toBeTruthy();
    await press('Record exemption');
    expect(rpcsNamed('admin_set_volunteer_exemption')[0][1]).toEqual({
      p_profile_id: COACH_PARENT.id,
      p_basis: 'parent_volunteer',
      p_child_id: CHILD.id,
      p_starts_on: null,
      p_event_name: null,
      p_organiser: null,
    });
  });

  it('lets a temporary helper’s child be found by name among the club’s athletes under 18', async () => {
    await openSteps(HELPER, { people: [CHILD, COACH] });
    await press('Parent volunteer');
    await press('Next');
    expect(screen.queryByText('Sample Child')).toBeNull();
    await typeInto('Their child at the club', 'sample ch');
    await press('Sample Child');
    await press('Next');
    expect(screen.getByText(/^They’ll see Read the declaration in their Before you help steps\./)).toBeTruthy();
    await press('Record exemption');
    expect(rpcsNamed('admin_set_volunteer_exemption')[0][1]).toMatchObject({
      p_profile_id: HELPER.id,
      p_basis: 'parent_volunteer',
      p_child_id: CHILD.id,
    });
  });

  it('records an under-18 volunteer with no step of its own', async () => {
    const young: Profile = { ...CHILD, id: 'young-coach', extra_roles: ['coach'] };
    await openSteps(young);
    await press('Under-18 volunteer');
    await press('Next');
    step(2, 2, 'Confirm');
    expect(screen.getByText(/It ends by itself when they turn 18\./)).toBeTruthy();
    await press('Record exemption');
    expect(rpcsNamed('admin_set_volunteer_exemption')[0][1]).toMatchObject({
      p_profile_id: 'young-coach',
      p_basis: 'under_18_volunteer',
      p_child_id: null,
    });
  });

  it('needs a reason, then records it trimmed', async () => {
    await openSteps(COMMITTEE);
    await press('Exempt, with a reason');
    await press('Next');
    step(2, 3, 'Why they’re exempt');
    await press('Next');
    expect(screen.getByText('Write why they don’t need a Working With Children Check.')).toBeTruthy();
    await typeInto('Why they don’t need a check', '  Treasurer only, never at training  ');
    await press('Next');
    expect(screen.getByText('Treasurer only, never at training')).toBeTruthy();
    await press('Record exemption');
    expect(writeNames()).toEqual(['admin_set_wwcc_exemption']);
    expect(rpcsNamed('admin_set_wwcc_exemption')[0][1]).toEqual({
      p_profile_id: 'committee',
      p_reason: 'Treasurer only, never at training',
    });
    expect(screen.getByText('Exemption recorded, with your name and today’s date.')).toBeTruthy();
  });

  it('shows the database’s refusal and stays on the last step', async () => {
    await openSteps(COACH, {
      rpcErrors: { admin_set_volunteer_exemption: 'They used a visitor exemption in the last 12 months' },
    });
    await press('Short-term visitor');
    await press('Next');
    await pickDay('Day they arrived in WA', '2026-10-10');
    await press('Next');
    await press('Record exemption');
    expect(screen.getByText('They used a visitor exemption in the last 12 months')).toBeTruthy();
    step(3, 3, 'Confirm');
    expect(left()).toEqual([]);
  });
});

describe('someone who already has an exemption', () => {
  it('starts on what their record says, and sends nothing when it hasn’t changed', async () => {
    await openSteps(COACH_PARENT, { children: [CHILD], exemptions: [PARENT_EXEMPTION] });
    expect(screen.getByText(/^Now: Parent volunteer for Sample Child\./)).toBeTruthy();
    await press('Next');
    step(2, 3, 'Their child');
    await press('Next');
    expect(screen.getByText('This is what their record already says, so nothing changes.')).toBeTruthy();
    await press('Done');
    expect(adminWrites()).toEqual([]);
    expect(left()).toHaveLength(1);
  });

  it('ends the exemption when a card applies instead, then offers the card check', async () => {
    await openSteps(COACH_PARENT, { children: [CHILD], exemptions: [PARENT_EXEMPTION] });
    await press('Has a card');
    await press('Next');
    expect(screen.getByText(/Their parent volunteer exemption ends\./)).toBeTruthy();
    await press('Record, then check their card');
    expect(writeNames()).toEqual(['admin_end_volunteer_exemption']);
    expect(rpcsNamed('admin_end_volunteer_exemption')[0][1]).toEqual({
      p_profile_id: COACH_PARENT.id,
      p_note: 'Changed to a Working With Children Check',
    });
    expect(
      screen.getByText('Recorded: they need a card. Check it now, or later from their Checks tab.'),
    ).toBeTruthy();
    await press('Check their card');
    expect(replace).toHaveBeenCalledWith({ pathname: '/admin/wwcc-check', params: { id: COACH_PARENT.id } });
  });

  it('ignores someone else’s exemption and an ended one', async () => {
    await openSteps(COACH, {
      exemptions: [
        { ...PARENT_EXEMPTION, profile_id: 'someone-else' },
        { ...PARENT_EXEMPTION, profile_id: COACH.id, ended_at: '2026-01-15T00:00:00Z' },
      ],
    });
    expect(screen.queryByText(/^Now:/)).toBeNull();
  });

  it('clears a reason when a card applies instead', async () => {
    const exempted: Profile = { ...COMMITTEE, wwcc_exempt_reason: 'Treasurer only' };
    await openSteps(exempted);
    expect(screen.getByText(/^Now: exempt, with a reason \(Treasurer only\)\./)).toBeTruthy();
    await press('Has a card');
    await press('Next');
    expect(screen.getByText(/Their exemption with a reason ends\./)).toBeTruthy();
    await press('Record, then check their card');
    expect(rpcsNamed('admin_set_wwcc_exemption')[0][1]).toEqual({ p_profile_id: 'committee', p_reason: '' });
  });

  it('clears a statistician’s reason before recording a visitor exemption, and stops if that is refused', async () => {
    const exempted: Profile = { ...STATISTICIAN, wwcc_exempt_reason: 'Opens games only' };
    await openSteps(exempted);
    await press('Short-term visitor');
    await press('Next');
    await pickDay('Day they arrived in WA', '2026-10-10');
    await press('Next');
    await press('Record exemption');
    expect(writeNames()).toEqual(['admin_set_wwcc_exemption', 'admin_set_volunteer_exemption']);
  });

  it('stops at the first refusal', async () => {
    const exempted: Profile = { ...STATISTICIAN, wwcc_exempt_reason: 'Opens games only' };
    await openSteps(exempted, { rpcErrors: { admin_set_wwcc_exemption: 'Only admins can exempt members from the check' } });
    await press('Short-term visitor');
    await press('Next');
    await pickDay('Day they arrived in WA', '2026-10-10');
    await press('Next');
    await press('Record exemption');
    expect(screen.getByText('Only admins can exempt members from the check')).toBeTruthy();
    expect(writeNames()).toEqual(['admin_set_wwcc_exemption']);
  });
});

describe('who can’t use the steps', () => {
  it('tells an admin nobody chooses their own', async () => {
    await openSteps(p('admin'));
    expect(screen.getByText('Nobody chooses their own. Another admin records how you’re screened.')).toBeTruthy();
    expect(screen.queryByText('Which rule applies?')).toBeNull();
    expect(screen.queryByText('Next')).toBeNull();
  });

  it('says so when the member isn’t found', async () => {
    await openScreen('admin', { 'admin/screening': ScreeningScreen }, '/admin/screening?id=nobody', {}, {
      tableHandlers: { profiles: () => [], guardianships: () => [] },
      rpcs: { admin_volunteer_exemptions: [] },
    });
    expect(screen.getByText('Member not found. They may have been deleted.')).toBeTruthy();
  });
});
