import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { ChipGroup, ErrorText } from '@/components/ui';
import { useWideLayout } from '@/hooks/use-layout';
import type { SelectionRegister } from '@/lib/assessments';
import { committeeReport, type RoundOutcome } from '@/lib/selection-findings';
import { supabase } from '@/lib/supabase';
import { seasonLabel } from '@/lib/use-teams';

/**
 * The season's selections for the committee: how each round was run, what its
 * auditors found, and the squads and teams put forward. No athlete is named
 * and nothing a selector wrote is shown, so an admin can share the PDF or put
 * it on a screen in the meeting.
 */
export default function CommitteeReportScreen() {
  const [loaded, setLoaded] = useState<{ register: SelectionRegister; outcomes: RoundOutcome[] } | null>(null);
  const [season, setSeason] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Folded to a line a part on a phone; all of it at once on a tablet, for the meeting.
  const wide = useWideLayout();
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('admin_selection_register', { p_season: season });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    const register = data as SelectionRegister;
    const { data: outcomes, error: outcomesError } = await supabase.rpc('admin_selection_season_outcomes', {
      p_season: register.season,
    });
    // Without the sign-offs the report would say none was made, so it isn't shown.
    if (outcomesError) {
      setError(outcomesError.message);
      return;
    }
    setError(null);
    setLoaded({ register, outcomes: (outcomes as RoundOutcome[] | null) ?? [] });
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

  const register = loaded?.register;
  return (
    <Screen wide refreshing={refreshing} onRefresh={onRefresh}>
      <ErrorText>{error}</ErrorText>
      {register && register.seasons.length > 1 ? (
        <ChipGroup
          options={register.seasons.map((s) => ({ value: String(s), label: seasonLabel(s) }))}
          selected={[String(register.season)]}
          onToggle={(value) => setSeason(Number(value))}
        />
      ) : null}
      {loaded && register ? (
        <ReportView folded={!wide} report={committeeReport(register, seasonLabel(register.season), loaded.outcomes)} />
      ) : null}
    </Screen>
  );
}
