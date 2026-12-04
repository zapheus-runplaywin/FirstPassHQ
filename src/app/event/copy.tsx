import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useEventTargets } from '@/lib/event-targets';
import { supabase } from '@/lib/supabase';
import {
  eventScopeLabels,
  eventScopes,
  manageErrorMessage,
  type EventScope,
} from '@/lib/team-events';
import { refreshEvents, useEvent } from '@/lib/use-events';

type Action = 'copy' | 'move';

/**
 * Copies or moves an event made in the app, or this and following or all
 * events of its weekly repeat, to another squad, team or calendar kept in the
 * app (Matt, 4 December 2026). Moving needs the right to change it where it
 * is and takes only weeks that haven't started; a coach copies to a club
 * calendar as a suggestion. The database checks it all
 * (copy_or_move_events).
 */
export default function CopyEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = useEvent(id);
  const { targets, loaded } = useEventTargets();
  const [action, setAction] = useState<Action | null>(null);
  const [scope, setScope] = useState<EventScope>('one');
  const [targetKey, setTargetKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (event === undefined || !loaded) return <Screen>{null}</Screen>;
  const details = event?.teamEvent;
  if (!event || !details || event.pending) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          {done ?? 'This event is no longer on the calendar.'}
        </ThemedText>
        {done ? <Button title="Back to the calendar" onPress={() => router.dismissTo('/calendar')} /> : null}
      </Screen>
    );
  }

  const weekly = !!details.seriesId;
  // Moving needs the right to change it where it is, and an event that hasn't started.
  const canMove = details.canManage && event.start > new Date();
  const chosenAction: Action = canMove ? (action ?? 'copy') : 'copy';
  const here = (t: { teamId: string | null; calendarId: string | null }) =>
    details.hqCalendarId ? t.calendarId === details.hqCalendarId : t.teamId === details.teamId;
  // Only admins move onto a club calendar; others copy there as a suggestion.
  const choices = targets.filter((t) => (chosenAction === 'move' ? !here(t) && !t.suggest : true));
  const target = choices.find((t) => t.key === targetKey) ?? null;

  if (choices.length === 0 && !done) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          There’s nowhere you can put this event. A squad’s or team’s coaches and managers add its
          events, and admins add the club’s.
        </ThemedText>
      </Screen>
    );
  }

  async function go() {
    if (!target || !details) return;
    setBusy(true);
    setError(null);
    const { data, error: failed } = await supabase.rpc('copy_or_move_events', {
      p_id: details.id,
      p_from_calendar: !!details.hqCalendarId,
      p_scope: weekly ? scope : 'one',
      p_move: chosenAction === 'move',
      p_team_id: target.teamId,
      p_calendar_id: target.calendarId,
    });
    setBusy(false);
    if (failed) {
      setError(manageErrorMessage(failed.message));
      return;
    }
    const n = typeof data === 'number' ? data : 1;
    const events = n === 1 ? 'the event' : `${n} events`;
    setDone(
      chosenAction === 'move'
        ? `Moved ${events} to ${target.label}.`
        : target.suggest
          ? `Suggested ${events} for ${target.label}. An admin adds them to the calendar.`
          : `Copied ${events} to ${target.label}.`,
    );
    refreshEvents(chosenAction === 'move' ? event!.id : undefined);
  }

  if (done) {
    return (
      <Screen>
        <Stack.Screen options={{ title: chosenAction === 'move' ? 'Moved' : 'Copied' }} />
        <Card>
          <ThemedText type="smallBold">{done}</ThemedText>
        </Card>
        {chosenAction === 'move' ? (
          <Button title="Back to the calendar" onPress={() => router.dismissTo('/calendar')} />
        ) : (
          <Button title="Done" onPress={() => router.back()} />
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: canMove ? 'Copy or move' : 'Copy to another calendar' }} />
      <ThemedText type="smallBold">{event.title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        On {event.calendarName}
      </ThemedText>

      {canMove ? (
        <ChipGroup
          label="Copy or move"
          options={[
            { value: 'copy', label: 'Copy' },
            { value: 'move', label: 'Move' },
          ]}
          selected={[chosenAction]}
          onToggle={(next) => {
            setAction(next as Action);
            setTargetKey(null);
          }}
        />
      ) : null}

      <View style={styles.block}>
        <ChipGroup
          label={chosenAction === 'move' ? 'Move it to' : 'Copy it to'}
          options={choices.map((t) => ({ value: t.key, label: t.label }))}
          selected={target ? [target.key] : []}
          onToggle={(key) => setTargetKey(key === targetKey ? null : key)}
        />
        {target?.suggest ? (
          <ThemedText type="small" themeColor="textSecondary">
            It goes to an admin as a suggestion, and is on that calendar once they add it.
          </ThemedText>
        ) : null}
      </View>

      {weekly ? (
        <View style={styles.block}>
          <ChipGroup
            label="Which weeks"
            options={eventScopes.map((s) => ({ value: s, label: eventScopeLabels[s] }))}
            selected={[scope]}
            onToggle={(next) => setScope(next as EventScope)}
          />
        </View>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        {chosenAction === 'move'
          ? 'Only weeks that haven’t started move. Weeks that have already happened stay where they are.'
          : weekly
            ? 'Cancelled weeks are left out. Several weeks stay one weekly event in their new home.'
            : 'The copy keeps the name, day, times, place and note.'}
      </ThemedText>

      <Button
        title={chosenAction === 'move' ? 'Move it' : target?.suggest ? 'Suggest it' : 'Copy it'}
        busy={busy}
        disabled={!target || busy}
        onPress={go}
      />
      {error ? <ErrorText>{error}</ErrorText> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: Spacing.two,
  },
});
