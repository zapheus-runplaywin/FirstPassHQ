import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { RepeatField } from '@/components/repeat-field';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  deleteDailyAction,
  loadDailyAction,
  pauseDailyAction,
  saveDailyAction,
  streakLabel,
  type DailyAction,
} from '@/lib/daily-actions';

/** One of the member's own daily actions: its streak, and changing, pausing or deleting it. */
export default function DailyActionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [action, setAction] = useState<DailyAction | null>(null);
  const [title, setTitle] = useState('');
  const [days, setDays] = useState<number[]>([]);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState<'save' | 'pause' | 'delete' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDailyAction(id).then(({ action: found, error: loadError }) => {
      if (found) {
        setAction(found);
        setTitle(found.title);
        setDays(found.days);
      } else if (loadError) {
        setError(loadError.message);
      } else {
        setMissing(true);
      }
    });
  }, [id]);

  /** Runs one change, then goes back; an error stays on the screen. */
  async function run(which: 'save' | 'pause' | 'delete', change: () => Promise<{ message: string } | null>) {
    setBusy(which);
    setError(null);
    const changeError = await change();
    setBusy(null);
    if (changeError) setError(changeError.message);
    else router.back();
  }

  function save() {
    if (!title.trim()) setError('Say what the task is.');
    else if (days.length === 0) setError('Pick at least one day.');
    else run('save', () => saveDailyAction(id, title, days));
  }

  if (missing) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This daily action has been deleted.</ThemedText>
      </Screen>
    );
  }
  if (!action) {
    return (
      <Screen>
        {error ? (
          <ErrorText>{error}</ErrorText>
        ) : (
          <ThemedText themeColor="textSecondary">Loading…</ThemedText>
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <Card>
        <View style={styles.counts}>
          <View style={styles.count}>
            <ThemedText type="section">{streakLabel(action.streak)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {action.paused ? 'Held while it’s paused' : 'Now'}
            </ThemedText>
          </View>
          <View style={styles.count}>
            <ThemedText type="section">{streakLabel(action.best)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Your best
            </ThemedText>
          </View>
        </View>
      </Card>
      <TextField
        label="Task"
        value={title}
        onChangeText={setTitle}
        maxLength={200}
        returnKeyType="done"
        onSubmitEditing={save}
      />
      <RepeatField days={days} onChange={(next) => setDays(next ?? [])} />
      <ErrorText>{error}</ErrorText>
      <Button title="Save" onPress={save} busy={busy === 'save'} disabled={busy !== null} />
      <Button
        title={action.paused ? 'Carry on' : 'Pause'}
        variant="secondary"
        onPress={() => run('pause', () => pauseDailyAction(id, !action.paused))}
        busy={busy === 'pause'}
        disabled={busy !== null}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {action.paused
          ? 'Carry on when you’re ready. Your streak picks up where it stopped.'
          : 'Injured, away or need a break? Pausing holds your streak until you carry on.'}{' '}
        Only you can see this.
      </ThemedText>
      <ConfirmDelete
        red
        title="Delete"
        warning="This deletes the daily action and its streak, for good."
        confirmTitle="Delete it"
        onConfirm={() => run('delete', () => deleteDailyAction(id))}
        busy={busy === 'delete'}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  counts: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  count: {
    flex: 1,
    gap: Spacing.half,
  },
});
