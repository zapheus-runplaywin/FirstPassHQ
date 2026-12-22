import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { MonthGrid } from '@/components/month-grid';
import { ThemedText } from '@/components/themed-text';
import { ChipGroup } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { clubToday } from '@/lib/club-time';
import { addDays, dayKey } from '@/lib/format';
import { formatDateString, parseDateString, toDateString } from '@/lib/injuries';

const NO_DAYS = new Map<string, string[]>();

/** Such as "Today, Tue 22 Dec 2026" or "Fri 8 Jan 2027". */
export function dateFieldText(value: string, today: string = clubToday()) {
  const day = formatDateString(value).replace(/^([^\s,]+),/, '$1');
  return value === today ? `Today, ${day}` : day;
}

type DateFieldProps = {
  label: string;
  /** A "2026-10-07" style date, or null when no day is chosen. */
  value: string | null;
  /** Choices offered above the calendar, counted in days from the club's today. */
  quickPicks?: { label: string; days: number }[];
  /** The first day that can be chosen ("2026-10-07"). */
  earliest?: string;
  /** The last day that can be chosen ("2026-10-07"). */
  latest?: string;
  /** What the field says while no day is chosen. */
  emptyLabel?: string;
  /** Colours of what's already on, by dayKey, shown as dots under the days. */
  eventDays?: Map<string, string[]>;
  testID?: string;
} & (
  | {
      /** The link that leaves the date out, such as "Not sure yet". */
      clearLabel: string;
      onChange: (value: string | null) => void;
    }
  | { clearLabel?: undefined; onChange: (value: string) => void }
);

/**
 * The one way to choose a date (docs/specs/app-design.md, UI-19): the field
 * says the day, and a tap opens the quick choices and a month calendar under
 * it. Choosing a day closes them again.
 */
export function DateField(props: DateFieldProps) {
  const {
    label,
    value,
    quickPicks = [],
    earliest,
    latest,
    emptyLabel = 'Choose a day',
    eventDays = NO_DAYS,
    testID,
  } = props;
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date());
  const today = clubToday();
  const shown = value ? dateFieldText(value, today) : emptyLabel;

  const picks = quickPicks
    .map((pick) => ({
      value: toDateString(addDays(parseDateString(today), pick.days)),
      label: pick.label,
    }))
    .filter((pick) => (!earliest || pick.value >= earliest) && (!latest || pick.value <= latest));

  function toggle() {
    if (!open) {
      Keyboard.dismiss();
      setMonth(parseDateString(value ?? startDay(today, earliest, latest)));
    }
    setOpen(!open);
  }

  function choose(day: string) {
    props.onChange(day);
    setOpen(false);
  }

  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: shown }}
        accessibilityHint={open ? 'Closes the calendar' : 'Opens a calendar'}
        accessibilityState={{ expanded: open }}
        onPress={toggle}
        style={[
          styles.input,
          { backgroundColor: theme.background, borderColor: theme.outline },
          open && { borderColor: theme.accent, borderWidth: 2 },
        ]}>
        <ThemedText
          themeColor={value ? undefined : 'textSecondary'}
          style={styles.value}
          testID={testID}>
          {shown}
        </ThemedText>
        <Icon name="calendar" size={20} color={theme.textSecondary} />
      </Pressable>
      {open ? (
        <>
          {picks.length > 0 ? (
            <View testID="date-choices">
              <ChipGroup options={picks} selected={value ? [value] : []} onToggle={choose} />
            </View>
          ) : null}
          <View style={[styles.calendar, { borderColor: theme.outline }]}>
            <MonthGrid
              month={month}
              eventDays={eventDays}
              selectedDay={value ? dayKey(parseDateString(value)) : null}
              onSelect={(date) => choose(toDateString(date))}
              onChangeMonth={setMonth}
              earliest={earliest ? parseDateString(earliest) : undefined}
              latest={latest ? addDays(parseDateString(latest), 1) : undefined}
            />
          </View>
          {props.clearLabel && value ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                props.onChange(null);
                setOpen(false);
              }}
              style={styles.clear}>
              <ThemedText type="smallBold" themeColor="tint">
                {props.clearLabel}
              </ThemedText>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

/** The day whose month opens first while no day is chosen: today, or the nearest day allowed. */
function startDay(today: string, earliest?: string, latest?: string) {
  if (earliest && today < earliest) return earliest;
  if (latest && today > latest) return latest;
  return today;
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.two,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  value: {
    flex: 1,
    minWidth: 0,
  },
  calendar: {
    borderWidth: 1,
    borderRadius: 12,
    padding: Spacing.two,
    // On a tablet the days stay a thumb's size, not a palm's.
    width: '100%',
    maxWidth: 440,
  },
  clear: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
});
