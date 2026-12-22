/**
 * The admin's Members list (src/app/admin/index.tsx): who lands in each
 * section, the reason shown under each name, search, and opening a member.
 *
 * The rules (section 10 of the user guide, "Approving members"): Needs
 * checking lists the people behind the child-safety to-dos with why; Waiting
 * for approval lists requests oldest first, marking an athlete who says
 * they're under 18 and who entered whose link code; Parents asking to be
 * linked lists approved parents who entered another child's code; a child
 * under 18 with no approved, verified parent linked is locked; No team or role for 2 years lists who the database says
 * may have left; and members never asked to join or turned down are listed
 * apart. Only admins reach this screen (the route tests cover that).
 */
import { fireEvent, screen, within } from 'expo-router/testing-library';
import { router } from 'expo-router';

import MembersScreen from '@/app/admin/index';
import { formatMonth } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { Profile, VolunteerExemption } from '@/lib/types';

import { typeInto, untilQuiet } from './helpers/admin-screens';
import { rpcNames } from './helpers/calls';
import { onATablet, openScreen, personas, resetClub, TEAM, TEAM_B, toneOf } from './helpers/harness';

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

beforeEach(() => {
  resetClub();
  (supabase.rpc as jest.Mock).mockClear();
});

const base = personas.athlete.profile!;

function member(id: string, name: string, extra: Partial<Profile> = {}): Profile {
  return { ...base, id, full_name: name, email: `${id}@example.test`, ...extra };
}

/** A card that is current, validated and registered: nothing to check. */
const CHECKED_CARD: Partial<Profile> = {
  wwcc_number: '1234567A',
  wwcc_expires_on: '2029-06-30',
  wwcc_validated_at: '2026-06-01T00:00:00Z',
  wwcc_unit_linked_at: '2026-06-01T00:00:00Z',
};

const MEMBERS = {
  coach: member('m-coach', 'Casey Coach', { role: 'coach', ...CHECKED_CARD }),
  treasurer: member('m-treasurer', 'Terry Treasurer', {
    role: 'committee',
    title: 'Treasurer',
    wwcc_exempt_reason: 'Treasurer only',
  }),
  child: member('m-child', 'Charlie Child', { date_of_birth: '2012-02-02' }),
  linkedChild: member('m-linked', 'Lee Linked', { date_of_birth: '2012-02-02' }),
  turning18: member('m-turning', 'Taylor Turning', { date_of_birth: '2008-11-01' }),
  noBirthday: member('m-nodob', 'Nadia NoDate', { date_of_birth: null }),
  stoodDown: member('m-stood', 'Sid Stood', {
    role: 'coach',
    ...CHECKED_CARD,
    stood_down_at: '2026-10-01T00:00:00Z',
  }),
  exempted: member('m-exempt', 'Pat Parent', { role: 'manager', wwcc_number: null, wwcc_expires_on: null }),
  inactive: member('m-gone', 'Gina Gone', { preferred_name: 'Gigi' }),
  guardian: member('m-guardian', 'Gwen Guardian', { role: 'guardian', date_of_birth: '1980-01-01' }),
  unverifiedGuardian: member('m-unverified', 'Uma Unverified', {
    role: 'guardian',
    date_of_birth: '1980-01-01',
    verified_at: null,
  }),
  newChild: member('m-new-child', 'Nico New', {
    status: 'pending',
    role: 'guest',
    requested_role: 'athlete',
    declared_date_of_birth: '2013-05-05',
    join_requested_at: '2026-10-10T00:00:00Z',
    verified_at: null,
  }),
  newParent: member('m-new-parent', 'Pia Parent', {
    status: 'pending',
    role: 'guest',
    requested_role: 'guardian',
    join_requested_at: '2026-10-05T00:00:00Z',
    verified_at: '2026-10-06T00:00:00Z',
  }),
  signedIn: member('m-signed-in', 'Sam SignedIn', {
    status: 'pending',
    role: 'guest',
    requested_role: null,
    join_requested_at: null,
    email: 'sam@example.test',
  }),
  turnedDown: member('m-rejected', 'Rory Rejected', {
    status: 'rejected',
    role: 'guest',
    rejection_reason: 'playhq_email_mismatch',
  }),
};

const WAITING_EXEMPTION: VolunteerExemption = {
  id: 'ex-1',
  profile_id: 'm-exempt',
  basis: 'parent_volunteer',
  child_id: 'm-linked',
  child_name: 'Lee Linked',
  set_by_name: 'Sample admin',
  set_at: '2026-10-01T00:00:00Z',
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

async function openMembers(
  members: Profile[] = Object.values(MEMBERS),
  noAppRequests: { guardian_id: string; full_name: string }[] = [],
  postHolders: { profile_id: string; post: string }[] = [],
) {
  await openScreen(
    'admin',
    { 'admin/index': MembersScreen },
    '/admin',
    {
      guardianships: [
        { guardian_id: 'm-guardian', athlete_id: 'm-linked' },
        // An unverified parent doesn't unlock a child.
        { guardian_id: 'm-unverified', athlete_id: 'm-child' },
      ],
      guardian_link_requests: [
        { guardian_id: 'm-new-parent', athlete_id: 'm-new-child' },
        { guardian_id: 'm-guardian', athlete_id: 'm-child' },
      ],
    },
    {
      tableHandlers: {
        // The admin's own row for sign-in; everyone for the list.
        profiles: (q) => (q.eq('id') === undefined ? members : undefined),
        team_members: (q) =>
          q.eq('profile_id') === undefined
            ? [
                {
                  profile_id: 'm-coach',
                  team_id: TEAM.id,
                  team_role: 'coach',
                  coach_title: 'head_coach',
                  team: { name: 'Open A', kind: 'team', sort_order: 1 },
                },
                // Players are in squads and teams too, for the filters, with no title.
                ...['m-child', 'm-linked'].map((id) => ({
                  profile_id: id,
                  team_id: TEAM_B.id,
                  team_role: 'athlete',
                  coach_title: null,
                  team: { name: TEAM_B.name, kind: 'team', sort_order: 2 },
                })),
              ]
            : undefined,
        teams: () => [TEAM, TEAM_B],
      },
      rpcs: {
        admin_volunteer_exemptions: [
          WAITING_EXEMPTION,
          // An ended exemption is history, not a reason to check them.
          { ...WAITING_EXEMPTION, id: 'ex-0', profile_id: 'm-coach', ended_at: '2026-01-01T00:00:00Z' },
        ],
        admin_inactive_members: [{ profile_id: 'm-gone', last_active: '2024-06-01T00:00:00Z' }],
        admin_no_app_child_requests: noAppRequests,
        safeguarding_post_members: postHolders,
      },
    },
  );
}

/** The names listed under a section, in order, up to the next section heading. */
function namesUnder(heading: string) {
  const all = Object.values(MEMBERS).map((m) => m.full_name!);
  const headings = [
    'Needs checking',
    'Waiting for approval',
    'Parents asking to be linked',
    'Members',
    'No team or role for 2 years',
    'Signed in, no request yet',
    'Not approved',
  ];
  const texts = screen
    .container.queryAll((n) => typeof n.type === 'string' && typeof n.props.children === 'string')
    .map((n) => n.props.children as string);
  const start = texts.indexOf(heading);
  if (start < 0) return null;
  const rest = texts.slice(start + 1);
  const end = rest.findIndex((t) => headings.includes(t));
  return (end < 0 ? rest : rest.slice(0, end)).filter((t) => all.includes(t));
}

describe('the Members list', () => {
  it('lists a parent in a safeguarding post with no card under Needs checking (SG-1)', async () => {
    const parent = { ...MEMBERS.guardian, wwcc_number: null, wwcc_expires_on: null };
    await openMembers([parent]);
    expect(namesUnder('Needs checking')).toBeNull();
    await openMembers([parent], [], [{ profile_id: parent.id, post: 'child_safety_officer' }]);
    expect(namesUnder('Needs checking')).toEqual(['Gwen Guardian']);
  });

  it('lists the members behind the child-safety to-dos under Needs checking, with why', async () => {
    await openMembers();
    expect(namesUnder('Needs checking')).toEqual([
      'Charlie Child',
      'Taylor Turning',
      'Nadia NoDate',
      'Sid Stood',
      'Pat Parent',
    ]);
    // Charlie's only parent isn't verified, so Charlie is locked.
    expect(screen.getByText('Athlete · Locked: no verified parent or guardian linked')).toBeTruthy();
    expect(
      screen.getByText('Athlete · Locked: no verified parent or guardian linked · Turns 18 on 01/11/2026'),
    ).toBeTruthy();
    expect(screen.getByText('Athlete · No date of birth')).toBeTruthy();
    expect(screen.getByText('Coach · Stood down')).toBeTruthy();
    // What an admin needs to sort out is marked, never in the club's colour.
    expect(toneOf(screen.getByText('Coach · Stood down'))).toBe('attention');
    expect(toneOf(screen.getByText('Athlete · Locked: no verified parent or guardian linked'))).toBe('attention');
    expect(toneOf(screen.getByText('Athlete · No date of birth'))).toBe('attention');
    expect(
      screen.getByText('Manager · Parent volunteer for Lee Linked: waiting for them to accept the declaration'),
    ).toBeTruthy();
  });

  it('lists every approved member, marking those that need checking and giving others their titles', async () => {
    await openMembers();
    expect(namesUnder('Members')).toEqual([
      'Casey Coach',
      'Terry Treasurer',
      'Charlie Child',
      'Lee Linked',
      'Taylor Turning',
      'Nadia NoDate',
      'Sid Stood',
      'Pat Parent',
      'Gina Gone',
      'Gwen Guardian',
      'Uma Unverified',
    ]);
    expect(screen.getByText('Coach · Head Coach, Open A')).toBeTruthy();
    expect(screen.getByText('Committee · Treasurer')).toBeTruthy();
    // A child with a verified guardian linked needs nothing.
    expect(screen.getAllByText('Athlete').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Athlete · Needs checking')).toHaveLength(3);
    expect(screen.getByText('Coach · Needs checking')).toBeTruthy();
    expect(screen.getByText('Manager · Needs checking')).toBeTruthy();
  });

  it('lists requests oldest first, marking a child and someone already verified', async () => {
    await openMembers();
    expect(namesUnder('Waiting for approval')).toEqual(['Pia Parent', 'Nico New']);
    expect(
      screen.getByText('Asked to join as Guardian · Verified in person · Entered Nico New’s code'),
    ).toBeTruthy();
    expect(
      screen.getByText('Asked to join as Athlete · Says they’re under 18 · Pia Parent entered their code'),
    ).toBeTruthy();
  });

  it('says when nobody has entered a child’s code, or a parent hasn’t entered one', async () => {
    await openMembers([
      { ...MEMBERS.newChild, id: 'm-other-child' },
      { ...MEMBERS.newParent, id: 'm-other-parent' },
    ]);
    expect(
      screen.getByText('Asked to join as Athlete · Says they’re under 18 · No parent has entered their code yet'),
    ).toBeTruthy();
    expect(
      screen.getByText('Asked to join as Guardian · Verified in person · Hasn’t entered a child’s code yet'),
    ).toBeTruthy();
  });

  it('lists approved parents who entered another child’s code, to link from their page', async () => {
    await openMembers();
    expect(namesUnder('Parents asking to be linked')).toEqual(['Gwen Guardian']);
    expect(screen.getByText('Entered Charlie Child’s code · Link them on their page')).toBeTruthy();
  });

  it('marks a child who won’t use the app, and lists parents asking to add one', async () => {
    const noApp = member('m-no-app', 'Nell NoApp', { date_of_birth: '2016-05-04', email: null, no_sign_in: true });
    await openMembers(
      [...Object.values(MEMBERS), noApp],
      [
        { guardian_id: 'm-treasurer', full_name: 'Tim Small' },
        { guardian_id: 'm-new-parent', full_name: 'Sam Small' },
      ],
    );
    // With no parent linked she's also under Needs checking, so she's named twice.
    expect(screen.getAllByText('Nell NoApp · No app').length).toBeGreaterThan(0);
    expect(screen.queryByText('Nell NoApp')).toBeNull();
    // An approved member asking to add a child is listed to act on.
    expect(namesUnder('Parents asking to be linked')?.sort()).toEqual(['Gwen Guardian', 'Terry Treasurer']);
    expect(
      screen.getByText('Asked to add Tim Small, who won’t use the app · Link them on their page'),
    ).toBeTruthy();
    // A parent waiting for approval says what they asked for.
    expect(screen.getByText(/· Asked to add Sam Small, who won’t use the app$/)).toBeTruthy();
    expect(rpcNames()).toContain('admin_no_app_child_requests');
  });

  it('lists members with no team or role for 2 years, from the database, with when they were last active', async () => {
    await openMembers();
    expect(namesUnder('No team or role for 2 years')).toEqual(['Gina Gone']);
    expect(
      screen.getByText(
        `Athlete · Last active ${formatMonth(new Date('2024-06-01T00:00:00Z'))} · Delete them if they’ve left`,
      ),
    ).toBeTruthy();
  });

  it('lists who signed in without asking to join, and who was turned down with why', async () => {
    await openMembers();
    expect(namesUnder('Signed in, no request yet')).toEqual(['Sam SignedIn']);
    expect(screen.getByText('sam@example.test')).toBeTruthy();
    expect(namesUnder('Not approved')).toEqual(['Rory Rejected']);
    expect(screen.getByText("PlayHQ email doesn't match")).toBeTruthy();
  });

  it('never lists a request, a turned-down member or someone who never asked as a member', async () => {
    await openMembers();
    for (const name of ['Nico New', 'Pia Parent', 'Sam SignedIn', 'Rory Rejected']) {
      expect(namesUnder('Members')).not.toContain(name);
      expect(namesUnder('Needs checking')).not.toContain(name);
    }
  });

  it('searches by name, preferred name and email', async () => {
    await openMembers();
    await typeInto('Search', 'gigi');
    expect(namesUnder('Members')).toEqual(['Gina Gone']);
    expect(namesUnder('Needs checking')).toBeNull();
    expect(screen.getByText('No requests waiting.')).toBeTruthy();

    await typeInto('Search', 'M-NEW-PARENT@EXAMPLE');
    expect(namesUnder('Waiting for approval')).toEqual(['Pia Parent']);
    expect(screen.getByText('No approved members yet.')).toBeTruthy();
  });

  it('opens a member’s page', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await openMembers();
    await fireEvent.press(screen.getByText('Casey Coach'));
    expect(push).toHaveBeenCalledWith({ pathname: '/admin/[id]', params: { id: 'm-coach' } });
    push.mockRestore();
  });

  it('opens someone under Needs checking at what needs doing, as the to-do on Today would', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await openMembers();
    const needs = (name: string) => {
      // Needs checking comes first, so its card is the first with their name.
      return screen.getAllByText(name)[0];
    };
    await fireEvent.press(needs('Charlie Child'));
    expect(push).toHaveBeenLastCalledWith({ pathname: '/admin/[id]', params: { id: 'm-child', todo: 'locked' } });
    await fireEvent.press(needs('Nadia NoDate'));
    expect(push).toHaveBeenLastCalledWith({ pathname: '/admin/[id]', params: { id: 'm-nodob', todo: 'dob' } });
    await fireEvent.press(needs('Pat Parent'));
    expect(push).toHaveBeenLastCalledWith({ pathname: '/admin/[id]', params: { id: 'm-exempt', todo: 'wwcc' } });
    // Stood down has no to-do of its own: their page opens on Overview, which says why.
    await fireEvent.press(needs('Sid Stood'));
    expect(push).toHaveBeenLastCalledWith({ pathname: '/admin/[id]', params: { id: 'm-stood' } });
    // In the main list, the same person opens on Overview.
    await fireEvent.press(screen.getAllByText('Charlie Child')[1]);
    expect(push).toHaveBeenLastCalledWith({ pathname: '/admin/[id]', params: { id: 'm-child' } });
    push.mockRestore();
  });

  it('opens a join request at its approval', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await openMembers();
    await fireEvent.press(screen.getByText('Nico New'));
    expect(push).toHaveBeenCalledWith({ pathname: '/admin/[id]', params: { id: 'm-new-child', todo: 'join' } });
    push.mockRestore();
  });

  it('says when nobody is waiting or approved, and shows no empty Needs checking', async () => {
    await openMembers([]);
    expect(screen.getByText('No requests waiting.')).toBeTruthy();
    expect(screen.getByText('No approved members yet.')).toBeTruthy();
    expect(screen.queryByText('Needs checking')).toBeNull();
    expect(screen.queryByText('No team or role for 2 years')).toBeNull();
    expect(screen.queryByText('Not approved')).toBeNull();
  });

  it('asks the database for exemptions and members with no team for 2 years', async () => {
    await openMembers();
    const names = (supabase.rpc as jest.Mock).mock.calls.map(([n]) => n);
    expect(names).toContain('admin_volunteer_exemptions');
    expect(names).toContain('admin_inactive_members');
    expect(supabase.from).toHaveBeenCalledWith('guardianships');
    expect(supabase.from).toHaveBeenCalledWith('guardian_link_requests');
  });
});

// ---------------------------------------------------------------------------
// Filters, folded away under the search

describe('the Members list filters', () => {
  const openFilters = async () => {
    await fireEvent.press(screen.getByText('Filters'));
    await untilQuiet();
  };
  const chip = async (label: string) => {
    await fireEvent.press(screen.getByRole('button', { name: label }));
    await untilQuiet();
  };

  it('start folded, saying none are on, so the list stays short', async () => {
    await openMembers();
    expect(screen.getByText('Filters')).toBeTruthy();
    expect(screen.getByText('None. By role, squad or team, age or checks')).toBeTruthy();
    expect(screen.queryByText('Role')).toBeNull();
    expect(screen.queryByText('Clear filters')).toBeNull();
  });

  it('offer the roles members hold, the squads and teams with people in them, age and checks', async () => {
    await openMembers();
    await openFilters();
    for (const label of ['Coaches', 'Managers', 'Athletes', 'Committee', 'Guardians']) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
    // Nobody approved is an admin or a physio, so those aren't offered.
    expect(screen.queryByRole('button', { name: 'Admins' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Physios' })).toBeNull();
    for (const label of ['Open A', '17 & Under A', 'No squad or team', 'Under 18', '18 and over']) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
    for (const label of ['Check expires soon', 'Check expired or missing', 'Won’t use the app']) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
  });

  it('narrow the Members list by role, saying how many of how many show', async () => {
    await openMembers();
    await openFilters();
    await chip('Coaches');
    expect(namesUnder('Members')).toEqual(['Casey Coach', 'Sid Stood']);
    expect(screen.getByText('2 of 11')).toBeTruthy();
    expect(screen.getByText('Filters (1)')).toBeTruthy();
    // The chip, and the fold's summary of what is on.
    expect(screen.getAllByText('Coaches')).toHaveLength(2);
    // The work at the top is left whole.
    expect(namesUnder('Waiting for approval')).toEqual(['Pia Parent', 'Nico New']);
  });

  it('narrow by squad or team, and by being in none', async () => {
    await openMembers();
    await openFilters();
    await chip('17 & Under A');
    expect(namesUnder('Members')).toEqual(['Charlie Child', 'Lee Linked']);
    await chip('Open A');
    expect(namesUnder('Members')).toEqual(['Casey Coach', 'Charlie Child', 'Lee Linked']);
    await chip('Open A');
    await chip('17 & Under A');
    await chip('No squad or team');
    expect(namesUnder('Members')).not.toContain('Casey Coach');
    expect(namesUnder('Members')).not.toContain('Charlie Child');
    expect(namesUnder('Members')).toContain('Terry Treasurer');
  });

  it('combine filters, so under 18 athletes who need checking are the locked and turning-18 children', async () => {
    await openMembers();
    await openFilters();
    await chip('Under 18');
    expect(namesUnder('Members')).toEqual(['Charlie Child', 'Lee Linked', 'Taylor Turning']);
    await fireEvent.press(screen.getAllByRole('button', { name: 'Needs checking' }).at(-1)!);
    await untilQuiet();
    expect(namesUnder('Members')).toEqual(['Charlie Child', 'Taylor Turning']);
  });

  it('say when nobody matches, and clear back to everyone', async () => {
    await openMembers();
    await openFilters();
    await chip('Guardians');
    await chip('Under 18');
    expect(screen.getByText('Nobody matches these filters.')).toBeTruthy();
    expect(screen.getByText('0 of 11')).toBeTruthy();
    await fireEvent.press(screen.getByText('Clear filters'));
    await untilQuiet();
    expect(namesUnder('Members')).toHaveLength(11);
    expect(screen.queryByText('0 of 11')).toBeNull();
  });

  it('work with the search', async () => {
    await openMembers();
    await openFilters();
    await chip('Athletes');
    await typeInto('Search', 'lee');
    expect(namesUnder('Members')).toEqual(['Lee Linked']);
  });
});

// ---------------------------------------------------------------------------
// On a tablet: a member's page opens beside the list

describe('the Members list on a tablet', () => {
  onATablet();

  let push: jest.SpyInstance;
  let back: jest.SpyInstance;
  beforeEach(() => {
    push = jest.spyOn(router, 'push').mockImplementation(() => {});
    back = jest.spyOn(router, 'back').mockImplementation(() => {});
  });
  afterEach(() => {
    push.mockRestore();
    back.mockRestore();
  });

  const everyone = Object.values(MEMBERS);
  /** How many times the list asked for every member. */
  let listLoads = 0;

  async function open() {
    listLoads = 0;
    await openScreen('admin', { 'admin/index': MembersScreen }, '/admin', { guardianships: [], guardian_link_requests: [] }, {
      tableHandlers: {
        // Everyone for the list, the member for their page, the admin's own row for sign-in.
        profiles: (q) => {
          const id = q.eq('id');
          if (id === undefined) {
            listLoads += 1;
            return everyone;
          }
          const member = everyone.find((m) => m.id === id);
          return member ? [member] : undefined;
        },
        team_members: () => [],
      },
      rpcs: { admin_volunteer_exemptions: [], admin_inactive_members: [], admin_no_app_child_requests: [] },
    });
  }
  const beside = () => within(screen.getByTestId('detail-pane'));
  const list = () => within(screen.getByTestId('list-pane'));
  const tap = async (name: string) => {
    await fireEvent.press(list().getByText(name));
    await untilQuiet();
  };

  it('shows the list with no member open until one is tapped', async () => {
    await open();
    expect(beside().getByText('Choose a member to open their page here.')).toBeTruthy();
    expect(screen.queryByTestId('member-header')).toBeNull();
    expect(list().getByText('Casey Coach')).toBeTruthy();
    expect(list().getByText('Search')).toBeTruthy();
  });

  it('opens the tapped member’s page beside the list, named above it', async () => {
    await open();
    await tap('Casey Coach');
    expect(push).not.toHaveBeenCalled();
    expect(beside().getByTestId('member-header')).toBeTruthy();
    expect(beside().getByRole('header', { name: 'Casey Coach' })).toBeTruthy();
    expect(beside().getByRole('tab', { name: 'Overview' })).toBeTruthy();
    expect(beside().getByRole('tab', { name: 'Roles' })).toBeTruthy();
    expect(screen.getByLabelText('Close Casey Coach')).toBeTruthy();
    // The list is still there to choose the next member from.
    expect(list().getByText('Terry Treasurer')).toBeTruthy();
    expect(list().getByText('Search')).toBeTruthy();
  });

  it('marks who is open, and opens the next member in their place', async () => {
    await open();
    await tap('Casey Coach');
    await tap('Terry Treasurer');
    expect(beside().getByRole('header', { name: 'Terry Treasurer' })).toBeTruthy();
    expect(beside().queryByRole('header', { name: 'Casey Coach' })).toBeNull();
    const selected = list()
      .getAllByRole('button')
      .filter((b) => b.props.accessibilityState?.selected);
    expect(selected).toHaveLength(1);
    expect(within(selected[0]).getByText('Terry Treasurer')).toBeTruthy();
  });

  it('opens a join request on its summary, as its own screen does', async () => {
    await open();
    await tap('Nico New');
    expect(beside().getByRole('header', { name: 'Nico New' })).toBeTruthy();
    expect(beside().getByText('Full record')).toBeTruthy();
    expect(beside().queryByTestId('member-header')).toBeNull();
  });

  it('closes the member’s page when it is saved, and reloads the list', async () => {
    await open();
    await tap('Casey Coach');
    const before = listLoads;
    await fireEvent.press(beside().getByText('Save changes'));
    await untilQuiet();
    expect(beside().getByText('Choose a member to open their page here.')).toBeTruthy();
    expect(listLoads).toBe(before + 1);
    // The list is still the screen being looked at.
    expect(back).not.toHaveBeenCalled();
  });

  it('closes the member’s page from the cross, saving nothing', async () => {
    await open();
    await tap('Casey Coach');
    const writes = (supabase.rpc as jest.Mock).mock.calls.length;
    await fireEvent.press(screen.getByLabelText('Close Casey Coach'));
    await untilQuiet();
    expect(beside().getByText('Choose a member to open their page here.')).toBeTruthy();
    expect(rpcNames().slice(writes).filter((n) => n.startsWith('admin_set') || n.startsWith('admin_update'))).toEqual([]);
  });
});
