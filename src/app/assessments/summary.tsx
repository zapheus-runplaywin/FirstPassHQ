import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardGrid } from '@/components/columns';
import { PinField } from '@/components/pin-field';
import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { ChoiceRow, StepHeader, SummaryRow } from '@/components/step-flow';
import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow, Card, ChipGroup, ConfirmDelete, ErrorText, PressableCard, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { BACK_AGAIN, useDraftKept } from '@/hooks/use-draft-kept';
import {
  MAX_INTERNAL_NOTE,
  MAX_SUMMARY_TEXT,
  groupNotesCount,
  notesToSave,
  setSummaryNote,
  myObservationsLine,
  nextToSign,
  setSummaryRating,
  summaryChanged,
  summaryComparison,
  summaryCoverage,
  summaryProblem,
  summarySheetReport,
  summaryStart,
  summaryStepTitles,
  summarySteps,
  type AssessmentSummary,
  type RoundSheet,
  type SheetAthlete,
  type SummaryStatus,
  type SummaryDraft,
} from '@/lib/assessments';
import { formatDateString } from '@/lib/injuries';
import { useSelectorTablet } from '@/lib/selector-tablet';
import { supabase } from '@/lib/supabase';

/**
 * A selector's own summary of an athlete at the end of a round: a step for
 * each of the criteria they choose, a recommendation, and a few words. It
 * starts from the steps in their own observations. They write it without
 * seeing anyone else's; once they sign it, it locks and the screen shows
 * every signed summary side by side, with a PDF of the sheet. There is no
 * total or score.
 *
 * It is written in short steps: the ratings, the recommendation, the words,
 * then a page that reads it back to sign. What was typed is saved as a draft at
 * each step and by going back, and reading the screen again never replaces unsaved words.
 */
export default function SummaryScreen() {
  const { round, athlete } = useLocalSearchParams<{ round: string; athlete: string }>();
  const [summary, setSummary] = useState<AssessmentSummary | null>(null);
  // What is on the screen, and what was last saved or loaded: they differ while there are unsaved words.
  const [edit, setEdit] = useState<{ athlete: string; draft: SummaryDraft; saved: SummaryDraft } | null>(null);
  const [next, setNext] = useState<SheetAthlete | null>(null);
  const [open, setOpen] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [signing, setSigning] = useState(false);
  // On a club tablet in selector mode the summary is signed with the guest's PIN (SEL-38).
  const { tablet } = useSelectorTablet();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('my_assessment_summary', {
      p_round_id: round,
      p_athlete_id: athlete,
    });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    const loaded = data as AssessmentSummary;
    setError(null);
    setSummary(loaded);
    const start = summaryStart(loaded);
    setEdit((now) =>
      now && now.athlete === athlete && !loaded.mine?.signed_at && summaryChanged(now.draft, now.saved)
        ? now
        : { athlete, draft: start, saved: start },
    );
    // The next athlete whose summary is still to sign, to move on without going back.
    const { data: sheet } = await supabase.rpc('selection_round_sheet', { p_round_id: round });
    const { data: statuses } = await supabase.rpc('selection_round_summaries', { p_round_id: round });
    setNext(
      nextToSign((sheet as RoundSheet | null)?.athletes ?? [], (statuses as SummaryStatus[] | null) ?? [], athlete),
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

  const draft = edit?.draft ?? null;
  const setDraft = (next: SummaryDraft) => setEdit((now) => (now ? { ...now, draft: next } : now));
  const unsaved =
    !!edit &&
    !!summary &&
    !summary.closed &&
    !summary.mine?.signed_at &&
    edit.athlete === athlete &&
    summaryChanged(edit.draft, edit.saved);

  /** Saves what is on the screen, and says whether it was. */
  async function store(sign: boolean, leaving = false): Promise<boolean> {
    if (!draft || !summary) return false;
    const problem = summaryProblem(draft, summary.criteria, sign);
    if (problem) {
      setError(leaving ? `${problem} ${BACK_AGAIN}` : problem);
      return false;
    }
    setBusy(true);
    setError(null);
    const { error: saveError } = await supabase.rpc('save_assessment_summary', {
      p_round_id: round,
      p_athlete_id: athlete,
      p_ratings: draft.ratings,
      p_recommendation: draft.recommendation,
      p_strengths: draft.strengths.trim(),
      p_priorities: draft.priorities.trim(),
      p_comments: draft.comments.trim(),
      p_sign: sign,
      p_notes: notesToSave(draft.notes),
      ...(tablet && sign ? { p_pin: pin } : {}),
    });
    setBusy(false);
    setPin('');
    if (saveError) {
      setError(leaving ? `${saveError.message}. ${BACK_AGAIN}` : saveError.message);
      return false;
    }
    setEdit((now) => (now && now.athlete === athlete ? { ...now, saved: draft } : now));
    return true;
  }

  useDraftKept(unsaved ? JSON.stringify(draft) : null, () => store(false, true));

  if (!summary || !draft || edit?.athlete !== athlete) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const criteria = summary.criteria;
  const recommendations = criteria.recommendations ?? [];
  const signedAt = summary.mine?.signed_at ?? null;

  const steps = summarySteps(criteria);
  const current = steps[Math.min(step, steps.length - 1)];

  /** To another step at once, saving a draft on the way; if that fails it says so and going back tries again. */
  function moveTo(to: number) {
    setError(null);
    setSigning(false);
    setStep(to);
    if (unsaved) store(false);
  }

  async function sign() {
    if (!(await store(true))) return;
    setSigning(false);
    await load();
  }

  /** To the next athlete, once what is on the screen is saved. */
  async function goTo(id: string) {
    if (unsaved && !(await store(false))) return;
    setStep(0);
    setSigning(false);
    setOpen([]);
    router.replace({ pathname: '/assessments/summary', params: { round, athlete: id } });
  }

  async function reopen(id: string) {
    setBusy(true);
    setError(null);
    const { error: reopenError } = await supabase.rpc('reopen_assessment_summary', { p_summary_id: id });
    if (reopenError) setError(reopenError.message);
    else await load();
    setBusy(false);
  }

  const onwards =
    next && !summary.closed ? (
      <Button
        title={`Next: ${next.name ?? 'Athlete'}`}
        variant="secondary"
        busy={busy}
        onPress={() => goTo(next.id)}
      />
    ) : null;

  const heading = (
    <>
      <ThemedText type="subtitle" accessibilityRole="header">{summary.athlete_name ?? 'Athlete'}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {summary.round_name}
        {summary.closed ? ' · closed' : ''} · {myObservationsLine(summary.my_observations)}
      </ThemedText>
    </>
  );

  // Signed: locked, and the whole sheet shows.
  if (signedAt && summary.mine) {
    const mine = summary.mine;
    const compared = summaryComparison(summary);
    return (
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        {heading}
        <ThemedText type="small" themeColor="textSecondary">
          You signed your summary on {formatDateString(signedAt.slice(0, 10))}, so it can’t be changed.{' '}
          {summary.others.length === 0
            ? 'No other selector has signed one for this athlete yet.'
            : `${summary.others.length} other ${summary.others.length === 1 ? 'selector has' : 'selectors have'} signed one.`}{' '}
          {tablet ? 'It was signed in your name with your PIN.' : 'The PDF is for the selectors only.'}
        </ThemedText>
        <ErrorText>{error}</ErrorText>
        {onwards}
        {/* Nothing leaves a club tablet: its share sheet would open the club's own apps. */}
        {tablet ? null : <ReportView report={summarySheetReport(summary)} buttonOnly />}
        <CardGrid gap={Spacing.four}>
        {compared.selectors.map((s) => (
          <Card key={s.name} style={styles.card}>
            <ThemedText type="cardTitle">
              {s.name}
              {s.recommendation ? `: ${s.recommendation}` : ''}
            </ThemedText>
            {s.strengths ? <ThemedText type="small">Strengths: {s.strengths}</ThemedText> : null}
            {s.priorities ? <ThemedText type="small">Development priorities: {s.priorities}</ThemedText> : null}
            {s.comments ? <ThemedText type="small">Comments: {s.comments}</ThemedText> : null}
            <ThemedText type="small" themeColor="textSecondary">
              Signed {s.signedOn}
            </ThemedText>
          </Card>
        ))}
        </CardGrid>
        <ThemedText type="section">Against the criteria</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Tap a group to see each selector’s step. Only criteria someone gave a step or a note are
          listed. Internal notes are for the selectors and this round’s auditors. They are never shared with an athlete.
        </ThemedText>
        {compared.groups.map((group) => {
          const isOpen = open.includes(group.key);
          return (
            <PressableCard
              opens={isOpen ? 'less' : 'more'}
              key={group.key}
              onPress={() => setOpen((keys) => (isOpen ? keys.filter((k) => k !== group.key) : [...keys, group.key]))}>
              <ThemedText type="cardTitle">
                {group.name} ({group.rated.length} of {group.rated.length + group.unrated.length})
              </ThemedText>
              {isOpen ? (
                <>
                  {group.rated.map((item) => (
                    <View key={item.key}>
                      <ThemedText type="small">{item.name}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {item.steps}
                      </ThemedText>
                      {item.notes.map((line) => (
                        <ThemedText key={line} type="small" themeColor="textSecondary">
                          {line}
                        </ThemedText>
                      ))}
                    </View>
                  ))}
                  {group.unrated.length > 0 ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      No step from anyone: {group.unrated.join(', ')}
                    </ThemedText>
                  ) : null}
                </>
              ) : null}
            </PressableCard>
          );
        })}
        {summary.can_reopen ? (
          <>
            <ThemedText type="section">Reopen a summary</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              As head coach you can reopen a signed summary so its selector can change it and sign
              again. Each reopening is kept in the audit report.
            </ThemedText>
            <ConfirmDelete
              title="Reopen my summary"
              warning="Your summary opens for changes until you sign it again. Until then you won’t see the other selectors’ summaries."
              confirmTitle="Reopen my summary"
              onConfirm={() => reopen(mine.id)}
              busy={busy}
            />
            {summary.others.map((other) => (
              <ConfirmDelete
                key={other.id}
                title={`Reopen ${other.author_name}’s summary`}
                warning={`${other.author_name} can change their summary and must sign it again.`}
                confirmTitle={`Reopen ${other.author_name}’s summary`}
                onConfirm={() => reopen(other.id)}
                busy={busy}
              />
            ))}
          </>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            {summary.closed
              ? 'This round is closed.'
              : 'Signed by mistake? The head coach or an admin can reopen it for you.'}
          </ThemedText>
        )}
      </Screen>
    );
  }

  // Not signed, and the round is closed: nothing more can be written.
  if (summary.closed) {
    return (
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        {heading}
        <ErrorText>{error}</ErrorText>
        <ThemedText type="small" themeColor="textSecondary">
          This round is closed and you didn’t sign a summary for this athlete, so there is nothing
          to show. An admin can open the round again.
        </ThemedText>
      </Screen>
    );
  }

  const missing = summaryProblem(draft, criteria, true);
  const notes = notesToSave(draft.notes).length;
  const footer = (
    <>
      <ErrorText>{error}</ErrorText>
      {signing ? (
        <ThemedText type="small">
          Signing locks your summary and shows it to the other selectors who have signed theirs. Only
          the head coach or an admin can reopen it.
        </ThemedText>
      ) : null}
      {signing && tablet ? <PinField label="Your PIN" value={pin} onChange={setPin} /> : null}
      <ButtonRow>
        {signing ? (
          <Button title="Cancel" variant="secondary" onPress={() => setSigning(false)} disabled={busy} />
        ) : step > 0 ? (
          <Button title="Back" variant="secondary" onPress={() => moveTo(step - 1)} disabled={busy} />
        ) : null}
        {signing ? (
          <Button title="Sign and lock" onPress={sign} busy={busy} disabled={!!tablet && pin.length < 4} />
        ) : current === 'sign' ? (
          <Button title="Sign my summary" onPress={() => (missing ? setError(missing) : setSigning(true))} disabled={busy} />
        ) : (
          <Button title="Next" onPress={() => moveTo(step + 1)} disabled={busy} />
        )}
      </ButtonRow>
    </>
  );

  return (
    // A new step starts at its top, whatever the last one was scrolled to.
    <Screen key={`${athlete}-${current}`} refreshing={refreshing} onRefresh={onRefresh} footer={footer}>
      {heading}
      <StepHeader step={step + 1} of={steps.length} title={summaryStepTitles[current]} />
      {current === 'ratings' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Your own view across the round. You see the other selectors’ summaries once you sign yours.
            {summary.others_signed > 0
              ? ` ${summary.others_signed} other ${summary.others_signed === 1 ? 'selector has' : 'selectors have'} signed.`
              : ''}
          </ThemedText>
          {summary.last_reopened ? (
            <ThemedText type="smallBold">
              Reopened by {summary.last_reopened.by_name} on {formatDateString(summary.last_reopened.at.slice(0, 10))}.
              Check it and sign again.
            </ThemedText>
          ) : null}

          <ThemedText type="small" themeColor="textSecondary">
            {summary.mine
              ? 'Open a group to change a step. Tap a step again to take it off.'
              : 'Each step starts as the latest one in your own observations. Open a group to check or change it; tap a step again to take it off.'}{' '}
            Leave out anything you haven’t seen: {summaryCoverage(criteria, draft.ratings)} so far.
          </ThemedText>
          {criteria.groups.map((group) => {
            const chosen = draft.ratings.filter((r) => group.items.some((i) => i.key === r.item_key)).length;
            const isOpen = open.includes(group.key);
            return (
              <View key={group.key} style={styles.group}>
                <PressableCard
                  opens={isOpen ? 'less' : 'more'}
                  onPress={() => setOpen((keys) => (isOpen ? keys.filter((k) => k !== group.key) : [...keys, group.key]))}>
                  <ThemedText type="cardTitle">
                    {group.name} ({chosen} of {group.items.length})
                    {groupNotesCount(group, draft.notes) ? ` · ${groupNotesCount(group, draft.notes)}` : ''}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {isOpen ? 'Tap to close' : group.items.map((i) => i.name).join(', ')}
                  </ThemedText>
                </PressableCard>
                {isOpen
                  ? group.items.map((item) => {
                      const current = draft.ratings.find((r) => r.item_key === item.key);
                      const value = current ? String(current.rating) : null;
                      const note = draft.notes.find((n) => n.item_key === item.key);
                      return (
                        <View key={item.key} style={styles.item}>
                          <ChipGroup
                            label={item.name}
                            options={group.scale.map((step, index) => ({ value: String(index + 1), label: step }))}
                            selected={value ? [value] : []}
                            onToggle={(step) =>
                              setDraft({
                                ...draft,
                                ratings: setSummaryRating(draft.ratings, item.key, step === value ? undefined : Number(step)),
                              })
                            }
                          />
                          {note ? (
                            <>
                              <TextField
                                label="Internal note"
                                accessibilityLabel={`Internal note: ${item.name}`}
                                value={note.note}
                                onChangeText={(text) => setDraft({ ...draft, notes: setSummaryNote(draft.notes, item.key, text) })}
                                multiline
                                maxLength={MAX_INTERNAL_NOTE}
                              />
                              <ThemedText type="small" themeColor="textSecondary">
                                Only the selectors and this round’s auditors see this. It is never shown to the athlete or
                                parents.
                              </ThemedText>
                            </>
                          ) : (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Add an internal note: ${item.name}`}
                              onPress={() => setDraft({ ...draft, notes: setSummaryNote(draft.notes, item.key, '') })}>
                              <ThemedText type="small" themeColor="textSecondary">
                                Add an internal note
                              </ThemedText>
                            </Pressable>
                          )}
                        </View>
                      );
                    })
                  : null}
              </View>
            );
          })}

        </>
      ) : null}

      {current === 'recommendation' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            What you would do for this athlete. The selectors decide, and the head coach chooses whether
            the athlete is shown it.
          </ThemedText>
          <View accessibilityRole="radiogroup" style={styles.group}>
            {recommendations.map((r) => (
              <ChoiceRow
                key={r}
                title={r}
                selected={r === draft.recommendation}
                onPress={() => setDraft({ ...draft, recommendation: r === draft.recommendation ? null : r })}
              />
            ))}
          </View>
        </>
      ) : null}

      {current === 'words' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Strengths, development priorities, comments and your recommendation can be released to the
            athlete by the head coach. Internal notes never are.
          </ThemedText>
          <TextField
            label="Strengths"
            value={draft.strengths}
            onChangeText={(strengths) => setDraft({ ...draft, strengths })}
            multiline
            maxLength={MAX_SUMMARY_TEXT}
          />
          <TextField
            label="Development priorities"
            value={draft.priorities}
            onChangeText={(priorities) => setDraft({ ...draft, priorities })}
            multiline
            maxLength={MAX_SUMMARY_TEXT}
          />
          <TextField
            label="Comments"
            value={draft.comments}
            onChangeText={(comments) => setDraft({ ...draft, comments })}
            multiline
            maxLength={MAX_SUMMARY_TEXT}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Write as if the athlete may read it one day. Nothing about health, injuries or wellbeing
            goes here, and a worry about a child’s safety is raised as a concern from Today instead.
          </ThemedText>

        </>
      ) : null}

      {current === 'sign' ? (
        <>
          <Card style={styles.group}>
            <SummaryRow label="Ratings" value={summaryCoverage(criteria, draft.ratings)} />
            {recommendations.length > 0 ? (
              <SummaryRow label="Recommended" value={draft.recommendation ?? 'None chosen'} />
            ) : null}
            <SummaryRow label="Strengths" value={draft.strengths.trim() || 'Nothing written'} />
            <SummaryRow label="Priorities" value={draft.priorities.trim() || 'Nothing written'} />
            <SummaryRow label="Comments" value={draft.comments.trim() || 'Nothing written'} />
            {notes > 0 ? <SummaryRow label="Internal notes" value={`${notes}, for the selectors only`} /> : null}
          </Card>
          <ThemedText type="small" themeColor="textSecondary">
            {missing ?? 'Your summary is a draft until you sign it, and only you can see it.'}
          </ThemedText>
          {onwards}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  card: { gap: Spacing.one },
  item: { gap: Spacing.one },
});
