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
import { formatTime } from "@/lib/clock";
import {
  countsByPerson,
  deleteTourTask,
  fetchRoster,
  parseTourTime,
  saveTourTask,
  shareOut,
  shortDay,
  tourDays,
  type TourRoster,
} from "@/lib/tours";

/**
 * For the team's managers: add or change a task (one-off on a day, or daily
 * for every day of the tour, with an optional time), share its days out
 * across chosen people in turn, or delete it (TOUR-3, TOUR-4).
 */
export default function TourTaskScreen() {
  const { tour, team, id } = useLocalSearchParams<{
    tour: string;
    team: string;
    id?: string;
  }>();
  const [roster, setRoster] = useState<TourRoster | null>(null);
  const [title, setTitle] = useState("");
  const [repeats, setRepeats] = useState<"once" | "daily">("once");
  const [onDay, setOnDay] = useState<string | null>(null);
  const [time, setTime] = useState("");
  const [people, setPeople] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState<string | null>(null);

  useEffect(() => {
    fetchRoster(tour, team)
      .then((r) => {
        setRoster(r);
        const task = r?.tasks.find((t) => t.id === id);
        if (task) {
          setTitle(task.title);
          setRepeats(task.repeats);
          setOnDay(task.on_day);
          setTime(formatTime(task.at_time));
        } else if (r) {
          setOnDay(r.tour.starts_on);
        }
      })
      .catch((e: Error) => setError(e.message));
  }, [tour, team, id]);

  if (!roster)
    return <Screen>{error ? <ErrorText>{error}</ErrorText> : null}</Screen>;

  const counts = countsByPerson(roster);

  async function save() {
    const atTime = parseTourTime(time);
    if (!title.trim())
      return setError("Give the task a name, such as Pick up ice.");
    if (atTime === undefined)
      return setError(
        "Give the time as hours and minutes, such as 7:30 am, or leave it empty.",
      );
    setBusy("save");
    setError(null);
    const failure = await saveTourTask({
      tourId: tour,
      teamId: team,
      id: id ?? null,
      title,
      repeats,
      onDay,
      atTime,
    });
    setBusy(null);
    if (failure) return setError(failure);
    router.back();
  }

  async function share() {
    if (!id) return;
    if (people.length === 0) return setError("Choose who to share it out to.");
    setBusy("share");
    setError(null);
    const failure = await shareOut(id, people);
    setBusy(null);
    if (failure) return setError(failure);
    setShared(
      `Shared out to ${people.length} ${people.length === 1 ? "person" : "people"}, in turn.`,
    );
    setRoster(await fetchRoster(tour, team));
  }

  async function remove() {
    if (!id) return;
    setBusy("delete");
    const failure = await deleteTourTask(id);
    setBusy(null);
    if (failure) return setError(failure);
    router.back();
  }

  return (
    <Screen>
      <TextField
        label="Task"
        value={title}
        onChangeText={setTitle}
        placeholder="Such as Collect the team bag"
        maxLength={60}
      />
      <ChipGroup
        label="How often"
        options={[
          { value: "once", label: "One day" },
          { value: "daily", label: "Every day of the tour" },
        ]}
        selected={[repeats]}
        onToggle={setRepeats}
      />
      {repeats === "once" ? (
        <ChipGroup
          label="Day"
          options={tourDays(roster.tour.starts_on, roster.tour.ends_on).map(
            (d) => ({ value: d, label: shortDay(d) }),
          )}
          selected={onDay ? [onDay] : []}
          onToggle={setOnDay}
        />
      ) : null}
      <TextField
        label="Time (optional)"
        value={time}
        onChangeText={setTime}
        placeholder="Such as 7:30 am"
        autoCapitalize="none"
        maxLength={8}
      />
      <ErrorText>{error}</ErrorText>
      <Button
        title={id ? "Save" : "Add task"}
        onPress={save}
        busy={busy === "save"}
      />

      {id ? (
        <>
          <ChipGroup
            label="Share out to"
            options={roster.people.map((p) => ({
              value: p.id,
              label: counts.get(p.id)
                ? `${p.name} (${counts.get(p.id)})`
                : p.name,
            }))}
            selected={people}
            onToggle={(p) =>
              setPeople((list) =>
                list.includes(p) ? list.filter((x) => x !== p) : [...list, p],
              )
            }
          />
          <ThemedText type="small" themeColor="textSecondary">
            Gives each day that isn’t done or skipped to the people chosen, in
            turn, in the order you picked them. The number is how many days of
            tour tasks each person has. They accept each one.
          </ThemedText>
          {shared ? <ThemedText type="small">{shared}</ThemedText> : null}
          <Button
            title="Share out"
            variant="secondary"
            onPress={share}
            busy={busy === "share"}
          />
          <ConfirmDelete
            red
            title="Delete task"
            warning="This deletes the task and every day of it, with who had it."
            confirmTitle="Delete task"
            onConfirm={remove}
            busy={busy === "delete"}
          />
        </>
      ) : null}
    </Screen>
  );
}
