/**
 * What an admin's actions on a member's page (src/app/admin/[id].tsx) send to
 * the database, in what order, and what the page refuses before sending
 * anything. admin-member-screen.test.tsx covers which controls each kind of
 * member's page shows; this file presses them.
 *
 * The rules are in section 10 of the user guide ("Approving members",
 * "Changing or removing members"): details and card first, then the check
 * exemption, the volunteer exemption and a temporary helper's dates, then the
 * member, and only then a committee title or Head Physio (which depend on
 * the role). Every refusal stops the sequence there and shows why.
 */
import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';

import MemberScreen from '@/app/admin/[id]';
import { formatDate } from '@/lib/age';
import { type DobCorrection, parentAccountWarning } from '@/lib/date-of-birth-corrections';
import type { NoAppChildRequest } from '@/lib/no-app-child';
import { roleLabels } from '@/lib/labels';
import { tellMemberChanged, tellScreeningChanged } from '@/lib/member-changes';
import { localDay } from '@/lib/reports';
import { supabase } from '@/lib/supabase';
import type {
  AppRole,
  Profile,
  ScreeningNotice,
  StandDown,
  Team,
  VolunteerExemption,
  WwccSubmission,
} from '@/lib/types';

import {
  adminWrites,
  fieldFor,
  inSection,
  isChosen,
  onEveryTab,
  optionsUnder,
  openFullRecord,
  press,
  pressInSection,
  rpcCalls,
  rpcsNamed,
  spyOnBack,
  typeInto,
  untilQuiet,
} from './helpers/admin-screens';
import {
  morePersonas,
  openScreen,
  personas,
  resetClub,
  toneOf,
  type BackendOptions,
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

// Every wait in this file is on the screen settling (untilQuiet) or on fake
// timers, never on the clock. A test's wall time only grows when the machine
// is busy, so allow for that instead of failing at Jest's default 5 seconds.
jest.setTimeout(20_000);

let back: jest.SpyInstance;

// The full record is in tabs: these tests are about what the page holds and sends, on any tab.
onEveryTab();

beforeEach(() => {
  resetClub();
  (supabase.rpc as jest.Mock).mockClear();
  back = spyOnBack();
});

afterEach(() => {
  back.mockRestore();
});

const p = (name: PersonaName) => personas[name].profile!;

const SQUAD: Team = {
  id: 'squad-open',
  name: 'Open Squad',
  sort_order: 1,
  kind: 'squad',
  season: 2026,
  squad_id: null,
  selections_completed_at: null,
};
const SQUAD_TEAM: Team = { ...SQUAD, id: 'team-open-a', name: 'Open A', kind: 'team', squad_id: SQUAD.id };

const GUARDIAN = { ...p('guardian'), email: 'parent@example.test' };
const UNVERIFIED_GUARDIAN: Profile = {
  ...p('guardian'),
  id: 'unverified-guardian',
  full_name: 'Unverified Parent',
  email: 'parent2@example.test',
  verified_at: null,
};
const OTHER_GUARDIAN: Profile = {
  ...p('guardian'),
  id: 'other-guardian',
  full_name: 'Other Parent',
  email: 'other@example.test',
};
const CHILD: Profile = { ...morePersonas.under18Athlete.profile, full_name: 'Sample Child' };

type Placement = { team_id: string; team_role: string; coach_title: string | null; selection: string | null };

/**
 * Opens `target`'s page for an admin, with what the database holds about them.
 * A join request opens on its summary (join-request-screen.test.tsx); these
 * tests are about the full record behind it, so they open that.
 */
async function openMember(
  target: Profile,
  {
    viewer = 'admin' as PersonaName | Persona,
    placements = [] as Placement[],
    guardianships = [] as { guardian_id: string; athlete_id: string }[],
    people = [] as Profile[],
    standDowns = [] as StandDown[],
    notices = [] as ScreeningNotice[],
    exemptions = [] as VolunteerExemption[],
    dobRecord = null as { recorded_by_name: string | null; recorded_at: string | null } | null,
    acknowledgedAt = null as string | null,
    rpcErrors = {} as BackendOptions['rpcErrors'],
    // Link codes entered, the people on the other side whatever their status,
    // and the children's squad and team places.
    requests = [] as { guardian_id: string; athlete_id: string }[],
    others = [] as Profile[],
    childPlaces = [] as { profile_id: string; team_id: string }[],
    // Children the parent asked the club to add, who won't use the app.
    noAppRequests = [] as NoAppChildRequest[],
    // Cards members sent in themselves, waiting for an admin.
    submissions = [] as WwccSubmission[],
    teams = [SQUAD, SQUAD_TEAM] as Team[],
    // The club lets admins also be athletes (Club options).
    adminsCanBeAthletes = false,
    // Corrections of their date of birth to a younger one than they said.
    corrections = [] as DobCorrection[],
  } = {},
) {
  await openScreen(
    viewer,
    { 'admin/[id]': MemberScreen },
    `/admin/${target.id}`,
    {
      teams,
      guardianships,
      guardian_link_requests: requests,
      stand_downs: standDowns,
      screening_notices: notices,
      guardianship_history: [],
      policy_acknowledgements: acknowledgedAt ? [{ acknowledged_at: acknowledgedAt }] : [],
    },
    {
      tableHandlers: {
        profiles: (q) => {
          if (q.eq('id') === target.id) return [target];
          if (q.eq('status') === 'approved') return people;
          const ids = q.calls.find((c) => c.method === 'in')?.args[1] as string[] | undefined;
          if (ids) return [...people, ...others].filter((o) => ids.includes(o.id));
          return undefined;
        },
        team_members: (q) => {
          if (q.eq('profile_id') === target.id) return placements;
          if (q.calls.some((c) => c.method === 'in')) return childPlaces;
          return undefined;
        },
      },
      rpcs: {
        admin_volunteer_exemptions: exemptions,
        admin_date_of_birth_record: dobRecord,
        admin_no_app_child_requests: noAppRequests,
        admin_wwcc_submissions: submissions,
        admins_can_be_athletes: adminsCanBeAthletes,
        admin_date_of_birth_corrections: corrections,
      },
      rpcErrors,
    },
  );
  await openFullRecord();
}

/** The arguments admin_save_member was sent. */
function savedMember() {
  const calls = rpcsNamed('admin_save_member');
  expect(calls).toHaveLength(1);
  return calls[0][1];
}

const writeNames = () => adminWrites().map(([name]) => name);

// ---------------------------------------------------------------------------
// Saving

describe('saving a member', () => {
  it('saves the details and card first, then the member with their squads and teams', async () => {
    await openMember(p('coach'), {
      placements: [
        { team_id: SQUAD.id, team_role: 'coach', coach_title: 'assistant_coach', selection: null },
      ],
    });
    await press('Save changes');
    expect(adminWrites()).toEqual([
      [
        'admin_set_member_details',
        {
          p_profile_id: 'coach',
          p_date_of_birth: '1990-05-05',
          p_wwcc_number: '1234567A',
          p_wwcc_expires_on: '2029-06-30',
        },
      ],
      [
        'admin_save_member',
        {
          p_profile_id: 'coach',
          p_role: 'coach',
          p_status: 'approved',
          p_teams: [
            { team_id: SQUAD.id, team_role: 'coach', coach_title: 'assistant_coach', selection: null },
          ],
          p_rejection_reason: null,
          p_under_17: false,
          p_guardian_ids: [],
          p_extra_roles: [],
          p_guardian_reason: null,
        },
      ],
    ]);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('lets an admin save their own page without sending their own card details', async () => {
    // The database refuses an admin's own date of birth or card details.
    await openMember(p('admin'), { rpcErrors: { admin_set_member_details: 'Ask another admin to change your date of birth or card details' } });
    await press('Save changes');
    expect(adminWrites().map(([name]) => name)).toEqual(['admin_save_member']);
    expect(screen.queryByText(/Ask another admin/)).toBeNull();
    expect(back).toHaveBeenCalledTimes(1);
  });

  // Matt, 18 December 2026: the first admin had no date of birth and nobody
  // else to enter it, so they couldn't be made an athlete.
  describe('an admin’s own date of birth', () => {
    const NO_DOB_ADMIN: Profile = { ...p('admin'), date_of_birth: null, declared_date_of_birth: null };

    it('lets an admin with none record their own adult date of birth', async () => {
      await openMember(NO_DOB_ADMIN);
      await typeInto('Your date of birth', '05/05/1985');
      await press('Save my date of birth');
      expect(adminWrites()).toEqual([['admin_set_my_date_of_birth', { p_date_of_birth: '1985-05-05' }]]);
      expect(screen.getByText('05/05/1985')).toBeTruthy();
      expect(screen.queryByPlaceholderText('DD/MM/YYYY')).toBeNull();
    });

    it('refuses an own date under 18 before sending anything', async () => {
      await openMember(NO_DOB_ADMIN);
      await typeInto('Your date of birth', '01/01/2012');
      await press('Save my date of birth');
      expect(screen.getByText('A date of birth under 18 is recorded by another admin.')).toBeTruthy();
      expect(adminWrites()).toEqual([]);
    });

    it('refuses a date that isn’t a real day', async () => {
      await openMember(NO_DOB_ADMIN);
      await typeInto('Your date of birth', '31/02/1985');
      await press('Save my date of birth');
      expect(screen.getByText('Enter your date of birth as DD/MM/YYYY.')).toBeTruthy();
      expect(adminWrites()).toEqual([]);
    });

    it('shows the database’s refusal', async () => {
      await openMember(NO_DOB_ADMIN, {
        rpcErrors: { admin_set_my_date_of_birth: 'Another admin recorded your date of birth. Ask another admin to correct it' },
      });
      await typeInto('Your date of birth', '05/05/1985');
      await press('Save my date of birth');
      expect(screen.getByText('Another admin recorded your date of birth. Ask another admin to correct it')).toBeTruthy();
    });

    it('shows a recorded date read-only, to be corrected by another admin', async () => {
      await openMember(p('admin'));
      expect(screen.getByText('Your date of birth')).toBeTruthy();
      expect(screen.getByText(/If it’s wrong, ask another admin to correct it\./)).toBeTruthy();
      expect(screen.queryByText('Save my date of birth')).toBeNull();
    });

    it('never sends their own date with Save changes, even as an athlete', async () => {
      await openMember({ ...NO_DOB_ADMIN, extra_roles: ['athlete'], declared_date_of_birth: '1985-05-05' });
      await press('Save changes');
      expect(screen.getAllByText('Add your date of birth under Checks before you can be an athlete.').length).toBeGreaterThan(0);
      expect(adminWrites()).toEqual([]);
    });
  });

  it('shows an admin their own card to send in, not fields to change it (Matt, 1 December 2026)', async () => {
    const admin = p('admin');
    await openMember(admin);
    expect(
      screen.getByText('Another admin records and checks your card. Send them your new or renewed card from here.'),
    ).toBeTruthy();
    expect(screen.getByText('Add your card')).toBeTruthy();
    expect(screen.queryByPlaceholderText('DD/MM/YYYY', { exact: false })).toBeNull();
    await press('Save changes');
    expect(adminWrites().map(([name]) => name)).toEqual(['admin_save_member']);
  });

  it('shows an admin their own roles without letting them add or remove one (Matt, 1 December 2026)', async () => {
    const admin = { ...p('admin'), extra_roles: ['committee' as const] };
    await openMember(admin);
    await press('Roles');
    expect(screen.getByText('Roles you hold')).toBeTruthy();
    expect(screen.getByText('Another admin adds or removes your roles. You can still choose which one shows first.')).toBeTruthy();
    expect(screen.queryByText('Roles they hold')).toBeNull();
    expect(screen.queryByText('Coach')).toBeNull();
    // Which role shows first is still theirs.
    expect(screen.getByText('Main role')).toBeTruthy();
    await press('Committee');
    await press('Save changes');
    expect(rpcsNamed('admin_save_member')[0][1]).toMatchObject({
      p_profile_id: admin.id,
      p_role: 'committee',
      p_extra_roles: ['admin'],
    });
  });

  it('says an athlete can’t also be an admin unless the club allows it', async () => {
    await openMember(p('athlete'));
    await press('Roles');
    await press('Admin');
    expect(screen.getAllByText('Admins can’t also be athletes. Club options can allow it.').length).toBeGreaterThan(0);
  });

  it('lets another admin make an adult athlete an admin when the club allows it (Matt, 1 December 2026)', async () => {
    await openMember(p('athlete'), { adminsCanBeAthletes: true });
    await press('Roles');
    await press('Admin');
    expect(screen.queryByText(/Admins can’t also be athletes/)).toBeNull();
  });

  // Matt, 18 December 2026: the first admin, with no date of birth on record,
  // was given the athlete role by another admin and the save was refused with
  // the date's field on another tab. The page now says so and goes there.
  describe('another admin adding the athlete role to an admin with no date of birth', () => {
    const OTHER_ADMIN: Profile = {
      ...p('admin'),
      id: 'first-admin',
      full_name: 'First Admin',
      date_of_birth: null,
      declared_date_of_birth: null,
    };

    it('asks for their date of birth as soon as Athlete is ticked', async () => {
      await openMember(OTHER_ADMIN, { adminsCanBeAthletes: true });
      await press('Roles');
      await press('Athlete');
      expect(
        screen.getAllByText(
          'Add their date of birth under Checks, checked against PlayHQ or ID, before they can be an athlete.',
        ).length,
      ).toBeGreaterThan(0);
      expect(fieldFor('Date of birth').props.value).toBe('');
    });

    it('refuses the save before sending anything, and says where to add it', async () => {
      await openMember(OTHER_ADMIN, { adminsCanBeAthletes: true });
      await press('Roles');
      await press('Athlete');
      await press('Save changes');
      expect(
        screen.getAllByText(
          'Add their date of birth under Checks, checked against PlayHQ or ID, before they can be an athlete.',
        ).length,
      ).toBeGreaterThan(1);
      expect(adminWrites()).toEqual([]);
      expect(back).not.toHaveBeenCalled();
    });

    it('saves the date first and then the athlete role once it is added', async () => {
      await openMember(OTHER_ADMIN, { adminsCanBeAthletes: true });
      await press('Roles');
      await press('Athlete');
      await typeInto('Date of birth', '05/05/1985');
      expect(screen.queryByText(/^Add their date of birth under Checks/)).toBeNull();
      await press('Save changes');
      expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member']);
      expect(adminWrites()[0][1]).toMatchObject({ p_profile_id: 'first-admin', p_date_of_birth: '1985-05-05' });
      expect(savedMember()).toMatchObject({ p_role: 'admin', p_extra_roles: ['athlete'] });
      expect(back).toHaveBeenCalledTimes(1);
    });

    it('asks a guest’s date of birth the same way', async () => {
      await openMember({ ...p('guest'), id: 'dobless-guest', date_of_birth: null, declared_date_of_birth: null });
      await press('Save changes');
      expect(
        screen.getAllByText(
          'Add their date of birth under Checks, checked against PlayHQ or ID, before they can be a guest.',
        ).length,
      ).toBeGreaterThan(0);
      expect(adminWrites()).toEqual([]);
    });
  });

  it('still lets an admin tick roles for someone else', async () => {
    await openMember(p('coach'));
    await press('Roles');
    expect(screen.getByText('Roles they hold')).toBeTruthy();
    expect(screen.queryByText('Roles you hold')).toBeNull();
  });

  it('sends the coach title chosen for each group', async () => {
    await openMember(p('coach'), {
      placements: [{ team_id: SQUAD.id, team_role: 'coach', coach_title: 'head_coach', selection: null }],
    });
    expect(screen.getByText(/^Their title in the app: Head Coach, Open Squad\./)).toBeTruthy();
    await pressInSection('Head or assistant coach in Open Squad', 'Assistant Coach');
    expect(screen.getByText(/^Their title in the app: Assistant Coach, Open Squad\./)).toBeTruthy();
    await press('Save changes');
    expect(savedMember()!.p_teams).toEqual([
      { team_id: SQUAD.id, team_role: 'coach', coach_title: 'assistant_coach', selection: null },
    ]);
  });

  it('takes a member out of a squad’s teams when they leave the squad', async () => {
    await openMember(p('athlete'), {
      placements: [
        { team_id: SQUAD.id, team_role: 'athlete', coach_title: null, selection: null },
        { team_id: SQUAD_TEAM.id, team_role: 'athlete', coach_title: null, selection: 'training_partner' },
      ],
    });
    expect(screen.getByText('Selected in Open A as')).toBeTruthy();
    expect(isChosen(inSection('Selected in Open A as', 'Training partner'))).toBe(true);
    await pressInSection('Squads', 'Open Squad');
    expect(screen.queryByText('Selected in Open A as')).toBeNull();
    await press('Save changes');
    expect(savedMember()!.p_teams).toEqual([]);
  });

  describe('one squad and one team at a time for an athlete (Matt, 20 November 2026)', () => {
    const OPEN_B: Team = { ...SQUAD_TEAM, id: 'team-open-b', name: 'Open B', sort_order: 2 };
    const OTHER_SQUAD: Team = { ...SQUAD, id: 'squad-u20', name: '20 & Under Squad', sort_order: 3 };
    const U20_TEAM: Team = { ...SQUAD_TEAM, id: 'team-u20', name: '20 & Under', squad_id: OTHER_SQUAD.id, sort_order: 4 };
    const NEXT_SQUAD: Team = { ...SQUAD, id: 'squad-next', name: 'Open Squad 2027', season: 2027, sort_order: 5 };
    const teams = [SQUAD, SQUAD_TEAM, OPEN_B, OTHER_SQUAD, U20_TEAM, NEXT_SQUAD];

    it('picking another team moves the athlete from the one they were in', async () => {
      await openMember(p('athlete'), {
        teams,
        placements: [
          { team_id: SQUAD.id, team_role: 'athlete', coach_title: null, selection: null },
          { team_id: SQUAD_TEAM.id, team_role: 'athlete', coach_title: null, selection: 'touring' },
        ],
      });
      await pressInSection('Teams', 'Open B');
      expect(screen.queryByText('Selected in Open A as')).toBeNull();
      expect(screen.getByText('Selected in Open B as')).toBeTruthy();
      await press('Save changes');
      expect(savedMember()!.p_teams).toEqual([
        { team_id: SQUAD.id, team_role: 'athlete', coach_title: null, selection: null },
        { team_id: OPEN_B.id, team_role: 'athlete', coach_title: null, selection: 'touring' },
      ]);
    });

    it('picking another squad moves them out of the old squad and its teams', async () => {
      await openMember(p('athlete'), {
        teams,
        placements: [
          { team_id: SQUAD.id, team_role: 'athlete', coach_title: null, selection: null },
          { team_id: SQUAD_TEAM.id, team_role: 'athlete', coach_title: null, selection: 'touring' },
        ],
      });
      await pressInSection('Squads', OTHER_SQUAD.name);
      await press('Save changes');
      expect(savedMember()!.p_teams).toEqual([
        { team_id: OTHER_SQUAD.id, team_role: 'athlete', coach_title: null, selection: null },
      ]);
    });

    it('next season’s squad is kept alongside this season’s', async () => {
      await openMember(p('athlete'), {
        teams,
        placements: [{ team_id: SQUAD.id, team_role: 'athlete', coach_title: null, selection: null }],
      });
      await pressInSection('Squads', NEXT_SQUAD.name);
      await press('Save changes');
      expect((savedMember()!.p_teams as Placement[]).map((t) => t.team_id)).toEqual([SQUAD.id, NEXT_SQUAD.id]);
    });

    it('a coach can be in more than one team', async () => {
      await openMember(p('coach'), {
        teams,
        placements: [
          { team_id: SQUAD.id, team_role: 'coach', coach_title: 'head_coach', selection: null },
          { team_id: SQUAD_TEAM.id, team_role: 'coach', coach_title: 'head_coach', selection: null },
        ],
      });
      await pressInSection('Teams', 'Open B');
      await press('Save changes');
      expect((savedMember()!.p_teams as Placement[]).map((t) => t.team_id)).toEqual([
        SQUAD.id,
        SQUAD_TEAM.id,
        OPEN_B.id,
      ]);
    });
  });

  it('adds an extra role and picks which role they hold in each squad', async () => {
    await openMember(p('athlete'), {
      placements: [{ team_id: SQUAD.id, team_role: 'athlete', coach_title: null, selection: null }],
    });
    await pressInSection('Roles they hold', 'Coach');
    expect(screen.getByText('Role in Open Squad')).toBeTruthy();
    await pressInSection('Role in Open Squad', 'Coach');
    // A coach needs a check: the card fields appear.
    expect(screen.getByText('Working With Children Check')).toBeTruthy();
    await press('Save changes');
    const saved = savedMember()!;
    expect(saved.p_role).toBe('athlete');
    expect(saved.p_extra_roles).toEqual(['coach']);
    expect(saved.p_teams).toEqual([
      { team_id: SQUAD.id, team_role: 'coach', coach_title: 'head_coach', selection: null },
    ]);
  });

  describe('a committee member who holds another role', () => {
    it.each<[string, AppRole]>([
      ['coaches', 'coach'],
      ['manages a team', 'manager'],
      ['plays', 'athlete'],
      ['is a parent', 'guardian'],
    ])('stays on the committee when they also %s', async (_l, extra) => {
      await openMember(p('committee'));
      await pressInSection('Roles they hold', roleLabels[extra]);
      expect(isChosen(inSection('Roles they hold', 'Committee'))).toBe(true);
      expect(isChosen(inSection('Roles they hold', roleLabels[extra]))).toBe(true);
      await press('Save changes');
      expect(savedMember()).toMatchObject({ p_role: 'committee', p_extra_roles: [extra] });
    });

    it('puts a committee member who coaches in a squad as its coach', async () => {
      await openMember(p('committee'));
      await pressInSection('Roles they hold', 'Coach');
      await pressInSection('Squads', 'Open Squad');
      await press('Save changes');
      expect(savedMember()).toMatchObject({
        p_role: 'committee',
        p_extra_roles: ['coach'],
        p_teams: [{ team_id: SQUAD.id, team_role: 'coach', coach_title: 'head_coach', selection: null }],
      });
    });

    it('offers Main role only once they hold two, and keeps both when it changes', async () => {
      await openMember(p('committee'));
      expect(screen.queryByText('Main role')).toBeNull();
      await pressInSection('Roles they hold', 'Coach');
      expect(optionsUnder('Main role')).toEqual(['Committee', 'Coach']);
      await pressInSection('Main role', 'Coach');
      await press('Save changes');
      expect(savedMember()).toMatchObject({ p_role: 'coach', p_extra_roles: ['committee'] });
    });

    it('takes the committee role away only when it is unticked', async () => {
      await openMember({ ...p('committee'), extra_roles: ['coach'] });
      await pressInSection('Roles they hold', 'Committee');
      await press('Save changes');
      expect(savedMember()).toMatchObject({ p_role: 'coach', p_extra_roles: [] });
    });
  });

  it('makes a guest a coach in one tick, since a guest’s role is held alone', async () => {
    await openMember({ ...p('guest'), extra_roles: [] });
    await pressInSection('Roles they hold', 'Coach');
    expect(isChosen(inSection('Roles they hold', 'Guest'))).toBe(false);
    expect(screen.queryByText('Guests can’t have another role.')).toBeNull();
  });

  it('refuses a role combination the club doesn’t allow before sending anything', async () => {
    await openMember(p('athlete'));
    await pressInSection('Roles they hold', 'Manager');
    // Shown under Roles they hold, and in Overview's Needs attention.
    expect(screen.getAllByText('Athletes can’t also be managers.')).toHaveLength(2);
    await press('Save changes');
    // And now above the buttons too.
    expect(screen.getAllByText('Athletes can’t also be managers.')).toHaveLength(3);
    expect(adminWrites()).toEqual([]);
    expect(back).not.toHaveBeenCalled();
  });

  it('refuses a guest saved with another role', async () => {
    // Ticking can't make this (a guest's role is held alone), but older records might hold it.
    await openMember({ ...p('guest'), extra_roles: ['coach'] });
    await press('Save changes');
    expect(screen.getAllByText('Guests can’t have another role.').length).toBeGreaterThan(0);
    expect(adminWrites()).toEqual([]);
  });

  it.each([
    ['a date of birth that isn’t a real day', 'Date of birth', '31/02/2010', 'Enter the date of birth as DD/MM/YYYY.'],
    ['a date of birth written the wrong way', 'Date of birth', '2010-02-01', 'Enter the date of birth as DD/MM/YYYY.'],
  ])('refuses %s', async (_l, label, value, message) => {
    await openMember(p('athlete'));
    await typeInto(label, value);
    await press('Save changes');
    expect(screen.getByText(message)).toBeTruthy();
    expect(adminWrites()).toEqual([]);
  });

  it('has no card fields to type in: the card is recorded in the steps that check it', async () => {
    await openMember(p('coach'));
    expect(screen.queryByPlaceholderText('As on the card')).toBeNull();
    // The only dates typed on a coach's page are an exemption's, and none is chosen.
    expect(screen.queryByPlaceholderText('DD/MM/YYYY')).toBeNull();
    expect(screen.getByText('1234567A')).toBeTruthy();
    expect(screen.getByText('30/06/2029')).toBeTruthy();
  });

  it('saves with the card as it is on record, even one recorded earlier with a longer expiry', async () => {
    await openMember({ ...p('coach'), wwcc_expires_on: '2030-03-01' });
    await press('Save changes');
    expect(adminWrites()[0]).toEqual([
      'admin_set_member_details',
      { p_profile_id: 'coach', p_date_of_birth: '1990-05-05', p_wwcc_number: '1234567A', p_wwcc_expires_on: '2030-03-01' },
    ]);
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member']);
  });

  it('saves someone with no card without one', async () => {
    await openMember({ ...p('coach'), wwcc_number: null, wwcc_expires_on: null });
    await press('Save changes');
    expect(adminWrites()[0][1]).toMatchObject({ p_wwcc_number: '', p_wwcc_expires_on: null });
  });

  it.each([
    ['details', 'admin_set_member_details', ['admin_set_member_details']],
    ['member', 'admin_save_member', ['admin_set_member_details', 'admin_save_member']],
  ])('stops and shows the database’s refusal when saving the %s fails', async (_l, rpc, sent) => {
    await openMember({ ...p('committee'), title: null }, { rpcErrors: { [rpc]: 'Refused by the database' } });
    await typeInto('Title', 'Secretary');
    await press('Save changes');
    expect(screen.getByText('Refused by the database')).toBeTruthy();
    expect(writeNames()).toEqual(sent);
    expect(back).not.toHaveBeenCalled();
  });

  it('sets a committee member’s title after saving the member', async () => {
    await openMember(p('committee'));
    await typeInto('Title', 'Treasurer');
    await press('Save changes');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member', 'admin_set_member_title']);
    expect(rpcsNamed('admin_set_member_title')[0][1]).toEqual({ p_profile_id: 'committee', p_title: 'Treasurer' });
  });

  it('leaves the title alone when it hasn’t changed, and never offers one to a coach', async () => {
    await openMember({ ...p('committee'), title: 'Treasurer' });
    expect(fieldFor('Title').props.value).toBe('Treasurer');
    await press('Save changes');
    expect(writeNames()).not.toContain('admin_set_member_title');
  });

  it('gives a coach no Title field', async () => {
    await openMember(p('coach'));
    expect(screen.queryByText('Title')).toBeNull();
  });

  it('shows a title refusal and stays on the page', async () => {
    await openMember(p('committee'), { rpcErrors: { admin_set_member_title: 'Keep the title under 40 characters' } });
    await typeInto('Title', 'Treasurer');
    await press('Save changes');
    expect(screen.getByText('Keep the title under 40 characters')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('makes a physio the Head Physio after saving the member', async () => {
    await openMember(p('physio'));
    expect(screen.getByText(/^Looks after the athletes in the/)).toBeTruthy();
    await pressInSection('Physio title', 'Head Physio');
    expect(screen.getByText('Looks after every athlete, whether or not they are in a squad or team.')).toBeTruthy();
    await press('Save changes');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member', 'admin_set_head_physio']);
    expect(rpcsNamed('admin_set_head_physio')[0][1]).toEqual({ p_profile_id: 'physio', p_on: true });
  });

  it('ends Head Physio when the member is no longer a physio', async () => {
    await openMember(morePersonas.headPhysio.profile);
    await pressInSection('Roles they hold', 'Coach');
    await pressInSection('Roles they hold', 'Physio');
    expect(screen.queryByText('Physio title')).toBeNull();
    await press('Save changes');
    expect(rpcsNamed('admin_set_head_physio')[0][1]).toEqual({ p_profile_id: 'head-physio', p_on: false });
  });

  it('sends no Head Physio change when nothing changed', async () => {
    await openMember(morePersonas.headPhysio.profile);
    await press('Save changes');
    expect(writeNames()).not.toContain('admin_set_head_physio');
  });
});

// ---------------------------------------------------------------------------
// Approving, not approving and removing access

const PENDING_CHILD: Profile = {
  ...p('pending'),
  id: 'pending-child',
  full_name: 'Pending Child',
  role: 'guest',
  requested_role: 'athlete',
  requested_team_id: SQUAD.id,
  date_of_birth: null,
  declared_date_of_birth: '2012-04-01',
  guardian_email: 'parent@example.test',
  wwcc_number: null,
  wwcc_expires_on: null,
};

describe('approving a request', () => {
  it('starts from what they asked for and approves a child with their checked date of birth and a verified guardian', async () => {
    await openMember(PENDING_CHILD, { people: [GUARDIAN, UNVERIFIED_GUARDIAN] });
    expect(isChosen(inSection('Roles they hold', 'Athlete'))).toBe(true);
    expect(isChosen(inSection('Squads', 'Open Squad'))).toBe(true);
    // The field starts from the date they entered at Join, marked as not yet checked.
    expect(fieldFor('Date of birth').props.value).toBe('01/04/2012');
    expect(
      screen.getByText(
        'The date they entered when they asked to join. Check it against PlayHQ or ID before you save.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/^Use the date they entered/)).toBeNull();
    expect(
      screen.getByText('Under 18, so their app stays locked until a verified parent or guardian is linked.'),
    ).toBeTruthy();
    // The search starts from the email the child gave, so only that guardian matches.
    expect(fieldFor('Add a guardian').props.value).toBe('parent@example.test');
    expect(screen.queryByText('Unverified Parent · parent2@example.test (not verified)')).toBeNull();
    // Each match shows their email, to tell apart parents with the same name.
    await press('Sample guardian · parent@example.test');
    expect(screen.getByText('Sample guardian  ✕')).toBeTruthy();
    expect(screen.getByText('Reason for the change (optional)')).toBeTruthy();

    await press('Approve');
    expect(adminWrites()).toEqual([
      [
        'admin_set_member_details',
        { p_profile_id: 'pending-child', p_date_of_birth: '2012-04-01', p_wwcc_number: '', p_wwcc_expires_on: null },
      ],
      [
        'admin_save_member',
        {
          p_profile_id: 'pending-child',
          p_role: 'athlete',
          p_status: 'approved',
          p_teams: [{ team_id: SQUAD.id, team_role: 'athlete', coach_title: null, selection: null }],
          p_rejection_reason: null,
          p_under_17: true,
          p_guardian_ids: ['guardian'],
          p_extra_roles: [],
          p_guardian_reason: '',
        },
      ],
    ]);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('notes a different date from the one they gave', async () => {
    await openMember(PENDING_CHILD);
    await typeInto('Date of birth', '02/04/2012');
    expect(screen.getByText('Not the date they gave (01/04/2012).')).toBeTruthy();
    expect(screen.queryByText(/^Use the date they entered/)).toBeNull();
    expect(screen.queryByText(/^The date they entered when they asked to join/)).toBeNull();
  });

  it('puts the date they entered back when the field is cleared', async () => {
    await openMember(PENDING_CHILD);
    await typeInto('Date of birth', '');
    expect(
      screen.getByText('Check their date of birth against PlayHQ or ID and add it before you approve them.'),
    ).toBeTruthy();
    await press('Use the date they entered: 01/04/2012');
    expect(fieldFor('Date of birth').props.value).toBe('01/04/2012');
  });

  // Only an athlete and a guest are approved on a date of birth (the database
  // refuses either without one an admin has checked), so only they have the
  // field, and nobody else ever has the date they entered saved as checked.
  it.each<AppRole>(['guardian', 'coach', 'manager', 'physio', 'committee', 'statistician', 'admin'])(
    'never fills in the date they entered for someone asking to be a %s',
    async (asked) => {
      await openMember({
        ...PENDING_CHILD,
        id: 'pending-adult',
        requested_role: asked,
        requested_team_id: null,
        declared_date_of_birth: '1980-04-01',
        guardian_email: null,
      });
      expect(screen.queryByText('Date of birth')).toBeNull();
      await press('Approve');
      const details = adminWrites().find(([name]) => name === 'admin_set_member_details');
      expect(details?.[1]).toMatchObject({ p_date_of_birth: null });
    },
  );

  it('starts a guest’s date of birth from the date they entered, so a guest can be approved', async () => {
    const PENDING_GUEST: Profile = {
      ...PENDING_CHILD,
      id: 'pending-guest',
      requested_role: 'guest',
      requested_team_id: null,
      declared_date_of_birth: '1980-04-01',
      guardian_email: null,
    };
    await openMember(PENDING_GUEST);
    expect(fieldFor('Date of birth').props.value).toBe('01/04/1980');
    expect(
      screen.getByText(
        'The date they entered when they asked to join. Check it against PlayHQ or ID before you save.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('18 or over.')).toBeTruthy();
    // A guest never has parents and guardians to link.
    expect(screen.queryByText('Parents and guardians')).toBeNull();
    await press('Approve');
    const details = adminWrites().find(([name]) => name === 'admin_set_member_details');
    expect(details?.[1]).toMatchObject({ p_date_of_birth: '1980-04-01' });
    expect(savedMember()).toMatchObject({ p_role: 'guest', p_under_17: false, p_guardian_ids: [] });
  });

  it('says a guest under 18 can’t be approved as a guest', async () => {
    await openMember({ ...PENDING_CHILD, id: 'young-guest', requested_role: 'guest', requested_team_id: null });
    expect(fieldFor('Date of birth').props.value).toBe('01/04/2012');
    expect(
      screen.getByText(
        'Under 18. Guests must be 18 or over: approve them as an athlete with a parent or guardian linked instead.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText('Parents and guardians')).toBeNull();
  });

  it('starts from the date they entered once an admin makes them an athlete', async () => {
    await openMember({ ...PENDING_CHILD, id: 'asked-as-parent', requested_role: 'guardian', requested_team_id: null });
    expect(screen.queryByText('Date of birth')).toBeNull();
    await pressInSection('Roles they hold', 'Athlete');
    await pressInSection('Roles they hold', 'Guardian');
    expect(fieldFor('Date of birth').props.value).toBe('01/04/2012');
  });

  it('keeps a checked date of birth rather than the one they entered', async () => {
    await openMember({ ...p('athlete'), date_of_birth: '1990-05-06', declared_date_of_birth: '1991-01-01' });
    expect(fieldFor('Date of birth').props.value).toBe('06/05/1990');
    expect(screen.queryByText(/^The date they entered when they asked to join/)).toBeNull();
    expect(screen.getByText('Not the date they gave (01/01/1991).')).toBeTruthy();
  });

  it('never links a guardian who hasn’t been verified', async () => {
    await openMember(PENDING_CHILD, { people: [UNVERIFIED_GUARDIAN] });
    await typeInto('Add a guardian', 'unverified');
    await press('Unverified Parent · parent2@example.test (not verified)');
    expect(
      screen.getByText(
        'Verify Unverified Parent first, with their code in person or against PlayHQ, from their own page.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText('Unverified Parent  ✕')).toBeNull();
    expect(screen.getByText('No guardians linked yet.')).toBeTruthy();
  });

  it('says when no guardians are approved yet', async () => {
    await openMember(PENDING_CHILD, { people: [] });
    expect(screen.getByText(/^No approved guardians yet\./)).toBeTruthy();
    expect(screen.queryByText('Add a guardian')).toBeNull();
  });

  it('shows the database’s refusal, such as a child with no guardian, and stays on the page', async () => {
    await openMember(PENDING_CHILD, {
      rpcErrors: { admin_save_member: 'Link at least one verified guardian before approving an athlete under 18' },
    });
    await press('Approve');
    expect(
      screen.getByText('Link at least one verified guardian before approving an athlete under 18'),
    ).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('shows the database’s refusal for someone under 13, and stays on the page to decline them', async () => {
    const UNDER_13 = { ...PENDING_CHILD, id: 'under-13', declared_date_of_birth: '2014-04-01' };
    const refusal = "They're under 13. FirstPass HQ is for members aged 13 and over, so decline their request";
    await openMember(UNDER_13, { rpcErrors: { admin_save_member: refusal } });
    await press('Approve');
    expect(screen.getByText(refusal)).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('shows who recorded a checked date of birth', async () => {
    await openMember(p('athlete'), {
      dobRecord: { recorded_by_name: 'Other admin', recorded_at: '2026-09-01T00:00:00Z' },
    });
    expect(screen.getByText(/^Recorded by Other admin on /)).toBeTruthy();
    await typeInto('Date of birth', '06/05/1990');
    expect(screen.queryByText(/^Recorded by Other admin on /)).toBeNull();
  });

  it.each<[string, PersonaName, string, string]>([
    ['turning a request down', 'pending', "Don't approve", 'Choose a reason before turning this request down.'],
    ['removing access', 'committee', 'Remove access', 'Choose a reason before removing access.'],
  ])('needs a reason before %s, and sends nothing without one', async (_l, who, button, message) => {
    await openMember(p(who));
    await press(button);
    expect(screen.getByText(message)).toBeTruthy();
    expect(writeNames()).toEqual([]);
    expect(back).not.toHaveBeenCalled();
  });

  it('turns a request down with the reason chosen', async () => {
    await openMember(p('pending'));
    await pressInSection('Reason if not approving', 'Not registered with the club');
    await press("Don't approve");
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member']);
    expect(savedMember()).toMatchObject({
      p_profile_id: 'pending',
      p_status: 'rejected',
      p_rejection_reason: 'not_registered',
    });
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('keeps a turned-down request’s reason and lets the admin change it', async () => {
    await openMember({ ...p('rejected') });
    expect(screen.queryByText("Don't approve")).toBeNull();
    expect(isChosen(inSection('Reason if not approving', 'Not registered with the club'))).toBe(true);
    await pressInSection('Reason if not approving', "PlayHQ email doesn't match");
    await press('Save reason');
    expect(savedMember()).toMatchObject({ p_status: 'rejected', p_rejection_reason: 'playhq_email_mismatch' });
  });

  it('removes an approved member’s access with a reason, and sets no title on the way out', async () => {
    await openMember(p('committee'));
    await typeInto('Title', 'Treasurer');
    await pressInSection('Reason if removing access', 'Other');
    await press('Remove access');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member']);
    expect(savedMember()).toMatchObject({
      p_profile_id: 'committee',
      p_role: 'committee',
      p_status: 'rejected',
      p_rejection_reason: 'other',
    });
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('saves a temporary helper for now while they accept their exemption', async () => {
    const helper: Profile = { ...p('volunteer'), status: 'pending', requested_role: 'volunteer' };
    await openMember(helper, { acknowledgedAt: '2026-10-12T03:00:00Z' });
    expect(screen.getByText(`Accepted ${localDay('2026-10-12T03:00:00Z')}`)).toBeTruthy();
    await press('Save for now');
    expect(savedMember()).toMatchObject({ p_profile_id: 'volunteer', p_role: 'volunteer', p_status: 'pending' });
  });
});

// ---------------------------------------------------------------------------
// Temporary helpers' task and dates

describe('a temporary helper’s task and dates', () => {
  it('saves a changed task and dates before the member', async () => {
    await openMember(p('volunteer'));
    expect(screen.getByText('Not accepted yet')).toBeTruthy();
    await typeInto('What they’ll help with', 'Sausage sizzle');
    await typeInto('Last day', '01/11/2026');
    await press('Save changes');
    expect(writeNames()).toEqual([
      'admin_set_member_details',
      'admin_set_volunteer_details',
      'admin_save_member',
    ]);
    expect(rpcsNamed('admin_set_volunteer_details')[0][1]).toEqual({
      p_profile_id: 'volunteer',
      p_task: 'Sausage sizzle',
      p_from: '2026-10-01',
      p_until: '2026-11-01',
    });
  });

  it('sends nothing for the task and dates when they haven’t changed', async () => {
    await openMember(p('volunteer'));
    await press('Save changes');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member']);
  });

  it('refuses a day that isn’t a date', async () => {
    await openMember(p('volunteer'));
    await typeInto('Last day', '32/10/2026');
    await press('Save changes');
    expect(screen.getByText('Enter their first and last day as DD/MM/YYYY.')).toBeTruthy();
    expect(adminWrites()).toEqual([]);
  });

  it('shows the database’s refusal of the dates and saves nothing more', async () => {
    await openMember(p('volunteer'), {
      rpcErrors: { admin_set_volunteer_details: 'Their check doesn’t cover every day they’ll help' },
    });
    await typeInto('Last day', '30/11/2026');
    await press('Save changes');
    expect(screen.getByText('Their check doesn’t cover every day they’ll help')).toBeTruthy();
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_set_volunteer_details']);
  });
});

// ---------------------------------------------------------------------------
// Exemptions from the check

// Which rule applies is chosen in steps of its own (screening-screen.test.tsx):
// the member's page shows what their record says and opens those steps.
describe('which rule applies, on the member’s page', () => {
  let push: jest.SpyInstance;
  beforeEach(() => {
    push = jest.spyOn(router, 'push').mockImplementation(() => {});
  });
  afterEach(() => push.mockRestore());
  const opened = () => push.mock.calls.map(([to]) => to);
  const OLD_CHIPS = [
    'Has a check',
    'Needs a check',
    'Exempt',
    'Parent volunteer',
    'Under-18 volunteer',
    'Short-term visitor',
    'National event or tour',
  ];

  it.each<[string, PersonaName, string]>([
    ['a coach', 'coach', 'coach'],
    ['a manager', 'manager', 'manager'],
    ['a physio', 'physio', 'physio'],
    ['a statistician', 'statistician', 'statistician'],
    ['a committee member', 'committee', 'committee'],
    ['a temporary helper', 'volunteer', 'volunteer'],
  ])('opens the steps for %s, with their roles', async (_label, persona, roles) => {
    await openMember(p(persona));
    // Nothing about exemptions is typed on the page any more.
    for (const chip of OLD_CHIPS) expect(screen.queryByText(chip)).toBeNull();
    expect(screen.getByText(/Short steps show what can apply to them/)).toBeTruthy();
    await press('Which rule applies?');
    expect(opened()).toEqual([{ pathname: '/admin/screening', params: { id: p(persona).id, roles } }]);
  });

  it('passes roles changed on the page and not saved yet', async () => {
    await openMember(p('committee'));
    await pressInSection('Roles they hold', 'Statistician');
    await press('Which rule applies?');
    expect(opened()[0].params.roles).toBe('committee,statistician');
  });

  it.each<[string, PersonaName]>([
    ['an athlete', 'athlete'],
    ['a parent', 'guardian'],
    ['a guest', 'guest'],
  ])('has nothing to choose for %s', async (_label, persona) => {
    await openMember(p(persona));
    expect(screen.queryByText('Which rule applies?')).toBeNull();
  });

  it('leaves an admin’s own to another admin', async () => {
    await openMember(p('admin'));
    expect(screen.queryByText('Which rule applies?')).toBeNull();
    expect(screen.getByText('Another admin needs to exempt you.')).toBeTruthy();
  });

  it('never sends an exemption when the member is saved', async () => {
    await openMember(p('committee'));
    await press('Save changes');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member']);
  });
});

describe('a committee member or admin exempt with a reason', () => {
  const exempted = (): Profile => ({
    ...p('committee'),
    wwcc_number: null,
    wwcc_expires_on: null,
    wwcc_exempt_reason: 'Treasurer only',
    wwcc_exempted_by: 'admin',
    wwcc_exempted_at: '2026-09-01T00:00:00Z',
  });

  it('shows the reason and who gave it in place of a card, and offers to change it', async () => {
    await openMember(exempted(), { people: [p('admin')] });
    expect(
      screen.getByText(
        `Exempt, with a reason: Treasurer only. Exempted by Sample admin on ${localDay('2026-09-01T00:00:00Z')}.`,
      ),
    ).toBeTruthy();
    expect(screen.queryByText('Add and check their card')).toBeNull();
    expect(screen.getByText('Change which rule applies')).toBeTruthy();
    expect(screen.queryByText('Which rule applies?')).toBeNull();
  });

  it('keeps the exemption when the member is saved', async () => {
    await openMember(exempted());
    await press('Save changes');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member']);
  });

  it('ends the exemption, before saving, when they take a role that can’t be exempt', async () => {
    await openMember(exempted());
    await pressInSection('Roles they hold', 'Coach');
    // A coach is never exempt with a reason: the page asks for their card again.
    expect(screen.queryByText(/^Exempt, with a reason/)).toBeNull();
    await press('Save changes');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_set_wwcc_exemption', 'admin_save_member']);
    expect(rpcsNamed('admin_set_wwcc_exemption')[0][1]).toEqual({ p_profile_id: 'committee', p_reason: '' });
  });

  it('stops before saving the member when ending it is refused', async () => {
    await openMember(exempted(), { rpcErrors: { admin_set_wwcc_exemption: 'Only admins can exempt members from the check' } });
    await pressInSection('Roles they hold', 'Coach');
    await press('Save changes');
    expect(screen.getByText('Only admins can exempt members from the check')).toBeTruthy();
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_set_wwcc_exemption']);
  });

  it('shows an exemption recorded in the steps at once, without loading again', async () => {
    await openMember(p('committee'), { people: [p('admin')] });
    expect(screen.queryByText(/^Exempt, with a reason/)).toBeNull();
    await act(async () => {
      tellMemberChanged('committee', {
        wwcc_exempt_reason: 'Secretary only',
        wwcc_exempted_by: 'admin',
        wwcc_exempted_at: '2026-10-18T02:00:00Z',
      });
    });
    expect(screen.getByText(/^Exempt, with a reason: Secretary only\. Exempted by Sample admin on /)).toBeTruthy();
    expect(screen.getByText('Change which rule applies')).toBeTruthy();
  });
});

describe('statisticians and the check', () => {
  const statistician = (): Profile => ({ ...p('statistician'), role: 'statistician', extra_roles: [] });

  it('asks for a statistician’s check and explains the rules', async () => {
    await openMember(statistician());
    expect(screen.getByText('Working With Children Check')).toBeTruthy();
    expect(screen.getByText(/Coaches, managers, physios, statisticians, temporary helpers/)).toBeTruthy();
    expect(screen.getByText(/statistician with a reason, such as a statistician who only records opens games/)).toBeTruthy();
    expect(screen.getByText(/Choose it under Which rule applies\?, and they accept a declaration/)).toBeTruthy();
    expect(screen.getByText('Which rule applies?')).toBeTruthy();
  });

  it('shows a statistician’s reason in place of a card', async () => {
    await openMember({ ...statistician(), wwcc_exempt_reason: 'Opens games only, from video' });
    expect(screen.getByText(/^Exempt, with a reason: Opens games only, from video\./)).toBeTruthy();
    expect(screen.queryByText('Add and check their card')).toBeNull();
  });
});

describe('volunteer exemptions for coaches, managers and physios', () => {
  const OPEN_EXEMPTION: VolunteerExemption = {
    id: 'ex-1',
    profile_id: 'coach-guardian',
    basis: 'parent_volunteer',
    child_id: CHILD.id,
    child_name: 'Sample Child',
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
    event_name: null,
    organiser: null,
  };

  async function openWithExemption(extra: Partial<Profile> = {}) {
    const coachParent = { ...morePersonas.coachGuardian.profile, ...extra };
    await openMember(coachParent, {
      guardianships: [{ guardian_id: coachParent.id, athlete_id: CHILD.id }],
      people: [CHILD],
      exemptions: [
        OPEN_EXEMPTION,
        {
          ...OPEN_EXEMPTION,
          id: 'ex-0',
          basis: 'short_term_visitor',
          child_id: null,
          child_name: null,
          starts_on: '2026-01-01',
          ends_on: '2026-01-14',
          set_at: '2025-12-30T00:00:00Z',
          ended_at: '2026-01-15T00:00:00Z',
          ended_by_name: 'Other admin',
          end_note: 'Ended by itself',
        },
        // Someone else's: never shown on this page.
        { ...OPEN_EXEMPTION, id: 'ex-other', profile_id: 'someone-else', basis: 'under_18_volunteer' },
      ],
    });
  }

  it('shows the open exemption in place of a card, and earlier ones, and sends nothing when saved', async () => {
    await openWithExemption();
    expect(
      screen.getByText(
        `Parent volunteer for Sample Child: waiting for them to accept the declaration. Recorded by Sample admin on ${localDay('2026-09-01T00:00:00Z')}.`,
      ),
    ).toBeTruthy();
    expect(screen.queryByText('Card number')).toBeNull();
    expect(screen.getByText('Change which rule applies')).toBeTruthy();
    expect(
      screen.getByText(
        `Earlier: Short-term visitor, 01/01/2026 to 14/01/2026, recorded ${localDay('2025-12-30T00:00:00Z')}, ended ${localDay('2026-01-15T00:00:00Z')} by Other admin (Ended by itself)`,
      ),
    ).toBeTruthy();
    await press('Save changes');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member']);
  });

  it('ends the exemption when they no longer hold a role that needs one', async () => {
    await openWithExemption();
    await pressInSection('Roles they hold', 'Coach');
    await press('Save changes');
    expect(writeNames()).toEqual([
      'admin_set_member_details',
      'admin_end_volunteer_exemption',
      'admin_save_member',
    ]);
    expect(rpcsNamed('admin_end_volunteer_exemption')[0][1]).toEqual({
      p_profile_id: 'coach-guardian',
      p_note: 'No longer in a role that needs one',
    });
  });

  it('stops before saving the member when ending the exemption is refused', async () => {
    const coachParent = morePersonas.coachGuardian.profile;
    await openMember(coachParent, {
      exemptions: [OPEN_EXEMPTION],
      rpcErrors: { admin_end_volunteer_exemption: 'Only admins can end exemptions' },
    });
    await pressInSection('Roles they hold', 'Coach');
    await press('Save changes');
    expect(screen.getByText('Only admins can end exemptions')).toBeTruthy();
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_end_volunteer_exemption']);
    expect(back).not.toHaveBeenCalled();
  });

  it('reads their exemptions again when the steps record one, keeping what was changed on the page', async () => {
    const exemptions: VolunteerExemption[] = [];
    await openMember(p('coach'), { exemptions });
    expect(screen.getByText('Card number')).toBeTruthy();
    await pressInSection('Roles they hold', 'Guardian');
    (supabase.rpc as jest.Mock).mockClear();
    exemptions.push({
      ...OPEN_EXEMPTION,
      profile_id: 'coach',
      basis: 'short_term_visitor',
      child_id: null,
      child_name: null,
      starts_on: '2026-10-10',
      ends_on: '2026-10-23',
    });
    await act(async () => {
      tellScreeningChanged('coach');
    });
    await untilQuiet();
    expect(rpcCalls().map(([name]) => name)).toEqual(['admin_volunteer_exemptions']);
    expect(screen.getByText(/^Short-term visitor exemption: waiting for them to accept the declaration\./)).toBeTruthy();
    expect(screen.queryByText('Card number')).toBeNull();
    expect(isChosen(inSection('Roles they hold', 'Guardian'))).toBe(true);
    // Someone else's change is ignored.
    (supabase.rpc as jest.Mock).mockClear();
    await act(async () => {
      tellScreeningChanged('someone-else');
    });
    expect(rpcCalls()).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// A member's card on their page, and the button into the steps that check it
// (the steps themselves: wwcc-check-screen.test.tsx)

describe('a coach’s card on their page', () => {
  let push: jest.SpyInstance;
  beforeEach(() => {
    push = jest.spyOn(router, 'push').mockImplementation(() => {});
  });
  afterEach(() => push.mockRestore());

  const opened = () => push.mock.calls.map(([to]) => to);

  it('says what is still to do about it, and opens the steps to check it', async () => {
    await openMember(p('coach'), { people: [p('admin')] });
    expect(screen.getByText('Check not validated. Not registered with the Screening Unit.')).toBeTruthy();
    expect(toneOf(screen.getByText('Check not validated. Not registered with the Screening Unit.'))).toBe('attention');
    // Nothing about the check is typed on the page.
    expect(screen.queryByText('Name on the card')).toBeNull();
    expect(screen.queryByText('Record validation')).toBeNull();
    await press('Check their card again');
    expect(opened()).toEqual([{ pathname: '/admin/wwcc-check', params: { id: 'coach' } }]);
    expect(rpcsNamed('admin_validate_wwcc')).toEqual([]);
  });

  it.each<[string, Partial<Profile>, string]>([
    ['no card', { wwcc_number: null, wwcc_expires_on: null }, 'Add and check their card'],
    ['an expired card', { wwcc_expires_on: '2025-01-01' }, 'Record their renewed card'],
    ['a card that runs out within 60 days', { wwcc_expires_on: '2026-11-30' }, 'Record their renewed card'],
    ['a current card', {}, 'Check their card again'],
  ])('with %s the button is "%s"', async (_label, card, title) => {
    await openMember({ ...p('coach'), ...card });
    await press(title);
    expect(opened()).toEqual([{ pathname: '/admin/wwcc-check', params: { id: 'coach' } }]);
  });

  it('says a missing or expired card is a problem', async () => {
    await openMember(p('coachExpiredCheck'));
    expect(toneOf(screen.getByText('Working With Children Check expired 01/01/2025.'))).toBe('attention');
  });

  it('shows an earlier validation with who did it', async () => {
    await openMember(
      {
        ...p('coach'),
        wwcc_validated_at: '2026-06-01T00:00:00Z',
        wwcc_validated_by: 'other-admin',
        wwcc_validation_method: 'online',
        wwcc_card_name: 'Sam Coach',
        wwcc_unit_linked_at: '2026-06-02T00:00:00Z',
      },
      { people: [{ ...p('admin'), id: 'other-admin', full_name: 'Other Admin' }] },
    );
    expect(
      screen.getByText(
        `Checked online on ${localDay('2026-06-01T00:00:00Z')} by Other Admin. Name on card: Sam Coach. Registered with the Screening Unit on ${localDay('2026-06-02T00:00:00Z')}.`,
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/Check not validated/)).toBeNull();
  });

  it('asks another admin to check an admin’s own card, with no way into the steps', async () => {
    await openMember(p('admin'));
    expect(screen.getByText('Another admin needs to check your card.')).toBeTruthy();
    expect(screen.queryByText('Check their card again')).toBeNull();
    expect(screen.queryByText('Add and check their card')).toBeNull();
  });

  it('a guest’s optional card is no problem while there is none', async () => {
    await openMember(p('guest'));
    expect(screen.queryByText('No Working With Children Check recorded.')).toBeNull();
    await press('Add and check their card');
    expect(opened()).toEqual([{ pathname: '/admin/wwcc-check', params: { id: 'guest' } }]);
  });
});

// ---------------------------------------------------------------------------
// A card the member sent in themselves

describe('a card a paused coach sent in', () => {
  const lapsed = p('coachExpiredCheck');
  const sent = (extra: Partial<WwccSubmission> = {}): WwccSubmission => ({
    id: 'sub-1',
    profile_id: lapsed.id,
    member_name: lapsed.full_name ?? '',
    card_number: 'WWC7654321',
    expires_on: '2029-10-01',
    card_name: 'Sam Lapsed',
    submitted_at: '2026-10-17T00:00:00Z',
    ...extra,
  });

  it('shows what they sent and that it doesn’t count yet, and opens the steps to check it', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await openMember(lapsed, { submissions: [sent()] });
    expect(screen.getByText('Card they sent in')).toBeTruthy();
    expect(
      screen.getByText(
        `WWC7654321, expires 01/10/2029. Name on the card: Sam Lapsed. Sent ${localDay('2026-10-17T00:00:00Z')}.`,
      ),
    ).toBeTruthy();
    expect(toneOf(screen.getByText('It doesn’t count until you’ve checked it.'))).toBe('attention');
    // Accepting it or sending it back happens in the steps, not on the page.
    expect(screen.queryByText('Accept and validate')).toBeNull();
    expect(screen.queryByText('Send it back')).toBeNull();
    await press('Check the card they sent in');
    expect(push.mock.calls.map(([to]) => to)).toEqual([
      { pathname: '/admin/wwcc-check', params: { id: lapsed.id } },
    ]);
    expect(rpcsNamed('admin_accept_wwcc_submission', 'admin_return_wwcc_submission')).toEqual([]);
    push.mockRestore();
  });

  it('shows nothing when another member sent the card', async () => {
    await openMember(lapsed, { submissions: [sent({ profile_id: 'someone-else' })] });
    expect(screen.queryByText('Card they sent in')).toBeNull();
  });

  it('never offers an admin their own card to accept', async () => {
    // The database leaves an admin's own card out of the cards to check; the
    // page doesn't look for one on their own record either.
    const admin = p('admin');
    await openMember(admin, { submissions: [sent({ profile_id: admin.id })] });
    expect(screen.queryByText('Card they sent in')).toBeNull();
    expect(screen.queryByText('Check the card they sent in')).toBeNull();
    expect(screen.getByText('Add your card')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Correcting a date of birth to a younger one than they said (Matt, 14
// December 2026): a red flag, locked, a parent's email asked for, and a
// parent's account verified again.

/** A date of birth `years` years and `days` days before today, as YYYY-MM-DD. */
function yearsAgo(years: number, days = 0) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

describe('correcting a date of birth to a younger one', () => {
  // An adult athlete, approved, who is really a child.
  const ADULT_ATHLETE: Profile = { ...p('athlete'), id: 'taylor', full_name: 'Taylor Tall', date_of_birth: '1990-05-05' };

  it('warns that an adult corrected to under 18 is locked and flagged, and asks for a parent’s email', async () => {
    await openMember(ADULT_ATHLETE);
    expect(screen.queryByText('Parent or guardian’s email')).toBeNull();
    await typeInto('Date of birth', formatDate(yearsAgo(15, 30)));
    expect(
      screen.getByText(
        'They told the club they were born on 05/05/1990. Saving locks their app until a verified parent ' +
          'or guardian is linked. Every admin and Child Safety Officer is sent a safeguarding red flag: a ' +
          'child giving an older age must be handled with care.',
      ),
    ).toBeTruthy();
    await typeInto('Parent or guardian’s email', 'parent.tall@example.test');
    await press('Save changes');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_set_guardian_email', 'admin_save_member']);
    expect(rpcsNamed('admin_set_guardian_email')[0][1]).toEqual({
      p_profile_id: 'taylor',
      p_email: 'parent.tall@example.test',
    });
    expect(savedMember()).toMatchObject({ p_under_17: true, p_guardian_ids: [] });
  });

  it('sends no parent’s email when none is typed', async () => {
    await openMember(ADULT_ATHLETE);
    await typeInto('Date of birth', formatDate(yearsAgo(15, 30)));
    await press('Save changes');
    expect(writeNames()).toEqual(['admin_set_member_details', 'admin_save_member']);
  });

  it('says an approved member corrected to under 13 is locked until 13, whoever is linked', async () => {
    await openMember(ADULT_ATHLETE);
    await typeInto('Date of birth', formatDate(yearsAgo(12, 30)));
    expect(
      screen.getByText(
        'Under 13. FirstPass HQ is for members aged 13 and over, so their app stays locked until they turn 13, whoever is linked.',
      ),
    ).toBeTruthy();
    expect(screen.getByText(/Saving locks their app until they turn 13, whoever is linked to them\./)).toBeTruthy();
  });

  it('says nothing of a red flag for a date that crosses no line', async () => {
    await openMember(ADULT_ATHLETE);
    await typeInto('Date of birth', '06/05/1991');
    expect(screen.queryByText(/safeguarding red flag/)).toBeNull();
  });

  it('shows the database’s refusal of a date their roles can’t have, and stays', async () => {
    const refusal = 'Parents and guardians must be 18 or over. Change their roles and save first, then correct their date of birth';
    await openMember(ADULT_ATHLETE, { rpcErrors: { admin_set_member_details: refusal } });
    await typeInto('Date of birth', formatDate(yearsAgo(16)));
    await press('Save changes');
    expect(screen.getByText(refusal)).toBeTruthy();
    expect(writeNames()).toEqual(['admin_set_member_details']);
    expect(back).not.toHaveBeenCalled();
  });

  const correction: DobCorrection = {
    claimed_date_of_birth: '1990-05-05',
    date_of_birth: '2011-03-02',
    crossed: 'under_18',
    corrected_by_name: 'Other admin',
    corrected_at: '2026-12-01T03:00:00Z',
    needs_verifying: true,
  };

  it('shows each correction kept', async () => {
    await openMember({ ...ADULT_ATHLETE, date_of_birth: '2011-03-02' }, { corrections: [correction] });
    expect(
      screen.getByText(
        'Other admin corrected their date of birth to 02/03/2011 (under 18) on 01/12/2026. They had said 05/05/1990.',
      ),
    ).toBeTruthy();
  });

  it('won’t make a corrected account a parent’s until it is verified again', async () => {
    const corrected: Profile = { ...ADULT_ATHLETE, date_of_birth: '1985-01-01', verified_at: '2026-11-01T00:00:00Z' };
    await openMember(corrected, { corrections: [correction] });
    expect(screen.queryByText(parentAccountWarning)).toBeNull();
    await pressInSection('Roles they hold', roleLabels.guardian);
    expect(screen.getAllByText(parentAccountWarning).length).toBeGreaterThan(0);
    await press('Save changes');
    expect(writeNames()).toEqual([]);
    expect(back).not.toHaveBeenCalled();
  });

  it('lets a corrected account become a parent’s once verified again', async () => {
    const corrected: Profile = { ...ADULT_ATHLETE, date_of_birth: '1985-01-01', verified_at: '2026-11-01T00:00:00Z' };
    await openMember(corrected, { corrections: [correction] });
    await pressInSection('Roles they hold', roleLabels.guardian);
    await typeInto('Their code', '123456');
    await press('Check code');
    expect(rpcsNamed('admin_verify_member')).toHaveLength(1);
    expect(screen.queryByText(parentAccountWarning)).toBeNull();
    expect(screen.queryByText('Verify who they are')).toBeNull();
    await press('Save changes');
    expect(savedMember()).toMatchObject({ p_profile_id: 'taylor' });
  });
});

// ---------------------------------------------------------------------------
// Verifying who someone is

describe('verifying who someone is', () => {
  it('checks their code and then shows them as verified', async () => {
    await openMember(p('pending'));
    expect(screen.getByText('Not yet')).toBeTruthy();
    await typeInto('Their code', '123456');
    await press('Check code');
    expect(rpcsNamed('admin_verify_member')).toEqual([
      ['admin_verify_member', { p_profile_id: 'pending', p_code: '123456' }],
    ]);
    expect(screen.getByText(/^Yes, .*, code checked in person$/)).toBeTruthy();
    expect(screen.queryByText('Verify who they are')).toBeNull();
  });

  it('shows a wrong code and leaves them unverified', async () => {
    await openMember(p('pending'), { rpcErrors: { admin_verify_member: 'That code doesn’t match' } });
    await typeInto('Their code', '000000');
    await press('Check code');
    expect(screen.getByText('That code doesn’t match')).toBeTruthy();
    expect(screen.getByText('Verify who they are')).toBeTruthy();
    expect(screen.getByText('Not yet')).toBeTruthy();
  });

  it('records a check against ID, needing a note of what was checked', async () => {
    await openMember({ ...GUARDIAN, verified_at: null });
    await press('ID sighted');
    await press('Record check');
    expect(screen.getByText('Write what you checked.')).toBeTruthy();
    expect(rpcsNamed('admin_record_verification')).toEqual([]);

    await typeInto('What you checked', '  Driver’s licence, name and photo match  ');
    await press('Record check');
    expect(rpcsNamed('admin_record_verification')).toEqual([
      [
        'admin_record_verification',
        { p_profile_id: 'guardian', p_method: 'id_sighted', p_note: '  Driver’s licence, name and photo match  ' },
      ],
    ]);
    expect(screen.getByText(/^Yes, .*, id sighted$/)).toBeTruthy();
    expect(screen.getByText('Driver’s licence, name and photo match')).toBeTruthy();
  });

  it('shows a refused check', async () => {
    await openMember({ ...GUARDIAN, verified_at: null }, {
      rpcErrors: { admin_record_verification: 'You can’t verify yourself' },
    });
    await press('Matched to PlayHQ');
    await typeInto('What you checked', 'Listed as parent in PlayHQ');
    await press('Record check');
    expect(screen.getByText('You can’t verify yourself')).toBeTruthy();
    expect(screen.getByText('Verify who they are')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// A child's parents and guardians

describe('changing a child’s guardians', () => {
  const linked = { guardian_id: GUARDIAN.id, athlete_id: CHILD.id };

  it('sends the same guardians and no reason when they haven’t changed', async () => {
    await openMember(CHILD, { guardianships: [linked], people: [GUARDIAN, OTHER_GUARDIAN] });
    expect(screen.queryByText('Reason for the change (optional)')).toBeNull();
    await press('Save changes');
    expect(savedMember()).toMatchObject({
      p_under_17: true,
      p_guardian_ids: [GUARDIAN.id],
      p_guardian_reason: null,
    });
  });

  it('swaps one guardian for another, with the reason', async () => {
    await openMember(CHILD, { guardianships: [linked], people: [GUARDIAN, OTHER_GUARDIAN] });
    await press('Sample guardian  ✕');
    expect(screen.getByText('No guardians linked yet.')).toBeTruthy();
    await typeInto('Add a guardian', 'other');
    await press('Other Parent · other@example.test');
    await typeInto('Reason for the change (optional)', 'Parenting order seen 12/10/2026');
    expect(screen.getByText(/^Only admins see the reason\./)).toBeTruthy();
    await press('Save changes');
    expect(savedMember()).toMatchObject({
      p_guardian_ids: [OTHER_GUARDIAN.id],
      p_guardian_reason: 'Parenting order seen 12/10/2026',
    });
  });

  it('never offers the child themself, or a guardian already linked, in the search', async () => {
    const childWhoIsGuardian = { ...CHILD };
    await openMember(childWhoIsGuardian, {
      guardianships: [linked],
      people: [GUARDIAN, OTHER_GUARDIAN, { ...CHILD, extra_roles: ['guardian'] }],
    });
    await typeInto('Add a guardian', 'sample');
    expect(screen.queryByText('Sample guardian')).toBeNull();
    expect(screen.queryByText('Sample Child')).toBeNull();
  });

  it('lets an admin who is the child’s guardian save the child without changing their guardians', async () => {
    const adminParent = morePersonas.adminGuardian;
    await openMember(CHILD, {
      viewer: adminParent,
      guardianships: [{ guardian_id: adminParent.profile.id, athlete_id: CHILD.id }],
      people: [adminParent.profile],
    });
    await press('Save changes');
    expect(savedMember()).toMatchObject({
      p_guardian_ids: [adminParent.profile.id],
      p_guardian_reason: null,
    });
  });

  it('sends no guardians for an adult athlete', async () => {
    await openMember({ ...CHILD, date_of_birth: '2000-01-01' }, { guardianships: [linked], people: [GUARDIAN] });
    expect(screen.getByText('18 or over.')).toBeTruthy();
    expect(screen.queryByText('Parents and guardians')).toBeNull();
    await press('Save changes');
    expect(savedMember()).toMatchObject({ p_under_17: false, p_guardian_ids: [], p_guardian_reason: null });
  });
});

// ---------------------------------------------------------------------------
// Deleting

describe('deleting a member', () => {
  it('asks once more, explaining what goes and what stays, then deletes them', async () => {
    await openMember(p('coach'));
    await press('Delete member');
    expect(
      screen.getByText(
        'This permanently deletes Sample coach: their account, squad and team places, guardian links and message receipts. Messages they sent stay, and their injury records are kept for the club’s period for cleared injuries. It can’t be undone. To only stop them using the app, use Remove access instead.',
      ),
    ).toBeTruthy();
    await press('Delete permanently');
    expect(adminWrites()).toEqual([['admin_delete_member', { p_profile_id: 'coach' }]]);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('says why when a concern names the member, and stays on their page', async () => {
    await openMember(p('coach'), {
      rpcErrors: { admin_delete_member: 'A concern names this member, so their account and records are kept while it does.' },
    });
    await press('Delete member');
    await press('Delete permanently');
    expect(screen.getByText('A concern names this member, so their account and records are kept while it does.')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('doesn’t mention Remove access for a request that was never approved', async () => {
    await openMember(p('pending'));
    await press('Delete member');
    expect(screen.getByText(/It can’t be undone\.$/)).toBeTruthy();
  });

  it('deletes nothing when the admin cancels', async () => {
    await openMember(p('coach'));
    await press('Delete member');
    await press('Cancel');
    expect(screen.queryByText('Delete permanently')).toBeNull();
    expect(adminWrites()).toEqual([]);
  });

  it('shows the database’s refusal and stays on the page', async () => {
    await openMember(p('coach'), { rpcErrors: { admin_delete_member: 'Only admins can delete members' } });
    await press('Delete member');
    await press('Delete permanently');
    expect(screen.getByText('Only admins can delete members')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Standing down

const OPEN_STAND_DOWN: StandDown = {
  id: 'sd-1',
  profile_id: 'stood-down-coach',
  member_name: 'Sample stood-down-coach',
  reason: 'allegation',
  note: 'Raised by a parent',
  started_at: '2026-10-01T00:00:00Z',
  started_by_name: 'Sample admin',
  lifted_at: null,
  lifted_by_name: null,
  lift_note: null,
};

describe('standing a member down', () => {
  it('needs a reason, then stands them down with the note and goes back', async () => {
    await openMember(p('coach'));
    expect(screen.getByText(/^Stops Sample coach’s coach, manager, physio, committee, admin and statistician roles straight away/)).toBeTruthy();
    await press('Stand down now');
    expect(screen.getByText('Choose why.')).toBeTruthy();
    expect(rpcsNamed('admin_stand_down')).toEqual([]);

    await pressInSection('Stand down', 'Allegation being looked into');
    await typeInto('Note (optional)', 'Raised by a parent');
    await press('Stand down now');
    expect(rpcsNamed('admin_stand_down')).toEqual([
      ['admin_stand_down', { p_profile_id: 'coach', p_reason: 'allegation', p_note: 'Raised by a parent' }],
    ]);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('asks why when the reason is Other', async () => {
    await openMember(p('manager'));
    await pressInSection('Stand down', 'Other');
    await typeInto('Why', 'Not following the code of conduct');
    await press('Stand down now');
    expect(rpcsNamed('admin_stand_down')[0][1]).toEqual({
      p_profile_id: 'manager',
      p_reason: 'other',
      p_note: 'Not following the code of conduct',
    });
  });

  it('shows the database’s refusal and stays on the page', async () => {
    await openMember(p('coach'), { rpcErrors: { admin_stand_down: 'They are already stood down' } });
    await pressInSection('Stand down', 'Interim negative notice');
    await press('Stand down now');
    expect(screen.getByText('They are already stood down')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('lifts an open stand-down with a note', async () => {
    await openMember(p('stoodDownCoach'), { standDowns: [OPEN_STAND_DOWN] });
    expect(
      screen.getByText(
        new RegExp(`^Stood down since ${localDay('2026-10-01T00:00:00Z')}: Allegation being looked into \\(Raised by a parent\\)\\.`),
      ),
    ).toBeTruthy();
    // Above the tabs and on Checks, in bold with the mark, never in the club's colour.
    expect(screen.getAllByText(/^Stood down since /).map(toneOf)).toEqual(['attention', 'attention']);
    await typeInto('Note (optional)', 'Allegation not substantiated');
    await press('Lift stand-down');
    expect(rpcsNamed('admin_lift_stand_down')).toEqual([
      ['admin_lift_stand_down', { p_profile_id: 'stood-down-coach', p_note: 'Allegation not substantiated' }],
    ]);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('shows a refused lift and stays on the page', async () => {
    await openMember(p('stoodDownCoach'), {
      standDowns: [OPEN_STAND_DOWN],
      rpcErrors: { admin_lift_stand_down: 'Only admins can lift a stand-down' },
    });
    await press('Lift stand-down');
    expect(screen.getByText('Only admins can lift a stand-down')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Screening Unit notices

const NOTICE: ScreeningNotice = {
  id: 'notice-1',
  profile_id: 'coach',
  member_name: 'Sample coach',
  kind: 'negative_notice',
  received_on: '2026-10-15',
  action: 'Removed from coaching the same day',
  governing_body_told_on: null,
  governing_body_told_by_name: null,
  recorded_at: '2026-10-15T01:00:00Z',
  recorded_by_name: 'Sample admin',
};

describe('Screening Unit notices', () => {
  // Recording one happens in steps on a screen of its own: screening-notice-screen.test.tsx.
  it.each<[string, Profile]>([
    ['a coach', p('coach')],
    ['a guardian, who has no stand-down section', GUARDIAN],
  ])('Record a notice opens the steps for %s, with nothing to fill in on the page', async (_label, member) => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await openMember(member);
    expect(screen.queryByText('Date it arrived')).toBeNull();
    expect(screen.queryByText('What the club did')).toBeNull();
    expect(screen.queryByText('Record notice')).toBeNull();
    await press('Record a notice');
    expect(push.mock.calls.map(([to]) => to)).toEqual([
      { pathname: '/admin/screening-notice', params: { id: member.id } },
    ]);
    expect(rpcsNamed('admin_record_screening_notice')).toEqual([]);
    push.mockRestore();
  });

  it('offers no notice to record on an admin’s own page', async () => {
    await openMember(p('admin'));
    expect(screen.queryByText('Record a notice')).toBeNull();
  });

  it('asks for the day the governing body was told of a barring notice, then records it', async () => {
    await openMember(p('coach'), { notices: [NOTICE] });
    expect(screen.getByText('Negative notice, received 15/10/2026')).toBeTruthy();
    expect(screen.getByText('Removed from coaching the same day')).toBeTruthy();
    expect(
      screen.getByText(`Recorded ${localDay(NOTICE.recorded_at)} by Sample admin. Governing body not told yet.`),
    ).toBeTruthy();
    expect(screen.getByText('Tell the governing body in writing, then record the date.')).toBeTruthy();
    expect(toneOf(screen.getByText('Tell the governing body in writing, then record the date.'))).toBe('attention');

    await typeInto('Date you told them', '');
    await press('Governing body told: negative notice');
    expect(screen.getByText('Enter the date you told them as DD/MM/YYYY.')).toBeTruthy();
    expect(rpcsNamed('admin_screening_notice_reported')).toEqual([]);

    await typeInto('Date you told them', '17/10/2026');
    await press('Governing body told: negative notice');
    expect(rpcsNamed('admin_screening_notice_reported')).toEqual([
      ['admin_screening_notice_reported', { p_notice_id: 'notice-1', p_told_on: '2026-10-17' }],
    ]);
  });

  it('shows when the governing body was told, with nothing left to do', async () => {
    await openMember(p('coach'), {
      notices: [
        { ...NOTICE, governing_body_told_on: '2026-10-16', governing_body_told_by_name: 'Other admin' },
        { ...NOTICE, id: 'notice-2', kind: 'other', received_on: '2026-09-01', action: 'Noted' },
      ],
    });
    expect(
      screen.getByText(
        `Recorded ${localDay(NOTICE.recorded_at)} by Sample admin. Governing body told 16/10/2026 (recorded by Other admin).`,
      ),
    ).toBeTruthy();
    // An Other notice never needs the governing body told.
    expect(screen.getByText('Other notice, received 01/09/2026')).toBeTruthy();
    expect(screen.queryByText(/^Governing body told:/)).toBeNull();
    expect(screen.queryByText('Tell the governing body in writing, then record the date.')).toBeNull();
  });

  it('shows a refused report to the governing body', async () => {
    await openMember(p('coach'), {
      notices: [NOTICE],
      rpcErrors: { admin_screening_notice_reported: 'That date is before the notice arrived' },
    });
    await press('Governing body told: negative notice');
    expect(screen.getByText('That date is before the notice arrived')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Link codes: parents who entered a child's code, and children locked out

describe('link codes', () => {
  const PENDING_PARENT: Profile = {
    ...p('guardian'),
    id: 'pending-parent',
    full_name: 'Pending Parent',
    role: 'guest',
    status: 'pending',
    requested_role: 'guardian',
    join_requested_at: '2026-10-17T00:00:00Z',
    verified_at: null,
  };
  const request = (guardian: Profile) => ({ guardian_id: guardian.id, athlete_id: CHILD.id });

  it('says a child with no verified parent linked is locked', async () => {
    await openMember(CHILD, {
      guardianships: [{ guardian_id: UNVERIFIED_GUARDIAN.id, athlete_id: CHILD.id }],
      people: [UNVERIFIED_GUARDIAN],
    });
    expect(screen.getByText(/^Locked: no verified parent or guardian is linked/)).toBeTruthy();
    expect(toneOf(screen.getByText(/^Locked: no verified parent or guardian is linked/))).toBe('attention');
  });

  it('doesn’t call a child with a verified parent linked locked', async () => {
    await openMember(CHILD, {
      guardianships: [{ guardian_id: GUARDIAN.id, athlete_id: CHILD.id }],
      people: [GUARDIAN],
    });
    expect(screen.queryByText(/^Locked:/)).toBeNull();
  });

  it('links a verified parent who entered the child’s code, from the child’s page', async () => {
    await openMember(CHILD, { requests: [request(GUARDIAN)], people: [GUARDIAN] });
    expect(screen.getByText('Sample guardian entered their code')).toBeTruthy();
    expect(screen.getByText('Check they’re this child’s parent or guardian, then link them.')).toBeTruthy();
    await press('Link them');
    expect(adminWrites()).toEqual([
      ['admin_accept_guardian_link', { p_guardian_id: GUARDIAN.id, p_athlete_id: CHILD.id }],
    ]);
    // The page reloads, rather than going back.
    expect(back).not.toHaveBeenCalled();
  });

  it('turns down a request from someone who isn’t the child’s parent', async () => {
    await openMember(CHILD, { requests: [request(GUARDIAN)], people: [GUARDIAN] });
    await press('Not their parent');
    expect(adminWrites()).toEqual([
      ['admin_decline_guardian_link', { p_guardian_id: GUARDIAN.id, p_athlete_id: CHILD.id }],
    ]);
  });

  it('says why the database wouldn’t link them', async () => {
    await openMember(CHILD, {
      requests: [request(GUARDIAN)],
      people: [GUARDIAN],
      rpcErrors: { admin_accept_guardian_link: 'Approve the child first' },
    });
    await press('Link them');
    expect(screen.getByText('Approve the child first')).toBeTruthy();
  });

  test.each<[string, Profile, string]>([
    ['waiting for approval', PENDING_PARENT, 'Verify them and approve them as a parent or guardian, and they’re linked to this child.'],
    ['not verified', UNVERIFIED_GUARDIAN, 'Verify who they are first, from their page.'],
    ['not a parent or guardian', { ...p('coach'), id: 'a-coach', full_name: 'A Coach' }, 'They can’t be linked until they’re an approved parent or guardian.'],
  ])('offers no Link for a parent %s, only turning them down', async (_, parent, next) => {
    await openMember(CHILD, { requests: [request(parent)], others: [parent] });
    expect(screen.getByText(`${parent.full_name} entered their code`)).toBeTruthy();
    expect(screen.getByText(next)).toBeTruthy();
    expect(screen.queryByText('Link them')).toBeNull();
    expect(screen.getByText('Not their parent')).toBeTruthy();
  });

  it('leaves a request to another admin when the admin entered the code', async () => {
    await openMember(CHILD, {
      viewer: morePersonas.adminGuardian,
      requests: [{ guardian_id: 'admin-guardian', athlete_id: CHILD.id }],
      people: [morePersonas.adminGuardian.profile],
    });
    expect(screen.getByText('You entered this code, so another admin decides.')).toBeTruthy();
    expect(screen.queryByText('Link them')).toBeNull();
    expect(screen.queryByText('Not their parent')).toBeNull();
  });

  it('shows a parent’s children with their date of birth, squads and teams', async () => {
    await openMember(GUARDIAN, {
      guardianships: [{ guardian_id: GUARDIAN.id, athlete_id: CHILD.id }],
      others: [CHILD],
      childPlaces: [
        { profile_id: CHILD.id, team_id: SQUAD.id },
        { profile_id: CHILD.id, team_id: SQUAD_TEAM.id },
      ],
    });
    expect(screen.getByText('Sample Child · born 03/03/2010 (16) · Open Squad, Open A')).toBeTruthy();
  });

  it('lists the children whose code a parent entered, with how to tell them apart', async () => {
    await openMember(PENDING_PARENT, { requests: [request(PENDING_PARENT)], others: [CHILD] });
    expect(screen.getByText('Children whose code they entered')).toBeTruthy();
    expect(screen.getByText('Sample Child · born 03/03/2010 (16) · no squad yet')).toBeTruthy();
    expect(
      screen.getByText('Verify them and approve them as a parent or guardian, and they’re linked to this child.'),
    ).toBeTruthy();
    await press('Not their parent');
    expect(adminWrites()).toEqual([
      ['admin_decline_guardian_link', { p_guardian_id: PENDING_PARENT.id, p_athlete_id: CHILD.id }],
    ]);
  });

  it('links an approved, verified parent to the child whose code they entered, from their page', async () => {
    await openMember(GUARDIAN, { requests: [request(GUARDIAN)], others: [CHILD] });
    await press('Link them');
    expect(adminWrites()).toEqual([
      ['admin_accept_guardian_link', { p_guardian_id: GUARDIAN.id, p_athlete_id: CHILD.id }],
    ]);
  });
});

describe('children who won’t use the app', () => {
  const PENDING_PARENT: Profile = {
    ...p('guardian'),
    id: 'pending-parent',
    full_name: 'Taylor Parent',
    role: 'guest',
    status: 'pending',
    requested_role: 'guardian',
    join_requested_at: '2026-10-17T00:00:00Z',
    verified_at: '2026-10-17T00:00:00Z',
  };
  const REQUEST: NoAppChildRequest = {
    id: 'req-1',
    guardian_id: PENDING_PARENT.id,
    full_name: 'Sam Small',
    date_of_birth: '2016-05-04',
    team_id: SQUAD_TEAM.id,
    team_name: SQUAD_TEAM.name,
    requested_at: '2026-10-17T03:00:00Z',
  };

  it('lists what the parent asked for, and adds the child from it, checked', async () => {
    await openMember(PENDING_PARENT, { noAppRequests: [REQUEST] });
    expect(rpcsNamed('admin_no_app_child_requests')).toEqual([
      ['admin_no_app_child_requests', { p_guardian_id: PENDING_PARENT.id }],
    ]);
    expect(screen.getByText('Children who won’t use the app')).toBeTruthy();
    expect(screen.getByText('Sam Small')).toBeTruthy();
    expect(screen.getByText(/^Born .*2016 · Asked for Open A · Asked /)).toBeTruthy();
    await press('Check and add Sam Small');
    // The form starts from what the parent sent.
    expect(fieldFor('Child’s name').props.value).toBe('Sam Small');
    expect(fieldFor('Child’s date of birth').props.value).toBe('04/05/2016');
    expect(isChosen(screen.getByText('· Open A'))).toBe(true);
    await press('Add child');
    expect(adminWrites()).toEqual([
      [
        'admin_add_no_app_child',
        {
          p_guardian_id: PENDING_PARENT.id,
          p_full_name: 'Sam Small',
          p_date_of_birth: '2016-05-04',
          p_team_ids: [SQUAD_TEAM.id],
          p_request_id: 'req-1',
        },
      ],
    ]);
    expect(back).not.toHaveBeenCalled();
  });

  it('adds a child with no request, in the squads and teams the admin picks', async () => {
    await openMember(GUARDIAN);
    await press('Add a child who won’t sign in');
    await typeInto('Child’s name', 'Riley Rookie');
    await typeInto('Child’s date of birth', '02/03/2011');
    await pressInSection('Squads and teams', SQUAD.name);
    await press('Add child');
    expect(adminWrites()).toEqual([
      [
        'admin_add_no_app_child',
        {
          p_guardian_id: GUARDIAN.id,
          p_full_name: 'Riley Rookie',
          p_date_of_birth: '2011-03-02',
          p_team_ids: [SQUAD.id],
          p_request_id: null,
        },
      ],
    ]);
  });

  test.each([
    ['no name', '', '02/03/2011', 'Enter the child’s name.'],
    ['no date of birth', 'Riley Rookie', '', 'Enter the child’s date of birth as DD/MM/YYYY.'],
    ['an adult', 'Riley Rookie', '01/01/2000', 'Only children under 18 can be added without their own sign-in. At 18 they join with their own account.'],
  ])('won’t send a child with %s', async (_, name, dob, problem) => {
    await openMember(GUARDIAN);
    await press('Add a child who won’t sign in');
    await typeInto('Child’s name', name);
    await typeInto('Child’s date of birth', dob);
    await press('Add child');
    expect(screen.getByText(problem)).toBeTruthy();
    expect(adminWrites()).toEqual([]);
  });

  it('shows why the database wouldn’t add the child', async () => {
    await openMember(GUARDIAN, { rpcErrors: { admin_add_no_app_child: 'Verify who they are first' } });
    await press('Add a child who won’t sign in');
    await typeInto('Child’s name', 'Riley Rookie');
    await typeInto('Child’s date of birth', '02/03/2011');
    await press('Add child');
    expect(screen.getByText('Verify who they are first')).toBeTruthy();
  });

  it('turns a request down', async () => {
    await openMember(PENDING_PARENT, { noAppRequests: [REQUEST] });
    await press('Turn down');
    expect(adminWrites()).toEqual([['admin_decline_no_app_child_request', { p_request_id: 'req-1' }]]);
  });

  it('asks for the parent to be verified before a child can be added', async () => {
    await openMember({ ...PENDING_PARENT, verified_at: null }, { noAppRequests: [REQUEST] });
    expect(screen.getByText('Verify who Taylor Parent is before adding a child.')).toBeTruthy();
    expect(screen.queryByText('Check and add Sam Small')).toBeNull();
    expect(screen.queryByText('Add a child who won’t sign in')).toBeNull();
    // Turning it down is still possible.
    expect(screen.getByText('Turn down')).toBeTruthy();
  });

  it('offers nothing on a page that isn’t a parent’s', async () => {
    await openMember({ ...p('coach'), id: 'a-coach', full_name: 'A Coach' });
    expect(screen.queryByText('Children who won’t use the app')).toBeNull();
    expect(rpcsNamed('admin_no_app_child_requests')).toEqual([]);
  });

  it('leaves adding their own child to another admin', async () => {
    await openMember(morePersonas.adminGuardian.profile, { viewer: morePersonas.adminGuardian });
    expect(screen.queryByText('Add a child who won’t sign in')).toBeNull();
  });

  it('shows a no-app child has no sign-in, and offers no children of their own', async () => {
    await openMember({ ...CHILD, id: 'sam', full_name: 'Sam Small', email: null, no_sign_in: true });
    expect(
      screen.getByText('None. A child who won’t use the app: their parent or guardian does everything for them'),
    ).toBeTruthy();
    expect(screen.queryByText('Children who won’t use the app')).toBeNull();
  });
});
