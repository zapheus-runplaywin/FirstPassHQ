/**
 * Selection rounds, phase 3 (Matt, 23 November 2026): a selector's own
 * summary of an athlete (src/app/assessments/summary.tsx), written without
 * seeing anyone else's, signed and locked, then shown side by side with the
 * other signed ones and saved as a PDF; where summaries stand on a round's
 * list; the recommendations in the criteria; who has signed, for an admin
 * (src/app/admin/assessments/summaries.tsx), and in the audit report; and
 * the to-do to sign them.
 *
 * Who may read, sign or reopen what is the database's call
 * (supabase/tests/selection-summaries.sql). The screens show what each
 * function returns, send exactly what the member chose, and show the
 * database's refusal. The route guards are in route-guards-roles.test.tsx
 * and route-guards-features.test.tsx.
 */
import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import * as Sharing from 'expo-sharing';

import AdminAuditScreen from '@/app/admin/assessments/audit';
import AdminCriteriaScreen from '@/app/admin/assessments/criteria';
import AdminRoundScreen from '@/app/admin/assessments/round';
import AdminSummariesScreen from '@/app/admin/assessments/summaries';
import AthleteAssessmentScreen from '@/app/assessments/athlete';
import RoundScreen from '@/app/assessments/round';
import SummaryScreen from '@/app/assessments/summary';
import TodayScreen from '@/app/(tabs)/index';
import {
  makeCriteria,
  type AdminRound,
  type AdminSummaries,
  type AssessmentSummary,
  type AthleteAssessment,
  type Criteria,
  type RoundSheet,
  type SelectionAudit,
  type SelectionTodo,
  type SummaryStatus,
} from '@/lib/assessments';
import { formatDateString } from '@/lib/injuries';

import { clearCalls, fieldLabelled, onlyRpcCall, pushTo, rpcCalls, rpcNames } from './helpers/calls';
import { readPdf } from './helpers/documents';
import {
  inTabs,
  openScreen,
  refreshControl,
  resetClub,
  setClubFeatures,
  settle,
  type BackendOptions,
  type Persona,
  type PersonaName,
} from './helpers/harness';

/** Today, with what the tabs share loaded around it. */
const HomeScreen = inTabs(TodayScreen);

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

type Who = PersonaName | Persona;

jest.setTimeout(20000);

beforeEach(() => {
  resetClub();
  setClubFeatures({ selectionAssessments: true });
  clearCalls();
  written.length = 0;
  (Sharing.shareAsync as jest.Mock).mockClear();
});

const d = formatDateString;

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

/** Goes on to a later step of a summary. */
const goOn = async (steps: number) => {
  for (let n = 0; n < steps; n += 1) await press('Next');
};

/** The selection functions a screen called, leaving out what signing in reads. */
const assessmentRpcs = () => rpcNames().filter((n) => /assessment|selection/.test(n));

/** Pulls the screen down to refresh it, and waits for it to finish. */
async function pullToRefresh() {
  await act(async () => {
    refreshControl().props.onRefresh();
  });
  await settle();
  expect(refreshControl().props.refreshing).toBe(false);
}

// The harness's today is 18 October 2026.

const TODAY = '2026-10-18';

const GROUPS = makeCriteria([
  { name: 'Technical ability', items: ['Passing', 'Catching'] },
  { name: 'Coachability', scale: ['Developing', 'Meets standard', 'Exceeds standard'], items: ['Accepts feedback'] },
]);
const CRITERIA: Criteria = { ...GROUPS, recommendations: ['Select', 'Not selected this time'] };

function summary(extra: Partial<AssessmentSummary> = {}): AssessmentSummary {
  return {
    round_id: 'r1',
    round_name: '2027 selection phase',
    team_name: '17 & Under squad',
    closed: false,
    starts_on: '2026-10-05',
    ends_on: '2026-11-29',
    criteria: CRITERIA,
    today: TODAY,
    athlete_id: 'a1',
    athlete_name: 'Jordan Junior',
    my_name: 'Casey Coach',
    mine: null,
    prefill: [{ item_key: 'passing', rating: 2 }],
    my_observations: { total: 3, training: 2, game: 1, trial: 0, other: 0 },
    last_reopened: null,
    can_reopen: false,
    others_signed: 0,
    others: [],
    ...extra,
  };
}

const MINE = {
  id: 's1',
  ratings: [
    { item_key: 'passing', rating: 3 },
    { item_key: 'accepts-feedback', rating: 2 },
  ],
  recommendation: 'Select',
  strengths: 'Reads the play early',
  priorities: 'Left-hand pass',
  comments: null,
  signed_at: null as string | null,
  updated_at: '2026-10-17T03:00:00Z',
};
const SIGNED = { ...MINE, signed_at: '2026-10-17T03:00:00Z' };

const OTHER = {
  id: 's2',
  author_name: 'Ola Selector',
  ratings: [{ item_key: 'catching', rating: 1 }],
  recommendation: 'Not selected this time',
  strengths: null,
  priorities: 'Catching under pressure',
  comments: null,
  signed_at: '2026-10-16T03:00:00Z',
};

const ARGS = { p_round_id: 'r1', p_athlete_id: 'a1' };

// ---------------------------------------------------------------------------
// A selector's summary

describe('a selector’s summary of an athlete', () => {
  async function openSummary(loaded: AssessmentSummary | null = summary(), options: BackendOptions = {}) {
    await openScreen('coach', { 'assessments/summary': SummaryScreen }, '/assessments/summary?round=r1&athlete=a1', {}, {
      rpcs: { my_assessment_summary: loaded },
      ...options,
    });
  }

  it('asks for the member’s own summary of that athlete, then the round’s list to find who is next', async () => {
    await openSummary();
    // Neither of the other two holds an assessment: the list's counts, and where summaries stand.
    expect(assessmentRpcs()).toEqual(['my_assessment_summary', 'selection_round_sheet', 'selection_round_summaries']);
    expect(onlyRpcCall('selection_round_sheet')).toEqual({ p_round_id: 'r1' });
    expect(onlyRpcCall('selection_round_summaries')).toEqual({ p_round_id: 'r1' });
    expect(onlyRpcCall('my_assessment_summary')).toEqual(ARGS);
  });

  it('shows the athlete, the round and the member’s own observations', async () => {
    await openSummary();
    expect(screen.getByText('Jordan Junior')).toBeTruthy();
    expect(screen.getByText('2027 selection phase · Your 3 observations: 2 training, 1 game')).toBeTruthy();
  });

  it('starts a new one from the member’s own latest steps and says so', async () => {
    await openSummary();
    expect(screen.getByText(/Each step starts as the latest one in your own observations/)).toBeTruthy();
    expect(screen.getByText(/1 of 3 criteria so far/)).toBeTruthy();
    expect(screen.getByText('Technical ability (1 of 2)')).toBeTruthy();
    expect(screen.getByText('Coachability (0 of 1)')).toBeTruthy();
  });

  it('says how many other selectors have signed, and shows nothing of theirs', async () => {
    await openSummary(summary({ others_signed: 2 }));
    expect(screen.getByText(/2 other selectors have signed\./)).toBeTruthy();
    expect(screen.queryByText('Export PDF')).toBeNull();
    await openSummary(summary({ others_signed: 1 }));
    expect(screen.getByText(/1 other selector has signed\./)).toBeTruthy();
    await openSummary();
    expect(screen.queryByText(/other selectors? ha(s|ve) signed/)).toBeNull();
  });

  it('saves a draft with exactly what was chosen and written, at each step', async () => {
    await openSummary();
    await press('Technical ability (1 of 2)');
    await press('Exceeds standard'); // Passing: from Meets to Exceeds
    await press('Below standard', 1); // Catching
    await press('Next');
    await press('Select');
    await press('Next');
    await fill('Strengths', '  Reads the play early ');
    await fill('Development priorities', 'Left-hand pass');
    await press('Next');
    expect(rpcCalls('save_assessment_summary')).toHaveLength(3);
    expect(rpcCalls('save_assessment_summary').at(-1)).toEqual({
      ...ARGS,
      p_notes: [],
      p_ratings: [
        { item_key: 'passing', rating: 3 },
        { item_key: 'catching', rating: 1 },
      ],
      p_recommendation: 'Select',
      p_strengths: 'Reads the play early',
      p_priorities: 'Left-hand pass',
      p_comments: '',
      p_sign: false,
    });
    // The last step reads it back.
    expect(screen.getByText('Step 4 of 4')).toBeTruthy();
    expect(screen.getByText('2 of 3 criteria')).toBeTruthy();
    expect(screen.getByText('Reads the play early')).toBeTruthy();
    expect(screen.getByText('Nothing written')).toBeTruthy();
    expect(screen.getByText(/is a draft until you sign it, and only you can see it/)).toBeTruthy();
    expect(rpcCalls('my_assessment_summary')).toHaveLength(1);
  });

  it('goes back a step without saving again, and keeps what was chosen', async () => {
    await openSummary();
    await press('Next');
    await press('Select');
    await press('Back');
    expect(screen.getByText('Step 1 of 4')).toBeTruthy();
    expect(screen.queryByText('Back')).toBeNull();
    expect(rpcCalls('save_assessment_summary')).toHaveLength(1);
    await press('Next');
    expect(rpcCalls('save_assessment_summary')).toHaveLength(1);
    expect(screen.getByRole('radio', { name: 'Select' })).toBeSelected();
  });

  it('moves on and says so when a step can’t be saved, then tries again at the next', async () => {
    await openSummary(summary(), { rpcErrors: { save_assessment_summary: 'No connection' } });
    await press('Technical ability (1 of 2)');
    await press('Exceeds standard');
    await press('Next');
    expect(screen.getByText('Step 2 of 4')).toBeTruthy();
    expect(screen.getByText('No connection')).toBeTruthy();
    await press('Next');
    expect(rpcCalls('save_assessment_summary')).toHaveLength(2);
  });

  it('takes a step off on a second tap, and a recommendation too', async () => {
    await openSummary();
    await press('Technical ability (1 of 2)');
    await press('Meets standard');
    expect(screen.getByText('Technical ability (0 of 2)')).toBeTruthy();
    await press('Next');
    await press('Select');
    await press('Select');
    await press('Next');
    expect(onlyRpcCall('save_assessment_summary')).toMatchObject({ p_ratings: [], p_recommendation: null });
  });

  it('closes a group on a second tap', async () => {
    await openSummary();
    await press('Technical ability (1 of 2)');
    expect(screen.getByText('Tap to close')).toBeTruthy();
    await press('Technical ability (1 of 2)');
    expect(screen.queryByText('Tap to close')).toBeNull();
    expect(screen.getByText('Passing, Catching')).toBeTruthy();
  });

  it('signs only after a second, clearly worded press', async () => {
    await openSummary(summary({ mine: MINE }));
    await goOn(3);
    await press('Sign my summary');
    expect(screen.getByText(/Signing locks your summary and shows it to the other selectors who have signed theirs/)).toBeTruthy();
    expect(rpcCalls('save_assessment_summary')).toEqual([]);
    await press('Cancel');
    expect(rpcCalls('save_assessment_summary')).toEqual([]);
    await press('Sign my summary');
    await press('Sign and lock');
    expect(onlyRpcCall('save_assessment_summary')).toEqual({
      ...ARGS,
      p_notes: [],
      p_ratings: MINE.ratings,
      p_recommendation: 'Select',
      p_strengths: 'Reads the play early',
      p_priorities: 'Left-hand pass',
      p_comments: '',
      p_sign: true,
    });
  });

  it('won’t sign without a step or without a recommendation, and sends nothing', async () => {
    await openSummary(summary({ prefill: [] }));
    await goOn(3);
    // It says what's missing before anyone presses anything.
    expect(screen.getByText('Choose a step for at least one of the criteria before you sign.')).toBeTruthy();
    await press('Sign my summary');
    expect(screen.queryByText('Sign and lock')).toBeNull();
    await openSummary();
    await goOn(3);
    await press('Sign my summary');
    expect(screen.getAllByText('Choose a recommendation before you sign.')).toHaveLength(2);
    expect(screen.queryByText('Sign and lock')).toBeNull();
    expect(rpcCalls('save_assessment_summary')).toEqual([]);
  });

  it('offers no recommendation when the round lists none, and signs without one', async () => {
    await openSummary(summary({ criteria: GROUPS }));
    expect(screen.getByText('Step 1 of 3')).toBeTruthy();
    await press('Next');
    expect(screen.getByText('In your words')).toBeTruthy();
    await press('Next');
    expect(screen.queryByText('Recommended')).toBeNull();
    await press('Sign my summary');
    await press('Sign and lock');
    expect(onlyRpcCall('save_assessment_summary')).toMatchObject({ p_recommendation: null, p_sign: true });
  });

  it('opens a saved draft as it was saved', async () => {
    await openSummary(summary({ mine: MINE }));
    expect(screen.getByText('Technical ability (1 of 2)')).toBeTruthy();
    expect(screen.getByText('Coachability (1 of 1)')).toBeTruthy();
    expect(screen.getByText(/Open a group to change a step/)).toBeTruthy();
    await goOn(2);
    expect(screen.getByDisplayValue('Reads the play early')).toBeTruthy();
    expect(screen.getByDisplayValue('Left-hand pass')).toBeTruthy();
  });

  it('says who reopened it and that it needs signing again', async () => {
    await openSummary(summary({ mine: MINE, last_reopened: { by_name: 'Alex Admin', at: '2026-10-17T05:00:00Z' } }));
    expect(screen.getByText(new RegExp(`Reopened by Alex Admin on ${d('2026-10-17')}\\.`))).toBeTruthy();
  });

  it('shows the database’s refusal to save and keeps what was written', async () => {
    await openSummary(summary(), { rpcErrors: { save_assessment_summary: 'This round is closed' } });
    await goOn(2);
    await fill('Comments', 'Keen');
    await press('Next');
    expect(screen.getByText('This round is closed')).toBeTruthy();
    await press('Back');
    expect(screen.getByDisplayValue('Keen')).toBeTruthy();
  });

  it('shows why it couldn’t load, with nothing to fill in', async () => {
    await openSummary(null, { rpcErrors: { my_assessment_summary: 'You can’t see this athlete’s assessment' } });
    expect(screen.getByText('You can’t see this athlete’s assessment')).toBeTruthy();
    expect(screen.queryByText('Next')).toBeNull();
  });

  it('warns that health and safety worries don’t go here', async () => {
    await openSummary();
    await goOn(2);
    expect(screen.getByText(/Nothing about health, injuries or wellbeing\s+goes here/)).toBeTruthy();
  });

  it('reads it again on pull to refresh', async () => {
    await openSummary();
    await pullToRefresh();
    expect(rpcCalls('my_assessment_summary')).toHaveLength(2);
  });

  it('keeps unsaved words when the screen is read again', async () => {
    await openSummary();
    await goOn(2);
    await fill('Strengths', 'Reads the play');
    await pullToRefresh();
    expect(screen.getByDisplayValue('Reads the play')).toBeTruthy();
  });

  describe('going back', () => {
    const start = async (options: BackendOptions = {}, loaded = summary()) => {
      await openScreen('coach', { team: placeholder('team'), 'assessments/summary': SummaryScreen }, '/team', {}, {
        rpcs: { my_assessment_summary: loaded },
        ...options,
      });
      await pushTo('/assessments/summary?round=r1&athlete=a1');
      await settle();
    };
    const back = async () => {
      await act(async () => router.back());
      await settle();
    };

    it('saves what was typed as a draft, and leaves', async () => {
      await start();
      await goOn(2);
      await fill('Comments', 'Keen');
      await back();
      expect(onlyRpcCall('save_assessment_summary')).toMatchObject({ ...ARGS, p_comments: 'Keen', p_sign: false });
      expect(screen).toHavePathname('/team');
    });

    it('stays once when it can’t save, and leaves the second time', async () => {
      await start({ rpcErrors: { save_assessment_summary: 'No connection' } });
      await goOn(2);
      await fill('Comments', 'Keen');
      await back();
      expect(screen.getByText('No connection. Go back again to leave without saving.')).toBeTruthy();
      expect(screen.getByDisplayValue('Keen')).toBeTruthy();
      await back();
      expect(screen).toHavePathname('/team');
    });

    it.each([
      ['nothing was changed', summary()],
      ['it is signed', summary({ mine: SIGNED })],
      ['the round is closed', summary({ closed: true })],
    ])('saves nothing when %s', async (_, loaded) => {
      await start({}, loaded);
      await back();
      expect(screen).toHavePathname('/team');
      expect(rpcCalls('save_assessment_summary')).toEqual([]);
    });
  });

  describe('moving on to the next athlete', () => {
    const LIST = {
      athletes: ['a1', 'a2', 'a3'].map((id, n) => ({ id, name: n === 2 ? null : `Athlete ${n + 1}` })),
    };
    const open = (loaded: AssessmentSummary, statuses: SummaryStatus[] | null, list: unknown = LIST) =>
      openScreen('coach', { 'assessments/summary': SummaryScreen }, '/assessments/summary?round=r1&athlete=a1', {}, {
        rpcs: { my_assessment_summary: loaded, selection_round_sheet: list, selection_round_summaries: statuses },
      });

    it('offers the next athlete whose summary isn’t signed, and opens theirs in place of this one', async () => {
      const replace = jest.spyOn(router, 'replace').mockImplementation(() => {});
      await open(summary(), [{ athlete_id: 'a2', mine: 'draft', signed: 0 }]);
      await goOn(3);
      await press('Next: Athlete 2');
      expect(replace).toHaveBeenLastCalledWith({ pathname: '/assessments/summary', params: { round: 'r1', athlete: 'a2' } });
      replace.mockRestore();
    });

    it('saves what was typed as a draft first, never signed', async () => {
      const replace = jest.spyOn(router, 'replace').mockImplementation(() => {});
      await open(summary(), []);
      await goOn(2);
      await fill('Strengths', 'Reads the play');
      await press('Next');
      await press('Next: Athlete 2');
      expect(onlyRpcCall('save_assessment_summary')).toMatchObject({ ...ARGS, p_strengths: 'Reads the play', p_sign: false });
      expect(replace).toHaveBeenCalledTimes(1);
      replace.mockRestore();
    });

    it('saves nothing when only looked at, as the steps shown are the member’s own observations', async () => {
      const replace = jest.spyOn(router, 'replace').mockImplementation(() => {});
      await open(summary(), []);
      await goOn(3);
      await press('Next: Athlete 2');
      expect(rpcCalls('save_assessment_summary')).toEqual([]);
      expect(replace).toHaveBeenCalledTimes(1);
      replace.mockRestore();
    });

    it('stays with the reason when it can’t be saved', async () => {
      const replace = jest.spyOn(router, 'replace').mockImplementation(() => {});
      await openSummary(summary(), {
        rpcs: { my_assessment_summary: summary(), selection_round_sheet: LIST, selection_round_summaries: [] },
        rpcErrors: { save_assessment_summary: 'No connection' },
      });
      await goOn(2);
      await fill('Strengths', 'Reads the play');
      await press('Next');
      await press('Next: Athlete 2');
      expect(replace).not.toHaveBeenCalled();
      expect(screen.getByText('No connection')).toBeTruthy();
      expect(screen.getByText('Reads the play')).toBeTruthy();
      replace.mockRestore();
    });

    it('skips athletes already signed, on a signed summary too', async () => {
      await open(summary({ mine: SIGNED }), [
        { athlete_id: 'a1', mine: 'signed', signed: 1 },
        { athlete_id: 'a2', mine: 'signed', signed: 1 },
      ]);
      expect(screen.getByText('Next: Athlete')).toBeTruthy();
      expect(screen.queryByText('Next: Athlete 2')).toBeNull();
    });

    it('offers nothing when every other summary is signed, the list is missing or the round is closed', async () => {
      await open(summary(), [
        { athlete_id: 'a2', mine: 'signed', signed: 1 },
        { athlete_id: 'a3', mine: 'signed', signed: 1 },
      ]);
      expect(screen.queryByText(/^Next: /)).toBeNull();
      await open(summary(), null, null);
      expect(screen.queryByText(/^Next: /)).toBeNull();
      await open(summary({ closed: true, mine: SIGNED }), []);
      expect(screen.queryByText(/^Next: /)).toBeNull();
    });
  });

  it('has nothing to write or show for an unsigned summary in a closed round', async () => {
    await openSummary(summary({ closed: true, mine: MINE, others_signed: 1 }));
    expect(screen.getByText(/This round is closed and you didn’t sign a summary/)).toBeTruthy();
    expect(screen.queryByText('Save draft')).toBeNull();
    expect(screen.queryByText('Sign my summary')).toBeNull();
    expect(screen.queryByText('Export PDF')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Once signed

describe('a signed summary', () => {
  async function openSigned(extra: Partial<AssessmentSummary> = {}, options: BackendOptions = {}) {
    await openScreen('coach', { 'assessments/summary': SummaryScreen }, '/assessments/summary?round=r1&athlete=a1', {}, {
      rpcs: { my_assessment_summary: summary({ mine: SIGNED, others: [OTHER], others_signed: 1, ...extra }) },
      ...options,
    });
  }

  it('is locked: nothing to fill in, save or sign', async () => {
    await openSigned();
    expect(screen.getByText(new RegExp(`You signed your summary on ${d('2026-10-17')}, so it can’t be changed\\.`))).toBeTruthy();
    expect(screen.queryByText('Save draft')).toBeNull();
    expect(screen.queryByText('Sign my summary')).toBeNull();
    expect(screen.queryByDisplayValue('Reads the play early')).toBeNull();
  });

  it('shows the member’s own and the other signed summaries side by side', async () => {
    await openSigned();
    expect(screen.getByText(/1 other selector has signed one\./)).toBeTruthy();
    // Each selector's recommendation and words come first.
    expect(screen.getByText('Casey Coach: Select')).toBeTruthy();
    expect(screen.getByText('Ola Selector: Not selected this time')).toBeTruthy();
    expect(screen.getByText('Strengths: Reads the play early')).toBeTruthy();
    expect(screen.getByText('Development priorities: Catching under pressure')).toBeTruthy();
    expect(screen.getByText(`Signed ${d('2026-10-17')}`)).toBeTruthy();
    expect(screen.getByText(`Signed ${d('2026-10-16')}`)).toBeTruthy();
  });

  it('folds the criteria away, and an open group lists only what someone gave a step', async () => {
    await openSigned();
    expect(screen.getByText('Technical ability (2 of 2)')).toBeTruthy();
    expect(screen.getByText('Coachability (1 of 1)')).toBeTruthy();
    expect(screen.queryByText('Casey Coach: Exceeds standard')).toBeNull();
    await press('Technical ability (2 of 2)');
    expect(screen.getByText('Casey Coach: Exceeds standard')).toBeTruthy(); // Passing
    expect(screen.getByText('Ola Selector: Below standard')).toBeTruthy(); // Catching
    expect(screen.queryByText(/No step from anyone/)).toBeNull();
    await press('Technical ability (2 of 2)');
    expect(screen.queryByText('Casey Coach: Exceeds standard')).toBeNull();
  });

  it('names in one line the criteria nobody gave a step, and puts two selectors’ steps on one line', async () => {
    await openSigned({ others: [{ ...OTHER, ratings: [{ item_key: 'passing', rating: 2 }] }] });
    await press('Technical ability (1 of 2)');
    expect(screen.getByText('Casey Coach: Exceeds standard · Ola Selector: Meets standard')).toBeTruthy();
    expect(screen.getByText('No step from anyone: Catching')).toBeTruthy();
  });

  it('says when nobody else has signed yet', async () => {
    await openSigned({ others: [], others_signed: 0 });
    expect(screen.getByText(/No other selector has signed one for this athlete yet\./)).toBeTruthy();
    await openSigned({ others: [OTHER, { ...OTHER, id: 's3', author_name: 'Morgan Coach-Parent' }] });
    expect(screen.getByText(/2 other selectors have signed one\./)).toBeTruthy();
  });

  it('saves the sheet as a PDF with every signed summary and no score', async () => {
    await openSigned();
    await fireEvent.press(screen.getByText('Export PDF'));
    await settle();
    expect(written).toHaveLength(1);
    expect(written[0].uri).toMatch(/selection-summaries-2026-10-18\.pdf$/);
    const pdf = readPdf(written[0].bytes);
    for (const text of ['Jordan Junior', 'Casey Coach', 'Ola Selector', 'Exceeds standard', 'Not selected this time', 'Reads the play early']) {
      expect(pdf.text).toContain(text);
    }
    expect(pdf.text).toContain('There is no total or score');
    expect(pdf.text).not.toMatch(/average|ranking|\bRank\b/);
  });

  it('tells a selector who isn’t the head coach who can reopen it, and offers no reopening', async () => {
    await openSigned();
    expect(screen.getByText('Signed by mistake? The head coach or an admin can reopen it for you.')).toBeTruthy();
    expect(screen.queryByText(/^Reopen/)).toBeNull();
    await openSigned({ closed: true });
    expect(screen.getByText('This round is closed.')).toBeTruthy();
    expect(screen.queryByText(/^Reopen/)).toBeNull();
  });

  it('lets the head coach reopen their own, after confirming, and reads it again', async () => {
    await openSigned({ can_reopen: true });
    await press('Reopen my summary');
    expect(rpcCalls('reopen_assessment_summary')).toEqual([]);
    expect(screen.getByText(/Until then you won’t see the other selectors’ summaries\./)).toBeTruthy();
    await press('Reopen my summary');
    expect(onlyRpcCall('reopen_assessment_summary')).toEqual({ p_summary_id: 's1' });
    expect(rpcCalls('my_assessment_summary')).toHaveLength(2);
  });

  it('lets the head coach reopen another selector’s by name', async () => {
    await openSigned({ can_reopen: true });
    await press('Reopen Ola Selector’s summary');
    expect(screen.getByText('Ola Selector can change their summary and must sign it again.')).toBeTruthy();
    await press('Reopen Ola Selector’s summary');
    expect(onlyRpcCall('reopen_assessment_summary')).toEqual({ p_summary_id: 's2' });
  });

  it('shows the database’s refusal to reopen', async () => {
    await openSigned({ can_reopen: true }, { rpcErrors: { reopen_assessment_summary: 'This round is closed. Open it again first.' } });
    await press('Reopen my summary');
    await press('Reopen my summary');
    expect(screen.getByText('This round is closed. Open it again first.')).toBeTruthy();
    expect(rpcCalls('my_assessment_summary')).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// From the athlete's assessment and the round's list

describe('reaching a summary', () => {
  const ASSESSMENT: AthleteAssessment = {
    round_id: 'r1',
    round_name: '2027 selection phase',
    closed: false,
    starts_on: '2026-10-05',
    ends_on: '2026-11-29',
    criteria: CRITERIA,
    today: TODAY,
    athlete_id: 'a1',
    athlete_name: 'Jordan Junior',
    observations: [],
  } as unknown as AthleteAssessment;

  async function openAthlete(closed = false) {
    await openScreen(
      'coach',
      { 'assessments/athlete': AthleteAssessmentScreen, 'assessments/summary': placeholder('assessments/summary') },
      '/assessments/athlete?round=r1&athlete=a1',
      {},
      { rpcs: { athlete_assessment: { ...ASSESSMENT, closed } } },
    );
  }

  it('opens from the athlete’s assessment, and reads no summary until then', async () => {
    await openAthlete();
    expect(assessmentRpcs()).not.toContain('my_assessment_summary');
    await press('My summary');
    expect(screen.getByText('screen:assessments/summary')).toBeTruthy();
  });

  describe('the main button is the next job for the athlete', () => {
    /** The first button on the screen: the one that is filled. */
    const mainJob = async (
      over: Partial<AthleteAssessment>,
      statuses: SummaryStatus[] | null,
      rpcs: Record<string, unknown> = {},
    ) => {
      await openScreen('coach', { 'assessments/athlete': AthleteAssessmentScreen }, '/assessments/athlete?round=r1&athlete=a1', {}, {
        rpcs: { athlete_assessment: { ...ASSESSMENT, ...over }, selection_round_summaries: statuses, ...rpcs },
      });
      const titles = ['Add an observation', 'My summary', 'Share with athlete'];
      return screen
        .getAllByText(/^(Add an observation|My summary|Share with athlete)$/)
        .map((n) => String(n.props.children))
        .find((t) => titles.includes(t));
    };
    const lead = { athlete_feedback: { can_write: true, feedback: null, is_minor: true } };
    const at = (mine: SummaryStatus['mine']): SummaryStatus[] => [{ athlete_id: 'a1', mine, signed: 0 }];

    it.each([
      ['watching, while the round runs', {}, null, {}, 'Add an observation'],
      ['the summary, once it is started', {}, at('draft'), {}, 'My summary'],
      ['the summary, in the round’s last week', { ends_on: '2026-10-24' }, at('none'), {}, 'My summary'],
      ['sharing, for the head coach who has signed', {}, at('signed'), lead, 'Share with athlete'],
      ['the signed summaries, for any other selector who has signed', {}, at('signed'), {}, 'My summary'],
      ['the summary, in a closed round', { closed: true }, at('none'), {}, 'My summary'],
    ] as const)('%s', async (_, over, statuses, rpcs, title) => {
      expect(await mainJob(over, statuses && [...statuses], rpcs)).toBe(title);
    });
  });

  it('still opens once the round is closed, to read a signed one', async () => {
    await openAthlete(true);
    expect(screen.queryByText('Add an observation')).toBeNull();
    await press('My summary');
    expect(screen.getByText('screen:assessments/summary')).toBeTruthy();
  });

  const SHEET: RoundSheet = {
    id: 'r1',
    name: '2027 selection phase',
    team_name: '17 & Under squad',
    starts_on: '2026-10-05',
    ends_on: '2026-11-29',
    closed: false,
    criteria: CRITERIA,
    today: TODAY,
    hidden: 0,
    athletes: ['a1', 'a2', 'a3', 'a4'].map((id, n) => ({
      id,
      name: `Athlete ${n + 1}`,
      is_minor: true,
      observations: 2,
      my_observations: 1,
      assessors: 1,
      groups_covered: 1,
      last_observed_on: '2026-10-16',
    })),
  };

  async function openRound(statuses: SummaryStatus[] | null, options: BackendOptions = {}) {
    await openScreen('coach', { 'assessments/round': RoundScreen }, '/assessments/round?id=r1', {}, {
      rpcs: { selection_round_sheet: SHEET, selection_round_summaries: statuses },
      ...options,
    });
  }

  it('asks where the round’s summaries stand', async () => {
    await openRound([]);
    expect(onlyRpcCall('selection_round_summaries')).toEqual({ p_round_id: 'r1' });
  });

  it('says in one line what each athlete needs next', async () => {
    await openRound([
      { athlete_id: 'a1', mine: 'signed', signed: 2 },
      { athlete_id: 'a2', mine: 'draft', signed: 0 },
      { athlete_id: 'a3', mine: 'none', signed: 1 },
    ]);
    expect(screen.getByText('Your summary is signed')).toBeTruthy();
    expect(screen.getByText('Your summary is a draft')).toBeTruthy();
    expect(screen.getAllByText('2 observations from 1 selector')).toHaveLength(2);
  });

  it('opens on the filter a to-do asked for, and on everyone if nobody is left in it', async () => {
    const open = (statuses: SummaryStatus[]) =>
      openScreen('coach', { 'assessments/round': RoundScreen }, '/assessments/round?id=r1&filter=unsigned', {}, {
        rpcs: { selection_round_sheet: { ...SHEET, ends_on: '2026-10-20' }, selection_round_summaries: statuses },
      });
    await open([{ athlete_id: 'a1', mine: 'signed', signed: 1 }]);
    expect(screen.queryByText('Athlete 1')).toBeNull();
    expect(screen.getByText('Athlete 2')).toBeTruthy();
    await open(['a1', 'a2', 'a3', 'a4'].map((athlete_id) => ({ athlete_id, mine: 'signed', signed: 1 })));
    expect(screen.getByText('Athlete 1')).toBeTruthy();
  });

  it('shows the head coach who is still to share with', async () => {
    await openRound(null, {
      rpcs: {
        selection_round_sheet: SHEET,
        selection_round_summaries: ['a1', 'a2'].map((athlete_id) => ({ athlete_id, mine: 'signed', signed: 1 })),
        selection_round_feedback: [{ athlete_id: 'a1', state: 'shared', seen: false }],
        i_lead_selection_round: true,
      },
    });
    expect(screen.getByText('Shared, not read yet')).toBeTruthy();
    await press('To share (1)');
    expect(screen.getByText('Athlete 2')).toBeTruthy();
    expect(screen.getByText('To share with the athlete')).toBeTruthy();
    expect(screen.queryByText('Athlete 1')).toBeNull();
  });

  it('goes straight to a new observation from the + beside an athlete', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await openRound([]);
    await fireEvent.press(screen.getByLabelText('Add an observation about Athlete 2'));
    expect(push).toHaveBeenLastCalledWith({ pathname: '/assessments/observe', params: { round: 'r1', athlete: 'a2' } });
    await press('Athlete 3');
    expect(push).toHaveBeenLastCalledWith({ pathname: '/assessments/athlete', params: { round: 'r1', athlete: 'a3' } });
    push.mockRestore();
  });

  it('offers no + on a closed round', async () => {
    await openScreen('coach', { 'assessments/round': RoundScreen }, '/assessments/round?id=r1', {}, {
      rpcs: { selection_round_sheet: { ...SHEET, closed: true }, selection_round_summaries: [] },
    });
    expect(screen.getByText('Athlete 1')).toBeTruthy();
    expect(screen.queryByLabelText(/^Add an observation about/)).toBeNull();
    expect(screen.queryByText(/Tap \+ to add an observation/)).toBeNull();
  });

  it('filters the list to athletes with nothing written, or a summary still to sign', async () => {
    const athletes = SHEET.athletes.map((a, n) => (n === 3 ? { ...a, observations: 0 } : a));
    await openScreen('coach', { 'assessments/round': RoundScreen }, '/assessments/round?id=r1', {}, {
      rpcs: {
        selection_round_sheet: { ...SHEET, athletes },
        selection_round_summaries: [
          { athlete_id: 'a1', mine: 'signed', signed: 1 },
          { athlete_id: 'a2', mine: 'draft', signed: 0 },
        ],
      },
    });
    expect(screen.getByText('All (4)')).toBeTruthy();
    await press('Nothing written (1)');
    expect(screen.getByText('Athlete 4')).toBeTruthy();
    expect(screen.queryByText('Athlete 1')).toBeNull();
    await press('Summary to sign (3)');
    expect(screen.queryByText('Athlete 1')).toBeNull();
    expect(screen.getByText('Athlete 2')).toBeTruthy();
    expect(screen.getByText('Athlete 4')).toBeTruthy();
    await press('All (4)');
    expect(screen.getByText('Athlete 1')).toBeTruthy();
  });

  it('offers no filter when every athlete has something written and no summary is started or due', async () => {
    await openRound([]);
    expect(screen.queryByText(/^All \(/)).toBeNull();
    expect(screen.queryByText('Find an athlete')).toBeNull();
  });

  it('finds an athlete by part of their name once the list is long', async () => {
    const names = ['Mia Chen', 'Ava Thompson', 'Zoe Williams', 'Ruby Patel', 'Ella Nguyen', 'Isla Brown', 'Amy Chen', 'Tia Rose', 'Kim Lee'];
    const athletes = names.map((name, n) => ({ ...SHEET.athletes[0], id: `b${n}`, name }));
    await openScreen('coach', { 'assessments/round': RoundScreen }, '/assessments/round?id=r1', {}, {
      rpcs: { selection_round_sheet: { ...SHEET, athletes }, selection_round_summaries: [] },
    });
    // Folded away until it's wanted.
    expect(screen.queryByPlaceholderText('Type part of a name')).toBeNull();
    await press('Find an athlete');
    await fill('Find an athlete', ' chen');
    expect(screen.getByText('Mia Chen')).toBeTruthy();
    expect(screen.getByText('Amy Chen')).toBeTruthy();
    expect(screen.queryByText('Ruby Patel')).toBeNull();
    await fill('Find an athlete', 'zzz');
    expect(screen.getByText('No athlete matches.')).toBeTruthy();
  });

  it('says nothing about summaries before anyone starts one, or with no answer', async () => {
    await openRound(null);
    expect(screen.getByText('Athlete 1')).toBeTruthy();
    expect(screen.queryByText(/summary/i)).toBeNull();
  });

  it('never asks about summaries when the round is refused', async () => {
    await openRound([], { rpcErrors: { selection_round_sheet: 'You are not one of this round’s selectors' } });
    expect(screen.getByText('You are not one of this round’s selectors')).toBeTruthy();
    expect(rpcCalls('selection_round_summaries')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// The criteria: recommendations

describe('the recommendations in the criteria', () => {
  /** A saved criteria set, or (with none) a new set from the netball example. */
  async function openCriteria(saved: Criteria | null = null) {
    await openScreen('admin', { index: placeholder('index'), 'admin/assessments/criteria': AdminCriteriaScreen }, '/', {}, {
      rpcs: {
        admin_criteria_set: saved && {
          id: 's1', name: 'Club criteria', version: 1, criteria: saved, for_all: true, for: [],
          for_label: 'Every squad and team', rounds: [], archived_at: null, events: [],
        },
        admin_save_criteria_set: 's1',
      },
    });
    await pushTo(saved ? '/admin/assessments/criteria?id=s1' : '/admin/assessments/criteria?start=example');
    await settle();
    await press(/^Recommendations · \d/);
  }
  const savedCriteria = () => onlyRpcCall('admin_save_criteria_set').p_criteria as Criteria;
  const save = () => press(/^Save( as version \d+)?$/);

  it('starts the netball example with the usual four', async () => {
    await openCriteria();
    await fill('Name', 'Netball');
    expect(screen.getByDisplayValue('Training partner')).toBeTruthy();
    expect(screen.queryByText('Use the usual four')).toBeNull();
    await save();
    expect(savedCriteria().recommendations).toEqual([
      'Final team',
      'Training partner',
      'Not selected this time',
      'More evidence needed',
    ]);
  });

  it('saves criteria from before recommendations as they are, with none', async () => {
    await openCriteria(GROUPS);
    expect(screen.getByText('Use the usual four')).toBeTruthy();
    await save();
    expect(savedCriteria()).toEqual(GROUPS);
  });

  it('adds the usual four to saved criteria in one press', async () => {
    await openCriteria(GROUPS);
    await press('Use the usual four');
    await save();
    expect(savedCriteria().recommendations).toHaveLength(4);
    expect(savedCriteria().groups).toEqual(GROUPS.groups);
  });

  it('renames, adds and removes them', async () => {
    await openCriteria(CRITERIA);
    await fill('Recommendation 2', 'Not yet');
    await press('Add a recommendation');
    await fill('Recommendation 3', 'Train on');
    await press('Add a recommendation');
    await press('Remove the last recommendation');
    await save();
    expect(savedCriteria().recommendations).toEqual(['Select', 'Not yet', 'Train on']);
  });

  it('won’t save one alone or an empty one, and sends nothing', async () => {
    await openCriteria(CRITERIA);
    await press('Remove the last recommendation');
    await save();
    expect(screen.getByText('Give selectors at least two recommendations to choose from, or none.')).toBeTruthy();
    await press('Add a recommendation');
    await save();
    expect(screen.getByText('Name each recommendation, or remove the empty one.')).toBeTruthy();
    expect(rpcCalls('admin_save_criteria_set')).toEqual([]);
  });

  it('stops offering more at eight, and removing the last two leaves none', async () => {
    await openCriteria({ ...GROUPS, recommendations: Array.from({ length: 8 }, (_, i) => `Choice ${i + 1}`) });
    expect(screen.queryByText('Add a recommendation')).toBeNull();
    clearCalls();
    await openCriteria(CRITERIA);
    await press('Remove the last recommendation');
    await press('Remove the last recommendation');
    expect(screen.queryByText('Remove the last recommendation')).toBeNull();
    await save();
    expect(savedCriteria().recommendations).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// An admin: who has signed

const ADMIN_SUMMARIES: AdminSummaries = {
  ends_on: '2026-11-29',
  closed: false,
  selectors: [
    { name: 'Casey Coach', on_panel: true, athletes: 14, signed: 14, signed_late: 0, drafts: 0, reopened: 1 },
    { name: 'Ola Selector', on_panel: true, athletes: 14, signed: 9, signed_late: 2, drafts: 3, reopened: 2 },
    { name: 'Drew Lapsed', on_panel: false, athletes: 14, signed: 1, signed_late: 0, drafts: 0, reopened: 0 },
  ],
  signed: [
    { id: 's1', selector_name: 'Casey Coach', athlete_name: 'Jordan Junior', signed_at: '2026-10-17T03:00:00Z', late: false },
    { id: 's2', selector_name: 'Ola Selector', athlete_name: null, signed_at: '2026-10-16T03:00:00Z', late: true },
  ],
  reopenings: [
    { selector_name: 'Casey Coach', athlete_name: 'Jordan Junior', by_name: 'Sample admin', at: '2026-10-15T02:00:00Z' },
    { selector_name: 'Ola Selector', athlete_name: null, by_name: 'Casey Coach', at: '2026-10-15T02:00:00Z' },
  ],
};

describe('who has signed, for an admin', () => {
  async function openSummaries(loaded: AdminSummaries | null = ADMIN_SUMMARIES, options: BackendOptions = {}) {
    await openScreen('admin', { 'admin/assessments/summaries': AdminSummariesScreen }, '/admin/assessments/summaries?id=r1', {}, {
      rpcs: { admin_selection_summaries: loaded },
      ...options,
    });
  }

  it('asks who has signed, and for no summary or assessment', async () => {
    await openSummaries();
    expect(assessmentRpcs()).toEqual(['admin_selection_summaries']);
    expect(onlyRpcCall('admin_selection_summaries')).toEqual({ p_round_id: 'r1' });
  });

  it('says it never shows what a summary says, and the round’s last day', async () => {
    await openSummaries();
    expect(screen.getByText(new RegExp(`never what a summary says\\. The round’s last day is\\s+${d('2026-11-29')}\\.`))).toBeTruthy();
  });

  it('counts each selector’s summaries: signed, late, in draft, not started and reopened', async () => {
    await openSummaries();
    expect(screen.getByText('Signed 14 of 14 · reopened once')).toBeTruthy();
    expect(screen.getByText('Signed 9 of 14, 2 after the last day · 3 in draft · 2 not started · reopened 2 times')).toBeTruthy();
    expect(screen.getByText('Drew Lapsed (not a selector now)')).toBeTruthy();
    expect(screen.getByText('Signed 1 of 14')).toBeTruthy();
  });

  it('lists each signed summary by selector and athlete with its day, and nothing it says', async () => {
    await openSummaries();
    // Folded under each selector until tapped.
    expect(screen.queryByText(/^About /)).toBeNull();
    await press('Casey Coach');
    expect(screen.getByText(`About Jordan Junior · signed ${d('2026-10-17')}`)).toBeTruthy();
    expect(screen.getAllByText(/^About /)).toHaveLength(1);
    await press('Ola Selector');
    expect(screen.getByText(`About an athlete · signed ${d('2026-10-16')}, after the last day`)).toBeTruthy();
    await press('Drew Lapsed (not a selector now)');
    expect(screen.getByText('Drew Lapsed has signed nothing yet.')).toBeTruthy();
    await press('Casey Coach');
    expect(screen.getAllByText(/^About /)).toHaveLength(1);
    expect(screen.queryByText(/standard|Passing|Recommend|Not selected|Strengths/)).toBeNull();
  });

  it('reopens one after confirming, then reads the list again', async () => {
    await openSummaries();
    await press('Casey Coach');
    await press('Reopen');
    expect(screen.getByText('Casey Coach can change this summary and must sign it again.')).toBeTruthy();
    expect(rpcCalls('reopen_assessment_summary')).toEqual([]);
    await press('Reopen Casey Coach’s summary about Jordan Junior');
    expect(onlyRpcCall('reopen_assessment_summary')).toEqual({ p_summary_id: 's1' });
    expect(rpcCalls('admin_selection_summaries')).toHaveLength(2);
  });

  it('names an unnamed athlete plainly when reopening', async () => {
    await openSummaries();
    await press('Ola Selector');
    await press('Reopen');
    await press('Reopen Ola Selector’s summary about this athlete');
    expect(onlyRpcCall('reopen_assessment_summary')).toEqual({ p_summary_id: 's2' });
  });

  it('shows the database’s refusal to reopen', async () => {
    await openSummaries(ADMIN_SUMMARIES, { rpcErrors: { reopen_assessment_summary: 'This summary isn’t signed' } });
    await press('Casey Coach');
    await press('Reopen');
    await press('Reopen Casey Coach’s summary about Jordan Junior');
    expect(screen.getByText('This summary isn’t signed')).toBeTruthy();
    expect(rpcCalls('admin_selection_summaries')).toHaveLength(1);
  });

  it('offers no reopening on a closed round, and says why', async () => {
    await openSummaries({ ...ADMIN_SUMMARIES, closed: true });
    expect(screen.getByText(/The round is closed, so a summary can’t be reopened\. Open the round again first\./)).toBeTruthy();
    await press('Casey Coach');
    expect(screen.getByText(`About Jordan Junior · signed ${d('2026-10-17')}`)).toBeTruthy();
    expect(screen.queryByText('Reopen')).toBeNull();
  });

  it('lists every reopening with who did it and when', async () => {
    await openSummaries();
    expect(screen.getByText(`Casey Coach about Jordan Junior: reopened by Sample admin on ${d('2026-10-15')}`)).toBeTruthy();
    expect(screen.getByText(`Ola Selector about an athlete: reopened by Casey Coach on ${d('2026-10-15')}`)).toBeTruthy();
  });

  it('says when nobody has signed, with no list of reopenings', async () => {
    await openSummaries({ ...ADMIN_SUMMARIES, signed: [], reopenings: [] });
    expect(screen.getByText('Nobody has signed a summary yet.')).toBeTruthy();
    expect(screen.queryByText('Reopened')).toBeNull();
  });

  it('shows why it couldn’t load', async () => {
    await openSummaries(null, { rpcErrors: { admin_selection_summaries: 'Only admins can see who has signed' } });
    expect(screen.getByText('Only admins can see who has signed')).toBeTruthy();
    expect(screen.queryByText('Casey Coach')).toBeNull();
  });

  it('reads it again on pull to refresh', async () => {
    await openSummaries();
    await pullToRefresh();
    expect(rpcCalls('admin_selection_summaries')).toHaveLength(2);
  });

  it('opens from the round’s set-up', async () => {
    const round: AdminRound = {
      id: 'r1',
      team_id: 't1',
      team_name: '17 & Under squad',
      season: 2027,
      name: '2027 selection phase',
      starts_on: '2026-10-05',
      ends_on: '2026-11-29',
      closed_at: null,
      created_at: '2026-10-04T01:00:00Z',
      athletes: 14,
      observations: 22,
      panel: [],
    };
    await openScreen(
      'admin',
      { 'admin/assessments/round': AdminRoundScreen, 'admin/assessments/summaries': placeholder('admin/assessments/summaries') },
      '/admin/assessments/round?id=r1',
      { teams: [{ id: 't1', name: '17 & Under squad', sort_order: 1, kind: 'squad', season: 2027, squad_id: null, selections_completed_at: null }] },
      { rpcs: { admin_selection_rounds: [round] } },
    );
    await press('Reports');
    expect(screen.getByText(/What a summary says stays with the selectors\./)).toBeTruthy();
    expect(assessmentRpcs()).not.toContain('admin_selection_summaries');
    await press('Summaries signed');
    expect(screen.getByText('screen:admin/assessments/summaries')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// The audit report

describe('summaries in the Selection audit report', () => {
  const AUDIT = {
    round: {
      id: 'r1',
      name: '2027 selection phase',
      team_name: '17 & Under squad',
      season: 2027,
      starts_on: '2026-10-05',
      ends_on: '2026-11-29',
      opened_at: '2026-10-04T01:00:00Z',
      opened_by_name: 'Sample admin',
      closed_at: null,
      closed_by_name: null,
      criteria_groups: 2,
      criteria_items: 3,
      athletes: 0,
      observations: 0,
      today: TODAY,
    },
    panel: [],
    selectors: [],
    athletes: [],
  } as unknown as SelectionAudit;

  async function openAudit(summaries: AdminSummaries | null, options: BackendOptions = {}) {
    await openScreen('admin', { 'admin/assessments/audit': AdminAuditScreen }, '/admin/assessments/audit?id=r1', {}, {
      rpcs: { admin_selection_audit: AUDIT, admin_selection_summaries: summaries },
      ...options,
    });
  }

  it('asks who has signed for that round', async () => {
    await openAudit(ADMIN_SUMMARIES);
    expect(onlyRpcCall('admin_selection_summaries')).toEqual({ p_round_id: 'r1' });
  });

  it('shows each selector’s counts and every reopening', async () => {
    await openAudit(ADMIN_SUMMARIES);
    await press('Summaries');
    expect(screen.getByText('Signed late: 2')).toBeTruthy();
    await press('Summaries reopened');
    expect(screen.getAllByText('Reopened by: Sample admin')).toHaveLength(1);
  });

  it('leaves the part out when there is no answer, as from a database not yet updated', async () => {
    await openAudit(null);
    expect(screen.getByText('The round')).toBeTruthy();
    expect(screen.queryByText('Summaries')).toBeNull();
  });

  it('puts the counts in the PDF, and nothing a summary says', async () => {
    await openAudit(ADMIN_SUMMARIES);
    await fireEvent.press(screen.getByText('Export PDF'));
    await settle();
    const pdf = readPdf(written[0].bytes);
    expect(pdf.text).toContain('Summaries reopened');
    expect(pdf.text).toContain('Drew Lapsed (not a selector now)');
    expect(pdf.text).not.toMatch(/Meets standard|Passing|Not selected this time/);
  });

  it('never asks who has signed when the audit is refused', async () => {
    await openAudit(ADMIN_SUMMARIES, { rpcErrors: { admin_selection_audit: 'Only admins can build the audit report' } });
    expect(rpcCalls('admin_selection_summaries')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Home

describe('the to-do to sign summaries', () => {
  const TODO: SelectionTodo = {
    kind: 'summaries',
    round_id: 'r1',
    round_name: '2027 selection phase',
    milestone_id: null,
    title: null,
    due_on: '2026-10-22',
    athletes: 4,
    for_admin: false,
  };

  async function openHome(who: Who) {
    await openScreen(who, { index: HomeScreen, 'assessments/round': placeholder('assessments/round') }, '/', {}, {
      rpcs: { my_selection_todos: [TODO] },
    });
  }

  it('tells a panel member how many summaries they still have to sign, opening the round', async () => {
    await openHome('coach');
    expect(screen.getByText('Sign your 4 summaries: 2027 selection phase')).toBeTruthy();
    expect(screen.getByText(new RegExp(`The round ends ${d('2026-10-22')}`))).toBeTruthy();
    await press('Sign your 4 summaries: 2027 selection phase');
    expect(screen.getByText('screen:assessments/round')).toBeTruthy();
  });

  it.each<PersonaName>(['athlete', 'guardian', 'manager', 'committee', 'physio'])('never shows it to %s', async (who) => {
    await openHome(who);
    expect(screen.queryByText(/Sign your/)).toBeNull();
  });

  it('shows nothing while the feature is off', async () => {
    setClubFeatures({});
    await openHome('coach');
    expect(screen.queryByText(/Sign your/)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Internal notes (part 6): beside a criterion, for the panel and auditors only

describe('internal notes in a summary', () => {
  async function openSummary(loaded: AssessmentSummary) {
    await openScreen('coach', { 'assessments/summary': SummaryScreen }, '/assessments/summary?round=r1&athlete=a1', {}, {
      rpcs: { my_assessment_summary: loaded },
    });
  }

  it('shows no note field until one is asked for, then says who sees it', async () => {
    await openSummary(summary());
    await press('Technical ability (1 of 2)');
    expect(screen.queryByText('Internal note')).toBeNull();
    expect(screen.getAllByText('Add an internal note')).toHaveLength(2);
    await fireEvent.press(screen.getByLabelText('Add an internal note: Catching'));
    await settle(2);
    expect(screen.getByText('Internal note')).toBeTruthy();
    expect(
      screen.getByText('Only the selectors and this round’s auditors see this. It is never shown to the athlete or parents.'),
    ).toBeTruthy();
    expect(screen.getAllByText('Add an internal note')).toHaveLength(1);
  });

  it('says what the head coach can release, and that notes never are', async () => {
    await openSummary(summary());
    await goOn(2);
    expect(
      screen.getByText(/Strengths, development priorities, comments and your recommendation can be released to the\s+athlete by the head coach\. Internal notes never are\./),
    ).toBeTruthy();
  });

  it('saves a note trimmed, drops an empty one, and counts notes on the folded group', async () => {
    await openSummary(summary());
    await press('Technical ability (1 of 2)');
    await fireEvent.press(screen.getByLabelText('Add an internal note: Catching'));
    await settle(2);
    await fireEvent.changeText(screen.getByLabelText('Internal note: Catching'), '  Late to three sessions ');
    await settle(2);
    await fireEvent.press(screen.getByLabelText('Add an internal note: Passing'));
    await settle(2);
    expect(screen.getByText('Technical ability (1 of 2) · 1 internal note')).toBeTruthy();
    await press('Next');
    expect(onlyRpcCall('save_assessment_summary')).toMatchObject({
      p_notes: [{ item_key: 'catching', note: 'Late to three sessions' }],
    });
  });

  it('opens a saved note in its field', async () => {
    await openSummary(summary({ mine: { ...MINE, notes: [{ item_key: 'passing', note: 'Saved note' }] } }));
    expect(screen.getByText('Technical ability (1 of 2) · 1 internal note')).toBeTruthy();
    await press('Technical ability (1 of 2) · 1 internal note');
    expect(screen.getByDisplayValue('Saved note')).toBeTruthy();
  });

  it('shows each selector’s note under the criterion once signed, including a criterion with only a note', async () => {
    await openSummary(
      summary({
        mine: { ...SIGNED, notes: [{ item_key: 'passing', note: 'Spoke to her on 3 Dec' }] },
        others: [{ ...OTHER, notes: [{ item_key: 'accepts-feedback', note: 'Only a note here' }], ratings: [] }],
        others_signed: 1,
      }),
    );
    expect(screen.getByText(/Internal notes are for the selectors and this round’s auditors\. They are never shared with an athlete\./)).toBeTruthy();
    await press('Technical ability (1 of 2)');
    expect(screen.getByText('Casey Coach, internal note: Spoke to her on 3 Dec')).toBeTruthy();
    await press('Coachability (1 of 1)');
    expect(screen.getByText('Ola Selector, internal note: Only a note here')).toBeTruthy();
  });

  it('leaves notes out of the PDF and says so', async () => {
    await openSummary(
      summary({ mine: { ...SIGNED, notes: [{ item_key: 'passing', note: 'NOTE-pdf-never' }] }, others: [OTHER], others_signed: 1 }),
    );
    await fireEvent.press(screen.getByText('Export PDF'));
    await settle();
    const pdf = readPdf(written[0].bytes);
    expect(pdf.text).not.toContain('NOTE-pdf-never');
    expect(pdf.text).toContain('Internal notes are not in this copy');
  });
});
