import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { HoursLogs, HoursSummary } from '@/components/community-hours';
import { OpportunitiesList } from '@/components/community-opportunities';
import { FeatureCard } from '@/components/home/feature-card';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  athletesOnly,
  fetchCommunityHourEntries,
  hoursLabel,
  hoursNoun,
  useCommunityHoursHome,
  type CommunityHoursEntry,
  type CommunityHoursHome,
  type CommunityHoursPerson,
} from '@/lib/community-hours';

/**
 * Community hours: the member's own hours this season and their children's,
 * and the work of the people who look after them: the committee's logs to
 * approve, athletes' totals, and the admin's target.
 *
 * Someone with one set of hours and no other job sees them straight away,
 * logs and all; anyone else gets a short list to choose from.
 */
export default function CommunityHoursScreen() {
  const { tab: startTab } = useLocalSearchParams<{ tab?: string }>();
  const { communityHours: home, reloadCommunityHours } = useCommunityHoursHome();
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'hours' | 'opportunities'>(
    startTab === 'opportunities' ? 'opportunities' : 'hours',
  );
  const [reloads, setReloads] = useState(0);

  if (home === undefined) return <Screen>{null}</Screen>;
  if (home === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          Community hours aren’t turned on for you.
        </ThemedText>
      </Screen>
    );
  }

  const hasWork = home.can_approve || home.sees_athletes || home.can_set;
  // The committee and admins see everyone community hours apply to (CH-22).
  const membersTitle = home.can_approve && !athletesOnly(home);
  const only = !hasWork && home.people.length === 1 ? home.people[0] : null;

  async function onRefresh() {
    setRefreshing(true);
    await reloadCommunityHours();
    setReloads((n) => n + 1);
    setRefreshing(false);
  }

  const waiting = home.opportunities;
  const needsMe =
    (waiting?.asks.length ?? 0) + (waiting?.came.length ?? 0) + (waiting?.places?.length ?? 0);
  const fresh = tab === 'opportunities' ? 0 : (waiting?.new_count ?? 0);
  const tabs = (
    <ChipGroup
      oneLine
      options={[
        { value: 'hours', label: 'Hours' },
        {
          value: 'opportunities',
          label:
            needsMe > 0
              ? `Opportunities (${needsMe})`
              : fresh > 0
                ? `Opportunities · ${fresh} new`
                : 'Opportunities',
        },
      ]}
      selected={[tab]}
      onToggle={setTab}
    />
  );

  if (tab === 'opportunities') {
    return (
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        {tabs}
        <OpportunitiesList key={reloads} />
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {tabs}
      {!home.target_set && home.can_set ? (
        <Card>
          <StatusLine text="Set this season’s target" tone="attention" bold />
          <ThemedText type="small" themeColor="textSecondary">
            {athletesOnly(home) ? 'Athletes' : 'Members'} can log hours now, but have nothing to
            aim for until you set a target.
          </ThemedText>
          <Button title="Set the target" onPress={() => router.push('/community-hours/settings')} />
        </Card>
      ) : null}

      {only ? (
        <OnePerson person={only} home={home} onChanged={reloadCommunityHours} />
      ) : (
        home.people.map((person) => (
          <PressableCard
            key={person.profile_id}
            onPress={() =>
              router.push({
                pathname: '/community-hours/person',
                params: { profile: person.profile_id },
              })
            }>
            <HoursSummary
              totals={person}
              extraLabel={home.extra_label}
              name={person.relation === 'self' ? 'Your hours' : person.full_name}
            />
            {person.returned_count > 0 ? (
              <StatusLine
                text={`${person.returned_count} sent back to fix`}
                tone="attention"
              />
            ) : null}
          </PressableCard>
        ))
      )}

      {hasWork ? (
        <View style={styles.rows}>
          {home.can_approve ? (
            <FeatureCard
              icon="check-circle"
              title="Approve hours"
              detail={
                home.to_approve > 0
                  ? `${home.to_approve} ${home.to_approve === 1 ? 'log' : 'logs'} waiting`
                  : 'Nothing waiting'
              }
              badge={home.to_approve}
              onPress={() => router.push('/community-hours/approve')}
            />
          ) : null}
          {home.sees_athletes ? (
            <FeatureCard
              icon="users"
              title={membersTitle ? 'Members’ hours' : 'Athletes’ hours'}
              detail={
                home.can_approve
                  ? `Every ${hoursNoun(home, 'one')}’s hours against their target`
                  : 'Your athletes’ hours against their target'
              }
              onPress={() => router.push('/community-hours/athletes')}
            />
          ) : null}
          {home.can_approve ? (
            <FeatureCard
              icon="file-text"
              title="Season report"
              detail={`${membersTitle ? 'Members’' : 'Athletes’'} hours and this season’s opportunities, to read or save as a PDF`}
              onPress={() => router.push('/community-hours/report')}
            />
          ) : null}
          {home.can_set ? (
            <FeatureCard
              icon="sliders"
              title="Target and extra hours"
              detail={
                home.target_set
                  ? `${hoursLabel(home.target_hours)} each · extra hours are called “${home.extra_label}”`
                  : 'No target set yet'
              }
              onPress={() => router.push('/community-hours/settings')}
            />
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

/** One athlete's summary, a way to log, and their logs, all on the one screen. */
function OnePerson({
  person,
  home,
  onChanged,
}: {
  person: CommunityHoursPerson;
  home: CommunityHoursHome;
  onChanged: () => void;
}) {
  const [entries, setEntries] = useState<CommunityHoursEntry[] | null>(null);

  const load = useCallback(async () => {
    try {
      setEntries(await fetchCommunityHourEntries(person.profile_id));
    } catch {
      setEntries([]);
    }
  }, [person.profile_id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <>
      <Card>
        <HoursSummary
          totals={person}
          extraLabel={home.extra_label}
          name={person.relation === 'self' ? undefined : person.full_name}
        />
      </Card>
      <Button
        title="Log hours"
        onPress={() =>
          router.push({ pathname: '/community-hours/log', params: { profile: person.profile_id } })
        }
      />
      {entries ? (
        <HoursLogs
          profileId={person.profile_id}
          entries={entries}
          season={home.season}
          onChanged={() => {
            load();
            onChanged();
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: Spacing.two,
  },
});
