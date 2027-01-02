import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';

import { DateField } from '@/components/date-field';
import { Fold } from '@/components/fold';
import { RehabDays } from '@/components/rehab-days';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow, Card, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { clubToday } from '@/lib/club-time';
import { addDays } from '@/lib/format';
import { formatDateString, parseDateString, toDateString } from '@/lib/injuries';
import { logRecordView } from '@/lib/record-access';
import {
  activeExercises,
  daysLabel,
  loadInjuryRehab,
  MAX_EXERCISES,
  MAX_REVIEW_DAYS,
  planCount,
  planLapsed,
  planTitles,
  reviewLabel,
  reviewRehabPlan,
  stoppedExercises,
  stoppedLabel,
  stopRehabExercise,
  type InjuryRehab,
  type RehabExercise,
  type RehabPlan,
} from '@/lib/rehab';

/** An injury's rehab exercises: what each is, the days done, and changing the member's own side. */
export default function RehabPlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [rehab, setRehab] = useState<InjuryRehab | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const result = await loadInjuryRehab(id);
    setError(result.error ? result.error.message : null);
    if (result.error) return;
    setRehab(result.rehab);
    // Opened from a to-do, this may be the only page of the injury they read.
    if (result.rehab) logRecordView(result.rehab.athlete_id, 'injury', id);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!rehab) {
    return (
      <Screen>
        {error ? (
          <ErrorText>{error}</ErrorText>
        ) : (
          <ThemedText themeColor="textSecondary">
            {rehab === null ? 'These exercises aren’t available.' : 'Loading…'}
          </ThemedText>
        )}
      </Screen>
    );
  }

  const mine = rehab.plans.find((p) => p.source === rehab.side);
  const active = mine ? activeExercises(mine).length : 0;
  const canAdd = active > 0 ? rehab.open && active < MAX_EXERCISES : rehab.can_start;

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ThemedText type="section">{rehab.athlete_name ?? 'Former member'}</ThemedText>
      {rehab.side === null ? (
        <ThemedText type="small" themeColor="textSecondary">
          They have left the club. The exercises stay with the injury record; which days were done
          doesn’t.
        </ThemedText>
      ) : null}
      {rehab.plans.map((plan) => (
        <Plan key={plan.source} plan={plan} rehab={rehab} onChanged={load} />
      ))}
      {rehab.plans.length === 0 ? (
        <ThemedText themeColor="textSecondary">No exercises yet.</ThemedText>
      ) : null}
      {canAdd ? (
        <Button
          title={rehab.side === 'club' ? 'Add an exercise' : 'Add another physio’s exercise'}
          onPress={() =>
            router.push({ pathname: '/injuries/rehab-exercise', params: { id: rehab.injury_id } })
          }
        />
      ) : null}
      {rehab.side ? (
        <ThemedText type="small" themeColor="textSecondary">
          The athlete, their parents if they’re under 18, and the physios who look after them can
          see this. Coaches, managers, the committee and admins can’t.
        </ThemedText>
      ) : null}
    </Screen>
  );
}

function Plan({
  plan,
  rehab,
  onChanged,
}: {
  plan: RehabPlan;
  rehab: InjuryRehab;
  onChanged: () => Promise<void>;
}) {
  const today = clubToday();
  const active = activeExercises(plan);
  const stopped = stoppedExercises(plan);
  const mine = rehab.open && plan.source === rehab.side;
  const lapsed = rehab.open && planLapsed(plan, today);
  return (
    <View style={styles.plan}>
      <ThemedText type="section">{planTitles[plan.source]}</ThemedText>
      {plan.source === 'family' ? (
        <ThemedText type="small" themeColor="textSecondary">
          Not checked by a club physio.
        </ThemedText>
      ) : null}
      {rehab.side ? <ThemedText>{planCount(plan)}</ThemedText> : null}
      {active.length === 0 ? (
        <StatusLine text="Ended" />
      ) : rehab.open ? (
        <StatusLine text={reviewLabel(plan, today)} tone={lapsed ? 'attention' : 'quiet'} />
      ) : null}
      {active.map((exercise) => (
        <ExerciseCard
          key={exercise.id}
          exercise={exercise}
          plan={plan}
          rehab={rehab}
          onChanged={onChanged}
        />
      ))}
      {mine && active.length > 0 ? (
        <Review plan={plan} injuryId={rehab.injury_id} today={today} onChanged={onChanged} />
      ) : null}
      {stopped.length > 0 ? (
        <Fold title={`Stopped or changed (${stopped.length})`} about={planTitles[plan.source]}>
          {stopped.map((exercise) => (
            <Card key={exercise.id}>
              <Words exercise={exercise} />
              <ThemedText type="small" themeColor="textSecondary">
                {stoppedLabel(exercise)}
              </ThemedText>
              {exercise.stop_reason ? (
                <ThemedText type="small">“{exercise.stop_reason}”</ThemedText>
              ) : null}
            </Card>
          ))}
        </Fold>
      ) : null}
    </View>
  );
}

function Words({ exercise }: { exercise: RehabExercise }) {
  return (
    <>
      <ThemedText type="cardTitle">{exercise.name}</ThemedText>
      {exercise.how ? <ThemedText type="small">{exercise.how}</ThemedText> : null}
      <ThemedText type="small" themeColor="textSecondary">
        {daysLabel(exercise.days)}
        {exercise.added_by_name ? ` · from ${exercise.added_by_name}` : ''}
      </ThemedText>
    </>
  );
}

function ExerciseCard({
  exercise,
  plan,
  rehab,
  onChanged,
}: {
  exercise: RehabExercise;
  plan: RehabPlan;
  rehab: InjuryRehab;
  onChanged: () => Promise<void>;
}) {
  const [stopping, setStopping] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mine = rehab.open && plan.source === rehab.side;
  // A physio can stop one the family added, and says why.
  const canStop = mine || (rehab.open && rehab.side === 'club');
  const needsReason = canStop && !mine;

  async function stop() {
    if (needsReason && !reason.trim()) {
      setError('Say why, for the family to read.');
      return;
    }
    setBusy(true);
    setError(null);
    const failed = await stopRehabExercise(exercise.id, reason);
    setBusy(false);
    if (failed) setError(failed.message);
    else await onChanged();
  }

  return (
    <Card>
      <Words exercise={exercise} />
      <RehabDays days={exercise.recent} />
      {stopping ? (
        <View style={styles.stop}>
          <TextField
            label={needsReason ? 'Why, for the family to read' : 'Why (optional)'}
            value={reason}
            onChangeText={setReason}
            maxLength={500}
          />
          <ErrorText>{error}</ErrorText>
          <Button title="Stop this exercise" variant="danger" onPress={stop} busy={busy} />
          <Button title="Cancel" variant="secondary" onPress={() => setStopping(false)} />
        </View>
      ) : canStop ? (
        <View style={styles.stop}>
          <ButtonRow>
            {mine ? (
              <Button
                title="Change"
                accessibilityLabel={`Change ${exercise.name}`}
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/injuries/rehab-exercise',
                    params: { id: rehab.injury_id, exercise: exercise.id },
                  })
                }
              />
            ) : null}
            <Button
              title="Stop"
              accessibilityLabel={`Stop ${exercise.name}`}
              variant="secondary"
              onPress={() => setStopping(true)}
            />
          </ButtonRow>
        </View>
      ) : null}
    </Card>
  );
}

/** Keeping the plan going to a new review date, or ending it. */
function Review({
  plan,
  injuryId,
  today,
  onChanged,
}: {
  plan: RehabPlan;
  injuryId: string;
  today: string;
  onChanged: () => Promise<void>;
}) {
  const inDays = (days: number) => toDateString(addDays(parseDateString(today), days));
  const [until, setUntil] = useState(inDays(14));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function review(date: string | null) {
    setBusy(true);
    setError(null);
    const failed = await reviewRehabPlan(injuryId, date);
    setBusy(false);
    if (failed) setError(failed.message);
    else await onChanged();
  }

  const form = (
    <>
      <DateField
        label="Keep going until"
        value={until}
        onChange={setUntil}
        earliest={inDays(1)}
        latest={inDays(MAX_REVIEW_DAYS)}
        quickPicks={[
          { label: '1 week', days: 7 },
          { label: '2 weeks', days: 14 },
          { label: '4 weeks', days: 28 },
          { label: '6 weeks', days: 42 },
        ]}
      />
      <ErrorText>{error}</ErrorText>
      <Button title={`Keep until ${formatDateString(until)}`} onPress={() => review(until)} busy={busy} />
      <ConfirmDelete
        title="End these exercises"
        warning="They stop showing from today. What was done is kept."
        confirmTitle="End them"
        onConfirm={() => review(null)}
        busy={busy}
      />
    </>
  );
  // Due within 3 days, as the to-do is, or passed: open and ready.
  return plan.review_on <= inDays(3) ? (
    <Card style={styles.review}>
      <ThemedText type="cardTitle">Keep, change or end them?</ThemedText>
      {form}
    </Card>
  ) : (
    <Fold title="Change the review date or end them" about={planTitles[plan.source]}>
      {form}
    </Fold>
  );
}

const styles = StyleSheet.create({
  plan: { gap: Spacing.two },
  stop: { gap: Spacing.two, paddingTop: Spacing.two },
  review: { gap: Spacing.two },
});
