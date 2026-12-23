import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AttendanceRegister } from '@/components/attendance-register';
import { Columns } from '@/components/columns';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CalendarEvent } from '@/lib/calendar';
import { useAwayOn } from '@/lib/absences';
import { dayInName, matchesForName, recentWithoutRegister } from '@/lib/attendance-events';
import {
  filledFromAbsences,
  marksToSave,
  unmarkedCount,
  withReportedAbsences,
} from '@/lib/attendance';
import { useAuth } from '@/lib/auth';
import { clubToday } from '@/lib/club-time';
import { useSquads } from '@/lib/club';
import { formatDateTime, formatDay, formatSentAt, isToday } from '@/lib/format';
import { useLedGroups } from '@/lib/messages';
import { supabase } from '@/lib/supabase';
import type { AttendanceMark } from '@/lib/types';
import { useAttendanceEvents } from '@/lib/use-attendance-events';
import { useEvent } from '@/lib/use-events';
import { teamLabel, topGroups, useTeams } from '@/lib/use-teams';

type NearbySession = { id: string; name: string; held_at: string; taken_by_name: string | null };

/** The chosen group: a squad or team id, or the whole club. */
const CLUB = 'club';

/** An event counts as happening now from an hour before it starts until 30 minutes after it ends. */
const BEFORE_START_MS = 60 * 60 * 1000;
const AFTER_END_MS = 30 * 60 * 1000;

export default function TakeAttendanceScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  // Nobody marks themselves (ACC-19): an admin who is also an athlete is marked by someone else.
  const myId = session?.user.id ?? null;
  // Opened from a session on the calendar: its squad or team (or the whole
  // club) and the session itself start chosen. Only a group this member is
  // offered below can be chosen this way, and the database checks the save.
  const params = useLocalSearchParams<{ team?: string; event?: string }>();
  const startEvent = useEvent(params.event);
  const teams = useTeams();
  // The squads and teams the member coaches or manages; every one for admins.
  const ledGroups = useLedGroups(teams);
  const ledIds = new Set(ledGroups.map((t) => t.id));
  // Any current squad can be chosen for whole-squad events (or team, without squads).
  const otherSquads = topGroups(teams).filter((t) => !ledIds.has(t.id));
  const usesSquads = useSquads();
  const [choice, setChoice] = useState<string | null>(null);
  const [editedName, setEditedName] = useState<string | null>(null);
  const [chosenEvent, setChosenEvent] = useState<CalendarEvent | null>(null);
  // "Not a calendar event": the register is linked to no event.
  const [noEvent, setNoEvent] = useState(false);
  // The day in the session's name that the member said isn't the event's.
  const [notThatDay, setNotThatDay] = useState<string | null>(null);
  // The session the register was opened from counts as chosen, until another
  // group is picked.
  const [linkOff, setLinkOff] = useState(false);
  const linked = linkOff ? null : (startEvent ?? null);
  const [takenAt] = useState(() => new Date());
  // The marks made by hand: everyone starts unmarked (see `register` below).
  const [marks, setMarks] = useState<AttendanceMark[] | null>(null);
  const [nearby, setNearby] = useState<NearbySession[]>([]);
  // The session is one line once it's known (see `folded` below), unless the member opens or closes it.
  const [sessionOpen, setSessionOpen] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Coaches and managers who lead one group start with it chosen.
  const offered =
    params.team === CLUB ||
    (!!params.team && (ledIds.has(params.team) || otherSquads.some((t) => t.id === params.team)));
  const selected =
    choice ?? (offered ? params.team! : null) ?? (ledGroups.length === 1 ? ledGroups[0].id : null);
  const team =
    selected && selected !== CLUB ? (teams.find((t) => t.id === selected) ?? null) : null;
  const typedName = editedName ?? '';
  const today = clubToday();
  const opened = chosenEvent ?? linked;
  // The group's events, and which already have a register (one for each event, ATT-10).
  const { events: groupEvents, taken } = useAttendanceEvents(
    selected
      ? { club: selected === CLUB, teamId: team?.id ?? null, teamName: team?.name ?? null }
      : null,
    opened ? [opened.id] : [],
    editedName !== null ? dayInName(typedName, today) : null,
  );
  const recent = recentWithoutRegister(groupEvents, new Set(taken.keys()), takenAt);
  const eventNow = happeningNow(groupEvents, takenAt);

  // The event on now is suggested as the session until something else is chosen.
  const picked = noEvent ? null : opened;
  const event = noEvent ? null : (picked ?? eventNow);
  const name = editedName ?? event?.title ?? '';
  // A register already taken for the chosen event: open that one instead.
  const takenFor = event ? (taken.get(event.id) ?? null) : null;
  // A day in a typed name: is it that day's event?
  const match =
    editedName !== null
      ? matchesForName(groupEvents, editedName, today, new Set(taken.keys()))
      : null;
  const suggestions =
    match && match.day !== notThatDay ? match.events.filter((e) => e.id !== event?.id) : [];
  const heldAt = (event?.start ?? takenAt).toISOString();
  const teamId = selected === CLUB ? null : selected;
  const { notes: away, reportedAway: allAway } = useAwayOn(teamId, heldAt, !!selected);
  // Their own line stays not marked, even when they reported themselves away.
  const reportedAway = allAway.filter((id) => id !== myId);
  // What the screen shows and saves: athletes reported away that day start as
  // Absent, until someone marks them by hand. Worked out each time, so it
  // follows the session's day when another event is chosen.
  const register = marks ? withReportedAbsences(marks, reportedAway) : null;
  const filled = marks ? filledFromAbsences(marks, reportedAway) : [];

  // The athletes in the chosen squad, team or club on the session's day, all
  // unmarked: an athlete added to the team after it isn't on the register
  // (ATT-11). Marks already made stay when another event is chosen.
  useEffect(() => {
    if (!selected) return;
    let current = true;
    supabase
      .rpc('attendance_roster', {
        p_team_id: selected === CLUB ? null : selected,
        p_held_at: heldAt,
      })
      .then(({ data }) => {
        if (!current) return;
        const rows = (data as { profile_id: string; full_name: string | null }[] | null) ?? [];
        setMarks((before) => {
          const made = new Map((before ?? []).map((m) => [m.profile_id, m.present]));
          return rows.map((r) => ({ ...r, present: made.get(r.profile_id) ?? null }));
        });
      });
    return () => {
      current = false;
    };
  }, [selected, heldAt]);

  // Attendance already taken for this group within 3 hours.
  useEffect(() => {
    if (!selected) return;
    let current = true;
    supabase
      .rpc('nearby_attendance_sessions', {
        p_team_id: selected === CLUB ? null : selected,
        p_held_at: heldAt,
      })
      .then(({ data }) => {
        if (current) setNearby((data as NearbySession[] | null) ?? []);
      });
    return () => {
      current = false;
    };
  }, [selected, heldAt]);

  // Who and what it's for, on one line with Change, so the athletes come
  // first. It folds by itself only when the calendar says which session it
  // is, never under someone typing a name, and never while the event still
  // needs an answer.
  const settled = !!selected && !!name.trim() && !takenFor && suggestions.length === 0;
  const folded = settled && (sessionOpen === null ? !!event && editedName === null : !sessionOpen);
  const groupName = selected === CLUB ? 'Whole club' : team ? teamLabel(team, teams) : '';

  function choose(value: string) {
    setChoice(value);
    setSessionOpen(null);
    setChosenEvent(null);
    setNoEvent(false);
    setLinkOff(true);
    setMarks(null);
    setNearby([]);
    setError(null);
  }

  /** Not a calendar event: the name stays, and the register is for when it's taken. */
  function unlink() {
    setSessionOpen(true);
    setEditedName(name);
    setNoEvent(true);
    setChosenEvent(null);
  }

  /** Marking has begun: a calendar that loads late no longer folds the session and moves the athletes. */
  function settleSession() {
    if (sessionOpen === null) setSessionOpen(!folded);
  }

  function mark(profileId: string, present: boolean) {
    settleSession();
    setMarks((r) => r?.map((m) => (m.profile_id === profileId ? { ...m, present } : m)) ?? r);
  }

  /** Everyone not marked yet is here. Athletes filled in as Absent keep that mark. */
  function markRestPresent() {
    settleSession();
    const keep = new Set(filled);
    setMarks(
      (r) =>
        r?.map((m) =>
          m.present === null && !keep.has(m.profile_id) && m.profile_id !== myId
            ? { ...m, present: true }
            : m,
        ) ?? r,
    );
  }

  async function save() {
    if (!selected || !register) {
      setError('Choose who the attendance is for.');
      return;
    }
    if (!name.trim()) {
      setError('Name the session, for example Tuesday training.');
      return;
    }
    if (takenFor) {
      setError('Attendance has already been taken for this event. Open that record to change it.');
      return;
    }
    if (unmarkedCount(register, myId) > 0) {
      setError('Mark everyone present or absent first.');
      return;
    }
    setSaving(true);
    setError(null);
    const { data, error: saveError } = await supabase.rpc('save_attendance', {
      p_session_id: null,
      p_team_id: teamId,
      p_name: name,
      p_held_at: heldAt,
      p_marks: marksToSave(register, myId),
      p_event_key: event?.id ?? null,
    });
    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    router.replace({ pathname: '/attendance/[id]', params: { id: data as string } });
  }

  const unmarked = register ? unmarkedCount(register, myId) : 0;

  const registerPart = register ? (
    <>
      {filled.length > 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {filled.length === 1
            ? '1 athlete reported away is marked Absent for you.'
            : `${filled.length} athletes reported away are marked Absent for you.`}{' '}
          Tap the tick for anyone who came after all.
        </ThemedText>
      ) : null}
      <AttendanceRegister register={register} onChange={mark} away={away} ownId={myId} />
    </>
  ) : null;

  const footer = selected ? (
    <>
      <ErrorText>{error}</ErrorText>
      <ButtonRow>
        {unmarked > 0 ? (
          <Button title="Mark rest present" variant="secondary" onPress={markRestPresent} />
        ) : null}
        <Button title="Save" onPress={save} busy={saving} disabled={!register} />
      </ButtonRow>
    </>
  ) : null;

  // On a tablet on its side the session is on the left and the athletes on the right.
  if (folded) {
    return (
      <Screen wide footer={footer}>
        <Columns
          firstFlex={1}
          secondFlex={2}
          first={
            <>
              <Card style={styles.session}>
                <View style={styles.sessionText}>
                  <ThemedText type="smallBold">{name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {[groupName, event ? whenHeld(event.start) : null].filter(Boolean).join(', ')}
                  </ThemedText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Change the session"
                  onPress={() => setSessionOpen(true)}
                  style={styles.change}>
                  <ThemedText type="smallBold" style={{ color: theme.tint }}>
                    Change
                  </ThemedText>
                </Pressable>
              </Card>
              {nearby.length > 0 ? <NearbyWarning sessions={nearby} /> : null}
            </>
          }
          second={registerPart}
        />
      </Screen>
    );
  }

  return (
    <Screen wide footer={footer}>
      <Columns
        firstFlex={1}
        secondFlex={registerPart ? 2 : 0}
        first={
          <>
            <ChipGroup
              label={ledGroups.length > 0 ? 'Your squads and teams' : 'Who is it for?'}
              options={[
                ...ledGroups.map((t) => ({ value: t.id, label: teamLabel(t, teams) })),
                { value: CLUB, label: 'Whole club' },
              ]}
              selected={selected ? [selected] : []}
              onToggle={choose}
            />
            {otherSquads.length > 0 ? (
              <ChipGroup
                label={usesSquads ? 'Whole squad' : 'Another team'}
                options={otherSquads.map((t) => ({ value: t.id, label: teamLabel(t, teams) }))}
                selected={selected ? [selected] : []}
                onToggle={choose}
              />
            ) : null}

            {selected ? (
              <>
                <TextField
                  label="Session"
                  value={name}
                  onChangeText={setEditedName}
                  placeholder="For example, Tuesday training"
                  maxLength={100}
                />
                {event && !takenFor ? (
                  <View style={styles.linkRow}>
                    <ThemedText type="small" themeColor="textSecondary" style={styles.grow}>
                      {!picked && editedName === null
                        ? `Suggested from the calendar: “${event.title}” is on now, from ${formatSentAt(event.start)}.`
                        : `Linked to the calendar: “${event.title}”, ${formatDateTime(event.start)}.`}
                    </ThemedText>
                    <Pressable accessibilityRole="button" onPress={unlink} style={styles.link}>
                      <ThemedText type="smallBold" style={{ color: theme.tint }}>
                        Not a calendar event
                      </ThemedText>
                    </Pressable>
                  </View>
                ) : null}
                {event && takenFor ? (
                  <TakenNotice title={event.title} sessionId={takenFor} onDifferent={unlink} />
                ) : null}
                {suggestions.length > 0 ? (
                  <Card style={[styles.warning, { borderColor: theme.tint }]}>
                    <ThemedText type="cardTitle">
                      {suggestions.length === 1
                        ? `Is this “${suggestions[0].title}” on ${formatDateTime(suggestions[0].start)}?`
                        : `Is this one of these events on ${formatDay(suggestions[0].start)}?`}
                    </ThemedText>
                    {suggestions.map((e) => (
                      <Button
                        key={e.id}
                        title={
                          suggestions.length === 1
                            ? 'Yes, link it'
                            : `${e.title} · ${formatSentAt(e.start)}`
                        }
                        variant="secondary"
                        onPress={() => {
                          setChosenEvent(e);
                          setNoEvent(false);
                        }}
                      />
                    ))}
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setNotThatDay(match!.day)}
                      style={styles.link}>
                      <ThemedText type="smallBold" style={{ color: theme.tint }}>
                        {suggestions.length === 1 ? 'No, it’s not that event' : 'None of these'}
                      </ThemedText>
                    </Pressable>
                  </Card>
                ) : null}
                {recent.length > 0 ? (
                  <ChipGroup
                    label="Recent events without attendance"
                    options={recent.map((e) => ({
                      value: e.id,
                      label: `${e.title} · ${formatSentAt(e.start)}`,
                    }))}
                    selected={event ? [event.id] : []}
                    onToggle={(id) => {
                      setChosenEvent(recent.find((e) => e.id === id) ?? null);
                      setNoEvent(false);
                      setEditedName(null);
                      setSessionOpen(null);
                    }}
                  />
                ) : null}

                {sessionOpen && settled ? (
                  <Button title="Done" variant="secondary" onPress={() => setSessionOpen(false)} />
                ) : null}

                {nearby.length > 0 ? <NearbyWarning sessions={nearby} /> : null}
              </>
            ) : null}
          </>
        }
        second={registerPart}
      />
    </Screen>
  );
}

/** "today 6:00 pm", or the full day and time of a session on another day. */
function whenHeld(start: Date) {
  return isToday(start) ? `today ${formatSentAt(start)}` : formatDateTime(start);
}

/** Two sessions this close together are unlikely, so check it isn't a duplicate. */
function NearbyWarning({ sessions }: { sessions: NearbySession[] }) {
  const theme = useTheme();
  return (
    <Card style={[styles.warning, { borderColor: theme.attention }]}>
      <StatusLine text="Attendance may already have been taken" tone="attention" />
      {sessions.map((s) => (
        <View key={s.id} style={styles.nearby}>
          <ThemedText type="small">
            {s.taken_by_name ?? 'Someone'} took attendance for “{s.name}” at{' '}
            {formatSentAt(new Date(s.held_at))}. Two sessions within 3 hours of each other is
            unusual.
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace({ pathname: '/attendance/[id]', params: { id: s.id } })}
            style={styles.link}>
            <ThemedText type="smallBold" style={{ color: theme.tint }}>
              Open that record
            </ThemedText>
          </Pressable>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        If this really is a different session, carry on and save it.
      </ThemedText>
    </Card>
  );
}

/**
 * The group's event happening at the moment, if any: from an hour before it
 * starts until 30 minutes after it ends. The group's own event comes before a
 * club one.
 */
function happeningNow(events: CalendarEvent[], now: Date) {
  const happening = events.filter(
    (e) =>
      e.start.getTime() - BEFORE_START_MS <= now.getTime() &&
      now.getTime() <= e.end.getTime() + AFTER_END_MS,
  );
  return happening.find((e) => !e.clubWide) ?? happening[0] ?? null;
}

/** One register for each calendar event (ATT-10): this one already has one. */
function TakenNotice({
  title,
  sessionId,
  onDifferent,
}: {
  title: string;
  sessionId: string;
  onDifferent: () => void;
}) {
  const theme = useTheme();
  return (
    <Card style={[styles.warning, { borderColor: theme.attention }]}>
      <StatusLine text="Attendance has already been taken for this event" tone="attention" />
      <ThemedText type="small">
        “{title}” has its attendance record. Open it to change any marks, or choose another event
        below.
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace({ pathname: '/attendance/[id]', params: { id: sessionId } })}
        style={styles.link}>
        <ThemedText type="smallBold" style={{ color: theme.tint }}>
          Open that record
        </ThemedText>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onDifferent} style={styles.link}>
        <ThemedText type="smallBold" style={{ color: theme.tint }}>
          It’s a different session, not from the calendar
        </ThemedText>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  warning: {
    borderWidth: 1,
    gap: Spacing.two,
  },
  session: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  sessionText: {
    flex: 1,
    minWidth: 0,
  },
  change: {
    minHeight: 44,
    justifyContent: 'center',
    paddingLeft: Spacing.two,
  },
  nearby: {
    gap: Spacing.one,
  },
  link: {
    paddingVertical: Spacing.one,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  grow: {
    flexShrink: 1,
  },
});
