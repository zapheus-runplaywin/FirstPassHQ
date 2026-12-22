import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ReportFilters } from '@/components/report-filters';
import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { SeasonChips } from '@/components/training-list';
import { ChipGroup, ErrorText } from '@/components/ui';
import { useGroupPicker } from '@/hooks/use-group-picker';
import { clubToday } from '@/lib/club-time';
import { loadCourses, loadPlacements } from '@/lib/report-data';
import { integrityReport, type CourseProgress, type Placement } from '@/lib/reports';
import { currentSeason } from '@/lib/training';
import { seasonLabel } from '@/lib/use-teams';

export default function IntegrityReportScreen() {
  const groups = useGroupPicker();
  const { teams } = groups;
  const [choice, setChoice] = useState<number | null>(null);
  const [seasons, setSeasons] = useState<number[]>([]);
  const [courses, setCourses] = useState<CourseProgress[] | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const newest = currentSeason(teams.map((t) => t.season));
  const season = choice ?? newest;

  const load = useCallback(async () => {
    try {
      const [loaded, places] = await Promise.all([loadCourses(season), loadPlacements()]);
      setPlacements(places);
      setSeasons(loaded.seasons);
      setCourses(loaded.courses);
      setError(null);
    } catch (e) {
      // A failed load never leaves the figures from before under the new choice.
      setCourses(null);
      setError(e instanceof Error ? e.message : 'The report didn’t load. Try again.');
    }
  }, [season]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const allSeasons = [...new Set([newest, ...seasons])].sort((a, b) => b - a);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ReportFilters showing={[seasonLabel(season), groups.label ?? 'All squads and teams']}>
        <SeasonChips seasons={allSeasons} season={season} onChange={setChoice} />
        <ChipGroup {...groups.picker} />
      </ReportFilters>
      <ErrorText>{error ?? groups.error}</ErrorText>
      {courses && groups.ready ? (
        <ReportView
          report={integrityReport(seasonLabel(season), courses, clubToday(), groups.scope(placements))}
        />
      ) : null}
    </Screen>
  );
}
