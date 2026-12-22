import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FieldRow } from '@/components/columns';
import { DateField } from '@/components/date-field';
import { PeoplePicker } from '@/components/people-picker';
import { Screen } from '@/components/screen';
import { SettingSwitch } from '@/components/setting-switch';
import { ThemedText } from '@/components/themed-text';
import { TimeField, TimeWheels } from '@/components/time-field';
import { Button, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatTime, parseTime } from '@/lib/clock';
import { clubToday } from '@/lib/club-time';
import { formatHours, parseHours } from '@/lib/community-hours';
import {
  DETAILS_MAX,
  fetchOpportunities,
  fetchOpportunityAdults,
  parsePlaces,
  PLACE_MAX,
  saveOpportunity,
  TITLE_MAX,
} from '@/lib/community-opportunities';
import { toDateString, parseDateString } from '@/lib/injuries';
import type { PickablePerson } from '@/lib/people-picker';

/** The hours between two clock times, to the nearest half hour, or null. */
export function hoursBetween(start: string | null, end: string | null) {
  if (!start || !end) return null;
  const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const length = minutes(end) - minutes(start);
  if (length <= 0) return null;
  return Math.max(0.5, Math.round(length / 30) / 2);
}

function dayAfter(day: string, days: number) {
  const date = parseDateString(day);
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

/**
 * Post an opportunity, or change one that hasn't started: what it is, when
 * and where, the hours it gives and how many places. One run by someone
 * outside the club names who runs it, and takes under 18s only when a club
 * adult with a current Working With Children Check will be there.
 */
export default function PostOpportunityScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState('');
  const [details, setDetails] = useState('');
  const [day, setDay] = useState(dayAfter(clubToday(), 7));
  const [startText, setStartText] = useState('');
  const [endText, setEndText] = useState('');
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);
  const [hours, setHours] = useState('');
  const [hoursTyped, setHoursTyped] = useState(false);
  const [places, setPlaces] = useState('');
  const [outside, setOutside] = useState(false);
  const [organiser, setOrganiser] = useState('');
  const [adult, setAdult] = useState<PickablePerson | null>(null);
  const [adultName, setAdultName] = useState<string | null>(null);
  const [adults, setAdults] = useState<PickablePerson[]>([]);
  const [ready, setReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    fetchOpportunityAdults()
      .then((list) => {
        if (!stale) setAdults(list.map((a) => ({ id: a.id, name: a.full_name })));
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, []);

  // Changing one: start from what it says now.
  useEffect(() => {
    if (!id) return;
    let stale = false;
    fetchOpportunities()
      .then((data) => {
        if (stale) return;
        const o = data?.opportunities.find((x) => x.id === id);
        if (!o || o.started || o.cancelled || !data?.can_post) {
          setError('This opportunity can’t be changed any more.');
          return;
        }
        setTitle(o.title);
        setPlace(o.place);
        setDetails(o.details ?? '');
        setDay(o.day);
        setStartText(formatTime(o.start_time));
        setEndText(formatTime(o.end_time));
        setHours(formatHours(o.hours));
        setHoursTyped(true);
        setPlaces(o.places === null ? '' : String(o.places));
        setOutside(o.outside);
        setOrganiser(o.organiser ?? '');
        setAdultName(o.supervisor_name);
        setReady(true);
      })
      .catch(() => setError('This opportunity couldn’t be loaded. Go back and try again.'));
    return () => {
      stale = true;
    };
  }, [id]);

  // The adult already named, once the list of adults has loaded.
  const chosenAdult = adult ?? (adultName ? (adults.find((a) => a.name === adultName) ?? null) : null);

  const start = startText.trim() ? parseTime(startText) : null;
  const end = endText.trim() ? parseTime(endText) : null;
  const suggested = hoursBetween(start, end);
  const hoursShown = hoursTyped ? hours : suggested === null ? '' : formatHours(suggested);

  async function save() {
    if (title.trim().length < 3) return setError('Give it a name, such as “Junior clinic helpers”.');
    if (place.trim().length < 2) return setError('Say where it is.');
    if (!start || !end) return setError('Enter when it starts and finishes, such as 9:00 am.');
    if (end <= start) return setError('It has to finish after it starts.');
    const amount = parseHours(hoursShown);
    if (amount === null) return setError('Enter the hours each athlete is given, in half hours, such as 2.');
    const limit = parsePlaces(places);
    if (limit === undefined) return setError('Enter how many places there are, or leave it empty for no limit.');
    if (outside && organiser.trim().length < 2) return setError('Say who runs it.');

    setSaving(true);
    setError(null);
    const failure = await saveOpportunity({
      id: id ?? null,
      title,
      details,
      place,
      day,
      start,
      end,
      hours: amount,
      places: limit,
      outside,
      organiser,
      supervisorId: chosenAdult?.id ?? null,
    });
    setSaving(false);
    if (failure) return setError(failure);
    router.back();
  }

  if (!ready) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Change opportunity' }} />
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          <ErrorText>{error}</ErrorText>
          <Button title={id ? 'Save changes' : 'Post'} onPress={save} busy={saving} />
        </>
      }>
      <Stack.Screen options={{ title: id ? 'Change opportunity' : 'Post an opportunity' }} />
      <FieldRow>
        <TextField
          label="What it is"
          value={title}
          onChangeText={setTitle}
          placeholder="Such as Junior clinic helpers"
          maxLength={TITLE_MAX}
        />
        <TextField
          label="Where"
          value={place}
          onChangeText={setPlace}
          placeholder="Such as the club courts"
          maxLength={PLACE_MAX}
        />
      </FieldRow>
      <DateField
        label="Day"
        value={day}
        onChange={setDay}
        quickPicks={[
          { label: 'Tomorrow', days: 1 },
          { label: 'In a week', days: 7 },
        ]}
      />
      <View style={styles.block}>
        <View style={styles.times}>
          <View style={styles.flex}>
            <TimeField
              label="Starts"
              value={startText}
              startAt="09:00"
              open={picking === 'start'}
              onToggle={() => setPicking((p) => (p === 'start' ? null : 'start'))}
              onChange={setStartText}
            />
          </View>
          <View style={styles.flex}>
            <TimeField
              label="Finishes"
              value={endText}
              startAt={start ?? '11:00'}
              open={picking === 'end'}
              onToggle={() => setPicking((p) => (p === 'end' ? null : 'end'))}
              onChange={setEndText}
            />
          </View>
        </View>
        {picking ? (
          <TimeWheels
            label={picking === 'start' ? 'Starts' : 'Finishes'}
            value={picking === 'start' ? startText : endText}
            startAt={picking === 'start' ? '09:00' : (start ?? '11:00')}
            onChange={picking === 'start' ? setStartText : setEndText}
            onDone={() => setPicking(null)}
          />
        ) : null}
      </View>
      <View style={styles.times}>
        <View style={styles.flex}>
          <TextField
            label="Hours for each athlete"
            value={hoursShown}
            onChangeText={(text) => {
              setHoursTyped(true);
              setHours(text);
            }}
            placeholder="Such as 2"
            keyboardType="numbers-and-punctuation"
            maxLength={4}
          />
        </View>
        <View style={styles.flex}>
          <TextField
            label="Places"
            value={places}
            onChangeText={setPlaces}
            placeholder="No limit"
            keyboardType="number-pad"
            maxLength={3}
          />
        </View>
      </View>
      <TextField
        label="Details (optional)"
        value={details}
        onChangeText={setDetails}
        placeholder="What to bring, who to find when you arrive"
        multiline
        maxLength={DETAILS_MAX}
      />
      <View style={styles.switchRow}>
        <ThemedText type="small" style={styles.flex}>
          Run by someone outside the club
        </ThemedText>
        <SettingSwitch
          label="Run by someone outside the club"
          value={outside}
          onValueChange={setOutside}
        />
      </View>
      {outside ? (
        <TextField
          label="Who runs it"
          value={organiser}
          onChangeText={setOrganiser}
          placeholder="Such as City Fun Run"
          maxLength={PLACE_MAX}
        />
      ) : null}
      <PeoplePicker
        label={outside ? 'Club adult who will be there' : 'Club adult who will be there (optional)'}
        hint={
          outside
            ? 'Under 18s can sign up only when you name a club adult with a current Working With Children Check. They see who signed up. The organiser gets nothing from the app.'
            : 'They see who signed up. Only adults with a current Working With Children Check are listed.'
        }
        people={adults}
        selected={chosenAdult ? [chosenAdult] : []}
        onAdd={(person) => setAdult(person)}
        onRemove={() => {
          setAdult(null);
          setAdultName(null);
        }}
        max={1}
        noneChosen={outside ? 'Nobody named: athletes 18 and over only.' : 'Nobody named.'}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: Spacing.two,
  },
  times: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
});
