/**
 * Selection feedback (phase 4): the small rules the screens share. Who may
 * write or read feedback is the database's call
 * (supabase/tests/selection-feedback.sql).
 */
import {
  MAX_FEEDBACK_TEXT,
  feedbackAuditSection,
  feedbackHeading,
  feedbackProblem,
  nextForFeedback,
  selectionAuditReport,
  selectionInfoLabel,
  shareEveryoneWarning,
  shareProblem,
  shareWarning,
  sharedStatusLine,
  type FeedbackStatus,
  type ReleaseParts,
  type SelectionAudit,
  type SelectionInfo,
  type SharedFeedback,
  type SheetAthlete,
} from '@/lib/assessments';
import { formatDateString } from '@/lib/injuries';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useFeature: jest.fn() }));

const athletes = ['a1', 'a2', 'a3'].map((id) => ({ id, name: id }) as SheetAthlete);
const status = (athlete_id: string, state: 'draft' | 'shared'): FeedbackStatus => ({ athlete_id, state, seen: false });

const NO_PARTS: ReleaseParts = { groups: [], strengths: false, priorities: false, comments: false, recommendation: false };

describe('feedbackProblem and shareProblem', () => {
  const words = (wentWell: string, workOn = '') => ({ wentWell, workOn });

  it('lets a draft be empty', () => {
    expect(feedbackProblem('', '')).toBeNull();
  });

  it('needs words in one box, or part of the summary, to share', () => {
    expect(shareProblem(words('  ', '\n'), null)).toBe('Write something, or add part of your summary, before you share');
    expect(shareProblem(words('Good hands'), null)).toBeNull();
    expect(shareProblem(words('', 'Footwork'), null)).toBeNull();
    expect(shareProblem(words(''), { ...NO_PARTS, strengths: true })).toBeNull();
  });

  it('needs a tick once part of the summary is being added, even with words', () => {
    expect(shareProblem(words('Good hands'), NO_PARTS)).toBe('Tick at least one part of your summary to share');
  });

  it('keeps each box to the limit, draft or not', () => {
    const long = 'x'.repeat(MAX_FEEDBACK_TEXT + 1);
    expect(feedbackProblem(long, '')).toBe('Keep each box to 1000 characters');
    expect(shareProblem(words('', long), null)).toBe('Keep each box to 1000 characters');
    expect(shareProblem(words('x'.repeat(MAX_FEEDBACK_TEXT), 'x'.repeat(MAX_FEEDBACK_TEXT)), null)).toBeNull();
  });
});

describe('sharedStatusLine', () => {
  const words = (state: 'draft' | 'shared', seen = false) => ({ state, seen });

  it('says nothing with nothing written or shared', () => {
    expect(sharedStatusLine(undefined, undefined)).toBeNull();
  });

  it('tells a draft from shared, and shared from read', () => {
    expect(sharedStatusLine(words('draft'), undefined)).toBe('A draft to share');
    expect(sharedStatusLine(words('shared'), undefined)).toBe('Shared, not read yet');
    expect(sharedStatusLine(words('shared', true), undefined)).toBe('Shared and read');
    expect(sharedStatusLine(undefined, { seen: false })).toBe('Shared, not read yet');
    expect(sharedStatusLine(undefined, { seen: true })).toBe('Shared and read');
  });

  it('is read only once the words and the summary both are', () => {
    expect(sharedStatusLine(words('shared', true), { seen: false })).toBe('Shared, partly read');
    expect(sharedStatusLine(words('shared', true), { seen: true })).toBe('Shared and read');
    // A draft of the words beside a shared summary isn't counted as unread.
    expect(sharedStatusLine(words('draft'), { seen: true })).toBe('Shared and read');
  });
});

describe('shareWarning', () => {
  it('asks the head coach to talk first, and names an under 18’s verified parents and guardians as readers', () => {
    expect(shareWarning({ athlete_name: 'Jordan', is_minor: true })).toBe(
      'Talk to Jordan before you share, so nobody hears it from the app first. Jordan and their verified parents and guardians are told there’s something new, and read it at the same time. Nobody can reply in the app. You can take it back to change it.',
    );
  });

  it('names only an adult athlete, and copes with no name', () => {
    expect(shareWarning({ athlete_name: 'Kai', is_minor: false })).not.toMatch(/parents/);
    expect(shareWarning({ athlete_name: null, is_minor: false })).toMatch(/^Talk to the athlete before you share.*The athlete is told/);
  });

  it('says the same before sharing with everyone', () => {
    expect(shareEveryoneWarning(1)).toMatch(/^Talk to the athlete before you share/);
    expect(shareEveryoneWarning(4)).toMatch(/^Talk to all 4 athletes before you share.*verified parents of under 18s/);
  });
});

describe('nextForFeedback', () => {
  it('is the next athlete down the list with nothing shared', () => {
    expect(nextForFeedback(athletes, [], 'a1')?.id).toBe('a2');
    expect(nextForFeedback(athletes, [status('a2', 'shared')], 'a1')?.id).toBe('a3');
  });

  it('skips an athlete with part of a summary shared', () => {
    expect(nextForFeedback(athletes, [], 'a1', [{ athlete_id: 'a2', seen: false }])?.id).toBe('a3');
  });

  it('counts a draft as still to share', () => {
    expect(nextForFeedback(athletes, [status('a2', 'draft')], 'a1')?.id).toBe('a2');
  });

  it('wraps round to the top', () => {
    expect(nextForFeedback(athletes, [status('a1', 'draft')], 'a3')?.id).toBe('a1');
    expect(nextForFeedback(athletes, [status('a3', 'shared')], 'a2')?.id).toBe('a1');
  });

  it('is never the athlete on screen, and null when everyone else’s is shared', () => {
    expect(nextForFeedback(athletes, [status('a2', 'shared'), status('a3', 'shared')], 'a1')).toBeNull();
    expect(nextForFeedback([athletes[0]], [], 'a1')).toBeNull();
    expect(nextForFeedback([], [], 'a1')).toBeNull();
  });

  it('starts from the top for an athlete who isn’t on the list', () => {
    expect(nextForFeedback(athletes, [], 'gone')?.id).toBe('a1');
  });
});

describe('feedbackHeading', () => {
  const feedback = { is_me: true, athlete_name: 'Jordan' } as SharedFeedback;

  it('speaks to the athlete, and names a child to a parent', () => {
    expect(feedbackHeading(feedback)).toBe('Feedback for you');
    expect(feedbackHeading({ ...feedback, is_me: false })).toBe('Feedback for Jordan');
    expect(feedbackHeading({ ...feedback, is_me: false, athlete_name: null })).toBe('Feedback for your child');
  });
});

describe('selectionInfoLabel with feedback', () => {
  const info = {
    round_id: 'r1',
    round_name: 'Trials',
    dates: [{ title: 'Teams named', due_on: '2026-10-28', done: false }],
  } as SelectionInfo;

  it('leads with feedback from an open round, or with no round open', () => {
    expect(selectionInfoLabel([info], '2026-10-18', [{ round_id: 'r1' }])).toBe('Feedback from the coach');
    expect(selectionInfoLabel([], '2026-10-18', [{ round_id: 'r0' }])).toBe('Feedback from the coach');
  });

  it('names the child on a parent’s card', () => {
    expect(selectionInfoLabel([], '2026-10-18', [{ round_id: 'r1', is_me: false, athlete_name: 'Jordan' }])).toBe(
      'Feedback from the coach for Jordan',
    );
    expect(selectionInfoLabel([], '2026-10-18', [{ round_id: 'r1', is_me: false, athlete_name: null }])).toBe('Feedback from the coach');
  });

  it('keeps to the open round when the feedback is from an earlier one', () => {
    expect(selectionInfoLabel([info], '2026-10-18', [{ round_id: 'r0' }])).toBe(
      `Trials · next: Teams named, ${formatDateString('2026-10-28')}`,
    );
  });

  it('is as before with no feedback', () => {
    expect(selectionInfoLabel([], '2026-10-18')).toBe('');
    expect(selectionInfoLabel([info], '2026-10-18', [])).toMatch(/^Trials · next/);
  });
});

describe('feedbackAuditSection', () => {
  const record = {
    athletes: 1,
    shared: [
      { athlete_name: 'Jordan', shared_at: '2026-10-17T03:00:00Z', shared_by_name: 'Casey', seen_at: '2026-10-18T03:00:00Z', withdrawn: 0 },
      { athlete_name: null, shared_at: '2026-10-17T03:00:00Z', shared_by_name: null, seen_at: null, withdrawn: 1 },
      { athlete_name: 'Kai', shared_at: null, shared_by_name: 'Casey', seen_at: null, withdrawn: 2 },
    ],
  };

  it('has a row for each athlete ever given feedback: when, by whom, read, taken back', () => {
    const section = feedbackAuditSection(record);
    expect(section.rows.map((r) => r.cells)).toEqual([
      ['Jordan', formatDateString('2026-10-17'), 'Casey', formatDateString('2026-10-18'), ''],
      ['Athlete', formatDateString('2026-10-17'), '', 'Not yet', '1 time'],
      ['Kai', 'Taken back', 'Casey', '', '2 times'],
    ]);
  });

  it('counts only feedback shared now, with the right plural', () => {
    expect(feedbackAuditSection(record).note).toMatch(/2 of 1 athlete has feedback shared now/);
    expect(feedbackAuditSection({ athletes: 12, shared: [] }).note).toMatch(/0 of 12 athletes have feedback shared now/);
    expect(feedbackAuditSection({ athletes: 12, shared: [] }).empty).toBe('No feedback has been shared.');
  });

  it('joins the audit report only when the database gave a record, after everything else', () => {
    const audit = {
      round: { name: 'Trials', team_name: 'Squad', starts_on: '2026-10-05', ends_on: '2026-11-29', criteria_groups: 1, athletes: 1, observations: 0 },
      panel: [],
      selectors: [],
      athletes: [],
    } as unknown as SelectionAudit;
    const without = selectionAuditReport(audit).sections.map((s) => s.title);
    expect(without).not.toContain('Feedback shared');
    const withIt = selectionAuditReport(audit, [], null, record).sections.map((s) => s.title);
    expect(withIt).toEqual([...without, 'Feedback shared']);
    expect(JSON.stringify(selectionAuditReport(audit, [], null, record))).not.toMatch(/went_well|work_on/);
  });
});
