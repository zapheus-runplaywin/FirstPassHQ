import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import type { CalendarEvent } from '@/lib/calendar';
import { supabase } from '@/lib/supabase';
import { eventScopeLabels, eventScopes, manageErrorMessage, type EventScope } from '@/lib/team-events';
import { refreshEvents } from '@/lib/use-events';

type Asking = 'cancel' | 'remove' | 'restore' | 'decline' | null;

/**
 * What can be done with an event added in the app.
 *
 * A squad's or team's event, by its coaches and managers, and an event on a
 * calendar kept in the app, by admins: change it, cancel it (it stays on the
 * calendar, marked cancelled), put a cancelled one back, or remove one that
 * hasn't started. Each asks once more first, and a weekly event asks which
 * weeks, as Google and Outlook calendars do: this event, this and following
 * events, or all events.
 *
 * A suggestion for a calendar kept in the app: an admin adds it to the
 * calendar, changes it first, or declines it with a reason; the person who
 * suggested it changes it or takes it back while it waits, and clears it away
 * once declined.
 */
export function TeamEventManage({ event }: { event: CalendarEvent }) {
  const theme = useTheme();
  const { isAdmin } = useAuth();
  const details = event.teamEvent;
  const [asking, setAsking] = useState<Asking>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // When the page opened: what is offered doesn't change under the member's thumb.
  const [now] = useState(() => Date.now());
  if (!details) return null;
  // A declined suggestion can still be cleared away by the person who made it.
  const ownDeclined = event.pending === 'declined' && !!details.mine;
  if (!details.canManage && !ownDeclined) return null;

  const inApp = !!details.hqCalendarId;
  const weekly = details.seriesId !== null;
  const notStarted = event.start.getTime() > now;
  const rpc = {
    cancel: inApp ? 'cancel_hq_events' : 'cancel_team_events',
    restore: inApp ? 'restore_hq_events' : 'restore_team_events',
    remove: inApp ? 'remove_hq_events' : 'remove_team_events',
  } as const;

  async function run(key: string, call: () => PromiseLike<{ error: { message: string } | null }>, leave = false) {
    setBusy(key);
    setError(null);
    const { error: failed } = await call();
    setBusy(null);
    if (failed) {
      setError(manageErrorMessage(failed.message));
      return;
    }
    setAsking(null);
    refreshEvents(leave ? event.id : undefined);
    if (leave) router.back();
  }

  /** Cancels, brings back or removes the weeks `scope` reaches. */
  const act = (what: 'cancel' | 'restore' | 'remove', scope: EventScope) =>
    run(
      `${what}-${scope}`,
      () => supabase.rpc(rpc[what], { p_id: details.id, p_scope: scope }),
      // Removed, the event's page has nothing left to show.
      what === 'remove',
    );
  const decide = (accept: boolean) =>
    run(
      accept ? 'accept' : 'decline',
      () =>
        supabase.rpc('decide_event_suggestion', {
          p_id: details.id,
          p_accept: accept,
          p_reason: accept ? null : reason,
        }),
      // Declined, it leaves the admin's calendar; accepted, it stays to look at.
      !accept,
    );
  const change = () => router.push({ pathname: '/event/edit', params: { id: event.id } });

  if (asking === 'decline') {
    return (
      <Card style={styles.confirm} testID="event-confirm">
        <ThemedText type="smallBold">Decline this suggestion?</ThemedText>
        <ThemedText type="small">
          {details.createdByName ?? 'The person who suggested it'} sees your reason. Nobody else
          sees the suggestion.{weekly ? ' Every week of it is declined.' : ''}
        </ThemedText>
        <TextField
          label="Why"
          value={reason}
          maxLength={300}
          multiline
          placeholder="Such as The hall is booked that night"
          onChangeText={setReason}
        />
        <Button
          title="Decline it"
          variant="danger"
          busy={busy === 'decline'}
          disabled={busy !== null}
          onPress={() => {
            if (!reason.trim()) setError('Say why, so they know.');
            else decide(false);
          }}
        />
        <Button title="Go back" variant="secondary" disabled={busy !== null} onPress={() => setAsking(null)} />
        {error ? <ErrorText>{error}</ErrorText> : null}
      </Card>
    );
  }

  if (asking) {
    const what = asking;
    // A suggestion was never on the calendar, so taking it back needs fewer words.
    const suggestion = !!event.pending;
    const heading = {
      cancel: weekly ? 'Cancel a repeating event?' : 'Cancel this event?',
      restore: 'Put a repeating event back on?',
      remove: suggestion
        ? weekly
          ? 'Take back a repeating suggestion?'
          : 'Take this suggestion away?'
        : weekly
          ? 'Remove a repeating event?'
          : 'Remove this event?',
    }[what];
    const explain = {
      cancel: 'It stays on the calendar, marked cancelled, so everyone can see it’s off. You can put it back on later.',
      restore: 'It goes back on the calendar for everyone who sees it.',
      remove: suggestion
        ? 'It was never on the calendar, so nobody else notices.'
        : 'It comes off the calendar altogether, as if it was never added. Use this for an event added by mistake. To call one off, cancel it instead.',
    }[what];
    const single = {
      cancel: 'Cancel this one',
      restore: 'Put it back on',
      remove: suggestion ? 'Take this one away' : 'Remove this one',
    }[what];
    const variant = what === 'restore' ? 'primary' : 'danger';
    return (
      <Card style={styles.confirm} testID="event-confirm">
        <ThemedText type="smallBold">{heading}</ThemedText>
        <ThemedText type="small">{explain}</ThemedText>
        {weekly ? (
          <>
            <ThemedText type="small" themeColor="textSecondary">
              Weeks that have already happened stay as they were.
            </ThemedText>
            {eventScopes.map((scope, i) => (
              <Button
                key={scope}
                title={eventScopeLabels[scope]}
                variant={i === 0 ? variant : what === 'restore' ? 'secondary' : 'dangerOutline'}
                busy={busy === `${what}-${scope}`}
                disabled={busy !== null}
                onPress={() => act(what, scope)}
              />
            ))}
          </>
        ) : (
          <Button
            title={single}
            variant={variant}
            busy={busy === `${what}-one`}
            disabled={busy !== null}
            onPress={() => act(what, 'one')}
          />
        )}
        <Button
          title={what === 'cancel' ? 'Keep it on' : what === 'restore' ? 'Leave it cancelled' : 'Keep it'}
          variant="secondary"
          disabled={busy !== null}
          onPress={() => setAsking(null)}
        />
        {error ? <ErrorText>{error}</ErrorText> : null}
      </Card>
    );
  }

  // A suggestion waiting for an admin, as an admin sees it: the answer first.
  if (event.pending === 'suggested' && isAdmin) {
    return (
      <View style={styles.manage} testID="event-manage">
        <Button
          title={weekly ? 'Add every week to the calendar' : 'Add to the calendar'}
          busy={busy === 'accept'}
          disabled={busy !== null}
          onPress={() => decide(true)}
        />
        <View style={styles.row}>
          <View style={styles.flex}>
            <Button title="Change it first" variant="secondary" disabled={busy !== null} onPress={change} />
          </View>
          <View style={styles.flex}>
            <Button
              title="Decline"
              variant="secondary"
              disabled={busy !== null}
              onPress={() => {
                setError(null);
                setAsking('decline');
              }}
            />
          </View>
        </View>
        {weekly ? (
          <ThemedText type="small" themeColor="textSecondary">
            Changing it first adds the weeks you change, as you change them. The others keep waiting.
          </ThemedText>
        ) : null}
        {error ? <ErrorText>{error}</ErrorText> : null}
      </View>
    );
  }

  // The member's own suggestion: change it or take it back while it waits,
  // and clear it away once it's declined.
  if (event.pending) {
    return (
      <View style={styles.manage} testID="event-manage">
        <View style={styles.row}>
          {event.pending === 'suggested' ? (
            <View style={styles.flex}>
              <Button title="Change" variant="secondary" onPress={change} />
            </View>
          ) : null}
          <View style={styles.flex}>
            <Button
              title={event.pending === 'suggested' ? 'Take it back' : 'Clear it away'}
              variant="secondary"
              onPress={() => setAsking('remove')}
            />
          </View>
        </View>
        {error ? <ErrorText>{error}</ErrorText> : null}
      </View>
    );
  }

  return (
    <View style={styles.manage} testID="event-manage">
      <View style={styles.row}>
        <View style={styles.flex}>
          <Button title="Change" variant="secondary" onPress={change} />
        </View>
        <View style={styles.flex}>
          {event.cancelled ? (
            <Button
              title="Put it back on"
              variant="secondary"
              busy={busy === 'restore-one'}
              onPress={() => (weekly ? setAsking('restore') : act('restore', 'one'))}
            />
          ) : (
            <Button title="Cancel event" variant="secondary" onPress={() => setAsking('cancel')} />
          )}
        </View>
      </View>
      {notStarted ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setAsking('remove')}>
          <ThemedText type="small" style={{ color: theme.tint }}>
            Added by mistake? Remove it
          </ThemedText>
        </Pressable>
      ) : null}
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  manage: {
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
  confirm: {
    gap: Spacing.two,
  },
});
