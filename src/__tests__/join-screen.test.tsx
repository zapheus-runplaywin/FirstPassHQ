/**
 * Asking to join the club (src/app/join.tsx), from "Ask to join the club" in
 * section 2 of docs/user-guide.md.
 *
 * The request is asked for in short steps: About you (name and date of
 * birth), Your role, a step for what that role needs (a squad or team, and a
 * parent or guardian's email for an athlete under 18; a guardian's child; what
 * a temporary helper will help with, when, and how they're screened), Confirm
 * it's you (the PlayHQ email, and the club password when the club has set
 * one), then Check and send, which reads it back. A step with something
 * missing stays put and says what. The database counts wrong passwords, so a
 * refusal comes back as the RPC's message, not an error: the screen shows it
 * and stays put. The rules of the steps are tested in
 * src/lib/__tests__/join-steps.test.ts.
 */
import { router } from 'expo-router';
import { fireEvent, screen } from 'expo-router/testing-library';

import JoinScreen from '@/app/join';

import { pickDay } from './helpers/dates';
import { argsOf, clearCalls, field, isSelected, rpcNames, type } from './helpers/forms';
import {
  openScreen,
  personas,
  resetClub,
  setClubFeatures,
  settle,
  TEAM,
  TEAM_B,
  type BackendOptions,
  type Persona,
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

const pendingProfile = personas.pending.profile!;
const CARD = 'I have a WA Working With Children Check';

/** Signed in for the first time: nothing asked for yet. */
const newcomer: Persona = {
  ...personas.pending,
  profile: {
    ...pendingProfile,
    requested_role: null,
    join_requested_at: null,
    date_of_birth: null,
  },
};

/** An under-18 athlete who already asked, coming back to change the request. */
const childWhoAsked: Persona = {
  ...personas.pending,
  profile: {
    ...pendingProfile,
    full_name: 'Sample Child',
    playhq_email: 'child@playhq.test',
    requested_role: 'athlete',
    requested_team_id: TEAM.id,
    declared_date_of_birth: '2011-03-02',
    guardian_email: 'parent@example.test',
  },
};

/** Last season's squad, still listed while the new season starts. */
const OLD_SEASON = { ...TEAM, id: 'team-2025', name: 'Open A 2025', season: 2025 };
/** A team inside a squad: members join the squad, not the team. */
const IN_SQUAD = { ...TEAM, id: 'team-in-squad', name: 'Open A Gold', squad_id: TEAM.id };
const TEAMS = [TEAM, TEAM_B, OLD_SEASON, IN_SQUAD];

let back: jest.SpyInstance;
let replace: jest.SpyInstance;

beforeEach(() => {
  resetClub();
  clearCalls();
  back = jest.spyOn(router, 'back').mockImplementation(() => {});
  replace = jest.spyOn(router, 'replace').mockImplementation(() => {});
});

afterEach(() => {
  back.mockRestore();
  replace.mockRestore();
});

async function openJoin(who: Persona = newcomer, options: BackendOptions = {}) {
  await openScreen(who, { join: JoinScreen }, '/join', { teams: TEAMS }, {
    ...options,
    rpcs: { join_password_required: false, submit_join_request: null, ...options.rpcs },
  });
}

/** Which step is showing, such as "Step 2 of 5". */
function stepLine() {
  return String(screen.getByText(/^Step \d of \d$/).props.children);
}

function shown(what: string | RegExp) {
  return screen.queryAllByText(what).length > 0;
}

/** Taps Next. Says whether the step changed: a step with something missing stays put. */
async function next() {
  const before = stepLine();
  await fireEvent.press(screen.getByText('Next'));
  await settle();
  return stepLine() !== before;
}

/**
 * Goes to the step that shows this text: on through the steps while each
 * lets it, then back. Tests name what they fill in, not which step it is on.
 */
async function goTo(what: string | RegExp, there: () => boolean = () => shown(what)) {
  while (!there() && shown('Next') && (await next()));
  while (!there() && shown('Back')) {
    await fireEvent.press(screen.getByText('Back'));
    await settle();
  }
}

async function tap(what: string | RegExp) {
  await goTo(what);
  await fireEvent.press(screen.getByText(what));
  await settle();
}

/** Whether this step has a field with this label (the last step reads some labels back). */
function hasField(label: string | RegExp) {
  try {
    return !!field(label);
  } catch {
    return false;
  }
}

async function enter(label: string | RegExp, value: string) {
  await goTo(label, () => hasField(label));
  await type(label, value);
}

/** Goes on through the steps and sends the request, or stops at the step with something missing. */
async function send() {
  while (!shown('Send request') && (await next()));
  if (shown('Send request')) {
    await fireEvent.press(screen.getByText('Send request'));
    await settle();
  }
}

async function fillBasics(name = 'Sample Newcomer', dob = '05/05/1990') {
  await enter('Your name', name);
  await enter('Date of birth', dob);
}

describe('what everyone must give', () => {
  it.each([
    ['no name', '  ', '05/05/1990', null, 'Please enter your name.'],
    ['no date of birth', 'Sample Newcomer', '', 'Athlete', 'Please enter your date of birth as DD/MM/YYYY.'],
    ['a date of birth that isn’t a real day', 'Sample Newcomer', '31/02/2010', 'Athlete', 'Please enter your date of birth as DD/MM/YYYY.'],
    ['a date of birth in the wrong format', 'Sample Newcomer', '2010-03-14', 'Athlete', 'Please enter your date of birth as DD/MM/YYYY.'],
    ['no role', 'Sample Newcomer', '05/05/1990', null, 'Please choose what best describes you.'],
  ])('refuses %s, and sends nothing', async (_l, name, dob, _role, message) => {
    await openJoin();
    await enter('Your name', name);
    await enter('Date of birth', dob);
    await send();
    expect(screen.getByText(message)).toBeTruthy();
    expect(rpcNames()).not.toContain('submit_join_request');
    expect(back).not.toHaveBeenCalled();
  });

  it('offers every role a member can ask for, each with what it means, and never Admin', async () => {
    await openJoin();
    await fillBasics();
    await goTo('Athlete');
    expect(stepLine()).toBe('Step 2 of 4');
    expect(screen.getByText('A parent or guardian of an athlete under 18.')).toBeTruthy();
    for (const label of [
      'Athlete',
      'Guardian',
      'Coach',
      'Manager',
      'Committee',
      'Physio',
      'Statistician',
      'Studio',
      'Guest',
      'Temporary helper',
    ]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.queryByText('Admin')).toBeNull();
  });

  it('sends an adult athlete’s request with their squad and goes back', async () => {
    await openJoin();
    await fillBasics();
    await tap('Athlete');
    await tap(TEAM.name);
    await enter('PlayHQ email', 'me@playhq.test');
    await send();
    expect(argsOf('submit_join_request')).toEqual([
      {
        p_full_name: 'Sample Newcomer',
        p_playhq_email: 'me@playhq.test',
        p_requested_role: 'athlete',
        p_requested_team_id: TEAM.id,
        p_join_password: null,
        p_date_of_birth: '1990-05-05',
        // An adult names no parent or guardian.
        p_guardian_email: null,
      },
    ]);
    expect(rpcNames()).not.toContain('set_my_volunteer_details');
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('only offers this season’s squads, never last season’s or a team inside a squad', async () => {
    await openJoin();
    await fillBasics();
    await tap('Coach');
    await goTo('Squad');
    expect(screen.getByText('Your squad')).toBeTruthy();
    expect(screen.getByText(TEAM.name)).toBeTruthy();
    expect(screen.getByText(TEAM_B.name)).toBeTruthy();
    expect(screen.queryByText(OLD_SEASON.name)).toBeNull();
    expect(screen.queryByText(IN_SQUAD.name)).toBeNull();
  });

  it('calls it Team in a club without squads', async () => {
    setClubFeatures({ squads: false });
    await openJoin();
    await fillBasics();
    await tap('Manager');
    await goTo('Team');
    expect(screen.getByText('Your team')).toBeTruthy();
    expect(screen.queryByText('Squad')).toBeNull();
  });

  it.each(['Committee', 'Statistician', 'Studio', 'Guest'])(
    'asks a %s for no squad, and sends none even if one was picked first',
    async (role) => {
      await openJoin();
      await fillBasics();
      await tap('Coach');
      await tap(TEAM.name);
      await tap(role);
      expect(screen.queryByText(TEAM.name)).toBeNull();
      await send();
      expect(argsOf('submit_join_request')[0]).toMatchObject({ p_requested_team_id: null });
    },
  );

  it('tapping the chosen squad again unpicks it', async () => {
    await openJoin();
    await fillBasics();
    await tap('Physio');
    await tap(TEAM.name);
    expect(isSelected(TEAM.name)).toBe(true);
    await tap(TEAM.name);
    expect(isSelected(TEAM.name)).toBe(false);
    await send();
    expect(argsOf('submit_join_request')[0]).toMatchObject({
      p_requested_role: 'physio',
      p_requested_team_id: null,
    });
  });
});

describe('Studio operators', () => {
  it('explain, under the role, that Studio only reads game stats', async () => {
    await openJoin();
    await fillBasics();
    await goTo('Studio');
    expect(
      screen.getByText(
        /^You run the club’s live streams in FirstPass Studio\. Not a club member: Studio only reads the club’s game stats, and you won’t see its members, calendar or messages\.$/,
      ),
    ).toBeTruthy();
  });

  it('send the request for the Studio role, with no squad', async () => {
    await openJoin();
    await fillBasics();
    await tap('Studio');
    await send();
    expect(argsOf('submit_join_request')[0]).toMatchObject({
      p_requested_role: 'studio',
      p_requested_team_id: null,
      p_guardian_email: null,
    });
    expect(rpcNames()).not.toContain('set_my_volunteer_details');
  });
});

describe('nobody under 13', () => {
  const TOO_YOUNG =
    'FirstPass HQ is for members aged 13 and over. If you’re a parent or guardian, enter your own date of birth.';
  let push: jest.SpyInstance;
  beforeEach(() => {
    push = jest.spyOn(router, 'push').mockImplementation(() => {});
  });
  afterEach(() => push.mockRestore());

  it('turns away anyone the day before their 13th birthday, before they choose a role, and sends nothing', async () => {
    await openJoin();
    // Today is 18 October 2026.
    await fillBasics('Sample Child', '19/10/2013');
    await send();
    expect(stepLine()).toBe('Step 1 of 4');
    expect(screen.getByText(TOO_YOUNG)).toBeTruthy();
    expect(screen.getByText('Not joining? Delete account')).toBeTruthy();
    // No role is offered: the request goes no further.
    expect(screen.queryByText('Athlete')).toBeNull();
    expect(rpcNames()).not.toContain('submit_join_request');
    expect(back).not.toHaveBeenCalled();
  });

  it('turns them away before asking for a parent’s email or the club password', async () => {
    await openJoin(newcomer, { rpcs: { join_password_required: true } });
    await fillBasics('Sample Child', '01/01/2016');
    await send();
    expect(screen.getByText(TOO_YOUNG)).toBeTruthy();
    expect(screen.queryByText('Please enter the email of a parent or guardian.')).toBeNull();
    expect(screen.queryByText(/Please enter the club password/)).toBeNull();
    expect(rpcNames()).not.toContain('submit_join_request');
  });

  it('lets them in on their 13th birthday', async () => {
    await openJoin();
    await fillBasics('Sample Teen', '18/10/2013');
    await tap('Athlete');
    await enter('Parent or guardian’s email', 'parent@example.test');
    await send();
    expect(screen.queryByText(TOO_YOUNG)).toBeNull();
    expect(argsOf('submit_join_request')[0]).toMatchObject({
      p_date_of_birth: '2013-10-18',
      p_guardian_email: 'parent@example.test',
    });
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('keeps the form, so a parent who typed their child’s date can correct it and join', async () => {
    await openJoin();
    await fillBasics('Sample Parent', '02/03/2015');
    await send();
    expect(screen.getByText(TOO_YOUNG)).toBeTruthy();
    // What they typed is still there.
    expect(field('Your name').props.value).toBe('Sample Parent');
    // Changing the date clears the message.
    await enter('Date of birth', '02/03/1985');
    expect(screen.queryByText(TOO_YOUNG)).toBeNull();
    expect(screen.queryByText('Not joining? Delete account')).toBeNull();
    await tap('Guardian');
    await enter('PlayHQ email', 'parent@playhq.test');
    await send();
    expect(argsOf('submit_join_request')).toEqual([
      expect.objectContaining({ p_requested_role: 'guardian', p_date_of_birth: '1985-03-02' }),
    ]);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('links to Delete account, so a child can remove the sign-in they just made', async () => {
    await openJoin();
    await fillBasics('Sample Child', '19/10/2013');
    await send();
    await tap('Not joining? Delete account');
    expect(push).toHaveBeenCalledWith('/delete-account');
  });

  it('shows the same message and link when the database turns them away', async () => {
    // The phone's date can be a day ahead of the database's (UTC), so the
    // database has the final say.
    await openJoin(newcomer, { rpcs: { submit_join_request: TOO_YOUNG } });
    await fillBasics('Sample Teen', '18/10/2013');
    await tap('Athlete');
    await enter('Parent or guardian’s email', 'parent@example.test');
    await send();
    expect(argsOf('submit_join_request')).toHaveLength(1);
    expect(screen.getAllByText(TOO_YOUNG)).toHaveLength(1);
    expect(screen.getByText('Not joining? Delete account')).toBeTruthy();
    // Back at the date of birth, with everything they typed kept.
    expect(stepLine()).toBe('Step 1 of 5');
    expect(field('Date of birth').props.value).toBe('18/10/2013');
    expect(back).not.toHaveBeenCalled();
  });

  it('another refusal from the database shows no Delete account link', async () => {
    await openJoin(newcomer, { rpcs: { submit_join_request: 'That club password is not right. Ask a club admin for it.' } });
    await fillBasics();
    await tap('Guest');
    await send();
    expect(screen.getByText('That club password is not right. Ask a club admin for it.')).toBeTruthy();
    expect(screen.queryByText('Not joining? Delete account')).toBeNull();
  });
});

describe('athletes under 18', () => {
  it('asks for a parent or guardian’s email once the date of birth is under 18', async () => {
    await openJoin();
    await fillBasics('Sample Athlete', '05/05/1990');
    await tap('Athlete');
    await goTo('Squad');
    expect(screen.queryByText('Parent or guardian’s email')).toBeNull();
    await enter('Date of birth', '02/03/2011');
    await goTo('Parent or guardian’s email');
    expect(screen.getByText('Squad')).toBeTruthy();
    expect(screen.getByText(/^You’re under 18, so a parent or guardian needs to join/)).toBeTruthy();
    expect(screen.getByText(/you’ll see a link code to share with them\. The app stays\s+locked/)).toBeTruthy();
  });

  it('turns 18 on their birthday, so needs no guardian that day', async () => {
    await openJoin();
    // Today is 18 October 2026.
    await fillBasics('Sample Athlete', '18/10/2008');
    await tap('Athlete');
    await goTo('Squad');
    expect(screen.queryByText('Parent or guardian’s email')).toBeNull();
    await enter('Date of birth', '19/10/2008');
    await goTo('Squad');
    expect(screen.getByText('Parent or guardian’s email')).toBeTruthy();
  });

  it('refuses to send without the parent or guardian’s email', async () => {
    await openJoin();
    await fillBasics('Sample Child', '02/03/2011');
    await tap('Athlete');
    await enter('Parent or guardian’s email', '   ');
    await send();
    expect(screen.getByText('Please enter the email of a parent or guardian.')).toBeTruthy();
    expect(rpcNames()).not.toContain('submit_join_request');
  });

  it('sends the parent or guardian’s email with the request', async () => {
    await openJoin();
    await fillBasics('Sample Child', '02/03/2011');
    await tap('Athlete');
    await enter('Parent or guardian’s email', 'parent@example.test');
    await send();
    expect(argsOf('submit_join_request')[0]).toMatchObject({
      p_requested_role: 'athlete',
      p_date_of_birth: '2011-03-02',
      p_guardian_email: 'parent@example.test',
    });
    expect(back).toHaveBeenCalled();
  });

  it('a child who isn’t an athlete is asked for no guardian’s email, and sends none', async () => {
    await openJoin();
    await fillBasics('Sample Child', '02/03/2011');
    await tap('Athlete');
    await enter('Parent or guardian’s email', 'parent@example.test');
    await tap('Guest');
    expect(screen.queryByText('Parent or guardian’s email')).toBeNull();
    await send();
    expect(argsOf('submit_join_request')[0]).toMatchObject({
      p_requested_role: 'guest',
      p_guardian_email: null,
    });
  });

  it('tells an athlete what the club keeps about under 18s, and only an athlete', async () => {
    await openJoin();
    await fillBasics();
    await tap('Coach');
    await goTo('Send request');
    expect(screen.queryByText(/^If you’re under 18: the club keeps/)).toBeNull();
    await tap('Athlete');
    await goTo('Send request');
    expect(
      screen.getByText(/Your coaches see your check-ins and injuries once a parent or guardian agrees\./),
    ).toBeTruthy();
  });
});

describe('parents and guardians', () => {
  it('must give the email they registered their athlete with, and pick no squad', async () => {
    await openJoin();
    await fillBasics();
    await tap('Guardian');
    await goTo('Your child’s link code');
    expect(screen.getByText('Your child')).toBeTruthy();
    // They follow their children into squads and teams.
    expect(screen.queryByText('Squad')).toBeNull();
    expect(screen.queryByText(TEAM_B.name)).toBeNull();
    expect(screen.getByText(/you’ll follow them into their\s+squads\.$/)).toBeTruthy();
    await goTo('PlayHQ email');
    expect(screen.getByPlaceholderText('Email used to register with PlayHQ')).toBeTruthy();
    expect(screen.getByText(/^Parents and guardians: enter the email you used/)).toBeTruthy();
    await send();
    expect(screen.getByText('Please enter the email you used to register with PlayHQ.')).toBeTruthy();
    expect(rpcNames()).not.toContain('submit_join_request');
  });

  it('sends the guardian’s PlayHQ email and no squad, and no code when left blank', async () => {
    await openJoin();
    await fillBasics();
    await tap('Guardian');
    await enter('PlayHQ email', 'parent@playhq.test');
    await send();
    expect(argsOf('submit_join_request')[0]).toMatchObject({
      p_playhq_email: 'parent@playhq.test',
      p_requested_role: 'guardian',
      p_requested_team_id: null,
      p_guardian_email: null,
    });
    expect(rpcNames()).not.toContain('enter_child_code');
    expect(back).toHaveBeenCalled();
  });

  it('enters the child’s code after sending the request', async () => {
    await openJoin(newcomer, { rpcs: { enter_child_code: null } });
    await fillBasics();
    await tap('Guardian');
    await enter('PlayHQ email', 'parent@playhq.test');
    await enter('Your child’s link code', '7kq-4md');
    await send();
    expect(rpcNames()).toEqual(expect.arrayContaining(['submit_join_request', 'enter_child_code']));
    expect(rpcNames().indexOf('submit_join_request')).toBeLessThan(rpcNames().indexOf('enter_child_code'));
    expect(argsOf('enter_child_code')).toEqual([{ p_code: '7kq-4md' }]);
    expect(back).toHaveBeenCalled();
  });

  it('checks the code looks right before sending anything', async () => {
    await openJoin();
    await fillBasics();
    await tap('Guardian');
    await enter('PlayHQ email', 'parent@playhq.test');
    await enter('Your child’s link code', '7KQ-4M0');
    await send();
    expect(
      screen.getByText('Enter the 6-letter code from your child’s app, such as 7KQ-4MD, or leave it blank.'),
    ).toBeTruthy();
    expect(rpcNames()).not.toContain('submit_join_request');
  });

  test.each([
    ['comes back as a message', { rpcs: { enter_child_code: 'Too many wrong codes. Try again in 40 minutes.' } }],
    ['fails', { rpcErrors: { enter_child_code: 'Too many wrong codes. Try again in 40 minutes.' } }],
  ])('says the request is sent when the code %s, and stays put', async (_, options) => {
    await openJoin(newcomer, options);
    await fillBasics();
    await tap('Guardian');
    await enter('PlayHQ email', 'parent@playhq.test');
    await enter('Your child’s link code', '7KQ4MD');
    await send();
    expect(rpcNames()).toContain('submit_join_request');
    expect(
      screen.getByText(
        'Your request is sent, but the code didn’t work: Too many wrong codes. Try again in 40 minutes. You can enter it again from the next screen.',
      ),
    ).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('a parent whose child won’t use the app asks the club to add them, instead of a code', async () => {
    await openJoin(newcomer, { rpcs: { request_no_app_child: 'request-id' } });
    await fillBasics();
    await tap('Guardian');
    await goTo('Will your child use the app?');
    expect(isSelected('Yes, they’ll ask to join')).toBe(true);
    await tap('No, they won’t use the app');
    expect(screen.queryByText('Your child’s link code')).toBeNull();
    await enter('Child’s name', 'Sam Small');
    await enter('Child’s date of birth', '04/05/2016');
    await tap(TEAM_B.name);
    await enter('PlayHQ email', 'parent@playhq.test');
    await send();
    expect(rpcNames().indexOf('submit_join_request')).toBeLessThan(rpcNames().indexOf('request_no_app_child'));
    expect(argsOf('request_no_app_child')).toEqual([
      { p_full_name: 'Sam Small', p_date_of_birth: '2016-05-04', p_team_id: TEAM_B.id },
    ]);
    expect(rpcNames()).not.toContain('enter_child_code');
    expect(back).toHaveBeenCalled();
  });

  it('checks the child’s details before sending anything', async () => {
    await openJoin();
    await fillBasics();
    await tap('Guardian');
    await enter('PlayHQ email', 'parent@playhq.test');
    await tap('No, they won’t use the app');
    await enter('Child’s name', 'Sam Small');
    await send();
    expect(screen.getByText('Enter the child’s date of birth as DD/MM/YYYY.')).toBeTruthy();
    expect(rpcNames()).not.toContain('submit_join_request');
  });

  it('says the request is sent when the child couldn’t be, and stays put', async () => {
    await openJoin(newcomer, { rpcErrors: { request_no_app_child: 'You’ve already asked for Sam Small.' } });
    await fillBasics();
    await tap('Guardian');
    await enter('PlayHQ email', 'parent@playhq.test');
    await tap('No, they won’t use the app');
    await enter('Child’s name', 'Sam Small');
    await enter('Child’s date of birth', '04/05/2016');
    await send();
    expect(
      screen.getByText(
        'Your request is sent, but your child wasn’t: You’ve already asked for Sam Small. You can add them from the next screen.',
      ),
    ).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('other roles may leave the PlayHQ email blank, defaulting to their sign-in email', async () => {
    await openJoin();
    await fillBasics();
    await tap('Coach');
    await goTo('PlayHQ email');
    expect(screen.getByPlaceholderText('pending@example.test')).toBeTruthy();
    await send();
    expect(argsOf('submit_join_request')[0]).toMatchObject({ p_playhq_email: '' });
  });
});

describe('signed in with Apple', () => {
  /** Apple gave the app a relay address an admin can't match to PlayHQ. */
  const hidden: Persona = {
    ...newcomer,
    session: {
      ...newcomer.session!,
      user: { ...newcomer.session!.user, email: 'x7q2k9@privaterelay.appleid.com' },
    },
  };

  // Apple's guidelines: don't insist on a personal email from someone who
  // chose a private relay address. So it stays optional, as for Google.
  it.each(['Athlete', 'Coach', 'Committee', 'Guest'])(
    'with Hide My Email, a %s may leave the PlayHQ email blank, and is told how it helps',
    async (role) => {
      await openJoin(hidden);
      await fillBasics();
      await tap(role);
      await goTo('PlayHQ email');
      expect(screen.getByPlaceholderText('Optional')).toBeTruthy();
      // The private address is never shown back as if it were theirs.
      expect(screen.queryByPlaceholderText('x7q2k9@privaterelay.appleid.com')).toBeNull();
      expect(screen.getByText(/^Optional\. You hid your email with Apple/)).toBeTruthy();
      expect(screen.getByText(/without it they use your name and date of birth\.$/)).toBeTruthy();
      await send();
      expect(screen.queryByText('Please enter the email you used to register with PlayHQ.')).toBeNull();
      expect(argsOf('submit_join_request')[0]).toMatchObject({ p_playhq_email: '' });
      expect(back).toHaveBeenCalledTimes(1);
    },
  );

  it('with Hide My Email, sends the PlayHQ email when one is given', async () => {
    await openJoin(hidden);
    await fillBasics();
    await tap('Coach');
    await enter('PlayHQ email', 'me@playhq.test');
    await send();
    expect(argsOf('submit_join_request')[0]).toMatchObject({
      p_playhq_email: 'me@playhq.test',
      p_requested_role: 'coach',
    });
  });

  it('with Hide My Email, a guardian must still give their PlayHQ email, with the guardian wording', async () => {
    await openJoin(hidden);
    await fillBasics();
    await tap('Guardian');
    await goTo('PlayHQ email');
    expect(screen.getByPlaceholderText('Email used to register with PlayHQ')).toBeTruthy();
    expect(screen.getByText(/^Parents and guardians: enter the email you used/)).toBeTruthy();
    expect(screen.queryByText(/You hid your email with Apple/)).toBeNull();
    await send();
    expect(screen.getByText('Please enter the email you used to register with PlayHQ.')).toBeTruthy();
    expect(rpcNames()).not.toContain('submit_join_request');
  });

  it('an Apple member who shared their real email sees it, like Google members', async () => {
    const shared: Persona = {
      ...newcomer,
      session: { ...newcomer.session!, user: { ...newcomer.session!.user, email: 'sample@icloud.com' } },
    };
    await openJoin(shared);
    await fillBasics();
    await tap('Coach');
    await goTo('PlayHQ email');
    expect(screen.getByPlaceholderText('sample@icloud.com')).toBeTruthy();
    expect(screen.queryByText(/You hid your email with Apple/)).toBeNull();
  });

  describe('your name', () => {
    const named = (user_metadata: Record<string, unknown>, full_name: string | null = null): Persona => ({
      ...newcomer,
      profile: { ...newcomer.profile!, full_name: full_name as string },
      session: { ...newcomer.session!, user: { ...newcomer.session!.user, user_metadata } },
    });

    it('starts with the name Apple gave on first sign-in when the profile has none', async () => {
      await openJoin(named({ full_name: 'Sample Apple Member' }, ''));
      expect(field('Your name').props.value).toBe('Sample Apple Member');
    });

    it('also reads a sign-in’s plain name', async () => {
      await openJoin(named({ name: 'Sample Google Member' }));
      expect(field('Your name').props.value).toBe('Sample Google Member');
    });

    it('prefers the profile’s name', async () => {
      await openJoin(named({ full_name: 'From Apple' }, 'From Profile'));
      expect(field('Your name').props.value).toBe('From Profile');
    });

    it('starts empty when nobody gave a name', async () => {
      await openJoin(named({ full_name: '  ' }, null));
      expect(field('Your name').props.value).toBe('');
    });
  });
});

describe('setting up a new club', () => {
  const CODE = '7kq4 md2p xy9z';

  async function openSetup(rpcs: BackendOptions['rpcs'] = {}) {
    await openJoin(newcomer, { rpcs: { first_admin_setup_open: true, claim_first_admin: null, ...rpcs } });
  }

  async function become() {
    await tap('Become the club’s admin');
    await settle();
  }

  it('isn’t offered in a club that has an admin', async () => {
    await openJoin();
    expect(rpcNames()).toContain('first_admin_setup_open');
    expect(screen.queryByText('Setting up this club?')).toBeNull();
    expect(screen.queryByText('Setup code')).toBeNull();
    expect(screen.queryByText('Become the club’s admin')).toBeNull();
  });

  it('is offered while the club has no admin and a code is waiting, beside the usual request', async () => {
    await openSetup();
    expect(screen.getByText('Setting up this club?')).toBeTruthy();
    expect(screen.getByText('Setup code')).toBeTruthy();
    expect(screen.getByText('Next')).toBeTruthy();
    // Still never a role someone can ask for.
    expect(screen.queryByText('Admin')).toBeNull();
  });

  it('sends the name and code, then opens the list of what a new club needs', async () => {
    await openSetup();
    await enter('Your name', 'Sam First');
    await enter('Setup code', CODE);
    await become();
    expect(argsOf('claim_first_admin')).toEqual([{ p_code: CODE, p_full_name: 'Sam First' }]);
    expect(rpcNames()).not.toContain('submit_join_request');
    expect(back).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/admin/setup');
  });

  it.each([
    ['no name', '  ', CODE, 'Please enter your name above first.'],
    ['no code', 'Sam First', '', 'Enter the 12-character setup code from FirstPass, such as 7KQ4-MD2P-XY9Z.'],
    ['a code that is too short', 'Sam First', '7KQ4-MD2P', 'Enter the 12-character setup code from FirstPass, such as 7KQ4-MD2P-XY9Z.'],
    ['a child’s link code', 'Sam First', '7KQ-4MD', 'Enter the 12-character setup code from FirstPass, such as 7KQ4-MD2P-XY9Z.'],
  ])('refuses %s, and asks the database nothing', async (_l, name, code, message) => {
    await openSetup();
    await enter('Your name', name);
    await enter('Setup code', code);
    await become();
    expect(screen.getByText(message)).toBeTruthy();
    expect(rpcNames()).not.toContain('claim_first_admin');
    expect(back).not.toHaveBeenCalled();
  });

  it.each([
    'That setup code isn’t right, or it has expired. Check it with FirstPass.',
    'Too many wrong codes. Try again in 42 minutes.',
    'This club already has an admin. Ask to join below and they’ll approve you.',
  ])('shows the database’s refusal and stays put: %s', async (message) => {
    await openSetup({ claim_first_admin: message });
    await enter('Your name', 'Sam First');
    await enter('Setup code', CODE);
    await become();
    expect(screen.getByText(message)).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('a wrong setup code doesn’t stop someone asking to join the usual way', async () => {
    await openSetup({ claim_first_admin: 'That setup code isn’t right, or it has expired. Check it with FirstPass.' });
    await fillBasics();
    await enter('Setup code', CODE);
    await become();
    await tap('Guest');
    await send();
    expect(argsOf('submit_join_request')[0]).toMatchObject({ p_requested_role: 'guest' });
    expect(back).toHaveBeenCalledTimes(1);
  });
});

describe('the club password', () => {
  it('isn’t asked for when the club has none', async () => {
    await openJoin();
    await fillBasics();
    await tap('Guest');
    await goTo('PlayHQ email');
    expect(screen.getByText('Confirm it’s you')).toBeTruthy();
    expect(screen.queryByText('Club password')).toBeNull();
    expect(argsOf('join_password_required')).toHaveLength(1);
  });

  it('is asked for, hidden as it’s typed, when the club has set one', async () => {
    await openJoin(newcomer, { rpcs: { join_password_required: true } });
    await fillBasics();
    await tap('Guest');
    await goTo('Club password');
    expect(field('Club password').props.secureTextEntry).toBe(true);
  });

  it('must be given before sending', async () => {
    await openJoin(newcomer, { rpcs: { join_password_required: true } });
    await fillBasics();
    await tap('Guest');
    await send();
    expect(
      screen.getByText('Please enter the club password. A club admin can give it to you.'),
    ).toBeTruthy();
    expect(rpcNames()).not.toContain('submit_join_request');
  });

  it('goes with the request', async () => {
    await openJoin(newcomer, { rpcs: { join_password_required: true } });
    await fillBasics();
    await tap('Guest');
    await enter('Club password', 'netball42');
    await send();
    expect(argsOf('submit_join_request')[0]).toMatchObject({ p_join_password: 'netball42' });
    expect(back).toHaveBeenCalled();
  });

  it('a wrong password shows the database’s message and stays on the form', async () => {
    const refused = 'That isn’t the club password. 4 tries left before a 15 minute wait.';
    await openJoin(newcomer, {
      rpcs: { join_password_required: true, submit_join_request: refused },
    });
    await fillBasics();
    await tap('Guest');
    await enter('Club password', 'wrong');
    await send();
    expect(screen.getByText(refused)).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
    // It stays on the last step, and keeps what they typed, to try again.
    expect(stepLine()).toBe('Step 4 of 4');
    await goTo('Club password');
    expect(field('Club password').props.value).toBe('wrong');
    await goTo('Your name');
    expect(field('Your name').props.value).toBe('Sample Newcomer');
  });

  it('an error from the database shows its message and stays on the form', async () => {
    await openJoin(newcomer, { rpcErrors: { submit_join_request: 'Too many tries. Wait 15 minutes.' } });
    await fillBasics();
    await tap('Guest');
    await send();
    expect(screen.getByText('Too many tries. Wait 15 minutes.')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });
});

describe('temporary helpers', () => {
  async function asHelper() {
    await openJoin();
    await fillBasics();
    await goTo('Temporary helper');
    await fireEvent.press(screen.getByText('Temporary helper'));
  }

  it('explain the app only onboards them, and ask for no squad', async () => {
    await asHelper();
    expect(screen.getByText(/^You’re helping for a day or a short time.*Not a club member\.$/)).toBeTruthy();
    await goTo('What you’ll help with');
    expect(screen.getByText('Helping out')).toBeTruthy();
    expect(screen.getByText(/^The app is only used to onboard you/)).toBeTruthy();
    expect(screen.queryByText(TEAM.name)).toBeNull();
  });

  it.each([
    [{}, 'Please say what you’ll help with.'],
    [{ task: 'Canteen' }, 'Please choose your first and last day.'],
    [{ task: 'Canteen', from: '2026-10-24' }, 'Please choose your first and last day.'],
    [{ task: 'Canteen', from: '2026-10-24', until: '2026-10-25' }, 'Please choose how you’re screened to work with children.'],
    [
      { task: 'Canteen', from: '2026-10-24', until: '2026-10-25', screening: CARD },
      'Please enter your Working With Children Check card number.',
    ],
  ] as [{ task?: string; from?: string; until?: string; screening?: string }, string][])(
    'refuse to send with %p missing: %s',
    async (given, message) => {
      await asHelper();
      if (given.task) await enter('What you’ll help with', given.task);
      if (given.from) await pickDay('First day', given.from);
      if (given.until) await pickDay('Last day', given.until);
      if (given.screening) await tap(given.screening);
      await send();
      expect(screen.getByText(message)).toBeTruthy();
      expect(rpcNames()).not.toContain('submit_join_request');
      expect(rpcNames()).not.toContain('set_my_volunteer_details');
    },
  );

  it('send the request, then their task, days, screening and card number', async () => {
    await asHelper();
    await enter('What you’ll help with', 'Bench helper at the State carnival');
    await pickDay('First day', '2026-10-24');
    await pickDay('Last day', '2026-10-25');
    await tap(CARD);
    expect(screen.getByText('A club admin checks your card online before you help.')).toBeTruthy();
    await enter('Card number', 'WWC1234567');
    await send();
    // The request first, so the details attach to it.
    expect(rpcNames().indexOf('submit_join_request')).toBeLessThan(
      rpcNames().indexOf('set_my_volunteer_details'),
    );
    expect(argsOf('submit_join_request')[0]).toMatchObject({
      p_requested_role: 'volunteer',
      p_requested_team_id: null,
    });
    expect(argsOf('set_my_volunteer_details')).toEqual([
      {
        p_task: 'Bench helper at the State carnival',
        p_from: '2026-10-24',
        p_until: '2026-10-25',
        p_screening: 'card',
        p_card_number: 'WWC1234567',
      },
    ]);
    expect(back).toHaveBeenCalled();
  });

  it('send no card number when they’re screened another way, even one typed first', async () => {
    await asHelper();
    await enter('What you’ll help with', 'Canteen');
    await pickDay('First day', '2026-10-24');
    await pickDay('Last day', '2026-10-24');
    await tap(CARD);
    await enter('Card number', 'WWC1234567');
    await tap('I’m a parent of an athlete at the club');
    expect(screen.queryByText('Card number')).toBeNull();
    await send();
    expect(argsOf('set_my_volunteer_details')[0]).toMatchObject({
      p_screening: 'parent',
      p_card_number: null,
    });
  });

  it('a refused request sends no volunteer details', async () => {
    await openJoin(newcomer, { rpcs: { submit_join_request: 'Not accepting helpers today.' } });
    await fillBasics();
    await tap('Temporary helper');
    await enter('What you’ll help with', 'Canteen');
    await pickDay('First day', '2026-10-24');
    await pickDay('Last day', '2026-10-24');
    await tap(CARD);
    await enter('Card number', 'WWC1');
    await send();
    expect(screen.getByText('Not accepting helpers today.')).toBeTruthy();
    expect(rpcNames()).not.toContain('set_my_volunteer_details');
  });

  it('when the details fail to save, shows why and stays on the form', async () => {
    await openJoin(newcomer, { rpcErrors: { set_my_volunteer_details: 'Last day is before the first.' } });
    await fillBasics();
    await tap('Temporary helper');
    await enter('What you’ll help with', 'Canteen');
    // The calendar offers no last day before the first, so change the first afterwards.
    await pickDay('Last day', '2026-10-24');
    await pickDay('First day', '2026-10-25');
    await tap(CARD);
    await enter('Card number', 'WWC1');
    await send();
    expect(screen.getByText('Last day is before the first.')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });
});

describe('the steps', () => {
  it('opens on About you, with no way back and nothing to send yet', async () => {
    await openJoin();
    expect(stepLine()).toBe('Step 1 of 4');
    expect(screen.getByText('About you')).toBeTruthy();
    expect(screen.queryByText('Back')).toBeNull();
    expect(screen.queryByText('Send request')).toBeNull();
  });

  it.each([
    ['Athlete', 5, 'Your squad'],
    ['Coach', 5, 'Your squad'],
    ['Guardian', 5, 'Your child'],
    ['Temporary helper', 5, 'Helping out'],
    ['Committee', 4, 'Confirm it’s you'],
    ['Statistician', 4, 'Confirm it’s you'],
    ['Studio', 4, 'Confirm it’s you'],
    ['Guest', 4, 'Confirm it’s you'],
  ])('a %s has %i steps, and %s comes after the role', async (role, count, title) => {
    await openJoin();
    await fillBasics();
    await tap(role);
    expect(stepLine()).toBe(`Step 2 of ${count}`);
    expect(await next()).toBe(true);
    expect(stepLine()).toBe(`Step 3 of ${count}`);
    expect(screen.getByText(title)).toBeTruthy();
  });

  it('Back keeps every answer and clears the last message', async () => {
    await openJoin();
    await fillBasics();
    await goTo('Athlete');
    expect(await next()).toBe(false);
    expect(screen.getByText('Please choose what best describes you.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Back'));
    await settle();
    expect(stepLine()).toBe('Step 1 of 4');
    expect(screen.queryByText('Please choose what best describes you.')).toBeNull();
    expect(field('Your name').props.value).toBe('Sample Newcomer');
    expect(field('Date of birth').props.value).toBe('05/05/1990');
  });

  it('reads the request back before it’s sent', async () => {
    await openJoin();
    await fillBasics('Sample Child', '02/03/2011');
    await tap('Athlete');
    await tap(TEAM.name);
    await enter('Parent or guardian’s email', 'parent@example.test');
    await enter('PlayHQ email', 'child@playhq.test');
    await goTo('Send request');
    expect(stepLine()).toBe('Step 5 of 5');
    expect(screen.getByText('Check and send')).toBeTruthy();
    for (const value of [
      'Sample Child',
      '02/03/2011',
      'Athlete',
      TEAM.name,
      'parent@example.test',
      'child@playhq.test',
    ]) {
      expect(screen.getByText(value)).toBeTruthy();
    }
    expect(rpcNames()).not.toContain('submit_join_request');
  });

  it('says when no squad was chosen and no code entered, since both can wait', async () => {
    await openJoin();
    await fillBasics();
    await tap('Coach');
    await goTo('Send request');
    expect(screen.getByText('Not chosen')).toBeTruthy();
    await tap('Guardian');
    await enter('PlayHQ email', 'parent@playhq.test');
    await goTo('Send request');
    expect(screen.getByText('Not entered yet')).toBeTruthy();
  });

  it('reads a temporary helper’s task, days and check back', async () => {
    await openJoin();
    await fillBasics();
    await tap('Temporary helper');
    await enter('What you’ll help with', 'Canteen');
    await pickDay('First day', '2026-10-24');
    await pickDay('Last day', '2026-10-25');
    await tap('I’m under 18');
    await goTo('Send request');
    expect(screen.getByText('Canteen')).toBeTruthy();
    expect(screen.getByText('24/10/2026 to 25/10/2026')).toBeTruthy();
    expect(screen.getByText('I’m under 18')).toBeTruthy();
  });

  it('reads back the child a parent asks the club to add', async () => {
    await openJoin();
    await fillBasics();
    await tap('Guardian');
    await tap('No, they won’t use the app');
    await enter('Child’s name', 'Sam Small');
    await enter('Child’s date of birth', '04/05/2016');
    await tap(TEAM_B.name);
    await enter('PlayHQ email', 'parent@playhq.test');
    await goTo('Send request');
    expect(screen.getByText(`Sam Small, ${TEAM_B.name}`)).toBeTruthy();
  });
});

describe('editing a request', () => {
  it('fills the form with what they sent before', async () => {
    await openJoin(childWhoAsked);
    expect(stepLine()).toBe('Step 1 of 5');
    expect(field('Your name').props.value).toBe('Sample Child');
    expect(field('Date of birth').props.value).toBe('02/03/2011');
    await goTo('Athlete');
    expect(isSelected('Athlete')).toBe(true);
    await goTo('Parent or guardian’s email');
    expect(isSelected(TEAM.name)).toBe(true);
    expect(field('Parent or guardian’s email').props.value).toBe('parent@example.test');
    await goTo('PlayHQ email');
    expect(field('PlayHQ email').props.value).toBe('child@playhq.test');
  });

  it('sends the changed request', async () => {
    await openJoin(childWhoAsked);
    await enter('Parent or guardian’s email', 'other.parent@example.test');
    await send();
    expect(argsOf('submit_join_request')).toEqual([
      {
        p_full_name: 'Sample Child',
        p_playhq_email: 'child@playhq.test',
        p_requested_role: 'athlete',
        p_requested_team_id: TEAM.id,
        p_join_password: null,
        p_date_of_birth: '2011-03-02',
        p_guardian_email: 'other.parent@example.test',
      },
    ]);
  });
});
