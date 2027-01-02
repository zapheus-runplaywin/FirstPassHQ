import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { AlertBadge, AlertEdge, AlertIcon } from '@/components/todo-alert';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { taskDetail, type PersonalTask } from '@/lib/personal-tasks';
import { dueAlert, type TodoAlert } from '@/lib/todos';

/**
 * One of the member's own tasks: the circle ticks it off (or puts it back),
 * the rest of the row opens it to edit.
 */
export function TaskRow({
  task,
  onToggle,
  divider,
}: {
  task: PersonalTask;
  onToggle: (task: PersonalTask, done: boolean) => void;
  divider: boolean;
}) {
  const done = !!task.done_at;
  return (
    <OwnRow
      title={task.title}
      detail={taskDetail(task)}
      done={done}
      struck={done}
      // Ticked-off tasks aren't late, however long ago they were due.
      alert={done ? null : dueAlert(task.due_on)}
      hint="Opens it so you can change it or mark it done"
      onToggle={() => onToggle(task, !done)}
      onOpen={() => router.push({ pathname: '/tasks/[id]', params: { id: task.id } })}
      divider={divider}
    />
  );
}

/** A row with a circle to tick off, for the member's own tasks and daily actions. */
export function OwnRow({
  title,
  detail,
  done,
  struck = false,
  alert = null,
  hint,
  onToggle,
  side,
  onOpen,
  divider,
}: {
  title: string;
  detail: string;
  done: boolean;
  /** Crosses the title out, for something finished with. */
  struck?: boolean;
  alert?: TodoAlert | null;
  hint: string;
  /** Left out when there is nothing to tick now; the circle's space stays. */
  onToggle?: () => void;
  /** A second choice, as words at the end of the row, such as Won't do. */
  side?: { text: string; label: string; onPress: () => void };
  onOpen: () => void;
  divider: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.row,
        divider && {
          borderTopWidth: 1,
          borderTopColor: theme.backgroundSelected,
        },
      ]}>
      <AlertEdge alert={alert} />
      {onToggle ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          accessibilityLabel={done ? `Put back ${title}` : `Tick off ${title}`}
          hitSlop={12}
          onPress={onToggle}
          style={styles.tick}>
          <View
            style={[
              styles.circle,
              { borderColor: theme.accent },
              done && { backgroundColor: theme.accent },
            ]}>
            {done ? (
              <ThemedText type="smallBold" style={[styles.check, { color: theme.onAccent }]}>
                ✓
              </ThemedText>
            ) : null}
          </View>
        </Pressable>
      ) : (
        <View style={styles.tick}>
          <View style={[styles.circle, styles.none]} />
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityHint={hint}
        onPress={onOpen}
        style={({ pressed }) => [styles.body, pressed && { opacity: 0.6 }]}>
        <View style={styles.text}>
          <View style={styles.titleRow}>
            <AlertIcon alert={alert} />
            <ThemedText
              type="smallBold"
              style={[styles.title, struck && { textDecorationLine: 'line-through' }]}>
              {title}
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {detail}
          </ThemedText>
        </View>
        <AlertBadge alert={alert} />
        {side ? null : <Icon name="chevron-right" size={18} color={theme.textSecondary} />}
      </Pressable>
      {side ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={side.label}
          onPress={side.onPress}
          style={({ pressed }) => [styles.side, pressed && { opacity: 0.6 }]}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {side.text}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tick: {
    paddingLeft: Spacing.three,
    paddingVertical: Spacing.three,
  },
  circle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  none: {
    borderColor: 'transparent',
  },
  check: {
    fontSize: 11,
    lineHeight: 14,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  side: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  text: {
    flex: 1,
    gap: Spacing.half,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flexShrink: 1,
  },
});
