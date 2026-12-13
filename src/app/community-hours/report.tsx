import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { ErrorText } from '@/components/ui';
import {
  athletesOnly,
  fetchCommunityHoursProgress,
  useCommunityHoursHome,
  type CommunityHoursProgress,
} from '@/lib/community-hours';
import { communityHoursReport } from '@/lib/community-hours-report';
import { fetchOpportunitiesReport, type OpportunityReportRow } from '@/lib/community-opportunities';
import { seasonLabel } from '@/lib/use-teams';

/**
 * The season's community hours report, for the committee and admins: every
 * athlete against their target and the season's opportunities in numbers, to
 * read on screen or save as a PDF.
 */
export default function CommunityHoursReportScreen() {
  const { communityHours: home } = useCommunityHoursHome();
  const [athletes, setAthletes] = useState<CommunityHoursProgress[] | null>(null);
  const [opportunities, setOpportunities] = useState<OpportunityReportRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [people, list] = await Promise.all([
        fetchCommunityHoursProgress(),
        fetchOpportunitiesReport(),
      ]);
      setAthletes(people);
      setOpportunities(list);
      setError(null);
    } catch {
      setAthletes([]);
      setError('The report couldn’t be loaded. Pull down to try again.');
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

  if (!home || athletes === null) return <Screen>{null}</Screen>;

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ErrorText>{error}</ErrorText>
      {error ? null : (
        <ReportView
          // The committee opens an athlete's logs and an opportunity as admins do.
          openRow={(to) => to}
          report={communityHoursReport(
            seasonLabel(home.season),
            home.extra_label,
            athletes,
            opportunities,
            !athletesOnly(home),
          )}
        />
      )}
    </Screen>
  );
}
