import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CardGrid } from '@/components/columns';
import { Fold } from '@/components/member-tabs';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipGroup, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  buildPicture,
  contextLabels,
  noteLines,
  ratingLines,
  releasePartsLine,
  seenLine,
  sharingHistory,
  type AuditorAssessment,
} from '@/lib/assessments';
import { formatDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';

const day = (at: string) => formatDateString(at.slice(0, 10));

/**
 * One athlete's whole assessment, for the round's auditor: every observation
 * and what they add up to, every signed summary with its history, and what the
 * head coach shared with the athlete.
 * Read only: there is nothing here to press that changes anything. Opening
 * an under 18's is recorded by the database in their record views.
 */
export default function AuditAthleteScreen() {
  const { round, athlete } = useLocalSearchParams<{ round: string; athlete: string }>();
  const [assessment, setAssessment] = useState<AuditorAssessment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'observations' | 'summaries' | 'shared'>('observations');

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('auditor_athlete_assessment', {
      p_round_id: round,
      p_athlete_id: athlete,
    });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    setError(null);
    setAssessment(data as AuditorAssessment);
  }, [round, athlete]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!assessment) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const picture = buildPicture(assessment.criteria, assessment.observations);
  const feedback = assessment.feedback;
  const history = sharingHistory(assessment);

  return (
    <Screen wide>
      <ThemedText type="subtitle" accessibilityRole="header">{assessment.athlete_name ?? 'Athlete'}</ThemedText>
      <ChipGroup
        options={[
          { value: 'observations' as const, label: `Observations (${assessment.observations.length})` },
          { value: 'summaries' as const, label: `Summaries (${assessment.summaries.length})` },
          { value: 'shared' as const, label: 'Shared with athlete' },
        ]}
        selected={[tab]}
        onToggle={setTab}
      />

      {tab === 'observations' ? (
        picture.observations === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            Nothing written yet.
          </ThemedText>
        ) : (
          <Fold title="All of it against the criteria">
            {picture.groups
              .filter((group) => group.count > 0)
              .map((group) => (
                <Card key={group.key} style={styles.card}>
                  <ThemedText type="cardTitle">{group.name}</ThemedText>
                  {group.items
                    .filter((item) => item.count > 0)
                    .map((item) => (
                      <View key={item.key}>
                        <ThemedText type="small">{item.name}</ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          {seenLine(group.scale, item)}
                        </ThemedText>
                      </View>
                    ))}
                </Card>
              ))}
            {picture.missing.length > 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                Nothing yet on: {picture.missing.join(', ')}
              </ThemedText>
            ) : null}
          </Fold>
        )
      ) : null}

      {tab === 'observations'
        ? assessment.observations.map((o) => {
            const corrected = o.corrects_id ? assessment.observations.find((other) => other.id === o.corrects_id) : null;
            return (
              <Card key={o.id} style={styles.card}>
                <ThemedText type="smallBold">
                  {formatDateString(o.observed_on)} · {contextLabels[o.context]} · {o.author_name}
                </ThemedText>
                {o.corrects_id ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    Corrects {corrected ? `the observation of ${formatDateString(corrected.observed_on)}` : 'an earlier observation'}
                  </ThemedText>
                ) : null}
                {ratingLines(assessment.criteria, o.ratings).map((line) => (
                  <ThemedText key={line} type="small" themeColor="textSecondary">
                    {line}
                  </ThemedText>
                ))}
                {o.note ? <ThemedText type="small">{o.note}</ThemedText> : null}
              </Card>
            );
          })
        : null}

      {tab === 'summaries' ? (
        <>
          {assessment.summaries.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              No selector has signed a summary yet.
            </ThemedText>
          ) : (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                Internal notes are for the selectors and this round’s auditors. They are never shared with an athlete.
              </ThemedText>
              <CardGrid gap={Spacing.four}>
              {assessment.summaries.map((s) => (
                <Card key={s.id} style={styles.card}>
                  <ThemedText type="cardTitle">{s.author_name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Signed {day(s.signed_at)}
                  </ThemedText>
                  {s.recommendation ? <ThemedText type="small">Recommendation: {s.recommendation}</ThemedText> : null}
                  {ratingLines(assessment.criteria, s.ratings).map((line) => (
                    <ThemedText key={line} type="small" themeColor="textSecondary">
                      {line}
                    </ThemedText>
                  ))}
                  {noteLines(assessment.criteria, s.notes).map((line) => (
                    <ThemedText key={line} type="small" themeColor="textSecondary">
                      {line}
                    </ThemedText>
                  ))}
                  {s.strengths ? <ThemedText type="small">Strengths: {s.strengths}</ThemedText> : null}
                  {s.priorities ? <ThemedText type="small">Priorities: {s.priorities}</ThemedText> : null}
                  {s.comments ? <ThemedText type="small">Comments: {s.comments}</ThemedText> : null}
                </Card>
              ))}
              </CardGrid>
            </>
          )}
          {assessment.unsigned > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              {assessment.unsigned === 1 ? '1 selector hasn’t' : `${assessment.unsigned} selectors haven’t`} signed.
            </ThemedText>
          ) : null}
          {assessment.summary_events.length > 0 ? (
            <>
              <ThemedText type="section">Signing history</ThemedText>
              {assessment.summary_events.map((e, n) => (
                <ThemedText key={n} type="small" themeColor="textSecondary">
                  {day(e.at)} · {e.author_name}’s summary {e.kind === 'signed' ? 'signed' : 'reopened'}
                  {e.late ? ' late' : ''}
                  {e.kind === 'reopened' ? ` by ${e.by_name}` : ''}
                </ThemedText>
              ))}
            </>
          ) : null}
        </>
      ) : null}

      {tab === 'shared' ? (
        <>
          {feedback === null && !assessment.release ? (
            <ThemedText type="small" themeColor="textSecondary">
              Nothing has been shared with this athlete.
            </ThemedText>
          ) : null}
          {feedback === null ? null : 'draft' in feedback ? (
            <ThemedText type="small" themeColor="textSecondary">
              The head coach has a draft that isn’t shared.
            </ThemedText>
          ) : (
            <Card style={styles.card}>
              <ThemedText type="cardTitle">In the head coach’s words</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                From {feedback.author_name}, shared {day(feedback.shared_at)}
                {feedback.seen_at ? `, first read ${day(feedback.seen_at)}` : ', not read yet'}
              </ThemedText>
              {feedback.went_well ? (
                <>
                  <ThemedText type="smallBold">What went well</ThemedText>
                  <ThemedText type="small">{feedback.went_well}</ThemedText>
                </>
              ) : null}
              {feedback.work_on ? (
                <>
                  <ThemedText type="smallBold">What to work on</ThemedText>
                  <ThemedText type="small">{feedback.work_on}</ThemedText>
                </>
              ) : null}
            </Card>
          )}
          {assessment.release ? (
            <Card style={styles.card}>
              <ThemedText type="cardTitle">From the head coach’s signed summary</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {assessment.release.released_at
                  ? `From ${assessment.release.released_by_name}, shared ${day(assessment.release.released_at)}${
                      assessment.release.seen_at ? `, first read ${day(assessment.release.seen_at)}` : ', not read yet'
                    }`
                  : `Taken back by ${assessment.release.released_by_name}`}
              </ThemedText>
              <ThemedText type="small">{releasePartsLine(assessment.release.parts, assessment.criteria.groups.length)}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                The words are on the Summaries tab.
              </ThemedText>
            </Card>
          ) : null}
          {history.length > 0 ? (
            <>
              <ThemedText type="section">Sharing history</ThemedText>
              {history.map((line, n) => (
                <ThemedText key={n} type="small" themeColor="textSecondary">
                  {line}
                </ThemedText>
              ))}
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
});
