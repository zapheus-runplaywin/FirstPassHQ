import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ReportFilters } from '@/components/report-filters';
import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { ChipGroup, ErrorText } from '@/components/ui';
import { useGroupPicker } from '@/hooks/use-group-picker';
import type { MedicalComplianceRow } from '@/lib/medical';
import { inScope } from '@/lib/report-groups';
import { fetchAll, medicalCheckReport, type Placement } from '@/lib/reports';
import { supabase } from '@/lib/supabase';

/**
 * Admins: who has checked their medical and emergency details this year,
 * for the whole club or chosen squads and teams.
 */
export default function MedicalCheckReportScreen() {
  const groups = useGroupPicker();
  const [rows, setRows] = useState<MedicalComplianceRow[] | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [result, athletes] = await Promise.all([
        supabase.rpc('medical_review_compliance'),
        fetchAll<Placement>((from, to) =>
          supabase
            .from('team_members')
            .select('team_id, profile_id, team_role')
            .eq('team_role', 'athlete')
            .range(from, to),
        ),
      ]);
      if (result.error) throw new Error(result.error.message);
      setRows((result.data as MedicalComplianceRow[] | null) ?? []);
      setPlacements(athletes);
      setError(null);
    } catch (e) {
      setRows(null);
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

  // A squad includes the athletes of the teams named from it.
  const covers = inScope(groups.scope(placements));
  const shown = rows?.filter((r) => covers(r.athlete_id)) ?? [];

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ReportFilters showing={[groups.label ?? 'All squads and teams']}>
        <ChipGroup {...groups.picker} />
      </ReportFilters>
      <ErrorText>{error ?? groups.error}</ErrorText>
      {rows && groups.ready ? (
        <ReportView report={medicalCheckReport(shown, new Date(), groups.label ?? undefined)} />
      ) : null}
    </Screen>
  );
}
