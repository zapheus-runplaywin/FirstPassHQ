import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { kindLabel, type AdminFitnessTest } from '@/lib/fitness-tests';
import { supabase } from '@/lib/supabase';

type OwnKind = 'time' | 'distance' | 'reps';

/**
 * For admins: the tests the club uses, from the set list, and tests of the
 * club's own (timed, a distance or reps). Taking a test out of use hides it
 * from coaches and athletes and keeps its results and goals.
 */
export default function FitnessTestSetupScreen() {
  const [tests, setTests] = useState<AdminFitnessTest[] | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<OwnKind>('time');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: rpcError } = await supabase.rpc('admin_fitness_tests');
    if (rpcError) setError(rpcError.message);
    setTests((data as AdminFitnessTest[] | null) ?? []);
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function toggle(test: AdminFitnessTest, inUse: boolean) {
    setTests((all) => all?.map((t) => (t.id === test.id ? { ...t, in_use: inUse } : t)) ?? null);
    const { error: rpcError } = await supabase.rpc('admin_set_fitness_test_in_use', {
      p_test_id: test.id,
      p_in_use: inUse,
    });
    if (rpcError) setError(rpcError.message);
    await load();
  }

  async function add() {
    if (!name.trim()) {
      setError('Give the test a name');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('admin_add_fitness_test', {
      p_name: name.trim(),
      p_kind: kind,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setName('');
    await load();
  }

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        Coaches record the tests switched on here, and set athletes goals in them. Switching one off
        hides it and keeps its results.
      </ThemedText>
      {(tests ?? []).map((t) => (
        <TestRow key={t.id} test={t} onToggle={(v) => toggle(t, v)} />
      ))}
      <Card>
        <ThemedText type="smallBold">Add the club’s own test</ThemedText>
        <TextField label="Name" value={name} onChangeText={setName} maxLength={40} placeholder="Such as 400 m" />
        <ChipGroup
          oneLine
          options={(['time', 'distance', 'reps'] as const).map((k) => ({ value: k, label: kindLabel[k] }))}
          selected={[kind]}
          onToggle={setKind}
        />
        <ErrorText>{error}</ErrorText>
        <Button title="Add the test" onPress={add} busy={busy} />
      </Card>
    </Screen>
  );
}

function TestRow({ test, onToggle }: { test: AdminFitnessTest; onToggle: (v: boolean) => void }) {
  const theme = useTheme();
  const detail = [
    kindLabel[test.kind],
    test.self_entry ? 'athletes can add their own time' : null,
    test.key ? null : 'the club’s own',
    test.results > 0 ? (test.results === 1 ? '1 result' : `${test.results} results`) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Card style={styles.row}>
      <View style={styles.rowText}>
        <ThemedText type="smallBold">{test.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {detail}
        </ThemedText>
      </View>
      <Switch
        accessibilityLabel={test.name}
        value={test.in_use}
        onValueChange={onToggle}
        trackColor={{ true: theme.accent, false: theme.backgroundSelected }}
        thumbColor={theme.text}
        {...(Platform.OS === 'web' ? { activeThumbColor: theme.onAccent } : {})}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  rowText: { flex: 1, gap: Spacing.half },
});
