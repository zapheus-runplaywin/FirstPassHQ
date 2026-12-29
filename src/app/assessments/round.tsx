import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { CardGrid } from '@/components/columns';
import { RowGroup } from '@/components/row-group';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipGroup, ErrorText, PressableCard, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  LEFT_LINE,
  SEARCH_FROM,
  athleteFilters,
  athleteRow,
  dueLabel,
  filterAthletes,
  isOverdue,
  nextRoundDate,
  roundNumbers,
  roundTitle,
  shortDate,
  shortRange,
  type AthleteFilter,
  type FeedbackStatus,
  type ReleaseStatus,
  type RoundDate,
  type RoundProgress,
  type RoundSheet,
  type SummaryStatus,
} from '@/lib/assessments';
import { formatDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';

/**
 * A round's athletes for a panel member, built to be quick at training: the
 * next date on one line, a filter for who has nothing written or a summary to
 * sign, a search folded away on a long list, one line for each athlete saying
 * what they need next, and a button beside them that goes straight to a new
 * observation. Tapping an athlete opens their assessment.
 */
export default function RoundScreen() {
  // `filter` comes from a to-do, which opens the list on the athletes it counted.
  const { id, filter: startFilter } = useLocalSearchParams<{ id: string; filter?: string }>();
  const theme = useTheme();
  const [sheet, setSheet] = useState<RoundSheet | null>(null);
  const [dates, setDates] = useState<RoundDate[]>([]);
  const [summaries, setSummaries] = useState<SummaryStatus[]>([]);
  const [feedback, setFeedback] = useState<FeedbackStatus[]>([]);
  const [releases, setReleases] = useState<ReleaseStatus[]>([]);
  const [leads, setLeads] = useState(false);
  const [showDates, setShowDates] = useState(false);
  const [filter, setFilter] = useState<AthleteFilter>((startFilter as AthleteFilter | undefined) ?? 'all');
  const [finding, setFinding] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('selection_round_sheet', { p_round_id: id });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    const round = { p_round_id: id };
    const [dateRows, summaryRows, feedbackRows, releaseRows, leading] = await Promise.all([
      supabase.rpc('selection_round_dates', round),
      // Where each athlete's summaries stand: the member's own, and a count.
      supabase.rpc('selection_round_summaries', round),
      // Where each athlete's feedback stands; a draft shows to the head coach only.
      supabase.rpc('selection_round_feedback', round),
      // Whose assessment the head coach released (part 5), and whether the member leads the round.
      supabase.rpc('selection_round_releases', round),
      supabase.rpc('i_lead_selection_round', round),
    ]);
    setError(null);
    setReleases((releaseRows.data as ReleaseStatus[] | null) ?? []);
    setLeads(leading.data === true);
    setFeedback((feedbackRows.data as FeedbackStatus[] | null) ?? []);
    setDates((dateRows.data as RoundDate[] | null) ?? []);
    setSummaries((summaryRows.data as SummaryStatus[] | null) ?? []);
    setSheet(data as RoundSheet);
  }, [id]);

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

  if (!sheet) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const progress: RoundProgress = { summaries, feedback, releases, leads };
  const next = nextRoundDate(dates);
  const filters = athleteFilters(sheet.athletes, progress, sheet, sheet.today);
  // A filter that has emptied since it was chosen falls back to everyone.
  const chosen = filters.some((f) => f.value === filter) ? filter : 'all';
  const shown = filterAthletes(sheet.athletes, progress, chosen, search);
  const params = (athlete: string) => ({ round: sheet.id, athlete });
  // Observations are dated inside the round, so nothing can be added before it starts.
  const notStarted = !sheet.closed && sheet.starts_on > sheet.today;

  // The head coach's athletes with a signed summary and none of it shared yet.
  const toRelease =
    leads && !sheet.closed
      ? summaries.filter((s) => s.mine === 'signed' && !releases.some((r) => r.athlete_id === s.athlete_id)).length
      : 0;

  // Jobs about the whole round, each on one line under the dates.
  const jobs = [
    summaries.some((s) => s.mine === 'signed')
      ? { path: '/assessments/signed' as const, title: 'What everyone signed' }
      : null,
    toRelease > 0
      ? { path: '/assessments/release' as const, title: `Share with everyone signed (${toRelease})` }
      : null,
    // The head coach proposes it; the other selectors say whether they agree (SEL-33).
    !leads && summaries.some((s) => s.mine === 'signed')
      ? { path: '/assessments/agree' as const, title: 'Proposed squad or team' }
      : null,
    leads && !sheet.closed ? { path: '/assessments/propose' as const, title: 'Propose a squad or team' } : null,
  ].filter((job) => job !== null);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ThemedText type="subtitle" accessibilityRole="header">{roundTitle(sheet)}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {[sheet.team_name, roundNumbers(sheet), shortRange(sheet), sheet.criteria_set_name].filter(Boolean).join(' · ')}
        {sheet.closed ? ' · closed, so nothing more can be added' : ''}
      </ThemedText>
      {sheet.description ? <ThemedText type="small">{sheet.description}</ThemedText> : null}
      {notStarted ? <ThemedText type="smallBold">Starts {shortDate(sheet.starts_on, true)}</ThemedText> : null}
      <ErrorText>{error}</ErrorText>
      {dates.length > 0 ? (
        <PressableCard opens={showDates ? 'less' : 'more'} onPress={() => setShowDates((on) => !on)}>
          {showDates ? (
            <>
              <ThemedText type="cardTitle">Dates</ThemedText>
              {dates.map((date) => {
                const late = isOverdue(date, sheet.today);
                return (
                  <ThemedText key={date.id} type={late ? 'smallBold' : 'small'} themeColor={late ? 'text' : 'textSecondary'}>
                    {formatDateString(date.due_on)} · {date.title} · {dueLabel(date, sheet.today)}
                  </ThemedText>
                );
              })}
            </>
          ) : (
            <>
              <ThemedText type="smallBold">
                {next ? `Next: ${next.title} · ${dueLabel(next, sheet.today)}` : 'Every date is done'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Tap to see all {dates.length} dates
              </ThemedText>
            </>
          )}
        </PressableCard>
      ) : null}

      {jobs.length > 0 ? (
        <RowGroup>
          {jobs.map((job) => (
            <PressableCard key={job.path} onPress={() => router.push({ pathname: job.path, params: { round: id } })}>
              <ThemedText type="smallBold">{job.title}</ThemedText>
            </PressableCard>
          ))}
        </RowGroup>
      ) : null}
      {filters.length > 0 ? <ChipGroup options={filters} selected={[chosen]} onToggle={setFilter} /> : null}
      {sheet.athletes.length > SEARCH_FROM ? (
        finding ? (
          <TextField
            label="Find an athlete"
            value={search}
            onChangeText={setSearch}
            placeholder="Type part of a name"
            autoFocus
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setFinding(true)}
            style={({ pressed }) => [styles.find, pressed && styles.pressed]}>
            <Icon name="search" size={18} color={theme.textSecondary} />
            <ThemedText type="small">Find an athlete</ThemedText>
          </Pressable>
        )
      ) : null}

      {sheet.athletes.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          There are no athletes in {sheet.team_name} for you to assess.
        </ThemedText>
      ) : shown.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No athlete matches.
        </ThemedText>
      ) : (
        // One athlete a row on a phone, two or three across on a tablet.
        <CardGrid gap={Spacing.four}>
          {shown.map((athlete) => {
          const line = athleteRow(athlete, progress, sheet, sheet.today);
          const name = athlete.name ?? 'Athlete';
          return (
            <Card key={athlete.id} style={styles.row}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/assessments/athlete', params: params(athlete.id) })}
                  style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
                  <View style={styles.words}>
                  <ThemedText type="cardTitle">{name}</ThemedText>
                  {athlete.left ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {LEFT_LINE}
                    </ThemedText>
                  ) : null}
                  <StatusLine text={line.text} tone={line.nudge ? 'attention' : 'quiet'} />
                  </View>
                  <Icon name="chevron-right" size={18} color={theme.textSecondary} />
                </Pressable>
              {sheet.closed || notStarted ? null : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Add an observation about ${name}`}
                  onPress={() => router.push({ pathname: '/assessments/observe', params: params(athlete.id) })}
                  style={({ pressed }) => [
                    styles.add,
                    { borderColor: theme.outline },
                    pressed && styles.pressed,
                  ]}>
                  <Icon name="plus" size={22} color={theme.text} />
                </Pressable>
              )}
            </Card>
          );
          })}
        </CardGrid>
      )}
      {sheet.hidden > 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {sheet.hidden === 1 ? '1 athlete isn’t' : `${sheet.hidden} athletes aren’t`} listed because
          you are their parent or guardian. The other selectors assess them.
        </ThemedText>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        {sheet.closed ? '' : 'Tap + to add an observation, or a name to read the assessment. '}There is
        no score or ranking.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  words: { flex: 1, minWidth: 0, gap: Spacing.half },
  find: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 44 },
  pressed: { opacity: 0.6 },
  // Outlined, so the names lead the page and not a column of yellow (UI-22).
  add: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
