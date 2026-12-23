import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { FieldRow } from '@/components/columns';
import { DateField } from '@/components/date-field';
import { ReportFilters } from '@/components/report-filters';
import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { ChipGroup, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useGroupPicker } from '@/hooks/use-group-picker';
import { clubToday } from '@/lib/club-time';
import { formatDateString, toDateString } from '@/lib/injuries';
import { fetchAll, sessionPlanReport, type SessionPlanReportRow } from '@/lib/reports';
import { seasonStartDay, useSeasonStartMonth } from '@/lib/season-start';
import { supabase } from '@/lib/supabase';
import { currentSeason } from '@/lib/training';

type Period = '4w' | '3m' | 'season' | 'custom';

const periodOptions: { value: Period; label: string }[] = [
  { value: '4w', label: 'Last 4 weeks' },
  { value: '3m', label: 'Last 3 months' },
  { value: 'season', label: 'This season' },
  { value: 'custom', label: 'Choose dates' },
];

/**
 * For admins: which squads and teams have a session plan for which days, and
 * who added it, for a period. Saves as a PDF.
 */
export default function SessionPlanReportScreen() {
  const groups = useGroupPicker();
  const startMonth = useSeasonStartMonth();
  const today = clubToday();
  const [period, setPeriod] = useState<Period>('3m');
  const [customFrom, setCustomFrom] = useState(() => monthsAgo(3));
  const [customTo, setCustomTo] = useState(today);
  const [rows, setRows] = useState<SessionPlanReportRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const seasonStart = seasonStartDay(currentSeason(groups.teams.map((t) => t.season)), startMonth, today);
  const [from, to] =
    period === '4w'
      ? [daysAgo(28), today]
      : period === '3m'
        ? [monthsAgo(3), today]
        : period === 'season'
          ? [seasonStart, today]
          : customFrom <= customTo
            ? [customFrom, customTo]
            : [customTo, customFrom];

  const load = useCallback(async () => {
    try {
      setRows(
        await fetchAll<SessionPlanReportRow>((start, stop) =>
          supabase.rpc('session_plan_report', { p_from: from, p_to: to }).range(start, stop),
        ),
      );
      setError(null);
    } catch (e) {
      // A failed load never leaves the figures from before under the new choice.
      setRows(null);
      setError(e instanceof Error ? e.message : 'The report didn’t load. Try again.');
    }
  }, [from, to]);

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

  // A squad includes the plans of the teams named from it.
  const shown = rows?.filter((r) => groups.all || (!!r.team_id && groups.teamIds.has(r.team_id))) ?? [];
  const groupsLabel = groups.label ?? 'All squads and teams';

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ReportFilters
        showing={[
          period === 'custom'
            ? `${formatDateString(from)} to ${formatDateString(to)}`
            : periodOptions.find((o) => o.value === period)?.label,
          groupsLabel,
        ]}>
        <ChipGroup
          label="Period"
          options={periodOptions}
          selected={[period]}
          onToggle={(value) => setPeriod(value)}
        />
        {period === 'custom' ? (
          <FieldRow gap={Spacing.three}>
            <DateField label="From" value={customFrom} onChange={setCustomFrom} />
            <DateField label="To" value={customTo} onChange={setCustomTo} />
          </FieldRow>
        ) : null}
        <ChipGroup {...groups.picker} />
      </ReportFilters>
      <ErrorText>{error ?? groups.error}</ErrorText>
      {rows && groups.ready ? (
        // Plans opens every plan, and each opens the plan itself.
        <ReportView
          report={sessionPlanReport(
            `${formatDateString(from)} to ${formatDateString(to)}`,
            groupsLabel,
            shown,
            groups.chosen,
          )}
        />
      ) : null}
    </Screen>
  );
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toDateString(date);
}

function monthsAgo(months: number) {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return toDateString(date);
}
