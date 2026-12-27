import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { UsualDates } from '@/components/round-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText } from '@/components/ui';
import { datesToSave, usualDates, type UsualDate } from '@/lib/assessments';
import { supabase } from '@/lib/supabase';

/** Adds the usual dates, on suggested days, to a round that is already open and has none. */
export default function UsualDatesScreen() {
  const { round, from, to } = useLocalSearchParams<{ round: string; from: string; to: string }>();
  const [changed, setChanged] = useState<Record<string, Partial<UsualDate>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dates = usualDates(from, to, changed);
  const chosen = datesToSave(dates);

  async function save() {
    setBusy(true);
    setError(null);
    const { error: saveError } = await supabase.rpc('admin_add_selection_dates', { p_round_id: round, p_dates: chosen });
    setBusy(false);
    if (saveError) setError(saveError.message);
    else router.back();
  }

  return (
    <Screen
      footer={
        <>
          <ErrorText>{error}</ErrorText>
          <Button
            title={chosen.length === 1 ? 'Add 1 date' : `Add ${chosen.length} dates`}
            onPress={save}
            busy={busy}
            disabled={chosen.length === 0}
          />
        </>
      }>
      <ThemedText type="small" themeColor="textSecondary">
        Suggested from the round’s first and last day. Tap one to change it or leave it out. The selectors
        and admins get a to-do from a week before each, until an admin marks it done.
      </ThemedText>
      <UsualDates
        dates={dates}
        onChange={(date, change) => setChanged((all) => ({ ...all, [date]: { ...all[date], ...change } }))}
      />
    </Screen>
  );
}
