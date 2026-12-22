import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ReportFilters } from '@/components/report-filters';
import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { ChipGroup, ErrorText } from '@/components/ui';
import { useGroupPicker } from '@/hooks/use-group-picker';
import { useAuth } from '@/lib/auth';
import type { Report } from '@/lib/pdf';
import { toCardSteps, useCanReadReports, useKeepsWwccRecords } from '@/lib/report-access';
import { loadWwccData, type WwccData } from '@/lib/report-data';
import { wwccReport } from '@/lib/reports';

export default function WwccReportScreen() {
  const { committeeChecksFrom, statisticianChecksFrom } = useAuth();
  const keepsRecords = useKeepsWwccRecords();
  // A WWC Registration Officer who reads no other report can't see who is in which group.
  const seesGroups = useCanReadReports();
  const groups = useGroupPicker();
  const [data, setData] = useState<WwccData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await loadWwccData());
      setError(null);
    } catch (e) {
      setData(null);
      setError(e instanceof Error ? e.message : 'The report didn’t load. Try again.');
    }
  }, []);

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

  const report: Report | null = data && groups.ready
    ? wwccReport(
        data.members,
        data.placements,
        groups.teams,
        data.standDowns,
        data.exemptions,
        data.notices,
        data.officerName,
        data.acknowledgements,
        committeeChecksFrom,
        data.applications,
        statisticianChecksFrom,
        data.postHolders,
        seesGroups ? groups.scope(data.placements) : undefined,
      )
    : null;

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {seesGroups ? (
        <ReportFilters showing={[groups.label ?? 'All squads and teams']}>
          <ChipGroup {...groups.picker} />
        </ReportFilters>
      ) : null}
      <ErrorText>{error ?? groups.error}</ErrorText>
      {report ? (
        <ReportView report={report} openRow={keepsRecords ? toCardSteps : undefined} />
      ) : null}
    </Screen>
  );
}
