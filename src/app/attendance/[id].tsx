import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AttendanceRegister } from '@/components/attendance-register';
import { Columns } from '@/components/columns';
import { useListChanged, useScreenParams } from '@/components/list-detail';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow, Card, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAwayNotes } from '@/lib/absences';
import { marksToSave } from '@/lib/attendance';
import { dayInName, eventsOnDay } from '@/lib/attendance-events';
import { useAuth } from '@/lib/auth';
import type { CalendarEvent } from '@/lib/calendar';
import { clubDay, clubToday } from '@/lib/club-time';
import { formatDateTime } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { AttendanceMark, AttendanceSession } from '@/lib/types';
import { findEvent, useAttendanceEvents } from '@/lib/use-attendance-events';

export default function AttendanceSessionScreen() {
  const { id } = useScreenParams<{ id: string }>();
  const { session: auth } = useAuth();
  // Nobody changes their own mark (ACC-19); someone else does.
  const myId = auth?.user.id ?? null;
  // Beside the list on a tablet, the list shows the new count.
  const listChanged = useListChanged();
  const theme = useTheme();
  const [session, setSession] = useState<AttendanceSession | null | undefined>(undefined);
  // The calendar event the record is for (ATT-10), or null when it's linked to none.
  const [eventKey, setEventKey] = useState<string | null>(null);
  // The day the member said has no event this record is for.
  const [notThatDay, setNotThatDay] = useState<string | null>(null);
  const [linking, setLinking] = useState(false);
  const [register, setRegister] = useState<AttendanceMark[]>([]);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const away = useAwayNotes(
    session?.team_id ?? null,
    session?.held_at ?? null,
    !!session && (session.club_wide || !!session.team_id),
  );

  // The group's calendar events: the day in the record's name, or else the day
  // it was held, may have the event it was for.
  const group =
    session && (session.club_wide || session.team_id)
      ? { club: session.club_wide, teamId: session.team_id, teamName: session.team_name }
      : null;
  const named = session ? dayInName(session.name, clubToday()) : null;
  const day = session ? (named ?? clubDay(session.held_at)) : null;
  const {
    events,
    taken,
    loaded: eventsLoaded,
  } = useAttendanceEvents(
    group,
    eventKey ? [eventKey] : [],
    session?.can_edit && !eventKey ? day : null,
  );
  const linkedEvent = findEvent(events, eventKey);
  const suggestions =
    session?.can_edit && !eventKey && day && day !== notThatDay && !editing
      ? eventsOnDay(events, day).filter((e) => !taken.has(e.id))
      : [];

  const load = useCallback(async () => {
    const [sessionResult, registerResult, keyResult] = await Promise.all([
      supabase.rpc('attendance_sessions_list').eq('id', id).maybeSingle(),
      supabase.rpc('attendance_register', { p_session_id: id }),
      supabase.rpc('attendance_session_event_key', { p_session_id: id }),
    ]);
    const loaded = (sessionResult.data as AttendanceSession | null) ?? null;
    setSession(loaded);
    setEventKey((keyResult.data as string | null) ?? null);
    setName(loaded?.name ?? '');
    setRegister((registerResult.data as AttendanceMark[] | null) ?? []);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function mark(profileId: string, present: boolean) {
    setRegister((r) => r.map((m) => (m.profile_id === profileId ? { ...m, present } : m)));
  }

  async function save() {
    if (!session) return;
    if (!name.trim()) {
      setError('Name the session.');
      return;
    }
    setSaving(true);
    setError(null);
    const { error: saveError } = await supabase.rpc('save_attendance', {
      p_session_id: session.id,
      p_team_id: session.team_id,
      p_name: name,
      p_held_at: session.held_at,
      p_marks: marksToSave(register, myId),
    });
    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setEditing(false);
    await load();
    listChanged();
  }

  /** Links the record to the event: it moves to the event's time, and its marks stay. */
  async function link(event: CalendarEvent) {
    if (!session) return;
    setLinking(true);
    setError(null);
    const { error: linkError } = await supabase.rpc('save_attendance', {
      p_session_id: session.id,
      p_team_id: session.team_id,
      p_name: session.name,
      p_held_at: event.start.toISOString(),
      p_marks: [],
      p_event_key: event.id,
    });
    setLinking(false);
    if (linkError) {
      setError(linkError.message);
      return;
    }
    await load();
    listChanged();
  }

  async function cancel() {
    setEditing(false);
    setError(null);
    await load();
  }

  if (session === undefined) return null;
  if (session === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          This attendance record isn’t available.
        </ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      wide
      refreshing={refreshing}
      onRefresh={onRefresh}
      footer={
        editing ? (
          <>
            <ErrorText>{error}</ErrorText>
            <ButtonRow>
              <Button title="Cancel" variant="secondary" onPress={cancel} disabled={saving} />
              <Button title="Save changes" onPress={save} busy={saving} />
            </ButtonRow>
          </>
        ) : null
      }>
      <Columns
        firstFlex={1}
        secondFlex={2}
        first={
          <>
            <View style={styles.header}>
              {editing ? (
                <TextField label="Session" value={name} onChangeText={setName} maxLength={100} />
              ) : (
                <ThemedText type="subtitle" accessibilityRole="header">
                  {session.name}
                </ThemedText>
              )}
              <ThemedText themeColor="textSecondary">{session.team_name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatDateTime(new Date(session.held_at))}
                {session.taken_by_name ? ` · Taken by ${session.taken_by_name}` : ''}
              </ThemedText>
              {eventKey && eventsLoaded ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {linkedEvent
                    ? `From the calendar: “${linkedEvent.title}”`
                    : 'From the calendar: an event no longer on it'}
                </ThemedText>
              ) : null}
            </View>

            {suggestions.length > 0 ? (
              <Card style={[styles.ask, { borderColor: theme.tint }]}>
                <ThemedText type="cardTitle">
                  {suggestions.length === 1
                    ? `Is this the calendar event “${suggestions[0].title}” on ${formatDateTime(suggestions[0].start)}?`
                    : 'Is this one of these calendar events?'}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Linking it moves this record to the event’s time and keeps every mark. Each event
                  has one attendance record.
                </ThemedText>
                {suggestions.map((e) => (
                  <Button
                    key={e.id}
                    title={
                      suggestions.length === 1
                        ? 'Yes, link it'
                        : `${e.title} · ${formatDateTime(e.start)}`
                    }
                    variant="secondary"
                    busy={linking}
                    onPress={() => link(e)}
                  />
                ))}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setNotThatDay(day)}
                  style={styles.link}>
                  <ThemedText type="smallBold" style={{ color: theme.tint }}>
                    {suggestions.length === 1 ? 'No, it’s not that event' : 'None of these'}
                  </ThemedText>
                </Pressable>
              </Card>
            ) : null}
          </>
        }
        second={
          <>
            <AttendanceRegister
              register={register}
              onChange={editing ? mark : undefined}
              away={away}
              ownId={myId}
            />

            {editing ? null : <ErrorText>{error}</ErrorText>}
            {session.can_edit && !editing ? (
              <Button
                title="Change attendance"
                variant="secondary"
                onPress={() => setEditing(true)}
              />
            ) : null}
          </>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.one,
  },
  ask: {
    borderWidth: 1,
    gap: Spacing.two,
  },
  link: {
    paddingVertical: Spacing.one,
  },
});
