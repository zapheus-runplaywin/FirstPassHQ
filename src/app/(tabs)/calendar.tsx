import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AgendaRow, agendaRows } from '@/components/agenda';
import { TabHeader } from '@/components/home/tab-header';
import { Icon } from '@/components/icon';
import { KeepHeight } from '@/components/keep-height';
import { COMPOSE_BUTTON_ROOM, ComposeButton } from '@/components/messages/parts';
import { MonthGrid } from '@/components/month-grid';
import { Screen, useScrollToY } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, ChipGroup, ErrorText } from '@/components/ui';
import { WeekStrip } from '@/components/week-strip';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CalendarEvent } from '@/lib/calendar';
import {
  addDays,
  coversDay,
  dayFromKey,
  dayKey,
  formatDay,
  monthKey,
  eventsByDay,
  monthViewDay,
  startOfDay,
  startOfWeek,
} from '@/lib/format';
import { useAuth } from '@/lib/auth';
import { useFeature } from '@/lib/club';
import { toDateString } from '@/lib/injuries';
import { eventGroups, waitingSuggestions } from '@/lib/team-events';
import { earliestDay, latestDay, useEvents, useHqCalendarChoices } from '@/lib/use-events';
import { useTeams } from '@/lib/use-teams';

type CalendarView = 'list' | 'month';

/** Leaves room for the pinned month heading when jumping to a day. */
const HEADING_HEIGHT = 44;

/** How many more months each "Load more" adds. */
const LOAD_MORE_MONTHS = 3;

const CLUB = 'club';
const ALL = 'all';

export default function CalendarScreen() {
  const {
    events,
    failed,
    reload,
    loadedUntil,
    monthsAhead,
    canLoadMore,
    loadingMore,
    showMonthsAhead,
    showPast,
  } = useEvents();
  // Members can look back 12 months and ahead 12 months.
  const [earliest] = useState(() => earliestDay());
  const [latest] = useState(() => latestDay());
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState<CalendarView>('list');
  const [filter, setFilter] = useState(ALL);
  const [choosing, setChoosing] = useState(false);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  // Where the list starts when it isn't today: the week the strip moved to, or
  // the month that was open in month view.
  const [listStart, setListStart] = useState<Date | null>(null);
  const [month, setMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(() => dayKey(new Date()));
  // The day chosen in month view: only its events show under the grid.
  const [monthDay, setMonthDay] = useState(() => monthViewDay(new Date()));
  // Where each day starts in the list, reported as rows are laid out.
  const [dayY] = useState(() => new Map<string, number>());
  // Counts presses of Today, so the list scrolls back to the top each time.
  const [todayPresses, setTodayPresses] = useState(0);

  /** Back to today, a known place to start from, in whichever view is open. */
  function goToToday() {
    const now = new Date();
    setWeekStart(startOfWeek(now));
    setListStart(null);
    setSelectedDay(dayKey(now));
    setMonth(now);
    setMonthDay(dayKey(now));
    setTodayPresses((n) => n + 1);
  }

  /** Loads far enough back or ahead to include a date, up to the limits. */
  function loadThrough(date: Date) {
    const today = new Date();
    const months =
      (date.getFullYear() - today.getFullYear()) * 12 + date.getMonth() - today.getMonth();
    if (months < 0) showPast();
    else showMonthsAhead(months + 1);
  }

  // A squad's or team's coaches and managers, and admins, add its events here.
  const { memberships, isAdmin, profile } = useAuth();
  const teams = useTeams();
  const teamEventsOn = useFeature('teamEvents');
  const addFor =
    teamEventsOn && profile?.status === 'approved' ? eventGroups(teams, memberships, isAdmin) : [];
  // The squad and team calendars this member can see, for the filter.
  const calendars = useMemo(() => namedCalendars(events ?? []), [events]);

  /** Starts a new event on the day being looked at, for the squad or team filtered to. */
  function addEvent() {
    const picked = view === 'month' ? monthDay : selectedDay;
    const day = picked ? toDateString(dayFromKey(picked)) : undefined;
    const ids = calendars.find((c) => c.value === filter)?.ids ?? [];
    const team = ids.find((id) => id.startsWith('team:'))?.slice('team:'.length);
    const calendar = addTo.find((c) => ids.includes(c.id))?.id;
    router.push({
      pathname: '/event/edit',
      params: {
        ...(day ? { day } : null),
        ...(team ? { team } : null),
        ...(calendar ? { calendar } : null),
      },
    });
  }
  // The calendars kept in the app: admins add to them, and coaches, managers
  // and committee members suggest events for an admin to accept.
  const { choices: addTo } = useHqCalendarChoices();
  // With nothing to add to but suggestions, the button says so.
  const onlySuggests = addFor.length === 0 && addTo.length > 0 && addTo.every((c) => c.suggest);
  const add =
    addFor.length > 0 || addTo.length > 0 ? (
      <ComposeButton
        icon="plus"
        title={onlySuggests ? 'Suggest an event' : 'Add an event'}
        onPress={addEvent}
      />
    ) : undefined;
  // Room under the last event, so the button never covers it.
  const addRoom = add ? <View key="add-room" style={styles.addRoom} /> : null;
  // Suggestions waiting for an admin's answer, above everything else on their calendar.
  const waiting = useMemo(
    () => (isAdmin ? waitingSuggestions(events ?? []).length : 0),
    [events, isAdmin],
  );
  const toAnswer =
    waiting > 0 ? (
      <Pressable
        key="suggestions"
        accessibilityRole="button"
        onPress={() => router.push('/admin/event-suggestions')}>
        <StatusLine
          tone="attention"
          text={`${waiting} suggested ${waiting === 1 ? 'event' : 'events'} to answer`}
        />
      </Pressable>
    ) : null;

  const loadMore = (
    <LoadMore
      key="load-more"
      loadedUntil={loadedUntil}
      canLoadMore={canLoadMore}
      busy={loadingMore}
      onPress={() => showMonthsAhead(monthsAhead + LOAD_MORE_MONTHS)}
    />
  );

  /** Changes view, keeping the month or week being looked at. */
  function switchView(next: CalendarView) {
    if (next === view) return;
    if (next === 'list') {
      const first = new Date(month.getFullYear(), month.getMonth(), 1);
      const thisMonth = monthKey(month) === monthKey(new Date());
      setWeekStart(startOfWeek(thisMonth ? new Date() : first));
      setListStart(thisMonth ? null : first);
      setSelectedDay(dayKey(thisMonth ? new Date() : first));
    } else {
      const next = listStart ?? new Date();
      setMonth(next);
      // The day tapped in the week strip stays chosen when it's in the month.
      setMonthDay(monthViewDay(next, selectedDay));
    }
    setView(next);
  }

  async function onRefresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  const filtered = useMemo(
    () =>
      (events ?? []).filter((event) =>
        filter === ALL
          ? true
          : filter === CLUB
            ? event.clubWide
            : !event.clubWide && named(event.calendarName) === filter,
      ),
    [events, filter],
  );

  // The calendar colours with something on, for each day: every day an event
  // covers, not only its first.
  const eventDays = useMemo(() => {
    const days = new Map<string, string[]>();
    for (const { event, key } of eventsByDay(filtered)) {
      const colors = days.get(key) ?? [];
      if (!colors.includes(event.color)) colors.push(event.color);
      days.set(key, colors);
    }
    return days;
  }, [filtered]);

  const filters = [{ value: ALL, label: 'All' }, { value: CLUB, label: 'Club' }, ...calendars];
  const filterLabel = filters.find((f) => f.value === filter)?.label ?? 'All';

  const top = [
    failed.length > 0 ? (
      <ErrorText key="error">
        {Platform.OS === 'web'
          ? 'Outlook calendars only load in the phone app, because web browsers block them. Open the app in Expo Go to see events.'
          : `Couldn't load ${failed.join(', ')}. Pull down to try again.`}
      </ErrorText>
    ) : null,
    <View key="view" style={styles.viewRow}>
      <ChipGroup
        options={[
          { value: 'list', label: 'List' },
          { value: 'month', label: 'Month' },
        ]}
        selected={[view]}
        onToggle={switchView}
      />
      <TodayButton onPress={goToToday} />
      {calendars.length > 0 ? (
        <FilterButton
          label={filterLabel}
          filtered={filter !== ALL}
          open={choosing}
          onPress={() => setChoosing(!choosing)}
        />
      ) : null}
    </View>,
    calendars.length > 0 && choosing ? (
      <View key="filter" accessibilityLabel="Which calendars to show">
        <ChipGroup
          options={filters}
          selected={[filter]}
          onToggle={(next) => {
            setFilter(next);
            setChoosing(false);
          }}
        />
      </View>
    ) : null,
    toAnswer,
  ].filter((item) => item !== null);

  const header = <TabHeader title="Calendar" />;

  if (events !== null && events.length === 0) {
    return (
      <Screen
        tab
        header={header}
        refreshing={refreshing}
        onRefresh={onRefresh}
        gap={Spacing.three}
        floating={add}>
        {top}
        <ThemedText type="small" themeColor="textSecondary">
          Nothing on the calendar yet.
        </ThemedText>
        {loadMore}
        {addRoom}
      </Screen>
    );
  }

  if (view === 'month') {
    // Only the chosen day's events: List shows them across the weeks.
    // An event over several days shows on each of them.
    const shown = filtered.filter((e) => coversDay(e, monthDay));
    const chosen = dayFromKey(monthDay);
    return (
      <Screen
        tab
        header={header}
        refreshing={refreshing}
        onRefresh={onRefresh}
        gap={Spacing.three}
        floating={add}>
        {top}
        <MonthGrid
          month={month}
          eventDays={eventDays}
          selectedDay={monthDay}
          onSelect={(date) => setMonthDay(dayKey(date))}
          earliest={earliest}
          latest={latest}
          onChangeMonth={(next) => {
            setMonth(next);
            setMonthDay(monthViewDay(next));
            loadThrough(next);
          }}
        />
        {/*
          A quieter day keeps the busier day's space, so choosing it never
          moves the screen from where the person scrolled it (UI-12). Today
          starts afresh.
        */}
        <KeepHeight key={todayPresses} gap={Spacing.three}>
          {shown.length > 0 ? (
            shown.map((event, i) => (
              <AgendaRow key={event.id} event={event} day={chosen} showDate={i === 0} />
            ))
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {`Nothing on ${nothingOnDay(chosen)}.`}
            </ThemedText>
          )}
        </KeepHeight>
        {addRoom}
      </Screen>
    );
  }

  // The list starts today, or at the week or month being looked at.
  const listFrom = listStart ?? startOfDay(new Date());
  const listed = filtered.filter((event) => event.end > listFrom || event.start >= listFrom);
  const listTop = [
    ...top,
    <WeekJump
      key="week"
      events={listed}
      eventDays={eventDays}
      dayY={dayY}
      weekStart={weekStart}
      earliest={earliest}
      latest={latest}
      onChangeWeek={(next) => {
        setWeekStart(next);
        setListStart(dayKey(next) === dayKey(startOfWeek(new Date())) ? null : next);
        // Stepping back needs the week's first day, stepping ahead its last.
        loadThrough(next < weekStart ? next : addDays(next, 6));
      }}
      selectedDay={selectedDay}
      onSelect={setSelectedDay}
      todayPresses={todayPresses}
    />,
  ];
  const { rows, headingIndexes } = agendaRows(
    listed,
    (key, y) => {
      dayY.set(key, y);
    },
    listFrom,
  );

  return (
    <Screen
      tab
      header={header}
      refreshing={refreshing}
      onRefresh={onRefresh}
      gap={Spacing.three}
      floating={add}
      stickyHeaderIndices={headingIndexes.map((i) => i + listTop.length)}>
      {[...listTop, ...rows, loadMore, addRoom]}
    </Screen>
  );
}

/** The week strip in list view: tapping a day scrolls to its events. */
function WeekJump({
  events,
  eventDays,
  dayY,
  weekStart,
  earliest,
  latest,
  onChangeWeek,
  selectedDay,
  onSelect,
  todayPresses,
}: {
  events: CalendarEvent[];
  eventDays: Map<string, string[]>;
  dayY: Map<string, number>;
  weekStart: Date;
  earliest: Date;
  latest: Date;
  onChangeWeek: (weekStart: Date) => void;
  selectedDay: string | null;
  onSelect: (key: string) => void;
  todayPresses: number;
}) {
  const scrollToY = useScrollToY();
  // Today: the list starts today, so back to the top.
  useEffect(() => {
    if (todayPresses > 0) scrollToY(0);
  }, [todayPresses, scrollToY]);
  return (
    <WeekStrip
      weekStart={weekStart}
      earliest={earliest}
      latest={latest}
      eventDays={eventDays}
      selectedDay={selectedDay}
      onChangeWeek={onChangeWeek}
      onSelect={(date) => {
        onSelect(dayKey(date));
        // Jump to that day, or the next day with something on (an event
        // over several days is listed under each).
        const next = eventsByDay(events).find((entry) => entry.day >= startOfDay(date));
        if (!next) return;
        const y = dayY.get(next.key);
        if (y !== undefined) scrollToY(Math.max(0, y - HEADING_HEIGHT));
      }}
    />
  );
}

/** "today", "tomorrow" or "Thursday 22 October", for "Nothing on …". */
function nothingOnDay(date: Date) {
  const day = formatDay(date);
  return day === 'Today' || day === 'Tomorrow' ? day.toLowerCase() : day;
}

/** Today, beside List and Month, as phone calendars have it. */
function TodayButton({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go to today"
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.today,
        { borderColor: theme.textSecondary, opacity: pressed ? 0.6 : 1 },
      ]}>
      <ThemedText type="smallBold">Today</ThemedText>
    </Pressable>
  );
}

/** A filter choice for the calendars with this name. */
const named = (name: string) => `named:${name}`;

/**
 * The squad, team and other shared calendars with something on, once per name:
 * a team's training, the events its coaches add and its PlayHQ matches can come
 * from three places, and are one choice to the person reading.
 */
function namedCalendars(events: CalendarEvent[]) {
  const byName = new Map<string, Set<string>>();
  for (const event of events) {
    if (event.clubWide) continue;
    const ids = byName.get(event.calendarName) ?? new Set();
    byName.set(event.calendarName, ids.add(event.calendarId));
  }
  return [...byName].map(([label, ids]) => ({ value: named(label), label, ids: [...ids] }));
}

/**
 * Which calendars are showing, on one button beside List, Month and Today. A
 * tap opens the choices under it; a long name takes a line of its own.
 */
function FilterButton({
  label,
  filtered,
  open,
  onPress,
}: {
  label: string;
  filtered: boolean;
  open: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Calendars shown: ${label}`}
      accessibilityState={{ expanded: open }}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.today,
        styles.filter,
        { borderColor: filtered ? theme.tint : theme.textSecondary, opacity: pressed ? 0.6 : 1 },
      ]}>
      <Icon name="filter" size={14} color={filtered ? theme.tint : theme.text} />
      <ThemedText type="smallBold" numberOfLines={1} style={styles.filterText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** The end of the list: load the next few months, or say how far it goes. */
function LoadMore({
  loadedUntil,
  canLoadMore,
  busy,
  onPress,
}: {
  loadedUntil: Date;
  canLoadMore: boolean;
  busy: boolean;
  onPress: () => void;
}) {
  return (
    <View style={styles.loadMore}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
        Showing events up to {formatDay(loadedUntil)}
        {canLoadMore ? '' : ', 12 months ahead'}.
      </ThemedText>
      {canLoadMore ? (
        <Button title="Load more" variant="secondary" onPress={onPress} busy={busy} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loadMore: {
    gap: Spacing.two,
    paddingTop: Spacing.three,
  },
  center: {
    textAlign: 'center',
  },
  viewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginLeft: 'auto',
    maxWidth: '100%',
  },
  filterText: {
    flexShrink: 1,
  },
  addRoom: {
    height: COMPOSE_BUTTON_ROOM,
  },
  today: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
});
