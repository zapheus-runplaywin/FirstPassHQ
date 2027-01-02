import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { OwnRow } from '@/components/task-row';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { addDays } from '@/lib/format';
import { formatDateString, parseDateString, toDateString } from '@/lib/injuries';
import { STOP_LINE, useRehabHome, weekCount, type RehabTick } from '@/lib/rehab';

/** Today's rehab exercises to tick off, for the member or one of their children. */
export default function RehabTodayScreen() {
  const { athlete } = useLocalSearchParams<{ athlete: string }>();
  const { profile } = useAuth();
  const { rehab, rehabLoaded, reloadRehab, setRehabTick } = useRehabHome();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const person = rehab.people.find((p) => p.athlete_id === athlete);

  async function onRefresh() {
    setRefreshing(true);
    await reloadRehab();
    setRefreshing(false);
  }

  if (!person) {
    return (
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        <ThemedText themeColor="textSecondary">
          {rehabLoaded ? 'There are no exercises to do at the moment.' : 'Loading…'}
        </ThemedText>
      </Screen>
    );
  }

  const yesterday = toDateString(addDays(parseDateString(person.today_on), -1));
  const list = (when: 'today' | 'yesterday', day: string) => (
    <Card style={styles.list}>
      {person[when].map((exercise, index) => (
        <OwnRow
          key={exercise.id}
          title={exercise.name}
          detail={detail(exercise)}
          done={exercise.done}
          hint="Opens all the exercises for this injury"
          onToggle={async () => {
            setError(null);
            const failed = await setRehabTick(athlete, exercise.id, when, day, !exercise.done);
            if (failed) setError(failed.message);
          }}
          onOpen={() =>
            router.push({ pathname: '/injuries/rehab', params: { id: exercise.injury_id } })
          }
          divider={index > 0}
        />
      ))}
    </Card>
  );

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.heading}>
        {athlete === profile?.id ? null : (
          <ThemedText type="section">{person.athlete_name ?? 'Your child'}</ThemedText>
        )}
        <ThemedText>{weekCount(person)}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {STOP_LINE}
        </ThemedText>
      </View>
      <ErrorText>{error}</ErrorText>
      <ThemedText type="section">Today</ThemedText>
      {person.today.length > 0 ? (
        list('today', person.today_on)
      ) : (
        <ThemedText themeColor="textSecondary">Nothing to do today.</ThemedText>
      )}
      {person.yesterday.length > 0 ? (
        <>
          <ThemedText type="section">Yesterday, {formatDateString(yesterday)}</ThemedText>
          {list('yesterday', yesterday)}
        </>
      ) : null}
    </Screen>
  );
}

function detail(exercise: RehabTick) {
  const from = exercise.source === 'family' ? 'Added by the family, not checked by a club physio' : null;
  return [exercise.how, from].filter(Boolean).join(' · ') || 'From the physio';
}

const styles = StyleSheet.create({
  heading: { gap: Spacing.one },
  list: { padding: 0, gap: 0 },
});
