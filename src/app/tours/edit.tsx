import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import {
  Button,
  ChipGroup,
  ConfirmDelete,
  ErrorText,
  TextField,
} from "@/components/ui";
import { WeekDateField } from "@/components/week-date-field";
import { deleteTour, fetchTours, saveTour } from "@/lib/tours";
import { useTeamList } from "@/lib/use-teams";

/**
 * For admins: a tour's name, first and last day, and touring teams, picked
 * from this season's teams. The teams' managers then add the tasks (TOUR-1).
 */
export default function TourEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { teams } = useTeamList();
  const [name, setName] = useState("");
  const [startsOn, setStartsOn] = useState<string | null>(null);
  const [endsOn, setEndsOn] = useState<string | null>(null);
  const [teamIds, setTeamIds] = useState<string[]>([]);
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
        }
        setLoaded(true);
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);

  const newest = Math.max(0, ...teams.map((t) => t.season));
  const choices = teams
    .filter((t) => t.kind === "team" && t.season === newest)
    .map((t) => ({ value: t.id, label: t.name }));

  async function save() {
    if (!name.trim())
      return setError("Give the tour a name, such as Nationals.");
    if (!startsOn || !endsOn) return setError("Choose the first and last day.");
    if (endsOn < startsOn)
      return setError("The last day can’t be before the first day.");
    if (teamIds.length === 0)
      return setError("Choose at least one touring team.");
    setBusy(true);
    setError(null);
    const failure = await saveTour({
      id: id ?? null,
      name,
      startsOn,
      endsOn,
      teamIds,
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
    <Screen>
      <TextField
        label="Tour name"
        value={name}
        onChangeText={setName}
        placeholder="Such as Nationals"
        maxLength={60}
      />
      <WeekDateField
        label="First day"
        value={startsOn}
        onChange={(day) => {
          setStartsOn(day);
          if (day && (!endsOn || endsOn < day)) setEndsOn(day);
        }}
        emptyLabel="Choose a day"
        clearLabel="Clear"
      />
      <WeekDateField
        label="Last day"
        value={endsOn}
        onChange={setEndsOn}
        emptyLabel="Choose a day"
        clearLabel="Clear"
      />
      {choices.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          This season has no teams yet. Name teams in Squads and teams first.
        </ThemedText>
      ) : (
        <ChipGroup
          label="Touring teams"
          options={choices}
          selected={teamIds}
          onToggle={(team) =>
            setTeamIds((ids) =>
              ids.includes(team)
                ? ids.filter((t) => t !== team)
                : [...ids, team],
            )
          }
        />
      )}
      <ThemedText type="small" themeColor="textSecondary">
        Each team’s managers add its tasks and give them out. Moving the days
        adds or drops days of daily tasks.
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      <Button title={id ? "Save" : "Set up tour"} onPress={save} busy={busy} />
      {id ? (
        <ConfirmDelete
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
