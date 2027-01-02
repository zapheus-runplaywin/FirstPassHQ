import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, TextField } from '@/components/ui';
import { DateField } from '@/components/date-field';
import { RepeatField } from '@/components/repeat-field';
import { useFeature } from '@/lib/club';
import { saveDailyAction } from '@/lib/daily-actions';
import { deleteTask, loadTask, saveTask } from '@/lib/personal-tasks';

/**
 * Adds one of the member's own tasks, or changes one (`id`) or marks it done.
 * Marking it done here deletes it, and the note under the button says so.
 * While the club has Daily streaks on, a new task can repeat instead, which
 * makes it a daily action (TODO-8).
 */
export function TaskForm({ id = null }: { id?: string | null }) {
  const [title, setTitle] = useState('');
  const [dueOn, setDueOn] = useState<string | null>(null);
  const canRepeat = useFeature('dailyStreaks') && !id;
  // The days it repeats on, or null for a task done once.
  const [days, setDays] = useState<number[] | null>(null);
  const repeats = canRepeat && days !== null;
  const [loading, setLoading] = useState(!!id);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    loadTask(id).then((task) => {
      if (task) {
        setTitle(task.title);
        setDueOn(task.due_on);
      } else {
        setMissing(true);
      }
      setLoading(false);
    });
  }, [id]);

  async function save() {
    if (!title.trim()) {
      setError('Say what the task is.');
      return;
    }
    if (repeats && days.length === 0) {
      setError('Pick at least one day.');
      return;
    }
    setSaving(true);
    setError(null);
    const saveError = repeats
      ? await saveDailyAction(null, title, days)
      : await saveTask(id, title, dueOn);
    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    router.back();
  }

  async function markDone() {
    if (!id) return;
    setFinishing(true);
    setError(null);
    const deleteError = await deleteTask(id);
    setFinishing(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    router.back();
  }

  if (missing) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This task has been deleted.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      <TextField
        label="Task"
        value={title}
        onChangeText={setTitle}
        placeholder="For example, wash my training kit"
        maxLength={200}
        autoFocus={!id}
        editable={!loading}
        returnKeyType="done"
        onSubmitEditing={save}
      />
      {canRepeat ? <RepeatField days={days} onChange={setDays} once /> : null}
      {/* Waits for the task, so the week opens on its due date. */}
      {loading || repeats ? null : (
        <DateField
          label="Due"
          value={dueOn}
          onChange={setDueOn}
          emptyLabel="No due date"
          clearLabel="Remove due date"
        />
      )}
      <ThemedText type="small" themeColor="textSecondary">
        Only you can see your tasks. Your coaches, parents or guardians and the club’s admins can’t,
        and they can’t be shared or sent to anyone.
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      <Button title={id ? 'Save' : 'Add task'} onPress={save} busy={saving} disabled={loading} />
      {id ? (
        <>
          <Button
            title="Mark as done"
            variant="secondary"
            onPress={markDone}
            busy={finishing}
            disabled={loading || saving}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Marking it done deletes it, so it won’t be on your list any more.
          </ThemedText>
        </>
      ) : null}
    </Screen>
  );
}
