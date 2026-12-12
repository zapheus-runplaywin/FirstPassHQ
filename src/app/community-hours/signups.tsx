import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { hoursLabel } from '@/lib/community-hours';
import {
  confirmAttendance,
  fetchOpportunities,
  fetchOpportunitySignups,
  ordinal,
  whenLine,
  type Opportunity,
  type OpportunitySignup,
} from '@/lib/community-opportunities';

/**
 * Who signed up to an opportunity, for the committee, admins and the club
 * adult named on it. Once it has started, the committee and admins say who
 * came: a yes logs the athlete's hours, approved, in the same tap. A member's
 * own sign-up and their child's are left for someone else.
 */
export default function OpportunitySignupsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [signups, setSignups] = useState<OpportunitySignup[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [data, list] = await Promise.all([fetchOpportunities(), fetchOpportunitySignups(id)]);
      setOpportunity(data?.opportunities.find((o) => o.id === id) ?? null);
      setSignups(list);
    } catch {
      setSignups([]);
    }
  }, [id]);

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

  if (signups === null) return <Screen>{null}</Screen>;

  const places = signups.filter((s) => s.status === 'confirmed').length;
  const waiting = signups.filter((s) => s.status === 'waiting');
  const asking = signups.length - places - waiting.length;
  const toConfirm = signups.filter((s) => s.can_decide).length;

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {opportunity ? (
        <View>
          <ThemedText type="smallBold">{opportunity.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {whenLine(opportunity)} · {opportunity.place}
          </ThemedText>
        </View>
      ) : null}
      {signups.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nobody has signed up.
        </ThemedText>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {places} with a place
          {waiting.length > 0 ? ` · ${waiting.length} on the waiting list` : ''}
          {asking > 0 ? ` · ${asking} waiting for a parent’s yes` : ''}
          {toConfirm > 0 && opportunity
            ? `. Tap Came to log ${hoursLabel(opportunity.hours)} for an athlete.`
            : '.'}
        </ThemedText>
      )}
      {signups.map((signup) => (
        <SignupRow
          key={signup.id}
          signup={signup}
          turn={signup.status === 'waiting' ? waiting.indexOf(signup) + 1 : null}
          onDecided={load}
        />
      ))}
    </Screen>
  );
}

function SignupRow({
  signup,
  turn,
  onDecided,
}: {
  signup: OpportunitySignup;
  /** Their turn on the waiting list, which the database lists in order. */
  turn: number | null;
  onDecided: () => Promise<void>;
}) {
  const [busy, setBusy] = useState<'came' | 'absent' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(attended: boolean) {
    setBusy(attended ? 'came' : 'absent');
    setError(null);
    const failure = await confirmAttendance(signup.id, attended);
    setBusy(null);
    if (failure) {
      setError(failure);
      return;
    }
    await onDecided();
  }

  return (
    <Card>
      <ThemedText type="smallBold">
        {signup.full_name}
        {signup.is_child ? ' · under 18' : ''}
      </ThemedText>
      {signup.signed_by_name ? (
        <ThemedText type="small" themeColor="textSecondary">
          Signed up by {signup.signed_by_name}
        </ThemedText>
      ) : null}
      {turn ? (
        <StatusLine text={`${ordinal(turn)} on the waiting list. No place yet`} />
      ) : signup.status === 'awaiting_parent' ? (
        <StatusLine text="Waiting for a parent’s yes. No place yet" />
      ) : signup.attended === true ? (
        <StatusLine text="Came. Hours logged" tone="done" />
      ) : signup.attended === false ? (
        <StatusLine text="Didn’t come" />
      ) : null}
      {signup.can_decide ? (
        <View style={styles.actions}>
          <Button title="Came" busy={busy === 'came'} onPress={() => decide(true)} />
          <Button
            title="Didn’t come"
            variant="secondary"
            busy={busy === 'absent'}
            onPress={() => decide(false)}
          />
        </View>
      ) : null}
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
});
