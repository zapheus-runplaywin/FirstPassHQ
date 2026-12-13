import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormSection } from '@/components/form-section';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  AWARD_COLUMNS,
  awardSummary,
  closesLabel,
  isClosed,
  nominationsOpen,
  scoreLine,
  votingLabel,
} from '@/lib/awards';
import { formatShortDay } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { AdminAwardNomination, Award, AwardResult, AwardTurnout } from '@/lib/types';
import { seasonLabel, teamLabel, useTeams } from '@/lib/use-teams';

type UpcomingGame = {
  team_id: string;
  opponent: string;
  round_name: string | null;
  starts_at: string;
};

/** One award for admins: its settings, standings and who has voted. */
export default function AdminAwardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const teams = useTeams();
  const [award, setAward] = useState<Award | null>(null);
  const [results, setResults] = useState<AwardResult[]>([]);
  const [turnout, setTurnout] = useState<AwardTurnout[]>([]);
  // Nominations, with how many each person got and the reasons; never who made them.
  const [nominations, setNominations] = useState<AdminAwardNomination[]>([]);
  const [shortlistError, setShortlistError] = useState<string | null>(null);
  // Each group's linked PlayHQ games still to come, soonest first.
  const [upcoming, setUpcoming] = useState<UpcomingGame[]>([]);
  // Possible nominees with no date of birth, for an award with an age limit.
  const [missingBirthdays, setMissingBirthdays] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [a, r, t] = await Promise.all([
      supabase.from('awards').select(AWARD_COLUMNS).eq('id', id).single(),
      supabase.rpc('award_results', { p_award_id: id }),
      supabase.rpc('award_turnout', { p_award_id: id }),
    ]);
    setAward(a.data as Award | null);
    setResults((r.data as AwardResult[] | null) ?? []);
    setTurnout((t.data as AwardTurnout[] | null) ?? []);
    const loaded = a.data as Award | null;
    if (loaded?.nominations_close_at) {
      const { data } = await supabase.rpc('admin_award_nominations', { p_award_id: loaded.id });
      setNominations((data as AdminAwardNomination[] | null) ?? []);
    } else {
      setNominations([]);
    }
    if ((loaded?.nominee_max_age || loaded?.nominee_min_age) && loaded.nominees !== 'listed') {
      const { data } = await supabase.rpc('admin_award_missing_birthdays', {
        p_award_id: loaded.id,
      });
      setMissingBirthdays((data as number | null) ?? 0);
    } else {
      setMissingBirthdays(0);
    }
    if (loaded?.by_match) {
      const { data } = await supabase
        .from('fixtures')
        .select('team_id, opponent, round_name, starts_at')
        .in(
          'team_id',
          loaded.award_groups.map((g) => g.team_id),
        )
        .not('opponent', 'is', null)
        .gte('starts_at', new Date().toISOString())
        .order('starts_at');
      setUpcoming((data as UpcomingGame[] | null) ?? []);
    }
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

  async function setRemoved(row: AdminAwardNomination, removed: boolean) {
    setShortlistError(null);
    const { error } = await supabase.rpc('admin_set_award_nominee_removed', {
      p_award_id: id,
      p_team_id: row.team_id,
      p_nominee: row.nominee_key,
      p_removed: removed,
    });
    if (error) {
      setShortlistError(error.message);
      return;
    }
    await load();
  }

  if (!award) return <Screen>{null}</Screen>;

  const groupNames = award.award_groups.map((g) => {
    const team = teams.find((t) => t.id === g.team_id);
    return team ? teamLabel(team, teams) : 'Archived group';
  });
  const weighted = award.preseason_weight > 0;
  const groups = award.per_group
    ? award.award_groups.map((g, i) => ({ id: g.team_id as string | null, name: groupNames[i] }))
    : [{ id: null, name: null }];

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Stack.Screen options={{ title: award.name }} />
      <Card>
        <ThemedText type="smallBold">{award.name}</ThemedText>
        {award.description ? <ThemedText type="small">{award.description}</ThemedText> : null}
        <ThemedText type="small" themeColor="textSecondary">
          {awardSummary(award, groupNames)}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {seasonLabel(award.season)} · {votingLabel(award)}
          {weighted && award.preseason_closes_at
            ? ` · Preseason vote ${closesLabel(award.preseason_closes_at).replace(/^C/, 'c')}`
            : ''}
        </ThemedText>
        {award.nominees === 'listed' ? (
          <ThemedText type="small" themeColor="textSecondary">
            Nominees: {award.award_candidates.map((c) => c.name).join(', ')}
          </ThemedText>
        ) : null}
        {missingBirthdays > 0 ? (
          <StatusLine
            tone="attention"
            text={`${missingBirthdays} possible ${missingBirthdays === 1 ? 'nominee has' : 'nominees have'} no date of birth, so they can’t be voted for. Add it on their page in Members.`}
          />
        ) : null}
      </Card>

      <View style={styles.buttons}>
        <View style={styles.flex}>
          <Button
            title="Edit award"
            variant="secondary"
            onPress={() =>
              router.push({ pathname: '/admin/awards/edit', params: { id: award.id } })
            }
          />
        </View>
        <View style={styles.flex}>
          <Button
            title="Duplicate"
            variant="secondary"
            onPress={() =>
              router.push({ pathname: '/admin/awards/edit', params: { from: award.id } })
            }
          />
        </View>
      </View>

      {award.nominations_close_at ? (
        <FormSection
          title="Nominations"
          summary={`${nominations.filter((n) => !n.removed).length} on the shortlist${
            nominations.some((n) => n.removed)
              ? `, ${nominations.filter((n) => n.removed).length} taken off`
              : ''
          } · ${closesLabel(award.nominations_close_at)}`}
          initiallyOpen={nominationsOpen(award)}>
          {nominations.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Nobody has been nominated yet.
            </ThemedText>
          ) : null}
          {groups.map((group) => {
            const rows = nominations.filter((n) => n.team_id === group.id);
            if (rows.length === 0) return null;
            return (
              <Card key={group.id ?? 'club'}>
                {group.name ? <ThemedText type="smallBold">{group.name}</ThemedText> : null}
                {rows.map((n) => (
                  <View key={n.nominee_key} style={styles.nomination}>
                    <View style={styles.resultRow}>
                      <ThemedText
                        type="small"
                        themeColor={n.removed ? 'textSecondary' : undefined}
                        style={styles.flex}>
                        {n.nominee_name} · {n.nominations}{' '}
                        {n.nominations === 1 ? 'nomination' : 'nominations'}
                        {n.removed ? ' · taken off' : ''}
                      </ThemedText>
                      {turnout.some((t) => t.ballots > 0) ? null : (
                        <Button
                          title={n.removed ? 'Put back' : 'Take off'}
                          variant="secondary"
                          onPress={() => setRemoved(n, !n.removed)}
                        />
                      )}
                    </View>
                    {n.reasons.map((reason, i) => (
                      <ThemedText key={i} type="small" themeColor="textSecondary">
                        “{reason}”
                      </ThemedText>
                    ))}
                  </View>
                ))}
              </Card>
            );
          })}
          <ErrorText>{shortlistError}</ErrorText>
          <ThemedText type="small" themeColor="textSecondary">
            Everyone nominated is on the ballot unless you take them off. The shortlist is fixed
            once anyone votes. Nobody, admins included, sees who nominated whom.
          </ThemedText>
        </FormSection>
      ) : null}

      {isClosed(award.closes_at) ? (
        <Button
          title="Full results report"
          onPress={() =>
            router.push({ pathname: '/admin/reports/award', params: { id: award.id } })
          }
        />
      ) : null}

      {groups.map((group) => {
        const standings = results.filter((r) => r.team_id === group.id);
        const rounds = turnout.filter((t) => t.team_id === group.id);
        const next = upcoming.find((g) => g.team_id === group.id);
        return (
          <View key={group.id ?? 'club'} style={styles.section}>
            <ThemedText type="smallBold">{group.name ?? 'Results'}</ThemedText>
            {standings.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                No votes yet.
              </ThemedText>
            ) : (
              <Card>
                {standings.map((r, i) => (
                  <View key={`${r.nominee_name}-${i}`} style={styles.resultRow}>
                    <ThemedText type={i === 0 ? 'smallBold' : 'small'} style={styles.flex}>
                      {i + 1}. {r.nominee_name}
                    </ThemedText>
                    <ThemedText type={i === 0 ? 'smallBold' : 'small'}>
                      {weighted
                        ? `${Number(r.score).toFixed(1)}%`
                        : award.score_max
                          ? scoreLine(Number(r.score), r.votes)
                          : `${r.score} ${Number(r.score) === 1 ? 'point' : 'points'}`}
                    </ThemedText>
                  </View>
                ))}
                {weighted ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {award.preseason_weight}% from the preseason vote,{' '}
                    {100 - award.preseason_weight}% from matches. Points:{' '}
                    {standings
                      .slice(0, 3)
                      .map((r) => `${r.nominee_name} ${r.preseason_points} + ${r.match_points}`)
                      .join(', ')}
                    .
                  </ThemedText>
                ) : null}
              </Card>
            )}

            {rounds.length > 0 ? (
              <Card>
                <ThemedText type="small" themeColor="textSecondary">
                  Who has voted
                </ThemedText>
                {rounds.map((t) => (
                  <View
                    key={`${t.fixture_id ?? ''}${t.preseason ? 'pre' : ''}`}
                    style={styles.resultRow}>
                    <ThemedText type="small" style={styles.flex}>
                      {t.preseason
                        ? 'Preseason'
                        : t.fixture_label
                          ? `${t.fixture_label}${t.starts_at ? ` · ${formatShortDay(new Date(t.starts_at))}` : ''}`
                          : 'Ballots'}
                    </ThemedText>
                    <ThemedText type="small">
                      {t.ballots} of {t.voters}
                    </ThemedText>
                  </View>
                ))}
              </Card>
            ) : null}
            {award.by_match ? (
              next ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Next match: {next.round_name ?? 'Match'} v {next.opponent} ·{' '}
                  {formatShortDay(new Date(next.starts_at))}. Its vote opens when it starts.
                </ThemedText>
              ) : rounds.some((t) => t.fixture_id) ? (
                <ThemedText type="small" themeColor="textSecondary">
                  No more matches from PlayHQ.
                </ThemedText>
              ) : (
                <StatusLine
                  tone="attention"
                  text={`No PlayHQ games are linked to ${group.name ?? 'this group'}, so no match votes will open. Link it under Fixtures.`}
                />
              )
            ) : null}
          </View>
        );
      })}

      <ThemedText type="small" themeColor="textSecondary">
        Only admins see results. Nobody, admins included, can see who voted for whom.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  nomination: {
    gap: Spacing.one,
    paddingVertical: Spacing.two,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
});
