import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import { ErrorText, PressableCard } from "@/components/ui";
import { bringIn, fetchBringInChoices, type BringInChoice } from "@/lib/tours";

/**
 * For a touring team's head coach, or an admin, on a tour that allows it:
 * bring an athlete in for the tour (TOUR-10). Athletes of the team's squad
 * come first; others only where the tour allows athletes from outside the
 * squad. Nobody touring with another team on the same tour is offered. The
 * athlete keeps their own team, and is in this one for the tour's days and
 * the days either side.
 */
export default function BringInScreen() {
  const { tour, team } = useLocalSearchParams<{ tour: string; team: string }>();
  const [choices, setChoices] = useState<BringInChoice[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBringInChoices(tour, team)
      .then(setChoices)
      .catch((e: Error) => setError(e.message));
  }, [tour, team]);

  async function pick(choice: BringInChoice) {
    setBusy(choice.id);
    setError(null);
    const failure = await bringIn(tour, team, choice.id);
    setBusy(null);
    if (failure) return setError(failure);
    router.back();
  }

  if (!choices)
    return <Screen>{error ? <ErrorText>{error}</ErrorText> : null}</Screen>;

  const squad = choices.filter((c) => c.in_squad);
  const outside = choices.filter((c) => !c.in_squad);

  function Choice({ choice }: { choice: BringInChoice }) {
    return (
      <PressableCard opens="none" onPress={() => (busy ? undefined : pick(choice))}>
        <ThemedText type="cardTitle">{choice.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {busy === choice.id ? "Bringing in…" : choice.group}
        </ThemedText>
      </PressableCard>
    );
  }

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        Tap an athlete to bring them in. They keep their own team and are in
        this one for the tour, so they’re on its roster, chat groups and games.
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      {choices.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nobody to bring in. An admin can let this tour bring in athletes from
          outside the squad.
        </ThemedText>
      ) : null}
      {squad.length > 0 ? <ThemedText type="section">From the squad</ThemedText> : null}
      {squad.map((c) => (
        <Choice key={c.id} choice={c} />
      ))}
      {outside.length > 0 ? (
        <ThemedText type="section">Outside the squad</ThemedText>
      ) : null}
      {outside.map((c) => (
        <Choice key={c.id} choice={c} />
      ))}
    </Screen>
  );
}
