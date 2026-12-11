import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, TextField } from '@/components/ui';
import {
  formatHours,
  parseHours,
  setCommunityHoursTarget,
  setExtraCommunityHours,
  useCommunityHoursHome,
} from '@/lib/community-hours';
import { seasonLabel } from '@/lib/use-teams';

/**
 * For admins. With no athlete: the season's target for every athlete, and
 * what the club calls extra hours. With `profile`: that athlete's extra hours
 * this season.
 */
export default function CommunityHoursSettingsScreen() {
  const { profile, name, extra } = useLocalSearchParams<{
    profile?: string;
    name?: string;
    extra?: string;
  }>();
  const { communityHours: home } = useCommunityHoursHome();
  const [target, setTarget] = useState('');
  const [label, setLabel] = useState('');
  const [extraHours, setExtraHours] = useState(extra && extra !== '0' ? extra : '');
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Start from what the club has saved, once.
  useEffect(() => {
    if (!home || loaded) return;
    setTarget(home.target_set ? formatHours(home.target_hours) : '');
    setLabel(home.extra_label);
    setLoaded(true);
  }, [home, loaded]);

  if (!home) return <Screen>{null}</Screen>;

  async function saveTarget() {
    const hours = parseHours(target, { min: 0, max: 500 });
    if (hours === null) {
      setError('Enter the target in half hours, such as 4.');
      return;
    }
    if (!label.trim()) {
      setError('Give extra hours a name, such as “Extra”.');
      return;
    }
    setSaving(true);
    setError(null);
    const failure = await setCommunityHoursTarget(hours, label);
    setSaving(false);
    if (failure) {
      setError(failure);
      return;
    }
    router.back();
  }

  async function saveExtra() {
    const hours = extraHours.trim() === '' ? 0 : parseHours(extraHours, { min: 0, max: 500 });
    if (hours === null || !profile) {
      setError('Enter the extra hours in half hours, such as 2. Leave it empty for none.');
      return;
    }
    setSaving(true);
    setError(null);
    const failure = await setExtraCommunityHours(profile, hours);
    setSaving(false);
    if (failure) {
      setError(failure);
      return;
    }
    router.back();
  }

  if (profile) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          {home.extra_label} hours for {name || 'this athlete'} in {seasonLabel(home.season)}, on top
          of the club’s target of {formatHours(home.target_hours)}. They don’t carry into next
          season.
        </ThemedText>
        <TextField
          label={`${home.extra_label} hours`}
          value={extraHours}
          onChangeText={setExtraHours}
          placeholder="Leave empty for none"
          keyboardType="numbers-and-punctuation"
          maxLength={5}
        />
        <ErrorText>{error}</ErrorText>
        <Button title="Save" onPress={saveExtra} busy={saving} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        The hours every athlete aims for in {seasonLabel(home.season)}. A new season keeps this
        target until you change it.
      </ThemedText>
      <TextField
        label="Target hours for each athlete"
        value={target}
        onChangeText={setTarget}
        placeholder="Such as 4"
        keyboardType="numbers-and-punctuation"
        maxLength={5}
      />
      <TextField
        label="What the club calls extra hours"
        value={label}
        onChangeText={setLabel}
        placeholder="Such as AUSTEAM"
        maxLength={40}
      />
      <ThemedText type="small" themeColor="textSecondary">
        To give an athlete extra hours, open them under Athletes’ hours.
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      <Button title="Save" onPress={saveTarget} busy={saving} />
    </Screen>
  );
}
