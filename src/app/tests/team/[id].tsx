import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { DateField } from '@/components/date-field';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { clubToday } from '@/lib/club-time';
import {
  formatResult,
  goalText,
  kindHint,
  kindPlaceholder,
  parseValue,
  ratioProblem,
  repsProblem,
  useFitnessTests,
  type FitnessTeam,
  type FitnessTest,
  type SheetRow,
} from '@/lib/fitness-tests';
import { supabase } from '@/lib/supabase';

type Entry = { value: string; reps: string; ratio: string };
const BLANK: Entry = { value: '', reps: '', ratio: '' };

/**
 * For a squad's or team's coaches and admins: one test for the whole squad
 * or team at once. Athletes with an open injury are left out. Leave anyone
 * who didn't do it blank. Under 18s aren't on lift sheets. A lift for body
 * weight is entered as a ratio, never a body weight. Nothing is ranked: each athlete sees only their own.
 */
export default function RecordTestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tests = useFitnessTests();
  const today = clubToday();
  const [team, setTeam] = useState<FitnessTeam | null>(null);
  const [testId, setTestId] = useState<string | null>(null);
  const [day, setDay] = useState(today);
  const [sheet, setSheet] = useState<SheetRow[] | null>(null);
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const test = tests.find((t) => t.id === testId);

  useFocusEffect(
    useCallback(() => {
      supabase
        .rpc('fitness_teams')
        .then(({ data }) => setTeam(((data as FitnessTeam[] | null) ?? []).find((t) => t.id === id) ?? null));
    }, [id]),
  );

  const loadSheet = useCallback(
    async (chosen: string) => {
      const { data, error: rpcError } = await supabase.rpc('fitness_team_sheet', {
        p_team_id: id,
        p_test_id: chosen,
      });
      if (rpcError) setError(rpcError.message);
      setSheet((data as SheetRow[] | null) ?? []);
    },
    [id],
  );

  function choose(next: string) {
    setTestId(next);
    setEntries({});
    setSaved(null);
    setError(null);
    setSheet(null);
    loadSheet(next);
  }

  function setEntry(athleteId: string, change: Partial<Entry>) {
    setEntries((e) => ({ ...e, [athleteId]: { ...(e[athleteId] ?? BLANK), ...change } }));
  }

  async function save() {
    if (!test || !sheet) return;
    const results = [];
    for (const row of sheet) {
      const entry = entries[row.athlete_id];
      if (row.injured || !entry?.value.trim()) continue;
      const first = row.athlete_name.split(' ')[0];
      const parsed = parseValue(test.kind, entry.value);
      if ('problem' in parsed) {
        setError(`${first}: ${parsed.problem}`);
        return;
      }
      const problem =
        test.kind === 'lift'
          ? (repsProblem(entry.reps) ?? ratioProblem(entry.ratio))
          : null;
      if (problem) {
        setError(`${first}: ${problem}`);
        return;
      }
      results.push({
        athlete_id: row.athlete_id,
        value: parsed.value,
        reps: test.kind === 'lift' ? Number(entry.reps) : null,
        ratio: test.kind === 'lift' && entry.ratio.trim() ? Number(entry.ratio) : null,
      });
    }
    if (results.length === 0) {
      setError('Enter at least one result');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('save_fitness_results', {
      p_test_id: test.id,
      p_team_id: id,
      p_done_on: day,
      p_results: results,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setSaved(results.length === 1 ? '1 result saved' : `${results.length} results saved`);
    setEntries({});
    await loadSheet(test.id);
  }

  return (
    <Screen>
      {team ? <ThemedText type="subtitle" accessibilityRole="header">{team.name}</ThemedText> : null}
      <ThemedText type="small" themeColor="textSecondary">
        {team?.has_minors
          ? 'Enter what you saw, and leave anyone who didn’t do it blank. Under 18s aren’t on lift sheets. Nothing is ranked.'
          : 'Enter what you saw, and leave anyone who didn’t do it blank. Nothing is ranked.'}
      </ThemedText>
      {test?.kind === 'lift' ? (
        <ThemedText type="small" themeColor="textSecondary">
          For body weight is the weight lifted over their body weight, such as 1.4. Leave it blank if you
          don’t know it. Body weight itself isn’t recorded.
        </ThemedText>
      ) : null}
      <ChipGroup
        label="Test"
        options={tests.map((t) => ({ value: t.id, label: t.name }))}
        selected={testId ? [testId] : []}
        onToggle={choose}
      />
      {test ? (
        <>
          <DateField
            label="Day"
            value={day}
            onChange={setDay}
            latest={today}
            quickPicks={[
              { label: 'Today', days: 0 },
              { label: 'Yesterday', days: -1 },
            ]}
          />
          {sheet === null ? null : sheet.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              No athletes to record.
            </ThemedText>
          ) : (
            sheet.map((row) => (
              <AthleteEntry
                key={row.athlete_id}
                row={row}
                test={test}
                entry={entries[row.athlete_id] ?? BLANK}
                onChange={(change) => setEntry(row.athlete_id, change)}
              />
            ))
          )}
          <ErrorText>{error}</ErrorText>
          {saved ? <StatusLine text={saved} tone="done" /> : null}
          <Button title="Save results" onPress={save} busy={busy} disabled={!sheet?.length} />
        </>
      ) : (
        <ErrorText>{error}</ErrorText>
      )}
    </Screen>
  );
}

function AthleteEntry({
  row,
  test,
  entry,
  onChange,
}: {
  row: SheetRow;
  test: FitnessTest;
  entry: Entry;
  onChange: (change: Partial<Entry>) => void;
}) {
  const theme = useTheme();
  const last =
    row.last_value != null
      ? `Last ${formatResult(test.kind, row.last_value, row.last_reps)}`
      : 'Not tested yet';
  const goal =
    row.goal_target != null
      ? goalText(test.kind, { target: row.goal_target, target_reps: row.goal_reps })
      : null;
  return (
    <Card>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push({ pathname: '/tests/athlete/[id]', params: { id: row.athlete_id } })}
        style={styles.athlete}>
        <View style={styles.athleteWords}>
          <ThemedText type="smallBold">{row.athlete_name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {[last, goal].filter(Boolean).join(' · ')}
          </ThemedText>
        </View>
        <Icon name="chevron-right" size={18} color={theme.textSecondary} />
      </Pressable>
      {row.injured ? (
        <StatusLine text="Injured, left out" tone="attention" />
      ) : (
        <View style={styles.fields}>
          <View style={styles.field}>
            <TextField
              label={test.kind === 'lift' ? 'Weight (kg)' : kindHint[test.kind]}
              value={entry.value}
              onChangeText={(value) => onChange({ value })}
              placeholder={kindPlaceholder[test.kind]}
              keyboardType={test.kind === 'time' ? 'numbers-and-punctuation' : 'decimal-pad'}
            />
          </View>
          {test.kind === 'lift' ? (
            <View style={styles.field}>
              <TextField
                label="Reps"
                value={entry.reps}
                onChangeText={(reps) => onChange({ reps })}
                placeholder="5"
                keyboardType="number-pad"
              />
            </View>
          ) : null}
          {test.kind === 'lift' ? (
            <View style={styles.field}>
              <TextField
                label="For body weight (optional)"
                value={entry.ratio}
                onChangeText={(ratio) => onChange({ ratio })}
                placeholder="1.4"
                keyboardType="decimal-pad"
              />
            </View>
          ) : null}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  athlete: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  athleteWords: { flex: 1, minWidth: 0 },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  field: { flexGrow: 1, flexBasis: 120 },
});
