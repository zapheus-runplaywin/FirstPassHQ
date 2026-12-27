import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useClub } from '@/lib/club';
import { clubToday } from '@/lib/club-time';
import {
  estimatedMax,
  forBodyWeight,
  formatResult,
  goalProgress,
  goalText,
  kindHint,
  kindPlaceholder,
  parseValue,
  personalBests,
  reachedLine,
  repsProblem,
  testsForAthlete,
  valueText,
  type AthleteFitness,
  type FitnessGoal,
  type FitnessResult,
  type FitnessTest,
} from '@/lib/fitness-tests';
import { formatDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';

type Tab = 'goals' | 'bests' | 'results';

/**
 * One athlete's tests: this season's goals (set with their coach), their
 * personal bests, and every result. Nothing to compare with: no places,
 * rankings or anyone else's results. Their coaches and admins set goals,
 * confirm the athlete's own times and remove results; the athlete adds their
 * own 1 km or 2 km time, which counts once a coach confirms it.
 */
export function AthleteTests({
  page,
  tests: allTests,
  onChanged,
}: {
  page: AthleteFitness;
  tests: FitnessTest[];
  onChanged: () => Promise<void>;
}) {
  const tests = testsForAthlete(allTests, page.minor);
  const [tab, setTab] = useState<Tab>('goals');
  const waiting = page.results.filter((r) => !r.checked);
  const first = page.athlete_name.split(' ')[0];
  // A selection round's selectors see the results from its days (SEL-30).
  const selectors = useClub().features.selectionAssessments ? ', their selectors in a selection round' : '';
  const yours = selectors.replace('their', 'your');

  return (
    <>
      <ChipGroup
        oneLine
        options={[
          { value: 'goals', label: 'Goals' },
          {
            value: 'bests',
            label: waiting.length > 0 ? `Personal bests (${waiting.length})` : 'Personal bests',
          },
          { value: 'results', label: 'All results' },
        ]}
        selected={[tab]}
        onToggle={setTab}
      />
      {tab === 'goals' ? (
        <Goals page={page} tests={tests} onChanged={onChanged} />
      ) : tab === 'bests' ? (
        <Bests page={page} tests={tests} waiting={waiting} onChanged={onChanged} />
      ) : (
        <Results page={page} tests={tests} onChanged={onChanged} />
      )}
      <ThemedText type="small" themeColor="textSecondary">
        {page.self
          ? page.minor
            ? `Nothing is ranked. Only you, your parents, your coaches${yours} and admins see your results.`
            : `Nothing is ranked. Only you, your coaches${yours} and admins see your results.`
          : page.minor
            ? `Nothing is ranked. Only ${first}, their parents, their coaches${selectors} and admins see these.`
            : `Nothing is ranked. Only ${first}, their coaches${selectors} and admins see these.`}
      </ThemedText>
    </>
  );
}

function testOf(tests: FitnessTest[], id: string) {
  return tests.find((t) => t.id === id);
}

function Goals({
  page,
  tests,
  onChanged,
}: {
  page: AthleteFitness;
  tests: FitnessTest[];
  onChanged: () => Promise<void>;
}) {
  const rows = page.goals
    .map((goal) => ({ goal, test: testOf(tests, goal.test_id) }))
    .filter((r): r is { goal: FitnessGoal; test: FitnessTest } => !!r.test);
  const progress = rows.map((r) => goalProgress(r.test.kind, r.goal, page.results, page.minor));
  const reached = progress.filter((p) => p.reached).length;
  const line = reachedLine(reached, rows.length);

  return (
    <>
      {rows.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
          {page.can_coach
            ? 'No goals yet this season. Set one for each test below.'
            : page.self
              ? 'No goals yet this season. Your coach sets one with you for each test.'
              : 'No goals yet this season. Their coach sets one for each test.'}
        </ThemedText>
      ) : (
        <Card>
          {line ? (
            <StatusLine text={line} tone={reached === rows.length ? 'done' : 'quiet'} bold />
          ) : null}
          <View style={styles.list}>
            {rows.map(({ goal, test }, i) => {
              const { best, reached: done } = progress[i];
              return (
                <View key={goal.id} style={styles.row}>
                  <View style={styles.words}>
                    <ThemedText type="cardTitle">{test.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {[best ? formatResult(test.kind, best.value, best.reps) : 'Not tested yet', goalText(test.kind, goal)].join(' · ')}
                    </ThemedText>
                  </View>
                  {done ? <StatusLine text="Reached" tone="done" inline /> : null}
                </View>
              );
            })}
          </View>
        </Card>
      )}
      {page.can_coach ? <SetGoal page={page} tests={tests} onChanged={onChanged} /> : null}
    </>
  );
}

/** For a coach or admin: set or change this season's goal for one test. */
function SetGoal({
  page,
  tests,
  onChanged,
}: {
  page: AthleteFitness;
  tests: FitnessTest[];
  onChanged: () => Promise<void>;
}) {
  const [testId, setTestId] = useState<string | null>(null);
  const [target, setTarget] = useState('');
  const [reps, setReps] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const test = testId ? testOf(tests, testId) : undefined;
  const existing = page.goals.find((g) => g.test_id === testId);

  function choose(id: string) {
    setTestId(id);
    setError(null);
    const goal = page.goals.find((g) => g.test_id === id);
    const kind = testOf(tests, id)?.kind;
    setTarget(goal && kind ? valueText(kind, goal.target) : '');
    setReps(goal?.target_reps ? String(goal.target_reps) : '');
  }

  async function save() {
    if (!test) return;
    const parsed = parseValue(test.kind, target);
    if ('problem' in parsed) {
      setError(parsed.problem);
      return;
    }
    const problem = test.kind === 'lift' ? repsProblem(reps) : null;
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('save_fitness_goal', {
      p_athlete_id: page.athlete_id,
      p_test_id: test.id,
      p_target: parsed.value,
      p_target_reps: test.kind === 'lift' ? Number(reps) : null,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setTestId(null);
    await onChanged();
  }

  async function remove() {
    if (!existing) return;
    setBusy(true);
    const { error: rpcError } = await supabase.rpc('remove_fitness_goal', { p_goal_id: existing.id });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setTestId(null);
    await onChanged();
  }

  return (
    <Card>
      <ThemedText type="cardTitle">Set a goal for {page.season}</ThemedText>
      <ChipGroup
        options={tests.map((t) => ({ value: t.id, label: t.name }))}
        selected={testId ? [testId] : []}
        onToggle={choose}
      />
      {test ? (
        <>
          <TextField
            label={test.kind === 'lift' ? 'Weight (kg)' : `Goal: ${kindHint[test.kind]}`}
            value={target}
            onChangeText={setTarget}
            placeholder={kindPlaceholder[test.kind]}
            keyboardType={test.kind === 'time' ? 'numbers-and-punctuation' : 'decimal-pad'}
          />
          {test.kind === 'lift' ? (
            <TextField
              label="Reps"
              value={reps}
              onChangeText={setReps}
              keyboardType="number-pad"
            />
          ) : null}
          <ErrorText>{error}</ErrorText>
          <Button title={existing ? 'Change the goal' : 'Set the goal'} onPress={save} busy={busy} />
          {existing ? (
            <Button title="Remove the goal" variant="secondary" onPress={remove} disabled={busy} />
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

function Bests({
  page,
  tests,
  waiting,
  onChanged,
}: {
  page: AthleteFitness;
  tests: FitnessTest[];
  waiting: FitnessResult[];
  onChanged: () => Promise<void>;
}) {
  const bests = personalBests(page.results, tests, page.minor);
  const rows = tests.filter((t) => bests.has(t.id));
  const ownTests = tests.filter((t) => t.self_entry);

  return (
    <>
      {rows.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
          No results yet. Personal bests show here once a coach records a test.
        </ThemedText>
      ) : (
        <Card>
          <View style={styles.list}>
            {rows.map((test) => {
              const best = bests.get(test.id)!;
              const lift = test.kind === 'lift' && !page.minor;
              const ratio = lift ? forBodyWeight(best) : null;
              return (
                <View key={test.id} style={styles.item}>
                  <ThemedText type="cardTitle">{test.name}</ThemedText>
                  <ThemedText type="small">
                    {formatResult(test.kind, best.value, best.reps)} · {formatDateString(best.done_on)}
                  </ThemedText>
                  {lift ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {[
                        (best.reps ?? 1) > 1
                          ? `About ${estimatedMax(best.value, best.reps ?? 1)} kg for one`
                          : null,
                        ratio ? `${ratio} body weight` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || null}
                    </ThemedText>
                  ) : null}
                </View>
              );
            })}
          </View>
        </Card>
      )}

      {waiting.length > 0 ? (
        <Card>
          <StatusLine
            text={page.can_coach ? `${waiting.length} to confirm` : 'Waiting for a coach'}
            tone="attention"
            bold
          />
          <ThemedText type="small" themeColor="textSecondary">
            {page.self ? 'Your own times count once a coach confirms them.' : 'Times the athlete added. They count once you confirm them.'}
          </ThemedText>
          {waiting.map((r) => (
            <Waiting key={r.id} result={r} test={testOf(tests, r.test_id)} page={page} onChanged={onChanged} />
          ))}
        </Card>
      ) : null}

      {page.self && ownTests.length > 0 ? <AddOwnTime tests={ownTests} onChanged={onChanged} /> : null}
    </>
  );
}

function Waiting({
  result,
  test,
  page,
  onChanged,
}: {
  result: FitnessResult;
  test: FitnessTest | undefined;
  page: AthleteFitness;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!test) return null;

  async function act(fn: 'confirm_fitness_result' | 'remove_fitness_result') {
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc(fn, { p_result_id: result.id });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    await onChanged();
  }

  return (
    <View style={styles.item}>
      <ThemedText type="small">
        {test.name} · {formatResult(test.kind, result.value, result.reps)} · {formatDateString(result.done_on)}
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      {page.can_coach ? (
        <Button title="Confirm" variant="secondary" onPress={() => act('confirm_fitness_result')} busy={busy} />
      ) : page.self ? (
        <Button title="Take it back" variant="secondary" onPress={() => act('remove_fitness_result')} busy={busy} />
      ) : null}
    </View>
  );
}

/** An athlete adds their own time in a test that allows it (1 km and 2 km). */
function AddOwnTime({ tests, onChanged }: { tests: FitnessTest[]; onChanged: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Button
        title={`Add your own ${tests.map((t) => t.name).join(' or ')} time`}
        variant="secondary"
        onPress={() => setOpen(true)}
      />
    );
  }
  return <OwnTimeForm tests={tests} onChanged={onChanged} />;
}

function OwnTimeForm({ tests, onChanged }: { tests: FitnessTest[]; onChanged: () => Promise<void> }) {
  const today = clubToday();
  const [testId, setTestId] = useState(tests[0].id);
  const [day, setDay] = useState(today);
  const [time, setTime] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const test = testOf(tests, testId) ?? tests[0];

  async function save() {
    const parsed = parseValue(test.kind, time);
    if ('problem' in parsed) {
      setError(parsed.problem);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('add_my_fitness_result', {
      p_test_id: test.id,
      p_done_on: day,
      p_value: parsed.value,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setTime('');
    await onChanged();
  }

  return (
    <Card>
      <ThemedText type="cardTitle">Add your own time</ThemedText>
      <ChipGroup
        oneLine
        options={tests.map((t) => ({ value: t.id, label: t.name }))}
        selected={[testId]}
        onToggle={setTestId}
      />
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
      <TextField
        label={`Time (${kindHint[test.kind]})`}
        value={time}
        onChangeText={setTime}
        placeholder="7:45"
        keyboardType="numbers-and-punctuation"
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Add the time" onPress={save} busy={busy} />
      <ThemedText type="small" themeColor="textSecondary">
        It shows as not checked until a coach confirms it.
      </ThemedText>
    </Card>
  );
}

function Results({
  page,
  tests,
  onChanged,
}: {
  page: AthleteFitness;
  tests: FitnessTest[];
  onChanged: () => Promise<void>;
}) {
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rows = page.results.filter((r) => testOf(tests, r.test_id));

  async function remove(id: string) {
    setRemoving(id);
    setError(null);
    const { error: rpcError } = await supabase.rpc('remove_fitness_result', { p_result_id: id });
    setRemoving(null);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    await onChanged();
  }

  if (rows.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
        No results yet.
      </ThemedText>
    );
  }
  return (
    <Card>
      <ErrorText>{error}</ErrorText>
      <View style={styles.list}>
        {rows.map((r) => {
          const test = testOf(tests, r.test_id)!;
          return (
            <View key={r.id} style={styles.item}>
              <ThemedText type="cardTitle">
                {test.name} · {formatResult(test.kind, r.value, r.reps)}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[formatDateString(r.done_on), r.checked ? r.recorded_by_name : 'Not checked']
                  .filter(Boolean)
                  .join(' · ')}
              </ThemedText>
              {page.can_coach ? (
                <ConfirmDelete
                  title="Remove"
                  warning={`Remove ${page.athlete_name.split(' ')[0]}’s ${test.name} result? It can’t be brought back.`}
                  confirmTitle="Remove the result"
                  onConfirm={() => remove(r.id)}
                  busy={removing === r.id}
                />
              ) : null}
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  words: { flex: 1, gap: Spacing.half },
  item: { gap: Spacing.half },
  empty: { textAlign: 'center', paddingVertical: Spacing.four },
});
