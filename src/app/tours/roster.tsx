import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Screen } from "@/components/screen";
import { StatusLine } from "@/components/status-line";
import { ThemedText } from "@/components/themed-text";
import {
  Button,
  Card,
  ChipGroup,
  ErrorText,
  PressableCard,
} from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { clubToday } from "@/lib/club-time";
import { formatDateTime, formatShortDay } from "@/lib/format";
import {
  addMeals,
  dayAction,
  dayState,
  dayStateLabel,
  fetchRoster,
  fetchTourGames,
  givenOutLine,
  goingLabel,
  goingList,
  setNotTouring,
  setTourElevated,
  takeOffTour,
  myDays,
  openingDay,
  shortDay,
  tasksOn,
  tourDates,
  tourDays,
  type DayAction,
  type TourRoster,
  type TourTask,
  type TourTaskDay,
  type TourGame,
} from "@/lib/tours";

type Tab = "mine" | "days" | "tasks" | "going";

/**
 * One touring team's roster. Everyone on the tour, and their parents, sees it
 * day by day, and who is going; the team's head coach brings athletes in and
 * the head coach and managers mark who isn't touring (TOUR-10, TOUR-11); the person with a task accepts it, marks it done or hands it
 * back; the team's managers add tasks and give them out (TOUR-2 to TOUR-6).
 * It leads with the member's own tasks, so they don't scroll for them.
 */
export default function TourRosterScreen() {
  const { tour, team } = useLocalSearchParams<{ tour: string; team: string }>();
  const [roster, setRoster] = useState<TourRoster | null>(null);
  const [tab, setTab] = useState<Tab | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [games, setGames] = useState<TourGame[]>([]);
  const load = useCallback(async () => {
    try {
      setRoster(await fetchRoster(tour, team));
      setGames(await fetchTourGames(tour, team));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [tour, team]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!roster) {
    return <Screen>{error ? <ErrorText>{error}</ErrorText> : null}</Screen>;
  }

  const mine = myDays(roster);
  // The member's own tasks waiting to be accepted (not their child's: a
  // parent never accepts for them), and how many are done, folded away.
  const waitingIds = mine
    .filter(
      (m) => m.day.assignee_id === roster.me && dayState(m.day) === "waiting",
    )
    .map((m) => m.day.id);
  const doneCount = mine.filter((m) => m.day.done).length;
  const current: Tab = tab ?? (mine.some((m) => !m.day.done) ? "mine" : "days");
  const shownDay = day ?? openingDay(roster, clubToday());
  const tabs: { value: Tab; label: string }[] = [
    ...(mine.length > 0
      ? [{ value: "mine" as const, label: `Mine (${mine.length})` }]
      : []),
    { value: "days", label: "By day" },
    ...(roster.can_run
      ? [{ value: "tasks" as const, label: `Tasks (${roster.tasks.length})` }]
      : []),
    { value: "going", label: `Going (${roster.people.length})` },
  ];

  async function act(dayId: string, action: DayAction) {
    setBusy(`${dayId}-${action}`);
    setError(null);
    const failure = await dayAction(dayId, action);
    setBusy(null);
    if (failure) setError(failure);
    load();
  }

  /** Accepts every one of the member's own tasks still waiting, in one tap. */
  async function acceptAll(ids: string[]) {
    setBusy("accept-all");
    setError(null);
    for (const id of ids) {
      const failure = await dayAction(id, "accept");
      if (failure) {
        setError(failure);
        break;
      }
    }
    setBusy(null);
    load();
  }

  /** Marks a team's athlete Not touring, or puts them back (TOUR-11). */
  async function touring(profileId: string, notTouring: boolean) {
    setBusy(`touring-${profileId}`);
    setError(null);
    const failure = await setNotTouring(roster!.tour.id, roster!.team.id, profileId, notTouring);
    setBusy(null);
    if (failure) setError(failure);
    load();
  }

  /** Takes a training partner on the tour, or leaves them at home (TOUR-13). */
  async function elevate(profileId: string, elevated: boolean) {
    setBusy(`elevate-${profileId}`);
    setError(null);
    const failure = await setTourElevated(roster!.tour.id, roster!.team.id, profileId, elevated);
    setBusy(null);
    if (failure) setError(failure);
    load();
  }

  async function takeOff(profileId: string) {
    setBusy(`off-${profileId}`);
    setError(null);
    const failure = await takeOffTour(roster!.tour.id, roster!.team.id, profileId);
    setBusy(null);
    if (failure) setError(failure);
    load();
  }

  async function meals() {
    setBusy("meals");
    setError(null);
    const failure = await addMeals(roster!.tour.id, roster!.team.id);
    setBusy(null);
    if (failure) setError(failure);
    load();
  }

  /** The member's own buttons for a day that is theirs. */
  function OwnActions({ row }: { row: TourTaskDay }) {
    if (row.assignee_id !== roster!.me || row.skipped) return null;
    const state = dayState(row);
    return (
      <View style={styles.actions}>
        {state === "waiting" ? (
          <Button
            title="Accept"
            onPress={() => act(row.id, "accept")}
            busy={busy === `${row.id}-accept`}
          />
        ) : null}
        {state === "accepted" ? (
          <Button
            title="Done"
            onPress={() => act(row.id, "done")}
            busy={busy === `${row.id}-done`}
          />
        ) : null}
        {state === "done" ? (
          <Button
            title="Not done after all"
            variant="secondary"
            onPress={() => act(row.id, "undone")}
            busy={busy === `${row.id}-undone`}
          />
        ) : null}
        {state === "waiting" || state === "accepted" ? (
          <Button
            title="Can’t do it"
            variant="secondary"
            onPress={() => act(row.id, "hand_back")}
            busy={busy === `${row.id}-hand_back`}
          />
        ) : null}
      </View>
    );
  }

  function DayRow({
    task,
    row,
    showDay,
  }: {
    task: TourTask;
    row: TourTaskDay;
    showDay: boolean;
  }) {
    const state = dayState(row);
    const who =
      row.assignee_name ??
      (state === "handed_back" ? "Handed back" : "Nobody yet");
    const isChild =
      !!row.assignee_id && roster!.my_children.includes(row.assignee_id);
    const body = (
      <>
        <View style={styles.row}>
          <ThemedText type="smallBold" style={styles.grow}>
            {[showDay ? shortDay(row.day) : null, task.at_time, task.title]
              .filter(Boolean)
              .join(" · ")}
          </ThemedText>
          <StatusLine
            inline
            tone={
              state === "done" || state === "accepted"
                ? "done"
                : state === "handed_back"
                  ? "attention"
                  : "quiet"
            }
            text={dayStateLabel(row)}
          />
        </View>
        {state !== "skipped" ? (
          <ThemedText type="small" themeColor="textSecondary">
            {row.assignee_id === roster!.me
              ? "You"
              : isChild
                ? `${who} (your child)`
                : who}
          </ThemedText>
        ) : null}
        <OwnActions row={row} />
      </>
    );
    if (roster!.can_run) {
      return (
        <PressableCard
          onPress={() =>
            router.push({
              pathname: "/tours/day",
              params: { tour, team, id: row.id },
            })
          }
        >
          {body}
        </PressableCard>
      );
    }
    return <Card style={styles.card}>{body}</Card>;
  }

  return (
    <Screen>
      <View>
        <ThemedText type="smallBold">
          {roster.tour.name} · {roster.team.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {tourDates(roster.tour.starts_on, roster.tour.ends_on)}
        </ThemedText>
      </View>
      <ChipGroup
        oneLine
        options={tabs}
        selected={[current]}
        onToggle={setTab}
      />
      <ErrorText>{error}</ErrorText>

      {current === "mine" ? (
        <>
          {waitingIds.length > 1 ? (
            <Button
              title={`Accept all ${waitingIds.length}`}
              onPress={() => acceptAll(waitingIds)}
              busy={busy === "accept-all"}
            />
          ) : null}
          {mine
            .filter((m) => !m.day.done)
            .map(({ task, day: row }) => (
              <DayRow key={row.id} task={task} row={row} showDay />
            ))}
          {doneCount > 0 ? (
            <Button
              variant="secondary"
              title={showDone ? "Hide done" : `Done (${doneCount})`}
              onPress={() => setShowDone(!showDone)}
            />
          ) : null}
          {showDone
            ? mine
                .filter((m) => m.day.done)
                .map(({ task, day: row }) => (
                  <DayRow key={row.id} task={task} row={row} showDay />
                ))
            : null}
        </>
      ) : null}

      {current === "days" ? (
        <>
          <ChipGroup
            oneLine
            options={tourDays(roster.tour.starts_on, roster.tour.ends_on).map(
              (d) => ({ value: d, label: shortDay(d) }),
            )}
            selected={[shownDay]}
            onToggle={setDay}
          />
          {tasksOn(roster, shownDay).length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              {roster.can_run
                ? "No tasks this day. Add them under Tasks."
                : "No tasks this day."}
            </ThemedText>
          ) : (
            tasksOn(roster, shownDay).map(({ task, day: row }) => (
              <DayRow key={row.id} task={task} row={row} showDay={false} />
            ))
          )}
        </>
      ) : null}

      {current === "going" ? (
        <>
          {games.length > 0 ? (
            <View style={styles.games}>
              <ThemedText type="smallBold">Games</ThemedText>
              {games.map((g) => (
                <ThemedText key={g.id} type="small" themeColor="textSecondary">
                  {[
                    g.opponent ? `v ${g.opponent}` : "Bye",
                    g.round_name,
                    g.time_tbc
                      ? `${formatShortDay(new Date(g.starts_at))}, time to be confirmed`
                      : formatDateTime(new Date(g.starts_at)),
                    [g.venue, g.court].filter(Boolean).join(" "),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </ThemedText>
              ))}
            </View>
          ) : null}
          {roster.can_bring_in ? (
            <Button
              title="Bring in athletes"
              onPress={() =>
                router.push({ pathname: "/tours/bring-in", params: { tour, team } })
              }
            />
          ) : null}
          {goingList(roster).map((person) => (
            <Card key={person.id} style={styles.card}>
              <View style={styles.row}>
                <ThemedText type="smallBold" style={styles.grow}>
                  {person.id === roster.me ? `${person.name} (you)` : person.name}
                </ThemedText>
                <StatusLine
                  inline
                  tone={person.brought_in ? "attention" : "quiet"}
                  text={goingLabel(person)}
                />
              </View>
              {person.brought_in && roster.can_bring_in ? (
                <View style={styles.actions}>
                  <Button
                    title="Take off the tour"
                    variant="secondary"
                    onPress={() => takeOff(person.id)}
                    busy={busy === `off-${person.id}`}
                  />
                </View>
              ) : null}
              {person.elevated && roster.can_elevate ? (
                <View style={styles.actions}>
                  <Button
                    title="Leave at home"
                    variant="secondary"
                    onPress={() => elevate(person.id, false)}
                    busy={busy === `elevate-${person.id}`}
                  />
                </View>
              ) : null}
              {!person.brought_in && !person.elevated && person.role === "athlete" && roster.can_mark_touring ? (
                <View style={styles.actions}>
                  <Button
                    title="Not touring"
                    variant="secondary"
                    onPress={() => touring(person.id, true)}
                    busy={busy === `touring-${person.id}`}
                  />
                </View>
              ) : null}
            </Card>
          ))}
          {(roster.not_touring ?? []).length > 0 ? (
            <>
              <ThemedText type="smallBold">Not touring</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                In the team, but not on this tour: no tasks, and the tour isn’t on
                their calendar.
              </ThemedText>
              {(roster.not_touring ?? []).map((person) => (
                <Card key={person.id} style={styles.card}>
                  <View style={styles.row}>
                    <ThemedText type="smallBold" style={styles.grow}>
                      {person.name}
                    </ThemedText>
                    <Button
                      title="Put back"
                      variant="secondary"
                      onPress={() => touring(person.id, false)}
                      busy={busy === `touring-${person.id}`}
                    />
                  </View>
                </Card>
              ))}
            </>
          ) : null}
          {roster.can_elevate && (roster.training_partners ?? []).length > 0 ? (
            <>
              <ThemedText type="smallBold">Training partners</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Not on this tour unless you take them: until then they get no tasks,
                and they and their parents don’t see the tour.
              </ThemedText>
              {(roster.training_partners ?? []).map((person) => (
                <Card key={person.id} style={styles.card}>
                  <View style={styles.row}>
                    <ThemedText type="smallBold" style={styles.grow}>
                      {person.name}
                    </ThemedText>
                    <Button
                      title="Take on tour"
                      variant="secondary"
                      onPress={() => elevate(person.id, true)}
                      busy={busy === `elevate-${person.id}`}
                    />
                  </View>
                </Card>
              ))}
            </>
          ) : null}
        </>
      ) : null}

      {current === "tasks" ? (
        <>
          <View style={styles.actions}>
            <Button
              title="Add a task"
              onPress={() =>
                router.push({ pathname: "/tours/task", params: { tour, team } })
              }
            />
            <Button
              title="Add meals"
              variant="secondary"
              onPress={meals}
              busy={busy === "meals"}
            />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Add meals adds breakfast, lunch and dinner, each as prep and
            cleanup, every day. Delete any you don’t need.
          </ThemedText>
          {roster.tasks.map((task) => (
            <PressableCard
              key={task.id}
              onPress={() =>
                router.push({
                  pathname: "/tours/task",
                  params: { tour, team, id: task.id },
                })
              }
            >
              <ThemedText type="smallBold">
                {[task.at_time, task.title].filter(Boolean).join(" · ")}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {task.repeats === "daily" ? "Daily" : shortDay(task.on_day!)} ·{" "}
                {givenOutLine(roster, task.id)}
              </ThemedText>
            </PressableCard>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  games: {
    gap: Spacing.half,
  },
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  grow: { flex: 1 },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  card: { gap: Spacing.one },
});
