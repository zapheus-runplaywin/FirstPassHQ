import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import { Button, ErrorText, PressableCard } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { clubToday } from "@/lib/club-time";
import { useRouteAccess } from "@/lib/route-access";
import { fetchTours, tourDates, type Tour } from "@/lib/tours";

/**
 * The tours the member sees: their team's, or every tour for an admin. Each
 * touring team opens its roster; an admin also edits the tour. Finished tours
 * fold under Earlier, so the screen leads with what's coming (TOUR-1).
 */
export default function ToursScreen() {
  const can = useRouteAccess();
  const [tours, setTours] = useState<Tour[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showEarlier, setShowEarlier] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchTours()
        .then(setTours)
        .catch((e: Error) => setError(e.message));
    }, []),
  );

  if (tours === null) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const today = clubToday();
  const coming = tours.filter((t) => t.ends_on >= today).reverse();
  const earlier = tours.filter((t) => t.ends_on < today);

  function TourCard({ tour }: { tour: Tour }) {
    const teams = tour.teams ?? [];
    return (
      <View style={styles.tour}>
        <View style={styles.row}>
          <ThemedText type="smallBold" style={styles.grow}>
            {tour.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {tourDates(tour.starts_on, tour.ends_on)}
          </ThemedText>
        </View>
        {teams.map((team) => (
          <PressableCard
            key={team.id}
            onPress={() =>
              router.push({
                pathname: "/tours/roster",
                params: { tour: tour.id, team: team.id },
              })
            }
          >
            <ThemedText type="smallBold">{team.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {team.can_run ? "Your roster to run" : "Roster"}
            </ThemedText>
          </PressableCard>
        ))}
        {can.setUpTours ? (
          <Button
            variant="secondary"
            title="Edit tour"
            onPress={() =>
              router.push({ pathname: "/tours/edit", params: { id: tour.id } })
            }
          />
        ) : null}
      </View>
    );
  }

  return (
    <Screen>
      {can.setUpTours ? (
        <Button
          title="Set up a tour"
          onPress={() => router.push("/tours/edit")}
        />
      ) : null}
      {coming.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {can.setUpTours
            ? "No tours coming up. Set one up, pick the touring teams, and their managers add tasks."
            : "No tours coming up for your team."}
        </ThemedText>
      ) : (
        coming.map((tour) => <TourCard key={tour.id} tour={tour} />)
      )}
      {earlier.length > 0 ? (
        <Button
          variant="secondary"
          title={
            showEarlier
              ? "Hide earlier tours"
              : `Earlier tours (${earlier.length})`
          }
          onPress={() => setShowEarlier(!showEarlier)}
        />
      ) : null}
      {showEarlier
        ? earlier.map((tour) => <TourCard key={tour.id} tour={tour} />)
        : null}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tour: { gap: Spacing.two },
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  grow: { flex: 1 },
});
