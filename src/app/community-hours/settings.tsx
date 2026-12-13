import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ChipGroup, ErrorText, TextField } from '@/components/ui';
import {
  appliesTo,
  COMMUNITY_HOURS_ROLES,
  type CommunityHoursRole,
  formatHours,
  hoursNoun,
  parseHours,
  setCommunityHoursRoles,
  setCommunityHoursTarget,
  setExtraCommunityHours,
  useCommunityHoursHome,
} from '@/lib/community-hours';
import { seasonLabel } from '@/lib/use-teams';

/**
 * For admins. With no one chosen: who community hours apply to (CH-22), the
 * season's target for each of them, and what the club calls extra hours.
 * With `profile`: that member's extra hours this season.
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
  const [roles, setRoles] = useState<CommunityHoursRole[]>(['athlete']);
  const [extraHours, setExtraHours] = useState(extra && extra !== '0' ? extra : '');
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Start from what the club has saved, once.
  if (home && !loaded) {
    setLoaded(true);
    setTarget(home.target_set ? formatHours(home.target_hours) : '');
    setLabel(home.extra_label);
    setRoles(appliesTo(home));
  }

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
    if (roles.length === 0) {
      setError('Choose who community hours apply to: athletes, coaches or managers.');
      return;
    }
    setSaving(true);
    setError(null);
    const saved = appliesTo(home);
    const rolesChanged =
      saved.length !== roles.length || saved.some((role) => !roles.includes(role));
    const failure =
      (rolesChanged ? await setCommunityHoursRoles(roles) : null) ??
      (await setCommunityHoursTarget(hours, label));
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
          {home.extra_label} hours for {name || `this ${hoursNoun(home, 'one')}`} in {seasonLabel(home.season)}, on top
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

  const chosen = { applies_to: roles };
  const ordered = (list: CommunityHoursRole[]) =>
    COMMUNITY_HOURS_ROLES.map((c) => c.value).filter((value) => list.includes(value));

  return (
    <Screen>
      <ChipGroup
        label="Who community hours apply to"
        options={COMMUNITY_HOURS_ROLES.map((c) => ({ value: c.value, label: c.label }))}
        selected={roles}
        onToggle={(role) =>
          setRoles((list) =>
            ordered(list.includes(role) ? list.filter((r) => r !== role) : [...list, role]),
          )
        }
      />
      <ThemedText type="small" themeColor="textSecondary">
        {roles.length === 0
          ? 'Choose at least one.'
          : `Each of them logs their own hours for the committee to approve. Taking a role off keeps its hours for when you choose it again.`}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        The hours every {hoursNoun(chosen, 'one')} aims for in {seasonLabel(home.season)}. A new
        season keeps this target until you change it.
      </ThemedText>
      <TextField
        label={`Target hours for each ${hoursNoun(chosen, 'one')}`}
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
        To give {hoursNoun(chosen, 'one') === 'athlete' ? 'an athlete' : 'someone'} extra hours,
        open them under {hoursNoun(chosen) === 'athletes' ? 'Athletes’' : 'Members’'} hours.
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      <Button title="Save" onPress={saveTarget} busy={saving} />
    </Screen>
  );
}
