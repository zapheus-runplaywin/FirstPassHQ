import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ConfirmDelete, ErrorText } from '@/components/ui';
import {
  fetchCommunityHoursReminder,
  REMINDER_DAYS,
  sendCommunityHoursReminder,
  stopCommunityHoursReminder,
  type CommunityHoursReminder,
} from '@/lib/community-hours';
import { formatDateString } from '@/lib/injuries';

/** Such as "6 athletes have hours left to log", or members once coaches or managers have hours. */
export function reminderCount(n: number, noun: 'athlete' | 'member' = 'athlete') {
  return `${n} ${n === 1 ? `${noun} has` : `${noun}s have`} hours left to log`;
}

/**
 * The reminder an admin sends to athletes with community hours left to log
 * (docs/specs/community-hours.md, CH-20): when they choose, for as long as
 * they choose, and stopped whenever they like. Nothing sends it by itself.
 */
export function CommunityHoursReminderCard({
  noun = 'athlete',
}: {
  /** "member" once community hours apply to coaches or managers too (CH-22). */
  noun?: 'athlete' | 'member';
} = {}) {
  const [reminder, setReminder] = useState<CommunityHoursReminder | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [days, setDays] = useState<number>(14);
  const [busy, setBusy] = useState<'send' | 'stop' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setReminder(await fetchCommunityHoursReminder());
    } catch {
      setReminder(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function run(name: 'send' | 'stop', action: () => Promise<string | null>) {
    setBusy(name);
    setError(null);
    const failure = await action();
    setBusy(null);
    if (failure) setError(failure);
    else setChoosing(false);
    await load();
  }

  if (!reminder) return null;
  const showing = reminder.id !== null && reminder.ends_on !== null;

  return (
    <Card>
      {showing ? (
        <>
          <StatusLine
            text={`A reminder is showing until ${formatDateString(reminder.ends_on!)}`}
            tone="attention"
            bold
          />
          <ThemedText type="small" themeColor="textSecondary">
            {reminderCount(reminder.athletes, noun)} and still have the to-do.
            {reminder.sent_by_name && reminder.sent_on
              ? ` Sent by ${reminder.sent_by_name} on ${formatDateString(reminder.sent_on)}.`
              : ''}
          </ThemedText>
        </>
      ) : (
        <>
          <ThemedText type="smallBold">{reminderCount(reminder.athletes, noun)}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Nobody is reminded unless you send a reminder.
          </ThemedText>
        </>
      )}
      <ErrorText>{error}</ErrorText>
      {choosing ? (
        <>
          <ThemedText type="small">
            Each of them gets a to-do to log their hours, and so do the parents of under 18s. It goes
            when they have logged enough, or after the time you choose.
          </ThemedText>
          <ChipGroup
            oneLine
            options={REMINDER_DAYS.map((d) => ({ value: String(d.value), label: d.label }))}
            selected={[String(days)]}
            onToggle={(value) => setDays(Number(value))}
          />
          <Button
            title="Send the reminder"
            busy={busy === 'send'}
            onPress={() => run('send', () => sendCommunityHoursReminder(days))}
          />
          <Button title="Not now" variant="secondary" onPress={() => setChoosing(false)} />
        </>
      ) : (
        <>
          {reminder.athletes > 0 ? (
            <Button
              title={showing ? 'Send a new reminder' : 'Remind them'}
              variant="secondary"
              onPress={() => setChoosing(true)}
            />
          ) : null}
          {showing ? (
            <ConfirmDelete
              title="Stop the reminder"
              warning="The to-do goes for everyone who still has it. You can send a new reminder whenever you like."
              confirmTitle="Stop it now"
              onConfirm={() => run('stop', stopCommunityHoursReminder)}
              busy={busy === 'stop'}
            />
          ) : null}
        </>
      )}
    </Card>
  );
}
