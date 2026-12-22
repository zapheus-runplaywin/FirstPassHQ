/**
 * Administration > Safeguarding (src/app/admin/safeguarding.tsx), Code of
 * conduct (admin/conduct.tsx) and the Administration screen's members tile
 * and refresh (administration.tsx), as an admin uses them.
 *
 * The rules (section 10 of the user guide, "Safeguarding contacts"): the
 * Child Safety Officer and Complaints Manager are approved adults, not stood
 * down, with a current check or an exemption that applies; the WWC
 * Registration Officer is such an admin or committee member. The committee
 * checks date can be brought forward but never pushed back. Each setting goes
 * to its own database function, in order, stopping at the first refusal.
 */
import { router } from 'expo-router';
import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import AdministrationScreen from '@/app/administration';
import ConductStatusScreen from '@/app/admin/conduct';
import SafeguardingScreen, { SAVE_CONTACTS, SWITCH_SAVED } from '@/app/admin/safeguarding';
import { dateFieldText } from '@/components/date-field';
import { SAVES_AS_YOU_GO } from '@/lib/feature-settings';
import { formatDateString } from '@/lib/injuries';
import type { ConductStatus } from '@/lib/conduct';
import { supabase } from '@/lib/supabase';
import type { Profile, VolunteerExemption } from '@/lib/types';

import { dateField, dateShown, openCalendarAt, pickDay, quickPick } from './helpers/dates';
import { openScreen, personas, pressWithoutWaiting, refreshControl, resetClub, settle } from './helpers/harness';
import { choice, fieldGroup, flip, input, isOn, isSelected, openSettingRows, pickPerson, type } from './helpers/settings-forms';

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

// Each test settles a whole screen several times; leave room on a busy machine.
jest.setTimeout(30000);

const rpc = () => supabase.rpc as jest.Mock;
const rpcNames = () => (rpc().mock.calls as [string][]).map(([n]) => n);
const callsTo = (name: string) =>
  (rpc().mock.calls as [string, Record<string, unknown>][])
    .filter(([n]) => n === name)
    .map(([, args]) => args);

beforeEach(() => {
  resetClub();
  rpc().mockClear();
});

// ---------------------------------------------------------------------------
// Safeguarding

const p = (name: keyof typeof personas) => personas[name].profile!;
const person = (id: string, extra: Partial<Profile>): Profile => ({ ...p('guest'), id, email: `${id}@example.test`, ...extra });

/** Everyone approved, as the database returns them. */
const ADMIN = p('admin');
const COMMITTEE = p('committee');
const COACH = p('coach');
const EXPIRING = person('expiring', { full_name: 'Sample expiring', role: 'committee', wwcc_number: '9', wwcc_expires_on: '2026-11-01' });
const EXEMPT = person('exempt', { full_name: 'Sample exempt', role: 'manager' });
// A guest with a current check can hold a post (21 November 2026).
const CHECKED_GUEST = person('checked-guest', { full_name: 'Sample checked guest', wwcc_number: '7', wwcc_expires_on: '2029-01-01' });
const PEOPLE: Profile[] = [
  ADMIN,
  COMMITTEE,
  COACH,
  EXPIRING,
  EXEMPT,
  CHECKED_GUEST,
  // Not eligible: a guest with no check, and a temporary helper even with one.
  person('plain-guest', { full_name: 'Sample unchecked guest' }),
  person('helper', { full_name: 'Sample checked helper', role: 'volunteer', wwcc_number: '8', wwcc_expires_on: '2029-01-01' }),
  // Not eligible: no check, under 18, stood down, expired, ended or invalid exemption.
  p('athlete'),
  { ...p('minorAthlete'), wwcc_number: '5', wwcc_expires_on: '2029-01-01' },
  p('stoodDownCoach'),
  p('coachExpiredCheck'),
  person('ended', { full_name: 'Sample ended exemption', role: 'committee' }),
  person('invalid', { full_name: 'Sample invalid exemption', role: 'manager' }),
];

function exemption(profile_id: string, extra: Partial<VolunteerExemption> = {}): VolunteerExemption {
  return {
    id: `ex-${profile_id}`,
    profile_id,
    basis: 'parent_volunteer',
    child_id: null,
    child_name: null,
    set_by_name: 'Sample admin',
    set_at: '2026-09-01T00:00:00Z',
    declared_at: null,
    declaration_text: null,
    ended_at: null,
    ended_by_name: null,
    end_note: null,
    valid: true,
    ends_on: null,
    starts_on: null,
    ...extra,
  } as VolunteerExemption;
}

const EXEMPTIONS = [
  exemption('exempt'),
  exemption('ended', { ended_at: '2026-10-01T00:00:00Z' }),
  exemption('invalid', { valid: false }),
];

const SAVED_CONTACTS = {
  child_safety_officer_id: 'committee',
  child_safety_officer_name: 'Sample committee',
  complaints_manager_id: 'admin',
  complaints_manager_name: 'Sample admin',
  governing_body_name: 'Netball WA',
  governing_body_phone: '08 9000 0000',
  governing_body_url: 'https://netballwa.example/complaints',
  policy_url: 'https://club.example/safeguarding',
};

const SAVED_WWC = { officer_id: 'admin', officer_name: 'Sample admin' };

/**
 * Who holds each post, as `admin_safeguarding_posts` lists them, from a test's
 * saved contacts and WWC Registration Officer (null for nobody).
 */
function postsFrom(contacts: typeof SAVED_CONTACTS | null, wwc: typeof SAVED_WWC | null) {
  const holder = (post: string, id: string | null | undefined, name: string | null | undefined) =>
    id && name ? [{ post, profile_id: id, name, can_act: true }] : [];
  return [
    ...holder('child_safety_officer', contacts?.child_safety_officer_id, contacts?.child_safety_officer_name),
    ...holder('complaints_manager', contacts?.complaints_manager_id, contacts?.complaints_manager_name),
    ...holder('wwc_officer', wwc?.officer_id, wwc?.officer_name),
  ];
}

const SAVED_POLICIES = {
  privacy_policy_url: 'https://club.example/privacy',
  safeguarding_policy_url: null,
  code_of_conduct_url: 'https://club.example/conduct',
  policy_version: '2026-1',
};

function Placeholder() {
  return null;
}

/** Opens Safeguarding from Administration, so saving can go back to it. */
async function openSafeguarding(
  rpcs: Record<string, unknown> = {},
  rpcErrors: Record<string, string> = {},
  people: Profile[] = PEOPLE,
) {
  await openScreen(
    'admin',
    { administration: Placeholder, 'admin/safeguarding': SafeguardingScreen },
    '/administration',
    {},
    {
      tableHandlers: { profiles: (q) => (q.eq('status') === 'approved' ? people : undefined) },
      rpcs: {
        admin_safeguarding_posts: 'admin_safeguarding_posts' in rpcs ? rpcs.admin_safeguarding_posts : postsFrom(
          'safeguarding_contacts' in rpcs ? (rpcs.safeguarding_contacts as typeof SAVED_CONTACTS | null) : SAVED_CONTACTS,
          'admin_wwc_officer' in rpcs ? (rpcs.admin_wwc_officer as typeof SAVED_WWC | null) : SAVED_WWC,
        ),
        safeguarding_contacts: SAVED_CONTACTS,
        admin_volunteer_exemptions: EXEMPTIONS,
        safeguarding_photo_setting: false,
        club_policies: SAVED_POLICIES,
        conduct_each_season_setting: true,
        committee_checks_from: null,
        injury_rules: { physio_only_endorsement: false, concussion_min_days: 21 },
        ...rpcs,
      },
      rpcErrors,
    },
  );
  await act(() => router.push('/admin/safeguarding'));
  await settle();
  expect(screen).toHavePathname('/admin/safeguarding');
  // Each setting is a row; a tap opens its choices.
  await openSettingRows();
}

async function saveSafeguarding() {
  await fireEvent.press(screen.getByText(SAVE_CONTACTS));
  await settle();
}

/** Flips a switch under Settings and waits for it to save. */
async function flipAndSave(label: string, on: boolean) {
  await flip(label, on);
  await settle();
}

/** Picks a chip under Settings and waits for it to save. */
async function pick(text: string) {
  await fireEvent.press(choice(text));
  await settle();
}

const switchDisabled = (label: string) => screen.getByLabelText(label).props.disabled === true;
const settingSaves = () => rpcNames().filter((n) => n.startsWith('admin_set_'));

/** The names a picker offers when searched for "Sample". */
async function offered(picker: string) {
  await type(picker, 'Sample');
  const group = fieldGroup(picker);
  return within(group)
    .getAllByRole('button')
    .map((b) => within(b).queryByText(/^\+ Sample/)?.props.children as string | undefined)
    .filter((t): t is string => !!t)
    .map((t) => t.replace(/^\+ /, ''))
    .sort();
}

describe('Safeguarding settings', () => {
  it('starts from the saved contacts, governing body, policies and switches', async () => {
    await openSafeguarding({ safeguarding_photo_setting: true });
    expect(within(fieldGroup('Child Safety Officer')).getByText('Sample committee  ✕')).toBeTruthy();
    expect(within(fieldGroup('Complaints Manager')).getByText('Sample admin  ✕')).toBeTruthy();
    expect(within(fieldGroup('WWC Registration Officer')).getByText('Sample admin  ✕')).toBeTruthy();
    expect(input('Name').props.value).toBe('Netball WA');
    // Saved as "08 9000 0000"; shown spaced the Australian way (25 November 2026).
    expect(input('Phone or hotline').props.value).toBe('(08) 9000 0000');
    expect(input('Complaints form link').props.value).toBe('https://netballwa.example/complaints');
    expect(input('Child safeguarding policy (link)').props.value).toBe('https://club.example/safeguarding');
    expect(input('Privacy policy (link)').props.value).toBe('https://club.example/privacy');
    expect(input('Code of conduct (link)').props.value).toBe('https://club.example/conduct');
    expect(input('Policy version').props.value).toBe('2026-1');
    expect(isOn('Ask every member to accept the code of conduct once a season')).toBe(true);
    expect(isOn('Allow photos of under 18s’ injuries')).toBe(true);
  });

  it('starts empty, with policy version 1 and both switches off, for a club that has set nothing', async () => {
    await openSafeguarding({
      safeguarding_contacts: null,
      club_policies: null,
      admin_wwc_officer: null,
      conduct_each_season_setting: null,
      safeguarding_photo_setting: null,
    });
    expect(screen.getAllByText('Nobody chosen.')).toHaveLength(3);
    expect(input('Name').props.value).toBe('');
    expect(input('Policy version').props.value).toBe('1');
    expect(isOn('Ask every member to accept the code of conduct once a season')).toBe(false);
    expect(isOn('Allow photos of under 18s’ injuries')).toBe(false);
  });

  it('offers as contacts only approved adults, not stood down, with a current check or an exemption in force', async () => {
    await openSafeguarding({ safeguarding_contacts: null });
    expect(await offered('Child Safety Officer')).toEqual(
      ['Sample admin', 'Sample coach', 'Sample committee', 'Sample exempt', 'Sample expiring'].sort(),
    );
  });

  it('offers a guest with a current check, but not one without, nor a temporary helper (21 November 2026)', async () => {
    await openSafeguarding({ safeguarding_contacts: null });
    const matching = async (picker: string, text: string) => {
      await type(picker, text);
      return within(fieldGroup(picker))
        .queryAllByText(/^\+ Sample/)
        .map((t) => String(t.props.children).replace(/^\+ /, ''));
    };
    expect(await matching('Child Safety Officer', 'guest')).toEqual(['Sample checked guest']);
    expect(await matching('Complaints Manager', 'guest')).toEqual(['Sample checked guest']);
    expect(await matching('Child Safety Officer', 'helper')).toEqual([]);
    // Any member can be the WWC Registration Officer (Matt, 7 December 2026), a guest with a check too.
    expect(await matching('WWC Registration Officer', 'guest')).toEqual(['Sample checked guest']);
    expect(await matching('WWC Registration Officer', 'helper')).toEqual([]);
  });

  it('counts a lodged check application in force as a check, but not one that lapsed', async () => {
    const application = (profile_id: string, status: string) => ({
      id: `a-${profile_id}`,
      profile_id,
      status,
      ended_at: null,
    });
    await openSafeguarding({
      safeguarding_contacts: null,
      admin_volunteer_exemptions: [],
      admin_wwcc_applications: [
        application('ended', 'in_force'),
        application('invalid', 'lapsed'),
        { ...application('athlete', 'in_force'), ended_at: '2026-10-01T00:00:00Z' },
      ],
    });
    const matching = async (text: string) => {
      await type('Child Safety Officer', text);
      return within(fieldGroup('Child Safety Officer'))
        .queryAllByText(/^\+ Sample/)
        .map((t) => String(t.props.children).replace(/^\+ /, ''));
    };
    expect(await matching('exemption')).toEqual(['Sample ended exemption']);
    expect(await matching('athlete')).toEqual([]);
    expect(await matching('exempt')).not.toContain('Sample exempt');
  });

  it('offers as WWC Registration Officer any eligible member, not only admins and committee (Matt, 7 December 2026)', async () => {
    await openSafeguarding({ admin_wwc_officer: null });
    expect(await offered('WWC Registration Officer')).toEqual(
      ['Sample admin', 'Sample coach', 'Sample committee', 'Sample exempt', 'Sample expiring'].sort(),
    );
  });

  it('names several people in a post, right under its search box, and saves them all', async () => {
    await openSafeguarding();
    await pickPerson('Child Safety Officer', 'coach', 'Sample coach');
    const chosen = within(screen.getByTestId('Child Safety Officer chosen'));
    expect(chosen.getByText('Sample committee  ✕')).toBeTruthy();
    expect(chosen.getByText('Sample coach  ✕')).toBeTruthy();
    expect(screen.getByText('2 of 5')).toBeTruthy();
    await pickPerson('WWC Registration Officer', 'committee', 'Sample committee');
    await saveSafeguarding();
    expect(callsTo('admin_set_safeguarding_contacts')[0]).toMatchObject({
      p_child_safety_officer_ids: ['committee', 'coach'],
      p_complaints_manager_ids: ['admin'],
    });
    expect(callsTo('admin_set_wwc_officers')).toEqual([{ p_profile_ids: ['admin', 'committee'] }]);
  });

  it('doesn’t offer a Complaints Manager as a Child Safety Officer, or the other way round', async () => {
    await openSafeguarding();
    expect(await offered('Child Safety Officer')).not.toContain('Sample admin');
    expect(await offered('Complaints Manager')).not.toContain('Sample committee');
  });

  it('shows a holder who can’t act now, and keeps them unless taken off', async () => {
    await openSafeguarding({
      admin_safeguarding_posts: [
        { post: 'child_safety_officer', profile_id: 'lapsed', name: 'Sample lapsed', can_act: false },
        { post: 'child_safety_officer', profile_id: 'coach', name: 'Sample coach', can_act: true },
      ],
    });
    expect(screen.getByText('Sample lapsed (can’t act: no current check)  ✕')).toBeTruthy();
    await saveSafeguarding();
    expect(callsTo('admin_set_safeguarding_contacts')[0]).toMatchObject({
      p_child_safety_officer_ids: ['lapsed', 'coach'],
      p_complaints_manager_ids: [],
    });
  });

  it('stops offering more once a post has 5 people', async () => {
    await openSafeguarding({
      admin_safeguarding_posts: ['a', 'b', 'c', 'd', 'e'].map((id) => ({
        post: 'complaints_manager',
        profile_id: id,
        name: `Sample ${id}`,
        can_act: true,
      })),
    });
    expect(screen.getByText('That’s the most (5). Take someone off to add another.')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Take Sample a off Complaints Manager'));
    expect(screen.queryByText('That’s the most (5). Take someone off to add another.')).toBeNull();
  });

  describe('governing body phone (25 November 2026)', () => {
    const PHONE = 'Phone or hotline';
    const blur = async () => {
      await fireEvent(input(PHONE), 'blur');
    };

    it('spaces a number as it is typed and saves it spaced', async () => {
      await openSafeguarding();
      await type(PHONE, '');
      for (const digit of '0412345678') {
        await type(PHONE, `${input(PHONE).props.value as string}${digit}`);
      }
      expect(input(PHONE).props.value).toBe('0412 345 678');
      await type(PHONE, '0891234567');
      expect(input(PHONE).props.value).toBe('(08) 9123 4567');
      await type(PHONE, '+442079460958');
      expect(input(PHONE).props.value).toBe('+44 20 7946 0958');
      await type(PHONE, '+61891234567');
      expect(input(PHONE).props.value).toBe('+61 8 9123 4567');
      await saveSafeguarding();
      expect(callsTo('admin_set_safeguarding_contacts')[0].p_governing_body_phone).toBe('+61 8 9123 4567');
    });

    it('refuses an email address, says why, and saves nothing', async () => {
      await openSafeguarding();
      await type(PHONE, 'safe@netballwa.com.au');
      // Not while typing...
      expect(screen.queryByText(/looks like an email address/)).toBeNull();
      // ...but once the field is left.
      await blur();
      expect(
        screen.getByText('That looks like an email address. Enter a phone number, such as 0412 345 678.'),
      ).toBeTruthy();
      await saveSafeguarding();
      expect(rpcNames().filter((n) => n.startsWith('admin_set_'))).toEqual([]);
      expect(
        screen.getByText(
          'Governing body phone: That looks like an email address. Enter a phone number, such as 0412 345 678.',
        ),
      ).toBeTruthy();
      expect(screen).toHavePathname('/admin/safeguarding');
    });

    it('asks for an area code, and refuses words', async () => {
      await openSafeguarding();
      await type(PHONE, '9123 4567');
      await blur();
      expect(screen.getByText('Add the area code, such as (08) 9123 4567.')).toBeTruthy();
      await type(PHONE, 'ring the office');
      await blur();
      expect(screen.getByText('A phone number has only digits and spaces, such as 0412 345 678.')).toBeTruthy();
    });

    it('flags an email address saved before the check straight away, and keeps it until fixed', async () => {
      await openSafeguarding({ safeguarding_contacts: { ...SAVED_CONTACTS, governing_body_phone: 'old@example.com' } });
      expect(input(PHONE).props.value).toBe('old@example.com');
      expect(screen.getByText(/looks like an email address/)).toBeTruthy();
      await type(PHONE, '1800955900');
      await blur();
      expect(screen.queryByText(/looks like an email address/)).toBeNull();
      await saveSafeguarding();
      expect(callsTo('admin_set_safeguarding_contacts')[0].p_governing_body_phone).toBe('1800 955 900');
    });

    it('can be left blank', async () => {
      await openSafeguarding();
      await type(PHONE, '');
      await blur();
      await saveSafeguarding();
      expect(callsTo('admin_set_safeguarding_contacts')[0].p_governing_body_phone).toBe('');
    });
  });

  it('finds people by email as well as name', async () => {
    await openSafeguarding({ safeguarding_contacts: null });
    await type('Child Safety Officer', 'coach@');
    expect(within(fieldGroup('Child Safety Officer')).getByText('+ Sample coach')).toBeTruthy();
  });

  it('saves the people, contacts and policies with Save, then goes back', async () => {
    await openSafeguarding();
    // Swap the contacts round and change the rest.
    await fireEvent.press(screen.getByText('Sample committee  ✕'));
    await pickPerson('Child Safety Officer', 'coach', 'Sample coach');
    await type('Name', 'Netball Australia');
    await type('Phone or hotline', '1800 000 000');
    await type('Complaints form link', 'https://netball.example/report');
    await type('Child safeguarding policy (link)', 'https://club.example/child-safe');
    await type('Privacy policy (link)', 'https://club.example/privacy-2');
    await type('Code of conduct (link)', 'https://club.example/conduct-2');
    await type('Policy version', '2026-2');
    // Typing saves nothing until Save.
    expect(settingSaves()).toEqual([]);
    await saveSafeguarding();

    expect(callsTo('admin_set_safeguarding_contacts')).toEqual([
      {
        p_child_safety_officer_ids: ['coach'],
        p_complaints_manager_ids: ['admin'],
        p_governing_body_name: 'Netball Australia',
        p_governing_body_phone: '1800 000 000',
        p_governing_body_url: 'https://netball.example/report',
        p_policy_url: 'https://club.example/child-safe',
      },
    ]);
    expect(callsTo('admin_set_policies')).toEqual([
      {
        p_privacy_policy_url: 'https://club.example/privacy-2',
        p_code_of_conduct_url: 'https://club.example/conduct-2',
        p_policy_version: '2026-2',
      },
    ]);
    // The switches and choices aren't Save's: they saved when they changed.
    expect(settingSaves()).toEqual(['admin_set_safeguarding_contacts', 'admin_set_policies']);
    expect(screen).toHavePathname('/administration');
  });

  it('saves each switch and choice the moment it changes, in order, and says so', async () => {
    await openSafeguarding();
    expect(screen.getByText(SAVES_AS_YOU_GO)).toBeTruthy();
    await flipAndSave('Ask every member to accept the code of conduct once a season', false);
    expect(callsTo('admin_set_conduct_each_season')).toEqual([{ p_on: false }]);
    expect(screen.getByText(SWITCH_SAVED)).toBeTruthy();
    await flipAndSave('Allow photos of under 18s’ injuries', true);
    await flipAndSave('Only physios endorse clearances', true);
    await pick('12 days (elite program)');
    expect(callsTo('admin_set_minor_injury_photos')).toEqual([{ p_allowed: true }]);
    // Both injury rules go each time, as the database takes them together.
    expect(callsTo('admin_set_injury_rules')).toEqual([
      { p_physio_only_endorsement: true, p_concussion_min_days: 21 },
      { p_physio_only_endorsement: true, p_concussion_min_days: 12 },
    ]);
    expect(settingSaves()).toEqual([
      'admin_set_conduct_each_season',
      'admin_set_minor_injury_photos',
      'admin_set_injury_rules',
      'admin_set_injury_rules',
    ]);
    // Nothing else was saved, and the page stays open.
    expect(callsTo('admin_set_safeguarding_contacts')).toEqual([]);
    expect(screen).toHavePathname('/admin/safeguarding');
  });

  it('saves quick changes one after another, ending as the admin left them', async () => {
    await openSafeguarding();
    await flip('Allow photos of under 18s’ injuries', true);
    await flip('Allow photos of under 18s’ injuries', false);
    await settle();
    expect(callsTo('admin_set_minor_injury_photos')).toEqual([{ p_allowed: true }, { p_allowed: false }]);
    expect(isOn('Allow photos of under 18s’ injuries')).toBe(false);
  });

  it.each([
    ['admin_set_conduct_each_season', 'Ask every member to accept the code of conduct once a season', false, true],
    ['admin_set_minor_injury_photos', 'Allow photos of under 18s’ injuries', true, false],
    ['admin_set_injury_rules', 'Only physios endorse clearances', true, false],
  ] as const)('a refused %s puts the switch back and says why', async (name, label, on, before) => {
    await openSafeguarding({}, { [name]: 'Refused for this test' });
    await flipAndSave(label, on);
    expect(callsTo(name)).toHaveLength(1);
    expect(isOn(label)).toBe(before);
    expect(screen.getByText('Refused for this test')).toBeTruthy();
    expect(screen.queryByText(SWITCH_SAVED)).toBeNull();
    expect(screen).toHavePathname('/admin/safeguarding');
  });

  it('can’t change a switch until the settings have loaded', async () => {
    await openScreen('admin', { administration: Placeholder, 'admin/safeguarding': SafeguardingScreen }, '/administration', {}, {
      rpcs: { injury_rules: { physio_only_endorsement: false, concussion_min_days: 21 } },
    });
    const answer = rpc().getMockImplementation()!;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    rpc().mockImplementation((name: string, args: unknown) =>
      name === 'safeguarding_photo_setting' ? gate.then(() => answer(name, args)) : answer(name, args),
    );
    await act(() => router.push('/admin/safeguarding'));
    await settle();
    await openSettingRows();
    expect(switchDisabled('Only physios endorse clearances')).toBe(true);
    await flipAndSave('Only physios endorse clearances', true);
    expect(callsTo('admin_set_injury_rules')).toEqual([]);
    await act(async () => release());
    await settle();
    expect(switchDisabled('Only physios endorse clearances')).toBe(false);
  });

  it('starts from the saved injury clearance rules', async () => {
    await openSafeguarding({ injury_rules: { physio_only_endorsement: true, concussion_min_days: 12 } });
    expect(isOn('Only physios endorse clearances')).toBe(true);
    expect(isSelected('12 days (elite program)')).toBe(true);
  });

  it('defaults to coaches or physios endorsing and 21 days after a concussion', async () => {
    await openSafeguarding({ injury_rules: null });
    expect(isOn('Only physios endorse clearances')).toBe(false);
    expect(isSelected('21 days')).toBe(true);
    // Picking the same choice again saves nothing; another saves at once.
    await pick('21 days');
    expect(callsTo('admin_set_injury_rules')).toEqual([]);
    await pick('12 days (elite program)');
    expect(callsTo('admin_set_injury_rules')).toEqual([
      { p_physio_only_endorsement: false, p_concussion_min_days: 12 },
    ]);
  });

  it('puts a refused concussion choice back, and Save still saves the rest', async () => {
    await openSafeguarding({}, { admin_set_injury_rules: 'Choose 21 days, or 12 for an elite program' });
    await pick('12 days (elite program)');
    expect(screen.getByText('Choose 21 days, or 12 for an elite program')).toBeTruthy();
    expect(isSelected('21 days')).toBe(true);
    await fireEvent.press(within(fieldGroup('WWC Registration Officer')).getByText('Sample admin  ✕'));
    await pickPerson('WWC Registration Officer', 'committee', 'Sample committee');
    await saveSafeguarding();
    expect(callsTo('admin_set_wwc_officers')).toEqual([{ p_profile_ids: ['committee'] }]);
    expect(screen).toHavePathname('/administration');
  });

  it('can leave a contact unnamed', async () => {
    await openSafeguarding();
    await fireEvent.press(screen.getByText('Sample committee  ✕'));
    expect(within(fieldGroup('Child Safety Officer')).getByText('Nobody chosen.')).toBeTruthy();
    await saveSafeguarding();
    expect(callsTo('admin_set_safeguarding_contacts')[0].p_child_safety_officer_ids).toEqual([]);
  });

  it('saves the WWC Registration Officer only when it changes', async () => {
    await openSafeguarding();
    await saveSafeguarding();
    expect(callsTo('admin_set_wwc_officers')).toEqual([]);
  });

  it('saves a new WWC Registration Officer last', async () => {
    await openSafeguarding();
    await fireEvent.press(within(fieldGroup('WWC Registration Officer')).getByText('Sample admin  ✕'));
    await pickPerson('WWC Registration Officer', 'committee', 'Sample committee');
    await saveSafeguarding();
    expect(callsTo('admin_set_wwc_officers')).toEqual([{ p_profile_ids: ['committee'] }]);
    expect(rpcNames().filter((n) => n.startsWith('admin_set_')).at(-1)).toBe('admin_set_wwc_officers');
  });

  it('keeps Save busy until the last call has finished, so a second tap can’t send them twice', async () => {
    await openSafeguarding({ committee_checks_from: '2026-12-01' });
    await fireEvent.press(within(fieldGroup('WWC Registration Officer')).getByText('Sample admin  ✕'));
    await pickPerson('WWC Registration Officer', 'committee', 'Sample committee');
    await quickPick('Committee checks required from', 'Today');
    // Hold the last two calls until the test lets them answer.
    const rpc = supabase.rpc as jest.Mock;
    const answer = rpc.getMockImplementation()!;
    const held: (() => void)[] = [];
    rpc.mockImplementation((name: string, args: unknown) =>
      name === 'admin_set_wwc_officers' || name === 'admin_set_committee_checks_from'
        ? new Promise((resolve) => held.push(() => resolve(answer(name, args))))
        : answer(name, args),
    );
    const saving = await pressWithoutWaiting(screen.getByText(SAVE_CONTACTS));
    await settle();
    expect(callsTo('admin_set_wwc_officers')).toHaveLength(1);
    expect(screen.queryByText(SAVE_CONTACTS)).toBeNull();
    await act(async () => held.shift()!());
    await settle();
    expect(callsTo('admin_set_committee_checks_from')).toHaveLength(1);
    expect(screen.queryByText(SAVE_CONTACTS)).toBeNull();
    await act(async () => {
      held.shift()!();
      await saving.done;
    });
    await settle();
    expect(callsTo('admin_set_wwc_officers')).toHaveLength(1);
    expect(callsTo('admin_set_committee_checks_from')).toHaveLength(1);
    expect(screen).toHavePathname('/administration');
  });

  it('has no committee checks date until one is set', async () => {
    await openSafeguarding();
    expect(screen.queryByText('Committee checks required from')).toBeNull();
    await saveSafeguarding();
    expect(callsTo('admin_set_committee_checks_from')).toEqual([]);
  });

  it('brings the committee checks date forward to today', async () => {
    await openSafeguarding({ committee_checks_from: '2026-12-01' });
    expect(screen.getByText('Committee checks required from')).toBeTruthy();
    expect(dateShown('Committee checks required from')).toBe(dateFieldText('2026-12-01'));
    await quickPick('Committee checks required from', 'Today');
    await saveSafeguarding();
    expect(callsTo('admin_set_committee_checks_from')).toEqual([{ p_date: '2026-10-18' }]);
  });

  it('never lets the committee checks date move past the saved one', async () => {
    await openSafeguarding({ committee_checks_from: '2026-12-01' });
    const dayAfter = await openCalendarAt('Committee checks required from', '2026-12-02');
    expect(dayAfter.props.accessibilityState.disabled).toBe(true);
    expect(screen.getByLabelText('Next month').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(dateField('Committee checks required from'));
    await pickDay('Committee checks required from', '2026-11-30');
    await pickDay('Committee checks required from', '2026-12-01');
    await saveSafeguarding();
    // Back on the saved day, so nothing to change.
    expect(callsTo('admin_set_committee_checks_from')).toEqual([]);
  });

  it('saves an earlier committee checks date', async () => {
    await openSafeguarding({ committee_checks_from: '2026-12-01' });
    await pickDay('Committee checks required from', '2026-11-30');
    await saveSafeguarding();
    expect(callsTo('admin_set_committee_checks_from')).toEqual([{ p_date: '2026-11-30' }]);
  });

  it.each([
    ['admin_set_safeguarding_contacts', 'Choose two different people, so a concern about one of them can go to the other', []],
    ['admin_set_policies', 'Links must start with https://', ['admin_set_safeguarding_contacts']],
  ])('stops at a refused %s, shows why and stays on the screen', async (name, message, before) => {
    await openSafeguarding({ committee_checks_from: '2026-12-01' }, { [name]: message });
    await fireEvent.press(within(fieldGroup('WWC Registration Officer')).getByText('Sample admin  ✕'));
    await quickPick('Committee checks required from', 'Today');
    await saveSafeguarding();
    expect(screen.getByText(message)).toBeTruthy();
    expect(rpcNames().filter((n) => n.startsWith('admin_set_'))).toEqual([...before, name]);
    expect(screen).toHavePathname('/admin/safeguarding');
  });

  it('stops at a refused WWC Registration Officer before the committee checks date', async () => {
    await openSafeguarding(
      { committee_checks_from: '2026-12-01' },
      { admin_set_wwc_officers: 'Each WWC Registration Officer must be an approved adult with a current Working With Children Check' },
    );
    await fireEvent.press(within(fieldGroup('WWC Registration Officer')).getByText('Sample admin  ✕'));
    await quickPick('Committee checks required from', 'Today');
    await saveSafeguarding();
    expect(screen.getByText('Each WWC Registration Officer must be an approved adult with a current Working With Children Check')).toBeTruthy();
    expect(callsTo('admin_set_committee_checks_from')).toEqual([]);
    expect(screen).toHavePathname('/admin/safeguarding');
  });

  it('shows a refused committee checks date', async () => {
    await openSafeguarding({ committee_checks_from: '2026-12-01' }, { admin_set_committee_checks_from: 'Not later' });
    await quickPick('Committee checks required from', 'Today');
    await saveSafeguarding();
    expect(screen.getByText('Not later')).toBeTruthy();
    expect(screen).toHavePathname('/admin/safeguarding');
  });

  it('has no statistician checks date until one is set', async () => {
    await openSafeguarding();
    expect(screen.queryByText('Statistician checks required from')).toBeNull();
    await saveSafeguarding();
    expect(callsTo('admin_set_statistician_checks_from')).toEqual([]);
  });

  it('brings the statistician checks date forward to today, and explains it', async () => {
    await openSafeguarding({ statistician_checks_from: '2027-01-21' });
    expect(screen.getByText('Statistician checks required from')).toBeTruthy();
    expect(dateShown('Statistician checks required from')).toBe(dateFieldText('2027-01-21'));
    expect(screen.getByText(/their statistician role paused, in HQ and in Vantage/)).toBeTruthy();
    await quickPick('Statistician checks required from', 'Today');
    await saveSafeguarding();
    expect(callsTo('admin_set_statistician_checks_from')).toEqual([{ p_date: '2026-10-18' }]);
    expect(callsTo('admin_set_committee_checks_from')).toEqual([]);
  });

  it('never lets the statistician checks date move past the saved one', async () => {
    await openSafeguarding({ statistician_checks_from: '2027-01-21' });
    const dayAfter = await openCalendarAt('Statistician checks required from', '2027-01-22');
    expect(dayAfter.props.accessibilityState.disabled).toBe(true);
    await saveSafeguarding();
    expect(callsTo('admin_set_statistician_checks_from')).toEqual([]);
  });

  it('saves both dates, the committee one first', async () => {
    await openSafeguarding({ committee_checks_from: '2026-12-01', statistician_checks_from: '2027-01-21' });
    await quickPick('Committee checks required from', 'Today');
    await quickPick('Statistician checks required from', 'Today');
    await saveSafeguarding();
    expect(rpcNames().filter((n) => n.endsWith('_checks_from') && n.startsWith('admin_set_'))).toEqual([
      'admin_set_committee_checks_from',
      'admin_set_statistician_checks_from',
    ]);
    expect(callsTo('admin_set_statistician_checks_from')).toEqual([{ p_date: '2026-10-18' }]);
  });

  it('doesn’t save the statistician date when the committee date is refused', async () => {
    await openSafeguarding(
      { committee_checks_from: '2026-12-01', statistician_checks_from: '2027-01-21' },
      { admin_set_committee_checks_from: 'Not later' },
    );
    await quickPick('Committee checks required from', 'Today');
    await quickPick('Statistician checks required from', 'Today');
    await saveSafeguarding();
    expect(screen.getByText('Not later')).toBeTruthy();
    expect(callsTo('admin_set_statistician_checks_from')).toEqual([]);
  });

  it('shows a refused statistician checks date', async () => {
    await openSafeguarding(
      { statistician_checks_from: '2027-01-21' },
      { admin_set_statistician_checks_from: 'The date can only be brought forward' },
    );
    await quickPick('Statistician checks required from', 'Today');
    await saveSafeguarding();
    expect(screen.getByText('The date can only be brought forward')).toBeTruthy();
    expect(screen).toHavePathname('/admin/safeguarding');
  });

  it('tells admins when one without a check stops seeing under 18s’ injuries', async () => {
    await openSafeguarding({ committee_checks_from: '2026-12-01' });
    expect(screen.getByText(/stops seeing under 18s’ injuries 30 days after this day/)).toBeTruthy();
  });

  it('keeps the field limits', async () => {
    await openSafeguarding();
    expect(input('Name').props.maxLength).toBe(100);
    expect(input('Phone or hotline').props.maxLength).toBe(30);
    expect(input('Complaints form link').props.maxLength).toBe(500);
    expect(input('Policy version').props.maxLength).toBe(30);
  });
});

// ---------------------------------------------------------------------------
// Who on the committee sees injuries (customer review R7)

describe('Safeguarding as rows (Matt, 22 December 2026, UX review item 10)', () => {
  const row = (name: string | RegExp) => screen.queryByRole('button', { name });

  it('says who holds each post and how each setting is set, before anything is opened', async () => {
    await openSafeguarding({ admin_injury_committee: null, committee_checks_from: '2027-01-15' });
    for (const name of [
      'Child Safety Officer, Sample committee',
      'Complaints Manager, Sample admin',
      'WWC Registration Officer, Sample admin',
      'Concern times and escalation',
      `Committee, ${dateFieldText('2027-01-15')}`,
      'Governing body, Netball WA',
      'Club policies, 3 of 3 linked',
      'Code of conduct each season, On',
      'Photos of under 18s’ injuries, Off',
      'Injury clearances, Coach or physio',
      'Concussion: earliest return, 21 days',
      'Injuries are seen by, Whole committee',
    ]) {
      expect(row(name)).toBeTruthy();
    }
  });

  it('says what isn’t set yet', async () => {
    await openSafeguarding({
      safeguarding_contacts: null,
      admin_wwc_officer: null,
      club_policies: null,
    });
    expect(row('Child Safety Officer, Nobody named')).toBeTruthy();
    expect(row('Complaints Manager, Nobody named')).toBeTruthy();
    expect(row('Governing body, Not added')).toBeTruthy();
    expect(row('Club policies, None linked')).toBeTruthy();
  });

  it('marks a post held by someone who can’t act, by name', async () => {
    await openSafeguarding({
      admin_safeguarding_posts: [
        { post: 'child_safety_officer', profile_id: 'lapsed', name: 'Sample lapsed', can_act: false },
        { post: 'child_safety_officer', profile_id: 'coach', name: 'Sample coach', can_act: true },
        { post: 'complaints_manager', profile_id: 'admin', name: 'Sample admin', can_act: true },
      ],
    });
    expect(
      row('Child Safety Officer, Sample lapsed, Sample coach. Can’t act, no current check: Sample lapsed'),
    ).toBeTruthy();
    expect(row('Complaints Manager, Sample admin')).toBeTruthy();
  });

  it('marks the governing body’s row when its phone isn’t a phone number, and injuries nobody sees', async () => {
    await openSafeguarding({
      safeguarding_contacts: { ...SAVED_CONTACTS, governing_body_phone: 'help@netball.example' },
      admin_injury_committee: { chosen: true, member_ids: [] },
    });
    expect(row('Governing body, Netball WA. Check the phone number')).toBeTruthy();
    expect(row(/^Injuries are seen by, 0 chosen\. With nobody chosen, no committee member sees injuries/)).toBeTruthy();
  });

  it('opens concern times on its own page', async () => {
    await openSafeguarding();
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await fireEvent.press(row('Concern times and escalation')!);
    expect(push).toHaveBeenCalledWith('/admin/concern-times');
    push.mockRestore();
  });
});

describe('Injuries are seen by', () => {
  const sees = (name: string) => `${name} sees injuries`;

  it('starts as the whole committee, with nobody to choose, and saves nothing unchanged', async () => {
    await openSafeguarding({ admin_injury_committee: null });
    expect(isSelected('Whole committee')).toBe(true);
    expect(screen.queryByLabelText(sees('Sample committee'))).toBeNull();
    expect(screen.queryByText(/With nobody chosen/)).toBeNull();
    await saveSafeguarding();
    expect(callsTo('admin_set_injury_committee')).toEqual([]);
    expect(screen).toHavePathname('/administration');
  });

  it('explains the choice, and that admins aren’t affected', async () => {
    await openSafeguarding();
    expect(screen.getByText(/Committee members left out don’t see injuries or sign off returns to play/)).toBeTruthy();
    expect(screen.getByText(/Admins see injuries as admins, whatever you choose here/)).toBeTruthy();
  });

  it('lists only committee members who aren’t admins, with their titles', async () => {
    await openSafeguarding({}, {}, [
      ...PEOPLE,
      person('treasurer', { full_name: 'Sample treasurer', preferred_name: 'Sam', role: 'coach', extra_roles: ['committee'], title: 'Treasurer' }),
      person('admin-committee', { full_name: 'Sample admin committee', role: 'admin', extra_roles: ['committee'] }),
    ]);
    await fireEvent.press(screen.getByText('Chosen committee members'));
    expect(screen.getByLabelText(sees('Sample committee'))).toBeTruthy();
    expect(screen.getByLabelText(sees('Sample expiring'))).toBeTruthy();
    expect(screen.getByLabelText(sees('Sam'))).toBeTruthy();
    expect(screen.getByText('Sam, Treasurer')).toBeTruthy();
    expect(screen.queryByLabelText(sees('Sample admin committee'))).toBeNull();
    expect(screen.queryByLabelText(sees('Sample admin'))).toBeNull();
    expect(screen.queryByLabelText(sees('Sample coach'))).toBeNull();
  });

  it('warns while nobody is chosen, and saves each change to who’s chosen at once', async () => {
    await openSafeguarding();
    await pick('Chosen committee members');
    expect(screen.getByText(/With nobody chosen, no committee member sees injuries and only admins accept/)).toBeTruthy();
    await flipAndSave(sees('Sample committee'), true);
    await flipAndSave(sees('Sample expiring'), true);
    await flipAndSave(sees('Sample expiring'), false);
    expect(screen.queryByText(/With nobody chosen/)).toBeNull();
    expect(callsTo('admin_set_injury_committee')).toEqual([
      { p_chosen: true, p_member_ids: [] },
      { p_chosen: true, p_member_ids: ['committee'] },
      { p_chosen: true, p_member_ids: ['committee', 'expiring'] },
      { p_chosen: true, p_member_ids: ['committee'] },
    ]);
    // Save doesn't send it again.
    await saveSafeguarding();
    expect(callsTo('admin_set_injury_committee')).toHaveLength(4);
    expect(screen).toHavePathname('/administration');
  });

  it('saves chosen members with nobody ticked as soon as it’s chosen', async () => {
    await openSafeguarding();
    await pick('Chosen committee members');
    expect(callsTo('admin_set_injury_committee')).toEqual([{ p_chosen: true, p_member_ids: [] }]);
  });

  it('starts from the saved choice', async () => {
    await openSafeguarding({ admin_injury_committee: { chosen: true, member_ids: ['expiring'] } });
    expect(isSelected('Chosen committee members')).toBe(true);
    expect(isOn(sees('Sample expiring'))).toBe(true);
    expect(isOn(sees('Sample committee'))).toBe(false);
    expect(screen.queryByText(/With nobody chosen/)).toBeNull();
  });

  it('warns when the only one chosen has left the committee', async () => {
    await openSafeguarding({ admin_injury_committee: { chosen: true, member_ids: ['coach'] } });
    expect(screen.getByText(/With nobody chosen/)).toBeTruthy();
  });

  it('saves nothing when the whole committee is picked again', async () => {
    await openSafeguarding();
    await pick('Whole committee');
    expect(callsTo('admin_set_injury_committee')).toEqual([]);
  });

  it('saves a different member at once', async () => {
    await openSafeguarding({ admin_injury_committee: { chosen: true, member_ids: ['committee'] } });
    await flipAndSave(sees('Sample committee'), false);
    await flipAndSave(sees('Sample expiring'), true);
    expect(callsTo('admin_set_injury_committee')).toEqual([
      { p_chosen: true, p_member_ids: [] },
      { p_chosen: true, p_member_ids: ['expiring'] },
    ]);
  });

  it('keeps the list when switching back to the whole committee', async () => {
    await openSafeguarding({ admin_injury_committee: { chosen: true, member_ids: ['committee'] } });
    await pick('Whole committee');
    expect(screen.queryByLabelText(sees('Sample committee'))).toBeNull();
    expect(callsTo('admin_set_injury_committee')).toEqual([{ p_chosen: false, p_member_ids: ['committee'] }]);
  });

  it('puts a refused choice back and says why', async () => {
    await openSafeguarding({}, { admin_set_injury_committee: 'Only approved committee members can be chosen to see injuries' });
    await pick('Chosen committee members');
    expect(screen.getByText('Only approved committee members can be chosen to see injuries')).toBeTruthy();
    expect(isSelected('Whole committee')).toBe(true);
    expect(screen).toHavePathname('/admin/safeguarding');
  });
});

// ---------------------------------------------------------------------------
// Code of conduct

function conductRow(extra: Partial<ConductStatus>): ConductStatus {
  return {
    profile_id: 'x',
    full_name: 'Sample member',
    role: 'athlete',
    under_18: false,
    accepted_at: null,
    accepted_by_name: null,
    waiting_for_guardian: false,
    ...extra,
  };
}

const ROWS: ConductStatus[] = [
  conductRow({ profile_id: 'c1', full_name: 'Adult Coach', role: 'coach', accepted_at: '2026-10-02T02:00:00Z', accepted_by_name: 'Adult Coach' }),
  conductRow({ profile_id: 'c2', full_name: 'Young Athlete', under_18: true, accepted_at: '2026-10-03T02:00:00Z', accepted_by_name: 'Sample Guardian' }),
  conductRow({ profile_id: 'c3', full_name: 'Waiting Child', under_18: true, waiting_for_guardian: true }),
  conductRow({ profile_id: 'c4', full_name: 'Other Child', under_18: true }),
  conductRow({ profile_id: 'c5', full_name: null, role: 'manager' }),
  conductRow({ profile_id: 'c6', full_name: 'Odd Role', role: 'umpire' }),
];

async function openConduct(rows: ConductStatus[] | null, on: boolean) {
  await openScreen('admin', { 'admin/conduct': ConductStatusScreen, 'conduct/[id]': Placeholder }, '/admin/conduct', {}, {
    rpcs: { admin_conduct_status: rows, conduct_each_season_setting: on },
  });
}

describe('Code of conduct', () => {
  it('lists who still has to accept and who has, with the date and a child’s parent', async () => {
    await openConduct(ROWS, true);
    expect(screen.getByText('Still to accept (4)')).toBeTruthy();
    expect(screen.getByText('Accepted (2)')).toBeTruthy();
    expect(screen.getByText(`Coach · ${formatDateString('2026-10-02')}`)).toBeTruthy();
    expect(screen.getByText(`Athlete · ${formatDateString('2026-10-03')} by Sample Guardian`)).toBeTruthy();
    expect(screen.getByText('Athlete · under 18, waiting for a parent or guardian to be verified')).toBeTruthy();
    expect(screen.getByText('Athlete · under 18, a parent or guardian accepts')).toBeTruthy();
    expect(screen.getByText('Unnamed member')).toBeTruthy();
    expect(screen.getByText('Manager')).toBeTruthy();
    expect(screen.getByText('umpire')).toBeTruthy();
    expect(screen.getByText(/^Every member accepts the code of conduct once a season/)).toBeTruthy();
  });

  it('names who accepted only for an under 18', async () => {
    await openConduct(ROWS, true);
    expect(screen.queryByText(/ by Adult Coach$/)).toBeNull();
  });

  it('says members aren’t asked while the switch is off', async () => {
    await openConduct([], false);
    expect(screen.getByText(/^Members aren’t asked to accept the code of conduct\./)).toBeTruthy();
    expect(screen.queryByText(/^Still to accept/)).toBeNull();
    expect(screen.queryByText(/^Accepted/)).toBeNull();
  });

  it('says nobody is asked yet when the switch is on but nobody is listed', async () => {
    await openConduct(null, true);
    expect(screen.getByText(/^Nobody is asked yet\./)).toBeTruthy();
  });

  it.each(['admin_conduct_status', 'conduct_each_season_setting'])('never says nobody is asked when %s doesn’t load', async (name) => {
    await openScreen('admin', { 'admin/conduct': ConductStatusScreen }, '/admin/conduct', {}, {
      rpcs: { admin_conduct_status: ROWS, conduct_each_season_setting: true },
      rpcErrors: { [name]: 'No connection' },
    });
    expect(screen.getByText('No connection')).toBeTruthy();
    expect(screen.queryByText(/^Nobody is asked yet|^Members aren’t asked|^Every member accepts/)).toBeNull();
  });

  it('leaves out a heading with nobody under it', async () => {
    await openConduct([ROWS[0]], true);
    expect(screen.queryByText(/^Still to accept/)).toBeNull();
    expect(screen.getByText('Accepted (1)')).toBeTruthy();
  });

  it('opens a member’s acceptances', async () => {
    await openConduct(ROWS, true);
    await fireEvent.press(screen.getByText('Waiting Child'));
    await settle();
    expect(screen).toHavePathname('/conduct/c3');
  });
});

// ---------------------------------------------------------------------------
// Administration: the members tile and refreshing

async function openAdministration(pending: number) {
  const rows = Array.from({ length: pending }, (_, i) => ({ id: `p${i}` }));
  await openScreen('admin', { administration: AdministrationScreen }, '/administration', {}, {
    tableHandlers: {
      profiles: (q) =>
        q.eq('status') === 'pending' &&
        q.calls.some((c) => c.method === 'not' && c.args[0] === 'join_requested_at')
          ? rows
          : undefined,
    },
  });
}

describe('Administration', () => {
  it.each([
    [0, 'No requests waiting'],
    [1, '1 request waiting for approval'],
    [3, '3 requests waiting for approval'],
  ])('shows %i join requests on the Members tile', async (count, label) => {
    await openAdministration(count);
    expect(screen.getByText(label)).toBeTruthy();
  });

  it('counts join requests again when pulled to refresh', async () => {
    await openAdministration(0);
    const from = supabase.from as jest.Mock;
    const before = from.mock.calls.filter(([t]) => t === 'profiles').length;
    await act(async () => {
      refreshControl().props.onRefresh();
    });
    await settle();
    expect(from.mock.calls.filter(([t]) => t === 'profiles').length).toBe(before + 1);
    expect(refreshControl().props.refreshing).toBe(false);
  });
});
