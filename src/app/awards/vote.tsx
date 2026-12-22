import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ballotLabel, closesLabel, slotTitle } from '@/lib/awards';
import { supabase } from '@/lib/supabase';
import type { AwardNominee, AwardSlot } from '@/lib/types';

/**
 * A ballot: tap nominees in order, first place first. Tapping a picked
 * nominee takes them off, and the places after them move up. An award with a
 * score card shows the card instead (ScoreCard).
 */
export default function VoteScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{
    award: string;
    team?: string;
    fixture?: string;
    preseason?: string;
  }>();
  const teamId = params.team || null;
  const fixtureId = params.fixture || null;
  const preseason = params.preseason === '1';

  const [slot, setSlot] = useState<AwardSlot | null | undefined>(undefined);
  const [nominees, setNominees] = useState<AwardNominee[] | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  // The award's score card top score; null: a ranked ballot.
  const [scoreMax, setScoreMax] = useState<number | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    (async () => {
      const [slots, list, ballot, award] = await Promise.all([
        supabase.rpc('award_slots'),
        supabase.rpc('award_nominees', { p_award_id: params.award, p_team_id: teamId }),
        myBallot(params.award, teamId, fixtureId, preseason),
        supabase.from('awards').select('score_max').eq('id', params.award).maybeSingle(),
      ]);
      if (!current) return;
      const found = ((slots.data as AwardSlot[] | null) ?? []).find(
        (s) =>
          s.award_id === params.award &&
          s.team_id === teamId &&
          s.fixture_id === fixtureId &&
          s.preseason === preseason,
      );
      setSlot(found ?? null);
      setNominees((list.data as AwardNominee[] | null) ?? []);
      setPicks(ballot.map((v) => v.id));
      setScores(Object.fromEntries(ballot.map((v) => [v.id, v.points])));
      setScoreMax((award.data as { score_max: number | null } | null)?.score_max ?? null);
    })();
    return () => {
      current = false;
    };
  }, [params.award, teamId, fixtureId, preseason]);

  if (slot === undefined || nominees === null) return <Screen>{null}</Screen>;

  if (slot === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          This vote has closed, or isn’t open to you.
        </ThemedText>
      </Screen>
    );
  }

  const places = Math.min(slot.points.length, nominees.length);
  const detail = slotTitle(slot);

  function toggle(id: string) {
    setError(null);
    setPicks((current) =>
      current.includes(id)
        ? current.filter((p) => p !== id)
        : current.length < places
          ? [...current, id]
          : current,
    );
  }

  async function save() {
    setSaving(true);
    setError(null);
    const scored = Object.keys(scores);
    const { error: saveError } = scoreMax
      ? await supabase.rpc('save_award_scores', {
          p_award_id: params.award,
          p_team_id: teamId,
          p_fixture_id: fixtureId,
          p_preseason: preseason,
          p_nominees: scored,
          p_scores: scored.map((id) => scores[id]),
        })
      : await supabase.rpc('save_award_ballot', {
          p_award_id: params.award,
          p_team_id: teamId,
          p_fixture_id: fixtureId,
          p_preseason: preseason,
          p_picks: picks,
        });
    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    router.back();
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: slot.award_name }} />
      <Card>
        <ThemedText type="smallBold">{slot.award_name}</ThemedText>
        {detail ? <ThemedText type="small">{detail}</ThemedText> : null}
        {slot.description ? (
          <ThemedText type="small" themeColor="textSecondary">
            {slot.description}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          {ballotLabel(slot.points, scoreMax)} · {closesLabel(slot.closes_at)}
        </ThemedText>
      </Card>

      {nominees.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          There’s nobody to vote for yet.
        </ThemedText>
      ) : scoreMax ? (
        <>
          <ScoreCard
            nominees={nominees}
            max={scoreMax}
            scores={scores}
            onChange={(next) => {
              setError(null);
              setScores(next);
            }}
          />
          <ErrorText>{error}</ErrorText>
          <Button
            title={slot.voted ? 'Change my scores' : 'Send my scores'}
            onPress={save}
            busy={saving}
            disabled={Object.keys(scores).length === 0}
          />
        </>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {places === 1
              ? 'Tap who you’re voting for.'
              : `Tap ${places} people in order, first place first. ${slot.points
                  .slice(0, places)
                  .map((p, i) => `${ordinal(i + 1)} gets ${p}`)
                  .join(', ')}.`}
          </ThemedText>
          <View style={styles.list}>
            {nominees.map((n) => {
              const place = picks.indexOf(n.id);
              const picked = place >= 0;
              return (
                <Pressable
                  key={n.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: picked }}
                  accessibilityLabel={picked ? `${n.name}, ${ordinal(place + 1)}` : n.name}
                  onPress={() => toggle(n.id)}
                  style={({ pressed }) => [
                    styles.nominee,
                    {
                      backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
                      borderColor: picked ? theme.accent : 'transparent',
                    },
                  ]}>
                  <ThemedText style={styles.flex}>{n.name}</ThemedText>
                  {picked ? (
                    <View style={[styles.place, { backgroundColor: theme.accent }]}>
                      <ThemedText type="smallBold" style={{ color: theme.onAccent }}>
                        {places === 1 ? '✓' : `${ordinal(place + 1)} · ${slot.points[place]}`}
                      </ThemedText>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
          <ErrorText>{error}</ErrorText>
          <Button
            title={slot.voted ? 'Change my vote' : 'Vote'}
            onPress={save}
            busy={saving}
            disabled={picks.length !== places}
          />
        </>
      )}
    </Screen>
  );
}

/**
 * A score card: each person on a row with their score. Tapping a row opens
 * the scores under it; picking one moves on to the next person not yet
 * scored. Skip takes a score off (someone who didn't play).
 */
export function ScoreCard({
  nominees,
  max,
  scores,
  onChange,
}: {
  nominees: AwardNominee[];
  max: number;
  scores: Record<string, number>;
  onChange: (scores: Record<string, number>) => void;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState<string | null>(
    () => nominees.find((n) => scores[n.id] === undefined)?.id ?? null,
  );
  const values = Array.from({ length: max + 1 }, (_, i) => i);
  const scored = Object.keys(scores).length;

  function pick(id: string, value: number | null) {
    const next = { ...scores };
    if (value === null) delete next[id];
    else next[id] = value;
    onChange(next);
    const after = nominees.slice(nominees.findIndex((n) => n.id === id) + 1);
    setOpen(value === null ? null : (after.find((n) => next[n.id] === undefined)?.id ?? null));
  }

  return (
    <View style={styles.list}>
      <ThemedText type="small" themeColor="textSecondary">
        Score each person from 0 to {max}. Skip anyone who didn’t play. {scored} of{' '}
        {nominees.length} scored.
      </ThemedText>
      {nominees.map((n) => {
        const score = scores[n.id];
        const expanded = open === n.id;
        return (
          <View
            key={n.id}
            style={[
              styles.card,
              {
                backgroundColor: theme.backgroundElement,
                borderColor: expanded ? theme.accent : 'transparent',
              },
            ]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={
                score === undefined ? `${n.name}, not scored` : `${n.name}, ${score} out of ${max}`
              }
              onPress={() => setOpen(expanded ? null : n.id)}
              style={styles.nomineeRow}>
              <ThemedText style={styles.flex}>{n.name}</ThemedText>
              {score === undefined ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Not scored
                </ThemedText>
              ) : (
                <View style={[styles.place, { backgroundColor: theme.accent }]}>
                  <ThemedText type="smallBold" style={{ color: theme.onAccent }}>
                    {score}
                  </ThemedText>
                </View>
              )}
            </Pressable>
            {expanded ? (
              <View style={styles.scores}>
                {values.map((v) => (
                  <Pressable
                    key={v}
                    accessibilityRole="button"
                    accessibilityLabel={`Score ${v}`}
                    accessibilityState={{ selected: score === v }}
                    onPress={() => pick(n.id, v)}
                    style={[
                      styles.score,
                      {
                        backgroundColor: score === v ? theme.accent : theme.background,
                        borderColor: score === v ? theme.accent : theme.outline,
                      },
                    ]}>
                    <ThemedText
                      type="smallBold"
                      style={score === v ? { color: theme.onAccent } : undefined}>
                      {v}
                    </ThemedText>
                  </Pressable>
                ))}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Skip ${n.name}`}
                  onPress={() => pick(n.id, null)}
                  style={[
                    styles.score,
                    styles.skip,
                    { backgroundColor: theme.background, borderColor: theme.outline },
                  ]}>
                  <ThemedText type="small">Skip</ThemedText>
                </Pressable>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** The member's current picks for this vote, first place first, with their points. */
async function myBallot(
  awardId: string,
  teamId: string | null,
  fixtureId: string | null,
  preseason: boolean,
) {
  let query = supabase
    .from('award_ballots')
    .select('award_votes (rank, points, nominee_id, candidate_id)')
    .eq('award_id', awardId)
    .eq('preseason', preseason);
  query = teamId ? query.eq('team_id', teamId) : query.is('team_id', null);
  query = fixtureId ? query.eq('fixture_id', fixtureId) : query.is('fixture_id', null);
  const { data } = await query.maybeSingle();
  const votes =
    (data?.award_votes as
      | { rank: number; points: number; nominee_id: string | null; candidate_id: string | null }[]
      | undefined) ?? [];
  return [...votes]
    .sort((a, b) => a.rank - b.rank)
    .map((v) => ({ id: v.nominee_id ?? v.candidate_id, points: v.points }))
    .filter((v): v is { id: string; points: number } => v.id !== null);
}

function ordinal(n: number) {
  return ['1st', '2nd', '3rd', '4th', '5th'][n - 1] ?? `${n}th`;
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
  },
  nominee: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 12,
    borderWidth: 2,
  },
  place: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: 999,
  },
  flex: {
    flex: 1,
  },
  card: {
    borderRadius: 12,
    borderWidth: 2,
  },
  nomineeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  scores: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  score: {
    borderWidth: 1,
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skip: {
    paddingHorizontal: Spacing.three,
  },
});
