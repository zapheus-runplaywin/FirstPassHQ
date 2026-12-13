/**
 * Community hours (docs/specs/community-hours.md): the hub
 * (src/app/community-hours/index.tsx), one athlete's hours (person.tsx),
 * logging or changing hours (log.tsx), the committee's logs to approve
 * (approve.tsx), athletes' totals (athletes.tsx) and the admin's target and
 * extra hours (settings.tsx).
 *
 * The database decides who reads and does what (`community_hours_home` and
 * the functions behind it, supabase/tests/community-hours.sql). These tests
 * hold the screens to what it returns: athletes and parents log and fix
 * hours; coaches and managers see totals and never what the hours were for;
 * the committee approves or sends back with a reason; only admins set the
 * target and extra hours.
 */
import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import AdjustCommunityHoursScreen from '@/app/community-hours/adjust';
import ApproveCommunityHoursScreen from '@/app/community-hours/approve';
import CommunityHoursAthletesScreen, { reachedLine } from '@/app/community-hours/athletes';
import { reminderCount } from '@/components/community-hours-reminder';
import CommunityHoursScreen from '@/app/community-hours/index';
import LogCommunityHoursScreen from '@/app/community-hours/log';
import CommunityHoursPersonScreen from '@/app/community-hours/person';
import CommunityHoursSettingsScreen from '@/app/community-hours/settings';
import type {
  CommunityHoursAdjustment,
  CommunityHoursEntry,
  CommunityHoursHome,
  CommunityHoursPerson,
  CommunityHoursProgress,
  CommunityHoursReminder,
  CommunityHoursToApprove,
} from '@/lib/community-hours';

import { clearCalls, fieldLabelled, onlyRpcCall, pushTo, rpcCalls, rpcNames } from './helpers/calls';
import {
  openScreen,
  resetClub,
  setClubFeatures,
  settle,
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

jest.setTimeout(20000);

beforeEach(() => {
  resetClub();
  setClubFeatures({ communityHours: true });
  clearCalls();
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

/** The RPCs that change something. */
const WRITES = [
  'log_community_hours',
  'change_community_hours',
  'withdraw_community_hours',
  'decide_community_hours',
  'admin_set_community_hours_target',
  'admin_set_extra_community_hours',
  'admin_set_community_hours_roles',
];
const writes = () => rpcNames().filter((n) => WRITES.includes(n));

function person(extra: Partial<CommunityHoursPerson> = {}): CommunityHoursPerson {
  return {
    profile_id: 'kai',
    full_name: 'Kai Senior',
    relation: 'self',
    target_hours: 4,
    extra_hours: 2,
    approved_hours: 2.5,
    pending_hours: 1,
    returned_count: 0,
    ...extra,
  };
}

function home(extra: Partial<CommunityHoursHome> = {}): CommunityHoursHome {
  return {
    season: 2026,
    target_hours: 4,
    extra_label: 'AUSTEAM',
    target_set: true,
    people: [person()],
    can_approve: false,
    to_approve: 0,
    sees_athletes: false,
    can_set: false,
    ...extra,
  };
}

function entry(extra: Partial<CommunityHoursEntry> = {}): CommunityHoursEntry {
  return {
    id: 'log-1',
    season: 2026,
    done_on: '2026-10-10',
    hours: 1,
    what: 'Helped at the junior clinic',
    status: 'pending',
    logged_by_name: null,
    created_at: '2026-10-10T04:00:00Z',
    decided_by_name: null,
    decided_at: null,
    decision_note: null,
    can_change: true,
    ...extra,
  };
}

function waiting(extra: Partial<CommunityHoursToApprove> = {}): CommunityHoursToApprove {
  return {
    id: 'log-1',
    profile_id: 'kai',
    full_name: 'Kai Senior',
    is_child: false,
    done_on: '2026-10-10',
    hours: 1.5,
    what: 'Helped at the junior clinic',
    logged_by_name: null,
    created_at: '2026-10-10T04:00:00Z',
    ...extra,
  };
}

function athlete(extra: Partial<CommunityHoursProgress> = {}): CommunityHoursProgress {
  return {
    profile_id: 'kai',
    full_name: 'Kai Senior',
    is_child: false,
    groups: 'Open Squad, Open A',
    target_hours: 4,
    extra_hours: 2,
    approved_hours: 2.5,
    pending_hours: 1,
    ...extra,
  };
}

const SCREENS = {
  'community-hours/index': CommunityHoursScreen,
  'community-hours/person': placeholder('person'),
  'community-hours/log': placeholder('log'),
  'community-hours/approve': placeholder('approve'),
  'community-hours/athletes': placeholder('athletes'),
  'community-hours/settings': placeholder('settings'),
  'community-hours/adjust': placeholder('adjust'),
};

async function openHub(
  who: PersonaName,
  summary: CommunityHoursHome | null,
  entries: CommunityHoursEntry[] = [],
  options: BackendOptions = {},
) {
  await openScreen(
    who,
    SCREENS,
    '/community-hours',
    {},
    { ...options, rpcs: { community_hours_home: summary, community_hour_entries_of: entries, ...options.rpcs } },
  );
}

// ---------------------------------------------------------------------------

describe('community hours for an athlete', () => {
  it('leads with their hours against the target, extra hours named the club’s way', async () => {
    await openHub('athlete', home());
    expect(screen.getByText('2.5 of 6 hours')).toBeTruthy();
    expect(screen.getByText('3.5 to do this season · 1 hour waiting for approval')).toBeTruthy();
    expect(screen.getByText('Target 4 hours + 2 AUSTEAM')).toBeTruthy();
    expect(screen.queryByText('Target reached')).toBeNull();
  });

  it('shows their logs on the same screen, read for them alone', async () => {
    await openHub('athlete', home(), [entry(), entry({ id: 'log-2', status: 'approved', decided_by_name: 'Harper Committee', can_change: false, what: 'Ground clean-up' })]);
    expect(onlyRpcCall('community_hour_entries_of')).toEqual({ p_profile_id: 'kai' });
    expect(screen.getByText('Helped at the junior clinic')).toBeTruthy();
    expect(toneOf(screen.getByText('Approved by Harper Committee'))).toBe('done');
    expect(toneOf(screen.getByText('Waiting for approval'))).toBe('plain');
  });

  it('says so when the target is reached', async () => {
    await openHub('athlete', home({ people: [person({ approved_hours: 6, pending_hours: 0 })] }));
    expect(toneOf(screen.getByText('Target reached'))).toBe('done');
  });

  it('says when the club has set no target yet', async () => {
    await openHub('athlete', home({ target_set: false, target_hours: 0, people: [person({ target_hours: 0, extra_hours: 0 })] }));
    expect(screen.getByText('The club hasn’t set a target for this season yet.')).toBeTruthy();
    // Setting it is the admin's job.
    expect(screen.queryByText('Set the target')).toBeNull();
  });

  it('opens Log hours for themselves', async () => {
    await openHub('athlete', home());
    await press('Log hours');
    expect(screen.getByText('screen:log')).toBeTruthy();
    expect(screen).toHaveSearchParams({ profile: 'kai' });
  });

  it('has none of the committee’s or admin’s work', async () => {
    await openHub('athlete', home());
    expect(screen.queryByText('Approve hours')).toBeNull();
    expect(screen.queryByText('Athletes’ hours')).toBeNull();
    expect(screen.queryByText('Target and extra hours')).toBeNull();
  });

  it('shows why a log was sent back, first, and opens it to fix', async () => {
    await openHub('athlete', home({ people: [person({ returned_count: 1 })] }), [
      entry({ id: 'ok', what: 'Ground clean-up' }),
      entry({ id: 'back', status: 'returned', decided_by_name: 'Harper Committee', decision_note: 'Which day was this?', done_on: '2026-09-01' }),
    ]);
    expect(toneOf(screen.getByText('Sent back'))).toBe('attention');
    expect(screen.getByText('Harper Committee: Which day was this?')).toBeTruthy();
    await press('Fix and send again');
    expect(screen.getByText('screen:log')).toBeTruthy();
    expect(screen).toHaveSearchParams({ profile: 'kai', id: 'back' });
  });

  it('withdraws a waiting log only after a second tap', async () => {
    await openHub('athlete', home(), [entry()]);
    await press('Withdraw');
    expect(writes()).toEqual([]);
    expect(screen.getByText('These hours won’t be counted. The committee no longer sees this log.')).toBeTruthy();
    await press('Withdraw these hours');
    expect(onlyRpcCall('withdraw_community_hours')).toEqual({ p_id: 'log-1' });
  });

  it('shows the database’s refusal when a withdrawal fails', async () => {
    await openHub('athlete', home(), [entry()], { rpcErrors: { withdraw_community_hours: 'These hours have been approved or withdrawn already.' } });
    await press('Withdraw');
    await press('Withdraw these hours');
    expect(screen.getByText('These hours have been approved or withdrawn already.')).toBeTruthy();
  });

  it('offers no change or withdrawal on approved hours', async () => {
    await openHub('athlete', home(), [entry({ status: 'approved', can_change: false })]);
    expect(screen.queryByText('Change')).toBeNull();
    expect(screen.queryByText('Withdraw')).toBeNull();
  });

  it('shows a few logs at a time, and folds earlier seasons away', async () => {
    const many = Array.from({ length: 7 }, (_, i) => entry({ id: `log-${i}`, what: `Job number ${i}` }));
    await openHub('athlete', home(), [...many, entry({ id: 'old', season: 2025, what: 'Last year’s fun run' })]);
    expect(screen.getByText('Job number 4')).toBeTruthy();
    expect(screen.queryByText('Job number 5')).toBeNull();
    expect(screen.queryByText('Last year’s fun run')).toBeNull();
    expect(screen.getByText('1 log')).toBeTruthy();
    await press('Show all 7 logs');
    expect(screen.getByText('Job number 6')).toBeTruthy();
    await press('Earlier seasons');
    expect(screen.getByText('Last year’s fun run')).toBeTruthy();
  });

  it('says so when the club has it off for them', async () => {
    await openHub('athlete', null);
    expect(screen.getByText('Community hours aren’t turned on for you.')).toBeTruthy();
    expect(rpcNames()).not.toContain('community_hour_entries_of');
  });
});

describe('community hours for a parent', () => {
  const jordan = person({ profile_id: 'jordan', full_name: 'Jordan Junior', relation: 'guardian', extra_hours: 0 });

  it('shows one child’s hours and logs straight away, by name', async () => {
    await openHub('guardian', home({ people: [jordan] }), [entry({ logged_by_name: 'Logan Parent' })]);
    expect(screen.getByText('Jordan Junior')).toBeTruthy();
    expect(screen.getByText('2.5 of 4 hours')).toBeTruthy();
    expect(screen.getByText('Logged by Logan Parent')).toBeTruthy();
    expect(onlyRpcCall('community_hour_entries_of')).toEqual({ p_profile_id: 'jordan' });
  });

  it('lists two children, flags the one with a log sent back, and opens either', async () => {
    await openHub('guardian', home({ people: [jordan, { ...jordan, profile_id: 'sam', full_name: 'Sam Junior', returned_count: 2 }] }));
    expect(screen.getByText('Jordan Junior')).toBeTruthy();
    expect(toneOf(screen.getByText('2 sent back to fix'))).toBe('attention');
    // Nobody's logs are read until one child is opened.
    expect(rpcNames()).not.toContain('community_hour_entries_of');
    await press('Sam Junior');
    expect(screen.getByText('screen:person')).toBeTruthy();
    expect(screen).toHaveSearchParams({ profile: 'sam' });
  });
});

describe('community hours for the people who look after them', () => {
  it('gives a coach their athletes’ totals and nothing else', async () => {
    await openHub('coach', home({ people: [], sees_athletes: true }));
    expect(screen.getByText('Your athletes’ hours against their target')).toBeTruthy();
    expect(screen.queryByText('Approve hours')).toBeNull();
    expect(screen.queryByText('Target and extra hours')).toBeNull();
    expect(screen.queryByText('Log hours')).toBeNull();
    await press('Athletes’ hours');
    expect(screen.getByText('screen:athletes')).toBeTruthy();
  });

  it('gives the committee the logs to approve, counted, and every athlete’s totals', async () => {
    await openHub('committee', home({ people: [], can_approve: true, to_approve: 3, sees_athletes: true }));
    expect(screen.getByText('3 logs waiting')).toBeTruthy();
    expect(screen.getByText('Every athlete’s hours against their target')).toBeTruthy();
    expect(screen.queryByText('Target and extra hours')).toBeNull();
    await press('Approve hours');
    expect(screen.getByText('screen:approve')).toBeTruthy();
  });

  it('says when nothing waits', async () => {
    await openHub('committee', home({ people: [], can_approve: true, sees_athletes: true }));
    expect(screen.getByText('Nothing waiting')).toBeTruthy();
  });

  it('gives an admin the target as well, in the club’s words', async () => {
    await openHub('admin', home({ people: [], can_approve: true, sees_athletes: true, can_set: true }));
    expect(screen.getByText('4 hours each · extra hours are called “AUSTEAM”')).toBeTruthy();
    await press('Target and extra hours');
    expect(screen.getByText('screen:settings')).toBeTruthy();
  });

  it('asks an admin to set the target before anything else', async () => {
    await openHub('admin', home({ people: [], target_set: false, target_hours: 0, can_approve: true, sees_athletes: true, can_set: true }));
    expect(toneOf(screen.getByText('Set this season’s target'))).toBe('attention');
    await press('Set the target');
    expect(screen.getByText('screen:settings')).toBeTruthy();
  });

  it('gives an admin who is also an athlete their own hours as a card, with the work under it', async () => {
    await openHub('admin', home({ can_approve: true, sees_athletes: true, can_set: true }));
    expect(screen.getByText('Your hours')).toBeTruthy();
    expect(screen.getByText('Approve hours')).toBeTruthy();
    await press('Your hours');
    expect(screen).toHaveSearchParams({ profile: 'kai' });
  });
});

// ---------------------------------------------------------------------------

async function openLog(
  who: PersonaName,
  params: string,
  summary: CommunityHoursHome,
  options: BackendOptions = {},
) {
  await openScreen(who, { ...SCREENS, 'community-hours/log': LogCommunityHoursScreen }, '/community-hours', {}, {
    ...options,
    rpcs: { community_hours_home: summary, community_hour_entries_of: [], ...options.rpcs },
  });
  await pushTo(`/community-hours/log?${params}`);
  clearCalls();
}

describe('logging hours', () => {
  it('sends the day, hours and what they did for the committee to approve', async () => {
    await openLog('athlete', 'profile=kai', home());
    await press('1.5');
    await fill('What you did and where', '  Helped at the junior clinic, club courts ');
    await press('Send for approval');
    expect(onlyRpcCall('log_community_hours')).toEqual({
      p_profile_id: 'kai',
      p_done_on: '2026-10-18',
      p_hours: 1.5,
      p_what: '  Helped at the junior clinic, club courts ',
    });
    // Back to where they came from.
    expect(await screen.findByText('2.5 of 6 hours')).toBeTruthy();
  });

  it('takes hours typed in half hours, with a comma or a point', async () => {
    await openLog('athlete', 'profile=kai', home());
    await fill('Or type the hours', '2,5');
    await fill('What you did and where', 'Scored at the school carnival');
    await press('Send for approval');
    expect(onlyRpcCall('log_community_hours').p_hours).toBe(2.5);
  });

  it.each(['', '0.3', '25', 'lots'])('asks for hours in half hours when given "%s", saving nothing', async (typed) => {
    await openLog('athlete', 'profile=kai', home());
    await fill('Or type the hours', typed);
    await fill('What you did and where', 'Scored at the school carnival');
    await press('Send for approval');
    expect(screen.getByText('Enter the hours in half hours, such as 1.5.')).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  it('asks what they did, saving nothing', async () => {
    await openLog('athlete', 'profile=kai', home());
    await press('2');
    await press('Send for approval');
    expect(screen.getByText('Say what you did and where.')).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  it('shows the database’s refusal and stays on the form', async () => {
    await openLog('athlete', 'profile=kai', home(), { rpcErrors: { log_community_hours: 'You can’t log community hours for this person.' } });
    await press('1');
    await fill('What you did and where', 'Scored at the school carnival');
    await press('Send for approval');
    expect(screen.getByText('You can’t log community hours for this person.')).toBeTruthy();
    expect(screen.getByText('Send for approval')).toBeTruthy();
  });

  it('tells an athlete who reads what they write', async () => {
    await openLog('athlete', 'profile=kai', home());
    expect(screen.getByText('The committee and admins read this. Your coaches and managers see your total hours only.')).toBeTruthy();
  });

  it('words it for a parent logging for their child', async () => {
    const jordan = person({ profile_id: 'jordan', full_name: 'Jordan Junior', relation: 'guardian' });
    await openLog('guardian', 'profile=jordan', home({ people: [jordan] }));
    expect(screen.getByText('Log community hours Jordan Junior has done. They count once the committee approves them.')).toBeTruthy();
    await press('3');
    await fill('What they did and where', 'Marshal at the charity fun run');
    await press('Send for approval');
    expect(onlyRpcCall('log_community_hours')).toMatchObject({ p_profile_id: 'jordan', p_hours: 3 });
  });

  it('changes a log sent back, starting from what it said and showing why', async () => {
    await openLog('athlete', 'profile=kai&id=back', home(), {
      rpcs: {
        community_hour_entries_of: [
          entry({ id: 'back', status: 'returned', hours: 2, done_on: '2026-10-01', what: 'Helped out', decision_note: 'Where was it?' }),
        ],
      },
    });
    expect(screen.getByText('The committee sent this back: Where was it?')).toBeTruthy();
    expect(fieldLabelled('What you did and where').props.value).toBe('Helped out');
    await fill('What you did and where', 'Helped at the junior clinic at the club courts');
    await press('Send again for approval');
    expect(onlyRpcCall('change_community_hours')).toEqual({
      p_id: 'back',
      p_done_on: '2026-10-01',
      p_hours: 2,
      p_what: 'Helped at the junior clinic at the club courts',
    });
    expect(rpcNames()).not.toContain('log_community_hours');
  });

  it('won’t change a log that has since been approved', async () => {
    await openLog('athlete', 'profile=kai&id=done', home(), {
      rpcs: { community_hour_entries_of: [entry({ id: 'done', status: 'approved', can_change: false })] },
    });
    expect(screen.getByText('These hours can’t be changed any more.')).toBeTruthy();
    await press('Send again for approval');
    expect(writes()).toEqual([]);
  });
});

// ---------------------------------------------------------------------------

async function openApprove(list: CommunityHoursToApprove[], options: BackendOptions = {}) {
  await openScreen('committee', { 'community-hours/approve': ApproveCommunityHoursScreen }, '/community-hours/approve', {}, {
    ...options,
    rpcs: { community_hours_to_approve: list, ...options.rpcs },
  });
}

describe('approving hours', () => {
  it('lists what is waiting, marking a child and who logged for them', async () => {
    await openApprove([
      waiting(),
      waiting({ id: 'log-2', profile_id: 'jordan', full_name: 'Jordan Junior', is_child: true, logged_by_name: 'Logan Parent', what: 'Ground clean-up' }),
    ]);
    expect(screen.getByText(/2 logs waiting, oldest first/)).toBeTruthy();
    expect(screen.getByText('Kai Senior')).toBeTruthy();
    expect(screen.getByText('Jordan Junior · under 18')).toBeTruthy();
    expect(screen.getByText('Logged by Logan Parent')).toBeTruthy();
  });

  it('approves in one tap and takes the log off the list', async () => {
    await openApprove([waiting(), waiting({ id: 'log-2', full_name: 'Riley Brown' })]);
    await press('Approve 1.5 hours');
    expect(onlyRpcCall('decide_community_hours')).toEqual({ p_id: 'log-1', p_approve: true, p_note: null });
    expect(screen.queryByText('Kai Senior')).toBeNull();
    expect(screen.getByText('Riley Brown')).toBeTruthy();
  });

  it('says all done after the last one', async () => {
    await openApprove([waiting()]);
    await press('Approve 1.5 hours');
    expect(toneOf(screen.getByText('All done. Nothing else is waiting.'))).toBe('done');
  });

  it('needs a reason to send a log back', async () => {
    await openApprove([waiting()]);
    await press('Send back');
    await press('Send back');
    expect(screen.getByText('Say why you’re sending these hours back.')).toBeTruthy();
    expect(writes()).toEqual([]);
    await fill('Why are you sending it back?', 'Which day was this?');
    await press('Send back');
    expect(onlyRpcCall('decide_community_hours')).toEqual({ p_id: 'log-1', p_approve: false, p_note: 'Which day was this?' });
    expect(screen.queryByText('Kai Senior')).toBeNull();
  });

  it('can back out of sending back', async () => {
    await openApprove([waiting()]);
    await press('Send back');
    await press('Cancel');
    expect(screen.getByText('Approve 1.5 hours')).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  it('shows the database’s refusal and keeps the log listed', async () => {
    await openApprove([waiting()], { rpcErrors: { decide_community_hours: 'You can’t approve these community hours.' } });
    await press('Approve 1.5 hours');
    expect(screen.getByText('You can’t approve these community hours.')).toBeTruthy();
    expect(screen.getByText('Kai Senior')).toBeTruthy();
  });

  it('says when nothing is waiting', async () => {
    await openApprove([]);
    expect(screen.getByText('Nothing is waiting for approval.')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------

const ATHLETES = [
  athlete(),
  athlete({ profile_id: 'jordan', full_name: 'Jordan Junior', is_child: true, groups: '17 & Under', extra_hours: 0, approved_hours: 4, pending_hours: 0 }),
];

async function openAthletes(
  who: PersonaName,
  summary: CommunityHoursHome,
  list = ATHLETES,
  backend: BackendOptions = {},
) {
  await openScreen(
    who,
    { 'community-hours/athletes': CommunityHoursAthletesScreen, 'community-hours/person': placeholder('person') },
    '/community-hours/athletes',
    {},
    {
      ...backend,
      rpcs: { community_hours_home: summary, community_hours_progress: list, community_hours_reminder: null, ...backend.rpcs },
    },
  );
  await settle(4);
}

const ADMIN_HOME = () => home({ people: [], can_approve: true, sees_athletes: true, can_set: true });
const reminder = (extra: Partial<CommunityHoursReminder> = {}): CommunityHoursReminder => ({
  id: null,
  ends_on: null,
  sent_on: null,
  sent_by_name: null,
  athletes: 6,
  ...extra,
});
const SHOWING = reminder({ id: 'r1', ends_on: '2026-11-01', sent_on: '2026-10-18', sent_by_name: 'Alex Admin' });

describe('the reminder an admin sends', () => {
  it('says how many athletes have hours left, and that nobody is reminded unless they send one', async () => {
    await openAthletes('admin', ADMIN_HOME(), ATHLETES, { rpcs: { community_hours_reminder: reminder() } });
    expect(screen.getByText('6 athletes have hours left to log')).toBeTruthy();
    expect(screen.getByText('Nobody is reminded unless you send a reminder.')).toBeTruthy();
    expect(screen.queryByText('Stop the reminder')).toBeNull();
  });

  it('sends only after the admin chooses how long it shows', async () => {
    await openAthletes('admin', ADMIN_HOME(), ATHLETES, { rpcs: { community_hours_reminder: reminder() } });
    clearCalls();
    await press('Remind them');
    expect(rpcNames()).not.toContain('admin_send_community_hours_reminder');
    await press('4 weeks');
    await press('Send the reminder');
    expect(onlyRpcCall('admin_send_community_hours_reminder')).toEqual({ p_days: 28 });
  });

  it('sends for two weeks unless the admin chooses otherwise, and can be put off', async () => {
    await openAthletes('admin', ADMIN_HOME(), ATHLETES, { rpcs: { community_hours_reminder: reminder() } });
    clearCalls();
    await press('Remind them');
    await press('Not now');
    expect(screen.queryByText('Send the reminder')).toBeNull();
    await press('Remind them');
    await press('Send the reminder');
    expect(onlyRpcCall('admin_send_community_hours_reminder')).toEqual({ p_days: 14 });
  });

  it('says until when one is showing and who sent it', async () => {
    await openAthletes('admin', ADMIN_HOME(), ATHLETES, { rpcs: { community_hours_reminder: SHOWING } });
    expect(toneOf(screen.getByText(/^A reminder is showing until /))).toBe('attention');
    expect(screen.getByText(/6 athletes have hours left to log and still have the to-do\. Sent by Alex Admin on /)).toBeTruthy();
    expect(screen.getByText('Send a new reminder')).toBeTruthy();
  });

  it('stops one only after a second tap', async () => {
    await openAthletes('admin', ADMIN_HOME(), ATHLETES, { rpcs: { community_hours_reminder: SHOWING } });
    clearCalls();
    await press('Stop the reminder');
    expect(rpcNames()).not.toContain('admin_stop_community_hours_reminder');
    await press('Stop it now');
    expect(rpcNames()).toContain('admin_stop_community_hours_reminder');
  });

  it('offers nothing to send when nobody has hours left', async () => {
    await openAthletes('admin', ADMIN_HOME(), ATHLETES, { rpcs: { community_hours_reminder: reminder({ athletes: 0 }) } });
    expect(screen.getByText('0 athletes have hours left to log')).toBeTruthy();
    expect(screen.queryByText('Remind them')).toBeNull();
  });

  it('shows the database’s refusal and keeps the choice open', async () => {
    await openAthletes('admin', ADMIN_HOME(), ATHLETES, {
      rpcs: { community_hours_reminder: reminder() },
      rpcErrors: { admin_send_community_hours_reminder: 'Only an admin sends a community hours reminder.' },
    });
    await press('Remind them');
    await press('Send the reminder');
    expect(screen.getByText('Only an admin sends a community hours reminder.')).toBeTruthy();
    expect(screen.getByText('Send the reminder')).toBeTruthy();
  });

  it.each(['committee', 'coach'] as PersonaName[])('is not there for the %s, and is never asked for', async (who) => {
    await openAthletes(who, home({ people: [], can_approve: who === 'committee', sees_athletes: true }), ATHLETES, {
      rpcs: { community_hours_reminder: reminder() },
    });
    expect(screen.queryByText('Remind them')).toBeNull();
    expect(rpcNames()).not.toContain('community_hours_reminder');
  });
});

describe('athletes’ hours', () => {
  it('counts who has reached their target', () => {
    expect(reachedLine(0, 0)).toBe('No athletes yet');
    expect(reachedLine(1, 1)).toBe('1 of 1 athlete has reached their target');
    expect(reachedLine(12, 30)).toBe('12 of 30 athletes have reached their target');
  });

  it('leads with the count and opens on who still has hours to do', async () => {
    await openAthletes('committee', home({ people: [], can_approve: true, sees_athletes: true }));
    expect(screen.getByText('1 of 2 athletes have reached their target')).toBeTruthy();
    expect(screen.getByText('Kai Senior')).toBeTruthy();
    expect(screen.getByText('2.5 of 6 hours · 2 AUSTEAM')).toBeTruthy();
    expect(screen.getByText('1 waiting for approval')).toBeTruthy();
    expect(screen.queryByText('Jordan Junior · under 18')).toBeNull();
  });

  it('shows who has reached it, in green, under Reached', async () => {
    await openAthletes('committee', home({ people: [], can_approve: true, sees_athletes: true }));
    await press('Reached (1)');
    expect(screen.getByText('Jordan Junior · under 18')).toBeTruthy();
    expect(toneOf(screen.getByText('4 of 4 hours'))).toBe('done');
    expect(screen.queryByText('Kai Senior')).toBeNull();
    await press('All (2)');
    expect(screen.getByText('Kai Senior')).toBeTruthy();
  });

  it('lets the committee open an athlete’s logs', async () => {
    await openAthletes('committee', home({ people: [], can_approve: true, sees_athletes: true }));
    await press('Kai Senior');
    expect(screen.getByText('screen:person')).toBeTruthy();
    expect(screen).toHaveSearchParams({ profile: 'kai' });
  });

  it('shows a coach totals only: nothing opens, and it says why', async () => {
    await openAthletes('coach', home({ people: [], sees_athletes: true }));
    expect(screen.getByText(/What the hours were for stays with the athlete, their\s+parents and the committee\./)).toBeTruthy();
    await press('Kai Senior');
    expect(screen.queryByText('screen:person')).toBeNull();
    expect(rpcNames()).not.toContain('community_hour_entries_of');
  });

  it('says when there are no athletes', async () => {
    await openAthletes('coach', home({ people: [], sees_athletes: true }), []);
    expect(screen.getByText('No athletes yet')).toBeTruthy();
    expect(screen.getByText('No athletes to show.')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------

const adjustment = (extra: Partial<CommunityHoursAdjustment> = {}): CommunityHoursAdjustment => ({
  id: 'a1',
  season: 2026,
  hours: 2,
  reason: 'Pre-season clinic in January',
  adjusted_by_name: 'Alex Admin',
  adjusted_on: '2026-10-12',
  can_remove: false,
  ...extra,
});

async function openPerson(who: PersonaName, summary: CommunityHoursHome, options: BackendOptions = {}) {
  await openScreen(
    who,
    { ...SCREENS, 'community-hours/index': placeholder('hub'), 'community-hours/person': CommunityHoursPersonScreen },
    '/community-hours/person?profile=kai',
    {},
    { ...options, rpcs: { community_hours_home: summary, community_hour_entries_of: [entry()], community_hour_adjustments_of: [], community_hours_progress: ATHLETES, ...options.rpcs } },
  );
}

describe('one athlete’s hours', () => {
  it('lets the committee read an athlete’s totals and logs, changing nothing', async () => {
    await openPerson('committee', home({ people: [], can_approve: true, sees_athletes: true }), {
      rpcs: { community_hour_entries_of: [entry({ can_change: false })] },
    });
    expect(screen.getByText('Kai Senior')).toBeTruthy();
    expect(screen.getByText('2.5 of 6 hours')).toBeTruthy();
    expect(screen.getByText('Helped at the junior clinic')).toBeTruthy();
    expect(screen.queryByText('Log hours')).toBeNull();
    expect(screen.queryByText('Change')).toBeNull();
    expect(screen.queryByText('Change AUSTEAM hours')).toBeNull();
  });

  it('lets an admin change the athlete’s extra hours from here', async () => {
    await openPerson('admin', home({ people: [], can_approve: true, sees_athletes: true, can_set: true }));
    await press('Change AUSTEAM hours');
    expect(screen.getByText('screen:settings')).toBeTruthy();
    expect(screen).toHaveSearchParams({ profile: 'kai', name: 'Kai Senior', extra: '2' });
  });

  it('lets an admin adjust the athlete’s hours from here', async () => {
    await openPerson('admin', home({ people: [], can_approve: true, sees_athletes: true, can_set: true }));
    await press('Adjust hours');
    expect(screen.getByText('screen:adjust')).toBeTruthy();
    expect(screen).toHaveSearchParams({ profile: 'kai', name: 'Kai Senior' });
  });

  it('offers the committee no way to adjust hours', async () => {
    await openPerson('committee', home({ people: [], can_approve: true, sees_athletes: true }));
    expect(screen.queryByText('Adjust hours')).toBeNull();
  });

  it('shows an adjustment with its reason and who made it, to the athlete, with nothing to tap', async () => {
    await openPerson('athlete', home(), { rpcs: { community_hour_adjustments_of: [adjustment()] } });
    expect(screen.getByText('2 hours added')).toBeTruthy();
    expect(screen.getByText('Pre-season clinic in January')).toBeTruthy();
    expect(screen.getByText(/^By Alex Admin, an admin, on /)).toBeTruthy();
    expect(screen.queryByText('Remove')).toBeNull();
    expect(screen.queryByText('Adjust hours')).toBeNull();
    expect(rpcCalls('community_hour_adjustments_of')).toEqual([{ p_profile_id: 'kai' }]);
  });

  it('says when hours were taken away', async () => {
    await openPerson('athlete', home(), { rpcs: { community_hour_adjustments_of: [adjustment({ hours: -1, reason: 'Logged twice' })] } });
    expect(screen.getByText('1 hour taken away')).toBeTruthy();
  });

  it('shows an adjustment alone when nothing was logged', async () => {
    await openPerson('athlete', home(), { rpcs: { community_hour_entries_of: [], community_hour_adjustments_of: [adjustment()] } });
    expect(screen.getByText('2 hours added')).toBeTruthy();
    expect(screen.queryByText('No hours logged yet.')).toBeNull();
  });

  it('lets an admin remove an adjustment only after a second tap', async () => {
    await openPerson('admin', home({ people: [], can_approve: true, sees_athletes: true, can_set: true }), {
      rpcs: { community_hour_adjustments_of: [adjustment({ can_remove: true })] },
    });
    clearCalls();
    await press('Remove');
    expect(rpcNames()).not.toContain('admin_remove_community_hours_adjustment');
    expect(screen.getByText('These hours go back to what they were before the adjustment.')).toBeTruthy();
    await press('Remove the adjustment');
    expect(onlyRpcCall('admin_remove_community_hours_adjustment')).toEqual({ p_id: 'a1' });
  });

  it('shows the database’s refusal to remove one', async () => {
    await openPerson('admin', home({ people: [], can_approve: true, sees_athletes: true, can_set: true }), {
      rpcs: { community_hour_adjustments_of: [adjustment({ can_remove: true })] },
      rpcErrors: { admin_remove_community_hours_adjustment: 'Only an admin removes an adjustment.' },
    });
    await press('Remove');
    await press('Remove the adjustment');
    expect(screen.getByText('Only an admin removes an adjustment.')).toBeTruthy();
  });

  it('gives an athlete among several jobs their own hours with Log hours', async () => {
    await openPerson('athlete', home());
    expect(screen.getByText('2.5 of 6 hours')).toBeTruthy();
    // Their own totals come with the summary: the athletes' list isn't read.
    expect(rpcNames()).not.toContain('community_hours_progress');
    await press('Log hours');
    expect(screen.getByText('screen:log')).toBeTruthy();
  });

  it('shows nothing to someone the database gives nothing', async () => {
    await openPerson('coach', home({ people: [], sees_athletes: true }), { rpcs: { community_hour_entries_of: [] } });
    expect(screen.getByText('You can’t see these community hours.')).toBeTruthy();
    expect(screen.queryByText('Helped at the junior clinic')).toBeNull();
  });
});

// ---------------------------------------------------------------------------

async function openAdjust(options: BackendOptions = {}) {
  await openScreen('admin', { ...SCREENS, 'community-hours/index': placeholder('hub'), 'community-hours/adjust': AdjustCommunityHoursScreen }, '/community-hours', {}, {
    ...options,
    rpcs: { community_hours_home: home({ people: [], can_approve: true, sees_athletes: true, can_set: true }), ...options.rpcs },
  });
  await pushTo('/community-hours/adjust?profile=kai&name=Kai%20Senior');
  clearCalls();
}

describe('adjusting an athlete’s hours', () => {
  it('adds hours with a reason, and says who will see it', async () => {
    await openAdjust();
    expect(screen.getByText(/Kai Senior, their parents or guardians if they’re under\s+18, the committee and admins see the hours, the reason and your name\./)).toBeTruthy();
    await fill('Hours', '2.5');
    await fill('Reason', ' Pre-season clinic in January ');
    await press('Add 2.5 hours');
    expect(onlyRpcCall('admin_adjust_community_hours')).toEqual({
      p_profile_id: 'kai',
      p_hours: 2.5,
      p_reason: 'Pre-season clinic in January',
    });
  });

  it('takes hours away as hours below zero', async () => {
    await openAdjust();
    await press('Take hours away');
    await fill('Hours', '1');
    await fill('Reason', 'Logged twice');
    await press('Take away 1 hour');
    expect(onlyRpcCall('admin_adjust_community_hours')).toEqual({ p_profile_id: 'kai', p_hours: -1, p_reason: 'Logged twice' });
  });

  it('asks for hours in half hours before saving', async () => {
    await openAdjust();
    await fill('Hours', '1.3');
    await fill('Reason', 'Pre-season clinic');
    await press('Add the hours');
    expect(screen.getByText('Enter the hours in half hours, such as 2 or 1.5.')).toBeTruthy();
    expect(rpcNames()).not.toContain('admin_adjust_community_hours');
  });

  it('asks for a reason before saving', async () => {
    await openAdjust();
    await fill('Hours', '2');
    await fill('Reason', '  ');
    await press('Add 2 hours');
    expect(screen.getByText('Say why the hours are being adjusted.')).toBeTruthy();
    expect(rpcNames()).not.toContain('admin_adjust_community_hours');
  });

  it('shows the database’s refusal and stays on the form', async () => {
    await openAdjust({ rpcErrors: { admin_adjust_community_hours: 'Another admin adjusts your own child’s hours.' } });
    await fill('Hours', '2');
    await fill('Reason', 'Pre-season clinic');
    await press('Add 2 hours');
    expect(screen.getByText('Another admin adjusts your own child’s hours.')).toBeTruthy();
    expect(screen.getByText('Add 2 hours')).toBeTruthy();
  });
});

async function openSettings(params: string, summary: CommunityHoursHome, options: BackendOptions = {}) {
  await openScreen('admin', { ...SCREENS, 'community-hours/index': placeholder('hub'), 'community-hours/settings': CommunityHoursSettingsScreen }, '/community-hours', {}, {
    ...options,
    rpcs: { community_hours_home: summary, ...options.rpcs },
  });
  await pushTo(`/community-hours/settings${params}`);
  clearCalls();
}

const adminHome = (extra: Partial<CommunityHoursHome> = {}) =>
  home({ people: [], can_approve: true, sees_athletes: true, can_set: true, ...extra });

describe('the target and extra hours', () => {
  it('starts from what the club has saved and saves the target and the name', async () => {
    await openSettings('', adminHome());
    expect(fieldLabelled('Target hours for each athlete').props.value).toBe('4');
    expect(fieldLabelled('What the club calls extra hours').props.value).toBe('AUSTEAM');
    await fill('Target hours for each athlete', '6');
    await fill('What the club calls extra hours', 'Rep squad');
    await press('Save');
    expect(onlyRpcCall('admin_set_community_hours_target')).toEqual({ p_hours: 6, p_extra_label: 'Rep squad' });
    expect(screen.getByText('screen:hub')).toBeTruthy();
  });

  it('starts empty before any target is set', async () => {
    await openSettings('', adminHome({ target_set: false, target_hours: 0, extra_label: 'Extra' }));
    expect(fieldLabelled('Target hours for each athlete').props.value).toBe('');
    expect(fieldLabelled('What the club calls extra hours').props.value).toBe('Extra');
  });

  it.each(['', '4.3', '-1', '501'])('refuses a target of "%s", saving nothing', async (typed) => {
    await openSettings('', adminHome());
    await fill('Target hours for each athlete', typed);
    await press('Save');
    expect(screen.getByText('Enter the target in half hours, such as 4.')).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  it('needs a name for extra hours', async () => {
    await openSettings('', adminHome());
    await fill('What the club calls extra hours', '   ');
    await press('Save');
    expect(screen.getByText('Give extra hours a name, such as “Extra”.')).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  it('shows the database’s refusal', async () => {
    await openSettings('', adminHome(), { rpcErrors: { admin_set_community_hours_target: 'Only an admin sets the community hours target.' } });
    await press('Save');
    expect(screen.getByText('Only an admin sets the community hours target.')).toBeTruthy();
  });

  it('sets one athlete’s extra hours, in the club’s words', async () => {
    await openSettings('?profile=kai&name=Kai%20Senior&extra=2', adminHome());
    expect(screen.getByText(/AUSTEAM hours for Kai Senior in 2026–27, on top\s+of the club’s target of 4\./)).toBeTruthy();
    expect(fieldLabelled('AUSTEAM hours').props.value).toBe('2');
    await fill('AUSTEAM hours', '3.5');
    await press('Save');
    expect(onlyRpcCall('admin_set_extra_community_hours')).toEqual({ p_profile_id: 'kai', p_hours: 3.5 });
    expect(rpcCalls('admin_set_community_hours_target')).toEqual([]);
  });

  it('takes extra hours away when the box is left empty', async () => {
    await openSettings('?profile=kai&name=Kai%20Senior&extra=2', adminHome());
    await fill('AUSTEAM hours', '');
    await press('Save');
    expect(onlyRpcCall('admin_set_extra_community_hours')).toEqual({ p_profile_id: 'kai', p_hours: 0 });
  });

  it('refuses extra hours that aren’t in half hours', async () => {
    await openSettings('?profile=kai&name=Kai%20Senior&extra=0', adminHome());
    await fill('AUSTEAM hours', '1.25');
    await press('Save');
    expect(screen.getByText('Enter the extra hours in half hours, such as 2. Leave it empty for none.')).toBeTruthy();
    expect(writes()).toEqual([]);
  });
});

// CH-22: an admin chooses who community hours apply to.
describe('who community hours apply to', () => {
  it('starts on athletes only and doesn’t save who they apply to when nothing changed', async () => {
    await openSettings('', adminHome());
    expect(screen.getByText('Who community hours apply to')).toBeTruthy();
    expect(fieldLabelled('Target hours for each athlete')).toBeTruthy();
    await press('Save');
    expect(rpcNames()).not.toContain('admin_set_community_hours_roles');
    expect(onlyRpcCall('admin_set_community_hours_target')).toEqual({ p_hours: 4, p_extra_label: 'AUSTEAM' });
  });

  it('adds coaches, saving who they apply to before the target', async () => {
    await openSettings('', adminHome());
    await press('Coaches');
    expect(fieldLabelled('Target hours for each member')).toBeTruthy();
    await press('Save');
    expect(onlyRpcCall('admin_set_community_hours_roles')).toEqual({ p_roles: ['athlete', 'coach'] });
    expect(rpcNames().filter((n) => n.startsWith('admin_set'))).toEqual([
      'admin_set_community_hours_roles',
      'admin_set_community_hours_target',
    ]);
    expect(screen.getByText('screen:hub')).toBeTruthy();
  });

  it('starts from what the club chose, and can take athletes off', async () => {
    await openSettings('', adminHome({ applies_to: ['athlete', 'manager'] }));
    expect(fieldLabelled('Target hours for each member')).toBeTruthy();
    await press('Athletes');
    await press('Save');
    expect(onlyRpcCall('admin_set_community_hours_roles')).toEqual({ p_roles: ['manager'] });
  });

  it('needs at least one, saving nothing', async () => {
    await openSettings('', adminHome());
    await press('Athletes');
    expect(screen.getByText('Choose at least one.')).toBeTruthy();
    await press('Save');
    expect(screen.getByText('Choose who community hours apply to: athletes, coaches or managers.')).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  it('shows the database’s refusal and saves no target', async () => {
    await openSettings('', adminHome(), {
      rpcErrors: { admin_set_community_hours_roles: 'Only an admin chooses who community hours apply to.' },
    });
    await press('Managers');
    await press('Save');
    expect(screen.getByText('Only an admin chooses who community hours apply to.')).toBeTruthy();
    expect(rpcNames()).not.toContain('admin_set_community_hours_target');
  });

  it('calls the committee’s list members once coaches have hours', async () => {
    await openAthletes('committee', home({ people: [], can_approve: true, sees_athletes: true, applies_to: ['athlete', 'coach'] }));
    expect(screen.getByText('1 of 2 members have reached their target')).toBeTruthy();
  });

  it('keeps a coach’s list as their athletes', async () => {
    await openAthletes('coach', home({ people: [], sees_athletes: true, applies_to: ['athlete', 'coach'] }), []);
    expect(screen.getByText('No athletes yet')).toBeTruthy();
  });

  it('counts members for the reminder once coaches or managers have hours', () => {
    expect(reachedLine(1, 1, 'member')).toBe('1 of 1 member has reached their target');
    expect(reachedLine(0, 0, 'member')).toBe('No members yet');
    expect(reminderCount(3, 'member')).toBe('3 members have hours left to log');
    expect(reminderCount(1)).toBe('1 athlete has hours left to log');
  });

  it('names the hub’s list for members once coaches or managers have hours', async () => {
    await openHub('admin', adminHome({ applies_to: ['athlete', 'coach', 'manager'] }));
    expect(screen.getByText('Members’ hours')).toBeTruthy();
    expect(screen.getByText('Every member’s hours against their target')).toBeTruthy();
  });
});
