import { formatTime } from "@/lib/clock";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import { Button, ChipGroup, ErrorText } from "@/components/ui";
import {
  assignDay,
  countsByPerson,
  dayAction,
  dayState,
  dayStateLabel,
  fetchRoster,
  shortDay,
  skipDay,
  type TourRoster,
} from "@/lib/tours";

/**
 * For the team's managers: one day of a task. Give it to someone in the team
 * or someone else (they accept it afresh), take it back, mark it done, or
 * skip the day when plans change, such as the team eating out (TOUR-4, TOUR-5).
 */
export default function TourDayScreen() {
  const { tour, team, id } = useLocalSearchParams<{
    tour: string;
    team: string;
    id: string;
  }>();
  const [roster, setRoster] = useState<TourRoster | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setRoster(await fetchRoster(tour, team));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    fetchRoster(tour, team)
      .then(setRoster)
      .catch((e: Error) => setError(e.message));
  }, [tour, team]);

  const row = roster?.days.find((d) => d.id === id);
  const task = roster?.tasks.find((t) => t.id === row?.task_id);
  if (!roster || !row || !task)
    return <Screen>{error ? <ErrorText>{error}</ErrorText> : null}</Screen>;

  const state = dayState(row);
  const counts = countsByPerson(roster);

  async function run(key: string, call: Promise<string | null>, close = false) {
    setBusy(key);
    setError(null);
    const failure = await call;
    setBusy(null);
    if (failure) return setError(failure);
    if (close) router.back();
    else load();
  }

  return (
    <Screen>
      <ThemedText type="smallBold">
        {[shortDay(row.day), formatTime(task.at_time), task.title]
          .filter(Boolean)
          .join(" · ")}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {row.assignee_name ? `${row.assignee_name} · ` : ""}
        {dayStateLabel(row)}
      </ThemedText>
      <ErrorText>{error}</ErrorText>

      {state === "skipped" ? (
        <Button
          title="Put this day back"
          onPress={() => run("skip", skipDay(row.id, false))}
          busy={busy === "skip"}
        />
      ) : (
        <>
          <ChipGroup
            label={row.assignee_id ? "Give it to someone else" : "Give it to"}
            options={roster.people.map((p) => ({
              value: p.id,
              label: counts.get(p.id)
                ? `${p.name} (${counts.get(p.id)})`
                : p.name,
            }))}
            selected={row.assignee_id ? [row.assignee_id] : []}
            onToggle={(person) =>
              run(
                "assign",
                assignDay(row.id, person === row.assignee_id ? null : person),
                true,
              )
            }
          />
          <ThemedText type="small" themeColor="textSecondary">
            The number is how many days of tour tasks each person has. Tap the
            person who has it to take it back.
          </ThemedText>
          {row.assignee_id && !row.done ? (
            <Button
              title="Mark done"
              variant="secondary"
              onPress={() => run("done", dayAction(row.id, "done"))}
              busy={busy === "done"}
            />
          ) : null}
          {row.done ? (
            <Button
              title="Not done after all"
              variant="secondary"
              onPress={() => run("undone", dayAction(row.id, "undone"))}
              busy={busy === "undone"}
            />
          ) : null}
          {!row.done ? (
            <>
              <Button
                title="Skip this day"
                variant="secondary"
                onPress={() => run("skip", skipDay(row.id, true))}
                busy={busy === "skip"}
              />
              <ThemedText type="small" themeColor="textSecondary">
                Skip it when nobody needs to do it, such as the team eating out.
                Only this day is skipped.
              </ThemedText>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
