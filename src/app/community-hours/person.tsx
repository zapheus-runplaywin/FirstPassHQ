import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { HoursAdjustments, HoursLogs, HoursSummary } from '@/components/community-hours';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import {
  fetchCommunityHourAdjustments,
  fetchCommunityHourEntries,
  fetchCommunityHoursProgress,
  useCommunityHoursHome,
  type CommunityHoursAdjustment,
  type CommunityHoursEntry,
  type CommunityHoursProgress,
} from '@/lib/community-hours';

/**
 * One athlete's community hours: for the athlete, their parent or guardian,
 * and the committee and admins. Coaches and managers see totals only, in
 * Athletes' hours, so they never reach this screen.
 */
export default function CommunityHoursPersonScreen() {
  const { profile } = useLocalSearchParams<{ profile: string }>();
  const { communityHours: home, reloadCommunityHours } = useCommunityHoursHome();
  const [entries, setEntries] = useState<CommunityHoursEntry[] | null>(null);
  const [adjustments, setAdjustments] = useState<CommunityHoursAdjustment[]>([]);
  const [athlete, setAthlete] = useState<CommunityHoursProgress | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const mine = home?.people.find((p) => p.profile_id === profile) ?? null;
  const looksAfter = !!home?.can_approve && !mine;

  const load = useCallback(async () => {
    if (!profile) return;
    // What an admin added or took away by hand shows with the logs.
    fetchCommunityHourAdjustments(profile).then(setAdjustments);
    try {
      setEntries(await fetchCommunityHourEntries(profile));
    } catch {
      setEntries([]);
    }
  }, [profile]);

  // The committee and admins read an athlete's totals from the list they came from.
  const loadAthlete = useCallback(async () => {
    if (!profile || !looksAfter) return;
    try {
      const everyone = await fetchCommunityHoursProgress();
      setAthlete(everyone.find((a) => a.profile_id === profile) ?? null);
    } catch {
      setAthlete(null);
    }
  }, [profile, looksAfter]);

  useFocusEffect(
    useCallback(() => {
      load();
      loadAthlete();
    }, [load, loadAthlete]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([reloadCommunityHours(), load(), loadAthlete()]);
    setRefreshing(false);
  }

  if (!home || entries === null) return <Screen>{null}</Screen>;

  const totals = mine ?? athlete;
  const name = mine ? (mine.relation === 'self' ? undefined : mine.full_name) : athlete?.full_name;

  if (!totals) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          You can’t see these community hours.
        </ThemedText>
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Card>
        <HoursSummary totals={totals} extraLabel={home.extra_label} name={name} />
      </Card>
      {mine ? (
        <Button
          title="Log hours"
          onPress={() =>
            router.push({ pathname: '/community-hours/log', params: { profile: mine.profile_id } })
          }
        />
      ) : null}
      {!mine && home.can_set ? (
        <Button
          title={`Change ${home.extra_label} hours`}
          variant="secondary"
          onPress={() =>
            router.push({
              pathname: '/community-hours/settings',
              params: {
                profile,
                name: athlete?.full_name ?? '',
                extra: String(athlete?.extra_hours ?? 0),
              },
            })
          }
        />
      ) : null}
      {!mine && home.can_set ? (
        <Button
          title="Adjust hours"
          variant="secondary"
          onPress={() =>
            router.push({
              pathname: '/community-hours/adjust',
              params: { profile, name: athlete?.full_name ?? '' },
            })
          }
        />
      ) : null}
      <HoursAdjustments
        adjustments={adjustments}
        season={home.season}
        onChanged={() => {
          load();
          loadAthlete();
          reloadCommunityHours();
        }}
      />
      {entries.length === 0 && adjustments.length > 0 ? null : (
        <HoursLogs
          profileId={profile}
          entries={entries}
          season={home.season}
          onChanged={() => {
            load();
            reloadCommunityHours();
          }}
        />
      )}
    </Screen>
  );
}
