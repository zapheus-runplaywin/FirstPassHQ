import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { FieldRow } from "@/components/columns";
import { DateField } from "@/components/date-field";
import { Screen } from "@/components/screen";
import { SettingSwitch } from "@/components/setting-switch";
import { ThemedText } from "@/components/themed-text";
import {
  Button,
  ChipGroup,
  ConfirmDelete,
  ErrorText,
  TextField,
} from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { deleteTour, fetchTours, saveTour } from "@/lib/tours";
import { useTeamList } from "@/lib/use-teams";

/**
 * For admins: a tour's name, first and last day, and touring squads and
 * teams, picked from this season's (TOUR-1, TOUR-12). The teams' managers
 * then add the tasks. Bring in athletes lets a team's head coach add
 * athletes from its squad (or outside it) for the tour's days (TOUR-10).
 */
export default function TourEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { teams } = useTeamList();
  const [name, setName] = useState("");
  const [startsOn, setStartsOn] = useState<string | null>(null);
  const [endsOn, setEndsOn] = useState<string | null>(null);
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [bringIn, setBringIn] = useState(false);
  const [outside, setOutside] = useState(false);
  const [before, setBefore] = useState("2");
  const [after, setAfter] = useState("1");
  const [loaded, setLoaded] = useState(!id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchTours()
      .then((tours) => {
        const tour = tours.find((t) => t.id === id);
        if (tour) {
          setName(tour.name);
          setStartsOn(tour.starts_on);
          setEndsOn(tour.ends_on);
          setTeamIds((tour.teams ?? []).map((t) => t.id));
          setBringIn(tour.bring_in ?? false);
          setOutside(tour.bring_in_outside ?? false);
          setBefore(String(tour.place_days_before ?? 2));
          setAfter(String(tour.place_days_after ?? 1));
        }
        setLoaded(true);
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);

  const newest = Math.max(0, ...teams.map((t) => t.season));
  const current = teams.filter((t) => t.season === newest);
  const teamChoices = current
    .filter((t) => t.kind === "team")
    .map((t) => ({ value: t.id, label: t.name }));
  const squadChoices = current
    .filter((t) => t.kind === "squad")
    .map((t) => ({ value: t.id, label: t.name }));
  const toggle = (team: string) =>
    setTeamIds((ids) =>
      ids.includes(team) ? ids.filter((t) => t !== team) : [...ids, team],
    );
  const anyTeam = teamIds.some((t) => teamChoices.some((c) => c.value === t));

  async function save() {
    if (!name.trim())
      return setError("Give the tour a name, such as Nationals.");
    if (!startsOn || !endsOn) return setError("Choose the first and last day.");
    if (endsOn < startsOn)
      return setError("The last day can’t be before the first day.");
    if (teamIds.length === 0)
      return setError("Choose at least one touring squad or team.");
    const daysBefore = Number(before);
    const daysAfter = Number(after);
    if (
      bringIn &&
      ![daysBefore, daysAfter].every((n) => Number.isInteger(n) && n >= 0 && n <= 7)
    )
      return setError("Days either side are 0 to 7.");
    setBusy(true);
    setError(null);
    const failure = await saveTour({
      id: id ?? null,
      name,
      startsOn,
      endsOn,
      teamIds,
      bringIn,
      bringInOutside: bringIn && outside,
      daysBefore: bringIn ? daysBefore : null,
      daysAfter: bringIn ? daysAfter : null,
    });
    setBusy(false);
    if (failure) return setError(failure);
    router.back();
  }

  async function remove() {
    if (!id) return;
    setBusy(true);
    const failure = await deleteTour(id);
    setBusy(false);
    if (failure) return setError(failure);
    router.back();
  }

  if (!loaded)
    return <Screen>{error ? <ErrorText>{error}</ErrorText> : null}</Screen>;

  return (
    <Screen
      footer={
        <>
          <ErrorText>{error}</ErrorText>
          <Button title={id ? "Save" : "Set up tour"} onPress={save} busy={busy} />
        </>
      }>
      <TextField
        label="Tour name"
        value={name}
        onChangeText={setName}
        placeholder="Such as Nationals"
        maxLength={60}
      />
      <FieldRow>
        <DateField
          label="First day"
          value={startsOn}
          onChange={(day) => {
            setStartsOn(day);
            if (day && (!endsOn || endsOn < day)) setEndsOn(day);
          }}
          clearLabel="Clear"
        />
        <DateField
          label="Last day"
          value={endsOn}
          earliest={startsOn ?? undefined}
          onChange={setEndsOn}
          clearLabel="Clear"
        />
      </FieldRow>
      {teamChoices.length + squadChoices.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          This season has no squads or teams yet. Set them up in Squads and
          teams first.
        </ThemedText>
      ) : (
        <>
          {teamChoices.length > 0 ? (
            <ChipGroup
              label="Touring teams"
              options={teamChoices}
              selected={teamIds}
              onToggle={toggle}
            />
          ) : null}
          {squadChoices.length > 0 ? (
            <ChipGroup
              label="Touring squads"
              options={squadChoices}
              selected={teamIds}
              onToggle={toggle}
            />
          ) : null}
        </>
      )}
      {anyTeam ? (
        <>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <ThemedText type="smallBold">Bring in athletes</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                A touring team’s head coach can add athletes from its squad
                for this tour, such as when some can’t make it. They keep their
                own team.
              </ThemedText>
            </View>
            <SettingSwitch
              label="Bring in athletes"
              value={bringIn}
              onValueChange={setBringIn}
            />
          </View>
          {bringIn ? (
            <>
              <View style={styles.row}>
                <View style={styles.rowText}>
                  <ThemedText type="smallBold">
                    Also from outside the squad
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Any athlete in this season’s squads and teams. Athletes
                    touring with another team on this tour are never offered.
                  </ThemedText>
                </View>
                <SettingSwitch
                  label="Also from outside the squad"
                  value={outside}
                  onValueChange={setOutside}
                />
              </View>
              <View style={styles.days}>
                <View style={styles.day}>
                  <TextField
                    label="Days before"
                    value={before}
                    onChangeText={setBefore}
                    keyboardType="number-pad"
                    maxLength={1}
                  />
                </View>
                <View style={styles.day}>
                  <TextField
                    label="Days after"
                    value={after}
                    onChangeText={setAfter}
                    keyboardType="number-pad"
                    maxLength={1}
                  />
                </View>
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                An athlete brought in is in the team from this many days
                before the first day to this many after the last.
              </ThemedText>
            </>
          ) : null}
        </>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        Each team’s managers add its tasks and give them out. Moving the days
        adds or drops days of daily tasks.
      </ThemedText>
      {id ? (
        <ConfirmDelete
          red
          title="Delete tour"
          warning="This deletes the tour with every team’s tasks and roster."
          confirmTitle="Delete tour"
          onConfirm={remove}
          busy={busy}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.three },
  rowText: { flex: 1, gap: Spacing.one },
  days: { flexDirection: "row", gap: Spacing.three },
  day: { flex: 1 },
});

