import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Fold } from '@/components/fold';
import { RowGroup } from '@/components/row-group';
import { Screen } from '@/components/screen';
import { SettingRow } from '@/components/setting-row';
import { SettingSwitch } from '@/components/setting-switch';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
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

type SurveyRetention = Pick<
  Retention,
  'surveys_months' | 'shared_surveys_months' | 'team_polls_months'
>;

type MoreRetention = Pick<
  Retention,
  'injuries_months' | 'safeguarding_months' | 'award_votes_months' | 'awards_months'
>;

type LaterRetention = Pick<Retention, 'tours_months' | 'play_ups_months' | 'milestones_months'>;

type PeriodKey = Exclude<keyof Retention, 'enabled' | 'updated_by_name' | 'updated_at'>;

/** Who a kind of record is about, which is how the screen groups them. */
type About = 'children' | 'athletes' | 'everyone';

type Period = {
  key: PeriodKey;
  about: About;
  label: string;
  note: string;
  choices: number[];
  /** What the club is advised to choose, in months (days for injury documents); 0 is for good. */
  recommended: number;
};

const GROUPS: { about: About; title: string }[] = [
  { about: 'children', title: 'Children' },
  { about: 'athletes', title: 'Athletes' },
  { about: 'everyone', title: 'All members' },
];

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

/** Every kind of record, in the order each group lists them. A period of 0 keeps them for good. */
const PERIODS: Period[] = [
  {
    key: 'check_ins_months',
    about: 'athletes',
    label: 'Daily check-ins',
    note: 'From the day of the check-in, with the training sessions athletes log beside them. Coaches use recent weeks, so 1 year is enough for most clubs. If a check-in worries you, raise a concern: concerns are never removed.',
    choices: [3, 6, 12, 24],
    recommended: 12,
  },
  {
    key: 'goals_months',
    about: 'athletes',
    label: 'Game goals, reflections and athletes’ season KPIs',
    note: 'Game goals from the game, with their comments and team goals. Athletes’ season KPIs and reviews from their last change, once their season is archived. Recommended: 1 year.',
    choices: oneToFive,
    recommended: 12,
  },
  {
    key: 'messages_months',
    about: 'everyone',
    label: 'Message text',
    note: 'Messages between adults. Only the words go: the message stays, with who sent it, who it went to and who read it. Recommended: 3 years.',
    choices: [12, 24, 36, 60, 84],
    recommended: 36,
  },
  {
    key: 'child_messages_months',
    about: 'children',
    label: 'Message text involving a child',
    note: 'Messages sent by or to anyone who was under 18 at the time, kept at least as long as other messages so a late complaint about what was said can still be checked. Recommended: 7 years.',
    choices: children,
    recommended: 84,
  },
  {
    key: 'attendance_months',
    about: 'athletes',
    label: 'Attendance',
    note: 'Who was at each session, with absences and session plans, from the day of the session. Keep it 10 or 15 years if your insurer or governing body asks for proof of who was at training. Recommended: 1 year.',
    choices: [...oneToFive, 120, 180],
    recommended: 12,
  },
  {
    key: 'certificates_months',
    about: 'everyone',
    label: 'Training certificates',
    note: 'From when the certificate was added, with its file. Recommended: 1 year.',
    choices: oneToFive,
    recommended: 12,
  },
  {
    key: 'surveys_months',
    about: 'everyone',
    label: 'Surveys from the committee and admins',
    note: 'From when the survey closes, with its questions, answers and who it went to. Recommended: 3 years.',
    choices: [12, 24, 36, 60, 84],
    recommended: 36,
  },
  {
    key: 'shared_surveys_months',
    about: 'everyone',
    label: 'Squad and team surveys shared with admins or the committee',
    note: 'Coaches’ and managers’ surveys that admins see, from when they close. Recommended: 2 years.',
    choices: [12, 24, 36, 60, 84],
    recommended: 24,
  },
  {
    key: 'team_polls_months',
    about: 'everyone',
    label: 'Squad and team polls kept in the team',
    note: 'Coaches’ quick polls nobody else sees, and captains’ polls, from when they close. Recommended: 6 months.',
    choices: [3, 6, 12, 24],
    recommended: 6,
  },
  {
    key: 'access_log_months',
    about: 'children',
    label: 'Who viewed a child’s records',
    note: 'Which adults opened a child’s details, so a guardian or the club can check later. Recommended: 7 years.',
    choices: children,
    recommended: 84,
  },
  {
    key: 'injury_documents_days',
    about: 'athletes',
    label: 'Injury documents',
    note: 'Letters, reports and photos go this long after the injury is cleared. The injury, its sign-offs and who added and viewed each document stay. Recommended: 1 year.',
    choices: [90, 365, 1095],
    recommended: 365,
  },
  {
    key: 'medical_months',
    about: 'athletes',
    label: 'Medical and emergency details',
    note: 'Emergency contacts, allergies, conditions, medications and action plans, when nobody has done their yearly check for this long. The athlete or their parents see the date before it happens. Recommended: 2 years, a year after the check falls overdue, because details nobody has checked can’t be relied on in an emergency.',
    choices: [24, 36, 60, 84],
    recommended: 24,
  },
  {
    key: 'injuries_months',
    about: 'athletes',
    label: 'Cleared injuries',
    note: 'The injury, its updates, sign-offs and who viewed its documents, from when it was cleared, once its documents have gone. Injuries not yet cleared stay while the athlete is a member; for an athlete who has left, each of their injuries goes this long after they left. Recommended: 7 years, which covers the time limits for injury claims, including for children.',
    choices: [36, 60, 84, 120],
    recommended: 84,
  },
  {
    key: 'safeguarding_months',
    about: 'everyone',
    label: 'Safeguarding records',
    note: 'Stand-downs, Screening Unit notices, exemptions, consents, code of conduct acceptances, policy acknowledgements and guardian link history, from when each one ended. Anything still in force stays, and concerns are never removed. The Royal Commission into Institutional Responses to Child Sexual Abuse recommended keeping these records at least 45 years, because survivors often come forward decades later. Recommended: 30 years.',
    choices: [84, 120, 180, 240, 360, 540, 0],
    recommended: 360,
  },
  {
    key: 'award_votes_months',
    about: 'everyone',
    label: 'Who voted for whom in awards',
    note: 'From when the award closes. The points and results stay; only who cast each vote goes. Recommended: 1 year.',
    choices: [12, 24, 36, 60],
    recommended: 12,
  },
  {
    key: 'awards_months',
    about: 'everyone',
    label: 'Awards and their results',
    note: 'From when the award closes, with every vote. At least as long as who voted for whom. Recommended: 10 years.',
    choices: [36, 60, 120, 240, 0],
    recommended: 120,
  },
  {
    key: 'assessments_months',
    about: 'athletes',
    label: 'Selection assessments',
    note: 'A selection round with its panel, dates and every observation, from the day the round ends, or the day it was closed if that was later. A round stays while a concern names anyone assessed in it. Recommended: 1 year, long enough to answer a question or appeal about a selection.',
    choices: [12, 24, 36, 60, 84],
    recommended: 12,
  },
  {
    key: 'tours_months',
    about: 'athletes',
    label: 'Tours',
    note: 'A tour with its touring teams, tasks and who did them, and the places of athletes brought in for it, from the tour’s last day. A tour stays while a concern names anyone on it. Recommended: 1 year.',
    choices: [12, 24, 36, 60, 0],
    recommended: 12,
  },
  {
    key: 'play_ups_months',
    about: 'athletes',
    label: 'Playing up',
    note: 'Who was brought in or asked for each game, who released or declined it, and the place they had for the day, from the day of the game. The Playing up report reads these. Recommended: 7 years, long enough to answer a later question about eligibility or a child’s welfare.',
    choices: [36, 60, 84, 120, 0],
    recommended: 84,
  },
  {
    key: 'milestones_months',
    about: 'everyone',
    label: 'Milestones',
    note: 'Milestones on the club’s wall, from the day each was reached. Recommended: keep for good, as part of the club’s history.',
    choices: [60, 120, 240, 0],
    recommended: 0,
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

/** A period as the screen says it: days for injury documents, months for the rest. */
function length(key: PeriodKey, n: number) {
  return key === 'injury_documents_days' ? days(n) : months(n);
}

/**
 * How long the club keeps everyday records, and the switch that lets the
 * daily clean-up remove anything older. Concerns are never removed. Injury
 * files go a chosen time after clearance, and the injury a chosen time after
 * that; an athlete who left keeps theirs that long from when they left. A period the club saved before it stopped
 * being offered still shows, so saving never shortens it.
 */
export function RecordRetention() {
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

  if (!draft) return <Screen>{null}</Screen>;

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
    const { error: moreError } =
      firstError || surveyError
        ? { error: null }
        : await supabase.rpc('admin_set_more_record_retention', {
            p_injuries_months: draft.injuries_months,
            p_safeguarding_months: draft.safeguarding_months,
            p_award_votes_months: draft.award_votes_months,
            p_awards_months: draft.awards_months,
          });
    setBusy(false);
    const { error: medicalError } =
      firstError || surveyError || moreError
        ? { error: null }
        : await supabase.rpc('admin_set_medical_keep_months', { p_months: draft.medical_months });
    const { error: assessmentError } =
      firstError || surveyError || moreError || medicalError
        ? { error: null }
        : await supabase.rpc('admin_set_assessment_keep_months', {
            p_months: draft.assessments_months,
          });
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

  function period(p: Period) {
    if (!draft) return null;
    const now = draft[p.key];
    return (
      <SettingRow
        key={p.key}
        label={p.label}
        value={length(p.key, now)}
        mark={
          now === p.recommended
            ? null
            : `Recommended: ${length(p.key, p.recommended).toLowerCase()}`
        }>
        <View accessibilityLabel={`How long to keep: ${p.label}`}>
          <ChipGroup
            options={withSaved(p.choices, saved?.[p.key]).map((n) => ({
              value: String(n),
              label: length(p.key, n),
            }))}
            selected={[String(now)]}
            onToggle={(value) => setDraft({ ...draft, [p.key]: Number(value) })}
          />
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {p.note}
        </ThemedText>
      </SettingRow>
    );
  }

  return (
    <Screen
      footer={
        <>
          <ErrorText>{error}</ErrorText>
          {notice && !changed ? (
            <ThemedText type="small" themeColor="textSecondary">
              {notice}
            </ThemedText>
          ) : null}
          <Button title="Save keep periods" onPress={save} busy={busy} disabled={!changed} />
        </>
      }>
      <View style={styles.section}>
        <ThemedText type="small" themeColor="textSecondary">
          How long the club keeps members’ records, adults’ and children’s. Concerns are never
          removed.
        </ThemedText>
        <Fold title="What else stays, and what else goes">
          <ThemedText type="small" themeColor="textSecondary">
            While a concern names a member nothing about them is removed either: their attendance,
            messages, check-ins, injuries and safeguarding records stay. Injuries of athletes who
            have left follow Cleared injuries below, counted from when they left. Once Remove old
            records is on, join requests go 90 days after they’re turned down or left unanswered,
            and temporary helpers with no other role a year after their end date.
          </ThemedText>
        </Fold>
        <Card style={styles.row}>
          <View style={styles.text}>
            <ThemedText type="cardTitle">Remove old records</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Each night, records older than these periods are removed for good. They can’t be
              brought back.
            </ThemedText>
          </View>
          <SettingSwitch
            label="Remove old records"
            value={draft.enabled}
            onValueChange={(enabled) => setDraft({ ...draft, enabled })}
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
      </View>
      {GROUPS.map((group) => (
        <View key={group.about} style={styles.section}>
          <ThemedText type="section">{group.title}</ThemedText>
          <RowGroup testID={`keep-${group.about}`}>
            {PERIODS.filter((p) => p.about === group.about).map(period)}
          </RowGroup>
        </View>
      ))}
      {saved?.updated_at ? (
        <ThemedText type="small" themeColor="textSecondary">
          Last changed by {saved.updated_by_name ?? 'an admin'},{' '}
          {formatDateTime(new Date(saved.updated_at))}.
        </ThemedText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  text: { flex: 1, gap: Spacing.one },
});
