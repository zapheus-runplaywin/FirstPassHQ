import { Pressable, StyleSheet, View } from "react-native";

import { Icon, type IconName } from "@/components/icon";
import { ThemedText } from "@/components/themed-text";
import { CalendarColors, calendarColorKeys } from "@/constants/calendar-colors";
import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import {
  GROUP_ICON_CHOICES,
  groupCircle,
  SOLID,
  withColour,
  withIcon,
  type GroupLook,
} from "@/lib/chat-group-icons";

/**
 * An admin's chooser for a group's circle: the default group icon, a solid
 * circle or one of the set icons, and no colour or one of the calendar
 * colours. Each tap saves.
 */
export function LookChooser({
  look,
  onChange,
}: {
  look: GroupLook;
  onChange: (next: GroupLook) => void;
}) {
  const theme = useTheme();
  const hex = groupCircle({ icon: null, colour: look.colour }).hex;
  const icons: { key: string | null; label: string; icon?: IconName }[] = [
    { key: null, label: "Group", icon: "users" },
    { key: SOLID, label: "Solid circle" },
    ...GROUP_ICON_CHOICES.map((c) => ({
      key: c.key as string,
      label: c.label,
      icon: c.key as IconName,
    })),
  ];
  const ring = (chosen: boolean) => ({
    borderColor: chosen ? theme.text : "transparent",
  });
  return (
    <View style={styles.chooser}>
      <ThemedText type="small" themeColor="textSecondary">
        Icon
      </ThemedText>
      <View style={styles.choices}>
        {icons.map((c) => {
          const chosen = look.icon === c.key;
          return (
            <Pressable
              key={c.key ?? "group"}
              accessibilityRole="button"
              accessibilityLabel={`Icon: ${c.label}`}
              accessibilityState={{ selected: chosen }}
              hitSlop={3}
              onPress={() => onChange(withIcon(look, c.key))}
              style={[
                styles.choice,
                ring(chosen),
                { backgroundColor: theme.background },
              ]}
            >
              {c.icon ? (
                <Icon name={c.icon} size={17} color={hex ?? theme.text} />
              ) : (
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: hex ?? theme.textSecondary },
                  ]}
                />
              )}
            </Pressable>
          );
        })}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Colour
      </ThemedText>
      <View style={styles.choices}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Colour: None"
          accessibilityState={{ selected: !look.colour }}
          hitSlop={3}
          onPress={() => onChange(withColour(look, null))}
          style={[
            styles.choice,
            ring(!look.colour),
            { backgroundColor: theme.background },
          ]}
        >
          <Icon name="slash" size={18} color={theme.textSecondary} />
        </Pressable>
        {calendarColorKeys.map((key) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`Colour: ${CalendarColors[key].label}`}
            accessibilityState={{ selected: look.colour === key }}
            hitSlop={3}
            onPress={() => onChange(withColour(look, key))}
            style={[
              styles.choice,
              ring(look.colour === key),
              { backgroundColor: theme.background },
            ]}
          >
            <View
              style={[styles.dot, { backgroundColor: CalendarColors[key].hex }]}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chooser: {
    gap: Spacing.one,
  },
  choices: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  choice: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
});
