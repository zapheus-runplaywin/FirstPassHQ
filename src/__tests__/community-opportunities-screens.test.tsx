/**
 * Community hours opportunities (docs/specs/community-hours.md, CH-10 to
 * CH-16): the Opportunities tab of the hub (src/app/community-hours/index.tsx,
 * src/components/community-opportunities.tsx), one opportunity
 * (opportunity.tsx), who signed up (signups.tsx) and posting one (post.tsx).
 *
 * The database decides who reads and does what (`community_opportunities` and
 * the functions behind it, supabase/tests/community-opportunities.sql). These
 * tests hold the screens to what it returns: an athlete signs up in one tap; a
 * child asks and a parent answers; nobody but the committee, admins and the
 * named club adult opens the names; a tap on Came is what logs the hours.
 */
import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import CommunityHoursScreen from '@/app/community-hours/index';
import CommunityHoursReportScreen from '@/app/community-hours/report';
import EventScreen from '@/app/event/[id]';
import OpportunityScreen from '@/app/community-hours/opportunity';
import PostOpportunityScreen, { hoursBetween } from '@/app/community-hours/post';
import OpportunitySignupsScreen from '@/app/community-hours/signups';
import type { CommunityHoursHome, CommunityHoursProgress } from '@/lib/community-hours';
import type {
  Opportunities,
  Opportunity,
  OpportunityPerson,
  OpportunityReportRow,
  OpportunitySignup,
} from '@/lib/community-opportunities';

import { clearCalls, fieldLabelled, onlyRpcCall, pushTo, rpcCalls, rpcNames } from './helpers/calls';
import { chooseTime } from './helpers/forms';
import {
  openScreen,
  resetClub,
  setClubFeatures,
  settle,
  toneOf,
  type BackendOptions,
  type PersonaName,
} from './helpers/harness';
import { refreshEvents } from '@/lib/use-events';

import { flip, pickPerson } from './helpers/settings-forms';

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

jest.setTimeout(20000);

beforeEach(() => {
  resetClub();
  setClubFeatures({ communityHours: true });
  clearCalls();
  // The calendar keeps the events it loaded: start each test without them.
  refreshEvents('opportunity:o1');
});

const placeholder = (route: string) =>
  function Shown() {
    return <Text>{`screen:${route}`}</Text>;
  };

const press = async (text: string | RegExp, index = 0) => {
  await fireEvent.press(screen.getAllByText(text)[index]);
  await settle(6);
};

const fill = async (label: string, value: string) => {
  await fireEvent.changeText(fieldLabelled(label), value);
  await settle(2);
};

/** The RPCs that change something, bar the quiet "I've seen the list". */
const WRITES = [
  'save_community_opportunity',
  'cancel_community_opportunity',
  'sign_up_for_community_opportunity',
  'answer_community_signup',
  'withdraw_from_community_opportunity',
  'confirm_community_attendance',
];
const writes = () => rpcNames().filter((n) => WRITES.includes(n));

function me(extra: Partial<OpportunityPerson> = {}): OpportunityPerson {
  return {
    profile_id: 'kai',
    full_name: 'Kai Senior',
    relation: 'self',
    is_child: false,
    signup_id: null,
    status: null,
    attended: null,
    ...extra,
  };
}

const child = (extra: Partial<OpportunityPerson> = {}) =>
  me({ profile_id: 'jordan', full_name: 'Jordan Junior', relation: 'guardian', is_child: true, ...extra });

function opp(extra: Partial<Opportunity> = {}): Opportunity {
  return {
    id: 'o1',
    title: 'Junior clinic helpers',
    details: 'Bring a water bottle.',
    place: 'Club courts',
    starts_at: '2026-10-25T02:00:00Z',
    ends_at: '2026-10-25T04:00:00Z',
    day: '2026-10-25',
    start_time: '10:00',
    end_time: '12:00',
    hours: 2,
    places: 10,
    taken: 3,
    outside: false,
    organiser: null,
    supervisor_name: null,
    takes_minors: true,
    cancelled: false,
    started: false,
    ended: false,
    sees_names: false,
    to_confirm: 0,
    people: [me()],
    ...extra,
  };
}

const list = (opportunities: Opportunity[], can_post = false): Opportunities => ({ can_post, opportunities });

function home(extra: Partial<CommunityHoursHome> = {}): CommunityHoursHome {
  return {
    season: 2026,
    target_hours: 4,
    extra_label: 'Extra',
    target_set: true,
    people: [
      {
        profile_id: 'kai',
        full_name: 'Kai Senior',
        relation: 'self',
        target_hours: 4,
        extra_hours: 0,
        approved_hours: 1,
        pending_hours: 0,
        returned_count: 0,
      },
    ],
    can_approve: false,
    to_approve: 0,
    sees_athletes: false,
    can_set: false,
    opportunities: { asks: [], came: [], new_count: 0, newest_id: null },
    ...extra,
  };
}

function signup(extra: Partial<OpportunitySignup> = {}): OpportunitySignup {
  return {
    id: 's1',
    profile_id: 'kai',
    full_name: 'Kai Senior',
    is_child: false,
    status: 'confirmed',
    signed_by_name: null,
    attended: null,
    can_decide: false,
    ...extra,
  };
}

const SCREENS = {
  'community-hours/index': CommunityHoursScreen,
  'community-hours/opportunity': OpportunityScreen,
  'community-hours/signups': OpportunitySignupsScreen,
  'community-hours/post': PostOpportunityScreen,
  'community-hours/report': CommunityHoursReportScreen,
  'event/[id]': EventScreen,
  'community-hours/person': placeholder('person'),
  'community-hours/log': placeholder('log'),
  'community-hours/approve': placeholder('approve'),
  'community-hours/athletes': placeholder('athletes'),
  'community-hours/settings': placeholder('settings'),
};

type Backend = BackendOptions & {
  summary?: CommunityHoursHome | null;
  signups?: OpportunitySignup[];
};

async function open(who: PersonaName, url: string, data: Opportunities | null, backend: Backend = {}) {
  const { summary = home(), signups = [], ...options } = backend;
  await openScreen(who, SCREENS, url, {}, {
    ...options,
    rpcs: {
      community_hours_home: summary,
      community_hour_entries_of: [],
      community_opportunities: data,
      community_opportunity_signups_of: signups,
      community_opportunity_adults: [
        { id: 'coach-1', full_name: 'Casey Coach' },
        { id: 'com-1', full_name: 'Morgan Committee' },
      ],
      mark_community_opportunities_seen: null,
      ...options.rpcs,
    },
  });
  await settle(6);
}

const openList = (who: PersonaName, data: Opportunities | null, backend: Backend = {}) =>
  open(who, '/community-hours?tab=opportunities', data, backend);

async function openOne(who: PersonaName, o: Opportunity, backend: Backend & { canPost?: boolean } = {}) {
  const { canPost = false, ...rest } = backend;
  await open(who, '/community-hours?tab=opportunities', list([o], canPost), rest);
  await pushTo(`/community-hours/opportunity?id=${o.id}`);
  await settle(6);
  clearCalls();
}

// ---------------------------------------------------------------------------

describe('the Opportunities tab', () => {
  it('sits beside Hours, and says how many are new until it is opened', async () => {
    await open('athlete', '/community-hours', list([opp()]), {
      summary: home({ opportunities: { asks: [], came: [], new_count: 2, newest_id: 'o1' } }),
    });
    expect(screen.getByText('Hours')).toBeTruthy();
    expect(screen.getByText('Opportunities · 2 new')).toBeTruthy();
    // Not loaded, and nothing marked as seen, until the member opens the tab.
    expect(rpcNames()).not.toContain('community_opportunities');
    expect(rpcNames()).not.toContain('mark_community_opportunities_seen');
    await press('Opportunities · 2 new');
    expect(rpcNames()).toContain('mark_community_opportunities_seen');
    expect(screen.getByText('Opportunities')).toBeTruthy();
    expect(screen.getByText('Junior clinic helpers')).toBeTruthy();
  });

  it('counts what is waiting for the member ahead of what is new', async () => {
    await open('guardian', '/community-hours', list([]), {
      summary: home({
        opportunities: {
          asks: [{ signup_id: 's1', opportunity_id: 'o1', full_name: 'Jordan Junior' }],
          came: ['o2'],
          new_count: 3,
          newest_id: 'o1',
        },
      }),
    });
    expect(screen.getByText('Opportunities (2)')).toBeTruthy();
  });

  it('counts a place that opened up from the waiting list', async () => {
    await open('athlete', '/community-hours', list([]), {
      summary: home({
        opportunities: {
          asks: [],
          came: [],
          places: [{ signup_id: 's1', opportunity_id: 'o1', full_name: null }],
          new_count: 1,
          newest_id: 'o1',
        },
      }),
    });
    expect(screen.getByText('Opportunities (1)')).toBeTruthy();
  });

  it('shows a full one’s waiting list as a count', async () => {
    await openList('athlete', list([opp({ places: 3, taken: 3, waiting: 2 })]));
    expect(screen.getByText('Full · 3 places · 2 waiting')).toBeTruthy();
  });

  it('shows the member’s own turn on the waiting list', async () => {
    await openList(
      'athlete',
      list([opp({ places: 3, taken: 3, waiting: 2, people: [me({ signup_id: 's1', status: 'waiting', turn: 1 })] })]),
    );
    expect(toneOf(screen.getByText('You’re 1st on the waiting list. You’ll get a place if one opens'))).toBe('attention');
  });

  it('opens straight on the tab from a to-do', async () => {
    await openList('athlete', list([opp()]));
    expect(screen.getByText('Junior clinic helpers')).toBeTruthy();
    expect(screen.queryByText('Log hours')).toBeNull();
  });

  it('lists what is coming up, soonest first, with places taken and never a name', async () => {
    await openList(
      'athlete',
      list([
        opp({ id: 'later', title: 'Fun run marshals', starts_at: '2026-11-08T00:00:00Z', day: '2026-11-08', places: null, taken: 4 }),
        opp(),
      ]),
    );
    const titles = screen.getAllByText(/Junior clinic helpers|Fun run marshals/).map((n) => n.props.children);
    expect(titles).toEqual(['Junior clinic helpers', 'Fun run marshals']);
    expect(screen.getAllByText('Club courts · 2 hours each')).toHaveLength(2);
    expect(screen.getByText('3 of 10 places taken')).toBeTruthy();
    expect(screen.getByText('4 signed up')).toBeTruthy();
    expect(screen.queryByText('Post an opportunity')).toBeNull();
    expect(writes()).toEqual([]);
  });

  it('shows where the member stands in place of the count', async () => {
    await openList('athlete', list([opp({ people: [me({ signup_id: 's1', status: 'confirmed' })] })]));
    expect(toneOf(screen.getByText('You have a place'))).toBe('done');
    expect(screen.queryByText('3 of 10 places taken')).toBeNull();
  });

  it('marks one run outside the club with no club adult as 18 and over', async () => {
    await openList('athlete', list([opp({ outside: true, organiser: 'City Fun Run', takes_minors: false })]));
    expect(screen.getByText('3 of 10 places taken · 18 and over')).toBeTruthy();
  });

  it('folds finished ones away, open only when someone’s attendance waits on the member', async () => {
    const done = opp({ id: 'past', title: 'Car park helpers', started: true, ended: true });
    await openList('athlete', list([done]));
    expect(screen.getByText('Nothing is coming up yet. The committee posts opportunities here.')).toBeTruthy();
    expect(screen.getByText('Finished')).toBeTruthy();
    expect(screen.getByText('1 in the last 30 days')).toBeTruthy();
    expect(screen.queryByText('Car park helpers')).toBeNull();
  });

  it('opens Finished for the committee with who came still to confirm', async () => {
    const done = opp({ id: 'past', title: 'Car park helpers', started: true, ended: true, sees_names: true, to_confirm: 2, people: [] });
    await openList('committee', list([done], true));
    expect(screen.getByText('1 to confirm who came')).toBeTruthy();
    expect(toneOf(screen.getByText('Confirm who came (2)'))).toBe('attention');
    expect(screen.getByText('Post an opportunity')).toBeTruthy();
    expect(screen.getByText('Nothing is coming up. Post an opportunity for athletes to sign up to.')).toBeTruthy();
  });

  it('shows a cancelled one as cancelled', async () => {
    await openList('athlete', list([opp({ cancelled: true, people: [me({ signup_id: 's1', status: 'confirmed' })] })]));
    expect(toneOf(screen.getByText('Cancelled'))).toBe('attention');
    expect(screen.queryByText('You have a place')).toBeNull();
  });

  it('says so when the list can’t be loaded', async () => {
    await openList('athlete', null, { rpcErrors: { community_opportunities: 'offline' } });
    expect(screen.getByText('Opportunities couldn’t be loaded. Pull down to try again.')).toBeTruthy();
  });

  it('opens one opportunity from its card', async () => {
    await openList('athlete', list([opp()]));
    await press('Junior clinic helpers');
    expect(screen).toHavePathname('/community-hours/opportunity');
    expect(screen).toHaveSearchParams({ id: 'o1' });
  });
});

// ---------------------------------------------------------------------------

describe('an opportunity for an adult athlete', () => {
  it('says when, where, the hours and the places, and signs them up in one tap', async () => {
    await openOne('athlete', opp());
    expect(screen.getByText('Club courts')).toBeTruthy();
    expect(screen.getByText('2 hours each, logged for you once the committee confirms you came')).toBeTruthy();
    expect(screen.getByText('3 of 10 places taken')).toBeTruthy();
    expect(screen.getByText('Bring a water bottle.')).toBeTruthy();
    await press('Sign up');
    expect(onlyRpcCall('sign_up_for_community_opportunity')).toEqual({ p_opportunity_id: 'o1', p_profile_id: 'kai' });
  });

  it('has no names, no Change and no Cancel for them', async () => {
    await openOne('athlete', opp());
    expect(screen.queryByText('Who signed up')).toBeNull();
    expect(screen.queryByText('Change')).toBeNull();
    expect(screen.queryByText('Cancel this opportunity')).toBeNull();
  });

  it('shows the database’s refusal when it filled up meanwhile', async () => {
    await openOne('athlete', opp(), { rpcErrors: { sign_up_for_community_opportunity: 'It’s full.' } });
    await press('Sign up');
    expect(screen.getByText('It’s full.')).toBeTruthy();
  });

  it('offers the waiting list, not a sign-up, once it is full', async () => {
    await openOne('athlete', opp({ places: 3, taken: 3, waiting: 2 }));
    expect(screen.getByText('It’s full')).toBeTruthy();
    expect(screen.getByText('Full · 3 places · 2 waiting')).toBeTruthy();
    expect(screen.queryByText('Sign up')).toBeNull();
    expect(
      screen.getByText('If a place opens before it starts, it goes to whoever joined the list first, and they’re told.'),
    ).toBeTruthy();
    // Joining is the same sign-up: the database sees it is full and queues them.
    await press('Join the waiting list');
    expect(onlyRpcCall('sign_up_for_community_opportunity')).toEqual({ p_opportunity_id: 'o1', p_profile_id: 'kai' });
  });

  it('says their turn on the waiting list, and leaves it only after a second tap', async () => {
    await openOne(
      'athlete',
      opp({ places: 3, taken: 3, waiting: 2, people: [me({ signup_id: 's1', status: 'waiting', turn: 2 })] }),
    );
    expect(toneOf(screen.getByText('You’re 2nd on the waiting list. You’ll get a place if one opens'))).toBe('attention');
    expect(screen.queryByText('Join the waiting list')).toBeNull();
    await press('Leave the waiting list');
    expect(writes()).toEqual([]);
    expect(screen.getByText('The turn is given up. Joining again starts at the back of the list.')).toBeTruthy();
    await press('Leave the list');
    expect(onlyRpcCall('withdraw_from_community_opportunity')).toEqual({ p_signup_id: 's1' });
  });

  it('offers no waiting list on a full one that has started', async () => {
    await openOne('athlete', opp({ places: 3, taken: 3, started: true }));
    expect(screen.queryByText('Join the waiting list')).toBeNull();
  });

  it('withdraws their place only after a second tap', async () => {
    await openOne('athlete', opp({ people: [me({ signup_id: 's1', status: 'confirmed' })] }));
    expect(toneOf(screen.getByText('You have a place'))).toBe('done');
    await press('Withdraw');
    expect(writes()).toEqual([]);
    expect(
      screen.getByText(
        'The place goes to the next person on the waiting list, or back for someone else. You can sign up again while there’s room.',
      ),
    ).toBeTruthy();
    await press('Withdraw the sign-up');
    expect(onlyRpcCall('withdraw_from_community_opportunity')).toEqual({ p_signup_id: 's1' });
  });

  it('offers no withdrawal once it has started', async () => {
    await openOne('athlete', opp({ started: true, people: [me({ signup_id: 's1', status: 'confirmed' })] }));
    expect(screen.getByText('You have a place')).toBeTruthy();
    expect(screen.queryByText('Withdraw')).toBeNull();
  });

  it('says their hours are logged once the committee confirms they came', async () => {
    await openOne('athlete', opp({ started: true, ended: true, people: [me({ signup_id: 's1', status: 'confirmed', attended: true })] }));
    expect(toneOf(screen.getByText('You came. Your hours are logged'))).toBe('done');
    expect(screen.queryByText('3 of 10 places taken')).toBeNull();
  });

  it('offers nothing on one that is cancelled', async () => {
    await openOne('athlete', opp({ cancelled: true }));
    expect(screen.getByText('Cancelled')).toBeTruthy();
    expect(screen.queryByText('Sign up')).toBeNull();
  });

  it('says so when it is no longer there', async () => {
    await open('athlete', '/community-hours?tab=opportunities', list([]));
    await pushTo('/community-hours/opportunity?id=gone');
    await settle(6);
    expect(screen.getByText('This opportunity isn’t here any more.')).toBeTruthy();
  });
});

describe('an opportunity for an athlete under 18', () => {
  const kid = (extra: Partial<OpportunityPerson> = {}) => me({ profile_id: 'jordan', full_name: 'Jordan Junior', is_child: true, ...extra });

  it('asks to sign up, and is told a parent says yes first', async () => {
    await openOne('athlete', opp({ people: [kid()] }));
    expect(screen.queryByText('Sign up')).toBeNull();
    expect(screen.getByText('A parent or guardian says yes before you have a place.')).toBeTruthy();
    await press('Ask to sign up');
    expect(onlyRpcCall('sign_up_for_community_opportunity')).toEqual({ p_opportunity_id: 'o1', p_profile_id: 'jordan' });
  });

  it('asks to join the waiting list of a full one, and is told a parent says yes first', async () => {
    await openOne('athlete', opp({ places: 3, taken: 3, people: [kid()] }));
    expect(screen.queryByText('Ask to sign up')).toBeNull();
    expect(
      screen.getByText(
        'A parent or guardian says yes first. Then you get a place if one opens before it starts, in the order people joined.',
      ),
    ).toBeTruthy();
    await press('Ask to join the waiting list');
    expect(onlyRpcCall('sign_up_for_community_opportunity')).toEqual({ p_opportunity_id: 'o1', p_profile_id: 'jordan' });
  });

  it('can’t join the waiting list after a parent said no', async () => {
    await openOne('athlete', opp({ places: 3, taken: 3, people: [kid({ signup_id: 's2', status: 'declined' })] }));
    expect(screen.getByText('A parent or guardian said no')).toBeTruthy();
    expect(screen.queryByText('Ask to join the waiting list')).toBeNull();
  });

  it('says no place is held while a parent hasn’t answered', async () => {
    await openOne('athlete', opp({ people: [kid({ signup_id: 's2', status: 'awaiting_parent' })] }));
    expect(toneOf(screen.getByText('Waiting for a parent or guardian to say yes. No place is held yet'))).toBe('attention');
    expect(screen.queryByText('Say yes')).toBeNull();
    expect(screen.getByText('Withdraw')).toBeTruthy();
  });

  it('can’t ask again after a parent said no', async () => {
    await openOne('athlete', opp({ people: [kid({ signup_id: 's2', status: 'declined' })] }));
    expect(screen.getByText('A parent or guardian said no')).toBeTruthy();
    expect(screen.queryByText('Ask to sign up')).toBeNull();
  });

  it('has no sign-up on one run outside the club with no club adult named', async () => {
    await openOne('athlete', opp({ outside: true, organiser: 'City Fun Run', takes_minors: false, people: [kid()] }));
    expect(screen.getByText('Run by City Fun Run, not the club. For athletes 18 and over.')).toBeTruthy();
    expect(screen.getByText('This one is for athletes 18 and over')).toBeTruthy();
    expect(screen.queryByText('Ask to sign up')).toBeNull();
  });

  it('names the club adult who will be there on one run outside the club', async () => {
    await openOne('athlete', opp({ outside: true, organiser: 'City Fun Run', supervisor_name: 'Casey Coach', people: [kid()] }));
    expect(screen.getByText('Run by City Fun Run, not the club. Casey Coach from the club will be there.')).toBeTruthy();
    expect(screen.getByText('Ask to sign up')).toBeTruthy();
  });
});

describe('an opportunity for a parent', () => {
  it('says yes to their child’s ask', async () => {
    await openOne('guardian', opp({ people: [child({ signup_id: 's2', status: 'awaiting_parent' })] }));
    expect(toneOf(screen.getByText('Jordan Junior asked to sign up'))).toBe('attention');
    await press('Say yes');
    expect(onlyRpcCall('answer_community_signup')).toEqual({ p_signup_id: 's2', p_yes: true });
  });

  it('says no to their child’s ask', async () => {
    await openOne('guardian', opp({ people: [child({ signup_id: 's2', status: 'awaiting_parent' })] }));
    await press('Say no');
    expect(onlyRpcCall('answer_community_signup')).toEqual({ p_signup_id: 's2', p_yes: false });
  });

  it('is told a yes to a full one puts their child on the waiting list', async () => {
    await openOne('guardian', opp({ places: 3, taken: 3, people: [child({ signup_id: 's2', status: 'awaiting_parent' })] }));
    expect(
      screen.getByText('Jordan Junior asked to sign up. It’s full, so a yes puts them on the waiting list'),
    ).toBeTruthy();
    await press('Say yes');
    expect(onlyRpcCall('answer_community_signup')).toEqual({ p_signup_id: 's2', p_yes: true });
  });

  it('puts their child on the waiting list of a full one', async () => {
    await openOne('guardian', opp({ places: 3, taken: 3, people: [child()] }));
    expect(screen.queryByText('Sign Jordan up')).toBeNull();
    await press('Put Jordan on the waiting list');
    expect(onlyRpcCall('sign_up_for_community_opportunity')).toEqual({ p_opportunity_id: 'o1', p_profile_id: 'jordan' });
  });

  it('sees their child’s turn and takes them off the list', async () => {
    await openOne(
      'guardian',
      opp({ places: 3, taken: 3, people: [child({ signup_id: 's2', status: 'waiting', turn: 1 })] }),
    );
    expect(toneOf(screen.getByText('Jordan Junior is 1st on the waiting list'))).toBe('attention');
    await press('Take Jordan Junior off the waiting list');
    expect(writes()).toEqual([]);
    await press('Leave the list');
    expect(onlyRpcCall('withdraw_from_community_opportunity')).toEqual({ p_signup_id: 's2' });
  });

  it('signs their child up themselves, which is the yes', async () => {
    await openOne('guardian', opp({ people: [child()] }));
    await press('Sign Jordan up');
    expect(onlyRpcCall('sign_up_for_community_opportunity')).toEqual({ p_opportunity_id: 'o1', p_profile_id: 'jordan' });
  });

  it('can change a no to a yes by signing the child up', async () => {
    await openOne('guardian', opp({ people: [child({ signup_id: 's2', status: 'declined' })] }));
    expect(screen.getByText('You said no for Jordan Junior')).toBeTruthy();
    expect(screen.getByText('Sign Jordan up')).toBeTruthy();
  });

  it('withdraws their child’s place', async () => {
    await openOne('guardian', opp({ people: [child({ signup_id: 's2', status: 'confirmed' })] }));
    expect(screen.getByText('Jordan Junior has a place')).toBeTruthy();
    await press('Withdraw Jordan Junior');
    await press('Withdraw the sign-up');
    expect(onlyRpcCall('withdraw_from_community_opportunity')).toEqual({ p_signup_id: 's2' });
  });

  it('is told why a child can’t sign up to one for adults', async () => {
    await openOne('guardian', opp({ outside: true, organiser: 'City Fun Run', takes_minors: false, people: [child()] }));
    expect(screen.getByText('Jordan Junior can’t sign up: this one is for athletes 18 and over')).toBeTruthy();
    expect(screen.queryByText('Sign Jordan up')).toBeNull();
  });

  it('names each person when they are an athlete with a child', async () => {
    await openOne('guardian', opp({ people: [me(), child()] }));
    expect(screen.getByText('Sign myself up')).toBeTruthy();
    expect(screen.getByText('Sign Jordan up')).toBeTruthy();
  });

  it('shows the database’s refusal of an answer', async () => {
    await openOne('guardian', opp({ people: [child({ signup_id: 's2', status: 'awaiting_parent' })] }), {
      rpcErrors: { answer_community_signup: 'Only a verified parent or guardian can answer.' },
    });
    await press('Say yes');
    expect(screen.getByText('Only a verified parent or guardian can answer.')).toBeTruthy();
  });
});

describe('an opportunity for the people who run it', () => {
  it('gives the committee the names, Change and Cancel', async () => {
    await openOne('committee', opp({ sees_names: true, people: [] }), { canPost: true });
    await press('Who signed up');
    expect(screen).toHavePathname('/community-hours/signups');
    expect(screen).toHaveSearchParams({ id: 'o1' });
  });

  it('gives the named club adult the names and nothing else', async () => {
    await openOne('coach', opp({ sees_names: true, supervisor_name: 'Casey Coach', people: [] }));
    expect(screen.getByText('Who signed up')).toBeTruthy();
    expect(screen.queryByText('Change')).toBeNull();
    expect(screen.queryByText('Cancel this opportunity')).toBeNull();
    expect(screen.queryByText('Sign up')).toBeNull();
  });

  it('shows a coach who isn’t named on it no way to the names', async () => {
    await openOne('coach', opp({ people: [] }));
    expect(screen.queryByText('Who signed up')).toBeNull();
  });

  it('opens Change for one that hasn’t started', async () => {
    await openOne('committee', opp({ sees_names: true, people: [] }), { canPost: true });
    await press('Change');
    expect(screen).toHavePathname('/community-hours/post');
    expect(screen).toHaveSearchParams({ id: 'o1' });
  });

  it('cancels only after a warning and a second tap', async () => {
    await openOne('admin', opp({ sees_names: true, people: [] }), { canPost: true });
    await press('Cancel this opportunity');
    expect(writes()).toEqual([]);
    expect(screen.getByText('Everyone signed up sees it as cancelled, and nobody is given hours for it. This can’t be undone.')).toBeTruthy();
    await press('Cancel the opportunity');
    expect(onlyRpcCall('cancel_community_opportunity')).toEqual({ p_id: 'o1' });
  });

  it('offers no Change once it has started, and leads with who came', async () => {
    await openOne('committee', opp({ started: true, sees_names: true, to_confirm: 3, people: [] }), { canPost: true });
    expect(screen.queryByText('Change')).toBeNull();
    expect(screen.getByText('Confirm who came (3)')).toBeTruthy();
    expect(screen.getByText('Cancel this opportunity')).toBeTruthy();
  });

  it('offers no Cancel once it has finished', async () => {
    await openOne('committee', opp({ started: true, ended: true, sees_names: true, people: [] }), { canPost: true });
    expect(screen.queryByText('Cancel this opportunity')).toBeNull();
  });
});

// ---------------------------------------------------------------------------

async function openSignups(who: PersonaName, o: Opportunity, signups: OpportunitySignup[], backend: Backend = {}) {
  await open(who, '/community-hours?tab=opportunities', list([o], who !== 'coach'), { ...backend, signups });
  await pushTo(`/community-hours/signups?id=${o.id}`);
  await settle(6);
  clearCalls();
}

describe('who signed up', () => {
  const started = opp({ started: true, sees_names: true, people: [] });

  it('lists each sign-up, marks under 18s and says who signed them up', async () => {
    await openSignups('committee', opp({ sees_names: true, people: [] }), [
      signup(),
      signup({ id: 's2', profile_id: 'jordan', full_name: 'Jordan Junior', is_child: true, signed_by_name: 'Pat Parent' }),
      signup({ id: 's3', profile_id: 'sam', full_name: 'Sam Small', is_child: true, status: 'awaiting_parent' }),
    ]);
    expect(screen.getByText('Kai Senior')).toBeTruthy();
    expect(screen.getByText('Jordan Junior · under 18')).toBeTruthy();
    expect(screen.getByText('Signed up by Pat Parent')).toBeTruthy();
    expect(screen.getByText('Waiting for a parent’s yes. No place yet')).toBeTruthy();
    expect(screen.getByText('2 with a place · 1 waiting for a parent’s yes.')).toBeTruthy();
    // Nothing to confirm before it starts.
    expect(screen.queryByText('Came')).toBeNull();
  });

  it('lists the waiting list in order after the places, with each one’s turn', async () => {
    await openSignups('committee', opp({ places: 1, taken: 1, waiting: 2, sees_names: true, people: [] }), [
      signup(),
      signup({ id: 's2', profile_id: 'riley', full_name: 'Riley Reserve', status: 'waiting' }),
      signup({ id: 's3', profile_id: 'jordan', full_name: 'Jordan Junior', is_child: true, status: 'waiting', signed_by_name: 'Pat Parent' }),
    ]);
    expect(screen.getByText('1 with a place · 2 on the waiting list.')).toBeTruthy();
    expect(screen.getByText('1st on the waiting list. No place yet')).toBeTruthy();
    expect(screen.getByText('2nd on the waiting list. No place yet')).toBeTruthy();
  });

  it('offers no Came for someone still on the waiting list', async () => {
    await openSignups('committee', started, [
      signup({ can_decide: true }),
      signup({ id: 's2', profile_id: 'riley', full_name: 'Riley Reserve', status: 'waiting' }),
    ]);
    expect(screen.getAllByText('Came')).toHaveLength(1);
  });

  it('asks for this opportunity’s sign-ups only', async () => {
    await open('committee', '/community-hours?tab=opportunities', list([started], true), { signups: [signup()] });
    clearCalls();
    await pushTo('/community-hours/signups?id=o1');
    await settle(6);
    expect(onlyRpcCall('community_opportunity_signups_of')).toEqual({ p_opportunity_id: 'o1' });
  });

  it('logs an athlete’s hours with one tap on Came', async () => {
    await openSignups('committee', started, [signup({ can_decide: true })]);
    expect(screen.getByText('1 with a place. Tap Came to log 2 hours for an athlete.')).toBeTruthy();
    await press('Came');
    expect(onlyRpcCall('confirm_community_attendance')).toEqual({ p_signup_id: 's1', p_attended: true });
  });

  it('records someone who didn’t come, with no hours', async () => {
    await openSignups('committee', started, [signup({ can_decide: true })]);
    await press('Didn’t come');
    expect(onlyRpcCall('confirm_community_attendance')).toEqual({ p_signup_id: 's1', p_attended: false });
  });

  it('shows what was decided, and offers no second answer', async () => {
    await openSignups('committee', started, [
      signup({ attended: true }),
      signup({ id: 's2', profile_id: 'jo', full_name: 'Jo Open', attended: false }),
    ]);
    expect(toneOf(screen.getByText('Came. Hours logged'))).toBe('done');
    expect(screen.getAllByText('Didn’t come')).toHaveLength(1);
    expect(screen.queryByText('Came')).toBeNull();
  });

  it('leaves a member’s own sign-up and their child’s for someone else', async () => {
    await openSignups('committee', started, [
      signup({ can_decide: false }),
      signup({ id: 's2', profile_id: 'jo', full_name: 'Jo Open', can_decide: true }),
    ]);
    expect(screen.getAllByText('Came')).toHaveLength(1);
  });

  it('gives the named club adult the names and no Came button', async () => {
    await openSignups('coach', started, [signup(), signup({ id: 's2', profile_id: 'jo', full_name: 'Jo Open' })]);
    expect(screen.getByText('Kai Senior')).toBeTruthy();
    expect(screen.getByText('2 with a place.')).toBeTruthy();
    expect(screen.queryByText('Came')).toBeNull();
  });

  it('shows the database’s refusal and keeps the buttons', async () => {
    await openSignups('committee', started, [signup({ can_decide: true })], {
      rpcErrors: { confirm_community_attendance: 'Someone else confirms your own sign-up.' },
    });
    await press('Came');
    expect(screen.getByText('Someone else confirms your own sign-up.')).toBeTruthy();
    expect(screen.getByText('Came')).toBeTruthy();
  });

  it('says so when nobody signed up', async () => {
    await openSignups('committee', started, []);
    expect(screen.getByText('Nobody has signed up.')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------

async function openPost(who: PersonaName, params = '', data: Opportunities = list([], true), backend: Backend = {}) {
  await open(who, '/community-hours?tab=opportunities', data, backend);
  await pushTo(`/community-hours/post${params}`);
  await settle(6);
  clearCalls();
}

describe('posting an opportunity', () => {
  it('works out the hours between two times, to the half hour', () => {
    expect(hoursBetween('10:00', '12:00')).toBe(2);
    expect(hoursBetween('09:00', '10:20')).toBe(1.5);
    expect(hoursBetween('09:00', '09:10')).toBe(0.5);
    expect(hoursBetween('12:00', '10:00')).toBeNull();
    expect(hoursBetween(null, '10:00')).toBeNull();
  });

  it('posts what it is, where and when, with the hours suggested from the times', async () => {
    await openPost('committee');
    await fill('What it is', 'Junior clinic helpers');
    await fill('Where', 'Club courts');
    await chooseTime('Starts', '10am');
    await chooseTime('Finishes', '12pm');
    await press('Post');
    expect(onlyRpcCall('save_community_opportunity')).toEqual({
      p_id: null,
      p_title: 'Junior clinic helpers',
      p_details: '',
      p_place: 'Club courts',
      // A week from today (18 October 2026 in the club's time).
      p_day: '2026-10-25',
      p_start: '10:00',
      p_end: '12:00',
      p_hours: 2,
      p_places: null,
      p_outside: false,
      p_organiser: null,
      p_supervisor_id: null,
    });
    // Back to the list.
    expect(screen).toHavePathname('/community-hours');
  });

  it('takes the hours and places as typed', async () => {
    await openPost('committee');
    await fill('What it is', 'Junior clinic helpers');
    await fill('Where', 'Club courts');
    await chooseTime('Starts', '10am');
    await chooseTime('Finishes', '12pm');
    await fill('Hours for each athlete', '1.5');
    await fill('Places', '8');
    await press('Post');
    expect(onlyRpcCall('save_community_opportunity')).toMatchObject({ p_hours: 1.5, p_places: 8 });
  });

  it('names who runs one outside the club and the club adult who will be there', async () => {
    await openPost('admin');
    await fill('What it is', 'Fun run marshals');
    await fill('Where', 'Riverside park');
    await chooseTime('Starts', '8am');
    await chooseTime('Finishes', '11am');
    expect(screen.queryByText('Who runs it')).toBeNull();
    await flip('Run by someone outside the club', true);
    expect(screen.getByText('Nobody named: athletes 18 and over only.')).toBeTruthy();
    await fill('Who runs it', 'City Fun Run');
    await pickPerson('Club adult who will be there', 'Casey', 'Casey Coach');
    await press('Post');
    expect(onlyRpcCall('save_community_opportunity')).toMatchObject({
      p_outside: true,
      p_organiser: 'City Fun Run',
      p_supervisor_id: 'coach-1',
      p_hours: 3,
    });
  });

  it.each([
    ['no name', { where: 'Club courts', start: '10am', end: '12pm' }, 'Give it a name, such as “Junior clinic helpers”.'],
    ['no place', { what: 'Junior clinic helpers', start: '10am', end: '12pm' }, 'Say where it is.'],
    ['no times', { what: 'Junior clinic helpers', where: 'Club courts' }, 'Enter when it starts and finishes, such as 9:00 am.'],
    ['a finish before the start', { what: 'Junior clinic helpers', where: 'Club courts', start: '10am', end: '9am' }, 'It has to finish after it starts.'],
    ['hours that aren’t half hours', { what: 'Junior clinic helpers', where: 'Club courts', start: '10am', end: '12pm', hours: '1.2' }, 'Enter the hours each athlete is given, in half hours, such as 2.'],
    ['places that aren’t a number', { what: 'Junior clinic helpers', where: 'Club courts', start: '10am', end: '12pm', places: '0' }, 'Enter how many places there are, or leave it empty for no limit.'],
  ])('stops with %s and saves nothing', async (_name, typed: Record<string, string>, message) => {
    await openPost('committee');
    if (typed.what) await fill('What it is', typed.what);
    if (typed.where) await fill('Where', typed.where);
    if (typed.start) await chooseTime('Starts', typed.start);
    if (typed.end) await chooseTime('Finishes', typed.end);
    if (typed.hours) await fill('Hours for each athlete', typed.hours);
    if (typed.places) await fill('Places', typed.places);
    await press('Post');
    expect(screen.getByText(message)).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  it('asks who runs one outside the club', async () => {
    await openPost('committee');
    await fill('What it is', 'Fun run marshals');
    await fill('Where', 'Riverside park');
    await chooseTime('Starts', '8am');
    await chooseTime('Finishes', '11am');
    await flip('Run by someone outside the club', true);
    await press('Post');
    expect(screen.getByText('Say who runs it.')).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  it('shows the database’s refusal and stays on the form', async () => {
    await openPost('committee', '', list([], true), {
      rpcErrors: { save_community_opportunity: 'Only the committee and admins post opportunities.' },
    });
    await fill('What it is', 'Junior clinic helpers');
    await fill('Where', 'Club courts');
    await chooseTime('Starts', '10am');
    await chooseTime('Finishes', '12pm');
    await press('Post');
    expect(screen.getByText('Only the committee and admins post opportunities.')).toBeTruthy();
    expect(screen).toHavePathname('/community-hours/post');
  });

  it('starts a change from what it says now, and saves it under the same id', async () => {
    const posted = opp({ sees_names: true, people: [], outside: true, organiser: 'City Fun Run', supervisor_name: 'Casey Coach', places: 10 });
    await openPost('committee', '?id=o1', list([posted], true));
    expect(fieldLabelled('What it is').props.value).toBe('Junior clinic helpers');
    expect(fieldLabelled('Places').props.value).toBe('10');
    await fill('Places', '12');
    await press('Save changes');
    expect(onlyRpcCall('save_community_opportunity')).toEqual({
      p_id: 'o1',
      p_title: 'Junior clinic helpers',
      p_details: 'Bring a water bottle.',
      p_place: 'Club courts',
      p_day: '2026-10-25',
      p_start: '10:00',
      p_end: '12:00',
      p_hours: 2,
      p_places: 12,
      p_outside: true,
      p_organiser: 'City Fun Run',
      p_supervisor_id: 'coach-1',
    });
  });

  it('won’t change one that has started', async () => {
    await openPost('committee', '?id=o1', list([opp({ started: true, people: [] })], true));
    expect(screen.getByText('This opportunity can’t be changed any more.')).toBeTruthy();
    expect(screen.queryByText('Save changes')).toBeNull();
    expect(rpcCalls('save_community_opportunity')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------

const progress = (extra: Partial<CommunityHoursProgress> = {}): CommunityHoursProgress => ({
  profile_id: 'kai',
  full_name: 'Kai Senior',
  is_child: false,
  groups: 'Open Squad, Open A',
  target_hours: 4,
  extra_hours: 0,
  approved_hours: 4,
  pending_hours: 0,
  ...extra,
});

const reportRow = (extra: Partial<OpportunityReportRow> = {}): OpportunityReportRow => ({
  id: 'o1',
  title: 'Junior clinic helpers',
  place: 'Club courts',
  day: '2026-10-11',
  hours: 2,
  places: 3,
  outside: false,
  cancelled: false,
  ended: true,
  signed_up: 3,
  waiting: 1,
  came: 2,
  absent: 0,
  unconfirmed: 1,
  ...extra,
});

async function openReport(who: PersonaName, backend: Backend = {}) {
  await open(who, '/community-hours/report', list([]), {
    summary: home({ people: [], can_approve: true, sees_athletes: true }),
    ...backend,
    rpcs: {
      community_hours_progress: [
        progress(),
        progress({ profile_id: 'jordan', full_name: 'Jordan Junior', is_child: true, approved_hours: 1, pending_hours: 2 }),
      ],
      community_opportunities_report: [reportRow()],
      ...backend.rpcs,
    },
  });
}

describe('the season report', () => {
  it('is on the hub for the people who approve hours', async () => {
    await open('committee', '/community-hours', list([]), {
      summary: home({ people: [], can_approve: true, sees_athletes: true }),
    });
    await press('Season report');
    expect(screen).toHavePathname('/community-hours/report');
  });

  it.each(['athlete', 'guardian', 'coach'] as PersonaName[])('is not on the hub for the %s', async (who) => {
    await open(who, '/community-hours', list([]));
    expect(screen.queryByText('Season report')).toBeNull();
  });

  it('leads with the season in numbers', async () => {
    await openReport('committee');
    expect(screen.getByText('Athletes’ hours and opportunities for 2026–27')).toBeTruthy();
    for (const label of [
      'Athletes',
      'Reached their target',
      'Still to do',
      'Hours approved',
      'Hours waiting',
      'Opportunities',
      'Who came to confirm',
      'Hours from opportunities',
    ]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(rpcNames()).toContain('community_hours_progress');
    expect(rpcNames()).toContain('community_opportunities_report');
    // Counts only: the report never asks for anyone's sign-ups or logs.
    expect(rpcNames()).not.toContain('community_opportunity_signups_of');
    expect(rpcNames()).not.toContain('community_hour_entries_of');
  });

  it.each(['committee', 'admin'] as PersonaName[])('opens an athlete’s logs for the %s', async (who) => {
    await openReport(who);
    await press('Still to do');
    await press(/Jordan Junior/);
    expect(screen.getByText('screen:person')).toBeTruthy();
  });

  it('says so when it can’t be loaded', async () => {
    await openReport('committee', { rpcErrors: { community_opportunities_report: 'No.' } });
    expect(screen.getByText('The report couldn’t be loaded. Pull down to try again.')).toBeTruthy();
    expect(screen.queryByText('Hours approved')).toBeNull();
  });
});

// ---------------------------------------------------------------------------

describe('an opportunity on the calendar', () => {
  const mine = opp({ people: [me({ signup_id: 's1', status: 'confirmed' })] });

  async function openEvent(who: PersonaName, data: Opportunities) {
    await open(who, `/event/${encodeURIComponent('opportunity:o1')}`, data);
    await settle(6);
  }

  it('shows one the member has a place on, and opens the opportunity', async () => {
    await openEvent('athlete', list([mine]));
    expect(screen.getByText('Junior clinic helpers')).toBeTruthy();
    expect(screen.getByText(/You have a place\./)).toBeTruthy();
    // It is the club's, not the member's to copy into another calendar.
    expect(screen.queryByText('Copy to another calendar')).toBeNull();
    expect(screen.queryByText('Copy or move')).toBeNull();
    await press('Open the opportunity');
    expect(screen).toHavePathname('/community-hours/opportunity');
  });

  it('has nothing for one the member only looked at, or is waiting for', async () => {
    await openEvent('athlete', list([opp({ places: 3, taken: 3, people: [me({ signup_id: 's1', status: 'waiting', turn: 1 })] })]));
    expect(screen.queryByText('Open the opportunity')).toBeNull();
  });

  it('asks for no opportunities while Community hours is off', async () => {
    setClubFeatures({ communityHours: false });
    await openEvent('athlete', list([mine]));
    expect(rpcNames()).not.toContain('community_opportunities');
    expect(screen.queryByText('Open the opportunity')).toBeNull();
  });
});
