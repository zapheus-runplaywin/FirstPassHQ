/**
 * The report screens under src/app/admin/reports, for an admin (who can open
 * them is covered by the route tests). Section 10 of the user guide
 * ("Reports"): each report shows on screen with its totals, its filters
 * (period, squads and teams, season) change what it covers, and Export PDF
 * saves the same report, with the club's name, through the share sheet.
 *
 * Each export is read back with the PDF decoder in helpers/documents.ts, so
 * the tests check what the saved file actually holds.
 */
import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import * as Sharing from 'expo-sharing';

import AttendanceReportScreen from '@/app/admin/reports/attendance';
import AwardReportScreen from '@/app/admin/reports/award';
import AwardResultsScreen from '@/app/admin/reports/awards';
import ReportsScreen from '@/app/admin/reports/index';
import ConductReportScreen from '@/app/admin/reports/conduct';
import IntegrityReportScreen from '@/app/admin/reports/integrity';
import KpiReportScreen from '@/app/admin/reports/kpis';
import MedicalCheckReportScreen from '@/app/admin/reports/medical';
import PlayingUpReportScreen from '@/app/admin/reports/playing-up';
import SessionPlanReportScreen from '@/app/admin/reports/session-plans';
import Under18sReportScreen from '@/app/admin/reports/under-18s';
import WwccReportScreen from '@/app/admin/reports/wwcc';
import { ReportView } from '@/components/report-view';
import { formatDateString } from '@/lib/injuries';
import type { MedicalComplianceRow } from '@/lib/medical';
import { supabase } from '@/lib/supabase';
import type { Award, Team } from '@/lib/types';

import { readPdf } from './helpers/documents';
import {
  openScreen,
  personas,
  resetClub,
  setClubFeatures,
  settle,
  toneOf,
  type BackendOptions,
  type Persona,
  type QueryInfo,
} from './helpers/harness';
import { choice, isSelected, openSettingRows } from './helpers/settings-forms';
import { NO_CHECK, noon, person, team } from './helpers/report-fixtures';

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
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-file-system', () => {
  class MockFile {
    static written: { uri: string; bytes: Uint8Array }[] = [];
    uri: string;
    constructor(dir: string, name: string) {
      this.uri = `${dir}/${name}`;
    }
    write(bytes: Uint8Array) {
      MockFile.written.push({ uri: this.uri, bytes });
    }
  }
  return { File: MockFile, Paths: { cache: 'file:///cache' } };
});

const written = (jest.requireMock('expo-file-system') as { File: { written: { uri: string; bytes: Uint8Array }[] } }).File
  .written;

/** Every query the screen made, by table or RPC. */
let seen: QueryInfo[] = [];

beforeEach(() => {
  resetClub();
  written.length = 0;
  seen = [];
  (Sharing.shareAsync as jest.Mock).mockClear();
});

const day = (d: string) => formatDateString(d);

/** All the text on screen, one entry per text element, in order. */
function texts(): string[] {
  const out: string[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(walk);
    const el = node as { type: string; children: unknown[] | null };
    if (el.type === 'Text') {
      out.push((el.children ?? []).filter((c) => typeof c === 'string').join(''));
    }
    (el.children ?? []).forEach(walk);
  };
  walk(screen.toJSON());
  return out;
}

/** The figure on a stat's row. The ones at zero share one line instead of a row each. */
function stat(label: string) {
  const escaped = label.replace(/[()]/g, '\\$&');
  const row = screen.queryByLabelText(new RegExp(`^\\S+ ${escaped}(\\. Shows the list)?$`));
  if (row) return (row.props.accessibilityLabel as string).split(' ')[0];
  const zeros = texts().find((t) => t.startsWith('At zero: '));
  if (zeros?.slice('At zero: '.length, -1).split(', ').includes(label)) return '0';
  throw new Error(`No stat ${label}`);
}

/** Taps a figure, which opens the list behind it in place of the report. */
async function tapTile(label: string) {
  await fireEvent.press(screen.getByLabelText(new RegExp(`^\\S+ ${label.replace(/[()]/g, '\\$&')}\\. Shows the list$`)));
  await settle();
}

/** Back from an opened list to the figures. */
async function backToReport() {
  await fireEvent.press(screen.getByText(/^Back to /));
  await settle();
}

/** Taps Export PDF and reads back the file it shared. */
async function exportPdf() {
  await fireEvent.press(screen.getByText('Export PDF'));
  await settle();
  expect(written).toHaveLength(1);
  expect(Sharing.shareAsync).toHaveBeenCalledWith(written[0].uri, expect.objectContaining({ mimeType: 'application/pdf' }));
  return { name: written[0].uri.replace('file:///cache/', ''), pdf: readPdf(written[0].bytes) };
}

const recordTable = (rows: unknown) => (q: QueryInfo) => {
  seen.push(q);
  return rows;
};
/** Taps a filter chip; chips come before the report, which may repeat the name. */
async function chip(label: string) {
  // Not the line above the choices, which says the same words once one is chosen.
  await fireEvent.press(choice(label));
}

const argOf = (q: QueryInfo, method: string) => q.calls.find((c) => c.method === method)?.args;

async function open(
  route: string,
  Component: React.ComponentType,
  tables: Record<string, unknown[]>,
  options: BackendOptions = {},
  url = `/${route}`,
  as: 'admin' | 'committee' | Persona = 'admin',
  extra: Record<string, React.ComponentType> = {},
  openFilters = true,
) {
  await openScreen(
    as,
    {
      ...extra,
      [route]: Component,
      'session-plans/[id]': PlanPlaceholder,
      'admin/reports/award': AwardReportScreen,
      'admin/[id]': MemberPlaceholder,
      'admin/wwcc-check': CardStepsPlaceholder,
      'attendance/[id]': SessionPlaceholder,
      'kpis/person': KpiPersonPlaceholder,
    },
    url,
    tables,
    options,
  );
  // The period, season, squads and teams are folded under the line saying what's chosen.
  if (openFilters) await openSettingRows();
}

function CardStepsPlaceholder() {
  return <Text>screen:card steps</Text>;
}

function MemberPlaceholder() {
  return <Text>screen:member</Text>;
}

function StartPlaceholder() {
  return <Text>screen:start</Text>;
}

function SessionPlaceholder() {
  return <Text>screen:attendance-session</Text>;
}

function KpiPersonPlaceholder() {
  return <Text>screen:kpi-person</Text>;
}

function PlanPlaceholder() {
  return <Text>screen:session-plan</Text>;
}

// ---------------------------------------------------------------------------

describe('Reports', () => {
  it('lists every report whose feature is on', async () => {
    setClubFeatures({ kpis: true });
    await open('admin/reports/index', ReportsScreen, {}, {}, '/admin/reports');
    for (const title of [
      'Working With Children Checks',
      'Under 18s and their guardians',
      'Medical details checks',
      'Integrity training',
      'Injuries',
      'Attendance',
      'Session plans',
      'Award results',
      'Season KPIs',
    ]) {
      expect(screen.getByText(title)).toBeTruthy();
    }
  });

  it('has no Affiliation report, even for a club that turned the old switch on', async () => {
    // Affiliation was removed on 7 November 2026: the app is for clubs only.
    setClubFeatures({ kpis: true, affiliation: true });
    await open('admin/reports/index', ReportsScreen, {}, {}, '/admin/reports');
    expect(screen.getByText('Season KPIs')).toBeTruthy();
    expect(screen.queryByText('Affiliation')).toBeNull();
    expect(screen.queryByText(/affiliation/i)).toBeNull();
  });

  it.each([
    ['Working With Children Checks', '/admin/reports/wwcc'],
    ['Under 18s and their guardians', '/admin/reports/under-18s'],
    ['Medical details checks', '/admin/reports/medical'],
    ['Integrity training', '/admin/reports/integrity'],
    ['Injuries', '/admin/injuries'],
    ['Attendance', '/admin/reports/attendance'],
    ['Session plans', '/admin/reports/session-plans'],
    ['Award results', '/admin/reports/awards'],
    ['Season KPIs', '/admin/reports/kpis'],
    ['Community hours', '/community-hours/report'],
    ['Playing up', '/admin/reports/playing-up'],
  ])('opens %s', async (title, path) => {
    setClubFeatures({ kpis: true, communityHours: true, playingUp: true });
    const target = path.slice(1);
    await openScreen(
      'admin',
      { 'admin/reports/index': ReportsScreen, [target]: () => <Text>{`screen:${target}`}</Text> },
      '/admin/reports',
    );
    await fireEvent.press(screen.getByText(title));
    await settle();
    expect(screen.getByText(`screen:${target}`)).toBeTruthy();
    expect(screen).toHavePathname(path);
  });

  it('leaves out reports for features that are off, but always has the child-safety reports', async () => {
    setClubFeatures({ integrity: false, injuries: false, attendance: false, sessionPlans: false, awards: false, kpis: false, communityHours: false });
    await open('admin/reports/index', ReportsScreen, {}, {}, '/admin/reports');
    expect(screen.getByText('Working With Children Checks')).toBeTruthy();
    expect(screen.getByText('Under 18s and their guardians')).toBeTruthy();
    expect(screen.getByText('Medical details checks')).toBeTruthy();
    for (const title of ['Integrity training', 'Injuries', 'Attendance', 'Session plans', 'Award results', 'Season KPIs', 'Community hours']) {
      expect(screen.queryByText(title)).toBeNull();
    }
  });
});

describe('Reports for a committee member with a check', () => {
  it('lists the reports they read, read only, and leaves out the admin-only ones', async () => {
    setClubFeatures({ kpis: true });
    await openScreen('committee', { 'admin/reports/index': ReportsScreen }, '/admin/reports');
    expect(screen.getByText('Each report shows on screen and saves as a PDF. You can read them; admins make the changes.')).toBeTruthy();
    for (const title of ['Working With Children Checks', 'Medical details checks', 'Integrity training', 'Attendance', 'Award results']) {
      expect(screen.getByText(title)).toBeTruthy();
    }
    for (const title of ['Under 18s and their guardians', 'Injuries', 'Session plans', 'Season KPIs']) {
      expect(screen.queryByText(title)).toBeNull();
    }
  });

  it('lists the playing up report only while Playing up is on', async () => {
    await openScreen('committee', { 'admin/reports/index': ReportsScreen }, '/admin/reports');
    expect(screen.queryByText('Playing up')).toBeNull();
    setClubFeatures({ playingUp: true });
    await openScreen('committee', { 'admin/reports/index': ReportsScreen }, '/admin/reports');
    expect(screen.getByText('Playing up')).toBeTruthy();
  });

  it('offers the AI connector’s address for the reports while an admin has it on', async () => {
    await openScreen('committee', { 'admin/reports/index': ReportsScreen }, '/admin/reports', {}, {
      rpcHandlers: { ai_connector_access: () => ({ tools: 'reports', on: true }) },
    });
    expect(screen.getByText('Ask an AI assistant')).toBeTruthy();
    expect(screen.getByText(/Children are only counted/)).toBeTruthy();
    expect(screen.getByText('https://example.test/functions/v1/hq-mcp')).toBeTruthy();
    await fireEvent.press(screen.getByText('Copy address'));
    await settle();
    expect(jest.requireMock('expo-clipboard').setStringAsync).toHaveBeenCalledWith('https://example.test/functions/v1/hq-mcp');
    expect(screen.getByText('Address copied')).toBeTruthy();
  });

  it('offers no address while the connector is off', async () => {
    await openScreen('committee', { 'admin/reports/index': ReportsScreen }, '/admin/reports', {}, {
      rpcHandlers: { ai_connector_access: () => ({ tools: 'reports', on: false }) },
    });
    expect(screen.getByText('Working With Children Checks')).toBeTruthy();
    expect(screen.queryByText('Ask an AI assistant')).toBeNull();
  });

  it('offers no address to a committee member who may not connect, or when the database refuses', async () => {
    await openScreen('committee', { 'admin/reports/index': ReportsScreen }, '/admin/reports', {}, {
      rpcHandlers: { ai_connector_access: () => ({ tools: 'none', on: null }) },
    });
    expect(screen.queryByText('Ask an AI assistant')).toBeNull();
    await openScreen('committee', { 'admin/reports/index': ReportsScreen }, '/admin/reports', {}, {
      rpcErrors: { ai_connector_access: 'Could not find the function' },
    });
    expect(screen.queryByText('Ask an AI assistant')).toBeNull();
  });

  it('admins connect from Club setup, not from Reports', async () => {
    await openScreen('admin', { 'admin/reports/index': ReportsScreen }, '/admin/reports', {}, {
      rpcHandlers: { ai_connector_access: () => ({ tools: 'all', on: true }) },
    });
    expect(screen.getByText('Working With Children Checks')).toBeTruthy();
    expect(screen.queryByText('Ask an AI assistant')).toBeNull();
  });

  it('admins keep their own intro', async () => {
    await open('admin/reports/index', ReportsScreen, {}, {}, '/admin/reports');
    expect(screen.getByText('Each report shows on screen and saves as a PDF for the committee or an audit.')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------

describe('Working With Children Checks', () => {
  const coach = person('c1', { full_name: 'Casey Coach', wwcc_expires_on: '2026-01-01' });
  const manager = person('m1', { full_name: 'Morgan Manager', role: 'manager' });
  const athlete = person('a1', { full_name: 'Ari Athlete', role: 'athlete', ...NO_CHECK });
  const OPEN_A = team('t1', 'Open A');

  async function openWwcc(options: BackendOptions = {}, as: 'admin' | 'committee' | Persona = 'admin') {
    await open(
      'admin/reports/wwcc',
      WwccReportScreen,
      { teams: [OPEN_A], stand_downs: [], screening_notices: [], policy_acknowledgements: [] },
      {
        ...options,
        tableHandlers: {
          team_members: (q) =>
            q.eq('profile_id') === undefined ? [{ team_id: 't1', profile_id: 'c1', team_role: 'coach' }] : undefined,
          ...options.tableHandlers,
        },
        rpcs: {
          checks_report_members: [coach, manager, athlete],
          admin_volunteer_exemptions: [],
          admin_wwc_officers: [{ officer_name: 'Wren Officer' }],
          ...options.rpcs,
        },
      },
      undefined,
      as,
    );
  }

  it('leads with the totals and the officer, and lists nobody until a figure is tapped', async () => {
    await openWwcc();
    expect(screen.getByText(/WWC Registration Officer: Wren Officer$/)).toBeTruthy();
    expect(stat('Need a check')).toBe('2');
    expect(stat('Expired')).toBe('1');
    expect(stat('Current')).toBe('1');
    // It opens with what to act on, first in the rows too.
    expect(screen.getByRole('header', { name: '1 expired' })).toBeTruthy();
    const all = texts();
    expect(all.indexOf('Needs action')).toBeLessThan(all.indexOf('Expired'));
    expect(all.indexOf('Expired')).toBeLessThan(all.indexOf('Everything else'));
    expect(all.indexOf('Everything else')).toBeLessThan(all.indexOf('Need a check'));
    expect(all).not.toContain('Casey Coach');
    expect(all).not.toContain('Morgan Manager');
    // The lists no figure covers are one line each, with how many need a look.
    expect(all).toContain('Needs attention');
    expect(all).toContain('1 line · 1 to look at');
    expect(all).toContain('Screening Unit notices');
    expect(all).toContain('Stand-downs');
    // The Current and Exempted with a reason tables are what their figures open.
    expect(all).not.toContain('Exempted with a reason');
  });

  it('opens the people behind a figure, problems first, and goes back', async () => {
    await openWwcc();
    await tapTile('Need a check');
    let all = texts();
    expect(all).toContain('Need a check');
    expect(all.indexOf('Casey Coach')).toBeLessThan(all.indexOf('Morgan Manager'));
    // A check that has run out is marked; a current one is plain.
    expect(toneOf(screen.getByText('Casey Coach'))).toBe('attention');
    expect(toneOf(screen.getByText('Morgan Manager'))).toBe('plain');
    expect(all).toContain('Squads and teams: Open A');
    expect(all).toContain('Status: Expired');
    expect(all).not.toContain('Ari Athlete');
    // The figures and the PDF button wait behind the list.
    expect(screen.queryByText('Export PDF')).toBeNull();

    await backToReport();
    await tapTile('Expired');
    all = texts();
    expect(all).toContain('Casey Coach');
    expect(all).not.toContain('Morgan Manager');

    await backToReport();
    await tapTile('Current');
    all = texts();
    expect(all).toContain('Morgan Manager');
    expect(all).not.toContain('Casey Coach');

    await backToReport();
    // A figure at zero has nobody behind it, so it has no row to tap.
    expect(stat('Missing')).toBe('0');
    expect(screen.queryByLabelText(/^0 Missing/)).toBeNull();
    expect(screen.getByText('Export PDF')).toBeTruthy();
  });

  it('opens a list no figure covers from its line', async () => {
    await openWwcc();
    await fireEvent.press(screen.getByText('Needs attention'));
    await settle();
    const all = texts();
    expect(all).toContain('Casey Coach');
    expect(all).not.toContain('Morgan Manager');
    expect(all.some((t) => t.startsWith('Missing, expired or expiring within 60 days'))).toBe(true);
  });

  it('opens a member’s page from a list, for an admin', async () => {
    await openWwcc();
    await tapTile('Need a check');
    await fireEvent.press(screen.getByText('Casey Coach'));
    await settle();
    expect(screen.getByText('screen:member')).toBeTruthy();
    expect(screen).toHavePathname('/admin/c1');
  });

  it('gives a committee member the lists but no member pages, which are for admins', async () => {
    await openWwcc({}, 'committee');
    await tapTile('Need a check');
    expect(screen.getByText('Casey Coach')).toBeTruthy();
    // The person's card isn't a button: nothing to tap through to.
    expect(screen.queryAllByRole('button', { name: /Casey Coach/ })).toHaveLength(0);
    await fireEvent.press(screen.getByText('Casey Coach'));
    await settle();
    expect(screen.queryByText('screen:member')).toBeNull();
  });

  // Any adult member with a check can be the WWC Registration Officer (Matt,
  // 7 December 2026, "Report plus card work"): one who isn't an admin reads this
  // report, and a person's row opens their card steps, never their member page.
  const officer: Persona = {
    ...personas.coach,
    rpcs: { my_safeguarding_posts: { wwc_registration_officer: true } },
  };

  it('opens a person’s card steps, not their member page, for a WWC Registration Officer who isn’t an admin', async () => {
    await openWwcc({}, officer);
    await tapTile('Need a check');
    await fireEvent.press(screen.getByText('Casey Coach'));
    await settle();
    expect(screen.getByText('screen:card steps')).toBeTruthy();
    expect(screen).toHavePathname('/admin/wwcc-check');
    expect(screen).toHaveSearchParams({ id: 'c1' });
    expect(screen.queryByText('screen:member')).toBeNull();
  });

  it('reads the people from checks_report_members, which an officer may call', async () => {
    let called = 0;
    const members = () => {
      called += 1;
      return [coach, manager, athlete];
    };
    await openWwcc({ rpcHandlers: { checks_report_members: members } }, officer);
    expect(called).toBeGreaterThan(0);
    expect(stat('Need a check')).toBe('2');
  });

  it('names every WWC Registration Officer when the club has several', async () => {
    await openWwcc({
      rpcs: { admin_wwc_officers: [{ officer_name: 'Wren Officer' }, { officer_name: 'Sky Officer' }] },
    });
    expect(screen.getByText(/WWC Registration Officers: Wren Officer and Sky Officer$/)).toBeTruthy();
  });

  it('exports the same report as a PDF named for the club, report and day', async () => {
    await openWwcc();
    const { name, pdf } = await exportPdf();
    expect(name).toBe('sample-working-with-children-checks-2026-10-18.pdf');
    expect(pdf.info.title).toBe('Sample Club · Working With Children Checks');
    // Printed across the page.
    expect(pdf.pages[0].width).toBeGreaterThan(pdf.pages[0].height);
    expect(pdf.text).toContain('Casey Coach');
    expect(pdf.text).toContain('Morgan Manager');
    expect(pdf.text).not.toContain('Ari Athlete');
    const casey = pdf.pages[0].texts.find((t) => t.text === 'Casey Coach')!;
    expect(casey.colour).toEqual([0.7, 0.05, 0.1]);
    expect(screen.getByText('Export PDF')).toBeTruthy();
  });

  it('narrows to a squad or team, and sums each one up', async () => {
    await openWwcc();
    expect(screen.getByText('By squad or team')).toBeTruthy();
    await chip('Open A');
    // Casey coaches Open A; Morgan is in no squad or team.
    expect(stat('Need a check')).toBe('1');
    expect(screen.getByText(/safeguarding posts in Open A\./)).toBeTruthy();
    await chip('All');
    expect(stat('Need a check')).toBe('2');
  });

  it('shows no report when the squads and teams don’t load', async () => {
    await openWwcc({
      tableHandlers: {
        teams: () => {
          throw new Error('No connection');
        },
      },
    });
    expect(screen.getByText('No connection')).toBeTruthy();
    expect(screen.queryByText('Export PDF')).toBeNull();
  });

  it('shows the database’s message when the report can’t load', async () => {
    await openWwcc({ rpcErrors: { admin_volunteer_exemptions: 'Only admins can see this' } });
    expect(screen.getByText('Only admins can see this')).toBeTruthy();
    expect(screen.queryByText('Export PDF')).toBeNull();
  });

  it('shows no report when the WWC Registration Officers don’t load, rather than saying nobody holds the post', async () => {
    await open('admin/reports/wwcc', WwccReportScreen, {}, { rpcErrors: { admin_wwc_officers: 'No connection' } });
    expect(screen.getByText('No connection')).toBeTruthy();
    expect(screen.queryByText('Export PDF')).toBeNull();
  });

  it('shows why the PDF didn’t save', async () => {
    await openWwcc();
    (Sharing.shareAsync as jest.Mock).mockRejectedValueOnce(new Error('Sharing isn’t available'));
    await fireEvent.press(screen.getByText('Export PDF'));
    await settle();
    expect(screen.getByText('Sharing isn’t available')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------

describe('Under 18s and their guardians', () => {
  const child = person('kid', { full_name: 'Kit Child', role: 'athlete', date_of_birth: '2012-04-09', ...NO_CHECK });
  const lonely = person('kid2', { full_name: 'Lou Child', role: 'athlete', date_of_birth: '2011-01-01', ...NO_CHECK });
  const adult = person('adult', { full_name: 'Ada Adult', role: 'athlete', date_of_birth: '1999-01-01', ...NO_CHECK });
  const parent = person('par', { full_name: 'Pia Parent', role: 'guardian', email: 'pia@example.test', ...NO_CHECK });

  it('shows the totals and each child with their guardians, and exports them', async () => {
    await open(
      'admin/reports/under-18s',
      Under18sReportScreen,
      { teams: [team('t1', '15 & Under A')], guardianships: [{ guardian_id: 'par', athlete_id: 'kid' }] },
      {
        tableHandlers: {
          profiles: (q) => (q.eq('id') === undefined ? [child, lonely, adult, parent] : undefined),
          team_members: (q) =>
            q.eq('profile_id') === undefined ? [{ team_id: 't1', profile_id: 'kid', team_role: 'athlete' }] : undefined,
        },
        rpcs: {
          admin_child_consents: [{ athlete_id: 'kid', data: true, health: true }],
          admin_record_access_summary: [{ subject_id: 'kid', views: 2, viewers: 1, last_viewed_at: noon('2026-10-01') }],
          admin_conduct_status: [],
        },
      },
    );
    expect(stat('Athletes under 18')).toBe('2');
    expect(stat('No verified parent or guardian')).toBe('1');
    expect(stat('Full consent given')).toBe('1');
    expect(texts()).not.toContain('Kit Child');
    await tapTile('Athletes under 18');
    let all = texts();
    expect(all.indexOf('Kit Child')).toBeLessThan(all.indexOf('Lou Child'));
    expect(all).toContain('Parents and guardians: Pia Parent');
    expect(all).toContain('Guardian email: pia@example.test');
    expect(all).toContain('Squad or team: 15 & Under A');
    expect(all).toContain('Record views (12 months): 2 by 1 person');
    expect(all).not.toContain('Ada Adult');
    await backToReport();
    await tapTile('No verified parent or guardian');
    all = texts();
    expect(all).toContain('Lou Child');
    expect(all).not.toContain('Kit Child');
    await backToReport();
    await tapTile('Record views (12 months)');
    all = texts();
    expect(all).toContain('Kit Child');
    expect(all).not.toContain('Lou Child');
    await backToReport();

    const { name, pdf } = await exportPdf();
    expect(name).toBe('sample-under-18s-and-their-guardians-2026-10-18.pdf');
    expect(pdf.text).toContain('Kit Child');
    expect(pdf.text).toContain('pia@example.test');
    expect(pdf.text).not.toContain('Ada Adult');
    expect(pdf.text).not.toContain('kid@example.test');
  });

  // Without these answers every child would read as having no consent, no
  // views and no code of conduct to accept.
  it.each(['admin_child_consents', 'admin_record_access_summary', 'admin_conduct_status'])(
    'shows no report when %s doesn’t load',
    async (name) => {
      await open(
        'admin/reports/under-18s',
        Under18sReportScreen,
        {},
        { tableHandlers: { profiles: (q) => (q.eq('id') === undefined ? [child] : undefined) }, rpcErrors: { [name]: 'No connection' } },
      );
      expect(screen.getByText('No connection')).toBeTruthy();
      expect(screen.queryByText('Athletes under 18')).toBeNull();
    },
  );
});

// ---------------------------------------------------------------------------

describe('Code of conduct', () => {
  const row = (id: string, extra: object) => ({
    profile_id: id, full_name: id, role: 'coach', under_18: false, accepted_at: null, accepted_by_name: null,
    accepted_for_child: false, policy_version: null, waiting_for_guardian: false, ...extra,
  });
  const cas = row('Cas Coach', {});
  const dan = row('Dan Coach', { accepted_at: noon('2026-06-01'), accepted_by_name: 'Dan Coach', policy_version: '2' });
  const openConduct = (options: BackendOptions = {}) =>
    open('admin/reports/conduct', ConductReportScreen, { teams: [team('t1', 'Open A')] }, {
      tableHandlers: {
        team_members: (q) =>
          q.eq('profile_id') === undefined ? [{ team_id: 't1', profile_id: 'Dan Coach', team_role: 'coach' }] : undefined,
      },
      rpcs: { admin_conduct_seasons: [2026, 2025] },
      rpcHandlers: { admin_conduct_report: (args) => (args.p_season === 2026 ? [cas, dan] : [dan]) },
      ...options,
    });

  it('shows this season, narrows to a team, and shows an earlier season', async () => {
    await openConduct();
    expect(screen.getByText('Acceptances for 2026–27')).toBeTruthy();
    expect([stat('Members asked'), stat('Accepted'), stat('Still to accept')]).toEqual(['2', '1', '1']);
    await chip('Open A');
    expect(stat('Still to accept')).toBe('0');
    await chip('All');
    await chip('2025–26');
    await settle();
    expect(screen.getByText('Acceptances for 2025–26')).toBeTruthy();
    expect(stat('Accepted')).toBe('1');
    expect(screen.queryByText('Still to accept')).toBeNull();
  });

  it.each(['admin_conduct_seasons', 'admin_conduct_report'])('shows no totals when %s doesn’t load', async (name) => {
    await openConduct({ rpcErrors: { [name]: 'No connection' } });
    expect(screen.getByText('No connection')).toBeTruthy();
    expect(screen.queryByText('Export PDF')).toBeNull();
  });
});

// ---------------------------------------------------------------------------

describe('Integrity training', () => {
  it('shows the newest season, and another season when chosen', async () => {
    const req = (id: string, season: number) => ({ id, name: `Course ${season}`, due_on: `${season}-12-01`, season, archived: false });
    await open(
      'admin/reports/integrity',
      IntegrityReportScreen,
      { teams: [team('t1', 'Open A', { season: 2026 })], training_requirements: [req('r26', 2026), req('r25', 2025)] },
      {
        rpcHandlers: {
          training_requirement_members: (args) => [
            {
              profile_id: 'p1',
              full_name: 'Sample member',
              status: args.p_requirement_id === 'r26' ? 'to_do' : 'approved',
              completed_on: null,
              reviewed_by_name: null,
              reviewed_at: null,
            },
          ],
        },
      },
    );
    expect(screen.getByText('Sports Integrity Australia courses for 2026–27')).toBeTruthy();
    expect(screen.getByText('Course 2026')).toBeTruthy();
    expect(stat('Still to finish')).toBe('1');

    await chip('2025–26');
    await settle();
    expect(screen.getByText('Sports Integrity Australia courses for 2025–26')).toBeTruthy();
    expect(screen.getByText('Course 2025')).toBeTruthy();
    expect(screen.queryByText('Course 2026')).toBeNull();
    expect(stat('All done')).toBe('1');
  });

  it('shows no totals when who must do a course doesn’t load, not the season before’s', async () => {
    const req = (id: string, season: number) => ({ id, name: `Course ${season}`, due_on: `${season}-12-01`, season, archived: false });
    await open(
      'admin/reports/integrity',
      IntegrityReportScreen,
      { teams: [team('t1', 'Open A', { season: 2026 })], training_requirements: [req('r26', 2026), req('r25', 2025)] },
      {
        rpcHandlers: {
          training_requirement_members: (args) => {
            if (args.p_requirement_id === 'r25') throw new Error('No connection');
            return [];
          },
        },
      },
    );
    expect(stat('Courses')).toBe('1');
    await chip('2025–26');
    await settle();
    expect(screen.getByText('No connection')).toBeTruthy();
    expect(screen.queryByText('Still to finish')).toBeNull();
  });

  it('opens who is still to finish, and a member’s page from it', async () => {
    await open(
      'admin/reports/integrity',
      IntegrityReportScreen,
      { teams: [team('t1', 'Open A', { season: 2026 })], training_requirements: [{ id: 'r26', name: 'Course 2026', due_on: '2026-12-01', season: 2026, archived: false }] },
      {
        rpcHandlers: {
          training_requirement_members: () => [
            { profile_id: 'p1', full_name: 'Sam Slow', status: 'to_do', completed_on: null, reviewed_by_name: null, reviewed_at: null },
            { profile_id: 'p2', full_name: 'Fin Fast', status: 'approved', completed_on: '2026-10-01', reviewed_by_name: 'Admin', reviewed_at: noon('2026-10-02') },
          ],
        },
      },
    );
    // The course's own list stays as a line under the figures.
    expect(screen.getByText('Course 2026')).toBeTruthy();
    expect(screen.queryByText('Sam Slow')).toBeNull();
    await tapTile('Still to finish');
    expect(screen.getByText('Sam Slow')).toBeTruthy();
    expect(screen.queryByText('Fin Fast')).toBeNull();
    expect(texts()).toContain('Courses not yet approved: Course 2026');
    await backToReport();
    await tapTile('All done');
    expect(screen.getByText('Fin Fast')).toBeTruthy();
    await fireEvent.press(screen.getByText('Fin Fast'));
    await settle();
    expect(screen).toHavePathname('/admin/p2');
  });
});

// ---------------------------------------------------------------------------

describe('Playing up', () => {
  const askLine = (season: number, over: Record<string, unknown> = {}) => ({
    id: `p${season}`,
    fixture_id: 'f1',
    game_day: `${season}-12-19`,
    opponent: `Wildcats ${season}`,
    competition: 'Winter League',
    team: 'Open',
    from_team: '21 & Under',
    athlete_id: 'a1',
    athlete: 'Kai Senior',
    asked: true,
    asked_by: 'Casey Coach',
    asked_at: noon(`${season}-12-15`),
    escalates_at: noon(`${season}-12-16`),
    answer: 'declined',
    answered_by: 'Alex Admin',
    answered_at: noon(`${season}-12-16`),
    answered_by_admin: true,
    went_to_admins: true,
    ended: null,
    ended_by: null,
    ended_at: null,
    played: null,
    ...over,
  });

  it('shows the season’s asks, opens those that went to the admins, and another season when chosen', async () => {
    setClubFeatures({ playingUp: true });
    await open(
      'admin/reports/playing-up',
      PlayingUpReportScreen,
      { teams: [team('t1', 'Open', { season: 2026 })] },
      {
        rpcHandlers: {
          play_up_report: (args) => [askLine(args.p_season as number)],
          play_up_report_seasons: () => [2026, 2025],
        },
      },
    );
    expect(stat('Asks')).toBe('1');
    expect(stat('Went to the admins')).toBe('1');
    expect(stat('Brought in without an ask')).toBe('0');
    await tapTile('Went to the admins');
    expect(texts().some((t) => t.includes('Kai Senior'))).toBe(true);
    expect(texts().some((t) => t.includes('Alex Admin (admin)'))).toBe(true);
    await backToReport();
    await chip('2025–26');
    await settle();
    await tapTile('Asks');
    expect(texts().some((t) => t.includes('Wildcats 2025'))).toBe(true);
  });

  it('says so when the report doesn’t load', async () => {
    setClubFeatures({ playingUp: true });
    await open(
      'admin/reports/playing-up',
      PlayingUpReportScreen,
      { teams: [team('t1', 'Open', { season: 2026 })] },
      { rpcErrors: { play_up_report: 'Only admins and committee members with a current check read the reports' } },
    );
    expect(screen.getByText('Only admins and committee members with a current check read the reports')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------

describe('Season KPIs', () => {
  const kpiRow = (season: number) => ({
    team_id: 't1',
    team_name: `Open A ${season}`,
    profile_id: 'c1',
    full_name: 'Casey Coach',
    team_role: 'coach',
    coach_title: 'head_coach',
    kpi_id: null,
    format: null,
    title: null,
    measures: [],
    result: null,
    result_note: null,
    set_by_name: null,
    reviews: [],
  });

  it('asks for the newest season, and the chosen one', async () => {
    await open('admin/reports/kpis', KpiReportScreen, { teams: [{ season: 2025 }, { season: 2026 }, { season: 2026 }] }, {
      rpcHandlers: {
        season_kpi_report: (args, q) => {
          seen.push(q);
          return [kpiRow(args.p_season as number)];
        },
      },
    });
    expect(screen.getByText('Coaches’ and managers’ KPIs and OKRs for 2026–27')).toBeTruthy();
    expect(screen.getByText('Open A 2026')).toBeTruthy();
    expect(stat('Without KPIs')).toBe('1');
    await chip('2025–26');
    await settle();
    expect(screen.getByText('Open A 2025')).toBeTruthy();
  });

  it('opens who has no KPIs, and their KPIs page from it', async () => {
    await open('admin/reports/kpis', KpiReportScreen, { teams: [{ season: 2026 }] }, {
      rpcHandlers: { season_kpi_report: () => [kpiRow(2026)] },
    });
    await tapTile('Without KPIs');
    // Across squads and teams, so each person says which one.
    expect(screen.getByText('Casey Coach\nOpen A 2026 · Head Coach')).toBeTruthy();
    await fireEvent.press(screen.getByText(/^Casey Coach/));
    await settle();
    expect(screen.getByText('screen:kpi-person')).toBeTruthy();
  });

  it('shows the database’s message', async () => {
    await open('admin/reports/kpis', KpiReportScreen, { teams: [] }, { rpcErrors: { season_kpi_report: 'Admins only' } });
    expect(screen.getByText('Admins only')).toBeTruthy();
    expect(screen.queryByLabelText(/Shows the list$/)).toBeNull();
    expect(screen.queryByText('Export PDF')).toBeNull();
  });
});

// ---------------------------------------------------------------------------

describe('Award results', () => {
  const award = (overrides: Partial<Award> = {}): Award => ({
    id: 'aw1',
    season: 2026,
    name: 'Best and Fairest',
    description: '',
    opens_at: null,
    closes_at: noon('2026-10-10'),
    club_wide: false,
    per_group: true,
    voter_roles: ['athlete'],
    nominees: 'athletes',
    points: [3, 2, 1],
    by_match: false,
    match_vote_hours: 24,
    preseason_weight: 0,
    preseason_closes_at: null,
    annual: false,
    copied_from: null,
    nominee_min_age: null,
    nominee_max_age: null,
    nominee_age_on: null,
    nominations_close_at: null,
    nominations_each: 1,
    score_max: null,
    award_groups: [{ team_id: 't1' }, { team_id: 't-gone' }],
    award_candidates: [],
    ...overrides,
  });

  it('lists awards that have closed, and opens one’s full results', async () => {
    await open('admin/reports/awards', AwardResultsScreen, {}, {
      tableHandlers: {
        awards: (q) => {
          if (q.eq('id') === 'aw1') return [award()];
          seen.push(q);
          return [{ id: 'aw1', name: 'Best and Fairest', season: 2026, closes_at: noon('2026-10-10') }];
        },
        teams: () => [team('t1', 'Open A')],
      },
      rpcs: {
        award_vote_breakdown: [
          { team_id: 't1', fixture_id: null, fixture_label: null, starts_at: null, preseason: false, nominee_key: 'n1', nominee_name: 'Nia Nominee', rank: 1, votes: 4, points: 12 },
        ],
        award_turnout: [{ team_id: 't1', fixture_id: null, fixture_label: null, starts_at: null, preseason: false, ballots: 4, voters: 10 }],
      },
    });
    // Only awards closed by now, newest first.
    expect(argOf(seen[0], 'lte')).toEqual(['closes_at', '2026-10-18T02:00:00.000Z']);
    expect(argOf(seen[0], 'order')).toEqual(['closes_at', { ascending: false }]);
    await fireEvent.press(screen.getByText('Best and Fairest'));
    await settle();
    expect(screen).toHavePathname('/admin/reports/award');
    expect(screen.getByText('Standings · Open A')).toBeTruthy();
    expect(screen.getByText('4 of 10 who could vote cast a ballot.')).toBeTruthy();
    expect(screen.getByText('Standings · Removed group')).toBeTruthy();
    expect(stat('Ballots cast')).toBe('4');
    const { name, pdf } = await exportPdf();
    expect(name).toBe('sample-best-and-fairest-results-2026-10-18.pdf');
    expect(pdf.text).toContain('Nia Nominee');
  });

  it('says when the awards don’t load, not that none have closed', async () => {
    await open('admin/reports/awards', AwardResultsScreen, {}, {
      tableHandlers: {
        awards: () => {
          throw new Error('No connection');
        },
      },
    });
    expect(screen.getByText('No connection')).toBeTruthy();
    expect(screen.queryByText('No awards have closed yet.')).toBeNull();
  });

  it('shows no standings when the votes don’t load', async () => {
    await open('admin/reports/award', AwardReportScreen, { teams: [] }, {
      tableHandlers: { awards: () => [award()] },
      rpcs: { award_turnout: [] },
      rpcErrors: { award_vote_breakdown: 'No connection' },
    }, '/admin/reports/award?id=aw1');
    expect(screen.getByText('No connection')).toBeTruthy();
    expect(screen.queryByText('Ballots cast')).toBeNull();
  });

  it('says when no award has closed', async () => {
    await open('admin/reports/awards', AwardResultsScreen, { awards: [] });
    expect(screen.getByText('No awards have closed yet.')).toBeTruthy();
  });

  it('keeps the results hidden until voting closes', async () => {
    await open('admin/reports/award', AwardReportScreen, { teams: [] }, {
      tableHandlers: { awards: () => [award({ closes_at: noon('2026-10-30') })] },
      rpcs: { award_vote_breakdown: [], award_turnout: [] },
    }, '/admin/reports/award?id=aw1');
    expect(screen.getByText('Full results show once voting has closed.')).toBeTruthy();
    expect(screen.queryByText('Export PDF')).toBeNull();
  });

  it('shows the whole club’s standings for an award not run per group', async () => {
    await open('admin/reports/award', AwardReportScreen, { teams: [] }, {
      tableHandlers: { awards: () => [award({ per_group: false, club_wide: true, award_groups: [] })] },
      rpcs: { award_vote_breakdown: [], award_turnout: [] },
    }, '/admin/reports/award?id=aw1');
    expect(screen.getByText('Standings')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------

describe('Attendance', () => {
  const SQUAD = team('sq', '17 & Under Squad', { kind: 'squad', sort_order: 1 });
  const TEAM_A = team('ta', '17 & Under A', { squad_id: 'sq', sort_order: 2 });
  const U12 = team('tb', 'Under 12', { sort_order: 3 });
  const sessions = [
    { id: 's1', club_wide: false, team_id: 'ta', team_name: '17 & Under A', name: 'Training A', held_at: noon('2026-10-06'), taken_by_name: 'Sample coach' },
    { id: 's2', club_wide: false, team_id: 'tb', team_name: 'Under 12', name: 'Training B', held_at: noon('2026-10-07'), taken_by_name: null },
    { id: 'c1', club_wide: true, team_id: null, team_name: '', name: 'Club day', held_at: noon('2026-10-08'), taken_by_name: null },
  ];
  const marks = [
    { session_id: 's1', profile_id: 'amy', present: true, member_name: null },
    { session_id: 's1', profile_id: 'ben', present: false, member_name: 'Ben Sample' },
    { session_id: 's2', profile_id: 'cal', present: true, member_name: null },
    { session_id: 'c1', profile_id: 'amy', present: true, member_name: null },
  ];
  const reported = (id: string, athlete_id: string, from_day: string, to_day: string, category: string, category_order: number) => ({
    id, athlete_id, from_day, to_day, category, category_order, reported_as: 'guardian', reported_at: noon('2026-09-30'), withdrawn_at: null,
  });
  const absences = [
    reported('e1', 'ben', '2026-10-06', '2026-10-06', 'Personal illness', 1),
    reported('e2', 'cal', '2026-10-01', '2026-10-02', 'Planned holidays', 2),
  ];
  // Ben's absence was reported before the register, so it is explained.
  const absentMarks = [{ session_id: 's1', athlete_id: 'ben', explained_by: 'e1', reported_late_by: null }];
  let absenceArgs: Record<string, unknown>[] = [];
  let markArgs: Record<string, unknown>[] = [];
  // When each athlete joined each squad and team (ATT-11): nobody joined late unless a test says so.
  let joins: { athlete_id: string; team_id: string; joined_on: string }[] | null = [];
  let startMonth = 5;
  beforeEach(() => {
    joins = [];
    startMonth = 5;
  });

  async function openAttendance(url?: string, extra: Record<string, React.ComponentType> = {}) {
    absenceArgs = [];
    markArgs = [];
    await open('admin/reports/attendance', AttendanceReportScreen, { teams: [SQUAD, TEAM_A, U12], attendance_marks: marks }, {
      tableHandlers: {
        attendance_sessions: recordTable(sessions),
        // The signed-in admin's own profile loads as usual; any other read is recorded.
        profiles: (q) => {
          seen.push(q);
          return q.eq('id') === undefined ? [] : undefined;
        },
      },
      rpcHandlers: {
        // Ben has left the club, so report_members no longer lists him.
        report_members: () => [
          { id: 'amy', full_name: 'Amy Sample' },
          { id: 'cal', full_name: 'Cal Sample' },
        ],
        absence_report_details: (args) => {
          absenceArgs.push(args);
          return absences;
        },
        absence_report_typed_details: () => [{ absence_id: 'e1', details: 'Has a temperature' }],
        attendance_absence_marks: (args) => {
          markArgs.push(args);
          return absentMarks;
        },
        club_season_start_month: () => startMonth,
        athlete_team_joins: () => {
          if (!joins) throw new Error('No connection');
          return joins;
        },
      },
    }, url, 'admin', extra);
  }

  const sessionWindow = () => {
    const last = seen.filter((q) => q.name === 'attendance_sessions').pop()!;
    return [argOf(last, 'gte'), argOf(last, 'lt')];
  };

  it('covers the last 4 weeks of every squad, team and club event to start', async () => {
    await openAttendance();
    expect(sessionWindow()).toEqual([
      ['held_at', new Date(2026, 8, 20).toISOString()],
      ['held_at', new Date(2026, 9, 19).toISOString()],
    ]);
    expect(absenceArgs[absenceArgs.length - 1]).toEqual({ p_from: '2026-09-20', p_to: '2026-10-18' });
    expect(screen.getByText(`${day('2026-09-20')} to ${day('2026-10-18')} · All squads, teams and club events`)).toBeTruthy();
    expect(stat('Sessions')).toBe('3');
    expect(stat('Athletes')).toBe('3');
    expect(markArgs[markArgs.length - 1]).toEqual({ p_from: '2026-09-20', p_to: '2026-10-18' });
    expect(stat('Present')).toBe('3');
    expect(stat('Attendance')).toBe('75%');
    expect(stat('Explained absences')).toBe('1');
    expect(stat('Unexplained absences')).toBe('0');
    expect(stat('Reported absences')).toBe('2');
    expect(screen.queryByText('Times present')).toBeNull();
    // A member who has left is shown by the name kept on their mark.
    await tapTile('Athletes');
    expect(texts()).toContain('Ben Sample');
    // Names come from report_members, never from other members' profiles
    // (which the committee can't read in full); only the signed-in member's own.
    expect(seen.filter((q) => q.name === 'profiles' && q.eq('id') === undefined)).toEqual([]);
  });

  it.each([
    ['Last 3 months', '2026-07-18'],
    ['This season', '2026-05-01'],
  ])('changes the period to %s', async (label, from) => {
    await openAttendance();
    await chip(label);
    await settle();
    expect(absenceArgs[absenceArgs.length - 1]).toEqual({ p_from: from, p_to: '2026-10-18' });
    expect(sessionWindow()[0]).toEqual(['held_at', new Date(`${from}T00:00:00`).toISOString()]);
  });

  it('starts this season on the month the club set', async () => {
    startMonth = 9;
    await openAttendance();
    await chip('This season');
    await settle();
    expect(absenceArgs[absenceArgs.length - 1]).toEqual({ p_from: '2026-09-01', p_to: '2026-10-18' });
  });

  it('shows the squads and teams with no attendance taken', async () => {
    await openAttendance();
    // The squad's own team has a register, so only Under 12's would be a gap, and it has one too.
    expect(stat('Squads and teams with none taken')).toBe('0');
    await chip('17 & Under A');
    expect(stat('Squads and teams with none taken')).toBe('0');
  });

  it('offers a from and to date when choosing dates', async () => {
    await openAttendance();
    await chip('Choose dates');
    await settle();
    expect(screen.getByText('From')).toBeTruthy();
    expect(screen.getByText('To')).toBeTruthy();
    expect(absenceArgs[absenceArgs.length - 1]).toEqual({ p_from: '2026-09-20', p_to: '2026-10-18' });
  });

  it('counts only the chosen team, and the absences of athletes on its register', async () => {
    await openAttendance();
    await chip('Under 12');
    await settle();
    expect(screen.getByText(`${day('2026-09-20')} to ${day('2026-10-18')} · Under 12`)).toBeTruthy();
    expect(stat('Sessions')).toBe('1');
    expect(stat('Athletes')).toBe('1');
    expect(stat('Reported absences')).toBe('1');
    await tapTile('Sessions');
    expect(texts()).not.toContain('Session: Training A');
    expect(texts()).toContain('Session: Training B');
    await backToReport();
    await tapTile('Reported absences');
    expect(texts()).toContain('Reason: Planned holidays');
    expect(texts()).not.toContain('Reason: Personal illness');
  });

  it('leaves out absences from before an athlete joined the team (ATT-11)', async () => {
    // Ben was added to 17 & Under A on 7 October, the day after Training A.
    joins = [{ athlete_id: 'ben', team_id: 'ta', joined_on: '2026-10-07' }];
    await openAttendance();
    expect(stat('Present')).toBe('3');
    expect(stat('Explained absences')).toBe('0');
    expect(stat('Attendance')).toBe('100%');
    // His reported absence on 6 October was before he joined too.
    expect(stat('Reported absences')).toBe('1');
  });

  // Without the joining days the report would count absences ATT-11 leaves out.
  it('shows no totals when the joining days don’t load', async () => {
    joins = null;
    await openAttendance();
    expect(screen.getByText('No connection')).toBeTruthy();
    expect(screen.queryByText('Explained absences')).toBeNull();
  });

  it('counts an absence from the day the athlete joined', async () => {
    joins = [{ athlete_id: 'ben', team_id: 'ta', joined_on: '2026-10-06' }];
    await openAttendance();
    expect(stat('Explained absences')).toBe('1');
    expect(stat('Reported absences')).toBe('2');
  });

  it('lists the explained absences against their athletes, with the reason and who reported it', async () => {
    await openAttendance();
    await tapTile('Explained absences');
    expect(texts()).toEqual(expect.arrayContaining([
      'Ben Sample',
      'Absence: Explained',
      'Reason: Personal illness, “Has a temperature”',
      'Reported: Parent or guardian, 30 Sep',
    ]));
  });

  it('goes back one step from a list a figure opened, then leaves the report', async () => {
    await openAttendance('/start', { start: StartPlaceholder });
    await act(() => router.push('/admin/reports/attendance'));
    await settle();
    await tapTile('Reported absences');
    expect(screen.getByText('Back to Attendance')).toBeTruthy();
    // The header's back arrow, Android's back button and a swipe all go back like this.
    await act(() => router.back());
    await settle();
    expect(screen).toHavePathname('/admin/reports/attendance');
    expect(screen.queryByText('Back to Attendance')).toBeNull();
    expect(screen.getByLabelText(/^\S+ Sessions\. Shows the list$/)).toBeTruthy();
    await act(() => router.back());
    await settle();
    expect(screen).toHavePathname('/start');
  });

  it('opens a session from Sessions', async () => {
    await openAttendance();
    await tapTile('Sessions');
    await fireEvent.press(screen.getByText('Session: Training B'));
    await settle();
    expect(screen.getByText('screen:attendance-session')).toBeTruthy();
  });

  it('opens an athlete’s member page from Athletes, but not one who has left', async () => {
    await openAttendance();
    await tapTile('Athletes');
    expect(screen.queryAllByRole('button', { name: /Ben Sample/ })).toHaveLength(0);
    await fireEvent.press(screen.getByText('Cal Sample'));
    await settle();
    expect(screen.getByText('screen:member')).toBeTruthy();
  });

  it('includes a squad’s teams, and club events only when chosen', async () => {
    await openAttendance();
    await chip('17 & Under Squad');
    await settle();
    expect(stat('Sessions')).toBe('1');
    await tapTile('Sessions');
    expect(texts()).toContain('Session: Training A');
    await backToReport();
    await chip('Whole club events');
    await settle();
    expect(stat('Sessions')).toBe('2');
    await tapTile('Sessions');
    expect(texts()).toContain('Session: Club day');
    await backToReport();
    expect(screen.getByText(`${day('2026-09-20')} to ${day('2026-10-18')} · Whole club events, 17 & Under Squad`)).toBeTruthy();
    // All starts over.
    await chip('All');
    await settle();
    expect(stat('Sessions')).toBe('3');
  });

  it('goes back to All when the last chosen group is turned off', async () => {
    await openAttendance();
    await chip('Under 12');
    await settle();
    await chip('Under 12');
    await settle();
    expect(stat('Sessions')).toBe('3');
  });

  it('exports what is shown for the chosen groups', async () => {
    await openAttendance();
    await chip('Under 12');
    await settle();
    const { name, pdf } = await exportPdf();
    expect(name).toBe('sample-attendance-2026-10-18.pdf');
    expect(pdf.text).toContain('Training B');
    expect(pdf.text).toContain('Cal Sample');
    expect(pdf.text).not.toContain('Training A');
    expect(pdf.text).not.toContain('Amy Sample');
  });
});

// ---------------------------------------------------------------------------

describe('Back from an opened section', () => {
  function FoldedReport() {
    return (
      <ReportView
        folded
        report={{
          title: 'Sample register',
          sections: [{ title: 'Round one', columns: [{ label: 'Name' }], rows: [{ cells: ['Sam Sample'] }] }],
        }}
      />
    );
  }

  it('closes a section a tap opened before it leaves the report', async () => {
    await open('report', FoldedReport, {}, {}, '/start', 'admin', { start: StartPlaceholder });
    await act(() => router.push('/report'));
    await settle();
    await fireEvent.press(screen.getByText('Round one'));
    await settle();
    expect(screen.getByText('Sam Sample')).toBeTruthy();
    await act(() => router.back());
    await settle();
    expect(screen).toHavePathname('/report');
    expect(screen.queryByText('Sam Sample')).toBeNull();
    await act(() => router.back());
    await settle();
    expect(screen).toHavePathname('/start');
  });
});

describe('Session plans', () => {
  const SQUAD = team('sq', '17 & Under Squad', { kind: 'squad', sort_order: 1 });
  const TEAM_A = team('ta', '17 & Under A', { squad_id: 'sq', sort_order: 2 });
  const U12 = team('tb', 'Under 12', { sort_order: 3 });
  const plan = (id: string, team_id: string, team_name: string, session_on: string) => ({
    id,
    team_id,
    team_name,
    title: `Plan ${id}`,
    session_on,
    starts_at: null,
    author_name: 'Sample coach',
    author_position: 'Head Coach',
    run_by: null,
    has_notes: true,
    file_count: 0,
    created_at: noon(session_on),
    edited_at: null,
  });
  let planArgs: Record<string, unknown>[] = [];

  async function openPlans(teams: Team[] = [SQUAD, TEAM_A, U12]) {
    planArgs = [];
    await open('admin/reports/session-plans', SessionPlanReportScreen, { teams }, {
      rpcHandlers: {
        session_plan_report: (args) => {
          planArgs.push(args);
          return [plan('p1', 'ta', '17 & Under A', '2026-10-06'), plan('p2', 'tb', 'Under 12', '2026-10-07')];
        },
      },
    });
  }

  it('covers the last 3 months of every squad and team to start, red for groups with none', async () => {
    await openPlans();
    expect(planArgs[planArgs.length - 1]).toEqual({ p_from: '2026-07-18', p_to: '2026-10-18' });
    expect(screen.getByText(`${day('2026-07-18')} to ${day('2026-10-18')} · All squads and teams`)).toBeTruthy();
    expect(stat('Plans')).toBe('2');
    expect(stat('Squads and teams with a plan')).toBe('2');
    // The squad itself has no plan of its own: its line counts it as one to look at.
    expect(texts()).toContain('By squad or team');
    expect(texts()).toContain('3 lines · 1 to look at');
    await fireEvent.press(screen.getByText('By squad or team'));
    await settle();
    expect(texts()).toContain('Plans: 0');
  });

  it('changes the period', async () => {
    await openPlans();
    await chip('Last 4 weeks');
    await settle();
    expect(planArgs[planArgs.length - 1]).toEqual({ p_from: '2026-09-20', p_to: '2026-10-18' });
  });

  it('includes a squad’s teams when the squad is chosen, and nothing else', async () => {
    await openPlans();
    await chip('17 & Under Squad');
    await settle();
    expect(stat('Plans')).toBe('1');
    await tapTile('Plans');
    expect(texts()).toContain('Session: Plan p1');
    expect(texts().join('\n')).not.toContain('Plan p2');
    await backToReport();
    const { pdf } = await exportPdf();
    expect(pdf.text).toContain('Plan p1');
    expect(pdf.text).toContain('17 & Under Squad');
    expect(pdf.text).not.toContain('Plan p2');
    expect(pdf.text).not.toContain('Under 12');
  });

  it('opens a plan from Plans', async () => {
    await openPlans();
    await tapTile('Plans');
    await fireEvent.press(screen.getByText('07/10/2026'));
    await settle();
    expect(screen.getByText('screen:session-plan')).toBeTruthy();
    expect(screen).toHavePathname('/session-plans/p2');
  });
});

// ---------------------------------------------------------------------------

describe('Medical details checks', () => {
  const row = (id: string, extra: Partial<MedicalComplianceRow>): MedicalComplianceRow => ({
    athlete_id: id,
    athlete_name: id,
    minor: false,
    has_verified_guardian: false,
    teams: 'Open A',
    has_contacts: true,
    checked_at: '2026-03-01T02:00:00Z',
    checked_by_name: id,
    due_on: '2027-03-01',
    status: 'current',
    ...extra,
  });
  const ROWS = [
    row('Ada Adult', {}),
    row('Bo Overdue', { checked_at: '2025-09-01T02:00:00Z', due_on: '2026-09-01', status: 'overdue' }),
    row('Cam Child', { minor: true, has_verified_guardian: true, checked_by_name: 'Pia Parent', due_on: '2026-11-10', status: 'due_soon' }),
    row('Dee New', { minor: true, has_contacts: false, checked_at: null, checked_by_name: null, due_on: null, status: 'missing', teams: null }),
  ];

  it('loads the status from the database, and only that', async () => {
    await open('admin/reports/medical', MedicalCheckReportScreen, {}, { rpcs: { medical_review_compliance: ROWS } });
    expect((supabase.rpc as jest.Mock).mock.calls.map(([n]) => n)).toContain('medical_review_compliance');
    expect(screen.getByText('Checked in the last year')).toBeTruthy();
  });

  it('groups athletes overdue, with nothing saved, due soon and up to date, and counts them', async () => {
    await open('admin/reports/medical', MedicalCheckReportScreen, {}, { rpcs: { medical_review_compliance: ROWS } });
    const { name, pdf } = await exportPdf();
    expect(name).toMatch(/^sample-medical-details-checks-\d{4}-\d{2}-\d{2}\.pdf$/);
    for (const text of ['Overdue', 'Nothing saved', 'Due within 30 days', 'Up to date', 'Bo Overdue', 'Dee New', 'Pia Parent', 'Never', 'No verified parent or guardian', 'Parent or guardian']) {
      expect(pdf.text).toContain(text);
    }
    expect(pdf.text).toContain('Checked in the last year');
    expect(pdf.text).toContain('50%');
    expect(pdf.text).toContain(formatDateString('2026-09-01'));
    expect(pdf.text).toContain('This report shows no medical details');
  });

  const SQUAD = team('sq', '17 & Under Squad', { kind: 'squad', sort_order: 1 });
  const TEAM_A = team('ta', '17 & Under A', { squad_id: 'sq', sort_order: 2 });
  const OPEN = team('op', 'Open A', { sort_order: 3 });
  const PLACES = [
    { team_id: 'ta', profile_id: 'Cam Child', team_role: 'athlete' },
    { team_id: 'sq', profile_id: 'Dee New', team_role: 'athlete' },
    { team_id: 'op', profile_id: 'Ada Adult', team_role: 'athlete' },
    { team_id: 'op', profile_id: 'Bo Overdue', team_role: 'athlete' },
  ];
  const openFiltered = (openFilters = true) =>
    open('admin/reports/medical', MedicalCheckReportScreen, { teams: [SQUAD, TEAM_A, OPEN] }, {
      tableHandlers: { team_members: (q) => (q.eq('team_role') === 'athlete' ? PLACES : undefined) },
      rpcs: { medical_review_compliance: ROWS },
    }, undefined, undefined, undefined, openFilters);

  it('filters by squad, including the teams named from it', async () => {
    await openFiltered();
    await tapTile('Athletes');
    expect(screen.getByText('Bo Overdue')).toBeTruthy();
    await chip('17 & Under Squad');
    await settle();
    expect(screen.queryByText('Bo Overdue')).toBeNull();
    expect(screen.queryByText('Ada Adult')).toBeNull();
    expect(screen.getByText('Cam Child')).toBeTruthy();
    expect(screen.getByText('Dee New')).toBeTruthy();
    await backToReport();
    expect(screen.getByText(/Approved athletes in 17 & Under Squad on/)).toBeTruthy();
  });

  it('filters by a team, and goes back to everyone with All', async () => {
    await openFiltered();
    // The opened list follows the filter.
    await tapTile('Athletes');
    await chip('Open A');
    await settle();
    expect(screen.getByText('Bo Overdue')).toBeTruthy();
    expect(screen.queryByText('Cam Child')).toBeNull();
    await backToReport();
    const { pdf } = await exportPdf();
    expect(pdf.text).toContain('Approved athletes in Open A on');
    expect(pdf.text).not.toContain('Dee New');
    await chip('All');
    await settle();
    expect(screen.queryByText(/Approved athletes in/)).toBeNull();
    await tapTile('Athletes');
    expect(screen.getByText('Cam Child')).toBeTruthy();
  });

  it('counts only the chosen squads and teams', async () => {
    await openFiltered();
    await tapTile('Athletes');
    await chip('17 & Under A');
    await settle();
    expect(screen.getByText('Cam Child')).toBeTruthy();
    expect(screen.queryByText('Dee New')).toBeNull();
    await chip('17 & Under A');
    await settle();
    expect(screen.getByText('Dee New')).toBeTruthy();
  });

  it('folds what it covers under one line that says what’s chosen, and stays open while several are picked', async () => {
    await openFiltered(false);
    const line = () => screen.getByLabelText(/^Showing: /);
    expect(line().props.accessibilityLabel).toBe('Showing: All squads and teams');
    expect(line()).toBeCollapsed();
    expect(screen.queryByText('Open A')).toBeNull();
    await fireEvent.press(line());
    await chip('Open A');
    await chip('17 & Under A');
    expect(line()).toBeExpanded();
    expect(line().props.accessibilityLabel).toBe('Showing: 17 & Under A, Open A');
    expect(isSelected('Open A')).toBe(true);
    await fireEvent.press(line());
    expect(line().props.accessibilityLabel).toBe('Showing: 17 & Under A, Open A');
  });

  it('shows the database’s refusal', async () => {
    await open('admin/reports/medical', MedicalCheckReportScreen, {}, {
      rpcErrors: { medical_review_compliance: 'Only admins can see the medical details check report' },
    });
    expect(screen.getByText(/Only admins can see the medical details check report/)).toBeTruthy();
  });
});
