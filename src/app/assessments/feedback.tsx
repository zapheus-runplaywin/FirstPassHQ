import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Fold } from '@/components/member-tabs';
import { ReleasedAssessmentView } from '@/components/released-assessment';
import { Screen } from '@/components/screen';
import { ShareParts, Tick } from '@/components/share-parts';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { BACK_AGAIN, useDraftKept } from '@/hooks/use-draft-kept';
import {
  MAX_FEEDBACK_TEXT,
  defaultReleaseParts,
  feedbackProblem,
  internalNotesLine,
  nextForFeedback,
  releasePartsLine,
  releasePreview,
  roundTitle,
  shareProblem,
  shareWarning,
  type AssessmentSummary,
  type AthleteFeedback,
  type AthleteRelease,
  type FeedbackStatus,
  type OtherSummary,
  type ReleaseParts,
  type ReleaseStatus,
  type RoundSheet,
  type SheetAthlete,
} from '@/lib/assessments';
import { formatDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';

type Words = { wentWell: string; workOn: string };
const differ = (a: Words, b: Words) => a.wentWell.trim() !== b.wentWell.trim() || a.workOn.trim() !== b.workOn.trim();
const day = (at: string) => formatDateString(at.slice(0, 10));
const read = (at: string | null) => (at ? `first read ${day(at)}` : 'not read yet');

/**
 * Share with athlete: the one screen where the head coach of a round's squad
 * or team tells an athlete how they went. Two boxes in their own words and,
 * if they choose, parts of their own signed summary, shared together. The
 * athlete and, under 18, their verified parents read it at the same moment,
 * under Selection. What the other selectors signed is folded here for the
 * head coach to draw on, and is never shared.
 *
 * What was typed is saved as a draft by Next and by going back, not only by
 * Save draft, and reading the screen again never replaces unsaved words.
 * Shared is locked until the head coach takes it back. Nobody can reply.
 */
export default function ShareScreen() {
  const { round, athlete } = useLocalSearchParams<{ round: string; athlete: string }>();
  // Next opens another athlete in place of this one, so each starts afresh.
  return <Share key={`${round}/${athlete}`} round={round} athlete={athlete} />;
}

function Share({ round, athlete }: { round: string; athlete: string }) {
  const [loaded, setLoaded] = useState<AthleteFeedback | null>(null);
  const [release, setRelease] = useState<AthleteRelease | null>(null);
  const [others, setOthers] = useState<OtherSummary[]>([]);
  // The parts ticked, or null while none of the summary is being added.
  const [parts, setParts] = useState<ReleaseParts | null>(null);
  const [preview, setPreview] = useState(false);
  // What is on the screen, and what was last saved or loaded: they differ while there are unsaved words.
  const [edit, setEdit] = useState<{ athlete: string; draft: Words; saved: Words } | null>(null);
  const [next, setNext] = useState<SheetAthlete | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const args = { p_round_id: round, p_athlete_id: athlete };
    const [words, summary] = await Promise.all([
      supabase.rpc('athlete_feedback', args),
      supabase.rpc('athlete_release', args),
    ]);
    if (words.error) {
      setError(words.error.message);
      return;
    }
    const feedback = words.data as AthleteFeedback;
    const parted = (summary.data as AthleteRelease | null) ?? null;
    setError(null);
    setLoaded(feedback);
    setRelease(parted);
    const start = { wentWell: feedback.feedback?.went_well ?? '', workOn: feedback.feedback?.work_on ?? '' };
    setEdit((now) =>
      now && now.athlete === athlete && feedback.can_write && !feedback.feedback?.shared_at && differ(now.draft, now.saved)
        ? now
        : { athlete, draft: start, saved: start },
    );
    if (!feedback.can_write) return;
    // The next athlete with nothing shared, to move on without going back, and
    // what the other selectors signed, which the database gives once the
    // head coach's own is signed.
    const [sheet, statuses, releases, mine] = await Promise.all([
      supabase.rpc('selection_round_sheet', { p_round_id: round }),
      supabase.rpc('selection_round_feedback', { p_round_id: round }),
      supabase.rpc('selection_round_releases', { p_round_id: round }),
      parted?.my_summary_signed ? supabase.rpc('my_assessment_summary', args) : Promise.resolve({ data: null }),
    ]);
    setOthers((mine.data as AssessmentSummary | null)?.others ?? []);
    setNext(
      nextForFeedback(
        (sheet.data as RoundSheet | null)?.athletes ?? [],
        (statuses.data as FeedbackStatus[] | null) ?? [],
        athlete,
        (releases.data as ReleaseStatus[] | null) ?? [],
      ),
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

  /** Saves what is on the screen as a draft, and says whether it was. */
  async function store(leaving = false): Promise<boolean> {
    const problem = feedbackProblem(wentWell, workOn);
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
      p_share: false,
    });
    setBusy(false);
    if (saveError) {
      setError(leaving ? `${saveError.message}. ${BACK_AGAIN}` : saveError.message);
      return false;
    }
    setEdit((now) => (now && now.athlete === athlete ? { ...now, saved: { wentWell, workOn } } : now));
    return true;
  }

  useDraftKept(unsaved ? JSON.stringify([wentWell, workOn]) : null, () => store(true));

  if (!loaded || edit?.athlete !== athlete) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const { feedback } = loaded;
  const name = loaded.athlete_name ?? 'Athlete';
  const wordsShared = feedback?.shared_at ? feedback : null;
  const partsShared = release?.release?.released_at ? release.release : null;
  const summary = release?.summary ?? null;

  async function saveDraft() {
    if (!(await store())) return;
    await load();
    setSaved(true);
  }

  /** Shares what isn't shared yet: the words, the ticked parts, or both, in one go. */
  async function share() {
    const adding = partsShared ? null : parts;
    const problem = shareProblem(wordsShared ? { wentWell: '', workOn: '' } : { wentWell, workOn }, adding);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    setSaved(false);
    const { error: shareError } = await supabase.rpc('share_with_athlete', {
      p_round_id: round,
      p_athlete_id: athlete,
      p_went_well: wordsShared ? null : wentWell.trim(),
      p_work_on: wordsShared ? null : workOn.trim(),
      p_parts: adding,
    });
    setBusy(false);
    if (shareError) {
      setError(shareError.message);
      return;
    }
    setEdit((now) => (now ? { ...now, saved: now.draft } : now));
    setParts(null);
    setPreview(false);
    await load();
  }

  /** To the next athlete, once what is on the screen is saved. */
  async function goTo(id: string) {
    if (unsaved && !(await store())) return;
    router.replace({ pathname: '/assessments/feedback', params: { round, athlete: id } });
  }

  async function takeBack() {
    setBusy(true);
    setError(null);
    const { error: backError } = await supabase.rpc('take_back_from_athlete', {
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
        {release ? roundTitle(release) : loaded.round_name}
        {loaded.closed ? ' · closed' : ''}
      </ThemedText>
    </>
  );

  const words = (went: string, on: string) => (
    <>
      {went ? (
        <Card style={styles.card}>
          <ThemedText type="cardTitle">What went well</ThemedText>
          <ThemedText type="small">{went}</ThemedText>
        </Card>
      ) : null}
      {on ? (
        <Card style={styles.card}>
          <ThemedText type="cardTitle">What to work on</ThemedText>
          <ThemedText type="small">{on}</ThemedText>
        </Card>
      ) : null}
    </>
  );

  const sharedWords = wordsShared ? (
    <>
      <ThemedText type="smallBold">
        Shared by {wordsShared.author_name} on {day(wordsShared.shared_at as string)} · {read(wordsShared.seen_at)}
      </ThemedText>
      {words(wordsShared.went_well, wordsShared.work_on)}
    </>
  ) : null;

  const shownParts = partsShared && release && summary ? releasePreview(release, summary, partsShared.parts) : null;
  const sharedParts =
    partsShared && release ? (
      <Card style={styles.card}>
        <ThemedText type="cardTitle">From the signed summary</ThemedText>
        <ThemedText type="small">{releasePartsLine(partsShared.parts, release.criteria.groups.length)}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Shared {day(partsShared.released_at as string)} · {read(partsShared.seen_at)}
        </ThemedText>
        {shownParts ? (
          <Fold title={`See it as ${name} does`}>
            <ReleasedAssessmentView
              assessment={{
                ...shownParts,
                released_on: (partsShared.released_at as string).slice(0, 10),
                from_name: partsShared.released_by_name,
              }}
            />
          </Fold>
        ) : null}
      </Card>
    ) : null;

  // For anyone but the head coach, and once the round is closed: read only.
  if (!loaded.can_write) {
    return (
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        {heading}
        <ErrorText>{error}</ErrorText>
        {sharedWords}
        {sharedParts}
        {feedback && !wordsShared ? (
          <>
            <ThemedText type="smallBold">A draft that was never shared</ThemedText>
            {words(feedback.went_well, feedback.work_on)}
          </>
        ) : null}
        {!feedback && !partsShared ? (
          <ThemedText type="small" themeColor="textSecondary">
            {loaded.closed
              ? 'Nothing was shared with this athlete.'
              : 'The head coach hasn’t shared anything with this athlete yet.'}
          </ThemedText>
        ) : null}
      </Screen>
    );
  }

  const notes = internalNotesLine(release?.notes_count ?? 0);
  const allShared = !!wordsShared && (!!partsShared || !summary);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {heading}
      {wordsShared ? (
        sharedWords
      ) : (
        <>
          {sharedParts}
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
        </>
      )}
      {wordsShared ? sharedParts : null}

      {others.length > 0 ? (
        <Fold title={`What the other selectors signed (${others.length})`}>
          <ThemedText type="small" themeColor="textSecondary">
            To help you write. {name} never sees another selector’s words.
          </ThemedText>
          {others.map((other) => (
            <Card key={other.id} style={styles.card}>
              <ThemedText type="cardTitle">
                {other.author_name}
                {other.recommendation ? `: ${other.recommendation}` : ''}
              </ThemedText>
              {other.strengths ? <ThemedText type="small">Strengths: {other.strengths}</ThemedText> : null}
              {other.priorities ? (
                <ThemedText type="small">Development priorities: {other.priorities}</ThemedText>
              ) : null}
            </Card>
          ))}
        </Fold>
      ) : null}

      {partsShared || !release ? null : summary ? (
        <>
          <Tick
            label="Add parts of my signed summary"
            ticked={parts !== null}
            onPress={() => {
              setParts(parts ? null : defaultReleaseParts(release.criteria, summary));
              setPreview(false);
            }}
            note={parts ? null : 'Your ratings, strengths or priorities, as you wrote them'}
          />
          {parts ? (
            <>
              <ShareParts criteria={release.criteria} summary={summary} parts={parts} onChange={setParts} />
              {notes ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {notes}
                </ThemedText>
              ) : null}
              {preview ? (
                <ReleasedAssessmentView assessment={releasePreview(release, summary, parts)} />
              ) : (
                <Button title={`See it as ${name} will`} variant="secondary" onPress={() => setPreview(true)} />
              )}
            </>
          ) : null}
        </>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Once you sign your own summary, you can add parts of it here and read what the other selectors signed.
          </ThemedText>
          <Button
            title="Open my summary"
            variant="secondary"
            onPress={() => router.push({ pathname: '/assessments/summary', params: { round, athlete } })}
          />
        </>
      )}

      <ErrorText>{error}</ErrorText>
      {saved ? (
        <ThemedText type="small" themeColor="textSecondary">
          Draft saved.
        </ThemedText>
      ) : null}
      {wordsShared ? null : <Button title="Save draft" variant="secondary" onPress={saveDraft} busy={busy} />}
      {allShared || (wordsShared && !parts) ? null : (
        <ConfirmDelete
          main
          title={`Share with ${name}`}
          warning={shareWarning(loaded)}
          confirmTitle="Share now"
          onConfirm={share}
          busy={busy}
        />
      )}
      {next ? (
        <Button title={`Next: ${next.name ?? 'Athlete'}`} variant="secondary" busy={busy} onPress={() => goTo(next.id)} />
      ) : null}
      {wordsShared || partsShared ? (
        <ConfirmDelete
          title="Take back to change"
          warning={`${name} will no longer see this until you share it again. Taking it back is kept in the audit report.`}
          confirmTitle="Take it back"
          onConfirm={takeBack}
          busy={busy}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
});
