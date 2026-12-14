import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDateTime } from '@/lib/format';
import { purgeRunLine, toPurgeRunStatus, type PurgeRunStatus } from '@/lib/purge-runs';
import { supabase } from '@/lib/supabase';

type Retention = {
  enabled: boolean;
  check_ins_months: number;
  goals_months: number;
  messages_months: number;
  attendance_months: number;
  certificates_months: number;
  access_log_months: number;
  updated_by_name: string | null;
  updated_at: string | null;
  /** Months the text of a message involving a child is kept. */
  child_messages_months: number;
  /** Days after clearance an injury's files are kept. */
  injury_documents_days: number;
  /** Months medical and emergency details are kept without their yearly check. */
  medical_months: number;
  /** Months after closing a survey is kept, by who it's from and who sees it. */
  surveys_months: number;
  shared_surveys_months: number;
  team_polls_months: number;
  /** Months after clearance a cleared injury is kept. */
  injuries_months: number;
  /** Months after it ends a safeguarding record is kept. */
  safeguarding_months: number;
  /** Months after an award closes that who voted for whom is kept. */
  award_votes_months: number;
  /** Months after it closes an award and its results are kept; 0 keeps them for good. */
  awards_months: number;
  /** Months after it ends a selection round and its assessments are kept. */
  assessments_months: number;
  /** Months after its last day a tour, its rosters and tasks are kept; 0 keeps them for good. */
  tours_months: number;
  /** Months after the game a play-up and its history are kept; 0 keeps them for good. */
  play_ups_months: number;
  /** Months after it was reached a milestone is kept; 0 keeps them for good. */
  milestones_months: number;
};

type SurveyRetention = Pick<Retention, 'surveys_months' | 'shared_surveys_months' | 'team_polls_months'>;

type MoreRetention = Pick<
  Retention,
  'injuries_months' | 'safeguarding_months' | 'award_votes_months' | 'awards_months'
>;

type LaterRetention = Pick<Retention, 'tours_months' | 'play_ups_months' | 'milestones_months'>;

type PeriodKey = Exclude<
  keyof Retention,
  'enabled' | 'updated_by_name' | 'updated_at' | 'injury_documents_days'
>;

async function loadRetention() {
  const [
    { data },
    { data: childMonths },
    { data: days },
    { data: surveys },
    { data: moreData },
    { data: medicalMonths },
    { data: assessmentMonths },
    { data: laterData },
  ] = await Promise.all([
    supabase.rpc('record_retention').maybeSingle(),
    supabase.rpc('child_messages_keep_months'),
    supabase.rpc('injury_documents_keep_days'),
    supabase.rpc('survey_retention').maybeSingle(),
    supabase.rpc('more_record_retention').maybeSingle(),
    supabase.rpc('medical_keep_months'),
    supabase.rpc('assessment_keep_months'),
    supabase.rpc('tours_play_ups_milestones_keep_months').maybeSingle(),
  ]);
  if (!data) return null;
  const survey = surveys as SurveyRetention | null;
  const more = moreData as MoreRetention | null;
  const later = laterData as LaterRetention | null;
  return {
    ...(data as Omit<
      Retention,
      | 'child_messages_months'
      | 'injury_documents_days'
      | 'medical_months'
      | 'assessments_months'
      | keyof SurveyRetention
      | keyof MoreRetention
      | keyof LaterRetention
    >),
    child_messages_months: typeof childMonths === 'number' ? childMonths : 84,
    injury_documents_days: typeof days === 'number' ? days : 365,
    medical_months: typeof medicalMonths === 'number' ? medicalMonths : 24,
    surveys_months: survey?.surveys_months ?? 36,
    shared_surveys_months: survey?.shared_surveys_months ?? 24,
    team_polls_months: survey?.team_polls_months ?? 6,
    injuries_months: more?.injuries_months ?? 84,
    safeguarding_months: more?.safeguarding_months ?? 360,
    award_votes_months: more?.award_votes_months ?? 12,
    awards_months: more?.awards_months ?? 120,
    assessments_months: typeof assessmentMonths === 'number' ? assessmentMonths : 12,
    tours_months: later?.tours_months ?? 12,
    play_ups_months: later?.play_ups_months ?? 84,
    milestones_months: later?.milestones_months ?? 0,
  } as Retention;
}

const oneToFive = [12, 24, 36, 48, 60];
const children = [36, 60, 84, 120, 180];

const periods: { key: PeriodKey; label: string; note: string; choices: number[] }[] = [
  {
    key: 'check_ins_months',
    label: 'Daily check-ins',
    note: 'From the day of the check-in, with the training sessions athletes log beside them. Coaches use recent weeks, so 1 year is enough for most clubs. If a check-in worries you, raise a concern: concerns are never removed.',
    choices: [3, 6, 12, 24],
  },
  {
    key: 'goals_months',
    label: 'Game goals, reflections and athletes’ season KPIs',
    note: 'Game goals from the game, with their comments and team goals. Athletes’ season KPIs and reviews from their last change, once their season is archived. Recommended: 1 year.',
    choices: oneToFive,
  },
  {
    key: 'messages_months',
    label: 'Message text',
    note: 'Messages between adults. Only the words go: the message stays, with who sent it, who it went to and who read it. Recommended: 3 years.',
    choices: [12, 24, 36, 60, 84],
  },
  {
    key: 'child_messages_months',
    label: 'Message text involving a child',
    note: 'Messages sent by or to anyone who was under 18 at the time, kept at least as long as other messages so a late complaint about what was said can still be checked. Recommended: 7 years.',
    choices: children,
  },
  {
    key: 'attendance_months',
    label: 'Attendance',
    note: 'Who was at each session, with absences and session plans, from the day of the session. Keep it 10 or 15 years if your insurer or governing body asks for proof of who was at training. Recommended: 1 year.',
    choices: [...oneToFive, 120, 180],
  },
  {
    key: 'certificates_months',
    label: 'Training certificates',
    note: 'From when the certificate was added, with its file. Recommended: 1 year.',
    choices: oneToFive,
  },
  {
    key: 'surveys_months',
    label: 'Surveys from the committee and admins',
    note: 'From when the survey closes, with its questions, answers and who it went to. Recommended: 3 years.',
    choices: [12, 24, 36, 60, 84],
  },
  {
    key: 'shared_surveys_months',
    label: 'Squad and team surveys shared with admins or the committee',
    note: 'Coaches’ and managers’ surveys that admins see, from when they close. Recommended: 2 years.',
    choices: [12, 24, 36, 60, 84],
  },
  {
    key: 'team_polls_months',
    label: 'Squad and team polls kept in the team',
    note: 'Coaches’ quick polls nobody else sees, and captains’ polls, from when they close. Recommended: 6 months.',
    choices: [3, 6, 12, 24],
  },
  {
    key: 'access_log_months',
    label: 'Who viewed a child’s records',
    note: 'Which adults opened a child’s details, so a guardian or the club can check later. Recommended: 7 years.',
    choices: children,
  },
];

const injuryDocumentDays = [90, 365, 1095];

/** Medical details go when nobody has done their yearly check for this long. */
const medicalPeriod: (typeof periods)[number] = {
  key: 'medical_months',
  label: 'Medical and emergency details',
  note: 'Emergency contacts, allergies, conditions, medications and action plans, when nobody has done their yearly check for this long. The athlete or their parents see the date before it happens. Recommended: 2 years, a year after the check falls overdue, because details nobody has checked can’t be relied on in an emergency.',
  choices: [24, 36, 60, 84],
};

/** Shown after injury documents. An awards period of 0 keeps them for good. */
const laterPeriods: { key: PeriodKey; label: string; note: string; choices: number[] }[] = [
  {
    key: 'injuries_months',
    label: 'Cleared injuries',
    note: 'The injury, its updates, sign-offs and who viewed its documents, from when it was cleared, once its documents have gone. Injuries not yet cleared stay while the athlete is a member; for an athlete who has left, each of their injuries goes this long after they left. Recommended: 7 years, which covers the time limits for injury claims, including for children.',
    choices: [36, 60, 84, 120],
  },
  {
    key: 'safeguarding_months',
    label: 'Safeguarding records',
    note: 'Stand-downs, Screening Unit notices, exemptions, consents, code of conduct acceptances, policy acknowledgements and guardian link history, from when each one ended. Anything still in force stays, and concerns are never removed. The Royal Commission into Institutional Responses to Child Sexual Abuse recommended keeping these records at least 45 years, because survivors often come forward decades later. Recommended: 30 years.',
    choices: [84, 120, 180, 240, 360, 540, 0],
  },
  {
    key: 'award_votes_months',
    label: 'Who voted for whom in awards',
    note: 'From when the award closes. The points and results stay; only who cast each vote goes. Recommended: 1 year.',
    choices: [12, 24, 36, 60],
  },
  {
    key: 'awards_months',
    label: 'Awards and their results',
    note: 'From when the award closes, with every vote. At least as long as who voted for whom. Recommended: 10 years.',
    choices: [36, 60, 120, 240, 0],
  },
  {
    key: 'assessments_months',
    label: 'Selection assessments',
    note: 'A selection round with its panel, dates and every observation, from the day the round ends, or the day it was closed if that was later. A round stays while a concern names anyone assessed in it. Recommended: 1 year, long enough to answer a question or appeal about a selection.',
    choices: [12, 24, 36, 60, 84],
  },
  {
    key: 'tours_months',
    label: 'Tours',
    note: 'A tour with its touring teams, tasks and who did them, and the places of athletes brought in for it, from the tour’s last day. A tour stays while a concern names anyone on it. Recommended: 1 year.',
    choices: [12, 24, 36, 60, 0],
  },
  {
    key: 'play_ups_months',
    label: 'Playing up',
    note: 'Who was brought in or asked for each game, who released or declined it, and the place they had for the day, from the day of the game. The Playing up report reads these. Recommended: 7 years, long enough to answer a later question about eligibility or a child’s welfare.',
    choices: [36, 60, 84, 120, 0],
  },
  {
    key: 'milestones_months',
    label: 'Milestones',
    note: 'Milestones on the club’s wall, from the day each was reached. Recommended: keep for good, as part of the club’s history.',
    choices: [60, 120, 240, 0],
  },
];

/** The choices, plus the club's saved period when it's one no longer offered. */
function withSaved(choices: number[], saved: number | undefined) {
  return saved === undefined || choices.includes(saved)
    ? choices
    : [...choices, saved].sort((a, b) => (a || Infinity) - (b || Infinity));
}

function months(m: number) {
  if (m === 0) return 'Keep for good';
  if (m % 12 !== 0) return `${m} ${m === 1 ? 'month' : 'months'}`;
  const y = m / 12;
  return `${y} ${y === 1 ? 'year' : 'years'}`;
}

function days(d: number) {
  if (d % 365 === 0) {
    const y = d / 365;
    return `${y} ${y === 1 ? 'year' : 'years'}`;
  }
  return `${d} days`;
}

/**
 * How long the club keeps everyday records, and the switch that lets the
 * daily clean-up remove anything older. Concerns are never removed. Injury
 * files go a chosen time after clearance, and the injury a chosen time after
 * that; an athlete who left keeps theirs that long from when they left. A period the club saved before it stopped
 * being offered still shows, so saving never shortens it.
 */
export function RecordRetention() {
  const theme = useTheme();
  const [saved, setSaved] = useState<Retention | null>(null);
  const [draft, setDraft] = useState<Retention | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [run, setRun] = useState<PurgeRunStatus | null>(null);

  useEffect(() => {
    loadRetention().then((row) => {
      setSaved(row);
      setDraft(row);
    });
    supabase
      .rpc('removal_run_status')
      .maybeSingle()
      .then(({ data }) => setRun(toPurgeRunStatus(data)));
  }, []);
  const runLine = purgeRunLine(run);

  if (!draft) return null;

  async function save() {
    if (!draft) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const { error: firstError } = await supabase.rpc('admin_set_record_retention_all', {
      p_enabled: draft.enabled,
      p_check_ins_months: draft.check_ins_months,
      p_goals_months: draft.goals_months,
      p_messages_months: draft.messages_months,
      p_child_messages_months: draft.child_messages_months,
      p_attendance_months: draft.attendance_months,
      p_certificates_months: draft.certificates_months,
      p_access_log_months: draft.access_log_months,
      p_injury_documents_days: draft.injury_documents_days,
    });
    const { error: surveyError } = firstError
      ? { error: null }
      : await supabase.rpc('admin_set_survey_retention', {
          p_surveys_months: draft.surveys_months,
          p_shared_surveys_months: draft.shared_surveys_months,
          p_team_polls_months: draft.team_polls_months,
        });
    const { error: moreError } = firstError || surveyError
      ? { error: null }
      : await supabase.rpc('admin_set_more_record_retention', {
          p_injuries_months: draft.injuries_months,
          p_safeguarding_months: draft.safeguarding_months,
          p_award_votes_months: draft.award_votes_months,
          p_awards_months: draft.awards_months,
        });
    setBusy(false);
    const { error: medicalError } = firstError || surveyError || moreError
      ? { error: null }
      : await supabase.rpc('admin_set_medical_keep_months', { p_months: draft.medical_months });
    const { error: assessmentError } = firstError || surveyError || moreError || medicalError
      ? { error: null }
      : await supabase.rpc('admin_set_assessment_keep_months', { p_months: draft.assessments_months });
    const { error: laterError } =
      firstError || surveyError || moreError || medicalError || assessmentError
        ? { error: null }
        : await supabase.rpc('admin_set_tours_play_ups_milestones_keep_months', {
            p_tours_months: draft.tours_months,
            p_play_ups_months: draft.play_ups_months,
            p_milestones_months: draft.milestones_months,
          });
    const rpcError =
      firstError ?? surveyError ?? moreError ?? medicalError ?? assessmentError ?? laterError;
    if (rpcError) {
      setError(rpcError.message ?? 'That didn’t save. Try again.');
      return;
    }
    const row = (await loadRetention()) ?? draft;
    setSaved(row);
    setDraft(row);
    setNotice('Saved.');
  }

  const changed = JSON.stringify(saved) !== JSON.stringify(draft);

  function period(p: (typeof periods)[number]) {
    if (!draft) return null;
    return (
      <View key={p.key} style={styles.period}>
        <ChipGroup
          label={p.label}
          options={withSaved(p.choices, saved?.[p.key]).map((m) => ({
            value: String(m),
            label: months(m),
          }))}
          selected={[String(draft[p.key])]}
          onToggle={(value) => setDraft({ ...draft, [p.key]: Number(value) })}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {p.note}
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <ThemedText type="small" themeColor="textSecondary">
        How long the club keeps members’ records, adults’ and children’s. Concerns are never
        removed, and while a concern names a member nothing about them is removed either: their
        attendance, messages, check-ins, injuries and safeguarding records stay. Injuries of athletes who have left follow Cleared injuries below, counted from
        when they left. Once Remove old records is on, join requests go 90 days after they’re turned down or left unanswered, and
        temporary helpers with no other role a year after their end date.
      </ThemedText>
      <Card style={styles.row}>
        <View style={styles.text}>
          <ThemedText type="smallBold">Remove old records</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Each night, records older than these periods are removed for good. They can’t be brought
            back.
          </ThemedText>
        </View>
        <Switch
          accessibilityLabel="Remove old records"
          value={draft.enabled}
          onValueChange={(enabled) => setDraft({ ...draft, enabled })}
          trackColor={{ true: theme.accent, false: theme.backgroundSelected }}
          thumbColor={theme.text}
          {...(Platform.OS === 'web' ? { activeThumbColor: theme.onAccent } : {})}
        />
      </Card>
      {runLine ? (
        runLine.warning ? (
          <ErrorText>{runLine.text}</ErrorText>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            {runLine.text}
          </ThemedText>
        )
      ) : null}
      {periods.map(period)}
      <View style={styles.period}>
        <ChipGroup
          label="Injury documents"
          options={withSaved(injuryDocumentDays, saved?.injury_documents_days).map((d) => ({
            value: String(d),
            label: days(d),
          }))}
          selected={[String(draft.injury_documents_days)]}
          onToggle={(value) => setDraft({ ...draft, injury_documents_days: Number(value) })}
        />
        <ThemedText type="small" themeColor="textSecondary">
          Letters, reports and photos go this long after the injury is cleared. The injury, its
          sign-offs and who added and viewed each document stay. Recommended: 1 year.
        </ThemedText>
      </View>
      {period(medicalPeriod)}
      {laterPeriods.map(period)}
      {saved?.updated_at ? (
        <ThemedText type="small" themeColor="textSecondary">
          Last changed by {saved.updated_by_name ?? 'an admin'},{' '}
          {formatDateTime(new Date(saved.updated_at))}.
        </ThemedText>
      ) : null}
      <ErrorText>{error}</ErrorText>
      {notice ? (
        <ThemedText type="small" themeColor="textSecondary">
          {notice}
        </ThemedText>
      ) : null}
      <Button title="Save keep periods" onPress={save} busy={busy} disabled={!changed} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  text: { flex: 1, gap: Spacing.one },
  period: { gap: Spacing.one },
});
