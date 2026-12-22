import { router } from 'expo-router';
import { useState } from 'react';

import { AthleteTests } from '@/components/fitness-tests';
import { RowGroup } from '@/components/row-group';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { PressableCard } from '@/components/ui';
import { useAthleteFitness, useFitnessHome, useFitnessTests } from '@/lib/fitness-tests';
import { useRouteAccess } from '@/lib/route-access';

/**
 * Tests: the member's own goals and personal bests, their children's, and
 * for coaches and admins the squads and teams they record tests for. Someone
 * with one page and nothing to record sees it straight away; anyone else
 * gets a short list to choose from.
 */
export default function TestsScreen() {
  const { home, reloadHome } = useFitnessHome();
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await reloadHome();
    setRefreshing(false);
  }

  if (home === undefined) return <Screen>{null}</Screen>;
  if (home === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          Tests aren’t turned on for you.
        </ThemedText>
      </Screen>
    );
  }

  const only =
    home.teams.length === 0 && !home.can_set_up && home.people.length === 1 ? home.people[0] : null;
  if (only) return <OnePage athleteId={only.athlete_id} />;

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <RowGroup>
        {home.people.map((p) => (
          <PressableCard
            key={p.athlete_id}
            onPress={() =>
              router.push({ pathname: '/tests/athlete/[id]', params: { id: p.athlete_id } })
            }>
            <ThemedText type="cardTitle">
              {p.relation === 'self' ? 'Your tests' : p.athlete_name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Goals this season and personal bests
            </ThemedText>
          </PressableCard>
        ))}
      </RowGroup>

      {home.teams.length > 0 ? <ThemedText type="section">Record a test</ThemedText> : null}
      <RowGroup>
        {home.teams.map((t) => (
          <PressableCard
            key={t.id}
            onPress={() => router.push({ pathname: '/tests/team/[id]', params: { id: t.id } })}>
            <ThemedText type="cardTitle">{t.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t.athletes === 1 ? '1 athlete' : `${t.athletes} athletes`}
              {t.has_minors ? ' · under 18s' : ''}
            </ThemedText>
          </PressableCard>
        ))}
      </RowGroup>
      {home.people.length === 0 && home.teams.length === 0 && !home.can_set_up ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nothing here yet. Athletes, their parents and coaches see tests here.
        </ThemedText>
      ) : null}

      <ClubRecordsLink />

      {home.can_set_up ? (
        <PressableCard onPress={() => router.push('/tests/setup')}>
          <ThemedText type="cardTitle">The club’s tests</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Choose the tests the club uses, or add your own
          </ThemedText>
        </PressableCard>
      ) : null}
    </Screen>
  );
}

function OnePage({ athleteId }: { athleteId: string }) {
  const { page, reloadPage } = useAthleteFitness(athleteId);
  const tests = useFitnessTests();
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await reloadPage();
    setRefreshing(false);
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {page ? (
        <>
          {page.self ? null : (
            <ThemedText type="subtitle" accessibilityRole="header">
              {page.athlete_name}
            </ThemedText>
          )}
          <AthleteTests page={page} tests={tests} onChanged={reloadPage} />
        </>
      ) : null}
      <ClubRecordsLink />
    </Screen>
  );
}

/** The club's open records, for members 18 or over while the club has them on. */
function ClubRecordsLink() {
  const can = useRouteAccess();
  if (!can.clubRecords) return null;
  return (
    <PressableCard onPress={() => router.push('/tests/records')}>
      <ThemedText type="cardTitle">Club records</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        The best result in each of the club’s tests, adults only
      </ThemedText>
    </PressableCard>
  );
}
