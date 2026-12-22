import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatTime } from '@/lib/clock';
import {
  dayState,
  dayStateLabel,
  shortDay,
  type DayAction,
  type TourTask,
  type TourTaskDay,
} from '@/lib/tours';

/**
 * One day of a tour task as a row of a RowGroup (docs/specs/tours.md,
 * TOUR-14): its name, time, who has it and where it's up to. The person who
 * has it ticks it to accept, and a tap on the row opens Done and Can't do it.
 * A manager's tap on anyone else's row opens the page to give it out.
 */
export function TourJobRow({
  task,
  row,
  own,
  who,
  busy,
  onAct,
  onManage,
}: {
  task: TourTask;
  row: TourTaskDay;
  /** The signed-in member has it, so they act on it. */
  own: boolean;
  /** Who has it, or null for nobody yet. */
  who: string | null;
  /** The action being saved, as "<day id>-<action>". */
  busy: string | null;
  onAct: (action: DayAction) => void;
  /** Opens the manager's page for this day. Left out for everyone else. */
  onManage?: () => void;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const state = dayState(row);
  const line = [
    formatTime(task.at_time) || 'Any time',
    state === 'skipped' ? null : who,
    // A tick to tap says it isn't accepted yet, and "Nobody yet" is who has it.
    state === 'handed_back' ? null : dayStateLabel(row),
  ]
    .filter(Boolean)
    .join(' · ');
  const words = (
    <View style={styles.words}>
      <ThemedText type="cardTitle">{task.title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {line}
      </ThemedText>
      {state === 'handed_back' ? <StatusLine text={dayStateLabel(row)} tone="attention" /> : null}
    </View>
  );
  const press = own ? () => setOpen(!open) : onManage;
  const saving = (action: DayAction) => busy === `${row.id}-${action}`;

  return (
    <View>
      <View style={styles.row}>
        {press ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${task.title}, ${shortDay(row.day)}, ${line}${state === 'handed_back' ? `, ${dayStateLabel(row)}` : ''}`}
            {...(own ? { accessibilityState: { expanded: open } } : {})}
            onPress={press}
            style={({ pressed }) => [styles.press, pressed && styles.pressed]}>
            {words}
            <Icon
              name={!own ? 'chevron-right' : open ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={theme.textSecondary}
            />
          </Pressable>
        ) : (
          <View style={styles.press}>{words}</View>
        )}
        {own && state === 'waiting' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Accept ${task.title}, ${shortDay(row.day)}`}
            accessibilityState={{ busy: saving('accept'), disabled: busy !== null }}
            disabled={busy !== null}
            onPress={() => onAct('accept')}
            style={({ pressed }) => [
              styles.tick,
              { borderColor: theme.textSecondary, opacity: pressed || saving('accept') ? 0.5 : 1 },
            ]}>
            <Icon name="check" size={22} color={theme.textSecondary} />
          </Pressable>
        ) : own ? (
          // Accepted or done: a mark, not a button. The row says so in words.
          <View
            style={[styles.tick, { borderColor: theme.positive, backgroundColor: theme.positive }]}>
            <Icon name="check" size={22} color={theme.background} />
          </View>
        ) : null}
      </View>
      {own && open ? (
        <View style={styles.actions}>
          {state === 'waiting' ? (
            <Button title="Accept" onPress={() => onAct('accept')} busy={saving('accept')} />
          ) : null}
          {state === 'accepted' ? (
            <Button title="Done" onPress={() => onAct('done')} busy={saving('done')} />
          ) : null}
          {state === 'done' ? (
            <Button
              title="Not done after all"
              variant="secondary"
              onPress={() => onAct('undone')}
              busy={saving('undone')}
            />
          ) : (
            <Button
              title="Can’t do it"
              variant="secondary"
              onPress={() => onAct('hand_back')}
              busy={saving('hand_back')}
            />
          )}
          {onManage ? (
            <Button title="Change this day" variant="secondary" onPress={onManage} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: Spacing.three },
  press: {
    flex: 1,
    minWidth: 0,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
  },
  pressed: { opacity: 0.6 },
  words: { flex: 1, minWidth: 0, gap: Spacing.half },
  tick: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
});
