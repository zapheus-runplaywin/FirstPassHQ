import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SaveStateLine } from '@/components/chat-group-settings';
import { Screen } from '@/components/screen';
import { SettingSwitch } from '@/components/setting-switch';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipGroup } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useClub } from '@/lib/club';
import { saveClubProfile, savedLook, useLatestClubSettings } from '@/lib/club-settings';
import { CLUB_TIME_ZONES, clubToday, timeZoneLabel } from '@/lib/club-time';
import { formatDateString } from '@/lib/injuries';
import { errorText, useSaveOnChange } from '@/lib/save-on-change';
import { supabase } from '@/lib/supabase';

/**
 * Administration > Club options: how the club is set up, apart from its look
 * and features. Whether members join a squad first, whether physios get
 * messages sent to the whole club, and the club's time zone, which decides
 * the club's "today" everywhere. Each setting saves the moment it changes,
 * like Club features (Matt, 1 December 2026).
 */
export default function ClubOptionsScreen() {
  const club = useClub();
  const settings = useLatestClubSettings(club.reload);
  const { state, save } = useSaveOnChange();

  // The club's latest settings, for a save that runs after a render.
  const clubRef = useRef(club);
  useEffect(() => {
    clubRef.current = club;
  }, [club]);

  /** Squads and time zone as changed here, until the club's settings catch up. */
  const [squads, setSquads] = useState<boolean | null>(null);
  const [timeZone, setTimeZone] = useState<string | null>(null);
  const shownSquads = squads ?? club.squads;
  const shownZone = timeZone ?? club.timeZone;
  /** Whether physios get messages sent to the whole club. Off unless an admin turns it on. Null while loading. */
  const [physioMessages, setPhysioMessages] = useState<boolean | null>(null);
  /** Whether an admin can also be an athlete. Off unless an admin turns it on (Matt, 1 December 2026). Null while loading. */
  const [adminAthletes, setAdminAthletes] = useState<boolean | null>(null);
  /** The squads setting the page opened with, to say what changing it does. */
  const [openedSquads, setOpenedSquads] = useState<boolean | null>(null);

  useEffect(() => {
    supabase
      .rpc('physios_get_club_messages')
      .then(({ data }) => setPhysioMessages(data === true));
    supabase.rpc('admins_can_be_athletes').then(({ data }) => setAdminAthletes(data === true));
  }, []);
  const ready = settings === 'loaded';
  if (ready && openedSquads === null) setOpenedSquads(club.squads);

  // A zone saved some other way is still shown, so it stays choosable.
  const zones = CLUB_TIME_ZONES.some((z) => z.value === club.timeZone)
    ? CLUB_TIME_ZONES
    : [...CLUB_TIME_ZONES, { value: club.timeZone, label: timeZoneLabel(club.timeZone) }];

  function changeSquads(on: boolean) {
    if (!ready) return;
    const before = shownSquads;
    setSquads(on);
    save(
      async () => {
        const latest = clubRef.current;
        // The name, colours, logo, feature and chat reaction switches go back as saved: this page doesn't change them.
        const failure = await saveClubProfile(
          savedLook(latest.profile),
          latest.features,
          on,
          latest.chatReactions,
        );
        if (!failure) await latest.reload();
        return failure;
      },
      () => setSquads(before),
    );
  }

  function changePhysios(on: boolean) {
    const before = physioMessages;
    setPhysioMessages(on);
    save(
      () => errorText(supabase.rpc('admin_set_physios_get_club_messages', { p_on: on })),
      () => setPhysioMessages(before),
    );
  }

  function changeAdminAthletes(on: boolean) {
    const before = adminAthletes;
    setAdminAthletes(on);
    save(
      () => errorText(supabase.rpc('admin_set_admins_can_be_athletes', { p_on: on })),
      () => setAdminAthletes(before),
    );
  }

  function changeZone(zone: string) {
    if (!ready || zone === shownZone) return;
    const before = shownZone;
    setTimeZone(zone);
    save(
      async () => {
        const failure = await errorText(supabase.rpc('admin_set_club_timezone', { p_timezone: zone }));
        if (!failure) await clubRef.current.reload();
        return failure;
      },
      () => setTimeZone(before),
    );
  }

  return (
    <Screen header={<SaveStateLine state={state} settings={settings} />}>
      <View style={styles.section}>
        <ThemedText type="smallBold">Squads</ThemedText>
        <Card style={styles.row}>
          <View style={styles.rowText}>
            <ThemedText type="smallBold">Members join a squad first</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {shownSquads
                ? 'New members join a squad. At selections, admins name teams from it with final team athletes and training partners.'
                : 'Members join a team straight away, as a final team athlete or training partner. There are no squads.'}
            </ThemedText>
          </View>
          <SettingSwitch
            label="Members join a squad first"
            value={shownSquads}
            disabled={!ready}
            onValueChange={changeSquads}
          />
        </Card>
        {openedSquads !== null && shownSquads !== openedSquads ? (
          <ThemedText type="small" themeColor="textSecondary">
            {shownSquads
              ? 'From now on, new teams are named from a squad. Teams you already have keep their members.'
              : 'Squads you already have stay until the season ends, and nobody is moved. From now on you add teams on their own, and the next season starts with this season’s teams.'}
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold">Physios</ThemedText>
        <Card style={styles.row}>
          <View style={styles.rowText}>
            <ThemedText type="smallBold">Physios get club messages</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Physios always get messages sent to Physios and to the squads and teams they’re
              in. Turn this on to also send them messages sent to everyone in the club.
            </ThemedText>
          </View>
          <SettingSwitch
            label="Physios get club messages"
            value={physioMessages ?? false}
            disabled={physioMessages === null}
            onValueChange={changePhysios}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold">Admins</ThemedText>
        <Card style={styles.row}>
          <View style={styles.rowText}>
            <ThemedText type="smallBold">Admins can also be athletes</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Off: nobody can be an admin and an athlete. On: another admin can give an admin the
              Athlete role, or an athlete the Admin role, for members 18 or over. An admin who plays
              can read every member’s records, including their teammates’, so think about it as a
              club first.
            </ThemedText>
          </View>
          <SettingSwitch
            label="Admins can also be athletes"
            value={adminAthletes ?? false}
            disabled={adminAthletes === null}
            onValueChange={changeAdminAthletes}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold">Time zone</ThemedText>
        <Card style={styles.zone}>
          <ThemedText type="small" themeColor="textSecondary">
            The club’s day starts at midnight here. It decides “today” everywhere in the app: check-ins,
            due dates, when cards and checks run out, birthdays, quiet hours for notifications and the
            dates on notices.
          </ThemedText>
          <ChipGroup
            label="Where the club is"
            options={zones.map((z) => ({ value: z.value, label: z.label.split(' (')[0] }))}
            selected={[shownZone]}
            onToggle={changeZone}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {timeZoneLabel(shownZone)}. Today there is {formatDateString(clubToday(new Date(), shownZone))}.
          </ThemedText>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  rowText: {
    flex: 1,
    gap: Spacing.half,
  },
  zone: {
    gap: Spacing.two,
  },
});
