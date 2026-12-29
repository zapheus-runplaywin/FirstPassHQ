/**
 * An auditor's sign-off of a round (SEL-31) and the season's report for the
 * committee (SEL-32): the words, what counts as open, and that the report is
 * built from counts, staff names and dates only.
 */
import type { AdminFeedback, AdminSummaries, Milestone, RegisterRound, SelectionAudit, SelectionRegister } from '@/lib/assessments';
import {
  auditChecksSection,
  canSignOff,
  committeeChecks,
  committeeReport,
  findingLine,
  findingsSection,
  fitLines,
  fitValue,
  followUpLine,
  needsFollowUp,
  type RoundFinding,
  type RoundOutcome,
} from '@/lib/selection-findings';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn(), useFeature: jest.fn() }));

const finding = (extra: Partial<RoundFinding> = {}): RoundFinding => ({
  id: 'f1',
  auditor_name: 'Ari Auditor',
  mine: false,
  finding: 'follow_up',
  note: 'Two athletes had nothing written',
  signed_at: '2026-10-12T04:00:00Z',
  replaced_at: null,
  followed_up_at: null,
  followed_up_by_name: null,
  follow_up_note: null,
  ...extra,
});
const answered = { followed_up_at: '2026-10-14T04:00:00Z', followed_up_by_name: 'Alex Admin', follow_up_note: 'Both were seen again' };

const round = (extra: Partial<RegisterRound> = {}): RegisterRound => ({
  id: 'r1', team_id: 't1', team_name: 'Open Squad', name: 'Trials', phase: 1, round_number: 1,
  starts_on: '2026-10-01', ends_on: '2026-10-10', last_day: '2026-10-10', closed_at: '2026-10-11T00:00:00Z',
  opened_at: '2026-09-30T00:00:00Z', opened_by_name: 'Alex Admin', criteria_set_id: 'c1', criteria_set_name: 'Set',
  criteria_set_version: 1, set_fits: true,
  panel: [{ name: 'Casey Coach', independent: false }, { name: 'Indy Out', independent: true }],
  declared_conflicts: 0, auditors: ['Ari Auditor'], athletes: 10, observations: 30, athletes_observed: 10,
  summaries_signed: 20, summaries_expected: 20, feedback_shared: 9, released: 4, clashes: [],
  ...extra,
});
const register = (rounds: RegisterRound[]): SelectionRegister => ({
  season: 2027, today: '2026-10-18', seasons: [2027],
  groups: [{ id: 't1', name: 'Open Squad', kind: 'squad', squad_id: null, athletes: 10 }],
  rounds, sets: [], set_events: [], round_events: [],
});
const outcome = (extra: Partial<RoundOutcome> = {}): RoundOutcome => ({ round_id: 'r1', told: 9, findings: [], proposals: [], ...extra });

describe('when a round can be signed off', () => {
  it('is after its last day, or once it is closed', () => {
    const r = { ends_on: '2026-10-18', closed: false, today: '2026-10-18' };
    expect(canSignOff(r)).toBe(false);
    expect(canSignOff({ ...r, today: '2026-10-19' })).toBe(true);
    expect(canSignOff({ ...r, closed: true })).toBe(true);
  });
});

describe('what a finding says', () => {
  it('is open until it is followed up, signed again, or had no concerns', () => {
    expect(needsFollowUp(finding())).toBe(true);
    expect(needsFollowUp(finding(answered))).toBe(false);
    expect(needsFollowUp(finding({ replaced_at: '2026-10-13T04:00:00Z' }))).toBe(false);
    expect(needsFollowUp(finding({ finding: 'no_concerns' }))).toBe(false);
  });

  it('says who signed, and when it was signed again', () => {
    expect(findingLine(finding())).toBe('Signed by Ari Auditor on 12 Oct');
    expect(findingLine(finding({ replaced_at: '2026-10-13T04:00:00Z' }))).toBe(
      'Signed by Ari Auditor on 12 Oct, and signed again on 13 Oct',
    );
  });

  it('says what fits what was signed, and nothing about what wasn’t compared (SEL-34)', () => {
    expect([fitValue('yes'), fitValue('no'), fitValue('none'), fitValue(undefined)]).toEqual([true, false, null, null]);
    expect(fitLines({ feedback_fits: null })).toEqual([]);
    expect(fitLines({ feedback_fits: false, team_fits: true })).toEqual([
      'What athletes were told doesn’t fit what was signed',
      'The squad or team fits what was signed',
    ]);
  });

  it('says who followed it up', () => {
    expect(followUpLine(finding())).toBe('Not followed up yet');
    expect(followUpLine(finding(answered))).toBe('Followed up by Alex Admin on 14 Oct');
  });

  it('goes in the audit report, flagged only while it is open', () => {
    const section = findingsSection([finding(), finding(answered), finding({ finding: 'no_concerns', note: null })]);
    expect(section.rows.map((r) => !!r.flag)).toEqual([true, false, false]);
    expect(section.rows[1].cells[4]).toBe('14 Oct by Alex Admin: Both were seen again');
    expect(section.rows[2].cells.slice(2)).toEqual(['No concerns', '', '']);
  });
});

describe('the audit report’s Things to check', () => {
  const selector = {
    name: 'Casey Coach', on_panel: true, observations: 4, athletes_covered: 2, groups_covered: 1, first_on: null, last_on: null,
    weeks_active: 1, training: 0, game: 0, trial: 4, other: 0, without_evidence: 0, written_late: 0, corrections: 0,
  };
  const audit = (extra: Partial<SelectionAudit['round']> = {}, more: Partial<SelectionAudit> = {}): SelectionAudit => ({
    round: {
      id: 'r1', name: 'Trials', team_name: 'Open Squad', season: 2027, starts_on: '2026-10-01', ends_on: '2026-10-10',
      opened_at: '2026-09-30T00:00:00Z', opened_by_name: null, closed_at: '2026-10-11T00:00:00Z', closed_by_name: null,
      criteria_groups: 1, criteria_items: 1, athletes: 1, observations: 4, today: '2026-10-18', ...extra,
    },
    panel: [], selectors: [selector],
    athletes: [{ name: 'Mia Chen', is_minor: false, observations: 4, selectors: 1, groups_covered: 1, last_observed_on: null }],
    ...more,
  });
  const summaries = (signed: number) =>
    ({ ends_on: '2026-10-10', closed: true, selectors: [{ name: 'Casey Coach', on_panel: true, athletes: 2, signed, signed_late: 0, drafts: 0, reopened: 0 }], signed: [], reopenings: [] }) as AdminSummaries;
  const feedback = (shared: number) =>
    ({ athletes: 1, shared: Array.from({ length: shared }, () => ({ shared_at: '2026-10-11T00:00:00Z' })) }) as unknown as AdminFeedback;
  const lines = (...args: Parameters<typeof auditChecksSection>) => auditChecksSection(...args).rows.map((r) => r.cells[0]);

  it('is empty when nothing is wrong', () => {
    expect(lines(audit(), [], summaries(2), feedback(1))).toEqual([]);
  });

  it('counts each thing that isn’t as it should be, naming nobody', () => {
    const found = lines(
      audit(
        { closed_at: null },
        {
          selectors: [{ ...selector, written_late: 2, without_evidence: 1 }, { ...selector, name: 'Sam', observations: 0 }],
          athletes: [{ name: 'Mia Chen', is_minor: false, observations: 0, selectors: 0, groups_covered: 0, last_observed_on: null }],
        },
      ),
      [{ removed_at: null, days_late: 3 } as Milestone, { removed_at: 'x', days_late: 3 } as Milestone],
      summaries(1),
      feedback(0),
    );
    expect(found).toEqual([
      'The round ended on 10 Oct and isn’t closed.',
      '1 athlete has nothing written about them.',
      '1 selector has written nothing.',
      '2 observations were written late.',
      '1 observation has no evidence.',
      '1 summary isn’t signed.',
      '1 athlete has had no feedback.',
      '1 date was missed or done late.',
    ]);
    expect(found.join(' ')).not.toMatch(/Mia|Casey|Sam/);
  });

  it('doesn’t ask for summaries or feedback while the round runs', () => {
    expect(lines(audit({ closed_at: null, ends_on: '2026-10-30' }), [], summaries(0), feedback(0))).toEqual([]);
  });
});

describe('the report for the committee', () => {
  it('says which finished rounds nobody audited, nobody signed, or are still to follow up', () => {
    const checks = committeeChecks(
      register([
        round({ id: 'r1' }),
        round({ id: 'r2', name: 'Two', round_number: 2, auditors: [] }),
        round({ id: 'r3', name: 'Three', round_number: 3 }),
        round({ id: 'r4', name: 'Running', round_number: 4, closed_at: null, ends_on: '2026-10-30' }),
      ]),
      [outcome({ findings: [finding()] })],
    );
    expect(checks.filter((c) => /raised|no auditor|sign it off/.test(c))).toEqual([
      expect.stringMatching(/Trials.* has something an auditor raised that isn’t followed up yet\.$/),
      expect.stringMatching(/Two.* finished with no auditor\.$/),
      expect.stringMatching(/Three.* is waiting for Ari Auditor to sign it off\.$/),
    ]);
  });

  it('shows how each round was run, what was found and what was put forward', () => {
    const report = committeeReport(register([round()]), '2026–27', [
      outcome({
        findings: [finding({ ...answered, feedback_fits: true, team_fits: false })],
        proposals: [
          {
            team_name: 'Open A', kind: 'team', status: 'confirmed', places: 12, sent_by_name: 'Casey Coach', sent_at: '2026-10-12T04:00:00Z',
            answered_by_name: 'Alex Admin', answered_at: '2026-10-13T04:00:00Z', changed: true, audited_first: false, agreement: { agreed: 3, disagreed: 1, waiting: 0 }, differences: 2,
          },
          {
            team_name: 'Open B', kind: 'team', status: 'sent', places: 8, sent_by_name: 'Casey Coach', sent_at: '2026-10-12T04:00:00Z',
            answered_by_name: null, answered_at: null, changed: null,
          },
        ],
      }),
    ]);
    expect(report.landscape).toBeUndefined();
    expect(report.stats?.map((s) => s.value)).toEqual([1, 0, 0]);
    const [checks, rounds, found, squads] = report.sections;
    // Confirmed without every selector agreeing is for the committee to ask about (SEL-33).
    expect(checks.rows.map((r) => r.cells[0])).toEqual([
      'Open A was confirmed before an auditor signed off.',
      'Open A was confirmed with 1 selector not agreeing.',
    ]);
    expect(squads.rows.map((r) => r.cells[4])).toEqual(['3 of 4 selectors agree · 1 doesn’t. No other selector agreed with the head coach on 2 athletes', 'Not asked']);
    expect(found.rows[0].cells[3]).toBe('What athletes were told fits what was signed. The squad or team doesn’t fit what was signed');
    expect(rounds.rows[0].cells.slice(3)).toEqual(['2 (1 independent)', '10 of 10', '20 of 20', '9 of 10']);
    expect(found.rows[0].cells[2]).toBe('Something to follow up: Two athletes had nothing written');
    expect(found.rows[0].flag).toBe(false);
    expect(squads.rows.map((r) => r.cells[5])).toEqual(['Alex Admin, 13 Oct, with changes, before an auditor signed off', 'Not yet']);
  });

  it('says nothing about a team every selector agrees with, one still waiting, or one from before they were asked', () => {
    const p = {
      team_name: 'Open A', kind: 'team' as const, status: 'confirmed' as const, places: 12, sent_by_name: 'Casey Coach', sent_at: '2026-10-12T04:00:00Z',
      answered_by_name: 'Alex Admin', answered_at: '2026-10-13T04:00:00Z', changed: false,
    };
    const about = (extra: object) =>
      committeeChecks(register([round()]), [outcome({ findings: [finding(answered)], proposals: [{ ...p, ...extra }] })]).filter((c) => /confirmed with/.test(c));
    expect(about({ agreement: { agreed: 4, disagreed: 0, waiting: 0 } })).toEqual([]);
    expect(about({ status: 'sent', agreement: { agreed: 1, disagreed: 1, waiting: 2 } })).toEqual([]);
    expect(about({ agreement: null })).toEqual([]);
    expect(about({ agreement: { agreed: 1, disagreed: 1, waiting: 2 } })).toEqual([
      'Open A was confirmed with 1 selector not agreeing and 2 selectors not answering.',
    ]);
  });

  it('says so when there is nothing', () => {
    const report = committeeReport(register([]), '2026–27', []);
    expect(report.stats?.map((s) => s.value)).toEqual([0, 0, 0]);
    expect(report.sections.slice(1).map((s) => s.empty)).toEqual([
      'No rounds this season.',
      'No auditor has signed a round off yet.',
      'No squad or team has been put forward from a round this season.',
    ]);
  });
});
