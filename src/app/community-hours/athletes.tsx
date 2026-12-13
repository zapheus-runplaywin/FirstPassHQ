import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { CommunityHoursReminderCard } from '@/components/community-hours-reminder';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipGroup, PressableCard } from '@/components/ui';
import {
  athletesOnly,
  fetchCommunityHoursProgress,
  formatHours,
  progressHeadline,
  targetReached,
  useCommunityHoursHome,
  type CommunityHoursProgress,
} from '@/lib/community-hours';

type Filter = 'todo' | 'reached' | 'all';

/**
 * Athletes' community hours against their target: every athlete for the
 * committee and admins, who open one to read its logs; their own squads' and
 * teams' athletes for coaches and managers, who see totals only.
 */
export default function CommunityHoursAthletesScreen() {
  const { communityHours: home } = useCommunityHoursHome();
  const [athletes, setAthletes] = useState<CommunityHoursProgress[] | null>(null);
  const [filter, setFilter] = useState<Filter>('todo');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setAthletes(await fetchCommunityHoursProgress());
    } catch {
      setAthletes([]);
    }
  }, []);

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

  if (!home || athletes === null) return <Screen>{null}</Screen>;

  const reached = athletes.filter(targetReached);
  const todo = athletes.filter((a) => !targetReached(a));
  const shown = filter === 'all' ? athletes : filter === 'reached' ? reached : todo;
  const opens = home.can_approve;
  // The committee and admins see everyone community hours apply to (CH-22).
  const members = opens && !athletesOnly(home);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {members ? <Stack.Screen options={{ title: 'Members’ hours' }} /> : null}
      <ThemedText type="smallBold">
        {reachedLine(reached.length, athletes.length, members ? 'member' : 'athlete')}
      </ThemedText>
      {opens ? null : (
        <ThemedText type="small" themeColor="textSecondary">
          You see your athletes’ totals. What the hours were for stays with the athlete, their
          parents and the committee.
        </ThemedText>
      )}
      {home.can_set ? (
        <CommunityHoursReminderCard noun={members ? 'member' : 'athlete'} />
      ) : null}
      <ChipGroup
        oneLine
        options={[
          { value: 'todo', label: `Still to do (${todo.length})` },
          { value: 'reached', label: `Reached (${reached.length})` },
          { value: 'all', label: `All (${athletes.length})` },
        ]}
        selected={[filter]}
        onToggle={setFilter}
      />
      {shown.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {athletes.length === 0
            ? `No ${members ? 'members' : 'athletes'} to show.`
            : 'Nobody here.'}
        </ThemedText>
      ) : null}
      {shown.map((athlete) => {
        const body = <AthleteRow athlete={athlete} extraLabel={home.extra_label} />;
        return opens ? (
          <PressableCard
            key={athlete.profile_id}
            onPress={() =>
              router.push({
                pathname: '/community-hours/person',
                params: { profile: athlete.profile_id },
              })
            }>
            {body}
          </PressableCard>
        ) : (
          <Card key={athlete.profile_id}>{body}</Card>
        );
      })}
    </Screen>
  );
}

/** Such as "12 of 30 athletes have reached their target". */
export function reachedLine(reached: number, all: number, noun: 'athlete' | 'member' = 'athlete') {
  if (all === 0) return `No ${noun}s yet`;
  return `${reached} of ${all} ${all === 1 ? `${noun} has` : `${noun}s have`} reached their target`;
}

function AthleteRow({
  athlete,
  extraLabel,
}: {
  athlete: CommunityHoursProgress;
  extraLabel: string;
}) {
  const extra =
    Number(athlete.extra_hours) > 0 ? ` · ${formatHours(athlete.extra_hours)} ${extraLabel}` : '';
  return (
    <>
      <ThemedText type="smallBold">
        {athlete.full_name}
        {athlete.is_child ? ' · under 18' : ''}
      </ThemedText>
      {athlete.groups ? (
        <ThemedText type="small" themeColor="textSecondary">
          {athlete.groups}
        </ThemedText>
      ) : null}
      {targetReached(athlete) ? (
        <StatusLine text={`${progressHeadline(athlete)}${extra}`} tone="done" />
      ) : (
        <ThemedText type="small">
          {progressHeadline(athlete)}
          {extra}
        </ThemedText>
      )}
      {Number(athlete.pending_hours) > 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {formatHours(athlete.pending_hours)} waiting for approval
        </ThemedText>
      ) : null}
    </>
  );
}
