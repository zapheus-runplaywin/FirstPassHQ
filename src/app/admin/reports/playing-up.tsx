import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { SeasonChips } from '@/components/training-list';
import { ErrorText } from '@/components/ui';
import {
  fetchPlayUpReport,
  fetchPlayUpReportSeasons,
  type PlayUpReportLine,
} from '@/lib/playing-up';
import { playUpReport } from '@/lib/reports';
import { currentSeason } from '@/lib/training';
import { seasonLabel, useTeams } from '@/lib/use-teams';

/**
 * Playing up: every ask to bring an athlete in for a game, who released or
 * kept them and how quickly, which asks went to the admins, and who was
 * brought in without an ask (PLAY-7). Admins and committee members with a
 * current check.
 */
export default function PlayingUpReportScreen() {
  const teams = useTeams();
  const [choice, setChoice] = useState<number | null>(null);
  const [seasons, setSeasons] = useState<number[]>([]);
  const [lines, setLines] = useState<PlayUpReportLine[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const newest = currentSeason(teams.map((t) => t.season));
  const season = choice ?? newest;

  const load = useCallback(async () => {
    try {
      const [shown, all] = await Promise.all([fetchPlayUpReport(season), fetchPlayUpReportSeasons()]);
      setLines(shown);
      setSeasons(all);
      setError(null);
    } catch (e) {
      // A failed load never leaves the figures from before under the new choice.
      setLines(null);
      const message = (e as { message?: unknown } | null)?.message;
      setError(typeof message === 'string' && message ? message : 'The report didn’t load. Try again.');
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
      <SeasonChips seasons={allSeasons} season={season} onChange={setChoice} />
      <ErrorText>{error}</ErrorText>
      {lines ? <ReportView report={playUpReport(seasonLabel(season), lines)} /> : null}
    </Screen>
  );
}
