import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardGrid, useInCardGrid } from '@/components/columns';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, readableOn, Spacing } from '@/constants/theme';
import { useWideLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import { presentLabel, unmarkedCount } from '@/lib/attendance';
import { withNoAppLabel } from '@/lib/no-app-child';
import { supabase } from '@/lib/supabase';
import type { AttendanceMark } from '@/lib/types';

const ABSENT = '#FF8A8A';

/** Which of these members never sign in (a parent runs their record), so the register says so. */
function useNoAppIds(ids: string[]) {
  const [noApp, setNoApp] = useState<Set<string>>(new Set());
  const key = [...ids].sort().join(',');
  useEffect(() => {
    if (!key) return;
    let current = true;
    supabase
      .from('profiles')
      .select('id')
      .eq('no_sign_in', true)
      .in('id', key.split(','))
      .then(({ data }) => {
        if (current) setNoApp(new Set(((data as { id: string }[] | null) ?? []).map((r) => r.id)));
      });
    return () => {
      current = false;
    };
  }, [key]);
  return noApp;
}

/**
 * Each athlete with a tick (present) and a cross (absent). Read-only when
 * `onChange` is left out. `away` notes athletes reported away that day, by
 * profile id. `ownId` is the person taking the register: if they are on it as
 * an athlete, their own line has no marks, because someone else marks them
 * (ACC-19).
 */
export function AttendanceRegister({
  register,
  onChange,
  away = {},
  ownId,
}: {
  register: AttendanceMark[];
  onChange?: (profileId: string, present: boolean) => void;
  away?: Record<string, string>;
  ownId?: string | null;
}) {
  const theme = useTheme();
  const wide = useWideLayout();
  const noApp = useNoAppIds(register.map((m) => m.profile_id));
  const marked = register.filter((m) => m.present !== null);
  const present = marked.filter((m) => m.present).length;
  // While marking, what's left is what this person can still mark.
  const left = onChange ? unmarkedCount(register, ownId) : register.length - marked.length;

  const rows = register.map((mark, index) => {
    const name = mark.full_name ?? 'Unnamed athlete';
    return (
      <RegisterRow key={mark.profile_id} line={!wide && index > 0}>
        <View style={styles.name}>
          <ThemedText numberOfLines={1}>
            {withNoAppLabel(name, noApp.has(mark.profile_id))}
          </ThemedText>
          {away[mark.profile_id] ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
              {away[mark.profile_id]}
            </ThemedText>
          ) : null}
          {onChange && mark.profile_id === ownId ? (
            <ThemedText type="small" themeColor="textSecondary">
              Someone else marks you
            </ThemedText>
          ) : null}
        </View>
        {onChange && mark.profile_id !== ownId ? (
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={name}
            style={[styles.marks, { borderColor: theme.outline }]}>
            <Mark
              label={`${name}: Present`}
              icon="check"
              selected={mark.present === true}
              colour={theme.positive}
              onPress={() => onChange(mark.profile_id, true)}
            />
            <View style={[styles.divider, { backgroundColor: theme.outline }]} />
            <Mark
              label={`${name}: Absent`}
              icon="x"
              selected={mark.present === false}
              colour={ABSENT}
              onPress={() => onChange(mark.profile_id, false)}
            />
          </View>
        ) : (
          <ThemedText
            type="small"
            style={{
              color:
                mark.present === null
                  ? theme.textSecondary
                  : mark.present
                    ? theme.positive
                    : ABSENT,
            }}>
            {mark.present === null ? 'Not marked' : mark.present ? 'Present' : 'Absent'}
          </ThemedText>
        )}
      </RegisterRow>
    );
  });

  return (
    <View style={styles.list}>
      <View style={styles.count}>
        <ThemedText accessibilityRole="header" style={styles.present}>
          {presentLabel(present, register.length)}
        </ThemedText>
        {left > 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            {`${left} ${onChange ? 'to mark' : 'not marked'}`}
          </ThemedText>
        ) : null}
      </View>
      {register.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          There are no athletes in this squad or team yet.
        </ThemedText>
      ) : wide ? (
        // Two or three athletes a row on a tablet, so a whole squad fits on one screen.
        <CardGrid>{rows}</CardGrid>
      ) : (
        <View style={[styles.panel, { backgroundColor: theme.backgroundElement }]}>{rows}</View>
      )}
    </View>
  );
}

/** One athlete's line: a card of its own on a tablet, as tall as the others in its row. */
function RegisterRow({ children, line }: { children: ReactNode; line: boolean }) {
  const theme = useTheme();
  const inGrid = useInCardGrid();
  return (
    <View
      style={[
        styles.row,
        inGrid && [styles.panel, styles.fill, { backgroundColor: theme.backgroundElement }],
        line && { borderTopWidth: 1, borderTopColor: theme.backgroundSelected },
      ]}>
      {children}
    </View>
  );
}

/** Half of an athlete's tick and cross. What is chosen is filled, and said to a screen reader. */
function Mark({
  label,
  icon,
  selected,
  colour,
  onPress,
}: {
  label: string;
  icon: 'check' | 'x';
  selected: boolean;
  colour: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.mark,
        {
          backgroundColor: selected
            ? colour
            : pressed
              ? theme.backgroundSelected
              : theme.background,
        },
      ]}>
      <Icon name={icon} size={20} color={selected ? readableOn(colour) : theme.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
  },
  count: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  present: {
    fontFamily: BrandFonts.bold,
    fontSize: 20,
    lineHeight: 26,
  },
  panel: {
    borderRadius: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingLeft: Spacing.three,
    paddingRight: 12,
    paddingVertical: Spacing.two,
    minHeight: 64,
  },
  fill: {
    flexGrow: 1,
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  marks: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  divider: {
    width: 1,
  },
  // At least 44 each way, for a thumb at the side of the court.
  mark: {
    width: 54,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
