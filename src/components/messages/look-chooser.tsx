import { Pressable, StyleSheet, View } from "react-native";

import { Icon, type IconName } from "@/components/icon";
import { SettingSwitch } from "@/components/setting-switch";
import { ThemedText } from "@/components/themed-text";
import { CalendarColors, calendarColorKeys } from "@/constants/calendar-colors";
import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import {
  GROUP_ICON_CHOICES,
  groupCircle,
  isInverted,
  withColour,
  withIcon,
  withInverted,
  type GroupLook,
} from "@/lib/chat-group-icons";

/**
 * An admin's chooser for a group's circle: the default group icon or one of
 * the set icons, no colour or one of the calendar colours, and Invert colours
 * (the circle filled with the colour, the icon cut out of it). Each tap
 * saves. The icons show as the circle will look, with heavier lines.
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
  const inverted = isInverted(look);
  const icons: { key: string | null; label: string; icon: IconName }[] = [
    { key: null, label: "Group", icon: "users" },
    ...GROUP_ICON_CHOICES.map((c) => ({
      key: c.key as string,
      label: c.label,
      icon: c.key as IconName,
    })),
  ];
  // As the circle will look: inverted, it is filled with the colour and the
  // icon shows what is behind it (this chooser sits on a card).
  const iconFill = inverted ? (hex ?? theme.text) : theme.background;
  const iconColour = inverted ? theme.backgroundElement : (hex ?? theme.text);
  const ring = (chosen: boolean) => ({
    borderColor: chosen ? theme.text : "transparent",
  });
  return (
    <View style={styles.chooser}>
      <View style={styles.invert}>
        <View style={styles.invertWords}>
          <ThemedText type="smallBold">Invert colours</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Fill the circle with the colour and cut the icon out of it.
          </ThemedText>
        </View>
        <SettingSwitch
          label="Invert colours"
          value={inverted}
          onValueChange={(on) => onChange(withInverted(look, on))}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Icon
      </ThemedText>
      <View style={styles.choices}>
        {icons.map((c) => {
          // An old solid circle shows as the group icon, inverted.
          const chosen = (look.icon === "solid" ? null : look.icon) === c.key;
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
                { backgroundColor: iconFill },
              ]}
            >
              <Icon name={c.icon} size={17} color={iconColour} heavy />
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
  invert: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingBottom: Spacing.one,
  },
  invertWords: {
    flex: 1,
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
});
