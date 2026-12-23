/**
 * The admin pages that hold the club's settings, as an admin uses them: Club
 * brand (src/app/admin/club/brand.tsx), Club features (club/features.tsx),
 * Club options (club/options.tsx) and Record keeping (club/records.tsx, with
 * src/components/record-retention.tsx). What each form starts from, exactly
 * what Save sends, colour and logo checks, and every switch's effect on the
 * saved features (section 10 of the user guide). Only admins reach the
 * pages; the route tests cover that.
 *
 * Features are saved as switches away from their defaults only: most start
 * on, a few (such as Season KPIs) start off. The database saves the name,
 * colours, logo, features and squads switch together and replaces all of
 * them on each save, so each page must send back what it doesn't change
 * exactly as saved.
 */
import { fireEvent, screen, within } from 'expo-router/testing-library';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';

import AdminChatGroupsScreen from '@/app/admin/chat-groups/index';
import ClubBrandScreen from '@/app/admin/club/brand';
import ClubFeaturesScreen from '@/app/admin/club/features';
import ClubOptionsScreen from '@/app/admin/club/options';
import RecordKeepingScreen from '@/app/admin/club/records';
import { RecordRetention } from '@/components/record-retention';
import { NOT_LOADED_ERROR } from '@/lib/club-settings';
import { SAVES_AS_YOU_GO } from '@/lib/feature-settings';
import { supabase } from '@/lib/supabase';

import { openScreen, settle, TODAY } from './helpers/harness';
import {
  choice,
  clubReload,
  flip,
  input,
  isDisabled,
  isOn,
  isSelected,
  openSettingRows,
  setSavedClub,
  type,
} from './helpers/settings-forms';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/settings-forms').savedClubModuleMock());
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
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => ({
  ...jest.requireActual('expo-file-system'),
  File: jest.fn().mockImplementation(() => ({ arrayBuffer: async () => new ArrayBuffer(8) })),
}));

const rpc = () => supabase.rpc as jest.Mock;
const callsTo = (name: string) =>
  (rpc().mock.calls as [string, Record<string, unknown>][])
    .filter(([n]) => n === name)
    .map(([, args]) => args);
const rpcNames = () => (rpc().mock.calls as [string][]).map(([n]) => n);
const pickDocument = DocumentPicker.getDocumentAsync as jest.Mock;

beforeEach(() => {
  setSavedClub();
  rpc().mockClear();
  pickDocument.mockReset();
});

/** The keep periods a club that has saved them gets back. */
const RETENTION = {
  enabled: false,
  check_ins_months: 12,
  goals_months: 12,
  messages_months: 36,
  attendance_months: 12,
  certificates_months: 12,
  access_log_months: 84,
  updated_by_name: 'Sample admin',
  updated_at: '2026-10-01T03:00:00Z',
};

const SURVEYS = { surveys_months: 36, shared_surveys_months: 24, team_polls_months: 6 };
const MORE = { injuries_months: 84, safeguarding_months: 360, award_votes_months: 12, awards_months: 120 };

const RETENTION_RPCS = {
  record_retention: RETENTION,
  child_messages_keep_months: 84,
  injury_documents_keep_days: 365,
  survey_retention: SURVEYS,
  more_record_retention: MORE,
  medical_keep_months: 24,
  assessment_keep_months: 12,
  tours_play_ups_milestones_keep_months: { tours_months: 12, play_ups_months: 84, milestones_months: 0 },
};

const PAGES = {
  brand: ClubBrandScreen,
  features: ClubFeaturesScreen,
  options: ClubOptionsScreen,
  records: RecordKeepingScreen,
  /** Club setup > Chat groups, where chat groups and reactions are switched. */
  chats: AdminChatGroupsScreen,
};
type Page = keyof typeof PAGES;
const ROUTE: Record<Page, string> = {
  brand: 'admin/club/brand',
  features: 'admin/club/features',
  options: 'admin/club/options',
  records: 'admin/club/records',
  chats: 'admin/chat-groups/index',
};

/** Pages with a Save button. Club features, Club options and Chat groups save each change as it's made. */
const SAVE_BUTTON: Partial<Record<Page, string>> = {
  brand: 'Save club brand',
};

let openPage: Page = 'brand';

async function openClub(
  page: Page,
  rpcs: Record<string, unknown> = {},
  rpcErrors: Record<string, string> = {},
  tables: Record<string, unknown[]> = {},
) {
  openPage = page;
  await openScreen(
    'admin',
    { [ROUTE[page]]: PAGES[page] },
    `/${ROUTE[page].replace(/\/index$/, '')}`,
    tables,
    { rpcs: { club_season_start_month: 5, club_season_start_chosen: true, physios_get_club_messages: false, admins_can_be_athletes: false, ...RETENTION_RPCS, ...rpcs }, rpcErrors },
  );
  // Club features and Record keeping show each setting as a row; a tap opens its choices.
  await openSettingRows();
}

/** Presses the open page's save button. */
async function save() {
  await fireEvent.press(screen.getByText(SAVE_BUTTON[openPage]!));
  await settle();
}

const savedProfile = () => callsTo('admin_update_club_profile');
/** The features the last save sent. */
const lastFeatures = () => savedProfile().at(-1)?.p_features;
/** Whether a switch can't be changed. */
const switchDisabled = (label: string) => screen.getByLabelText(label).props.disabled === true;

/** A club with its own look, some switches changed, and no squads. */
const CUSTOM_CLUB = {
  club_name: 'Sample Netball Club',
  short_name: 'Sample',
  background_colour: '#FFFFFF',
  text_colour: '#000000',
  hero_colour: '#2274A5',
  logo_path: 'logo-1.png',
  features: { calendar: false, kpis: true, squads: false },
};
/** CUSTOM_CLUB's look and switches as every page sends them back. */
const CUSTOM_SAVED = {
  p_club_name: 'Sample Netball Club',
  p_short_name: 'Sample',
  p_background_colour: '#FFFFFF',
  p_text_colour: '#000000',
  p_hero_colour: '#2274A5',
  p_logo_path: 'logo-1.png',
  p_features: { calendar: false, kpis: true, squads: false },
};

// ---------------------------------------------------------------------------
// One page each

describe('each settings page', () => {
  it.each([
    ['brand', ['Club name', 'Background', 'Choose logo'], ['Injuries', 'Members join a squad first', 'Remove old records']],
    ['features', ['Injuries', 'Pilot squads and teams'], ['Club name', 'Members join a squad first', 'Remove old records']],
    ['options', ['Members join a squad first', 'Physios get club messages', 'Admins can also be athletes'], ['Club name', 'Injuries', 'Remove old records']],
    ['records', ['Remove old records', 'Save keep periods'], ['Club name', 'Injuries', 'Members join a squad first']],
  ] as [Page, string[], string[]][])('%s shows only its own settings', async (page, shown, hidden) => {
    await openClub(page);
    const has = (label: string) =>
      screen.queryAllByText(label).length + screen.queryAllByLabelText(label).length > 0;
    for (const label of shown) expect(has(label)).toBe(true);
    for (const label of hidden) expect(has(label)).toBe(false);
  });

  it.each(['brand'] as Page[])(
    '%s sends back everything it doesn’t change exactly as saved',
    async (page) => {
      setSavedClub(CUSTOM_CLUB);
      await openClub(page);
      await save();
      expect(savedProfile()).toEqual([CUSTOM_SAVED]);
    },
  );

  it.each([
    ['features', 'Injuries', false, { injuries: false }],
    ['chats', 'Chat groups', true, { chatGroups: true }],
  ] as [Page, string, boolean, Record<string, boolean>][])(
    '%s saves a switch the moment it changes, sending everything else exactly as saved',
    async (page, label, on, change) => {
      setSavedClub(CUSTOM_CLUB);
      await openClub(page);
      expect(screen.getByText(SAVES_AS_YOU_GO)).toBeTruthy();
      expect(screen.queryByText(/^Save club/)).toBeNull();
      await flip(label, on);
      await settle();
      expect(savedProfile()).toEqual([
        { ...CUSTOM_SAVED, p_features: { ...CUSTOM_SAVED.p_features, ...change } },
      ]);
      expect(screen.getByText(/^Saved\./)).toBeTruthy();
      expect(clubReload).toHaveBeenCalledTimes(2);
    },
  );

  it.each(['brand', 'features', 'options', 'chats'] as Page[])(
    '%s loads the latest saved settings before filling the form',
    async (page) => {
      await openClub(page);
      expect(clubReload).toHaveBeenCalled();
    },
  );

  // Every save sends the name, colours and logo as well, so a page that saved
  // without the latest of them could wipe the club's logo (the demo club's
  // pumpkin, 26 November 2026).
  it.each(['brand'] as Page[])(
    '%s can’t save when the club’s settings didn’t load, and says why',
    async (page) => {
      setSavedClub(CUSTOM_CLUB);
      clubReload.mockResolvedValueOnce(false as never);
      await openClub(page);
      expect(screen.getByText(NOT_LOADED_ERROR)).toBeTruthy();
      expect(isDisabled(SAVE_BUTTON[page]!)).toBe(true);
      await save();
      expect(savedProfile()).toEqual([]);
      expect(screen.queryByText(/^Saved\./)).toBeNull();
    },
  );

  it.each([
    ['features', 'Injuries', false],
    ['chats', 'Chat groups', true],
    ['options', 'Members join a squad first', true],
  ] as [Page, string, boolean][])(
    '%s can’t change a switch when the club’s settings didn’t load, and says why',
    async (page, label, on) => {
      setSavedClub(CUSTOM_CLUB);
      clubReload.mockResolvedValueOnce(false as never);
      await openClub(page);
      expect(screen.getByText(NOT_LOADED_ERROR)).toBeTruthy();
      expect(switchDisabled(label)).toBe(true);
      await flip(label, on);
      await settle();
      expect(savedProfile()).toEqual([]);
      expect(screen.queryByText(/^Saved\./)).toBeNull();
    },
  );

  it.each(['brand'] as Page[])(
    '%s can’t save while the club’s settings are still loading',
    async (page) => {
      setSavedClub(CUSTOM_CLUB);
      let finish: (ok: boolean) => void = () => {};
      clubReload.mockImplementationOnce(
        () => new Promise<boolean>((resolve) => (finish = resolve)) as never,
      );
      await openClub(page);
      expect(isDisabled(SAVE_BUTTON[page]!)).toBe(true);
      await save();
      expect(savedProfile()).toEqual([]);
      finish(true);
      await settle();
      expect(isDisabled(SAVE_BUTTON[page]!)).toBe(false);
      await save();
      expect(savedProfile()).toEqual([CUSTOM_SAVED]);
    },
  );

  it.each([
    ['features', 'Injuries', false, { injuries: false }],
    ['chats', 'Chat groups', true, { chatGroups: true }],
  ] as [Page, string, boolean, Record<string, boolean>][])(
    '%s can’t change a switch while the club’s settings are still loading',
    async (page, label, on, change) => {
      setSavedClub(CUSTOM_CLUB);
      let finish: (ok: boolean) => void = () => {};
      clubReload.mockImplementationOnce(
        () => new Promise<boolean>((resolve) => (finish = resolve)) as never,
      );
      await openClub(page);
      expect(switchDisabled(label)).toBe(true);
      await flip(label, on);
      await settle();
      expect(savedProfile()).toEqual([]);
      finish(true);
      await settle();
      expect(switchDisabled(label)).toBe(false);
      await flip(label, on);
      await settle();
      expect(lastFeatures()).toEqual({ ...CUSTOM_SAVED.p_features, ...change });
    },
  );

  it('only Club features saves the pilot and only Club options saves the physio switch', async () => {
    await openClub('brand');
    await save();
    expect(rpcNames()).not.toContain('admin_set_pilot');
    expect(rpcNames()).not.toContain('admin_set_physios_get_club_messages');

    rpc().mockClear();
    await openClub('features', {}, {}, TEAMS);
    await choose('Injuries', 'Pilot teams only');
    expect(rpcNames()).toContain('admin_set_pilot');
    expect(rpcNames()).not.toContain('admin_set_physios_get_club_messages');

    rpc().mockClear();
    await openClub('options');
    await flip('Physios get club messages', true);
    await settle();
    expect(rpcNames()).not.toContain('admin_set_pilot');
    expect(rpcNames()).toContain('admin_set_physios_get_club_messages');
  });

  it.each(['brand'] as Page[])(
    '%s shows the database’s refusal and saves nothing more',
    async (page) => {
      await openClub(page, {}, { admin_update_club_profile: 'Only admins can change club settings' });
      clubReload.mockClear();
      await save();
      expect(screen.getByText('Only admins can change club settings')).toBeTruthy();
      expect(rpcNames()).not.toContain('admin_set_pilot');
      expect(rpcNames()).not.toContain('admin_set_physios_get_club_messages');
      expect(clubReload).not.toHaveBeenCalled();
      expect(screen.queryByText(/^Saved\./)).toBeNull();
    },
  );

  it.each([
    ['features', 'Injuries', false],
    ['chats', 'Chat groups', true],
    ['options', 'Members join a squad first', false],
  ] as [Page, string, boolean][])(
    '%s shows the database’s refusal, puts the switch back and saves nothing more',
    async (page, label, on) => {
      await openClub(page, {}, { admin_update_club_profile: 'Only admins can change club settings' });
      clubReload.mockClear();
      await flip(label, on);
      await settle();
      expect(screen.getByText('Only admins can change club settings')).toBeTruthy();
      expect(isOn(label)).toBe(!on);
      expect(rpcNames()).not.toContain('admin_set_pilot');
      expect(clubReload).not.toHaveBeenCalled();
      expect(screen.queryByText(/^Saved\./)).toBeNull();
    },
  );
});

// ---------------------------------------------------------------------------
// Club brand

describe('Club brand', () => {
  it('starts from the club’s saved name, colours, text and logo', async () => {
    setSavedClub(CUSTOM_CLUB);
    await openClub('brand');
    expect(input('Club name').props.value).toBe('Sample Netball Club');
    expect(input('Short name').props.value).toBe('Sample');
    expect(input('Background').props.value).toBe('#FFFFFF');
    expect(input('Hero colour').props.value).toBe('#2274A5');
    expect(isSelected('Dark text')).toBe(true);
    expect(isSelected('Light text')).toBe(false);
    expect(screen.getByText('Use the FirstPass mark')).toBeTruthy();
  });

  it('leaves everything empty for a club on the built-in look, with the field limits', async () => {
    await openClub('brand');
    expect(input('Club name').props.value).toBe('');
    expect(input('Club name').props.placeholder).toBe('FirstPass HQ');
    expect(input('Club name').props.maxLength).toBe(60);
    expect(input('Short name').props.maxLength).toBe(20);
    expect(input('Background').props.placeholder).toBe('#0F172A');
    expect(input('Hero colour').props.placeholder).toBe('#F75C03');
    expect(input('Background').props.maxLength).toBe(7);
    expect(isSelected('Light text')).toBe(true);
    expect(screen.queryByText('Use the FirstPass mark')).toBeNull();
  });

  it('saves the name, colours and logo as entered, with no feature changes when all are on their defaults', async () => {
    await openClub('brand');
    await type('Club name', 'Sample Netball Club');
    await type('Short name', 'Sample');
    await type('Background', '#ffcd00');
    await type('Hero colour', '#000000');
    await fireEvent.press(screen.getByText('Dark text'));
    await save();
    expect(savedProfile()).toEqual([
      {
        p_club_name: 'Sample Netball Club',
        p_short_name: 'Sample',
        p_background_colour: '#ffcd00',
        p_text_colour: '#000000',
        p_hero_colour: '#000000',
        p_logo_path: '',
        p_features: {},
      },
    ]);
    expect(screen.getByText('Saved. Members see the changes next time they open the app.')).toBeTruthy();
  });

  it('saves a new look while keeping the club’s saved switches', async () => {
    setSavedClub(CUSTOM_CLUB);
    await openClub('brand');
    await type('Club name', 'Sample Hawks');
    await save();
    expect(savedProfile()).toEqual([{ ...CUSTOM_SAVED, p_club_name: 'Sample Hawks' }]);
  });

  it('saves Light text as white, and no text colour when the built-in text is kept', async () => {
    await openClub('brand');
    await fireEvent.press(screen.getByText('Light text'));
    await save();
    expect(savedProfile()[0].p_text_colour).toBe('#FFFFFF');

    rpc().mockClear();
    await fireEvent.press(screen.getByText('Use the built-in colours'));
    await save();
    expect(savedProfile()[0]).toMatchObject({
      p_background_colour: '',
      p_hero_colour: '',
      p_text_colour: '',
    });
  });

  it('puts the built-in colours back, clearing the colour codes and text choice', async () => {
    setSavedClub({ background_colour: '#FFFFFF', hero_colour: '#2274A5', text_colour: '#000000' });
    await openClub('brand');
    await fireEvent.press(screen.getByText('Use the built-in colours'));
    expect(input('Background').props.value).toBe('');
    expect(input('Hero colour').props.value).toBe('');
    expect(isSelected('Light text')).toBe(true);
  });

  it.each([
    ['Background', '#12345', 'Background must be a colour code like #F75C03.'],
    ['Background', 'yellow', 'Background must be a colour code like #F75C03.'],
    ['Hero colour', '#GGGGGG', 'Hero colour must be a colour code like #F75C03.'],
  ])('refuses to save %s “%s”, saying what a colour code looks like', async (field, value, message) => {
    await openClub('brand');
    await type(field, value);
    await save();
    expect(screen.getByText(message)).toBeTruthy();
    expect(savedProfile()).toEqual([]);
  });

  it('warns when the text would be hard to read on the background', async () => {
    await openClub('brand');
    expect(screen.queryByText(/text and background are close in colour/)).toBeNull();
    // Dark text on the built-in deep navy.
    await fireEvent.press(screen.getByText('Dark text'));
    expect(screen.getByText(/text and background are close in colour/)).toBeTruthy();
  });

  it('warns when the hero colour is close to the background', async () => {
    await openClub('brand');
    expect(screen.queryByText(/hero colour is close to the background/)).toBeNull();
    await type('Hero colour', '#10182C');
    expect(screen.getByText(/hero colour is close to the background/)).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Club features

describe('Club features', () => {
  it('saves every feature switched away from its default, and only those', async () => {
    await openClub('features');
    // On by default: switching off is saved.
    await flip('Messages', false);
    await flip('Injuries', false);
    await flip('Captains’ polls', false);
    // Off by default: switching on is saved.
    await flip('Season KPIs', true);
    await flip('Policy and conflict registers', true);
    await settle();
    // One save for each switch, each with the ones before it.
    expect(savedProfile()).toHaveLength(5);
    expect(savedProfile()[0].p_features).toEqual({ messages: false });
    expect(savedProfile().at(-1)).toEqual(
      {
        p_club_name: '',
        p_short_name: '',
        p_background_colour: '',
        p_text_colour: '',
        p_hero_colour: '',
        p_logo_path: '',
        p_features: {
          messages: false,
          injuries: false,
          captainPolls: false,
          kpis: true,
          registers: true,
        },
      },
    );
    expect(screen.getByText('Saved. Members see the changes next time they open the app.')).toBeTruthy();
  });

  it('warns before Injuries is turned off with injuries open, saying they pause and registers keep the note', async () => {
    await openClub('features', {
      visible_injuries: [
        { id: 'i1', status: 'injured' },
        { id: 'i2', status: 'clearance_requested' },
        { id: 'i3', status: 'coach_endorsed' },
      ],
    });
    expect(screen.queryByText(/injuries are open/)).toBeNull();
    await flip('Injuries', false);
    await settle();
    expect(
      screen.getByText(
        /^3 injuries are open, and 2 are waiting for clearance sign-off, which will wait too\./,
      ),
    ).toBeTruthy();
    expect(screen.getByText(/Registers keep showing “Injured”/)).toBeTruthy();
    // Back on: the warning goes.
    await flip('Injuries', true);
    expect(screen.queryByText(/injuries are open/)).toBeNull();
  });

  it('says what turning Daily check-ins or Live streams off does to parents’ consent', async () => {
    await openClub('features');
    expect(screen.getByText('Live streams')).toBeTruthy();
    expect(isOn('Live streams')).toBe(true);
    await flip('Daily check-ins', false);
    await flip('Live streams', false);
    expect(
      screen.getByText(/haven’t answered the check-in consent question no longer see it/),
    ).toBeTruthy();
    expect(
      screen.getByText(/no longer see the question about their child’s stats on live streams/),
    ).toBeTruthy();
    await settle();
    expect(lastFeatures()).toEqual({
      checkIns: false,
      liveStreams: false,
    });
  });

  it('shows no note under a feature already off when the screen opens', async () => {
    setSavedClub({ features: { injuries: false } });
    await openClub('features', { visible_injuries: [{ id: 'i1', status: 'injured' }] });
    expect(screen.queryByText(/injur(y is|ies are) open/)).toBeNull();
  });

  it('shows the club’s saved switches and keeps them when saved again, dropping the old Affiliation switch', async () => {
    setSavedClub({
      features: { calendar: false, awards: false, kpis: true, affiliation: true, squads: false },
    });
    await openClub('features');
    expect(isOn('Calendar')).toBe(false);
    expect(isOn('Awards')).toBe(false);
    expect(isOn('Messages')).toBe(true);
    expect(isOn('Season KPIs')).toBe(true);
    // Affiliation was removed on 7 November 2026: no switch, and saving clears it.
    expect(screen.queryByText('Affiliation records')).toBeNull();
    expect(screen.queryByText(/association/i)).toBeNull();
    await flip('Awards', true);
    await flip('Awards', false);
    await settle();
    // Squads stay off: they're on Club options, and this page sends them back as saved.
    expect(lastFeatures()).toEqual({
      calendar: false,
      awards: false,
      kpis: true,
      squads: false,
    });
  });

  it('lists the features that are on, then the ones that are off, each A to Z', async () => {
    await openClub('features');
    const labels = (list: string) =>
      within(screen.getByTestId(list))
        .getAllByRole('switch')
        .map((s) => s.props.accessibilityLabel as string);
    expect([...labels('features-on'), '---', ...labels('features-off')]).toEqual([
      'Attendance',
      'Awards',
      'Calendar',
      'Captains’ polls',
      'Daily check-ins',
      'Game goals',
      'Injuries',
      'Integrity training',
      'Live streams',
      'Messages',
      'Session plans',
      'Surveys',
      '---',
      'Celebration cards',
      'Club records',
      'Community hours',
      'Emoji pictures for under 18s',
      'Game day card',
      'Milestones',
      'Playing up',
      'Policy and conflict registers',
      'Season KPIs',
      'Selection assessments',
      'Squad and team events',
      'Tests and records',
      'Tours',
      'Training load flags',
    ]);
  });

  it('turning a switched-off feature back on stores nothing for it', async () => {
    setSavedClub({ features: { messages: false, kpis: true, registers: true } });
    await openClub('features');
    await flip('Messages', true);
    await flip('Season KPIs', false);
    await flip('Policy and conflict registers', false);
    await settle();
    expect(lastFeatures()).toEqual({});
  });
});

// ---------------------------------------------------------------------------
// Club features as rows

describe('Club features as rows (Matt, 22 December 2026, UX review item 10)', () => {
  const row = (name: string) => screen.queryByRole('button', { name });

  /** The page as it opens, with every row closed. */
  async function openClosed(rpcs: Record<string, unknown> = {}, tables: Record<string, unknown[]> = {}) {
    await openScreen('admin', { 'admin/club/features': ClubFeaturesScreen }, '/admin/club/features', tables, {
      rpcs: { ...RETENTION_RPCS, ...rpcs },
    });
  }

  it('shows each feature with who sees it, and its switch only once its row is opened', async () => {
    setSavedClub({ features: { awards: false } });
    await openClosed({ admin_pilot_settings: [{ pilot_features: ['messages'], pilot_team_ids: [] }] });
    expect(screen.queryAllByRole('switch')).toEqual([]);
    expect(row('Injuries, Everyone')).toBeTruthy();
    expect(row('Messages, Pilot teams')).toBeTruthy();
    expect(row('Awards, Off')).toBeTruthy();
    await fireEvent.press(row('Injuries, Everyone')!);
    expect(isOn('Injuries')).toBe(true);
    expect(screen.getAllByRole('switch')).toHaveLength(1);
    await fireEvent.press(row('Injuries, Everyone')!);
    expect(screen.queryAllByRole('switch')).toEqual([]);
  });

  it('keeps a feature where it is when it’s switched, so it stays under the admin’s finger', async () => {
    await openClosed();
    await fireEvent.press(row('Injuries, Everyone')!);
    await flip('Injuries', false);
    await settle();
    expect(within(screen.getByTestId('features-on')).getByRole('button', { name: 'Injuries, Off' })).toBeTruthy();
    // Opened again, it's with the others that are off.
    setSavedClub({ features: { injuries: false } });
    await openClosed();
    expect(within(screen.getByTestId('features-off')).getByRole('button', { name: 'Injuries, Off' })).toBeTruthy();
  });

  it('finds a feature by name or by what it does, in both lists, and says when none match', async () => {
    await openClosed();
    await type('Find a feature', 'season kpi');
    expect(row('Season KPIs, Off')).toBeTruthy();
    expect(row('Injuries, Everyone')).toBeNull();
    expect(screen.queryByTestId('features-on')).toBeNull();
    expect(screen.queryByText('Trying features out')).toBeNull();
    await type('Find a feature', 'zzz');
    expect(screen.getByText('No feature matches “zzz”.')).toBeTruthy();
    await type('Find a feature', '');
    expect(row('Injuries, Everyone')).toBeTruthy();
    expect(screen.getByText('Trying features out')).toBeTruthy();
  });

  it('names the pilot group on its row, or counts them', async () => {
    await openClosed({ admin_pilot_settings: [{ pilot_features: [], pilot_team_ids: ['t-20a'] }] }, TEAMS);
    expect(row('Pilot squads and teams, 20 & Under A (team)')).toBeTruthy();
    await openClosed({ admin_pilot_settings: [{ pilot_features: [], pilot_team_ids: ['t-20a', 'sq-open'] }] }, TEAMS);
    expect(row('Pilot squads and teams, 2 chosen')).toBeTruthy();
    await openClosed({}, TEAMS);
    expect(row('Pilot squads and teams, None')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Club options

describe('Club options', () => {
  it('starts from the club’s saved squads and physio switches', async () => {
    setSavedClub({ features: { squads: false } });
    await openClub('options', { physios_get_club_messages: true });
    expect(isOn('Members join a squad first')).toBe(false);
    expect(isOn('Physios get club messages')).toBe(true);
  });

  it('starts with squads on and physios off', async () => {
    await openClub('options');
    expect(isOn('Members join a squad first')).toBe(true);
    expect(isOn('Physios get club messages')).toBe(false);
  });

  it('saves squads off the moment it changes, with the club’s look and other switches as saved', async () => {
    setSavedClub({ ...CUSTOM_CLUB, features: { calendar: false, kpis: true } });
    await openClub('options');
    expect(screen.getByText(SAVES_AS_YOU_GO)).toBeTruthy();
    expect(screen.queryByText(/^Save club/)).toBeNull();
    await flip('Members join a squad first', false);
    await settle();
    expect(savedProfile()).toEqual([CUSTOM_SAVED]);
    expect(screen.getByText('Saved. Members see the changes next time they open the app.')).toBeTruthy();
    // The club's settings are read again, so other pages show the change.
    expect(clubReload).toHaveBeenCalledTimes(2);
  });

  it('turning squads back on stores nothing for them', async () => {
    setSavedClub({ features: { squads: false } });
    await openClub('options');
    await flip('Members join a squad first', true);
    await settle();
    expect(savedProfile()[0].p_features).toEqual({});
  });

  it('can’t change squads while the club’s settings are still loading', async () => {
    let finish: (ok: boolean) => void = () => {};
    clubReload.mockImplementationOnce(
      () => new Promise<boolean>((resolve) => (finish = resolve)) as never,
    );
    await openClub('options');
    expect(switchDisabled('Members join a squad first')).toBe(true);
    await flip('Members join a squad first', false);
    await fireEvent.press(screen.getByRole('button', { name: 'Sydney' }));
    await settle();
    expect(savedProfile()).toEqual([]);
    expect(rpcNames()).not.toContain('admin_set_club_timezone');
    finish(true);
    await settle();
    expect(switchDisabled('Members join a squad first')).toBe(false);
  });

  it('explains what changes when squads are switched off or back on', async () => {
    await openClub('options');
    expect(screen.getByText(/^New members join a squad\./)).toBeTruthy();
    expect(screen.queryByText(/Squads you already have stay until the season ends/)).toBeNull();
    await flip('Members join a squad first', false);
    expect(screen.getByText(/^Members join a team straight away/)).toBeTruthy();
    expect(screen.getByText(/Squads you already have stay until the season ends, and nobody is moved\./)).toBeTruthy();
  });

  it('says what happens to existing teams when squads are switched on', async () => {
    setSavedClub({ features: { squads: false } });
    await openClub('options');
    expect(screen.queryByText(/From now on, new teams are named from a squad/)).toBeNull();
    await flip('Members join a squad first', true);
    expect(screen.getByText(/From now on, new teams are named from a squad\. Teams you already have keep their members\./)).toBeTruthy();
  });

  it('saves the physio switch on its own, the moment it changes', async () => {
    await openClub('options');
    await flip('Physios get club messages', true);
    await settle();
    expect(callsTo('admin_set_physios_get_club_messages')).toEqual([{ p_on: true }]);
    expect(savedProfile()).toEqual([]);
    expect(screen.getByText('Saved. Members see the changes next time they open the app.')).toBeTruthy();
  });

  it('saves quick changes one after another, ending as the admin left them', async () => {
    await openClub('options');
    await flip('Physios get club messages', true);
    await flip('Admins can also be athletes', true);
    await flip('Physios get club messages', false);
    await settle();
    expect(rpcNames().filter((n) => n.startsWith('admin_set_'))).toEqual([
      'admin_set_physios_get_club_messages',
      'admin_set_admins_can_be_athletes',
      'admin_set_physios_get_club_messages',
    ]);
    expect(callsTo('admin_set_physios_get_club_messages')).toEqual([{ p_on: true }, { p_on: false }]);
    expect(isOn('Physios get club messages')).toBe(false);
    expect(isOn('Admins can also be athletes')).toBe(true);
  });

  describe('admins who are also athletes (Matt, 1 December 2026)', () => {
    it('is off unless the club turned it on', async () => {
      await openClub('options');
      expect(isOn('Admins can also be athletes')).toBe(false);
    });

    it('starts from what the club saved', async () => {
      await openClub('options', { admins_can_be_athletes: true });
      expect(isOn('Admins can also be athletes')).toBe(true);
    });

    it('saves it the moment it changes, and only then', async () => {
      await openClub('options');
      await flip('Physios get club messages', true);
      await settle();
      expect(callsTo('admin_set_admins_can_be_athletes')).toEqual([]);
      await flip('Admins can also be athletes', true);
      await settle();
      expect(callsTo('admin_set_admins_can_be_athletes')).toEqual([{ p_on: true }]);
      expect(screen.getByText('Saved. Members see the changes next time they open the app.')).toBeTruthy();
    });

    it('shows why it can’t be turned off, and doesn’t say it saved', async () => {
      await openClub(
        'options',
        { admins_can_be_athletes: true },
        { admin_set_admins_can_be_athletes: 'Kai Senior is an admin and an athlete. Take one of those roles off them first' },
      );
      await flip('Admins can also be athletes', false);
      await settle();
      expect(screen.getByText('Kai Senior is an admin and an athlete. Take one of those roles off them first')).toBeTruthy();
      expect(screen.queryByText(/^Saved\./)).toBeNull();
      // Back on, as saved.
      expect(isOn('Admins can also be athletes')).toBe(true);
    });
  });

  describe('who gets wellbeing flags (Matt, 2 and 8 December 2026)', () => {
    const chip = (label: string) => screen.getByRole('button', { name: label });
    const chosen = (label: string) => chip(label).props.accessibilityState?.selected;
    const COMMITTEE = [
      { id: 'u-74', full_name: 'Uma Committee', can_act: true },
      { id: 'u-22', full_name: 'Harper Committee', can_act: false },
    ];
    const saved = () => callsTo('admin_set_wellbeing_flags');

    it('starts with adults to their physios and under 18s not included', async () => {
      await openClub('options');
      expect(screen.getByText('Wellbeing flags')).toBeTruthy();
      expect(chosen('Their physios')).toBe(true);
      for (const role of ['Child Safety Officer', 'Team head coach', 'Team manager', 'Complaints Manager', 'A committee member', 'Admins']) {
        expect(chosen(role)).toBe(false);
      }
      expect(screen.getByText(/^Their physios\. Their physios are the physios in their squads and teams, and the Head Physio\. If none of them can act for an athlete, the Child Safety Officer\.$/)).toBeTruthy();
      expect(isOn('Under 18s: also include physios')).toBe(false);
      expect(switchDisabled('Under 18s: also include physios')).toBe(false);
      expect(screen.getByText('Under 18s’ flags always go to the Child Safety Officer.')).toBeTruthy();
      expect(screen.queryByText('Which committee member')).toBeNull();
    });

    it('starts from what the club saved, naming the committee member', async () => {
      await openClub('options', {
        wellbeing_flag_routes: { adult_roles: ['cso', 'head_coach', 'committee_member'], committee_member: 'u-74', include_under_18: true },
        wellbeing_flag_committee_choices: COMMITTEE,
      });
      expect(chosen('Child Safety Officer')).toBe(true);
      expect(chosen('Team head coach')).toBe(true);
      expect(chosen('A committee member')).toBe(true);
      expect(chosen('Their physios')).toBe(false);
      expect(chosen('Uma Committee')).toBe(true);
      expect(screen.getByText('The Child Safety Officer, their team’s head coach and Uma Committee.')).toBeTruthy();
      expect(isOn('Under 18s: also include physios')).toBe(true);
    });

    it('still reads a club saved with the old three choices', async () => {
      await openClub('options', { wellbeing_flag_routes: { adults: 'cso_and_physios', include_under_18: true } });
      expect(chosen('Their physios')).toBe(true);
      expect(chosen('Child Safety Officer')).toBe(true);
    });

    it('adds a role the moment it’s pressed, keeping the others and the tick box', async () => {
      await openClub('options', { wellbeing_flag_routes: { adult_roles: ['physios'], include_under_18: true } });
      await fireEvent.press(chip('Team head coach'));
      await settle();
      expect(saved()).toEqual([{ p_adult_roles: ['physios', 'head_coach'], p_committee_member: null, p_include_under_18: true }]);
      expect(screen.getByText('Saved. Members see the changes next time they open the app.')).toBeTruthy();
      await fireEvent.press(chip('Admins'));
      await settle();
      expect(saved().at(-1)).toEqual({ p_adult_roles: ['physios', 'head_coach', 'admins'], p_committee_member: null, p_include_under_18: true });
    });

    it('takes a role off when pressed again', async () => {
      await openClub('options', { wellbeing_flag_routes: { adult_roles: ['physios', 'manager'] } });
      await fireEvent.press(chip('Team manager'));
      await settle();
      expect(saved()).toEqual([{ p_adult_roles: ['physios'], p_committee_member: null, p_include_under_18: false }]);
    });

    it('the last role chosen stays on, and nothing is saved', async () => {
      await openClub('options');
      await fireEvent.press(chip('Their physios'));
      await settle();
      expect(saved()).toEqual([]);
      expect(chosen('Their physios')).toBe(true);
    });

    it('a committee member is saved once the admin names one', async () => {
      await openClub('options', { wellbeing_flag_committee_choices: COMMITTEE });
      await fireEvent.press(chip('A committee member'));
      await settle();
      expect(saved()).toEqual([]);
      expect(screen.getByText('Which committee member')).toBeTruthy();
      expect(chip('Harper Committee (no check)')).toBeTruthy();
      await fireEvent.press(chip('Uma Committee'));
      await settle();
      expect(saved()).toEqual([{ p_adult_roles: ['physios', 'committee_member'], p_committee_member: 'u-74', p_include_under_18: false }]);
      expect(screen.getByText(/^Their physios and Uma Committee\./)).toBeTruthy();
    });

    it('says so when the club has no committee members to name', async () => {
      await openClub('options', { wellbeing_flag_committee_choices: [] });
      await fireEvent.press(chip('A committee member'));
      await settle();
      expect(screen.getByText('The club has no committee members to name yet.')).toBeTruthy();
      expect(saved()).toEqual([]);
    });

    it('ticking Under 18s: also include physios saves it, keeping the roles', async () => {
      await openClub('options', { wellbeing_flag_routes: { adult_roles: ['physios', 'manager'] } });
      await flip('Under 18s: also include physios', true);
      await settle();
      expect(saved()).toEqual([{ p_adult_roles: ['physios', 'manager'], p_committee_member: null, p_include_under_18: true }]);
    });

    it('the switch just says also include physios, whatever is chosen for adults (Matt, 8 December 2026)', async () => {
      await openClub('options', { wellbeing_flag_routes: { adult_roles: ['cso', 'head_coach', 'admins'] } });
      expect(switchDisabled('Under 18s: also include physios')).toBe(false);
      expect(screen.getByText('Under 18s’ flags always go to the Child Safety Officer.')).toBeTruthy();
      expect(screen.queryByText(/Now:/)).toBeNull();
      expect(screen.getByText('The Child Safety Officer, their team’s head coach and admins with a check.')).toBeTruthy();
    });

    it('a failed save puts the choice back and doesn’t say it saved', async () => {
      await openClub('options', {}, { admin_set_wellbeing_flags: 'Only admins can change club settings' });
      await fireEvent.press(chip('Child Safety Officer'));
      await settle();
      expect(screen.getByText('Only admins can change club settings')).toBeTruthy();
      expect(screen.queryByText(/^Saved\./)).toBeNull();
      expect(chosen('Their physios')).toBe(true);
      expect(chosen('Child Safety Officer')).toBe(false);
    });

    it('is hidden while Daily check-ins are off', async () => {
      setSavedClub({ features: { checkIns: false } });
      await openClub('options');
      expect(screen.queryByText('Wellbeing flags')).toBeNull();
      expect(screen.queryByLabelText('Under 18s: also include physios')).toBeNull();
    });
  });

  it('shows a failed physio setting, puts it back and doesn’t say it saved', async () => {
    await openClub('options', {}, { admin_set_physios_get_club_messages: 'Not allowed' });
    await flip('Physios get club messages', true);
    await settle();
    expect(screen.getByText('Not allowed')).toBeTruthy();
    expect(screen.queryByText(/^Saved\./)).toBeNull();
    expect(isOn('Physios get club messages')).toBe(false);
  });
  it('shows the club’s time zone, Perth unless changed', async () => {
    await openClub('options');
    expect(screen.getByText('Time zone')).toBeTruthy();
    expect(screen.getByText('Perth')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Perth', selected: true })).toBeTruthy();
    expect(screen.getByText(/^Perth \(Western Australia\)\. Today there is /)).toBeTruthy();
  });

  it('starts from the zone the club saved', async () => {
    setSavedClub({ timezone: 'Australia/Hobart' });
    await openClub('options');
    expect(screen.getByRole('button', { name: 'Hobart', selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Perth', selected: false })).toBeTruthy();
  });

  it('keeps a zone saved some other way on the list', async () => {
    setSavedClub({ timezone: 'Pacific/Fiji' });
    await openClub('options');
    expect(screen.getByRole('button', { name: 'Pacific/Fiji', selected: true })).toBeTruthy();
  });

  it('doesn’t save the time zone when the one already chosen is picked', async () => {
    await openClub('options');
    await fireEvent.press(screen.getByRole('button', { name: 'Perth' }));
    await settle();
    expect(rpcNames()).not.toContain('admin_set_club_timezone');
  });

  it('saves the month the season starts the moment it’s picked', async () => {
    await openClub('options');
    expect(screen.getByRole('button', { name: 'May', selected: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'May' }));
    await fireEvent.press(screen.getByRole('button', { name: 'September' }));
    await settle();
    expect(callsTo('admin_set_season_start_month')).toEqual([{ p_month: 9 }]);
    expect(savedProfile()).toEqual([]);
    expect(screen.getByRole('button', { name: 'September', selected: true })).toBeTruthy();
  });

  it('has no month picked until an admin chooses one, and then May can be chosen', async () => {
    await openClub('options', { club_season_start_chosen: false });
    expect(screen.queryByRole('button', { name: 'May', selected: true })).toBeNull();
    expect(screen.getByText('Not chosen yet. Reports use May until you choose.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'May' }));
    await settle();
    expect(callsTo('admin_set_season_start_month')).toEqual([{ p_month: 5 }]);
    expect(screen.getByRole('button', { name: 'May', selected: true })).toBeTruthy();
    expect(screen.queryByText(/Not chosen yet/)).toBeNull();
  });

  it('puts the saved month back when a new one is refused', async () => {
    await openClub('options', {}, { admin_set_season_start_month: 'Choose the month the season starts' });
    await fireEvent.press(screen.getByRole('button', { name: 'June' }));
    await settle();
    expect(screen.getByText('Choose the month the season starts')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'May', selected: true })).toBeTruthy();
  });

  it('saves a new time zone the moment it’s picked, on its own', async () => {
    await openClub('options');
    clubReload.mockClear();
    await fireEvent.press(screen.getByRole('button', { name: 'Sydney' }));
    expect(screen.getByText(/^Sydney \(New South Wales and the ACT\)\. Today there is /)).toBeTruthy();
    await settle();
    expect(callsTo('admin_set_club_timezone')).toEqual([{ p_timezone: 'Australia/Sydney' }]);
    expect(savedProfile()).toEqual([]);
    expect(clubReload).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Saved. Members see the changes next time they open the app.')).toBeTruthy();
  });

  it('shows a refused time zone, puts the saved one back and doesn’t say it saved', async () => {
    await openClub('options', {}, { admin_set_club_timezone: 'Choose a time zone from the list' });
    await fireEvent.press(screen.getByRole('button', { name: 'Adelaide' }));
    await settle();
    expect(screen.getByText('Choose a time zone from the list')).toBeTruthy();
    expect(screen.queryByText(/^Saved\./)).toBeNull();
    expect(screen.getByRole('button', { name: 'Perth', selected: true })).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Record keeping

describe('Record keeping', () => {
  it('holds the keep periods and the removal switch', async () => {
    await openClub('records');
    expect(screen.getByText(/^How long the club keeps members’ records/)).toBeTruthy();
    expect(screen.getByLabelText('Remove old records')).toBeTruthy();
    expect(screen.getByText('Save keep periods')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Team pilot: a feature on for pilot teams only (Matt, 2026-11-16)

const group = (id: string, name: string, kind: 'squad' | 'team', squad_id: string | null, sort_order: number) => ({
  id,
  name,
  kind,
  squad_id,
  sort_order,
  season: 2026,
  archived: false,
  selections_completed_at: null,
});
const TEAMS = {
  teams: [
    group('sq-20', '20 & Under', 'squad', null, 1),
    group('t-20a', '20 & Under A', 'team', 'sq-20', 2),
    group('sq-open', 'Open', 'squad', null, 3),
  ],
};
const audience = (feature: string) => within(screen.getByLabelText(`Who sees ${feature}`));
const audienceIs = (feature: string, label: string) => {
  let node: ReturnType<typeof screen.getByText> | null = audience(feature).getByText(label);
  while (node && node.props.accessibilityState === undefined) node = node.parent;
  return node?.props.accessibilityState?.selected === true;
};
async function choose(feature: string, label: string) {
  await fireEvent.press(audience(feature).getByText(label));
  await settle();
}
async function pickGroup(label: string) {
  await fireEvent.press(choice(label));
  await settle();
}
const savedPilot = () => callsTo('admin_set_pilot');

describe('Team pilot', () => {
  it('starts every feature that’s on as shown to everyone, and offers no choice for one that’s off', async () => {
    setSavedClub({ features: { awards: false } });
    await openClub('features', {}, {}, TEAMS);
    expect(audienceIs('Injuries', 'Everyone')).toBe(true);
    expect(audienceIs('Injuries', 'Pilot teams only')).toBe(false);
    expect(screen.queryByLabelText('Who sees Awards')).toBeNull();
    expect(screen.queryByLabelText('Who sees Season KPIs')).toBeNull();
    expect(callsTo('admin_pilot_settings')).toHaveLength(1);
  });

  it('lists squads before their teams, marked as squad or team', async () => {
    await openClub('features', {}, {}, TEAMS);
    const labels = ['20 & Under (squad)', '20 & Under A (team)', 'Open (squad)'];
    for (const label of labels) expect(screen.getByText(label)).toBeTruthy();
    const all = screen.getAllByText(/\((squad|team)\)$/).map((n) => n.props.children);
    expect(all).toEqual(labels);
  });

  it('saves the pilot-only features and pilot teams after the club settings, leaving the on and off switches alone', async () => {
    await openClub('features', {}, {}, TEAMS);
    await choose('Injuries', 'Pilot teams only');
    await choose('Surveys', 'Pilot teams only');
    await pickGroup('20 & Under (squad)');
    // The pilot saves on its own: the switches aren't sent again.
    expect(savedProfile()).toEqual([]);
    expect(savedPilot()).toEqual([
      { p_features: ['injuries'], p_team_ids: [] },
      { p_features: ['injuries', 'surveys'], p_team_ids: [] },
      { p_features: ['injuries', 'surveys'], p_team_ids: ['sq-20'] },
    ]);
    expect(screen.getByText(/^Saved\./)).toBeTruthy();
  });

  it('shows the saved pilot and keeps it when saved again', async () => {
    await openClub(
      'features',
      { admin_pilot_settings: [{ pilot_features: ['messages'], pilot_team_ids: ['t-20a'] }] },
      {},
      TEAMS,
    );
    expect(audienceIs('Messages', 'Pilot teams only')).toBe(true);
    expect(audienceIs('Calendar', 'Everyone')).toBe(true);
    expect(isSelected('20 & Under A (team)')).toBe(true);
    expect(isSelected('20 & Under (squad)')).toBe(false);
    await pickGroup('Open (squad)');
    await pickGroup('Open (squad)');
    expect(savedPilot().at(-1)).toEqual({ p_features: ['messages'], p_team_ids: ['t-20a'] });
  });

  it('puts a feature back to everyone and takes a team out of the pilot', async () => {
    await openClub(
      'features',
      { admin_pilot_settings: [{ pilot_features: ['messages', 'injuries'], pilot_team_ids: ['t-20a', 'sq-open'] }] },
      {},
      TEAMS,
    );
    await choose('Messages', 'Everyone');
    await pickGroup('Open (squad)');
    expect(savedPilot().at(-1)).toEqual({ p_features: ['injuries'], p_team_ids: ['t-20a'] });
  });

  it('drops a pilot-only feature that is switched off, since off is off for everyone', async () => {
    await openClub(
      'features',
      { admin_pilot_settings: [{ pilot_features: ['injuries'], pilot_team_ids: ['t-20a'] }] },
      {},
      TEAMS,
    );
    await flip('Injuries', false);
    expect(screen.queryByLabelText('Who sees Injuries')).toBeNull();
    await settle();
    expect(savedProfile()[0].p_features).toEqual({ injuries: false });
    expect(savedPilot()).toEqual([{ p_features: [], p_team_ids: ['t-20a'] }]);
    const names = rpcNames();
    expect(names.indexOf('admin_update_club_profile')).toBeLessThan(names.indexOf('admin_set_pilot'));
  });

  it('says who sees pilot features, and warns when no squad or team is in the pilot', async () => {
    await openClub('features', {}, {}, TEAMS);
    expect(screen.queryByText(/Features for pilot teams only show/)).toBeNull();
    await choose('Attendance', 'Pilot teams only');
    expect(screen.getByText(/No squads or teams are in the pilot yet/)).toBeTruthy();
    await pickGroup('20 & Under A (team)');
    expect(screen.queryByText(/No squads or teams are in the pilot yet/)).toBeNull();
    expect(screen.getByText(/parents of their athletes, admins and committee/)).toBeTruthy();
  });

  it('asks for squads or teams first when the club has none', async () => {
    await openClub('features');
    expect(screen.getByText('Add squads or teams first: in the Club tab, under People.')).toBeTruthy();
  });

  it('shows a refused pilot save, saves nothing after it and doesn’t say it saved', async () => {
    await openClub('features', {}, { admin_set_pilot: 'A squad or team in the pilot no longer exists' }, TEAMS);
    await choose('Injuries', 'Pilot teams only');
    expect(screen.getByText('A squad or team in the pilot no longer exists')).toBeTruthy();
    expect(screen.queryByText(/^Saved\./)).toBeNull();
    // Back as saved.
    expect(audienceIs('Injuries', 'Everyone')).toBe(true);
  });

  it('starts with no pilot when the pilot can’t be read', async () => {
    await openClub('features', {}, { admin_pilot_settings: 'Only admins can see the pilot settings' }, TEAMS);
    expect(audienceIs('Injuries', 'Everyone')).toBe(true);
    await choose('Injuries', 'Pilot teams only');
    expect(savedPilot()).toEqual([{ p_features: ['injuries'], p_team_ids: [] }]);
  });
});

// ---------------------------------------------------------------------------
// The logo

describe('the club logo', () => {
  const upload = jest.fn();

  function useStorage() {
    upload.mockReset();
    upload.mockResolvedValue({ error: null });
    (supabase.storage.from as jest.Mock).mockImplementation(() => ({
      upload,
      getPublicUrl: () => ({ data: { publicUrl: 'https://example.test/logo.png' } }),
    }));
  }

  async function choose(asset: Record<string, unknown> | null) {
    pickDocument.mockResolvedValue(
      asset ? { canceled: false, assets: [{ uri: 'file:///logo', name: 'logo', ...asset }] } : { canceled: true, assets: null },
    );
    await fireEvent.press(screen.getByText('Choose logo'));
    await settle();
  }

  it('offers only PNG and JPEG images', async () => {
    await openClub('brand');
    useStorage();
    await choose(null);
    expect(pickDocument).toHaveBeenCalledWith({
      type: ['image/png', 'image/jpeg'],
      copyToCacheDirectory: true,
    });
    expect(upload).not.toHaveBeenCalled();
  });

  it('uploads a PNG to the club’s branding files and saves its path with the settings', async () => {
    await openClub('brand');
    useStorage();
    await choose({ mimeType: 'image/png', size: 1000 });
    expect(supabase.storage.from).toHaveBeenCalledWith('club-branding');
    const path = `logo-${TODAY.getTime()}.png`;
    expect(upload).toHaveBeenCalledWith(path, expect.any(ArrayBuffer), {
      contentType: 'image/png',
      upsert: false,
    });
    expect(screen.getByText('Use the FirstPass mark')).toBeTruthy();
    await save();
    expect(savedProfile()[0].p_logo_path).toBe(path);
  });

  it('names a JPEG .jpg', async () => {
    await openClub('brand');
    useStorage();
    await choose({ mimeType: 'image/jpeg', size: 1000 });
    expect(upload.mock.calls[0][0]).toBe(`logo-${TODAY.getTime()}.jpg`);
  });

  it('refuses an image over 2 MB without uploading it', async () => {
    await openClub('brand');
    useStorage();
    await choose({ mimeType: 'image/png', size: 2 * 1024 * 1024 + 1 });
    expect(screen.getByText('That image is over 2 MB. Try a smaller PNG.')).toBeTruthy();
    expect(upload).not.toHaveBeenCalled();
  });

  it('takes an image of exactly 2 MB', async () => {
    await openClub('brand');
    useStorage();
    await choose({ mimeType: 'image/png', size: 2 * 1024 * 1024 });
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it.each([['image/gif'], [undefined]])('refuses a file of type %p', async (mimeType) => {
    await openClub('brand');
    useStorage();
    await choose({ mimeType, size: 1000 });
    expect(
      screen.getByText('Choose a PNG or JPEG image. A square PNG with a see-through background works best.'),
    ).toBeTruthy();
    expect(upload).not.toHaveBeenCalled();
  });

  it('says why an upload failed and keeps the old logo', async () => {
    setSavedClub({ logo_path: 'logo-old.png' });
    await openClub('brand');
    useStorage();
    upload.mockResolvedValue({ error: { message: 'Bucket full' } });
    await choose({ mimeType: 'image/png', size: 1000 });
    expect(screen.getByText('The logo didn’t upload: Bucket full')).toBeTruthy();
    await save();
    expect(savedProfile()[0].p_logo_path).toBe('logo-old.png');
  });

  it('goes back to the FirstPass mark, saving no logo', async () => {
    setSavedClub({ logo_path: 'logo-old.png' });
    await openClub('brand');
    await fireEvent.press(screen.getByText('Use the FirstPass mark'));
    expect(screen.queryByText('Use the FirstPass mark')).toBeNull();
    await save();
    expect(savedProfile()[0].p_logo_path).toBe('');
  });
});

// ---------------------------------------------------------------------------
// Keeping records

async function openRetention(rpcs: Record<string, unknown> = {}, rpcErrors: Record<string, string> = {}) {
  await openScreen('admin', { retention: RecordRetention }, '/retention', {}, {
    rpcs: { ...RETENTION_RPCS, ...rpcs },
    rpcErrors,
  });
  await openSettingRows();
}

/** The chip `choice` under the period labelled `period`. */
function chip(period: string, choice: string) {
  return within(screen.getByLabelText(`How long to keep: ${period}`)).getByText(choice);
}

function chosen(period: string, choice: string) {
  let node: ReturnType<typeof chip> | null = chip(period, choice);
  while (node && node.props.accessibilityState === undefined) node = node.parent;
  return node?.props.accessibilityState?.selected === true;
}

async function saveKeepPeriods() {
  await fireEvent.press(screen.getByText('Save keep periods'));
  await settle();
}

describe('Keeping records', () => {
  it('groups the periods by who they’re about, each on a row with its choices closed', async () => {
    await openScreen('admin', { retention: RecordRetention }, '/retention', {}, { rpcs: RETENTION_RPCS });
    const rows = (about: string) =>
      within(screen.getByTestId(`keep-${about}`))
        .getAllByRole('button')
        .map((b) => b.props.accessibilityLabel as string);
    expect(rows('children')).toEqual([
      'Message text involving a child, 7 years',
      'Who viewed a child’s records, 7 years',
    ]);
    expect(rows('athletes')).toContain('Attendance, 1 year');
    expect(rows('everyone')).toContain('Milestones, Keep for good');
    // All 20 kinds of record are listed, once each.
    expect(rows('children').length + rows('athletes').length + rows('everyone').length).toBe(20);
    expect(screen.queryByLabelText('How long to keep: Attendance')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Attendance, 1 year' }));
    expect(chosen('Attendance', '1 year')).toBe(true);
  });

  it('marks only the periods that differ from the recommended one, saying what that is', async () => {
    await openRetention({
      record_retention: { ...RETENTION, attendance_months: 60 },
      injury_documents_keep_days: 90,
      tours_play_ups_milestones_keep_months: { tours_months: 12, play_ups_months: 84, milestones_months: 60 },
    });
    expect(screen.getAllByText(/^Recommended: [^.]*$/)).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Attendance, 5 years. Recommended: 1 year' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Injury documents, 90 days. Recommended: 1 year' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Milestones, 5 years. Recommended: keep for good' })).toBeTruthy();
    // The mark goes as soon as the recommended period is chosen.
    await fireEvent.press(chip('Attendance', '1 year'));
    expect(screen.getByRole('button', { name: 'Attendance, 1 year' })).toBeTruthy();
  });

  it('says injuries of athletes who left follow the Cleared injuries period, not 12 months', async () => {
    await openRetention();
    await fireEvent.press(screen.getByText('What else stays, and what else goes'));
    expect(
      screen.getByText(/Injuries of athletes who have left follow Cleared injuries below, counted from\s+when they left\./),
    ).toBeTruthy();
    expect(screen.queryByText(/12 months after an athlete leaves/)).toBeNull();
    expect(screen.getByText(/for an athlete who has left, each of their injuries goes this long after they left/)).toBeTruthy();
  });

  it('shows the saved periods, the removal switch and who last changed them', async () => {
    await openRetention();
    expect(isOn('Remove old records')).toBe(false);
    expect(chosen('Daily check-ins', '1 year')).toBe(true);
    expect(chosen('Message text', '3 years')).toBe(true);
    expect(chosen('Message text involving a child', '7 years')).toBe(true);
    expect(chosen('Injury documents', '1 year')).toBe(true);
    expect(chosen('Medical and emergency details', '2 years')).toBe(true);
    expect(chosen('Cleared injuries', '7 years')).toBe(true);
    expect(chosen('Safeguarding records', '30 years')).toBe(true);
    expect(chosen('Awards and their results', '10 years')).toBe(true);
    expect(chosen('Selection assessments', '1 year')).toBe(true);
    expect(screen.getByText(/^Last changed by Sample admin, /)).toBeTruthy();
    // Nothing to save until something changes.
    expect(isDisabled('Save keep periods')).toBe(true);
  });

  it('starts on the recommended periods when the club has saved none of the newer ones', async () => {
    await openRetention({
      record_retention: { ...RETENTION, updated_at: null, updated_by_name: null },
      child_messages_keep_months: null,
      injury_documents_keep_days: null,
      survey_retention: null,
      more_record_retention: null,
      medical_keep_months: null,
      assessment_keep_months: null,
      tours_play_ups_milestones_keep_months: null,
    });
    expect(chosen('Selection assessments', '1 year')).toBe(true);
    expect(chosen('Tours', '1 year')).toBe(true);
    expect(chosen('Playing up', '7 years')).toBe(true);
    expect(chosen('Milestones', 'Keep for good')).toBe(true);
    expect(chosen('Message text involving a child', '7 years')).toBe(true);
    expect(chosen('Medical and emergency details', '2 years')).toBe(true);
    expect(chosen('Injury documents', '1 year')).toBe(true);
    expect(chosen('Surveys from the committee and admins', '3 years')).toBe(true);
    expect(chosen('Squad and team surveys shared with admins or the committee', '2 years')).toBe(true);
    expect(chosen('Squad and team polls kept in the team', '6 months')).toBe(true);
    expect(chosen('Cleared injuries', '7 years')).toBe(true);
    expect(chosen('Safeguarding records', '30 years')).toBe(true);
    expect(chosen('Who voted for whom in awards', '1 year')).toBe(true);
    expect(chosen('Awards and their results', '10 years')).toBe(true);
    expect(screen.queryByText(/^Last changed by/)).toBeNull();
  });

  it('shows nothing when the database returns no keep periods', async () => {
    await openRetention({ record_retention: null });
    expect(screen.queryByText(/^How long the club keeps members’ records/)).toBeNull();
    expect(screen.queryByText('Save keep periods')).toBeNull();
  });

  it('offers only the choices for each period', async () => {
    await openRetention();
    for (const choice of ['3 months', '6 months', '1 year', '2 years']) {
      expect(chip('Daily check-ins', choice)).toBeTruthy();
    }
    for (const choice of ['90 days', '1 year', '3 years']) expect(chip('Injury documents', choice)).toBeTruthy();
    for (const choice of ['2 years', '3 years', '5 years', '7 years']) {
      expect(chip('Medical and emergency details', choice)).toBeTruthy();
    }
    expect(screen.getByText(/when nobody has done their yearly check for this long/)).toBeTruthy();
    for (const choice of ['3 years', '5 years', '10 years', '20 years', 'Keep for good']) {
      expect(chip('Awards and their results', choice)).toBeTruthy();
    }
  });

  it('keeps tours a year, playing up 7 years and milestones for good, and saves them last', async () => {
    await openRetention();
    expect(chosen('Tours', '1 year')).toBe(true);
    expect(chosen('Playing up', '7 years')).toBe(true);
    expect(chosen('Milestones', 'Keep for good')).toBe(true);
    for (const choice of ['1 year', '2 years', '3 years', '5 years', 'Keep for good']) expect(chip('Tours', choice)).toBeTruthy();
    for (const choice of ['3 years', '5 years', '7 years', '10 years', 'Keep for good']) {
      expect(chip('Playing up', choice)).toBeTruthy();
    }
    for (const choice of ['5 years', '10 years', '20 years', 'Keep for good']) expect(chip('Milestones', choice)).toBeTruthy();
    expect(screen.getByText(/A tour stays while a concern names anyone on it/)).toBeTruthy();
    expect(screen.getByText(/The Playing up report reads these/)).toBeTruthy();
    await fireEvent.press(chip('Tours', 'Keep for good'));
    await fireEvent.press(chip('Playing up', '10 years'));
    await fireEvent.press(chip('Milestones', '20 years'));
    await saveKeepPeriods();
    expect(callsTo('admin_set_tours_play_ups_milestones_keep_months')).toEqual([
      { p_tours_months: 0, p_play_ups_months: 120, p_milestones_months: 240 },
    ]);
    const names = rpcNames();
    expect(names.indexOf('admin_set_assessment_keep_months')).toBeLessThan(
      names.indexOf('admin_set_tours_play_ups_milestones_keep_months'),
    );
    expect(screen.getByText('Saved.')).toBeTruthy();
  });

  it('doesn’t save tours, playing up or milestones when an earlier period is refused', async () => {
    await openRetention({}, { admin_set_assessment_keep_months: 'Assessments refused' });
    await fireEvent.press(chip('Tours', '2 years'));
    await saveKeepPeriods();
    expect(screen.getByText('Assessments refused')).toBeTruthy();
    expect(callsTo('admin_set_tours_play_ups_milestones_keep_months')).toEqual([]);
  });

  it('offers attendance for 10 or 15 years and safeguarding for 45 years or for good', async () => {
    await openRetention();
    for (const choice of ['1 year', '5 years', '10 years', '15 years']) expect(chip('Attendance', choice)).toBeTruthy();
    for (const choice of ['7 years', '30 years', '45 years', 'Keep for good']) {
      expect(chip('Safeguarding records', choice)).toBeTruthy();
    }
    expect(screen.getByText(/at least 45 years/)).toBeTruthy();
    await fireEvent.press(screen.getByText('What else stays, and what else goes'));
    expect(screen.getByText(/While a concern names a member nothing about them is removed/)).toBeTruthy();
    await fireEvent.press(chip('Attendance', '15 years'));
    await fireEvent.press(chip('Safeguarding records', 'Keep for good'));
    await saveKeepPeriods();
    expect(callsTo('admin_set_record_retention_all')[0].p_attendance_months).toBe(180);
    expect(callsTo('admin_set_more_record_retention')[0].p_safeguarding_months).toBe(0);
  });

  it('saves the removal switch and every period across the three settings, in order', async () => {
    await openRetention();
    await flip('Remove old records', true);
    await fireEvent.press(chip('Daily check-ins', '3 months'));
    await fireEvent.press(chip('Message text involving a child', '15 years'));
    await fireEvent.press(chip('Injury documents', '90 days'));
    await fireEvent.press(chip('Squad and team polls kept in the team', '1 year'));
    await fireEvent.press(chip('Awards and their results', 'Keep for good'));
    await fireEvent.press(chip('Medical and emergency details', '5 years'));
    expect(isDisabled('Save keep periods')).toBe(false);
    await saveKeepPeriods();
    expect(callsTo('admin_set_record_retention_all')).toEqual([
      {
        p_enabled: true,
        p_check_ins_months: 3,
        p_goals_months: 12,
        p_messages_months: 36,
        p_child_messages_months: 180,
        p_attendance_months: 12,
        p_certificates_months: 12,
        p_access_log_months: 84,
        p_injury_documents_days: 90,
      },
    ]);
    expect(callsTo('admin_set_survey_retention')).toEqual([
      { p_surveys_months: 36, p_shared_surveys_months: 24, p_team_polls_months: 12 },
    ]);
    expect(callsTo('admin_set_more_record_retention')).toEqual([
      { p_injuries_months: 84, p_safeguarding_months: 360, p_award_votes_months: 12, p_awards_months: 0 },
    ]);
    const names = rpcNames();
    expect(names.indexOf('admin_set_record_retention_all')).toBeLessThan(names.indexOf('admin_set_survey_retention'));
    expect(names.indexOf('admin_set_survey_retention')).toBeLessThan(names.indexOf('admin_set_more_record_retention'));
    expect(callsTo('admin_set_medical_keep_months')).toEqual([{ p_months: 60 }]);
    expect(names.indexOf('admin_set_more_record_retention')).toBeLessThan(names.indexOf('admin_set_medical_keep_months'));
    expect(callsTo('admin_set_assessment_keep_months')).toEqual([{ p_months: 12 }]);
    expect(names.indexOf('admin_set_medical_keep_months')).toBeLessThan(
      names.indexOf('admin_set_assessment_keep_months'),
    );
    expect(screen.getByText('Saved.')).toBeTruthy();
  });

  it('keeps a period the club saved before it stopped being offered, so saving never shortens it', async () => {
    await openRetention({ record_retention: { ...RETENTION, attendance_months: 84 } });
    expect(chosen('Attendance', '7 years')).toBe(true);
    await flip('Remove old records', true);
    await saveKeepPeriods();
    expect(callsTo('admin_set_record_retention_all')[0].p_attendance_months).toBe(84);
  });

  it('lists an old saved awards period before Keep for good', async () => {
    await openRetention({ more_record_retention: { ...MORE, awards_months: 180 } });
    const labels = within(screen.getByLabelText('How long to keep: Awards and their results'))
      .getAllByText(/years|Keep for good/)
      .map((t) => t.props.children as string);
    expect(labels).toEqual(['3 years', '5 years', '10 years', '15 years', '20 years', 'Keep for good']);
    expect(chosen('Awards and their results', '15 years')).toBe(true);
  });

  it('stops at the first refusal and shows it', async () => {
    await openRetention({}, {
      admin_set_record_retention_all: 'Messages involving a child must be kept at least as long as other messages',
    });
    await fireEvent.press(chip('Message text', '7 years'));
    await saveKeepPeriods();
    expect(
      screen.getByText('Messages involving a child must be kept at least as long as other messages'),
    ).toBeTruthy();
    expect(callsTo('admin_set_survey_retention')).toEqual([]);
    expect(callsTo('admin_set_more_record_retention')).toEqual([]);
    expect(callsTo('admin_set_medical_keep_months')).toEqual([]);
    expect(screen.queryByText('Saved.')).toBeNull();
  });

  it('doesn’t save the later periods when the survey periods are refused', async () => {
    await openRetention({}, { admin_set_survey_retention: 'Survey periods refused' });
    await flip('Remove old records', true);
    await saveKeepPeriods();
    expect(screen.getByText('Survey periods refused')).toBeTruthy();
    expect(callsTo('admin_set_more_record_retention')).toEqual([]);
  });

  it('shows a refusal of the later periods', async () => {
    await openRetention({}, {
      admin_set_more_record_retention: 'Awards must be kept at least as long as who voted for whom',
    });
    await fireEvent.press(chip('Awards and their results', '3 years'));
    await fireEvent.press(chip('Who voted for whom in awards', '5 years'));
    await saveKeepPeriods();
    expect(screen.getByText('Awards must be kept at least as long as who voted for whom')).toBeTruthy();
    expect(callsTo('admin_set_medical_keep_months')).toEqual([]);
    expect(screen.queryByText('Saved.')).toBeNull();
  });

  it('shows a refusal of the medical details period', async () => {
    await openRetention({}, {
      admin_set_medical_keep_months: 'Medical details can be kept 2, 3, 5 or 7 years without their yearly check',
    });
    await fireEvent.press(chip('Medical and emergency details', '3 years'));
    await saveKeepPeriods();
    expect(screen.getByText('Medical details can be kept 2, 3, 5 or 7 years without their yearly check')).toBeTruthy();
    expect(screen.queryByText('Saved.')).toBeNull();
  });

  it('offers selection assessments for 1 to 7 years from the end of the round, and saves the choice', async () => {
    await openRetention();
    for (const choice of ['1 year', '2 years', '3 years', '5 years', '7 years']) {
      expect(chip('Selection assessments', choice)).toBeTruthy();
    }
    expect(screen.getByText(/from the day the round ends, or the day it was closed if that was later/)).toBeTruthy();
    expect(screen.getByText(/A round stays while a concern names anyone assessed in it/)).toBeTruthy();
    await fireEvent.press(chip('Selection assessments', '3 years'));
    await saveKeepPeriods();
    expect(callsTo('admin_set_assessment_keep_months')).toEqual([{ p_months: 36 }]);
    expect(screen.getByText('Saved.')).toBeTruthy();
  });

  it('shows a refusal of the selection assessments period, after saving the others', async () => {
    await openRetention({}, {
      admin_set_assessment_keep_months: 'Selection assessments can be kept 1, 2, 3, 5 or 7 years after the round ends',
    });
    await fireEvent.press(chip('Selection assessments', '2 years'));
    await saveKeepPeriods();
    expect(
      screen.getByText('Selection assessments can be kept 1, 2, 3, 5 or 7 years after the round ends'),
    ).toBeTruthy();
    expect(callsTo('admin_set_medical_keep_months')).toHaveLength(1);
    expect(screen.queryByText('Saved.')).toBeNull();
  });

  it('doesn’t save the selection assessments period when the medical period is refused', async () => {
    await openRetention({}, { admin_set_medical_keep_months: 'Medical period refused' });
    await fireEvent.press(chip('Selection assessments', '2 years'));
    await saveKeepPeriods();
    expect(callsTo('admin_set_assessment_keep_months')).toEqual([]);
  });

  it('loads the periods again after saving and shows what the database holds', async () => {
    await openRetention();
    rpc().mockClear();
    await flip('Remove old records', true);
    await saveKeepPeriods();
    expect(callsTo('record_retention')).toHaveLength(1);
    // This fake database still says off: the screen shows what was stored, not the draft.
    expect(isOn('Remove old records')).toBe(false);
    expect(isDisabled('Save keep periods')).toBe(true);
  });
});

describe('Keeping records: the nightly removal', () => {
  const RUN = {
    last_run_at: '2026-10-22T18:17:00Z',
    last_ok_at: '2026-10-22T18:17:00Z',
    failed_step: null,
    overdue: false,
  };

  it('shows when it last ran', async () => {
    await openRetention({ removal_run_status: RUN });
    expect(callsTo('removal_run_status')).toHaveLength(1);
    expect(screen.getByText(/^Last run .+\.$/)).toBeTruthy();
    expect(screen.queryByText(/Ask FirstPass/)).toBeNull();
  });

  it('says it hasn’t run yet', async () => {
    await openRetention({ removal_run_status: { ...RUN, last_run_at: null, last_ok_at: null } });
    expect(screen.getByText('The nightly removal hasn’t run yet.')).toBeTruthy();
  });

  it('says where the last run stopped, and that the next one carries on', async () => {
    await openRetention({
      removal_run_status: { ...RUN, last_run_at: '2026-10-23T18:17:00Z', failed_step: 'removing documents' },
    });
    expect(screen.getByText(/^The last run, .+, stopped while removing documents\. The next run carries on from there\.$/)).toBeTruthy();
    expect(screen.queryByText(/Ask FirstPass/)).toBeNull();
  });

  it('warns when it is overdue, since the last time it finished', async () => {
    await openRetention({ removal_run_status: { ...RUN, overdue: true } });
    expect(screen.getByText(/^Old records haven’t been removed since .+\. Ask FirstPass to check the nightly removal\.$/)).toBeTruthy();
  });

  it('warns when it is overdue and has never finished, with where it stopped', async () => {
    await openRetention({
      removal_run_status: { last_run_at: '2026-10-21T18:17:00Z', last_ok_at: null, failed_step: 'removing old records', overdue: true },
    });
    expect(
      screen.getByText(/^Old records haven’t been removed yet\. The last run, .+, stopped while removing old records\. Ask FirstPass to check the nightly removal\.$/),
    ).toBeTruthy();
  });

  it('shows no line when the status can’t be read', async () => {
    await openRetention({ removal_run_status: null });
    expect(screen.getByText(/^How long the club keeps members’ records/)).toBeTruthy();
    expect(screen.queryByText(/^Last run|nightly removal|haven’t been removed/)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Club setup > Chat groups (Matt, 1 December 2026: "move Chat Groups toggle
// on/off and reactions into the Chat Groups admin item"): the Chat groups
// switch, its pilot choice and the reaction settings sit beside the groups,
// and each change saves at once. Club features links there instead.

describe('Chat groups settings', () => {
  it('Club features has no Chat groups or reaction switches, only a row that opens Chat groups', async () => {
    setSavedClub({ features: { chatGroups: true, chatReactions: true } });
    await openClub('features');
    expect(screen.queryByLabelText('Chat groups')).toBeNull();
    expect(screen.queryByLabelText('Reactions')).toBeNull();
    expect(screen.queryByLabelText('Who sees Chat groups')).toBeNull();
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Chat groups, On, with reactions' }));
    expect(push).toHaveBeenCalledWith('/admin/chat-groups');
    push.mockRestore();
  });

  it('Club features says Chat groups is off, and drops the row while Messages is off', async () => {
    await openClub('features');
    expect(screen.getByRole('button', { name: 'Chat groups, Off' })).toBeTruthy();
    await flip('Messages', false);
    expect(screen.queryByText('Chat groups')).toBeNull();
  });

  it('switching another feature on Club features keeps the chat switches as saved', async () => {
    const chat = { chatGroups: true, chatReactions: true, chatReactionsUnder18: true };
    setSavedClub({ features: chat });
    await openClub('features');
    await flip('Injuries', false);
    await settle();
    expect(lastFeatures()).toEqual({ ...chat, injuries: false });
  });

  it('shows only the Chat groups switch while it’s off, with no groups', async () => {
    await openClub('chats', { admin_chat_groups: [] });
    expect(isOn('Chat groups')).toBe(false);
    expect(screen.queryByText('New group')).toBeNull();
    expect(screen.queryByLabelText('Reactions')).toBeNull();
    expect(screen.queryByLabelText('Who sees Chat groups')).toBeNull();
  });

  it('turning Chat groups on saves it and shows the groups, who sees them and reactions', async () => {
    await openClub('chats', { admin_chat_groups: [] });
    await flip('Chat groups', true);
    await settle();
    expect(lastFeatures()).toEqual({ chatGroups: true });
    expect(screen.getByText('New group')).toBeTruthy();
    expect(screen.getByText('No groups set up yet.')).toBeTruthy();
    expect(audienceIs('Chat groups', 'Everyone')).toBe(true);
    expect(isOn('Reactions')).toBe(false);
  });

  it('keeps every other feature as saved when Chat groups changes', async () => {
    setSavedClub({ features: { calendar: false, kpis: true, chatGroups: true } });
    await openClub('chats');
    await flip('Chat groups', false);
    await settle();
    expect(lastFeatures()).toEqual({ calendar: false, kpis: true });
  });

  it('puts Chat groups on pilot teams only, keeping the rest of the pilot', async () => {
    setSavedClub({ features: { chatGroups: true } });
    await openClub('chats', {
      admin_pilot_settings: [{ pilot_features: ['injuries'], pilot_team_ids: ['t-20a'] }],
    });
    await choose('Chat groups', 'Pilot teams only');
    expect(savedProfile()).toEqual([]);
    expect(savedPilot()).toEqual([{ p_features: ['injuries', 'chatGroups'], p_team_ids: ['t-20a'] }]);
    expect(screen.getByText('Choose the pilot squads and teams in Club features.')).toBeTruthy();
    await choose('Chat groups', 'Everyone');
    expect(savedPilot().at(-1)).toEqual({ p_features: ['injuries'], p_team_ids: ['t-20a'] });
  });

  it('saves two quick changes one after the other, the second with the first', async () => {
    await openClub('chats');
    await fireEvent(screen.getByLabelText('Chat groups'), 'valueChange', true);
    await fireEvent(screen.getByLabelText('Reactions'), 'valueChange', true);
    await settle();
    expect(savedProfile().map((p) => p.p_features)).toEqual([
      { chatGroups: true },
      { chatGroups: true, chatReactions: true },
    ]);
  });
});

// ---------------------------------------------------------------------------
// Reactions in chat groups (Matt, 1 December 2026): switches under Chat groups
// in Club setup, stored with the features but never pilot-only. Reactions
// start off; "Leave out groups with under 18s" starts on, so a group with a
// child in it has no reactions until an admin chooses otherwise.

describe('Reactions in chat groups', () => {
  it('shows the Reactions switch only while Chat groups is on, and starts it off', async () => {
    await openClub('chats');
    expect(screen.queryByText('Reactions')).toBeNull();
    await flip('Chat groups', true);
    expect(isOn('Reactions')).toBe(false);
    // The under-18 switch waits until reactions are on.
    expect(screen.queryByText('Leave out groups with under 18s')).toBeNull();
    await flip('Reactions', true);
    expect(isOn('Leave out groups with under 18s')).toBe(true);
    expect(screen.getByText(/Parents and guardians don’t count as under 18/)).toBeTruthy();
  });

  it('saves reactions on, still left out of groups with under 18s', async () => {
    setSavedClub({ features: { chatGroups: true } });
    await openClub('chats');
    await flip('Reactions', true);
    await settle();
    expect(savedProfile()).toHaveLength(1);
    expect(lastFeatures()).toEqual({ chatGroups: true, chatReactions: true });
  });

  it('saves reactions in groups with under 18s only when the admin turns leaving them out off', async () => {
    setSavedClub({ features: { chatGroups: true, chatReactions: true } });
    await openClub('chats');
    expect(isOn('Reactions')).toBe(true);
    await flip('Leave out groups with under 18s', false);
    await settle();
    expect(lastFeatures()).toEqual({
      chatGroups: true,
      chatReactions: true,
      chatReactionsUnder18: true,
    });
  });

  it('turning reactions off stores nothing for them', async () => {
    setSavedClub({ features: { chatGroups: true, chatReactions: true, chatReactionsUnder18: true } });
    await openClub('chats');
    expect(isOn('Leave out groups with under 18s')).toBe(false);
    await flip('Leave out groups with under 18s', true);
    await flip('Reactions', false);
    await settle();
    expect(lastFeatures()).toEqual({ chatGroups: true });
  });

  it('saves the club’s own reaction, such as a lightning bolt, as soon as it’s picked', async () => {
    setSavedClub({ features: { chatGroups: true, chatReactions: true } });
    await openClub('chats', { chat_club_reaction: null });
    expect(screen.getByText('Club reaction')).toBeTruthy();
    expect(isSelected('None')).toBe(true);
    // Picking the one already chosen saves nothing.
    await fireEvent.press(screen.getByText('None'));
    await settle();
    expect(callsTo('admin_set_chat_club_reaction')).toEqual([]);
    await fireEvent.press(screen.getByText('⚡'));
    await settle();
    expect(isSelected('⚡')).toBe(true);
    expect(callsTo('admin_set_chat_club_reaction')).toEqual([{ p_emoji: '⚡' }]);
    expect(savedProfile()).toEqual([]);
  });

  it('starts from the club’s saved reaction and can take it away', async () => {
    setSavedClub({ features: { chatGroups: true, chatReactions: true } });
    await openClub('chats', { chat_club_reaction: '🏆' });
    expect(isSelected('🏆')).toBe(true);
    await fireEvent.press(screen.getByText('None'));
    await settle();
    expect(callsTo('admin_set_chat_club_reaction')).toEqual([{ p_emoji: null }]);
  });

  it('shows the database’s refusal of a club reaction and keeps the one saved', async () => {
    setSavedClub({ features: { chatGroups: true, chatReactions: true } });
    await openClub('chats', { chat_club_reaction: null }, {
      admin_set_chat_club_reaction: 'Choose one of the club reactions',
    });
    await fireEvent.press(screen.getByText('⚡'));
    await settle();
    expect(screen.getByText('Choose one of the club reactions')).toBeTruthy();
    expect(isSelected('None')).toBe(true);
  });

  it('has files and photos off until an admin turns them on, saved on their own (MSG-17)', async () => {
    setSavedClub({ features: { chatGroups: true } });
    await openClub('chats', { chat_files_settings: [{ files_on: false, under_18: 'left_out' }] });
    expect(isOn('Files and photos')).toBe(false);
    expect(screen.queryByText('Groups with under 18s')).toBeNull();
    await flip('Files and photos', true);
    await settle();
    expect(callsTo('admin_set_chat_files')).toEqual([{ p_on: true, p_under_18: null }]);
    // Outside the club's features, so no other page's save can turn it off.
    expect(savedProfile()).toEqual([]);
    expect(screen.getByText('Groups with under 18s')).toBeTruthy();
    expect(isSelected('Leave out')).toBe(true);
    expect(screen.getByText(/No files or photos in any group with a member under 18/)).toBeTruthy();
  });

  it('lets the admin limit under 18s: adults send, or under 18s send too', async () => {
    setSavedClub({ features: { chatGroups: true } });
    await openClub('chats', { chat_files_settings: [{ files_on: true, under_18: 'left_out' }] });
    await fireEvent.press(screen.getByText('Adults send'));
    await settle();
    expect(isSelected('Adults send')).toBe(true);
    expect(screen.getByText(/members under 18 see them but can’t send any/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Under 18s send too'));
    await settle();
    expect(callsTo('admin_set_chat_files')).toEqual([
      { p_on: null, p_under_18: 'see_only' },
      { p_on: null, p_under_18: 'send' },
    ]);
    expect(screen.getByText(/Their parents see every one, and coaches can hide any/)).toBeTruthy();
  });

  it('shows the database’s refusal of a files setting and keeps the one saved', async () => {
    setSavedClub({ features: { chatGroups: true } });
    await openClub(
      'chats',
      { chat_files_settings: [{ files_on: true, under_18: 'left_out' }] },
      { admin_set_chat_files: 'Only admins can change club settings' },
    );
    await fireEvent.press(screen.getByText('Adults send'));
    await settle();
    expect(screen.getByText('Only admins can change club settings')).toBeTruthy();
    expect(isSelected('Leave out')).toBe(true);
  });

  it('has no files setting while chat groups are off', async () => {
    setSavedClub({ features: {} });
    await openClub('chats', { chat_files_settings: [{ files_on: true, under_18: 'send' }] });
    expect(screen.queryByLabelText('Files and photos')).toBeNull();
  });

  it('saving Club brand keeps both reaction switches as saved', async () => {
    const features = { chatGroups: true, chatReactions: true, chatReactionsUnder18: true };
    setSavedClub({ features });
    await openClub('brand');
    await save();
    expect(savedProfile()[0].p_features).toEqual(features);
  });

  it('changing squads in Club options keeps both reaction switches as saved', async () => {
    const features = { chatGroups: true, chatReactions: true, chatReactionsUnder18: true };
    setSavedClub({ features });
    await openClub('options');
    await flip('Members join a squad first', false);
    await settle();
    expect(savedProfile()[0].p_features).toEqual({ ...features, squads: false });
  });
});
