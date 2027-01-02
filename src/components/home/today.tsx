/**
 * The pieces of Today (src/app/(tabs)/index.tsx): the next thing on the
 * calendar, what needs the member, the rest of the week, and a clear finish
 * once nothing is left. The only count kept is the streak of a member's own
 * daily action, on its own row (TODO-8); when the list is empty it says so
 * and stops.
 */
import { Image, type ImageSource } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ConcernLights, concernLightsLabel } from '@/components/concern-lights';
import { CountBadge, IconSquare } from '@/components/home/feature-card';
import { DailyActionRow } from '@/components/daily-action-row';
import { Icon } from '@/components/icon';
import { PictureCircle, useMyPictureEmoji } from '@/components/picture-circle';
import { TaskRow } from '@/components/task-row';
import { ThemedText } from '@/components/themed-text';
import { AlertBadge, AlertEdge, AlertIcon } from '@/components/todo-alert';
import { Card } from '@/components/ui';
import { StatusColours } from '@/constants/status';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CalendarEvent } from '@/lib/calendar';
import type { ConcernCounts } from '@/lib/concerns';
import { dueActions, streakLabel, type DailyAction } from '@/lib/daily-actions';
import { formatEventTime, formatShortDay } from '@/lib/format';
import type { PersonalTask } from '@/lib/personal-tasks';
import type { SessionAction } from '@/lib/session';
import { alongsideNote, awayLabel, laterLabel, needsYouGroups, startTime, todayLabel, whenLabel } from '@/lib/today';
import { todoIcon } from '@/lib/todo-icons';
import type { Todo } from '@/lib/todos';

/** Size of the club logo at the top of Today. */
export const TODAY_LOGO_SIZE = 40;

/** How long Undo stays on Today; after that it's in Your tasks (Matt, 2 January 2027). */
export const UNDO_MS = 30_000;

/** The club's logo and today's date, beside Raise a concern in Today's top bar. */
export function ClubAndDate({
  logo,
  clubName,
  now,
}: {
  logo: ImageSource | number;
  clubName: string;
  now: Date;
}) {
  return (
    <>
      <Image
        testID="home-club-logo"
        source={logo}
        style={styles.logo}
        contentFit="contain"
        accessibilityLabel={clubName}
      />
      <ThemedText type="smallBold" themeColor="textSecondary" numberOfLines={1}>
        {todayLabel(now)}
      </ThemedText>
    </>
  );
}

/**
 * "Hi <name>" with the roles held beneath it and any titles held
 * (captaincies and safeguarding posts such as Child Safety Officer) under
 * those. A long name wraps to a second line and, on phones, shrinks a little
 * rather than run to a third.
 */
export function Greeting({
  name,
  roles,
  titles,
}: {
  name: string;
  roles?: string;
  /** Titles held, such as "Captain, Open A · Child Safety Officer", under the roles. */
  titles?: string;
}) {
  const theme = useTheme();
  const picture = useMyPictureEmoji();
  // The whole row opens Me: the member's own things, Help and their account
  // live there rather than in the tab bar (Matt, 17 December 2026), so the
  // bar has room for a button for each hub. The round person icon before the
  // name and the chevron after it say it opens.
  return (
    <Pressable
      testID="me-button"
      accessibilityRole="button"
      accessibilityLabel={`Me & Help. Hi ${name}`}
      accessibilityHint="Your details, your own things, help and your account"
      onPress={() => router.navigate('/me')}
      style={({ pressed }) => [styles.greetingRow, pressed && { opacity: 0.7 }]}>
      {/* Their emoji picture when they've picked one (UI-13), else the person icon. */}
      <PictureCircle emoji={picture} size={48} />
      <View style={styles.greetingBlock}>
        <ThemedText
          style={styles.greeting}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          accessibilityRole="header">
          Hi {name}
        </ThemedText>
        {roles ? (
          <ThemedText type="small" themeColor="textSecondary">
            {roles}
          </ThemedText>
        ) : null}
        {titles ? (
          <ThemedText type="small" testID="home-titles" themeColor="textSecondary">
            {titles}
          </ThemedText>
        ) : null}
      </View>
      <Icon name="chevron-right" size={22} color={theme.textSecondary} />
    </Pressable>
  );
}

/**
 * The next thing on the member's calendar, with its time large enough to read
 * at arm's length. The whole card opens the event.
 */
export function NextUp({
  event,
  alongside = [],
  now,
  actions = [],
}: {
  event: CalendarEvent | null;
  /** Events on at the same time or straight after it (src/lib/today.ts, upcoming). */
  alongside?: CalendarEvent[];
  now: Date;
  /** What the member can do about it from here, such as Take attendance (src/lib/session.ts). */
  actions?: SessionAction[];
}) {
  const theme = useTheme();
  if (!event) {
    return (
      <Card testID="next-up">
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.eyebrow}>
          Next up
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Nothing on the calendar yet.
        </ThemedText>
      </Card>
    );
  }
  const dated = whenLabel(event, now);
  const card = (
    <Pressable
      testID="next-up"
      accessibilityRole="button"
      accessibilityLabel={`Next up, ${dated}, ${formatEventTime(event)}, ${event.title}${
        event.location ? `, ${event.location}` : ''
      }`}
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
      style={({ pressed }) => [
        styles.nextUp,
        {
          backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
          borderLeftColor: event.color,
        },
      ]}
    >
      <View style={styles.nextUpText}>
        <ThemedText type="smallBold" style={[styles.eyebrow, { color: theme.tint }]}>
          Next up · {dated}
        </ThemedText>
        <ThemedText style={styles.time} numberOfLines={1} adjustsFontSizeToFit>
          {startTime(event)}
        </ThemedText>
        <ThemedText style={styles.nextUpTitle} numberOfLines={2}>
          {event.title}
        </ThemedText>
        {event.location ? (
          <View style={styles.place}>
            <Icon name="map-pin" size={14} color={theme.textSecondary} />
            <ThemedText
              type="small"
              themeColor="textSecondary"
              numberOfLines={1}
              style={styles.grow}
            >
              {event.location}
            </ThemedText>
          </View>
        ) : null}
      </View>
      <Icon name="chevron-right" size={20} color={theme.textSecondary} />
    </Pressable>
  );
  if (actions.length === 0 && alongside.length === 0) return card;
  return (
    <View style={styles.nextUpWithActions}>
      {card}
      {actions.length > 0 ? (
        <View style={styles.nextUpActions} testID="next-up-actions">
          {actions.map((action) => (
            <Pressable
              key={action.key}
              accessibilityRole="button"
              onPress={() => router.push(action.href)}
              style={({ pressed }) => [
                styles.nextUpAction,
                {
                  backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
                },
              ]}
            >
              <Icon name={action.icon} size={14} color={theme.tint} />
              <ThemedText type="smallBold">{action.title}</ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
      {alongside.length > 0 ? (
        <Card style={styles.list} testID="next-up-alongside">
          {alongside.map((other, index) => (
            <EventRow
              key={other.id}
              event={other}
              when={`${alongsideNote(other, [event, ...alongside.slice(0, index)])} · ${formatEventTime(other)}`}
              divider={index > 0}
            />
          ))}
        </Card>
      ) : null}
    </View>
  );
}

/**
 * Holidays and tours, small, above Next up (CAL-12): each one on now or
 * starting within the week, with which day of it this is. Each opens its
 * event. Next up and the list under it leave them out.
 */
export function AwayCard({ events, now }: { events: CalendarEvent[]; now: Date }) {
  const theme = useTheme();
  if (events.length === 0) return null;
  return (
    <Card style={styles.list} testID="away-card">
      {events.map((event, index) => {
        const kind = event.tour ? 'Tour' : 'Holiday';
        const when = awayLabel(event, now);
        return (
          <Pressable
            key={event.id}
            accessibilityRole="button"
            accessibilityLabel={`${kind}, ${event.title}, ${when}`}
            onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
            style={({ pressed }) => [
              styles.awayRow,
              index > 0 && { borderTopWidth: 1, borderTopColor: theme.backgroundSelected },
              pressed && { backgroundColor: theme.backgroundSelected },
            ]}
          >
            <Icon name={event.tour ? 'map' : 'sun'} size={18} color={event.color} />
            <View style={styles.rowText}>
              <ThemedText type="smallBold" numberOfLines={1}>
                {event.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                {when}
              </ThemedText>
            </View>
            <Icon name="chevron-right" size={18} color={theme.textSecondary} />
          </Pressable>
        );
      })}
    </Card>
  );
}

/** One event in a list on Today: its colour, title, when and where. Opens the event. */
function EventRow({
  event,
  when,
  divider,
}: {
  event: CalendarEvent;
  when: string;
  divider: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${formatShortDay(event.start)}, ${formatEventTime(event)}${
        event.location ? `, ${event.location}` : ''
      }`}
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
      style={({ pressed }) => [
        styles.eventRow,
        divider && {
          borderTopWidth: 1,
          borderTopColor: theme.backgroundSelected,
        },
        pressed && { backgroundColor: theme.backgroundSelected },
      ]}
    >
      <View style={[styles.eventBar, { backgroundColor: event.color }]} />
      <View style={styles.rowText}>
        <ThemedText type="smallBold" numberOfLines={2}>
          {event.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {event.location ? `${when} · ${event.location}` : when}
        </ThemedText>
      </View>
      <Icon name="chevron-right" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

/** The few events after the next one, each opening its event. */
export function LaterEvents({
  title,
  events,
  now,
  onOpenCalendar,
}: {
  title: string;
  events: CalendarEvent[];
  now: Date;
  onOpenCalendar: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onOpenCalendar}>
          <ThemedText type="small" style={{ color: theme.tint }}>
            Full calendar
          </ThemedText>
        </Pressable>
      </View>
      {events.length > 0 ? (
        <Card style={styles.list}>
          {events.map((event, index) => (
            <EventRow key={event.id} event={event} when={laterLabel(event, now)} divider={index > 0} />
          ))}
        </Card>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Nothing else on the calendar yet.
        </ThemedText>
      )}
    </View>
  );
}

/**
 * What the club needs from the member, then their own tasks. Red warnings
 * (overdue, missing checks) come first, then amber ones. With nothing left it
 * says so, once: that is the moment to put the phone down.
 */
export function NeedsYou({
  todos,
  personalTasks = [],
  onToggleTask,
  dailyActions = [],
  onToggleAction,
  onSkipAction,
  onCheckIn,
  otherWork = false,
  now,
}: {
  todos: Todo[];
  personalTasks?: PersonalTask[];
  onToggleTask?: (task: PersonalTask, done: boolean) => void;
  /** All the member's daily actions; only those still to do today are listed. */
  dailyActions?: DailyAction[];
  onToggleAction?: (action: DailyAction, done: boolean) => void;
  /** Takes an action off today's list without doing it, or puts it back. */
  onSkipAction?: (action: DailyAction, skipped: boolean) => void;
  /** Opens the daily check-in over Today, in place of its own page. */
  onCheckIn?: () => void;
  /** Something else on Today is waiting (the safeguarding panel), so an empty list isn't "set for today". */
  otherWork?: boolean;
  now: Date;
}) {
  const theme = useTheme();
  // What was just ticked off or taken off the list, so a mistaken tap can be undone.
  const [ticked, setTicked] = useState<PersonalTask | null>(null);
  const [changedActionId, setChangedActionId] = useState<string | null>(null);
  const due = dueActions(dailyActions);
  const count = todos.length + personalTasks.length + due.length;
  const groups = needsYouGroups(todos, personalTasks, now, due);
  const changedAction = dailyActions.find(
    (a) => a.id === changedActionId && (a.done_today || a.skipped_today),
  );

  function toggle(task: PersonalTask, done: boolean) {
    setTicked(done ? task : null);
    setChangedActionId(null);
    onToggleTask?.(task, done);
  }

  function toggleAction(action: DailyAction, done: boolean) {
    setTicked(null);
    setChangedActionId(done ? action.id : null);
    onToggleAction?.(action, done);
  }

  function skipAction(action: DailyAction, skipped: boolean) {
    setTicked(null);
    setChangedActionId(skipped ? action.id : null);
    onSkipAction?.(action, skipped);
  }

  function clearUndo() {
    setTicked(null);
    setChangedActionId(null);
  }

  return (
    <View style={styles.section} testID="needs-you">
      {count > 0 ? (
        <View style={styles.needsHeader}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Needs you
          </ThemedText>
          <CountBadge count={count} />
        </View>
      ) : null}
      {count === 0 && !otherWork ? <AllDone /> : null}
      {groups.map((group) =>
        group.entries.length === 0 ? null : (
          <View key={group.title ?? 'all'} style={styles.group}>
            {group.title ? (
              <ThemedText type="small" themeColor="textSecondary">
                {group.title}
              </ThemedText>
            ) : null}
            <Card style={styles.list}>
              {group.entries.map((entry, index) =>
                entry.kind === 'daily' ? (
                  <DailyActionRow
                    key={entry.action.id}
                    action={entry.action}
                    onToggle={toggleAction}
                    onSkip={skipAction}
                    divider={index > 0}
                  />
                ) : entry.kind === 'task' ? (
                  <TaskRow
                    key={entry.task.id}
                    task={entry.task}
                    onToggle={toggle}
                    divider={index > 0}
                  />
                ) : (
                  <TodoRow
                    key={entry.todo.key}
                    todo={entry.todo}
                    divider={index > 0}
                    onPress={
                      entry.todo.key === CHECK_IN_TODO && onCheckIn ? onCheckIn : undefined
                    }
                  />
                ),
              )}
            </Card>
          </View>
        ),
      )}
      {ticked && !personalTasks.some((t) => t.id === ticked.id) ? (
        <UndoBar
          key={ticked.id}
          text={`Ticked off ${ticked.title}`}
          onUndo={() => toggle(ticked, false)}
          onLeft={clearUndo}
        />
      ) : null}
      {changedAction ? (
        <UndoBar
          key={changedAction.id}
          text={
            changedAction.done_today
              ? `Ticked off ${changedAction.title}`
              : `Won’t do ${changedAction.title}`
          }
          note={changedAction.done_today ? streakLabel(changedAction.streak) : undefined}
          onUndo={() =>
            changedAction.done_today
              ? toggleAction(changedAction, false)
              : skipAction(changedAction, false)
          }
          onLeft={clearUndo}
        />
      ) : null}
      <View style={styles.taskLinks}>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.push('/tasks/new')}
          style={styles.taskLink}>
          <Icon name="plus" size={16} color={theme.tint} />
          <ThemedText type="smallBold" style={{ color: theme.tint }}>
            Add a task
          </ThemedText>
        </Pressable>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push('/tasks')}>
          <ThemedText type="small" style={{ color: theme.tint }}>
            Your tasks
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * What was just ticked off or taken off the list, so a mistaken tap can be
 * undone. It goes after 30 seconds. Its space stays until the member leaves
 * Today, so nothing under it moves on a timer (UI-12, no snatching).
 */
function UndoBar({
  text,
  note,
  onUndo,
  onLeft,
}: {
  text: string;
  note?: string;
  onUndo: () => void;
  /** The member left Today after it had gone, so its space can go too. */
  onLeft: () => void;
}) {
  const theme = useTheme();
  const [height, setHeight] = useState(0);
  const [gone, setGone] = useState(false);
  const leave = useRef<(() => void) | null>(null);
  useEffect(() => {
    leave.current = gone ? onLeft : null;
  });
  useEffect(() => {
    const timer = setTimeout(() => setGone(true), UNDO_MS);
    return () => clearTimeout(timer);
  }, []);
  useFocusEffect(useCallback(() => () => leave.current?.(), []));

  if (gone) return <View testID="undo-space" style={{ height }} />;
  return (
    <View
      testID="undo-bar"
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      style={[styles.undo, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.grow} numberOfLines={1}>
        {text}
      </ThemedText>
      {note ? <ThemedText type="smallBold">{note}</ThemedText> : null}
      <Pressable accessibilityRole="button" hitSlop={8} onPress={onUndo}>
        <ThemedText type="smallBold" style={{ color: theme.tint }}>
          Undo
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** One of the club's jobs for the member: its warning, what it is, and where it's done. */
function TodoRow({
  todo,
  divider,
  onPress,
}: {
  todo: Todo;
  /** A line above it, when it isn't the first in its list. */
  divider: boolean;
  /** In place of opening the to-do's screen. */
  onPress?: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens it so you can tick it off"
      onPress={onPress ?? (() => router.push(todo.href))}
      style={({ pressed }) => [
        styles.todoRow,
        divider && { borderTopWidth: 1, borderTopColor: theme.backgroundSelected },
        pressed && { backgroundColor: theme.backgroundSelected },
      ]}>
      <AlertEdge alert={todo.alert} />
      <IconSquare name={todoIcon(todo.href)} />
      <View style={styles.rowText}>
        <View style={styles.titleRow}>
          <AlertIcon alert={todo.alert} />
          <ThemedText type="smallBold" style={styles.shrink}>
            {todo.title}
          </ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {todo.detail}
        </ThemedText>
        {/* Under the words, so a long title keeps the row's width. */}
        {todo.alert ? (
          <View style={styles.alertBadge}>
            <AlertBadge alert={todo.alert} />
          </View>
        ) : null}
      </View>
      <Icon name="chevron-right" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

/**
 * Safeguarding, before anything else on Today, for the people the concerns
 * register is open to (admins, the safeguarding posts and anyone acting in
 * one, and someone a concern was escalated to): the register's three counts,
 * then each piece of safeguarding work that is waiting, most pressing first.
 * Counts and references only, so nothing a concern says shows at a glance.
 */
export function SafeguardingPanel({
  todos,
  counts,
  opensRegister = true,
}: {
  /** The safeguarding to-dos, most pressing first (splitSafeguarding). */
  todos: Todo[];
  /** The register's counts, for someone it is open to. */
  counts: ConcernCounts | null;
  /**
   * Whether the heading opens the concerns register. Not for someone with
   * only wellbeing flags to look at (a physio, head coach, manager or
   * committee member the club sends them to), who can't open it.
   */
  opensRegister?: boolean;
}) {
  const theme = useTheme();
  const heading = (
    <>
      <View style={styles.panelTitle}>
        <Icon name="shield" size={18} color={theme.text} />
        <ThemedText type="smallBold" style={styles.grow}>
          Safeguarding
        </ThemedText>
        {opensRegister ? (
          <>
            <ThemedText type="small" themeColor="textSecondary">
              Concerns register
            </ThemedText>
            <Icon name="chevron-right" size={18} color={theme.textSecondary} />
          </>
        ) : null}
      </View>
      {counts ? <ConcernLights counts={counts} /> : null}
      {todos.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" testID="safeguarding-quiet">
          Nothing is waiting on you.
        </ThemedText>
      ) : null}
    </>
  );
  return (
    <View style={styles.section} testID="safeguarding-panel">
      <Card style={styles.list}>
        {opensRegister ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              counts
                ? `Safeguarding. ${concernLightsLabel(counts)}. Opens the concerns register`
                : 'Safeguarding. Opens the concerns register'
            }
            onPress={() => router.push('/concerns')}
            style={({ pressed }) => [
              styles.panelHead,
              pressed && { backgroundColor: theme.backgroundSelected },
            ]}>
            {heading}
          </Pressable>
        ) : (
          <View style={styles.panelHead} accessibilityRole="header">
            {heading}
          </View>
        )}
        {todos.map((todo) => (
          <TodoRow key={todo.key} todo={todo} divider />
        ))}
      </Card>
    </View>
  );
}

/** The to-do that the check-in sheet answers (src/lib/todos.ts). */
export const CHECK_IN_TODO = 'check-in';

/** How long "Check-in saved for today" stays on Today, with Change beside it. */
export const CHECK_IN_SAVED_MS = 10_000;

/**
 * Said for a few seconds once the check-in sheet has saved, with the way to
 * correct a mistaken tap. A check-in is never removed, only changed.
 */
export function CheckInSaved({ onChange }: { onChange: () => void }) {
  const theme = useTheme();
  return (
    <View
      testID="check-in-saved"
      accessibilityLiveRegion="polite"
      style={[styles.undo, { backgroundColor: theme.backgroundElement }]}>
      <Icon name="check" size={16} color={theme.positive} />
      <ThemedText type="small" themeColor="textSecondary" style={styles.grow} numberOfLines={1}>
        Check-in saved for today
      </ThemedText>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={onChange}>
        <ThemedText type="smallBold" style={{ color: theme.tint }}>
          Change
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** Nothing left to do: a tick, a sentence, and nothing asking for more. */
function AllDone() {
  return (
    <Card style={styles.done} testID="all-done">
      <View style={[styles.ring, { borderColor: StatusColours.good }]}>
        <Icon name="check" size={24} color={StatusColours.good} />
      </View>
      <View style={styles.rowText}>
        <ThemedText style={styles.doneTitle} accessibilityRole="header">
          You’re set for today
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Nothing needs you right now.
        </ThemedText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: TODAY_LOGO_SIZE,
    height: TODAY_LOGO_SIZE,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  greetingBlock: {
    flex: 1,
    gap: Spacing.half,
  },
  greeting: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 26,
    lineHeight: 32,
  },
  eyebrow: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  nextUp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  nextUpWithActions: {
    gap: Spacing.two,
  },
  nextUpActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  nextUpAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    // Tall enough for a thumb.
    minHeight: 44,
    borderRadius: 999,
  },
  nextUpText: {
    flex: 1,
    gap: Spacing.half,
    minWidth: 0,
  },
  time: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 34,
    lineHeight: 40,
  },
  nextUpTitle: {
    fontFamily: BrandFonts.bold,
    fontSize: 16,
    lineHeight: 22,
  },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  section: {
    gap: Spacing.two,
  },
  group: {
    gap: Spacing.one,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  needsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  list: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: 12,
    paddingRight: Spacing.three,
    paddingLeft: Spacing.three,
  },
  awayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  eventBar: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: 2,
  },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  rowText: {
    flex: 1,
    gap: Spacing.half,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  shrink: {
    flexShrink: 1,
  },
  alertBadge: {
    alignSelf: 'flex-start',
    marginTop: Spacing.one,
  },
  grow: {
    flex: 1,
  },
  panelHead: {
    gap: Spacing.two,
    padding: Spacing.three,
  },
  panelTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 12,
  },
  taskLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.one,
    paddingTop: Spacing.one,
  },
  taskLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.four,
  },
  ring: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 18,
    lineHeight: 24,
  },
});
