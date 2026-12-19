import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';

import { InjuryCard } from '@/components/injury-card';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, PressableCard, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useBackCloses } from '@/hooks/use-back-closes';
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
import { reportPdf } from '@/lib/pdf';
import { fileSlug, injuryReport, sharePdf } from '@/lib/reports';
import { supabase } from '@/lib/supabase';
import type { InjuryReportRow } from '@/lib/types';

const DEFAULT_MONTHS = 3;

/** Which injuries a tapped figure shows: all of them, those not cleared, or those cleared. */
type Shown = 'all' | 'open' | 'cleared';

const shownTitles: Record<Shown, string> = {
  all: 'Injuries',
  open: 'Not cleared',
  cleared: 'Cleared',
};

export default function InjuryReportScreen() {
  const club = useClub();
  const [monthsText, setMonthsText] = useState(String(DEFAULT_MONTHS));
  const [rows, setRows] = useState<InjuryReportRow[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The figures lead; tapping one shows the injuries behind it, each opening the injury.
  const [shown, setShown] = useState<Shown | null>(null);
  // Back closes the list a figure opened, before it leaves the report.
  useBackCloses(shown !== null, () => setShown(null));

  const months = Math.min(Math.max(parseInt(monthsText, 10) || DEFAULT_MONTHS, 1), 120);
  const since = new Date();
  since.setMonth(since.getMonth() - months);
  const sinceDate = toDateString(since);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('injury_report', {
      p_since: sinceDate,
    });
    setError(loadError?.message ?? null);
    setRows((data as InjuryReportRow[] | null) ?? []);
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
      const bytes = reportPdf(injuryReport(rows, sinceDate), {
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
        ],
        ...rows.map((r) => [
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
        ]),
      ]);
      await shareCsv(`${fileSlug(club.shortName)}-injuries-${clubToday()}.csv`, csv);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The export didn’t work. Try again.');
    } finally {
      setExporting(false);
    }
  }

  const open = rows?.filter((r) => r.status !== 'cleared').length ?? 0;
  const cleared = (rows?.length ?? 0) - open;

  if (shown && rows) {
    const list = rows.filter((r) =>
      shown === 'all' ? true : shown === 'open' ? r.status !== 'cleared' : r.status === 'cleared',
    );
    return (
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        <PressableCard onPress={() => setShown(null)}>
          <View style={styles.back}>
            <Icon name="chevron-left" size={18} />
            <ThemedText type="small" themeColor="textSecondary">
              Back to the injury report
            </ThemedText>
          </View>
        </PressableCard>
        <ThemedText type="subtitle">{shownTitles[shown]}</ThemedText>
        {list.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            No injuries.
          </ThemedText>
        ) : null}
        <View style={styles.list}>
          {list.map((row) => (
            <InjuryCard key={row.id} injury={row} showAthlete />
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
      <ThemedText type="small" themeColor="textSecondary">
        Injuries reported or cleared since {formatDateString(sinceDate)}, and every injury that
        hasn’t been cleared yet.
      </ThemedText>

      {rows ? (
        <View style={styles.summary}>
          <Stat value={rows.length} label="Injuries" onPress={() => setShown('all')} />
          <Stat value={open} label="Not cleared" onPress={() => setShown('open')} />
          <Stat value={cleared} label="Cleared" onPress={() => setShown('cleared')} />
        </View>
      ) : null}
      {rows ? (
        <ThemedText type="small" themeColor="textSecondary">
          Tap a figure to see the injuries behind it.
        </ThemedText>
      ) : null}

      <Button
        title="Export PDF"
        onPress={exportPdf}
        busy={exporting}
        disabled={!rows || rows.length === 0}
      />
      <Button
        title="Export CSV"
        variant="secondary"
        onPress={exportCsv}
        disabled={exporting || !rows || rows.length === 0}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Opens the share sheet, so you can save it to OneDrive or attach it to an email. The CSV
        opens in a spreadsheet.
      </ThemedText>
      <ErrorText>{error}</ErrorText>

      {rows?.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No injuries in this period.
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
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.half,
    padding: Spacing.three,
    borderRadius: 12,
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
