import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AthleteTests } from '@/components/fitness-tests';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useAthleteFitness, useFitnessTests } from '@/lib/fitness-tests';

/**
 * One athlete's tests page: for the athlete, a child's parents, their
 * coaches and admins (the database sends nothing to anyone else).
 */
export default function AthleteTestsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { page, reloadPage } = useAthleteFitness(id);
  const tests = useFitnessTests();
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await reloadPage();
    setRefreshing(false);
  }

  if (page === undefined) return <Screen>{null}</Screen>;
  if (page === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          You can’t see this athlete’s tests.
        </ThemedText>
      </Screen>
    );
  }
  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {page.self ? null : <ThemedText type="subtitle" accessibilityRole="header">{page.athlete_name}</ThemedText>}
      <AthleteTests page={page} tests={tests} onChanged={reloadPage} />
    </Screen>
  );
}
