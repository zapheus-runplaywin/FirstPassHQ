import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, TextField } from '@/components/ui';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatTime, parseTime } from '@/lib/clock';

/** A clock time such as "18:30" as a Date on any day, for the phone's picker. */
function asDate(time: string) {
  const [h, m] = time.split(':').map(Number);
  return new Date(2026, 0, 1, h, m, 0, 0);
}

/** The clock time the picker chose, such as "18:30". */
function timeOf(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Whether this platform has the phone's own time picker (the web doesn't). */
export const hasTimePicker = () => Platform.OS === 'ios' || Platform.OS === 'android';

/**
 * A time field that opens the phone's own time picker (Matt, 4 December
 * 2026: "Is this the best way to enter the time?"). Blank until a time is
 * chosen. On Android the system clock dialog opens; on iPhone the screen
 * shows the wheels (TimeWheels) full width under the row of fields, with
 * Done. The web keeps a field to type in.
 *
 * The value stays text, such as "6:00 pm", so the form reads it the same way
 * whichever was used.
 */
export function TimeField({
  label,
  value,
  onChange,
  startAt,
  open = false,
  onToggle,
}: {
  label: string;
  /** What the form holds: "6:00 pm", or blank. */
  value: string;
  onChange: (text: string) => void;
  /** The time the picker opens on while the field is blank, such as "18:00". */
  startAt: string;
  /** iPhone: whether this field's wheels are showing. */
  open?: boolean;
  /** iPhone: show or hide this field's wheels. */
  onToggle?: () => void;
}) {
  const theme = useTheme();

  if (!hasTimePicker()) {
    return <TextField label={label} value={value} autoCapitalize="none" onChangeText={onChange} />;
  }

  const chosen = value.trim() ? parseTime(value) : null;
  const shown = chosen ? formatTime(chosen) : '';

  const press = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: asDate(chosen ?? startAt),
        mode: 'time',
        is24Hour: false,
        onValueChange: (_event, date) => onChange(formatTime(timeOf(date))),
      });
      return;
    }
    // The wheels show a time straight away, so a blank field takes it.
    if (!chosen && !open) onChange(formatTime(startAt));
    onToggle?.();
  };

  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: shown || 'Not chosen' }}
        accessibilityHint="Opens the time picker"
        accessibilityState={{ expanded: open }}
        onPress={press}
        style={[
          styles.input,
          { backgroundColor: theme.background, borderColor: theme.outline },
          open && { borderColor: theme.accent, borderWidth: 2 },
        ]}>
        <ThemedText style={styles.value}>{shown}</ThemedText>
      </Pressable>
    </View>
  );
}

/** iPhone: the time wheels for the field being chosen, with Done. */
export function TimeWheels({
  label,
  value,
  startAt,
  onChange,
  onDone,
}: {
  /** The field's label, such as "Starts". */
  label: string;
  value: string;
  startAt: string;
  onChange: (text: string) => void;
  onDone: () => void;
}) {
  const theme = useTheme();
  if (Platform.OS !== 'ios') return null;
  const chosen = value.trim() ? parseTime(value) : null;
  return (
    <View style={styles.wheels}>
      <DateTimePicker
        testID={`${label} picker`}
        value={asDate(chosen ?? startAt)}
        mode="time"
        display="spinner"
        minuteInterval={5}
        themeVariant="dark"
        textColor={theme.text}
        accentColor={theme.accent}
        onValueChange={(_event, date) => onChange(formatTime(timeOf(date)))}
      />
      <Button title="Done" variant="secondary" onPress={onDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.two,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    justifyContent: 'center',
  },
  value: {
    fontFamily: BrandFonts.regular,
    fontSize: 16,
  },
  wheels: {
    gap: Spacing.two,
  },
});
