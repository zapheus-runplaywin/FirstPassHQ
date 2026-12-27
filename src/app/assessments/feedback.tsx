import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { BACK_AGAIN, useDraftKept } from '@/hooks/use-draft-kept';
import {
  MAX_FEEDBACK_TEXT,
  feedbackProblem,
  feedbackReaders,
  nextForFeedback,
  type AthleteFeedback,
  type FeedbackStatus,
  type RoundSheet,
  type SheetAthlete,
} from '@/lib/assessments';
import { formatDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';

type Words = { wentWell: string; workOn: string };
const differ = (a: Words, b: Words) => a.wentWell.trim() !== b.wentWell.trim() || a.workOn.trim() !== b.workOn.trim();

/**
 * Feedback for one athlete in a round. The head coach writes two boxes, saves
 * a draft only they see, and shares it when ready: the athlete and, under 18,
 * their verified parents then read it under Selection, and so does the panel.
 * Shared feedback is locked until the head coach takes it back. Nobody can
 * reply to it in the app.
 *
 * What was typed is saved as a draft by Next and by going back, not only by
 * Save draft, and reading the screen again never replaces unsaved words.
 */
export default function FeedbackScreen() {
  const { round, athlete } = useLocalSearchParams<{ round: string; athlete: string }>();
  const [loaded, setLoaded] = useState<AthleteFeedback | null>(null);
  // What is on the screen, and what was last saved or loaded: they differ while there are unsaved words.
  const [edit, setEdit] = useState<{ athlete: string; draft: Words; saved: Words } | null>(null);
  const [next, setNext] = useState<SheetAthlete | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('athlete_feedback', {
      p_round_id: round,
      p_athlete_id: athlete,
    });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    const feedback = data as AthleteFeedback;
    setError(null);
    setLoaded(feedback);
    const start = { wentWell: feedback.feedback?.went_well ?? '', workOn: feedback.feedback?.work_on ?? '' };
    setEdit((now) =>
      now && now.athlete === athlete && feedback.can_write && !feedback.feedback?.shared_at && differ(now.draft, now.saved)
        ? now
        : { athlete, draft: start, saved: start },
    );
    if (!feedback.can_write) return;
    // The next athlete with nothing shared, to move on without going back.
    const { data: sheet } = await supabase.rpc('selection_round_sheet', { p_round_id: round });
    const { data: statuses } = await supabase.rpc('selection_round_feedback', { p_round_id: round });
    setNext(
      nextForFeedback((sheet as RoundSheet | null)?.athletes ?? [], (statuses as FeedbackStatus[] | null) ?? [], athlete),
    );
  }, [round, athlete]);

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

  const { wentWell, workOn } = edit?.draft ?? { wentWell: '', workOn: '' };
  const write = (words: Partial<Words>) =>
    setEdit((now) => (now ? { ...now, draft: { ...now.draft, ...words } } : now));
  const unsaved =
    !!edit &&
    !!loaded?.can_write &&
    !loaded.feedback?.shared_at &&
    edit.athlete === athlete &&
    differ(edit.draft, edit.saved);

  /** Saves what is on the screen, and says whether it was. */
  async function store(share: boolean, leaving = false): Promise<boolean> {
    const problem = feedbackProblem(wentWell, workOn, share);
    if (problem) {
      setError(leaving ? `${problem}. ${BACK_AGAIN}` : problem);
      return false;
    }
    setBusy(true);
    setError(null);
    setSaved(false);
    const { error: saveError } = await supabase.rpc('save_assessment_feedback', {
      p_round_id: round,
      p_athlete_id: athlete,
      p_went_well: wentWell.trim(),
      p_work_on: workOn.trim(),
      p_share: share,
    });
    setBusy(false);
    if (saveError) {
      setError(leaving ? `${saveError.message}. ${BACK_AGAIN}` : saveError.message);
      return false;
    }
    setEdit((now) => (now && now.athlete === athlete ? { ...now, saved: { wentWell, workOn } } : now));
    return true;
  }

  useDraftKept(unsaved ? JSON.stringify([wentWell, workOn]) : null, () => store(false, true));

  if (!loaded || edit?.athlete !== athlete) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const { feedback } = loaded;
  const name = loaded.athlete_name ?? 'Athlete';

  async function save(share: boolean) {
    if (!(await store(share))) return;
    await load();
    setSaved(!share);
  }

  /** To the next athlete, once what is on the screen is saved. */
  async function goTo(id: string) {
    if (unsaved && !(await store(false))) return;
    router.replace({ pathname: '/assessments/feedback', params: { round, athlete: id } });
  }

  async function takeBack() {
    setBusy(true);
    setError(null);
    const { error: backError } = await supabase.rpc('withdraw_assessment_feedback', {
      p_round_id: round,
      p_athlete_id: athlete,
    });
    if (backError) setError(backError.message);
    else await load();
    setBusy(false);
  }

  const heading = (
    <>
      <ThemedText type="subtitle" accessibilityRole="header">{name}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {loaded.round_name}
        {loaded.closed ? ' · closed' : ''}
      </ThemedText>
    </>
  );
  const onwards =
    next && loaded.can_write ? (
      <Button
        title={`Next: ${next.name ?? 'Athlete'}`}
        variant="secondary"
        busy={busy}
        onPress={() => goTo(next.id)}
      />
    ) : null;

  // Shared, or a draft nobody can change now: read only.
  if (feedback && (feedback.shared_at || !loaded.can_write)) {
    return (
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        {heading}
        <ThemedText type="smallBold">
          {feedback.shared_at
            ? `Shared by ${feedback.author_name} on ${formatDateString(feedback.shared_at.slice(0, 10))} · ${
                feedback.seen_at ? `first read ${formatDateString(feedback.seen_at.slice(0, 10))}` : 'not read yet'
              }`
            : 'A draft that was never shared'}
        </ThemedText>
        <ErrorText>{error}</ErrorText>
        {feedback.went_well ? (
          <Card style={styles.card}>
            <ThemedText type="cardTitle">What went well</ThemedText>
            <ThemedText type="small">{feedback.went_well}</ThemedText>
          </Card>
        ) : null}
        {feedback.work_on ? (
          <Card style={styles.card}>
            <ThemedText type="cardTitle">What to work on</ThemedText>
            <ThemedText type="small">{feedback.work_on}</ThemedText>
          </Card>
        ) : null}
        {onwards}
        {loaded.can_write ? (
          <ConfirmDelete
            title="Take back to change"
            warning={`${name} will no longer see this feedback until you share it again. Taking it back is kept in the audit report.`}
            confirmTitle="Take it back"
            onConfirm={takeBack}
            busy={busy}
          />
        ) : null}
      </Screen>
    );
  }

  if (!loaded.can_write) {
    return (
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        {heading}
        <ThemedText type="small" themeColor="textSecondary">
          {loaded.closed
            ? 'No feedback was shared with this athlete.'
            : 'The head coach hasn’t shared feedback with this athlete yet.'}
        </ThemedText>
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {heading}
      <TextField
        label="What went well"
        value={wentWell}
        onChangeText={(text) => write({ wentWell: text })}
        placeholder="Such as “Strong, early leads into space”"
        multiline
        maxLength={MAX_FEEDBACK_TEXT}
      />
      <TextField
        label="What to work on"
        value={workOn}
        onChangeText={(text) => write({ workOn: text })}
        placeholder="Such as “Left-hand pass under pressure”"
        multiline
        maxLength={MAX_FEEDBACK_TEXT}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Only you see a draft. Nothing about health, injuries or wellbeing goes here.
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      {saved ? (
        <ThemedText type="small" themeColor="textSecondary">
          Draft saved.
        </ThemedText>
      ) : null}
      <Button title="Save draft" variant="secondary" onPress={() => save(false)} busy={busy} />
      <ConfirmDelete
        title={`Share with ${name}`}
        warning={feedbackReaders(loaded)}
        confirmTitle="Share now"
        onConfirm={() => save(true)}
        busy={busy}
      />
      {onwards}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
});
