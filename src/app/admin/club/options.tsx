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
import { MONTHS } from '@/lib/season-start';
import { supabase } from '@/lib/supabase';
import {
  ADULT_FLAG_ROLES,
  adultFlagsGoTo,
  readFlagRoutes,
  toggleFlagRole,
  type AdultFlagRole,
  type WellbeingFlagRoutes,
} from '@/lib/wellbeing-flags';

/** A committee member an admin can name to get adults' flags. */
type CommitteeChoice = { id: string; full_name: string; can_act: boolean };

/**
 * Administration > Club options: how the club is set up, apart from its look
 * and features. Whether members join a squad first, whether physios get
 * messages sent to the whole club, and the club's time zone, which decides
 * the club's "today" everywhere, the month its season starts, and who gets wellbeing flags (Matt,
 * 2 December 2026; any of seven roles for adults, 8 December 2026). Each setting saves the moment it changes,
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
  /** The month the club's season starts. Null while loading. */
  const [startMonth, setStartMonth] = useState<number | null>(null);
  /** Whether an admin has chosen that month: until then it's May, and May can be picked too. */
  const [startChosen, setStartChosen] = useState(true);
  /** Where wellbeing flags go. Null while loading. */
  const [flagRoutes, setFlagRoutes] = useState<WellbeingFlagRoutes | null>(null);
  /** The committee members who can be named for adults' flags. */
  const [committee, setCommittee] = useState<CommitteeChoice[]>([]);
  /** "A committee member" chosen, waiting for the admin to name one. */
  const [namingCommittee, setNamingCommittee] = useState(false);
  /** The squads setting the page opened with, to say what changing it does. */
  const [openedSquads, setOpenedSquads] = useState<boolean | null>(null);

  useEffect(() => {
    supabase
      .rpc('physios_get_club_messages')
      .then(({ data }) => setPhysioMessages(data === true));
    supabase.rpc('admins_can_be_athletes').then(({ data }) => setAdminAthletes(data === true));
    supabase
      .rpc('club_season_start_month')
      .then(({ data }) => setStartMonth(typeof data === 'number' ? data : null));
    supabase.rpc('club_season_start_chosen').then(({ data }) => setStartChosen(data !== false));
    supabase.rpc('wellbeing_flag_routes').then(({ data }) => setFlagRoutes(readFlagRoutes(data)));
    supabase
      .rpc('wellbeing_flag_committee_choices')
      .then(({ data }) => setCommittee(Array.isArray(data) ? (data as CommitteeChoice[]) : []));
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

  function changeFlagRoutes(next: WellbeingFlagRoutes) {
    const before = flagRoutes;
    setFlagRoutes(next);
    save(
      () =>
        errorText(
          supabase.rpc('admin_set_wellbeing_flags', {
            p_adult_roles: next.adultRoles,
            p_committee_member: next.committeeMember,
            p_include_under_18: next.includeUnder18,
          }),
        ),
      () => setFlagRoutes(before),
    );
  }

  /**
   * A role switched on or off. "A committee member" saves once the admin
   * names one; the last role chosen stays on.
   */
  function toggleFlagRoleOn(role: AdultFlagRole) {
    if (!flagRoutes) return;
    if (role === 'committee_member' && !flagRoutes.adultRoles.includes(role)) {
      setNamingCommittee(!namingCommittee);
      return;
    }
    const next = toggleFlagRole(flagRoutes, role);
    if (next) changeFlagRoutes(next);
  }

  function nameCommitteeMember(id: string) {
    if (!flagRoutes) return;
    setNamingCommittee(false);
    const withRole = flagRoutes.adultRoles.includes('committee_member')
      ? flagRoutes
      : toggleFlagRole(flagRoutes, 'committee_member');
    if (withRole) changeFlagRoutes({ ...withRole, committeeMember: id });
  }

  function changeStartMonth(value: string) {
    const month = Number(value);
    if (startMonth === null || (startChosen && month === startMonth)) return;
    const before = startMonth;
    const chosenBefore = startChosen;
    setStartMonth(month);
    setStartChosen(true);
    save(
      () => errorText(supabase.rpc('admin_set_season_start_month', { p_month: month })),
      () => {
        setStartMonth(before);
        setStartChosen(chosenBefore);
      },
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
        <ThemedText type="section">Squads</ThemedText>
        <Card style={styles.row}>
          <View style={styles.rowText}>
            <ThemedText type="cardTitle">Members join a squad first</ThemedText>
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
        <ThemedText type="section">Physios</ThemedText>
        <Card style={styles.row}>
          <View style={styles.rowText}>
            <ThemedText type="cardTitle">Physios get club messages</ThemedText>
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

      {club.features.checkIns ? (
        <View style={styles.section}>
          <ThemedText type="section">Wellbeing flags</ThemedText>
          <Card style={styles.zone}>
            <ThemedText type="small" themeColor="textSecondary">
              A check-in score of 2 or less flags the athlete. Their coaches always see it. Choose
              who else gets flags, the day and lowest score only, and a to-do for anyone flagged on
              3 days in 7.
            </ThemedText>
            <ChipGroup<AdultFlagRole>
              label="Adults’ flags go to"
              options={ADULT_FLAG_ROLES}
              selected={
                flagRoutes
                  ? namingCommittee
                    ? [...flagRoutes.adultRoles, 'committee_member']
                    : flagRoutes.adultRoles
                  : []
              }
              onToggle={toggleFlagRoleOn}
            />
            {flagRoutes && (namingCommittee || flagRoutes.adultRoles.includes('committee_member')) ? (
              committee.length > 0 ? (
                <ChipGroup<string>
                  label="Which committee member"
                  options={committee.map((c) => ({
                    value: c.id,
                    label: c.can_act ? c.full_name : `${c.full_name} (no check)`,
                  }))}
                  selected={flagRoutes.committeeMember ? [flagRoutes.committeeMember] : []}
                  onToggle={nameCommitteeMember}
                />
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  The club has no committee members to name yet.
                </ThemedText>
              )
            ) : null}
            {flagRoutes ? (
              <ThemedText type="small" themeColor="textSecondary">
                {adultFlagsGoTo(
                  flagRoutes,
                  committee.find((c) => c.id === flagRoutes.committeeMember)?.full_name,
                )}
              </ThemedText>
            ) : null}
          </Card>
          <Card style={styles.row}>
            <View style={styles.rowText}>
              <ThemedText type="cardTitle">Under 18s: also include physios</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Under 18s’ flags always go to the Child Safety Officer.
              </ThemedText>
            </View>
            <SettingSwitch
              label="Under 18s: also include physios"
              value={flagRoutes?.includeUnder18 ?? false}
              disabled={flagRoutes === null}
              onValueChange={(includeUnder18) =>
                flagRoutes && changeFlagRoutes({ ...flagRoutes, includeUnder18 })
              }
            />
          </Card>
        </View>
      ) : null}

      <View style={styles.section}>
        <ThemedText type="section">Admins</ThemedText>
        <Card style={styles.row}>
          <View style={styles.rowText}>
            <ThemedText type="cardTitle">Admins can also be athletes</ThemedText>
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
        <ThemedText type="section">Season start</ThemedText>
        <Card style={styles.zone}>
          <ThemedText type="small" themeColor="textSecondary">
            “This season” in the Attendance and Session plans reports starts on the first day of
            this month.
          </ThemedText>
          <ChipGroup
            label="The season starts in"
            options={MONTHS.map((name, i) => ({ value: String(i + 1), label: name }))}
            selected={startMonth === null || !startChosen ? [] : [String(startMonth)]}
            onToggle={changeStartMonth}
          />
          {startChosen ? null : (
            <ThemedText type="small">
              Not chosen yet. Reports use May until you choose.
            </ThemedText>
          )}
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="section">Time zone</ThemedText>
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
