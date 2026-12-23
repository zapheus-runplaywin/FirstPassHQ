import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { FieldRow } from '@/components/columns';
import { DateField } from '@/components/date-field';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { useAbsenceReasons } from '@/lib/absences';
import { useAuth } from '@/lib/auth';
import { clubToday } from '@/lib/club-time';
import { supabase } from '@/lib/supabase';

/** An athlete, or their parent or guardian, tells the club they'll be away. */
export default function ReportAbsenceScreen() {
  const { session } = useAuth();
  const { id, name, day } = useLocalSearchParams<{ id: string; name?: string; day?: string }>();
  const today = clubToday();
  // Opened from a session on the calendar, the dates start on that session's day.
  const start = day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : today;
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(start);
  const { reasons } = useAbsenceReasons(true);
  const [category, setCategory] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const self = id === session?.user.id;

  async function save() {
    // Until the club's reasons have loaded, it isn't known whether one is needed.
    if (reasons === null) return;
    if (!category && reasons.length) {
      setError('Choose a reason.');
      return;
    }
    setSaving(true);
    setError(null);
    const { error: saveError } = await supabase.rpc('report_absence', {
      p_athlete_id: id,
      p_from: from,
      p_to: to < from ? from : to,
      p_category_id: category,
      p_reason: reason,
    });
    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    router.back();
  }

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        {self
          ? 'Tell your coaches and managers you’ll be away, or were away. Your parents or guardians see it too.'
          : `Tell ${name || 'your athlete'}’s coaches and managers they’ll be away, or were away. ${
              name || 'They'
            } and their other parents or guardians see it too.`}
      </ThemedText>
      <FieldRow>
        <DateField
          label="First day away"
          value={from}
          onChange={(next) => {
            setFrom(next);
            if (to < next) setTo(next);
          }}
          quickPicks={[
            { label: 'Today', days: 0 },
            { label: 'Tomorrow', days: 1 },
            { label: 'Yesterday', days: -1 },
          ]}
        />
        <DateField
          label="Last day away"
          value={to}
          earliest={from}
          onChange={setTo}
          quickPicks={[
            { label: 'Today', days: 0 },
            { label: 'Tomorrow', days: 1 },
            { label: 'In a week', days: 7 },
          ]}
        />
      </FieldRow>
      {from < today ? (
        // ATT-9: an absence is explained only when it was reported before the register was taken.
        <ThemedText type="small" themeColor="textSecondary">
          If a coach has already taken the register for a session on these days, that session stays
          an unexplained absence. Report absences before the session where you can.
        </ThemedText>
      ) : null}
      {reasons?.length ? (
        <ChipGroup
          label="Reason"
          options={reasons.map((r) => ({ value: r.id, label: r.name }))}
          selected={category ? [category] : []}
          onToggle={setCategory}
        />
      ) : null}
      <TextField
        label="Details (optional)"
        value={reason}
        onChangeText={setReason}
        placeholder="For example, school camp"
        maxLength={200}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Coaches, managers, the committee and admins see the reason and details. Leave out medical
        details. If you’re injured, report it under Injuries instead: injured athletes still come
        along to support the team.
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      {/* Waits for the club's reasons, so a quick tap can't save without one. */}
      <Button title="Report absence" onPress={save} busy={saving || reasons === null} />
    </Screen>
  );
}
