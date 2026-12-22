import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ReportFilters } from '@/components/report-filters';
import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { SeasonChips } from '@/components/training-list';
import { ChipGroup, ErrorText } from '@/components/ui';
import { useGroupPicker } from '@/hooks/use-group-picker';
import { loadConduct, type ConductData } from '@/lib/report-data';
import { conductReport } from '@/lib/reports';
import { seasonLabel } from '@/lib/use-teams';

/** For admins: who has accepted the club's code of conduct, for this season or an earlier one. */
export default function ConductReportScreen() {
  const groups = useGroupPicker();
  const [choice, setChoice] = useState<number | null>(null);
  const [data, setData] = useState<ConductData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await loadConduct(choice));
      setError(null);
    } catch (e) {
      // A failed load never leaves the figures from before under the new choice.
      setData(null);
      setError(e instanceof Error ? e.message : 'The report didn’t load. Try again.');
    }
  }, [choice]);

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

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ReportFilters showing={[data && seasonLabel(data.season), groups.label ?? 'All squads and teams']}>
        {data ? <SeasonChips seasons={data.seasons} season={data.season} onChange={setChoice} /> : null}
        <ChipGroup {...groups.picker} />
      </ReportFilters>
      <ErrorText>{error ?? groups.error}</ErrorText>
      {data && groups.ready ? (
        <ReportView
          report={conductReport(
            seasonLabel(data.season),
            data.rows,
            data.season === data.seasons[0],
            groups.scope(data.placements),
          )}
        />
      ) : null}
    </Screen>
  );
}
