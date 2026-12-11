import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  decideCommunityHours,
  fetchCommunityHoursToApprove,
  hoursLabel,
  type CommunityHoursToApprove,
} from '@/lib/community-hours';
import { formatDateString } from '@/lib/injuries';

/**
 * Logs of community hours waiting for the committee and admins: approve
 * each, or send it back with a reason. A member's own hours, their child's
 * and ones they logged are left for someone else, so they aren't listed.
 */
export default function ApproveCommunityHoursScreen() {
  const [waiting, setWaiting] = useState<CommunityHoursToApprove[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [done, setDone] = useState(0);

  const load = useCallback(async () => {
    try {
      setWaiting(await fetchCommunityHoursToApprove());
    } catch {
      setWaiting([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (waiting === null) return <Screen>{null}</Screen>;

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {waiting.length === 0 ? (
        <StatusLine
          text={done > 0 ? 'All done. Nothing else is waiting.' : 'Nothing is waiting for approval.'}
          tone="done"
        />
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {waiting.length} {waiting.length === 1 ? 'log' : 'logs'} waiting, oldest first. Your own
          hours and your child’s go to someone else.
        </ThemedText>
      )}
      {waiting.map((log) => (
        <WaitingLog
          key={log.id}
          log={log}
          onDecided={() => {
            setDone((n) => n + 1);
            setWaiting((list) => (list ?? []).filter((l) => l.id !== log.id));
          }}
        />
      ))}
    </Screen>
  );
}

function WaitingLog({ log, onDecided }: { log: CommunityHoursToApprove; onDecided: () => void }) {
  const [sendingBack, setSendingBack] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<'approve' | 'return' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(approve: boolean) {
    if (!approve && reason.trim().length < 3) {
      setError('Say why you’re sending these hours back.');
      return;
    }
    setBusy(approve ? 'approve' : 'return');
    setError(null);
    const failure = await decideCommunityHours(log.id, approve, approve ? undefined : reason);
    setBusy(null);
    if (failure) {
      setError(failure);
      return;
    }
    onDecided();
  }

  return (
    <Card>
      <ThemedText type="smallBold">
        {log.full_name}
        {log.is_child ? ' · under 18' : ''}
      </ThemedText>
      <ThemedText type="small">
        {formatDateString(log.done_on)} · {hoursLabel(log.hours)}
      </ThemedText>
      <ThemedText type="small">{log.what}</ThemedText>
      {log.logged_by_name ? (
        <ThemedText type="small" themeColor="textSecondary">
          Logged by {log.logged_by_name}
        </ThemedText>
      ) : null}
      <View style={styles.actions}>
        {sendingBack ? (
          <>
            <TextField
              label="Why are you sending it back?"
              value={reason}
              onChangeText={setReason}
              placeholder="For example, which day was this?"
              maxLength={300}
            />
            <Button
              title="Send back"
              onPress={() => decide(false)}
              busy={busy === 'return'}
            />
            <Button title="Cancel" variant="secondary" onPress={() => setSendingBack(false)} />
          </>
        ) : (
          <>
            <Button
              title={`Approve ${hoursLabel(log.hours)}`}
              onPress={() => decide(true)}
              busy={busy === 'approve'}
            />
            <Button title="Send back" variant="secondary" onPress={() => setSendingBack(true)} />
          </>
        )}
        <ErrorText>{error}</ErrorText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
});
