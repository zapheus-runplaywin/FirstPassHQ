import { router } from 'expo-router';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Spacing, type Palette } from '@/constants/theme';
import { useTheme, useThemedStyles } from '@/hooks/use-theme';
import type { CalendarEvent } from '@/lib/calendar';
import {
  dayOfEvent,
  eventsByDay,
  formatEventTime,
  formatMonth,
  formatWeekday,
  isToday,
  monthKey,
} from '@/lib/format';

/**
 * The full calendar as a flat list of month headings and event rows, so the
 * screen can pin each month heading while scrolling. Returns the rows and the
 * positions of the headings.
 */
export function agendaRows(
  events: CalendarEvent[],
  /** Reports where each day starts, so the screen can scroll to it. */
  onDayLayout?: (dayKey: string, y: number) => void,
  /** The first day listed; an event that began before it shows from this day. */
  from?: Date,
) {
  const rows: ReactElement[] = [];
  const headingIndexes: number[] = [];
  let month = '';
  let day = '';
  // An event over several days is listed under each of them.
  for (const { event, day: date, key } of eventsByDay(events, from)) {
    if (monthKey(date) !== month) {
      month = monthKey(date);
      headingIndexes.push(rows.length);
      rows.push(<MonthHeading key={`month-${month}`} date={date} />);
    }
    const firstOfDay = key !== day;
    day = key;
    rows.push(
      <AgendaRow
        key={`${event.id}@${key}`}
        event={event}
        day={date}
        showDate={firstOfDay}
        onLayout={
          firstOfDay && onDayLayout ? (e) => onDayLayout(key, e.nativeEvent.layout.y) : undefined
        }
      />,
    );
  }
  return { rows, headingIndexes };
}

function MonthHeading({ date }: { date: Date }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.monthHeading}>
      <ThemedText type="smallBold" style={styles.monthText}>
        {formatMonth(date)}
      </ThemedText>
    </View>
  );
}

export function AgendaRow({
  event,
  day = event.start,
  showDate,
  onLayout,
}: {
  event: CalendarEvent;
  /** The day it's listed under, for an event over several days. */
  day?: Date;
  showDate: boolean;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();
  const today = isToday(day);
  const status = event.cancelled
    ? 'Cancelled'
    : event.pending === 'suggested'
      ? 'Suggested'
      : event.pending === 'declined'
        ? 'Not added'
        : null;
  const when = [status, dayOfEvent(event, day), formatEventTime(event)].filter(Boolean).join(' · ');
  const spoken = [event.title, when, event.location, event.calendarName].filter(Boolean);
  return (
    <Pressable
      onLayout={onLayout}
      accessibilityRole="button"
      accessibilityLabel={spoken.join(', ')}
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={[styles.date, showDate && today && styles.dateToday]}>
        {showDate ? (
          <>
            <ThemedText
              type="small"
              style={[styles.weekday, today && styles.onAccent]}
              themeColor="textSecondary">
              {today ? 'Today' : formatWeekday(day)}
            </ThemedText>
            <ThemedText style={[styles.dayNumber, today && styles.onAccent]}>
              {day.getDate()}
            </ThemedText>
          </>
        ) : null}
      </View>
      <View style={styles.card}>
        <View
          style={[
            styles.stripe,
            { backgroundColor: event.color },
            (event.cancelled || event.pending) && styles.stripeCancelled,
          ]}
        />
        <View style={styles.cardText}>
          <ThemedText
            type="smallBold"
            numberOfLines={2}
            themeColor={event.cancelled || event.pending ? 'textSecondary' : undefined}
            style={event.cancelled || event.pending === 'declined' ? styles.cancelled : undefined}>
            {event.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {when}
          </ThemedText>
          {/* The place is often the reason for looking, so it has its own line. */}
          {event.location ? (
            <View style={styles.place}>
              <Icon name="map-pin" size={14} color={theme.textSecondary} style={styles.pin} />
              <ThemedText
                type="small"
                themeColor="textSecondary"
                numberOfLines={2}
                style={styles.placeText}>
                {event.location}
              </ThemedText>
            </View>
          ) : null}
          {!event.clubWide ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {event.calendarName}
            </ThemedText>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  monthHeading: {
    backgroundColor: colors.background,
    paddingVertical: Spacing.two,
  },
  monthText: {
    color: colors.tint,
    fontSize: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  rowPressed: {
    opacity: 0.7,
  },
  date: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: Spacing.one,
  },
  dateToday: {
    backgroundColor: colors.accent,
  },
  weekday: {
    textTransform: 'uppercase',
    fontSize: 12,
  },
  dayNumber: {
    color: colors.tint,
    fontSize: 26,
    lineHeight: 30,
    fontFamily: BrandFonts.bold,
  },
  onAccent: {
    color: colors.onAccent,
  },
  card: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.backgroundElement,
  },
  stripe: {
    width: 4,
  },
  stripeCancelled: {
    opacity: 0.4,
  },
  place: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  pin: {
    marginTop: 3,
  },
  placeText: {
    flex: 1,
  },
  cancelled: {
    textDecorationLine: 'line-through',
  },
  cardText: {
    flex: 1,
    padding: 12,
    gap: Spacing.half,
  },
});
