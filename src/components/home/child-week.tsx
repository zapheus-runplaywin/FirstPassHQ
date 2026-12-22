/**
 * A child's week and how they're going, beside their links on a tablet on its
 * side (src/app/child/[id].tsx). A phone has the same on the child's card in
 * Family, so nothing here is asked for there.
 */
import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CalendarEvent } from '@/lib/calendar';
import { CHECKED_IN_DAYS, childWeekLines, type ChildWeekLine, type MyChild } from '@/lib/children';
import { useClub } from '@/lib/club';
import { toDateString, useCanSeeInjuries } from '@/lib/injuries';
import { sessionActions } from '@/lib/session';
import { laterLabel, weekForAthlete } from '@/lib/today';
import { useChildrenWeek } from '@/lib/use-children-week';
import { refreshEvents, useEvents } from '@/lib/use-events';
import type { Injury } from '@/lib/types';
import { useNow } from '@/lib/use-now';

export function ChildWeekColumn({
  child,
  family,
  injuries,
  refreshing,
}: {
  child: MyChild;
  /** Every child of the parent's, to tell which squads and teams are this one's. */
  family: MyChild[];
  /** The current injuries the parent can see, or null until they load. */
  injuries: Pick<Injury, 'athlete_id'>[] | null;
  /** The parent pulled down to refresh, so these load again too. */
  refreshing: boolean;
}) {
  const { features } = useClub();
  const canSeeInjuries = useCanSeeInjuries();
  const { eventsOn: events } = useEvents();
  const { weeks, reloadWeeks } = useChildrenWeek(
    family.map((c) => c.id),
    features,
  );
  useEffect(() => {
    if (!refreshing) return;
    refreshEvents();
    reloadWeeks();
  }, [refreshing, reloadWeeks]);
  const now = useNow();
  const since = new Date(now);
  since.setDate(since.getDate() - (CHECKED_IN_DAYS - 1));
  const week = weeks[child.id];
  const lines = childWeekLines(child, week, {
    features,
    events,
    injuries: features.injuries && canSeeInjuries ? injuries : null,
    now,
    since: toDateString(since),
  }).filter((line) => line.key !== 'next');
  const teamIds = week?.teamIds;
  const sessions = events && teamIds ? weekForAthlete(events, teamIds, now) : null;

  /** The same Can't make it as on the session's own page, by the same rules. */
  const absence = (event: CalendarEvent) =>
    sessionActions(event, {
      now,
      userId: undefined,
      features: { attendance: features.attendance, sessionPlans: false, checkIns: false },
      memberships: (teamIds ?? []).map((teamId) => ({ teamId, role: 'guardian' })),
      isAthlete: false,
      children: [child],
      canTakeAttendance: false,
      ledTeamIds: [],
      leadsEveryTeam: false,
      plans: [],
      planTeamIds: [],
      plansForEveryTeam: false,
      checkIns: [],
    }).find((action) => action.kind === 'absence');

  return (
    <>
      {/* Left out when it can't be told which squads and teams are this child's. */}
      {teamIds === null ? null : (
        <View style={styles.section}>
          <ThemedText type="section">This week</ThemedText>
          <Sessions sessions={sessions} now={now} absence={absence} />
        </View>
      )}
      {lines.length > 0 ? (
        <View style={styles.section}>
          <ThemedText type="section">How it’s going</ThemedText>
          <Card style={styles.lines}>
            {lines.map((line) => (
              <WeekLine key={line.key} line={line} />
            ))}
          </Card>
        </View>
      ) : null}
    </>
  );
}

function Sessions({
  sessions,
  now,
  absence,
}: {
  sessions: CalendarEvent[] | null;
  now: Date;
  absence: (event: CalendarEvent) => ReturnType<typeof sessionActions>[number] | undefined;
}) {
  const theme = useTheme();
  if (!sessions || sessions.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        {/* A space while it loads, so what is under it doesn't move. */}
        {sessions ? 'Nothing on the calendar in the next seven days.' : ' '}
      </ThemedText>
    );
  }
  return (
    <Card style={styles.sessions}>
      {sessions.map((event, i) => {
        const away = absence(event);
        return (
          <View
            key={event.id}
            style={[
              styles.session,
              i > 0 && { borderTopWidth: 1, borderTopColor: theme.backgroundSelected },
            ]}>
            <View style={styles.what}>
              <ThemedText type="smallBold">{event.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[laterLabel(event, now), event.location].filter(Boolean).join(', ')}
              </ThemedText>
            </View>
            {away ? (
              <Button
                title="Can’t make it"
                accessibilityLabel={`${away.title}: ${event.title}, ${laterLabel(event, now)}`}
                variant="secondary"
                onPress={() => router.push(away.href)}
              />
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

/** One line of how a child is going: what it is on the left, how it stands on the right. */
export function WeekLine({ line }: { line: ChildWeekLine }) {
  return (
    <View style={styles.line}>
      <ThemedText type="small" themeColor="textSecondary">
        {line.label}
      </ThemedText>
      {/* A space while it loads, so the card doesn't grow under the parent's thumb. */}
      <ThemedText type="smallBold" style={styles.value}>
        {line.value ?? ' '}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  lines: { gap: Spacing.two },
  sessions: { gap: 0, paddingVertical: Spacing.one },
  session: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  what: { flex: 1, minWidth: 0 },
  // The label keeps its width; a long event name wraps on the right. At the
  // largest text sizes the value goes under its label.
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  value: { flexGrow: 1, flexShrink: 1, textAlign: 'right' },
});
