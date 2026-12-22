import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';

import { InjuryCard } from '@/components/injury-card';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText, PressableCard, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useBackCloses } from '@/hooks/use-back-closes';
import { useGroupPicker } from '@/hooks/use-group-picker';
import { useTheme } from '@/hooks/use-theme';
import {
  formatDateString,
  injuryStatusLabels,
  shareCsv,
  toCsv,
  toDateString,
} from '@/lib/injuries';
import { useClub } from '@/lib/club';
import { clubToday } from '@/lib/club-time';
import { foldedLine, reportPdf } from '@/lib/pdf';
import {
  acceptanceLabel,
  fileSlug,
  injuriesByGroup,
  injuryReport,
  sharePdf,
  teamNames,
  waitsForCommittee,
} from '@/lib/reports';
import { supabase } from '@/lib/supabase';
import type { InjuryReportRow } from '@/lib/types';

const DEFAULT_MONTHS = 3;

/** The report's figures: each one's label, and the injuries behind it when it's tapped. */
const FIGURES: { label: string; shows: (row: InjuryReportRow) => boolean }[] = [
  { label: 'Injuries', shows: () => true },
  { label: 'Not cleared', shows: (r) => r.status !== 'cleared' },
  { label: 'Cleared', shows: (r) => r.status === 'cleared' },
  { label: 'Suspected concussions', shows: (r) => r.concussion },
  { label: 'Under 18', shows: (r) => r.under_18 },
  { label: 'Waiting for the committee', shows: waitsForCommittee },
];

export default function InjuryReportScreen() {
  const club = useClub();
  const groups = useGroupPicker();
  const { teams } = groups;
  const [monthsText, setMonthsText] = useState(String(DEFAULT_MONTHS));
  const [rows, setRows] = useState<InjuryReportRow[] | null>(null);
  // An admin whose check has lapsed gets no under 18s in the report (INJ-9), and is told so.
  const [childrenLeftOut, setChildrenLeftOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The figures lead; tapping one shows the injuries behind it, each opening the injury.
  const [shown, setShown] = useState<(typeof FIGURES)[number] | null>(null);
  // Or each squad's and team's own figures.
  const [byGroup, setByGroup] = useState(false);
  const closeList = () => {
    setShown(null);
    setByGroup(false);
  };
  // Back closes the list a tap opened, before it leaves the report.
  useBackCloses(shown !== null || byGroup, closeList);

  const months = Math.min(Math.max(parseInt(monthsText, 10) || DEFAULT_MONTHS, 1), 120);
  const since = new Date();
  since.setMonth(since.getMonth() - months);
  const sinceDate = toDateString(since);

  // The injured athletes in the chosen squads and teams: the report gives each injury's own.
  const scope = groups.scope([]);
  const inGroups = (rows ?? []).filter((r) => groups.all || r.team_ids.some((id) => groups.teamIds.has(id)));

  const load = useCallback(async () => {
    const [report, seesChildren] = await Promise.all([
      supabase.rpc('injury_report', { p_since: sinceDate }),
      supabase.rpc('my_admin_sees_children_injuries'),
    ]);
    const failed = report.error ?? seesChildren.error;
    setError(failed?.message ?? null);
    // A failed load never reads as no injuries, nor as the last period's.
    setRows(failed ? null : ((report.data as InjuryReportRow[] | null) ?? []));
    setChildrenLeftOut(seesChildren.data === false);
  }, [sinceDate]);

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

  async function exportPdf() {
    if (!rows) return;
    setExporting(true);
    setError(null);
    try {
      const bytes = reportPdf(injuryReport(inGroups, sinceDate, teams, childrenLeftOut, scope), {
        clubName: club.name,
        accent: club.colors.accent,
      });
      await sharePdf(`${fileSlug(club.shortName)}-injuries-${clubToday()}.pdf`, bytes);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The PDF didn’t save. Try again.');
    } finally {
      setExporting(false);
    }
  }

  async function exportCsv() {
    if (!rows) return;
    setExporting(true);
    setError(null);
    try {
      const csv = toCsv([
        [
          'Athlete',
          'Email',
          'Left club',
          'Injury',
          'Injured on',
          'Reported',
          'Status',
          'Restrictions',
          'Expected back',
          'Endorsed by',
          'Cleared by',
          'Cleared on',
          'Updates',
          'Documents',
          'Under 18',
          'Suspected concussion',
          'Squad or team',
          'Accepted for the record',
        ],
        ...inGroups.map((r) => [
          r.athlete_name,
          r.athlete_email,
          r.athlete_left_at?.slice(0, 10) ?? null,
          r.body_area,
          r.injured_on,
          r.reported_at.slice(0, 10),
          injuryStatusLabels[r.status],
          r.restrictions,
          r.expected_return,
          r.coach_endorsed_by_name,
          r.cleared_by_name,
          r.cleared_at?.slice(0, 10) ?? null,
          r.update_count,
          r.document_count,
          r.under_18 ? 'Yes' : 'No',
          r.concussion ? 'Yes' : 'No',
          teamNames(r.team_ids, teams).replace(/\n/g, ', '),
          acceptanceLabel(r),
        ]),
      ]);
      await shareCsv(`${fileSlug(club.shortName)}-injuries-${clubToday()}.csv`, csv);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The export didn’t work. Try again.');
    } finally {
      setExporting(false);
    }
  }

  const back = (
    <PressableCard onPress={closeList}>
      <View style={styles.back}>
        <Icon name="chevron-left" size={18} />
        <ThemedText type="small" themeColor="textSecondary">
          Back to the injury report
        </ThemedText>
      </View>
    </PressableCard>
  );
  const summary = injuriesByGroup(inGroups, scope);

  if (byGroup && rows && summary) {
    return (
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        {back}
        <ThemedText type="subtitle" accessibilityRole="header">{summary.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {summary.note}
        </ThemedText>
        <View style={styles.list}>
          {summary.rows.map((row) => (
            <Card key={row.cells[0]}>
              <ThemedText type="cardTitle">{row.cells[0]}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {summary.columns
                  .slice(1)
                  .map((column, i) => `${column.label}: ${row.cells[i + 1]}`)
                  .join(' · ')}
              </ThemedText>
            </Card>
          ))}
        </View>
      </Screen>
    );
  }

  if (shown && rows) {
    const list = inGroups.filter(shown.shows);
    return (
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        {back}
        <ThemedText type="section">{shown.label}</ThemedText>
        {list.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            No injuries.
          </ThemedText>
        ) : null}
        <View style={styles.list}>
          {list.map((row) => (
            <InjuryCard
              key={row.id}
              injury={row}
              showAthlete
              detail={[
                teamNames(row.team_ids, teams).replace(/\n/g, ', '),
                row.under_18 ? 'Under 18' : '',
                row.concussion ? 'Suspected concussion' : '',
                acceptanceLabel(row) ?? '',
              ]
                .filter(Boolean)
                .join(' · ')}
            />
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <TextField
        label="Months to include"
        value={monthsText}
        onChangeText={(text) => setMonthsText(text.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        maxLength={3}
      />
      <ChipGroup {...groups.picker} />
      <ThemedText type="small" themeColor="textSecondary">
        Injuries reported or cleared since {formatDateString(sinceDate)}, and every injury that
        hasn’t been cleared yet. Each time you open this report, the parents of the under 18s in it
        can see that you read it.
      </ThemedText>
      {childrenLeftOut ? (
        <ThemedText type="small">
          Injuries of members under 18 are left out, because your Working With Children Check has
          been lapsed or missing for 30 days. They come back once your check is current.
        </ThemedText>
      ) : null}

      {rows ? (
        <View style={styles.summary}>
          {FIGURES.map((figure) => (
            <Stat
              key={figure.label}
              value={inGroups.filter(figure.shows).length}
              label={figure.label}
              onPress={() => setShown(figure)}
            />
          ))}
        </View>
      ) : null}
      {rows ? (
        <ThemedText type="small" themeColor="textSecondary">
          Tap a figure to see the injuries behind it.
        </ThemedText>
      ) : null}
      {rows && summary ? (
        <PressableCard onPress={() => setByGroup(true)}>
          <ThemedText type="cardTitle">{summary.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {foldedLine(summary)}
          </ThemedText>
        </PressableCard>
      ) : null}

      <Button
        title="Export PDF"
        onPress={exportPdf}
        busy={exporting}
        disabled={!rows || inGroups.length === 0}
      />
      <Button
        title="Export CSV"
        variant="secondary"
        onPress={exportCsv}
        disabled={exporting || !rows || inGroups.length === 0}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Opens the share sheet, so you can save it to OneDrive or attach it to an email. The CSV
        opens in a spreadsheet.
      </ThemedText>
      <ErrorText>{error ?? groups.error}</ErrorText>

      {rows && inGroups.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {groups.all ? 'No injuries in this period.' : 'No injuries in these squads and teams in this period.'}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

function Stat({ value, label, onPress }: { value: number; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}. Shows the list`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stat,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
      ]}>
      <ThemedText type="subtitle">{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.statLabel}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  stat: {
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    gap: Spacing.half,
    padding: Spacing.three,
    borderRadius: 12,
  },
  statLabel: {
    textAlign: 'center',
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  list: {
    gap: Spacing.two,
  },
});
