import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { CardGrid } from '@/components/columns';
import { FeatureCard } from '@/components/home/feature-card';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { TeamEventManage } from '@/components/team-event-manage';
import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CalendarEvent } from '@/lib/calendar';
import { useAuth } from '@/lib/auth';
import { useFeature } from '@/lib/club';
import { opportunityIdOf } from '@/lib/community-opportunities';
import { useEventTargets } from '@/lib/event-targets';
import { formatDay, formatEventTime } from '@/lib/format';
import { fixtureIdOf } from '@/lib/game-day';
import { tourEventLink, tourIdOf } from '@/lib/tours';
import { useRouteAccess } from '@/lib/route-access';
import { useEvent, weeksWaiting } from '@/lib/use-events';
import { useSessionActions } from '@/lib/use-session-actions';

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = useEvent(id);
  const theme = useTheme();
  // What this member can do about the session: each opens a screen with its own rule.
  const actions = useSessionActions(event);

  if (event === undefined) return <Screen>{null}</Screen>;
  if (event === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          This event is no longer on the calendar.
        </ThemedText>
      </Screen>
    );
  }

  const notes = event.description?.trim();
  // An event over several days says its last day too.
  const lastDay = event.allDay ? new Date(event.end.getTime() - 1) : event.start;
  const when =
    event.allDay && lastDay.toDateString() !== event.start.toDateString()
      ? `${formatDay(event.start)} to ${formatDay(lastDay)}`
      : `${formatDay(event.start)}, ${formatEventTime(event)}`;

  // A weekly suggestion says how many weeks the answer covers.
  const weeks = weeksWaiting(event);
  const weekly = weeks > 1 ? `, every week for ${weeks} weeks` : '';

  return (
    <Screen>
      <View style={styles.header}>
        <ThemedText
          type="subtitle"
          accessibilityRole="header"
          selectable
          style={event.cancelled || event.pending === 'declined' ? styles.cancelled : undefined}>
          {event.title}
        </ThemedText>
        <ThemedText type="smallBold" style={{ color: event.color }}>
          {event.calendarName}
        </ThemedText>
        {event.cancelled ? (
          <StatusLine
            tone="attention"
            text={
              event.teamEvent?.cancelledByName
                ? `Cancelled by ${event.teamEvent.cancelledByName}`
                : 'Cancelled'
            }
          />
        ) : null}
        {event.pending === 'suggested' ? (
          <StatusLine
            tone="attention"
            text={
              event.teamEvent?.mine
                ? `Suggested by you${weekly}. Waiting for an admin`
                : `Suggested by ${event.teamEvent?.createdByName ?? 'a member'}${weekly}. Not on the calendar yet`
            }
          />
        ) : null}
        {event.pending === 'declined' ? (
          <StatusLine
            tone="attention"
            text={
              event.teamEvent?.decidedByName
                ? `Not added to the calendar by ${event.teamEvent.decidedByName}`
                : 'Not added to the calendar'
            }
          />
        ) : null}
        {event.teamEvent?.staffOnly ? (
          <ThemedText type="small" themeColor="textSecondary">
            Coaches and managers only
          </ThemedText>
        ) : null}
      </View>

      {event.pending === 'declined' && event.teamEvent?.declineReason ? (
        <Card>
          <ThemedText type="cardTitle">Why it wasn’t added</ThemedText>
          <ThemedText type="small" selectable>
            {event.teamEvent.declineReason}
          </ThemedText>
        </Card>
      ) : null}

      <Card>
        <Detail label="When">{when}</Detail>
        {event.location ? (
          <View style={styles.whereRow}>
            <View style={styles.whereText}>
              <Detail label="Where">
                <ThemedText
                  type="small"
                  style={{ color: theme.tint }}
                  accessibilityRole="link"
                  onPress={() => Linking.openURL(mapsUrl(event.location!))}>
                  {event.location}
                </ThemedText>
              </Detail>
            </View>
            <CopyButton text={event.location} />
          </View>
        ) : null}
      </Card>

      {actions.length > 0 ? (
        <View style={styles.actions} testID="session-actions">
          <CardGrid gap={Spacing.two}>
            {actions.map((action) => (
              <FeatureCard
                key={action.key}
                icon={action.icon}
                title={action.title}
                detail={action.detail}
                onPress={() => router.push(action.href)}
              />
            ))}
          </CardGrid>
        </View>
      ) : null}

      {notes ? (
        <Card>
          <ThemedText type="cardTitle">Notes</ThemedText>
          <ThemedText type="small" selectable>
            {linkify(notes).map((part, i) =>
              part.url ? (
                <ThemedText
                  key={i}
                  type="small"
                  style={{ color: theme.tint }}
                  onPress={() => Linking.openURL(part.url!)}>
                  {part.text}
                </ThemedText>
              ) : (
                part.text
              ),
            )}
          </ThemedText>
        </Card>
      ) : null}

      <OpportunityLink event={event} />
      <TourLinks event={event} />
      <GameDayLink event={event} />
      <PlayingUpLink event={event} />
      <TeamEventManage event={event} />
      <CopyOrMove event={event} />
      {event.teamEvent?.createdByName ? (
        <ThemedText type="small" themeColor="textSecondary">
          {event.pending || event.teamEvent.decidedByName ? 'Suggested by' : 'Added by'}{' '}
          {event.teamEvent.createdByName}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

/**
 * A community hours opportunity on the calendar opens the opportunity itself,
 * where the member withdraws or reads who signed up (CH-18).
 */
function OpportunityLink({ event }: { event: CalendarEvent }) {
  const on = useFeature('communityHours');
  const id = opportunityIdOf(event);
  if (!on || !id) return null;
  return (
    <Button
      title="Open the opportunity"
      variant="secondary"
      onPress={() => router.push({ pathname: '/community-hours/opportunity', params: { id } })}
    />
  );
}

/**
 * A tour on the calendar (TOUR-8). It opens the tour's roster, or the list of
 * tours when the member sees more than one touring team. The calendar entry
 * comes from the tour, so it is changed there: Edit takes an admin to the
 * tour, and tells a coach or manager of a touring team to ask an admin.
 * Athletes, parents and physios get no Edit (Matt, 12 December 2026).
 */
function TourLinks({ event }: { event: CalendarEvent }) {
  const on = useFeature('tours');
  const can = useRouteAccess();
  const { memberships } = useAuth();
  const [askAdmin, setAskAdmin] = useState(false);
  const id = tourIdOf(event);
  const link = tourEventLink(event);
  if (!on || !id || !link) return null;
  const teams = event.tour?.teamIds ?? [];
  const staff = memberships.some(
    (m) => teams.includes(m.team.id) && (m.team_role === 'coach' || m.team_role === 'manager'),
  );
  const showEdit = can.setUpTours || staff;
  return (
    <>
      <Button title="Open the tour" variant="secondary" onPress={() => router.push(link)} />
      {showEdit ? (
        <Button
          title="Edit"
          variant="secondary"
          onPress={() =>
            can.setUpTours
              ? router.push({ pathname: '/tours/edit', params: { id } })
              : setAskAdmin(true)
          }
        />
      ) : null}
      {askAdmin ? (
        <ThemedText type="small" themeColor="textSecondary">
          This comes from the tour, and only an admin can change a tour. Ask an admin to update its
          name, days or teams.
        </ThemedText>
      ) : null}
    </>
  );
}

/**
 * A PlayHQ game's game day card, for its coaches and managers and for admins
 * (GAME-10, GAME-11): the screen says what each may change.
 */
function GameDayLink({ event }: { event: CalendarEvent }) {
  const on = useFeature('gameDayCard');
  const can = useRouteAccess();
  const fixtureId = fixtureIdOf(event);
  if (!on || !can.gameDay || !fixtureId || event.title.endsWith(' · Bye')) return null;
  return (
    <Button
      title="Game day card"
      variant="secondary"
      onPress={() => router.push({ pathname: '/game-day/[id]', params: { id: fixtureId } })}
    />
  );
}

/**
 * Playing up for a PlayHQ game (PLAY-3): for admins and the head coach of the
 * game's team. The screen says who's brought in and lets them bring in more.
 */
function PlayingUpLink({ event }: { event: CalendarEvent }) {
  const on = useFeature('playingUp');
  const can = useRouteAccess();
  const { memberships, isAdmin } = useAuth();
  const fixtureId = fixtureIdOf(event);
  if (!on || !can.playUp || !fixtureId || event.title.endsWith(' · Bye')) return null;
  const headCoach = memberships.some(
    (m) => (event.teamIds ?? []).includes(m.team.id) && m.team_role === 'coach' && m.coach_title === 'head_coach',
  );
  if (!isAdmin && !headCoach) return null;
  return (
    <Button
      title="Playing up"
      variant="secondary"
      onPress={() => router.push({ pathname: '/playing-up/[id]', params: { id: fixtureId } })}
    />
  );
}

/**
 * Copy or move an event to another squad, team or calendar kept in the app
 * (Matt, 4 December 2026). Whoever can change the event copies or moves it;
 * anyone with somewhere to put it copies it. An event from a calendar linked
 * from Microsoft 365 is copied by opening the add form filled in from it.
 * PlayHQ fixtures and suggestions waiting for an admin aren't copied.
 */
function CopyOrMove({ event }: { event: CalendarEvent }) {
  const theme = useTheme();
  const { targets, loaded } = useEventTargets();
  if (
    !loaded ||
    event.pending ||
    event.id.startsWith('fixture:') ||
    opportunityIdOf(event) ||
    tourIdOf(event)
  )
    return null;
  const details = event.teamEvent;
  if (details?.canManage) {
    return (
      <Button
        title="Copy or move"
        variant="secondary"
        onPress={() => router.push({ pathname: '/event/copy', params: { id: event.id } })}
      />
    );
  }
  if (targets.length === 0) return null;
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      onPress={() =>
        details
          ? router.push({ pathname: '/event/copy', params: { id: event.id } })
          : router.push({ pathname: '/event/edit', params: { from: event.id } })
      }>
      <ThemedText type="small" style={{ color: theme.tint }}>
        Copy to another calendar
      </ThemedText>
    </Pressable>
  );
}

function CopyButton({ text }: { text: string }) {
  const theme = useTheme();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Copy address"
      hitSlop={8}
      onPress={() => Clipboard.setStringAsync(text).then(() => setCopied(true))}
      style={({ pressed }) => [
        styles.copyButton,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.background },
      ]}>
      <ThemedText type="small" style={{ color: theme.tint }}>
        {copied ? 'Copied' : 'Copy'}
      </ThemedText>
    </Pressable>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.detail}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="small" selectable>
        {children}
      </ThemedText>
    </View>
  );
}

function mapsUrl(location: string) {
  const q = encodeURIComponent(location);
  return Platform.OS === 'ios'
    ? `https://maps.apple.com/?q=${q}`
    : `https://www.google.com/maps/search/?api=1&query=${q}`;
}

/** Splits text so web addresses in event notes can be tapped. */
function linkify(text: string) {
  const parts: { text: string; url?: string }[] = [];
  const pattern = /https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]]/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: match[0], url: match[0] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

const styles = StyleSheet.create({
  cancelled: {
    textDecorationLine: 'line-through',
  },
  header: {
    gap: Spacing.one,
  },
  actions: {
    gap: Spacing.two,
  },
  detail: {
    gap: Spacing.half,
  },
  whereRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  whereText: {
    flex: 1,
  },
  copyButton: {
    paddingHorizontal: 12,
    paddingVertical: Spacing.one,
    borderRadius: 8,
  },
});
