import {
  registerChecks,
  registerStatus,
  registerTitle,
  roundRecordTitle,
  shortDate,
  shortRange,
  type AdminFeedback,
  type AdminSummaries,
  type Milestone,
  type RegisterRound,
  type SelectionAudit,
  type SelectionRegister,
} from './assessments';
import type { Report, ReportSection } from './pdf';
import { agreementLine, allAgree, differencesLine, type Agreement } from './proposed-teams';

/**
 * An auditor's sign-off of a selection round (SEL-31), and the season's report
 * for the committee (SEL-32). Neither ever names an athlete.
 */
export type Finding = 'no_concerns' | 'follow_up';

export type RoundFinding = {
  id: string;
  auditor_name: string;
  mine: boolean;
  finding: Finding;
  note: string | null;
  signed_at: string;
  /** When the auditor signed again: the newer one counts and this one is kept. */
  replaced_at: string | null;
  followed_up_at: string | null;
  followed_up_by_name: string | null;
  follow_up_note: string | null;
  /** Whether what athletes were told fits what was signed (SEL-34); null or missing when it wasn't asked. */
  feedback_fits?: boolean | null;
  /** The same for the squad or team. */
  team_fits?: boolean | null;
};

export const FINDING_LABELS: Record<Finding, string> = {
  no_concerns: 'No concerns',
  follow_up: 'Something to follow up',
};

/** An auditor's answer to whether something fits what was signed: 'none' when there was nothing to compare. */
export type Fit = 'yes' | 'no' | 'none';

export const FIT_QUESTIONS: { key: 'feedback' | 'team'; label: string; options: { value: Fit; label: string }[] }[] = [
  {
    key: 'feedback',
    label: 'Does what the head coach told athletes fit what the selectors signed?',
    options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'none', label: 'Nothing shared yet' }],
  },
  {
    key: 'team',
    label: 'Does the squad or team fit what the selectors signed?',
    options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'none', label: 'None proposed yet' }],
  },
];

/** What is saved: true, false, or null when there was nothing to compare. */
export const fitValue = (fit: Fit | undefined) => (fit === 'yes' ? true : fit === 'no' ? false : null);

/** What the auditor said about each, leaving out what wasn't asked or couldn't be compared. */
export function fitLines(f: Pick<RoundFinding, 'feedback_fits' | 'team_fits'>) {
  const line = (what: string, fits: boolean | null | undefined) =>
    fits === true ? `${what} fits what was signed` : fits === false ? `${what} doesn’t fit what was signed` : null;
  return [line('What athletes were told', f.feedback_fits), line('The squad or team', f.team_fits)].filter((l) => l !== null);
}

/** The longest a finding's note, or how it was followed up, can be. */
export const FINDING_NOTE_MAX = 500;

/** What a round adds to the committee report beyond the register. */
export type RoundOutcome = {
  round_id: string;
  told: number;
  findings: Pick<
    RoundFinding,
    'auditor_name' | 'finding' | 'note' | 'signed_at' | 'followed_up_at' | 'followed_up_by_name' | 'follow_up_note' | 'feedback_fits' | 'team_fits'
  >[];
  proposals: {
    team_name: string;
    kind: 'squad' | 'team';
    status: 'sent' | 'confirmed';
    places: number;
    sent_by_name: string | null;
    sent_at: string;
    answered_by_name: string | null;
    answered_at: string | null;
    changed: boolean | null;
    /** How many selectors agree (SEL-33). Null when it was sent before they were asked; missing from an older database. */
    agreement?: Agreement | null;
    /** Whether an auditor signed off before it was confirmed (SEL-35). Null when it isn't confirmed or is from before that was kept. */
    audited_first?: boolean | null;
    /** Athletes no other selector agreed with the head coach about (SEL-36). Null when it was sent before that was compared. */
    differences?: number | null;
  }[];
};

const day = (at: string) => shortDate(at.slice(0, 10));
const by = (name: string | null) => (name ? ` by ${name}` : '');
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Whether a round's auditor can sign it off: once its days are over, or it is closed. */
export function canSignOff(round: { ends_on: string; closed: boolean; today: string }) {
  return round.closed || round.ends_on < round.today;
}

/** Still waiting for the club: raised, not signed again since, and not followed up. */
export function needsFollowUp(f: Pick<RoundFinding, 'finding' | 'followed_up_at'> & { replaced_at?: string | null }) {
  return f.finding === 'follow_up' && !f.replaced_at && !f.followed_up_at;
}

/** Who signed and when, and whether they have signed again since. */
export function findingLine(f: Pick<RoundFinding, 'auditor_name' | 'signed_at' | 'replaced_at'>) {
  return `Signed by ${f.auditor_name} on ${day(f.signed_at)}${f.replaced_at ? `, and signed again on ${day(f.replaced_at)}` : ''}`;
}

/** Who followed it up and when, or that nobody has. */
export function followUpLine(f: Pick<RoundFinding, 'followed_up_at' | 'followed_up_by_name'>) {
  return f.followed_up_at ? `Followed up${by(f.followed_up_by_name)} on ${day(f.followed_up_at)}` : 'Not followed up yet';
}

/** The first thing an auditor reads in a round's report: what isn't as it should be, in counts. */
export function auditChecksSection(
  audit: SelectionAudit,
  dates: Milestone[],
  summaries: AdminSummaries | null,
  feedback: AdminFeedback | null,
): ReportSection {
  const { round } = audit;
  const over = !!round.closed_at || round.ends_on < round.today;
  const late = audit.selectors.reduce((n, s) => n + s.written_late, 0);
  const bare = audit.selectors.reduce((n, s) => n + s.without_evidence, 0);
  const nothing = audit.athletes.filter((a) => a.observations === 0).length;
  const quiet = audit.selectors.filter((s) => s.on_panel && s.observations === 0).length;
  const lateDates = dates.filter((m) => !m.removed_at && m.days_late > 0).length;
  const unsigned = (summaries?.selectors ?? [])
    .filter((s) => s.on_panel)
    .reduce((n, s) => n + Math.max(0, s.athletes - s.signed), 0);
  const told = feedback ? feedback.shared.filter((f) => f.shared_at).length : 0;
  const untold = feedback ? feedback.athletes - told : 0;
  const lines = [
    round.ends_on < round.today && !round.closed_at ? `The round ended on ${day(round.ends_on)} and isn’t closed.` : null,
    nothing > 0 ? `${count(nothing, 'athlete has', 'athletes have')} nothing written about them.` : null,
    quiet > 0 ? `${count(quiet, 'selector has', 'selectors have')} written nothing.` : null,
    late > 0 ? `${count(late, 'observation was', 'observations were')} written late.` : null,
    bare > 0 ? `${count(bare, 'observation has', 'observations have')} no evidence.` : null,
    over && unsigned > 0 ? `${count(unsigned, 'summary isn’t', 'summaries aren’t')} signed.` : null,
    over && untold > 0 ? `${count(untold, 'athlete has', 'athletes have')} had no feedback.` : null,
    lateDates > 0 ? `${count(lateDates, 'date was', 'dates were')} missed or done late.` : null,
  ].filter((l): l is string => l !== null);
  return {
    title: 'Things to check',
    columns: [{ label: 'Check' }],
    rows: lines.map((line) => ({ cells: [line], flag: true })),
    empty: 'Nothing needs checking.',
  };
}

/** The round's sign-offs in its audit report, those since replaced included. */
export function findingsSection(findings: RoundFinding[]): ReportSection {
  return {
    title: 'Auditors’ sign-off',
    note: 'Each auditor signs the round off once it has finished. One signed again is kept beside the newer one.',
    columns: [
      { label: 'Auditor', width: 2 },
      { label: 'Signed', width: 1.5 },
      { label: 'Finding', width: 2 },
      { label: 'Note', width: 4 },
      { label: 'Followed up', width: 3 },
    ],
    rows: findings.map((f) => ({
      cells: [
        f.auditor_name,
        day(f.signed_at),
        `${FINDING_LABELS[f.finding]}${f.replaced_at ? ' (signed again since)' : ''}`,
        [...fitLines(f), f.note].filter(Boolean).join('. '),
        followedUpCell(f),
      ],
      flag: needsFollowUp(f),
    })),
    empty: 'No auditor has signed this round off yet.',
  };
}

function followedUpCell(f: Pick<RoundFinding, 'finding' | 'followed_up_at' | 'followed_up_by_name' | 'follow_up_note'>) {
  if (f.finding === 'no_concerns') return '';
  return f.followed_up_at ? `${day(f.followed_up_at)}${by(f.followed_up_by_name)}: ${f.follow_up_note ?? ''}` : 'Not yet';
}

const finished = (r: RegisterRound, today: string) => !!r.closed_at || r.ends_on < today;

/** What the committee should ask about: the register's checks, sign-offs missing, anything raised and still open, and a squad or team confirmed before an auditor signed off or without every selector agreeing. */
export function committeeChecks(register: SelectionRegister, outcomes: RoundOutcome[]): string[] {
  const of = new Map(outcomes.map((o) => [o.round_id, o]));
  const checks: string[] = [];
  for (const r of register.rounds) {
    const open = (of.get(r.id)?.findings ?? []).filter(needsFollowUp).length;
    if (open > 0) checks.push(`${registerTitle(r)} has something an auditor raised that isn’t followed up yet.`);
  }
  for (const r of register.rounds) {
    if (!finished(r, register.today)) continue;
    if (r.auditors.length === 0) {
      checks.push(`${registerTitle(r)} finished with no auditor.`);
      continue;
    }
    const signed = new Set((of.get(r.id)?.findings ?? []).map((f) => f.auditor_name));
    const waiting = r.auditors.filter((name) => !signed.has(name));
    if (waiting.length > 0) checks.push(`${registerTitle(r)} is waiting for ${waiting.join(' and ')} to sign it off.`);
  }
  for (const r of register.rounds) {
    for (const p of of.get(r.id)?.proposals ?? []) {
      if (p.status === 'confirmed' && p.audited_first === false) {
        checks.push(`${p.team_name} was confirmed before an auditor signed off.`);
      }
      if (p.status !== 'confirmed' || !p.agreement || allAgree(p.agreement)) continue;
      const { disagreed, waiting } = p.agreement;
      checks.push(
        `${p.team_name} was confirmed with ${[
          disagreed > 0 ? `${count(disagreed, 'selector', 'selectors')} not agreeing` : null,
          waiting > 0 ? `${count(waiting, 'selector', 'selectors')} not answering` : null,
        ]
          .filter(Boolean)
          .join(' and ')}.`,
      );
    }
  }
  return [...checks, ...registerChecks(register)];
}

/** The season's selections for the committee: how they were run, what the auditors found and what was decided. */
export function committeeReport(register: SelectionRegister, seasonName: string, outcomes: RoundOutcome[]): Report {
  const { rounds, today } = register;
  const of = new Map(outcomes.map((o) => [o.round_id, o]));
  const over = rounds.filter((r) => finished(r, today));
  const unsigned = over.filter((r) => (of.get(r.id)?.findings.length ?? 0) === 0).length;
  const raised = outcomes.flatMap((o) => o.findings).filter(needsFollowUp).length;
  const checks = committeeChecks(register, outcomes);
  return {
    title: 'Selections report for the committee',
    subtitle: `Season ${seasonName} · as at ${day(today)}`,
    stats: [
      { label: 'Rounds', value: rounds.length },
      { label: 'Finished, not signed off', needsAction: true, value: unsigned },
      { label: 'Raised by an auditor, still open', needsAction: true, value: raised },
    ],
    sections: [
      {
        title: 'Things to check',
        columns: [{ label: 'Check' }],
        rows: checks.map((c) => ({ cells: [c], flag: true })),
        empty: 'Nothing needs checking.',
      },
      {
        title: 'How each round was run',
        columns: [
          { label: 'Round', width: 3 },
          { label: 'Dates', width: 2 },
          { label: 'Status', width: 1.8 },
          { label: 'Selectors', width: 1.6 },
          { label: 'Athletes seen', width: 1.4 },
          { label: 'Summaries signed', width: 1.5 },
          { label: 'Athletes told', width: 1.4 },
        ],
        rows: rounds.map((r) => {
          const independent = r.panel.filter((p) => p.independent).length;
          return {
            cells: [
              `${r.team_name} · ${roundRecordTitle(r)}`,
              shortRange(r),
              registerStatus(r, today),
              `${r.panel.length}${independent > 0 ? ` (${independent} independent)` : ''}`,
              `${r.athletes_observed} of ${r.athletes}`,
              `${r.summaries_signed} of ${r.summaries_expected}`,
              `${of.get(r.id)?.told ?? 0} of ${r.athletes}`,
            ],
          };
        }),
        note: '“Seen” is at least one selector writing about the athlete. “Told” is the head coach sharing how they went.',
        empty: 'No rounds this season.',
      },
      {
        title: 'What the auditors found',
        columns: [
          { label: 'Round', width: 2.5 },
          { label: 'Auditor', width: 1.6 },
          { label: 'Finding', width: 3 },
          { label: 'Checked against what was signed', width: 3 },
          { label: 'Followed up', width: 3 },
        ],
        rows: rounds.flatMap((r) =>
          (of.get(r.id)?.findings ?? []).map((f) => ({
            cells: [
              registerTitle(r),
              `${f.auditor_name}, ${day(f.signed_at)}`,
              `${FINDING_LABELS[f.finding]}${f.note ? `: ${f.note}` : ''}`,
              fitLines(f).join('. ') || 'Not asked',
              followedUpCell(f),
            ],
            flag: needsFollowUp(f),
          })),
        ),
        empty: 'No auditor has signed a round off yet.',
      },
      {
        title: 'Squads and teams put forward',
        columns: [
          { label: 'Squad or team', width: 2.5 },
          { label: 'After', width: 2.5 },
          { label: 'Athletes' },
          { label: 'Sent by the head coach', width: 2.2 },
          { label: 'Do the selectors agree?', width: 2.8 },
          { label: 'Confirmed by an admin', width: 2.8 },
        ],
        rows: rounds.flatMap((r) =>
          (of.get(r.id)?.proposals ?? []).map((p) => ({
            cells: [
              p.team_name,
              roundRecordTitle(r),
              String(p.places),
              `${p.sent_by_name ?? ''}, ${day(p.sent_at)}`,
              p.agreement ? [agreementLine(p.agreement), p.differences == null ? null : differencesLine(p.differences)].filter(Boolean).join('. ') : 'Not asked',
              p.status === 'confirmed' && p.answered_at
                ? `${p.answered_by_name ?? ''}, ${day(p.answered_at)}${p.changed ? ', with changes' : ''}${
                    p.audited_first === false ? ', before an auditor signed off' : ''
                  }`
                : 'Not yet',
            ],
          })),
        ),
        note: 'A squad or team only changes when an admin confirms it. The head coach counts as agreeing, because they proposed it. The auditor checks each place against what every selector signed, and reads the head coach’s reason wherever no other selector agreed. That can be a fair difference of opinion.',
        empty: 'No squad or team has been put forward from a round this season.',
      },
    ],
    footnote:
      'This report names no athlete and holds nothing a selector wrote, so the whole committee can read it. The Season register has the full record behind it.',
  };
}
