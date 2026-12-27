import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { DateField } from '@/components/date-field';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  CONTEXTS,
  MAX_EVIDENCE,
  observationProblem,
  nextAthlete,
  setStep,
  toggleSeen,
  type AthleteAssessment,
  type ObservationContext,
  type ObservationRating,
  type RoundSheet,
  type SheetAthlete,
} from '@/lib/assessments';
import { formatDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';

/**
 * Adds an observation about an athlete, changes one of the member's own
 * while it is still open (opened with its id), or adds a correction to one
 * that is locked (opened with the id it corrects).
 *
 * The criteria are picked one group at a time from a short list: a tap says
 * the observation shows it, and a step on the scale is optional. A new
 * observation can be saved and the next athlete opened in one press, keeping
 * where and when, for a coach working down the list at training.
 */
export default function ObserveScreen() {
  const { athlete } = useLocalSearchParams<{ athlete: string }>();
  // A form for each athlete, so one athlete's words can never be saved about the next.
  return <ObserveForm key={athlete} />;
}

function ObserveForm() {
  // `context`, `on` and `about` start a new observation about a game, or one moment in it,
  // from the athlete's Games tab.
  const { round, athlete, id, corrects, context: startContext, on: startOn, about, saved } = useLocalSearchParams<{
    round: string;
    athlete: string;
    id?: string;
    corrects?: string;
    context?: string;
    on?: string;
    about?: string;
    /** Set when the last athlete's observation was just saved. */
    saved?: string;
  }>();
  const [assessment, setAssessment] = useState<AthleteAssessment | null>(null);
  const [context, setContext] = useState<ObservationContext | null>('training');
  const [observedOn, setObservedOn] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [ratings, setRatings] = useState<ObservationRating[]>([]);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [next, setNext] = useState<SheetAthlete | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .rpc('athlete_assessment', { p_round_id: round, p_athlete_id: athlete })
      .then(({ data, error: loadError }) => {
        if (loadError) {
          setError(loadError.message);
          return;
        }
        const loaded = data as AthleteAssessment;
        setAssessment(loaded);
        const existing = id ? loaded.observations.find((o) => o.id === id) : undefined;
        if (existing) {
          setContext(existing.context);
          setObservedOn(existing.observed_on);
          setNote(existing.note ?? '');
          setRatings(existing.ratings);
          const rated = new Set(existing.ratings.map((r) => r.item_key));
          setOpenGroup(loaded.criteria.groups.find((g) => g.items.some((i) => rated.has(i.key)))?.key ?? null);
        } else {
          if (CONTEXTS.some((c) => c.value === startContext)) setContext(startContext as ObservationContext);
          // A day in the round, never one still to come: the form's own check covers the rest.
          setObservedOn(startOn && /^\d{4}-\d{2}-\d{2}$/.test(startOn) && startOn <= loaded.today ? startOn : loaded.today);
          // Where and when in the game, for the selector to finish with what they saw.
          if (typeof about === 'string' && about) setNote(about.slice(0, MAX_EVIDENCE));
        }
      });
  }, [round, athlete, id, startContext, startOn, about]);

  // Who comes after this athlete on the round's list; nobody while changing or correcting one.
  useEffect(() => {
    if (id || corrects) return;
    supabase
      .rpc('selection_round_sheet', { p_round_id: round })
      .then(({ data }) => setNext(nextAthlete((data as RoundSheet | null)?.athletes ?? [], athlete)));
  }, [round, athlete, id, corrects]);

  if (!assessment) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const corrected = corrects ? assessment.observations.find((o) => o.id === corrects) : undefined;

  async function save(then?: SheetAthlete) {
    if (!assessment) return;
    const problem = observationProblem({ context, observedOn, note, ratings }, assessment.today, assessment.starts_on);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    const { error: saveError } = await supabase.rpc('save_assessment_observation', {
      p_id: id ?? null,
      p_round_id: round,
      p_athlete_id: athlete,
      p_context: context,
      p_observed_on: observedOn,
      p_note: note,
      p_ratings: ratings,
      p_corrects_id: corrects ?? null,
    });
    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    if (then) {
      router.replace({
        pathname: '/assessments/observe',
        params: { round, athlete: then.id, context: context ?? 'training', on: observedOn ?? '', saved: '1' },
      });
    } else router.back();
  }

  async function remove() {
    setBusy(true);
    const { error: deleteError } = await supabase.rpc('delete_assessment_observation', { p_id: id });
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    router.back();
  }

  const group = assessment.criteria.groups.find((g) => g.key === openGroup);
  const seenIn = (items: { key: string }[]) => ratings.filter((r) => items.some((i) => i.key === r.item_key)).length;

  return (
    <Screen
      footer={
        <>
          <ErrorText>{error}</ErrorText>
          <Button title={id ? 'Save' : corrects ? 'Add correction' : 'Add observation'} onPress={() => save()} busy={saving} />
          {next ? (
            <Button
              title={`Save and next: ${next.name ?? 'Athlete'}`}
              variant="secondary"
              onPress={() => save(next)}
              disabled={saving}
            />
          ) : null}
        </>
      }>
      <ThemedText type="subtitle" accessibilityRole="header">{assessment.athlete_name ?? 'Athlete'}</ThemedText>
      {saved ? <StatusLine text="Observation saved. Now the next athlete." tone="done" /> : null}
      {corrected ? (
        <ThemedText type="small" themeColor="textSecondary">
          A correction to your observation of {formatDateString(corrected.observed_on)}. The
          original stays on the record with this beside it.
        </ThemedText>
      ) : null}
      <TextField
        label="What you saw"
        value={note}
        onChangeText={setNote}
        placeholder="Such as “Won three intercepts in the second quarter”"
        multiline
        maxLength={MAX_EVIDENCE}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Write as if the athlete may read it one day. A worry about a child’s safety is raised as a
        concern from Today, not here.
      </ThemedText>
      <ChipGroup
        label="Where you saw it"
        options={CONTEXTS}
        selected={context ? [context] : []}
        onToggle={setContext}
      />
      <DateField
        label="When"
        value={observedOn}
        onChange={setObservedOn}
        quickPicks={[
          { label: 'Today', days: 0 },
          { label: 'Yesterday', days: -1 },
        ]}
        latest={assessment.ends_on && assessment.ends_on < assessment.today ? assessment.ends_on : assessment.today}
      />

      <ThemedText type="section">Which criteria it shows</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Choose a group, then tap what you saw. One is enough.
      </ThemedText>
      <ChipGroup
        options={assessment.criteria.groups.map((g) => ({
          value: g.key,
          label: seenIn(g.items) > 0 ? `${g.name} (${seenIn(g.items)})` : g.name,
        }))}
        selected={openGroup ? [openGroup] : []}
        onToggle={(key) => setOpenGroup((now) => (now === key ? null : key))}
      />
      {group ? (
        <Card style={styles.group}>
          <ChipGroup
            label={group.name}
            options={group.items.map((i) => ({ value: i.key, label: i.name }))}
            selected={ratings.map((r) => r.item_key)}
            onToggle={(key) => setRatings((all) => toggleSeen(all, key))}
          />
          {group.items
            .filter((item) => ratings.some((r) => r.item_key === item.key))
            .map((item) => (
              <ChipGroup
                key={item.key}
                label={`${item.name}: how well (optional)`}
                options={group.scale.map((step, index) => ({ value: String(index + 1), label: step }))}
                selected={[String(ratings.find((r) => r.item_key === item.key)?.rating ?? '')]}
                onToggle={(step) => setRatings((all) => setStep(all, item.key, Number(step)))}
              />
            ))}
        </Card>
      ) : null}

      {id ? (
        <ConfirmDelete
          title="Remove"
          warning="This removes your observation. You can remove or change one until the end of the day after you wrote it."
          confirmTitle="Remove observation"
          onConfirm={remove}
          busy={busy}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.three },
});
