import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDateTime, formatShortDay } from '@/lib/format';
import {
  fetchPlayhqCompetition,
  gamesFor,
  parsePlayhqLink,
  summarisePlayhqGames,
  type PlayhqCompetition,
  type PlayhqLink,
  type PlayhqLookup,
  type PlayhqSummary,
} from '@/lib/playhq';
import { useClub, useFeature } from '@/lib/club';
import { competitionKindLabel } from '@/lib/playing-up';
import { logger } from '@/lib/log';
import { supabase } from '@/lib/supabase';
import type { Fixture, PlayhqSeason } from '@/lib/types';
import { seasonLabel, teamLabel, useTeams } from '@/lib/use-teams';

const log = logger('fixtures');

/** Saves one PlayHQ team's games against our team; returns how many. */
async function saveTeamGames(found: PlayhqCompetition, playhqTeamId: string, teamId: string) {
  const games = gamesFor(found, playhqTeamId);
  const started = Date.now();
  const { data, error } = await supabase.rpc('save_playhq_fixtures', {
    p_playhq_team_id: playhqTeamId,
    p_games: games,
  });
  if (error) {
    log.error('Saving a team’s games failed', {
      playhq_team_id: playhqTeamId,
      team_id: teamId,
      sent_count: games.length,
      code: error.code,
      reason: error.message,
    });
    throw new Error(error.message);
  }
  const saved = (data as number | null) ?? 0;
  log.info('Saved a team’s games', {
    playhq_team_id: playhqTeamId,
    team_id: teamId,
    sent_count: games.length,
    bye_count: games.filter((g) => g.status === 'BYE').length,
    saved_count: saved,
    ms: Date.now() - started,
  });
  return saved;
}

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;

/** Games either side of today, for the teams PlayHQ ids given. */
function linkedSummary(found: PlayhqCompetition, playhqTeamIds: string[]) {
  return summarisePlayhqGames(playhqTeamIds.flatMap((id) => gamesFor(found, id)));
}

/**
 * What PlayHQ sent back, so an admin can see the link works: how fast it
 * answered and how many games it has in the last and next 12 months.
 */
function PlayhqCheck({
  found,
  linked,
  inCard = false,
}: {
  found: PlayhqLookup;
  linked: PlayhqSummary | null;
  /** Under a saved competition, set apart from the lines above it. */
  inCard?: boolean;
}) {
  const { summary } = found;
  const empty = summary.pastCount + summary.upcomingCount === 0;
  return (
    <View style={[styles.check, inCard && styles.checkInCard]}>
      <ThemedText type="smallBold">PlayHQ check</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        PlayHQ answered in{' '}
        {found.ms < 1000 ? `${found.ms} ms` : `${(found.ms / 1000).toFixed(1)} s`} with{' '}
        {plural(found.teams.length, 'team')}.
      </ThemedText>
      <ThemedText type="small">
        {plural(summary.pastCount, 'game')} in the last 12 months, {summary.upcomingCount} scheduled
        in the next 12 months.
      </ThemedText>
      {linked ? (
        <ThemedText type="small">
          Our teams: {plural(linked.pastCount, 'game')} in the last 12 months,{' '}
          {linked.upcomingCount} in the next 12 months.
        </ThemedText>
      ) : null}
      {empty ? (
        <ErrorText>
          PlayHQ has no games within 12 months of today. Check the link is for the right season.
        </ErrorText>
      ) : null}
    </View>
  );
}

/**
 * Admins add a PlayHQ competition by its link, say which of its teams are the
 * club's, and import their games. Refreshing picks up PlayHQ's changes.
 */
export default function FixturesScreen() {
  // Our teams usually have the club's short name in them.
  const { shortName } = useClub();
  const playingUp = useFeature('playingUp');
  const teams = useTeams();
  const seasons = [...new Set(teams.map((t) => t.season))].sort((a, b) => b - a);
  const [saved, setSaved] = useState<PlayhqSeason[] | null>(null);
  const [upcoming, setUpcoming] = useState<Fixture[]>([]);
  const [linkText, setLinkText] = useState('');
  const [link, setLink] = useState<PlayhqLink | null>(null);
  const [competition, setCompetition] = useState<PlayhqLookup | null>(null);
  // The last refresh of each saved competition, by its PlayHQ id.
  const [checks, setChecks] = useState<
    Record<string, { found: PlayhqLookup; linked: PlayhqSummary }>
  >({});
  const [links, setLinks] = useState<Record<string, string | null>>({});
  const [season, setSeason] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [s, f] = await Promise.all([
      supabase
        .from('playhq_seasons')
        .select(
          'playhq_season_id, name, url, season, imported_at, kind, playhq_teams (playhq_team_id, playhq_name, team_id)',
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('fixtures')
        .select(
          'id, team_id, team_name, opponent, round_name, grade_name, starts_at, time_tbc, venue, court, is_home, status',
        )
        .gte('starts_at', new Date(Date.now() - 6 * 3600 * 1000).toISOString())
        .order('starts_at')
        .limit(10),
    ]);
    if (s.error || f.error) {
      log.warn('Couldn’t load saved fixtures', {
        seasons_error: s.error?.message ?? null,
        fixtures_error: f.error?.message ?? null,
      });
    }
    setSaved((s.data as PlayhqSeason[] | null) ?? []);
    setUpcoming((f.data as Fixture[] | null) ?? []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function lookUp(text = linkText) {
    setError(null);
    setNotice(null);
    const parsed = parsePlayhqLink(text);
    if (!parsed) {
      // Not the text itself: it could be anything pasted.
      log.warn('Not a PlayHQ competition link', { length: text.trim().length });
      setError(
        'Paste the link to the competition on playhq.com, such as playhq.com/netball-australia/org/…/ec69e46d.',
      );
      return;
    }
    setBusy('lookup');
    try {
      const found = await fetchPlayhqCompetition(parsed);
      const existing = saved?.find((s) => s.playhq_season_id === found.id);
      log.info(existing ? 'Changing teams for a saved competition' : 'New competition', {
        competition_id: found.id,
        linked_count: existing?.playhq_teams.filter((t) => t.team_id).length ?? 0,
      });
      setLink(parsed);
      setCompetition(found);
      setSeason(existing?.season ?? null);
      setLinks(
        Object.fromEntries(
          (existing?.playhq_teams ?? []).map((t) => [t.playhq_team_id, t.team_id]),
        ),
      );
    } catch (e) {
      // fetchPlayhqCompetition has logged the details.
      setError(e instanceof Error ? e.message : 'Couldn’t reach PlayHQ');
    }
    setBusy(null);
  }

  /** Saves the team links, then every linked team's games. */
  async function importGames(found: PlayhqCompetition, url: string, forSeason: number) {
    const linked = Object.values(links).filter(Boolean).length;
    log.info('Saving competition', {
      competition_id: found.id,
      season: forSeason,
      team_count: Object.keys(links).length,
      linked_count: linked,
    });
    const { error: saveError } = await supabase.rpc('admin_save_playhq_season', {
      p_season_id: found.id,
      p_name: found.name,
      p_url: url,
      p_season: forSeason,
      p_teams: found.teams
        .filter((t) => t.id in links)
        .map((t) => ({
          playhq_team_id: t.id,
          playhq_name: t.name,
          team_id: links[t.id] ?? '',
        })),
    });
    if (saveError) {
      log.error('Saving competition failed', {
        competition_id: found.id,
        code: saveError.code,
        reason: saveError.message,
      });
      throw new Error(saveError.message);
    }
    let count = 0;
    for (const [teamId, ours] of Object.entries(links)) {
      if (!ours) continue;
      count += await saveTeamGames(found, teamId, ours);
    }
    log.info('Imported games', {
      competition_id: found.id,
      linked_count: linked,
      game_count: count,
    });
    return count;
  }

  async function save() {
    if (!competition || !link) return;
    setBusy('save');
    setError(null);
    try {
      const count = await importGames(competition, link.url, season ?? seasons[0]);
      const linked = linkedSummary(
        competition,
        Object.keys(links).filter((id) => links[id]),
      );
      setChecks((current) => ({
        ...current,
        [competition.id]: { found: competition, linked },
      }));
      setNotice(`Saved ${plural(count, 'game')} from ${competition.name}.`);
      setCompetition(null);
      setLinkText('');
      load();
    } catch (e) {
      log.error('Import failed', { competition_id: competition.id, error: e });
      setError(e instanceof Error ? e.message : 'Couldn’t save the fixtures');
    }
    setBusy(null);
  }

  async function refresh(s: PlayhqSeason) {
    const parsed = parsePlayhqLink(s.url);
    if (!parsed) {
      log.error('Saved competition has an unreadable link', {
        competition_id: s.playhq_season_id,
      });
      return;
    }
    setBusy(s.playhq_season_id);
    setError(null);
    setNotice(null);
    try {
      log.info('Refreshing competition', {
        competition_id: s.playhq_season_id,
        linked_count: s.playhq_teams.filter((t) => t.team_id).length,
      });
      const found = await fetchPlayhqCompetition(parsed);
      if (found.id !== s.playhq_season_id) {
        log.warn('PlayHQ returned a different competition', {
          competition_id: s.playhq_season_id,
          returned_id: found.id,
        });
      }
      let count = 0;
      for (const t of s.playhq_teams) {
        if (!t.team_id) continue;
        count += await saveTeamGames(found, t.playhq_team_id, t.team_id);
      }
      const linked = linkedSummary(
        found,
        s.playhq_teams.filter((t) => t.team_id).map((t) => t.playhq_team_id),
      );
      log.info('Refreshed games', {
        competition_id: s.playhq_season_id,
        game_count: count,
        past_12_months_count: linked.pastCount,
        next_12_months_count: linked.upcomingCount,
      });
      setChecks((current) => ({
        ...current,
        [s.playhq_season_id]: { found, linked },
      }));
      setNotice(`Updated ${plural(count, 'game')} from ${s.name}.`);
      load();
    } catch (e) {
      log.error('Refresh failed', {
        competition_id: s.playhq_season_id,
        error: e,
      });
      setError(e instanceof Error ? e.message : 'Couldn’t reach PlayHQ');
    }
    setBusy(null);
  }

  const shownTeams = competition
    ? competition.teams.filter((t) =>
        search.trim()
          ? t.name.toLowerCase().includes(search.trim().toLowerCase())
          : t.name.toLowerCase().includes(shortName.toLowerCase()) || links[t.id],
      )
    : [];
  const linkedCount = Object.values(links).filter(Boolean).length;

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        Fixtures come from PlayHQ. They show in each team’s calendar, and match awards open for
        voting when a game starts.
      </ThemedText>

      {saved?.map((s) => (
        <Card key={s.playhq_season_id}>
          <ThemedText type="smallBold">{s.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {competitionKindLabel(s.kind)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {seasonLabel(s.season)} ·{' '}
            {s.playhq_teams
              .filter((t) => t.team_id)
              .map((t) => {
                const team = teams.find((g) => g.id === t.team_id);
                return `${t.playhq_name} → ${team ? teamLabel(team, teams) : 'archived'}`;
              })
              .join(', ') || 'No teams linked'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {s.imported_at ? `Updated ${formatDateTime(new Date(s.imported_at))}` : 'Not imported'}
          </ThemedText>
          {checks[s.playhq_season_id] ? (
            <PlayhqCheck
              found={checks[s.playhq_season_id].found}
              linked={checks[s.playhq_season_id].linked}
              inCard
            />
          ) : null}
          <View style={styles.cardButtons}>
            <Button
              title="Refresh from PlayHQ"
              variant="secondary"
              onPress={() => refresh(s)}
              busy={busy === s.playhq_season_id}
            />
            <Button
              title="Change teams"
              variant="secondary"
              onPress={() => {
                setLinkText(s.url);
                lookUp(s.url);
              }}
            />
            <Button
              title={playingUp ? 'Competition and playing up' : 'What it’s for'}
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/admin/competition', params: { id: s.playhq_season_id } })
              }
            />
          </View>
        </Card>
      ))}

      {competition ? (
        <View style={styles.section}>
          <ThemedText type="smallBold">{competition.name}</ThemedText>
          {seasons.length > 1 ? (
            <ChipGroup
              label="Club season"
              options={seasons.map((s) => ({
                value: String(s),
                label: seasonLabel(s),
              }))}
              selected={[String(season ?? seasons[0])]}
              onToggle={(value) => setSeason(Number(value))}
            />
          ) : null}
          <Card>
            <PlayhqCheck
              found={competition}
              linked={
                linkedCount > 0
                  ? linkedSummary(
                      competition,
                      Object.keys(links).filter((id) => links[id]),
                    )
                  : null
              }
            />
          </Card>
          <ThemedText type="small" themeColor="textSecondary">
            Tap each of our teams and choose the squad or team it is.
          </ThemedText>
          <TextField
            label="Find a team"
            value={search}
            onChangeText={setSearch}
            placeholder="Type part of a team name"
            autoCorrect={false}
          />
          {shownTeams.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              {search.trim()
                ? 'No teams match.'
                : `No team names have “${shortName}” in them. Find our teams by name.`}
            </ThemedText>
          ) : null}
          {shownTeams.map((t) => {
            const ours = links[t.id];
            const team = teams.find((g) => g.id === ours);
            return (
              <Card key={t.id}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setOpen(open === t.id ? null : t.id)}>
                  <ThemedText type="smallBold">{t.name}</ThemedText>
                  <ThemedText type="small" themeColor={team ? undefined : 'textSecondary'}>
                    {t.grade ? `${t.grade} · ` : ''}
                    {team ? teamLabel(team, teams) : 'Not one of ours'}
                  </ThemedText>
                </Pressable>
                {open === t.id ? (
                  <ChipGroup
                    options={[
                      { value: '', label: 'Not one of ours' },
                      ...teams
                        .filter((g) => g.season === (season ?? seasons[0]))
                        .map((g) => ({
                          value: g.id,
                          label: teamLabel(g, teams),
                        })),
                    ]}
                    selected={[ours ?? '']}
                    onToggle={(value) => {
                      setLinks((current) => ({
                        ...current,
                        [t.id]: value || null,
                      }));
                      setOpen(null);
                    }}
                  />
                ) : null}
              </Card>
            );
          })}
          <Button
            title={`Import games for ${linkedCount} ${linkedCount === 1 ? 'team' : 'teams'}`}
            onPress={save}
            busy={busy === 'save'}
            disabled={linkedCount === 0}
          />
          <Button title="Cancel" variant="secondary" onPress={() => setCompetition(null)} />
        </View>
      ) : (
        <View style={styles.section}>
          <TextField
            label="Add a PlayHQ competition"
            value={linkText}
            onChangeText={setLinkText}
            placeholder="https://www.playhq.com/netball-australia/org/…"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          <Button
            title="Look up"
            onPress={() => lookUp()}
            busy={busy === 'lookup'}
            disabled={!linkText.trim()}
          />
        </View>
      )}

      {notice ? <ThemedText type="small">{notice}</ThemedText> : null}
      <ErrorText>{error}</ErrorText>

      {upcoming.length > 0 ? (
        <View style={styles.section}>
          <ThemedText type="smallBold">Coming up</ThemedText>
          {upcoming.map((f) => (
            <Card key={f.id}>
              <ThemedText type="smallBold">
                {f.team_name} {f.opponent ? `v ${f.opponent}` : '· Bye'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[
                  f.round_name,
                  f.time_tbc
                    ? `${formatShortDay(new Date(f.starts_at))}, time to be confirmed`
                    : formatDateTime(new Date(f.starts_at)),
                  [f.venue, f.court].filter(Boolean).join(' '),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </ThemedText>
            </Card>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  check: {
    gap: Spacing.one,
  },
  checkInCard: {
    marginTop: Spacing.two,
  },
  cardButtons: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
});
