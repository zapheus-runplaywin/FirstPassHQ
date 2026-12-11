import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { DateField } from '@/components/date-field';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { clubToday } from '@/lib/club-time';
import {
  changeCommunityHours,
  fetchCommunityHourEntries,
  formatHours,
  logCommunityHours,
  parseHours,
  useCommunityHoursHome,
  WHAT_MAX,
} from '@/lib/community-hours';

const QUICK_HOURS = ['0.5', '1', '1.5', '2', '3', '4'];

/**
 * An athlete logs community hours they did, or a parent logs them for a
 * child; with `id`, changes a log that is waiting or was sent back. Either
 * way it goes to the committee to approve.
 */
export default function LogCommunityHoursScreen() {
  const { profile, id } = useLocalSearchParams<{ profile: string; id?: string }>();
  const { communityHours: home } = useCommunityHoursHome();
  const today = clubToday();
  const [doneOn, setDoneOn] = useState(today);
  const [hours, setHours] = useState('');
  const [what, setWhat] = useState('');
  const [sentBack, setSentBack] = useState<string | null>(null);
  const [ready, setReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Changing a log: start from what it says now.
  useEffect(() => {
    if (!id || !profile) return;
    let stale = false;
    fetchCommunityHourEntries(profile)
      .then((entries) => {
        if (stale) return;
        const entry = entries.find((e) => e.id === id && e.can_change);
        if (!entry) {
          setError('These hours can’t be changed any more.');
          return;
        }
        setDoneOn(entry.done_on);
        setHours(formatHours(entry.hours));
        setWhat(entry.what);
        setSentBack(entry.status === 'returned' ? entry.decision_note : null);
        setReady(true);
      })
      .catch(() => setError('These hours couldn’t be loaded. Go back and try again.'));
    return () => {
      stale = true;
    };
  }, [id, profile]);

  const person = home?.people.find((p) => p.profile_id === profile);
  const own = person?.relation !== 'guardian';

  async function save() {
    const amount = parseHours(hours);
    if (amount === null) {
      setError('Enter the hours in half hours, such as 1.5.');
      return;
    }
    if (what.trim().length < 3) {
      setError(own ? 'Say what you did and where.' : 'Say what they did and where.');
      return;
    }
    setSaving(true);
    setError(null);
    const failure = id
      ? await changeCommunityHours(id, doneOn, amount, what)
      : await logCommunityHours(profile, doneOn, amount, what);
    setSaving(false);
    if (failure) {
      setError(failure);
      return;
    }
    router.back();
  }

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        {own
          ? 'Log community hours you’ve done. They count once the committee approves them.'
          : `Log community hours ${person?.full_name ?? 'your child'} has done. They count once the committee approves them.`}
      </ThemedText>
      {sentBack ? (
        <ThemedText type="small">The committee sent this back: {sentBack}</ThemedText>
      ) : null}
      <DateField
        label="Day"
        value={doneOn}
        onChange={(value) => setDoneOn(value ?? today)}
        max={today}
        quickPicks={[
          { label: 'Today', days: 0 },
          { label: 'Yesterday', days: -1 },
        ]}
      />
      <ChipGroup
        label="Hours"
        options={QUICK_HOURS.map((value) => ({ value, label: value }))}
        selected={QUICK_HOURS.includes(hours) ? [hours] : []}
        onToggle={setHours}
      />
      <TextField
        label="Or type the hours"
        value={hours}
        onChangeText={setHours}
        placeholder="In half hours, such as 2.5"
        keyboardType="numbers-and-punctuation"
        maxLength={4}
      />
      <TextField
        label={own ? 'What you did and where' : 'What they did and where'}
        value={what}
        onChangeText={setWhat}
        placeholder="For example, helped at the junior clinic at the club courts"
        maxLength={WHAT_MAX}
        multiline
      />
      <ThemedText type="small" themeColor="textSecondary">
        {own
          ? 'The committee and admins read this. Your coaches and managers see your total hours only.'
          : 'The committee and admins read this. Their coaches and managers see their total hours only.'}
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      <Button
        title={id ? 'Send again for approval' : 'Send for approval'}
        onPress={save}
        busy={saving}
        disabled={!ready}
      />
    </Screen>
  );
}
