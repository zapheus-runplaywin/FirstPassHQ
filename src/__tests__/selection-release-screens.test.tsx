/**
 * Selection rounds, part 5 (share parts of a signed summary): the
 * summary's half of Share with athlete, sharing with everyone signed, the athlete's and parent's row
 * under Selection, and the assessment screen they read, which has nothing to
 * type into or press but folding a group. What is released, and to whom, is
 * the database's call (supabase/tests/selection-release.sql).
 */
import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import ShareScreen from '@/app/assessments/feedback';
import ReleaseScreen from '@/app/assessments/release';
import SelectionAssessmentScreen from '@/app/selection-assessment';
import SelectionScreen from '@/app/selection';
import { makeCriteria, type AthleteFeedback, type AthleteRelease, type ReleasedAssessment, type RoundSheet } from '@/lib/assessments';

import { clearCalls, fieldLabelled, onlyRpcCall, rpcCalls, rpcNames } from './helpers/calls';
import { openScreen, resetClub, setClubFeatures, settle, type BackendOptions } from './helpers/harness';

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


jest.setTimeout(20000);

beforeEach(() => {
  resetClub();
  setClubFeatures({ selectionAssessments: true });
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

const CRITERIA = makeCriteria([
  { name: 'Technical ability', items: ['Passing', 'Catching'] },
  { name: 'Mental', items: ['Focus'] },
]);
const [TECH, MENTAL] = CRITERIA.groups;

function release(extra: Partial<AthleteRelease> = {}): AthleteRelease {
  return {
    round_id: 'r1',
    round_name: 'Trials',
    phase: 1,
    round_number: 2,
    team_name: '17 & Under squad',
    criteria_set_name: 'Junior criteria',
    closed: false,
    criteria: CRITERIA,
    athlete_id: 'a1',
    athlete_name: 'Mia Chen',
    is_minor: true,
    can_release: true,
    my_summary_signed: true,
    my_name: 'Casey Coach',
    summary: {
      ratings: [{ item_key: TECH.items[0].key, rating: 2 }],
      recommendation: 'Select',
      strengths: 'Reads the play',
      priorities: 'Left-hand pass',
      comments: '',
    },
    release: null,
    ...extra,
  };
}

const OTHER = {
  id: 's2', author_name: 'Ola Selector', signed_at: '2026-10-12T01:00:00Z', ratings: [], recommendation: 'More evidence needed',
  strengths: 'OTHER-strength', priorities: 'OTHER-priority', comments: 'OTHER-comment', notes: [{ item_key: TECH.items[0].key, note: 'OTHER-note' }],
};

async function openShare(
  r: AthleteRelease | null = release(),
  { feedback = null as AthleteFeedback['feedback'], can_write = true, ...options }: { feedback?: AthleteFeedback['feedback']; can_write?: boolean } & BackendOptions = {},
) {
  await openScreen(
    'coach',
    { 'assessments/feedback': ShareScreen, 'assessments/summary': placeholder('assessments/summary') },
    '/assessments/feedback?round=r1&athlete=a1',
    {},
    {
      rpcs: {
        athlete_feedback: {
          round_id: 'r1', round_name: 'Trials', closed: r?.closed ?? false, athlete_id: 'a1', athlete_name: 'Mia Chen', is_minor: true, can_write, feedback,
        },
        athlete_release: r,
        selection_round_sheet: { athletes: [{ id: 'a1', name: 'Mia Chen' }, { id: 'a2', name: 'Ella' }, { id: 'a3', name: 'Priya' }] },
        selection_round_feedback: [],
        selection_round_releases: [{ athlete_id: 'a2', seen: false }],
        my_assessment_summary: { others: [OTHER] },
        share_with_athlete: null,
        take_back_from_athlete: null,
      },
      ...options,
    },
  );
}

const ADD = 'Add parts of my signed summary';
const tick = async (label: string) => {
  await fireEvent.press(screen.getByLabelText(label));
  await settle(2);
};
const PARTS = { groups: [TECH.key], strengths: true, priorities: true, comments: false, recommendation: false };

describe('adding parts of the head coach’s signed summary to what is shared', () => {
  it('asks for that athlete in that round', async () => {
    await openShare();
    expect(onlyRpcCall('athlete_release')).toEqual({ p_round_id: 'r1', p_athlete_id: 'a1' });
  });

  it('needs their own summary signed first, and doesn’t ask for the others’ until it is', async () => {
    await openShare(release({ summary: null, my_summary_signed: false }));
    expect(screen.queryByLabelText(ADD)).toBeNull();
    expect(rpcNames()).not.toContain('my_assessment_summary');
    expect(screen.queryByText(/What the other selectors signed/)).toBeNull();
    await press('Open my summary');
    expect(screen.getByText('screen:assessments/summary')).toBeTruthy();
  });

  it('adds none of the summary until the head coach chooses to', async () => {
    await openShare();
    expect(screen.getByLabelText(ADD).props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.queryByLabelText('Strengths')).toBeNull();
  });

  it('then starts with ratings, strengths and priorities ticked, and empty parts greyed', async () => {
    await openShare();
    await tick(ADD);
    const ticked = (label: string) => screen.getByLabelText(label).props.accessibilityState;
    expect(ticked('Ratings')).toMatchObject({ checked: true });
    expect(ticked('Strengths')).toMatchObject({ checked: true });
    expect(ticked('Development priorities')).toMatchObject({ checked: true });
    expect(ticked('Recommendation')).toMatchObject({ checked: false });
    expect(ticked('Comments')).toMatchObject({ checked: false, disabled: true });
    expect(screen.getByText('Nothing written')).toBeTruthy();
    expect(screen.getByText('Off unless you tick it')).toBeTruthy();
    expect(screen.getByText('1 of 2 groups')).toBeTruthy();
  });

  it('says the head coach’s internal notes are never shared, with no tick for them', async () => {
    await openShare(release({ notes_count: 2 }));
    await tick(ADD);
    expect(screen.getByText('Your 2 internal notes are never shared.')).toBeTruthy();
    expect(screen.queryByLabelText(/internal note/i)).toBeNull();
  });

  it('says how many groups have no step when choosing groups', async () => {
    await openShare();
    await tick(ADD);
    await press('Choose groups');
    expect(screen.getByLabelText(TECH.name)).toBeTruthy();
    expect(screen.queryByLabelText(MENTAL.name)).toBeNull();
    expect(screen.getByText('1 group has no step in your summary')).toBeTruthy();
  });

  it('previews what Mia will see, and changes with the ticks', async () => {
    await openShare();
    await tick(ADD);
    await press('See it as Mia Chen will');
    expect(screen.getByText('Reads the play')).toBeTruthy();
    expect(screen.queryByText('Select')).toBeNull();
    await tick('Strengths');
    expect(screen.queryByText('Reads the play')).toBeNull();
    await tick('Recommendation');
    expect(screen.getByText('Select')).toBeTruthy();
  });

  it('shares the words and the ticked parts together, only after the confirm', async () => {
    await openShare();
    await fireEvent.changeText(fieldLabelled('What went well'), ' Great hands ');
    await tick(ADD);
    await press('Share with Mia Chen');
    expect(rpcNames()).not.toContain('share_with_athlete');
    await press('Share now');
    expect(onlyRpcCall('share_with_athlete')).toEqual({
      p_round_id: 'r1', p_athlete_id: 'a1', p_went_well: 'Great hands', p_work_on: '', p_parts: PARTS,
    });
    expect(rpcNames()).not.toContain('save_assessment_feedback');
  });

  it('shares part of the summary with no words, and refuses with nothing ticked', async () => {
    await openShare();
    await tick(ADD);
    for (const label of ['Ratings', 'Strengths', 'Development priorities']) await tick(label);
    await press('Share with Mia Chen');
    await press('Share now');
    expect(screen.getByText('Tick at least one part of your summary to share')).toBeTruthy();
    expect(rpcNames()).not.toContain('share_with_athlete');
    await tick('Strengths');
    await press('Share now');
    expect(onlyRpcCall('share_with_athlete')).toMatchObject({ p_went_well: '', p_parts: { ...PARTS, groups: [], priorities: false } });
  });

  it('shows the database’s refusal, and keeps the words and ticks', async () => {
    await openShare(release(), { rpcErrors: { share_with_athlete: 'Only the head coach can share with this athlete' } });
    await fireEvent.changeText(fieldLabelled('What went well'), 'Great hands');
    await tick(ADD);
    await press('Share with Mia Chen');
    await press('Share now');
    expect(screen.getByText('Only the head coach can share with this athlete')).toBeTruthy();
    expect(screen.getByDisplayValue('Great hands')).toBeTruthy();
    expect(screen.getByLabelText('Strengths').props.accessibilityState).toMatchObject({ checked: true });
  });

  it('folds what the other selectors signed, for the head coach to draw on, never their notes or comments', async () => {
    await openShare();
    await press('What the other selectors signed (1)');
    expect(screen.getByText('Ola Selector: More evidence needed')).toBeTruthy();
    expect(screen.getByText('Strengths: OTHER-strength')).toBeTruthy();
    expect(screen.getByText('To help you write. Mia Chen never sees another selector’s words.')).toBeTruthy();
    expect(screen.queryByText(/OTHER-note|OTHER-comment/)).toBeNull();
  });

  it('puts none of another selector’s words in what is shared or previewed', async () => {
    await openShare();
    await tick(ADD);
    await tick('Recommendation');
    await press('See it as Mia Chen will');
    // Once, in the fold: the preview has only the head coach's own.
    expect(screen.queryAllByText(/OTHER-strength/, { includeHiddenElements: true })).toHaveLength(1);
    await press('Share with Mia Chen');
    await press('Share now');
    expect(JSON.stringify(rpcCalls('share_with_athlete'))).not.toMatch(/OTHER/);
  });

  it('moves on past an athlete who already has part of a summary', async () => {
    await openShare();
    expect(screen.getByText('Next: Priya')).toBeTruthy();
  });

  const SHARED = {
    parts: { groups: [TECH.key], strengths: true, priorities: false, comments: false, recommendation: false },
    released_at: '2026-10-14T01:00:00Z',
    released_by_name: 'Casey Coach',
    seen_at: null as string | null,
  };
  const WORDS = {
    went_well: 'Great hands', work_on: '', author_name: 'Casey Coach', shared_at: '2026-10-14T01:00:00Z', seen_at: null, updated_at: '2026-10-14T01:00:00Z',
  };

  it('shows the parts shared with everyone, and still lets the head coach add words', async () => {
    await openShare(release({ release: SHARED }));
    expect(screen.getByText('Ratings for 1 of 2 groups, strengths')).toBeTruthy();
    expect(screen.queryByLabelText(ADD)).toBeNull();
    await fireEvent.changeText(fieldLabelled('What to work on'), 'Left hand');
    await press('Share with Mia Chen');
    await press('Share now');
    expect(onlyRpcCall('share_with_athlete')).toEqual({
      p_round_id: 'r1', p_athlete_id: 'a1', p_went_well: '', p_work_on: 'Left hand', p_parts: null,
    });
  });

  it('adds the summary after the words, leaving the words as they are', async () => {
    await openShare(release(), { feedback: WORDS });
    expect(screen.queryByText('Share with Mia Chen')).toBeNull();
    await tick(ADD);
    await press('Share with Mia Chen');
    await press('Share now');
    expect(onlyRpcCall('share_with_athlete')).toEqual({
      p_round_id: 'r1', p_athlete_id: 'a1', p_went_well: null, p_work_on: null, p_parts: PARTS,
    });
  });

  it('takes back both in one go after a warning', async () => {
    await openShare(release({ release: SHARED }), { feedback: WORDS });
    expect(screen.queryByText('Share with Mia Chen')).toBeNull();
    await press('Take back to change');
    expect(screen.getByText(/will no longer see this until you share it again/)).toBeTruthy();
    expect(rpcNames()).not.toContain('take_back_from_athlete');
    await press('Take it back');
    expect(onlyRpcCall('take_back_from_athlete')).toEqual({ p_round_id: 'r1', p_athlete_id: 'a1' });
  });

  it('says when it was first read', async () => {
    await openShare(release({ release: { ...SHARED, seen_at: '2026-10-15T01:00:00Z' } }));
    expect(screen.getByText(/^Shared .* · first read /)).toBeTruthy();
  });

  it('is read only once the round is closed', async () => {
    await openShare(release({ closed: true, can_release: false, release: SHARED }), { can_write: false });
    expect(screen.getByText('Ratings for 1 of 2 groups, strengths')).toBeTruthy();
    expect(screen.queryByText('Take back to change')).toBeNull();
  });

  it('shows another selector which parts were shared, with nothing to press', async () => {
    await openShare(release({ can_release: false, summary: null, release: SHARED }), { can_write: false });
    expect(screen.getByText('Ratings for 1 of 2 groups, strengths')).toBeTruthy();
    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.queryAllByRole('checkbox')).toEqual([]);
    expect(rpcNames()).not.toContain('my_assessment_summary');
  });
});

describe('sharing with everyone signed', () => {
  const SHEET = {
    id: 'r1', name: 'Trials', team_name: '17 & Under squad', starts_on: '2026-10-05', ends_on: '2026-11-29', closed: false,
    criteria: CRITERIA, today: '2026-10-18', hidden: 0, phase: 1, round_number: 2,
    athletes: ['a1', 'a2', 'a3', 'a4'].map((id, n) => ({
      id, name: `Athlete ${n + 1}`, is_minor: true, observations: 1, my_observations: 1, assessors: 1, groups_covered: 1, last_observed_on: null,
    })),
  } as unknown as RoundSheet;

  it('counts who will get it, who already has and who isn’t signed, asks the head coach to talk first, and shares it', async () => {
    await openScreen('coach', { 'assessments/release': ReleaseScreen }, '/assessments/release?round=r1', {}, {
      rpcs: {
        selection_round_sheet: SHEET,
        selection_round_summaries: [
          { athlete_id: 'a1', mine: 'signed', signed: 1 },
          { athlete_id: 'a2', mine: 'signed', signed: 1 },
          { athlete_id: 'a3', mine: 'signed', signed: 1 },
          { athlete_id: 'a4', mine: 'draft', signed: 0 },
        ],
        selection_round_releases: [{ athlete_id: 'a3', seen: false }],
        release_assessments: 2,
      },
    });
    expect(screen.getByText('Will be shared: 2 athletes')).toBeTruthy();
    expect(screen.getByText('Already shared: 1 (not changed)')).toBeTruthy();
    expect(screen.getByText('Not signed yet: 1')).toBeTruthy();
    await press('Share with 2 athletes');
    expect(screen.getByText(/^Talk to both athletes before you share.* The verified parents of under 18s read theirs at the same time\./)).toBeTruthy();
    clearCalls();
    await press('Share now');
    expect(onlyRpcCall('release_assessments')).toEqual({
      p_round_id: 'r1',
      p_parts: { groups: [TECH.key, MENTAL.key], strengths: true, priorities: true, comments: false, recommendation: false },
    });
    expect(screen.getByText('Shared with 2 athletes.')).toBeTruthy();
  });
});

function released(extra: Partial<ReleasedAssessment> = {}): ReleasedAssessment {
  return {
    round_id: 'r1', round_name: 'Trials', phase: 1, round_number: 2, team_name: '17 & Under squad',
    criteria_set_name: 'Senior criteria', athlete_id: 'a1', athlete_name: 'Mia Chen', is_me: true,
    from_name: 'Sam Rivera', released_on: '2026-10-14', is_new: true,
    strengths: 'Reads the play', priorities: 'Left-hand pass', comments: null, recommendation: null,
    groups: [
      { name: 'Technical ability', scale: ['Below standard', 'Meets standard', 'Exceeds standard'], items: [{ name: 'Passing', step: 'Meets standard' }] },
      { name: 'Mental', scale: ['Below standard', 'Meets standard', 'Exceeds standard'], items: [{ name: 'Focus', step: 'Exceeds standard' }] },
    ],
    ...extra,
  };
}

describe('a released assessment, for the athlete and their parents', () => {
  async function openSelection(who: 'athlete' | 'guardian', list: ReleasedAssessment[]) {
    await openScreen(who, { selection: SelectionScreen, 'selection-assessment': placeholder('selection-assessment') }, '/selection', {}, {
      rpcs: { my_selection_info: [], my_selection_feedback: [], my_released_assessments: list },
    });
  }

  it('puts the athlete’s row first, with New, and opens it', async () => {
    await openSelection('athlete', [released()]);
    expect(screen.getByText('Your assessment · New')).toBeTruthy();
    expect(screen.getByText(/^From Sam Rivera, /)).toBeTruthy();
    await press('Your assessment · New');
    expect(screen.getByText('screen:selection-assessment')).toBeTruthy();
  });

  it('names a parent’s child, and drops New once read', async () => {
    await openSelection('guardian', [released({ is_me: false, is_new: false })]);
    expect(screen.getByText('Mia Chen’s assessment')).toBeTruthy();
  });

  async function openAssessment(list: ReleasedAssessment[], who: 'athlete' | 'guardian' = 'athlete') {
    await openScreen(who, { 'selection-assessment': SelectionAssessmentScreen }, '/selection-assessment?round=r1&athlete=a1', {}, {
      rpcs: { my_released_assessments: list, mark_assessment_release_seen: null },
    });
  }

  it('shows the released parts, the first group open, and marks it read once', async () => {
    await openAssessment([released()]);
    expect(screen.getByText('Your assessment')).toBeTruthy();
    expect(screen.getByText('Trials · Phase 1, Round 2 · Senior criteria')).toBeTruthy();
    expect(screen.getByText('Reads the play')).toBeTruthy();
    expect(screen.getByText('Left-hand pass')).toBeTruthy();
    expect(screen.queryByText('Recommendation')).toBeNull();
    expect(screen.getByText('Passing: Meets standard')).toBeTruthy();
    expect(screen.queryByText('Focus: Exceeds standard')).toBeNull();
    expect(screen.getByText('You can’t reply here. Talk to your coach if you have a question.')).toBeTruthy();
    expect(rpcCalls('mark_assessment_release_seen')).toEqual([{ p_round_id: 'r1', p_athlete_id: 'a1' }]);
  });

  it('has nothing to type into and nothing to press but folding a group', async () => {
    await openAssessment([released()]);
    expect(screen.container.queryAll((n) => n.type === 'TextInput')).toHaveLength(0);
    const buttons = screen.queryAllByRole('button');
    expect(buttons.map((b) => b.props.accessibilityState?.expanded !== undefined)).toEqual(buttons.map(() => true));
    await press('Mental · 1');
    expect(screen.getByText('Focus: Exceeds standard')).toBeTruthy();
  });

  it('shows no note even if one were wrongly sent with it', async () => {
    const wrong = { ...released(), notes: [{ item_key: 'passing', note: 'NOTE-7f3a-never-released' }] } as ReleasedAssessment;
    await openAssessment([wrong]);
    expect(screen.queryByText(/NOTE-7f3a/)).toBeNull();
    expect(screen.queryByText(/internal note/i)).toBeNull();
  });

  it('shows a parent their child’s', async () => {
    await openAssessment([released({ is_me: false })], 'guardian');
    expect(screen.getByText('Mia Chen’s assessment')).toBeTruthy();
  });

  it('says when it has been taken back', async () => {
    await openAssessment([]);
    expect(screen.getByText('This assessment isn’t shared now.')).toBeTruthy();
  });
});
