import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { parseDate } from '@/lib/age';
import { useClubChoice } from '@/lib/club-choice';
import { unregisterForPush } from '@/lib/push';
import { SELECTOR_MODE_HOURS, guestDetailsProblem, roundTabletLine, type RoundTablet } from '@/lib/selector-mode';
import { beginSelectorMode, type StartedSelectorMode } from '@/lib/selector-tablet';
import { supabase } from '@/lib/supabase';

/** Every tablet this round was handed out on, newest first: who had it, who from, and how many summaries were signed on it. */
export function RoundTablets({ roundId, canEnd = false, reloadKey = 0 }: { roundId: string; canEnd?: boolean; reloadKey?: number }) {
  const [tablets, setTablets] = useState<RoundTablet[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.rpc('selection_round_tablets', { p_round_id: roundId });
    setTablets((data as RoundTablet[] | null) ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new key reads the list again
  }, [roundId, reloadKey]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function end(id: string) {
    setBusy(true);
    setError(null);
    const { error: endError } = await supabase.rpc('admin_end_selector_mode', { p_id: id });
    if (endError) setError(endError.message);
    await load();
    setBusy(false);
  }

  if (tablets.length === 0) return null;
  return (
    <View style={styles.list}>
      <ThemedText type="section">Club tablets used</ThemedText>
      <ErrorText>{error}</ErrorText>
      {tablets.map((tablet) => (
        <Card key={tablet.id} style={styles.list}>
          <ThemedText type="cardTitle">{tablet.selector_name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {roundTabletLine(tablet)}
          </ThemedText>
          {canEnd && !tablet.ended_at ? (
            <Button
              title="End it from here"
              accessibilityLabel={`End selector mode for ${tablet.selector_name}`}
              variant="secondary"
              busy={busy}
              onPress={() => end(tablet.id)}
            />
          ) : null}
        </Card>
      ))}
    </View>
  );
}

/**
 * An admin turns this tablet over to one of the round's guest selectors. It
 * signs the admin out of this device first, so the guest can't reach anything
 * of theirs, and Log out leads to sign-in (SEL-37).
 */
export function SelectorModeStart({
  roundId,
  guests,
  closed,
}: {
  roundId: string;
  guests: { id: string; name: string }[];
  closed: boolean;
}) {
  const { club } = useClubChoice();
  const [open, setOpen] = useState(false);
  const [guest, setGuest] = useState<string | null>(null);
  const [hours, setHours] = useState<number>(4);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const chosen = guests.find((g) => g.id === guest) ?? (guests.length === 1 ? guests[0] : null);

  async function start() {
    if (!chosen || !club) return;
    setBusy(true);
    setError(null);
    const { data, error: startError } = await supabase.rpc('admin_start_selector_mode', {
      p_round_id: roundId,
      p_selector_id: chosen.id,
      p_hours: hours,
    });
    if (startError || !data) {
      setError(startError?.message ?? 'Couldn’t start selector mode. Try again.');
      setBusy(false);
      return;
    }
    // Off this device: the admin's notifications, then their sign-in. Their other devices stay signed in.
    await unregisterForPush().catch(() => {});
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    const { data: still } = await supabase.auth.getSession();
    if (still.session) {
      setError('Couldn’t sign you out of this tablet, so selector mode didn’t start. Check the connection and try again.');
      setTries((n) => n + 1);
      setBusy(false);
      return;
    }
    await beginSelectorMode(club.code, data as StartedSelectorMode);
  }

  return (
    <>
      {closed || guests.length === 0 ? null : !open ? (
        <Button title="Start selector mode on this tablet" variant="secondary" onPress={() => setOpen(true)} />
      ) : (
        <Card style={styles.list}>
          <ThemedText type="cardTitle">Selector mode</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            For a guest selector using a club tablet. It opens this round and nothing else, in their
            name. They choose a PIN and sign their summaries with it.
          </ThemedText>
          {guests.length > 1 ? (
            <ChipGroup
              label="Who is it for?"
              options={guests.map((g) => ({ value: g.id, label: g.name }))}
              selected={chosen ? [chosen.id] : []}
              onToggle={setGuest}
            />
          ) : (
            <ThemedText type="smallBold">For {guests[0].name}</ThemedText>
          )}
          <ChipGroup
            label="Log out by itself after"
            options={SELECTOR_MODE_HOURS.map((h) => ({ value: String(h), label: `${h} hours` }))}
            selected={[String(hours)]}
            onToggle={(value) => setHours(Number(value))}
          />
          <ThemedText type="small">
            You will be signed out of this tablet. Hand it to {chosen?.name ?? 'the guest'} to choose
            their PIN. Log out is the only way out, and leads to sign-in.
          </ThemedText>
          <ErrorText>{error}</ErrorText>
          <ButtonRow>
            <Button title="Cancel" variant="secondary" onPress={() => setOpen(false)} disabled={busy} />
            <Button title="Start and sign me out" onPress={start} busy={busy} disabled={!chosen} />
          </ButtonRow>
        </Card>
      )}
      <RoundTablets roundId={roundId} canEnd reloadKey={tries} />
    </>
  );
}

/**
 * Adds a guest selector who has no account: a name and a date of birth. Their
 * member page opens next, where their Working With Children Check is recorded
 * before they can be chosen for a round.
 */
export function AddGuestSelector() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add() {
    const problem = guestDetailsProblem(name, dateOfBirth);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const { data, error: addError } = await supabase.rpc('admin_add_guest_selector', {
      p_full_name: name.trim(),
      p_date_of_birth: parseDate(dateOfBirth),
    });
    setBusy(false);
    if (addError) {
      setError(addError.message);
      return;
    }
    setOpen(false);
    setName('');
    setDateOfBirth('');
    router.push({ pathname: '/admin/[id]', params: { id: data as string } });
  }

  if (!open) return <Button title="Add a guest with no account" variant="secondary" onPress={() => setOpen(true)} />;
  return (
    <Card style={styles.list}>
      <ThemedText type="cardTitle">Guest with no account</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        An adult from outside the club who will use a club tablet in selector mode. They never sign
        in themselves. Record their Working With Children Check on the next screen, then come back
        and add them as a selector.
      </ThemedText>
      <TextField label="Full name" accessibilityLabel="Full name" value={name} onChangeText={setName} maxLength={80} />
      <TextField
        label="Date of birth, checked against ID"
        accessibilityLabel="Date of birth, checked against ID"
        value={dateOfBirth}
        onChangeText={setDateOfBirth}
        placeholder="DD/MM/YYYY"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      <ErrorText>{error}</ErrorText>
      <ButtonRow>
        <Button title="Cancel" variant="secondary" onPress={() => setOpen(false)} disabled={busy} />
        <Button title="Add guest" onPress={add} busy={busy} />
      </ButtonRow>
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.three },
});
