import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { RepeatField } from '@/components/repeat-field';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, TextField } from '@/components/ui';
import { EVERY_DAY } from '@/lib/daily-actions';
import { loadInjuryRehab, saveRehabExercise, type InjuryRehab } from '@/lib/rehab';

/** Adding an exercise to an injury's plan, or changing one (`exercise`). */
export default function RehabExerciseScreen() {
  const { id, exercise: exerciseId } = useLocalSearchParams<{ id: string; exercise?: string }>();
  const [rehab, setRehab] = useState<InjuryRehab | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [how, setHow] = useState('');
  const [days, setDays] = useState<number[]>(EVERY_DAY);
  const [busy, setBusy] = useState<'save' | 'another' | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadInjuryRehab(id).then(({ rehab: found, error: failed }) => {
      if (failed) setError(failed.message);
      const old = found?.plans
        .flatMap((p) => p.exercises)
        .find((e) => e.id === exerciseId && !e.stopped_on);
      if (old) {
        setName(old.name);
        setHow(old.how ?? '');
        setDays(old.days);
      }
      setRehab(found && (!exerciseId || old) ? found : null);
    });
  }, [id, exerciseId]);

  async function save(another: boolean) {
    if (!name.trim()) return setError('Name the exercise.');
    if (days.length === 0) return setError('Pick at least one day.');
    setBusy(another ? 'another' : 'save');
    setError(null);
    const failed = await saveRehabExercise(id, exerciseId ?? null, { name, how, days });
    setBusy(null);
    if (failed) return setError(failed.message);
    if (!another) return router.back();
    setSaved(name.trim());
    setName('');
    setHow('');
  }

  if (!rehab?.side) {
    return (
      <Screen>
        {error ? (
          <ErrorText>{error}</ErrorText>
        ) : (
          <ThemedText themeColor="textSecondary">
            {rehab === undefined ? 'Loading…' : 'This exercise isn’t available.'}
          </ThemedText>
        )}
      </Screen>
    );
  }

  const family = rehab.side === 'family';
  return (
    <Screen>
      <Stack.Screen options={{ title: exerciseId ? 'Change exercise' : 'Add an exercise' }} />
      {family ? (
        <ThemedText type="small" themeColor="textSecondary">
          Only add what a physio or doctor gave {rehab.athlete_name ?? 'them'}. It’s marked as added
          by the family, not checked by a club physio, and the club’s physios can see it.
        </ThemedText>
      ) : null}
      {saved ? <ThemedText type="smallBold">Added {saved}</ThemedText> : null}
      <TextField
        label="Exercise"
        placeholder="For example, Calf raises"
        value={name}
        onChangeText={setName}
        maxLength={100}
      />
      <TextField
        label="How to do it (optional)"
        placeholder="For example, 3 sets of 10, slow"
        value={how}
        onChangeText={setHow}
        maxLength={500}
        multiline
      />
      <RepeatField
        days={days}
        onChange={(next) => setDays(next ?? [])}
        hint={
          exerciseId
            ? 'A change starts today. What was done before stays as it was.'
            : 'It starts today, and runs until the review date: 2 weeks from now for new exercises.'
        }
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Save" onPress={() => save(false)} busy={busy === 'save'} disabled={busy !== null} />
      {exerciseId ? null : (
        <Button
          title="Save and add another"
          variant="secondary"
          onPress={() => save(true)}
          busy={busy === 'another'}
          disabled={busy !== null}
        />
      )}
    </Screen>
  );
}
