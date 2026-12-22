import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CheckInBars } from '@/components/check-in-bars';
import { RowGroup } from '@/components/row-group';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { CheckInTrends } from '@/components/trend-chart';
import { Card, ChipGroup, PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useFeature, useSquads } from '@/lib/club';
import {
  answersLine,
  averagesLine,
  flaggedWords,
  isFlagged,
  today,
  useCanSeeCheckInOverview,
  useCheckInOverview,
  useCheckInSummary,
  useIsCheckInCoach,
} from '@/lib/check-ins';
import { toDateString } from '@/lib/injuries';
import { useCoachLoadFlagCount } from '@/lib/load-monitoring';
import { supabase } from '@/lib/supabase';
import type {
  CheckInBoardRow,
  CheckInOverviewRow,
  CheckInScores,
  CheckInTrendDay,
} from '@/lib/types';
import { teamLabel, useTeams } from '@/lib/use-teams';

const views = [
  { value: 'today', label: 'Day by day' },
  { value: 'trends', label: 'Trends' },
];

const periods = [
  { value: '14', label: '2 weeks' },
  { value: '28', label: '4 weeks' },
  { value: '91', label: '3 months' },
];

/** The whole club, in the trends group chips. */
const CLUB = 'club';

const days = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
];

function yesterday() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return toDateString(date);
}

export default function CheckInsScreen() {
  const params = useLocalSearchParams<{ team?: string }>();
  const teams = useTeams();
  const usesSquads = useSquads();
  const isCoach = useIsCheckInCoach();
  const loadOn = useFeature('trainingLoad');
  const loadFlags = useCoachLoadFlagCount(isCoach && loadOn);
  const canSeeOverview = useCanSeeCheckInOverview();
  const { checkInSummary, reloadCheckInSummary } = useCheckInSummary();
  const coached = checkInSummary.map((s) => ({ value: s.team_id, label: s.team_name }));
  const [choice, setChoice] = useState<string | null>(null);
  const [day, setDay] = useState('today');
  const [view, setView] = useState('today');
  const [board, setBoard] = useState<CheckInBoardRow[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Opened from a session on the calendar, that squad or team starts chosen
  // (when it is one of theirs).
  const wanted = checkInSummary.find((s) => s.team_id === params.team)?.team_id;
  const selected = choice ?? wanted ?? checkInSummary[0]?.team_id ?? null;
  const dayString = day === 'today' ? today() : yesterday();
  const { checkInOverview, reloadCheckInOverview } = useCheckInOverview(dayString);

  const load = useCallback(async () => {
    if (!selected) return;
    const { data } = await supabase.rpc('check_in_board', {
      p_team_id: selected,
      p_day: dayString,
    });
    setBoard((data as CheckInBoardRow[] | null) ?? []);
  }, [selected, dayString]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([load(), reloadCheckInSummary(), reloadCheckInOverview()]);
    setRefreshing(false);
  }

  const done = (board ?? []).filter((r) => r.checked_in_at !== null);
  const flagged = done.filter(isFlagged);
  const fine = done.filter((r) => !isFlagged(r));
  const missing = (board ?? []).filter((r) => r.checked_in_at === null);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ChipGroup options={views} selected={[view]} onToggle={setView} />
      {view === 'trends' ? (
        <Trends
          groups={[
            ...(canSeeOverview ? [{ value: CLUB, label: 'Whole club' }] : []),
            ...coached,
            ...(checkInOverview ?? [])
              .filter((g) => !coached.some((c) => c.value === g.team_id))
              .map((g) => {
                const team = teams.find((t) => t.id === g.team_id);
                return { value: g.team_id, label: team ? teamLabel(team, teams) : g.team_name };
              }),
          ]}
        />
      ) : (
        <>
          <ChipGroup options={days} selected={[day]} onToggle={setDay} />

          {canSeeOverview ? (
            <View style={styles.section}>
              <ThemedText type="section">Club overview</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {usesSquads
                  ? 'Average scores out of 5 (5 is best) for each squad, then for each team once the squad phase is complete.'
                  : 'Average scores out of 5 (5 is best) for each team.'}{' '}
                Scores show once 3 athletes have checked in, so they can’t point to one person.
              </ThemedText>
              {checkInOverview?.map((g) => {
                const team = teams.find((t) => t.id === g.team_id);
                return (
                  <OverviewRow
                    key={g.team_id}
                    row={g}
                    label={team ? teamLabel(team, teams) : g.team_name}
                  />
                );
              })}
            </View>
          ) : null}

          {isCoach && loadOn ? (
            <PressableCard onPress={() => router.push('/check-ins/load')}>
              <ThemedText type="cardTitle">Training load</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {loadFlags > 0
                  ? `${loadFlags} ${loadFlags === 1 ? 'athlete' : 'athletes'} worth a chat about their training this week`
                  : 'Prompts from the sessions your athletes log'}
              </ThemedText>
            </PressableCard>
          ) : null}

          {isCoach ? (
            coached.length > 0 ? (
              <>
                <ChipGroup
                  label="Your squads and teams"
                  options={coached}
                  selected={selected ? [selected] : []}
                  onToggle={(value) => {
                    setChoice(value);
                    setBoard(null);
                  }}
                />

                {board === null ? null : board.length === 0 ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    No athletes to show. Athletes under 18 show here once a parent or guardian gives
                    consent.
                  </ThemedText>
                ) : (
                  <>
                    <ThemedText type="small" themeColor="textSecondary">
                      {done.length} of {board.length} checked in
                      {flagged.length > 0 ? ` · ${flagged.length} flagged` : ''}. Either of the two
                      lowest answers to a question flags an athlete. Athletes under 18 show here
                      once a parent or guardian gives consent.
                    </ThemedText>

                    {flagged.length > 0 ? (
                      <View style={styles.section}>
                        <StatusLine
                          text={`Talk to ${flagged.length} ${flagged.length === 1 ? 'athlete' : 'athletes'}`}
                          tone="attention"
                          section
                        />
                        {flagged.map((r) => (
                          <AthleteRow key={r.athlete_id} row={r} />
                        ))}
                      </View>
                    ) : null}

                    {fine.length > 0 ? (
                      <View style={styles.section}>
                        <ThemedText type="section">Doing fine</ThemedText>
                        <RowGroup>
                          {fine.map((r) => (
                            <AthleteRow key={r.athlete_id} row={r} />
                          ))}
                        </RowGroup>
                      </View>
                    ) : null}

                    {missing.length > 0 ? (
                      <View style={styles.section}>
                        <ThemedText type="section">Not checked in</ThemedText>
                        <RowGroup>
                          {missing.map((r) => (
                            <PressableCard
                              key={r.athlete_id}
                              onPress={() =>
                                router.push({
                                  pathname: '/check-ins/athlete/[id]',
                                  params: { id: r.athlete_id, name: r.full_name ?? '' },
                                })
                              }>
                              <ThemedText type="small">
                                {r.full_name ?? 'Unnamed athlete'}
                              </ThemedText>
                            </PressableCard>
                          ))}
                        </RowGroup>
                      </View>
                    ) : null}
                  </>
                )}
              </>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                {usesSquads
                  ? 'You don’t coach a squad that’s still in its squad phase, or a team named from one.'
                  : 'You don’t coach a team yet.'}
              </ThemedText>
            )
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** Daily averages over time for one group, or the whole club. */
function Trends({ groups }: { groups: { value: string; label: string }[] }) {
  const [choice, setChoice] = useState<string | null>(null);
  const [period, setPeriod] = useState('28');
  const [trend, setTrend] = useState<CheckInTrendDay[] | null>(null);
  const selected = choice ?? groups[0]?.value ?? null;

  useEffect(() => {
    if (!selected) return;
    let current = true;
    const since = new Date();
    since.setDate(since.getDate() - Number(period) + 1);
    supabase
      .rpc('check_in_trend', {
        p_team_id: selected === CLUB ? null : selected,
        p_since: toDateString(since),
        p_until: today(),
      })
      .then(({ data }) => {
        if (current) setTrend((data as CheckInTrendDay[] | null) ?? []);
      });
    return () => {
      current = false;
    };
  }, [selected, period]);

  if (groups.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        There’s no squad or team to show yet.
      </ThemedText>
    );
  }

  return (
    <>
      <ChipGroup
        options={groups}
        selected={selected ? [selected] : []}
        onToggle={(value) => {
          setChoice(value);
          setTrend(null);
        }}
      />
      <ChipGroup
        options={periods}
        selected={[period]}
        onToggle={(value) => {
          setPeriod(value);
          setTrend(null);
        }}
      />
      {trend ? <CheckInTrends days={trend} /> : null}
    </>
  );
}

/** One squad or team's averages in the committee overview. */
function OverviewRow({ row, label }: { row: CheckInOverviewRow; label: string }) {
  const hasScores = row.avg_sleep !== null;
  return (
    <Card>
      <View style={styles.rowHeader}>
        <ThemedText type="cardTitle">{label}</ThemedText>
        {row.flagged_count ? (
          <StatusLine text={`${row.flagged_count} flagged`} tone="attention" inline />
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {row.team_kind === 'squad' ? 'Squad' : 'Team'} · {row.checked_in_count} of{' '}
        {row.athlete_count} checked in
      </ThemedText>
      <ThemedText type="small" themeColor={hasScores ? 'text' : 'textSecondary'}>
        {hasScores
          ? averagesLine((key) => Number(row[`avg_${key}`]))
          : 'Scores show once 3 athletes have checked in'}
      </ThemedText>
    </Card>
  );
}

function AthleteRow({ row }: { row: CheckInBoardRow }) {
  const flagged = flaggedWords(row);
  return (
    <PressableCard
      onPress={() =>
        router.push({
          pathname: '/check-ins/athlete/[id]',
          params: { id: row.athlete_id, name: row.full_name ?? '' },
        })
      }>
      <ThemedText type="cardTitle">{row.full_name ?? 'Unnamed athlete'}</ThemedText>
      {flagged ? (
        <StatusLine text={flagged} tone="attention" />
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {answersLine(row as CheckInScores)}
        </ThemedText>
      )}
      {row.note ? <ThemedText type="small">“{row.note}”</ThemedText> : null}
      {flagged ? <CheckInBars scores={row as CheckInScores} /> : null}
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
});
