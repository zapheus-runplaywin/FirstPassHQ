import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ReportFilters } from '@/components/report-filters';
import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { ChipGroup, ErrorText } from '@/components/ui';
import { useGroupPicker } from '@/hooks/use-group-picker';
import { PROFILE_COLUMNS } from '@/lib/auth';
import {
  fetchAll,
  under18sReport,
  type ChildConsentStatus,
  type Guardianship,
  type Placement,
  type RecordAccessSummary,
} from '@/lib/reports';
import type { ConductStatus } from '@/lib/conduct';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

type Data = {
  members: Profile[];
  guardianships: Guardianship[];
  placements: Placement[];
  consents: ChildConsentStatus[];
  access: RecordAccessSummary[];
  conduct: ConductStatus[];
};

export default function Under18sReportScreen() {
  const groups = useGroupPicker();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [members, guardianships, placements, consentsResult, accessResult, conductResult] =
        await Promise.all([
          // Guardians who aren't approved yet are still named against their child.
          fetchAll<Profile>((from, to) =>
            supabase.from('profiles').select(PROFILE_COLUMNS).range(from, to),
          ),
          fetchAll<Guardianship>((from, to) =>
            supabase.from('guardianships').select('guardian_id, athlete_id').range(from, to),
          ),
          fetchAll<Placement>((from, to) =>
            supabase
              .from('team_members')
              .select('team_id, profile_id, team_role')
              .range(from, to),
          ),
          supabase.rpc('admin_child_consents'),
          supabase.rpc('admin_record_access_summary'),
          supabase.rpc('admin_conduct_status'),
        ]);
      // A failed answer would read as no consent, no views or no code of conduct for every child.
      const failed = [consentsResult, accessResult, conductResult].find((r) => r.error);
      if (failed?.error) throw new Error(failed.error.message);
      const consents = (consentsResult.data as ChildConsentStatus[] | null) ?? [];
      const access = (accessResult.data as RecordAccessSummary[] | null) ?? [];
      const conduct = (conductResult.data as ConductStatus[] | null) ?? [];
      setData({ members, guardianships, placements, consents, access, conduct });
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

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ReportFilters showing={[groups.label ?? 'All squads and teams']}>
        <ChipGroup {...groups.picker} />
      </ReportFilters>
      <ErrorText>{error ?? groups.error}</ErrorText>
      {data && groups.ready ? (
        <ReportView
          report={under18sReport(
            data.members,
            data.guardianships,
            data.placements,
            groups.teams,
            data.consents,
            data.access,
            data.conduct,
            groups.scope(data.placements),
          )}
        />
      ) : null}
    </Screen>
  );
}
