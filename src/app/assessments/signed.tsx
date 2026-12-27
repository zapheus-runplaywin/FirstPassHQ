import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { CardGrid } from '@/components/columns';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, PressableCard } from '@/components/ui';
import { signedLine, type SignedAthlete } from '@/lib/proposed-teams';
import { supabase } from '@/lib/supabase';

/**
 * For each athlete the selector has signed a summary of, what every selector
 * who signed recommended: by name, in alphabetical order, with nothing counted,
 * scored or ranked (SEL-26). Tapping an athlete opens the summaries.
 */
export default function SignedScreen() {
  const { round } = useLocalSearchParams<{ round: string }>();
  const [athletes, setAthletes] = useState<SignedAthlete[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('selection_round_signed', { p_round_id: round });
    setError(loadError?.message ?? null);
    if (!loadError) setAthletes((data as SignedAthlete[] | null) ?? []);
  }, [round]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen wide>
      <ErrorText>{error}</ErrorText>
      {athletes ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            What each selector recommended, for the athletes you’ve signed for. Sign an athlete’s summary to see
            theirs here. There is no total, score or ranking.
          </ThemedText>
          {athletes.length === 0 ? (
            <ThemedText type="small">You haven’t signed a summary in this round yet.</ThemedText>
          ) : (
            <CardGrid>
              {athletes.map((athlete) => (
                <PressableCard
                  key={athlete.athlete_id}
                  onPress={() =>
                    router.push({ pathname: '/assessments/summary', params: { round, athlete: athlete.athlete_id } })
                  }>
                  <ThemedText type="cardTitle">{athlete.name ?? 'Athlete'}</ThemedText>
                  {athlete.signed.map((s, i) => (
                    <ThemedText key={i} type="small">
                      {signedLine(s)}
                    </ThemedText>
                  ))}
                  {athlete.signed.length === 1 ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      No other selector has signed yet
                    </ThemedText>
                  ) : null}
                </PressableCard>
              ))}
            </CardGrid>
          )}
        </>
      ) : null}
    </Screen>
  );
}
