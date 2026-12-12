import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ChipGroup, ErrorText, TextField } from '@/components/ui';
import {
  adjustCommunityHours,
  hoursLabel,
  parseHours,
  useCommunityHoursHome,
} from '@/lib/community-hours';
import { seasonLabel } from '@/lib/use-teams';

type Way = 'add' | 'take';

/**
 * For admins: add hours to an athlete's season, or take hours away, with a
 * reason (docs/specs/community-hours.md, CH-21). For hours done before the
 * season started, or something agreed after the fact. It counts at once.
 */
export default function AdjustCommunityHoursScreen() {
  const { profile, name } = useLocalSearchParams<{ profile?: string; name?: string }>();
  const { communityHours: home } = useCommunityHoursHome();
  const [way, setWay] = useState<Way>('add');
  const [hours, setHours] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!home || !profile) return <Screen>{null}</Screen>;
  const who = name || 'this athlete';

  async function save() {
    const n = parseHours(hours, { min: 0.5, max: 500 });
    if (n === null) {
      setError('Enter the hours in half hours, such as 2 or 1.5.');
      return;
    }
    if (reason.trim().length < 3) {
      setError('Say why the hours are being adjusted.');
      return;
    }
    setSaving(true);
    setError(null);
    const failure = await adjustCommunityHours(profile!, way === 'add' ? n : -n, reason.trim());
    setSaving(false);
    if (failure) {
      setError(failure);
      return;
    }
    router.back();
  }

  const typed = parseHours(hours, { min: 0.5, max: 500 });

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        For hours {who} did that weren’t logged in the app, such as before the season started or
        something agreed afterwards. They count towards {seasonLabel(home.season)} straight away,
        with nothing to approve.
      </ThemedText>
      <ChipGroup
        oneLine
        options={[
          { value: 'add', label: 'Add hours' },
          { value: 'take', label: 'Take hours away' },
        ]}
        selected={[way]}
        onToggle={(value) => setWay(value as Way)}
      />
      <TextField
        label="Hours"
        value={hours}
        onChangeText={setHours}
        placeholder="Such as 2 or 1.5"
        keyboardType="numbers-and-punctuation"
        maxLength={5}
      />
      <TextField
        label="Reason"
        value={reason}
        onChangeText={setReason}
        placeholder="What the hours were for, or why they’re taken away"
        multiline
        maxLength={300}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {who === 'this athlete' ? 'The athlete' : who}, their parents or guardians if they’re under
        18, the committee and admins see the hours, the reason and your name.
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      <Button
        title={
          typed === null
            ? way === 'add'
              ? 'Add the hours'
              : 'Take the hours away'
            : way === 'add'
              ? `Add ${hoursLabel(typed)}`
              : `Take away ${hoursLabel(typed)}`
        }
        onPress={save}
        busy={saving}
      />
    </Screen>
  );
}
