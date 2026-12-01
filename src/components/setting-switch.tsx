import { Platform, Switch } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/** An on/off switch in the club's colours, named for screen readers. */
export function SettingSwitch({
  label,
  value,
  onValueChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onValueChange: (on: boolean) => void;
  /** Can't be changed yet, such as while the club's settings load. */
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      disabled={disabled}
      onValueChange={onValueChange}
      trackColor={{ true: theme.accent, false: theme.backgroundSelected }}
      thumbColor={theme.text}
      {...(Platform.OS === 'web' ? { activeThumbColor: theme.onAccent } : {})}
    />
  );
}
