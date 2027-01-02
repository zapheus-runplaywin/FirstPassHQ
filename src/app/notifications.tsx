import { useState } from 'react';

import { RowGroup } from '@/components/row-group';
import { Screen } from '@/components/screen';
import { SwitchRow } from '@/components/switch-row';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useNotificationKinds } from '@/lib/notification-kinds';
import { openNotificationSettings, useNotificationChoices, type DailyReminders } from '@/lib/push';
import { hasRole } from '@/lib/roles';

const REMINDERS: { value: DailyReminders; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'both', label: 'Both' },
];

/**
 * Notifications, from Me & Help: a switch for each kind of notification the
 * member can get (PUSH-5), and what always comes because it's about safety
 * (PUSH-12). Each saves as it changes. A switch stops only the notification:
 * the to-do or message is still in the app. A member under 18 sets their own;
 * a parent's copies come whatever the child or the parent turns off.
 */
export default function NotificationsScreen() {
  const { profile } = useAuth();
  const kinds = useNotificationKinds();
  const { choices, reminders, failed, permission, load, save, saveReminders } = useNotificationChoices();
  const [error, setError] = useState<string | null>(null);

  async function change(saving: Promise<void>) {
    setError(null);
    try {
      await saving;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t save that. Try again.');
    }
  }

  if (profile?.status !== 'approved') {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          You can choose your notifications once the club has approved you.
        </ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      {permission === 'denied' ? (
        <Card>
          <ThemedText type="cardTitle">Your phone is blocking notifications</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            None can reach you, safety ones included, until you allow them in your phone’s settings.
          </ThemedText>
          <Button title="Open phone settings" variant="secondary" onPress={openNotificationSettings} />
        </Card>
      ) : null}
      <Card>
        <ThemedText type="cardTitle">Safety always comes through</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {hasRole(profile, 'guardian')
            ? 'Concerns, injuries and medical details, checks, consents, and your copies of messages to your child can’t be turned off.'
            : 'Concerns, injuries and medical details, wellbeing and Working With Children Checks can’t be turned off.'}
        </ThemedText>
      </Card>
      <ErrorText>{error}</ErrorText>
      {failed ? (
        <>
          <ErrorText>Your choices didn’t load.</ErrorText>
          <Button title="Try again" variant="secondary" onPress={load} />
        </>
      ) : (
        <RowGroup>
          {kinds.flatMap(({ kind, title, detail }) => [
            <SwitchRow
              key={kind}
              title={title}
              detail={detail}
              value={choices ? (choices[kind] ?? true) : null}
              onChange={(next) => change(save(kind, next))}
            />,
            kind === 'check_ins' && choices && (choices.check_ins ?? true) ? (
              <Card key="reminders">
                <ChipGroup
                  label="Remind me"
                  options={REMINDERS}
                  selected={[reminders]}
                  onToggle={(next) => change(saveReminders(next))}
                />
                <ThemedText type="small" themeColor="textSecondary">
                  Morning is 7 am and afternoon is 4 pm, club time.
                </ThemedText>
              </Card>
            ) : null,
          ])}
        </RowGroup>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        Turning one off stops it on your phone only: it’s still in the app. Nothing is sent between 8 pm and
        7 am club time; it arrives at 7 am instead.
      </ThemedText>
    </Screen>
  );
}
