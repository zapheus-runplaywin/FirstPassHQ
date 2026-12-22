import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { SettingSwitch } from '@/components/setting-switch';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useFeature } from '@/lib/club';
import { formatShortDay } from '@/lib/format';
import {
  checkPlayhqLineup,
  COMPETITION_KINDS,
  copyPlayUpMoves,
  deletePlayUpMove,
  fetchCompetition,
  limitWarning,
  playedUpLabel,
  savePlayUpMove,
  setAskFirst,
  setCompetition,
  setPlayUpPlayed,
  type Competition,
  type CompetitionKind,
} from '@/lib/playing-up';

type Tab = 'about' | 'moves' | 'games';

/**
 * One PlayHQ competition for an admin (PLAY-1 to PLAY-5): what it's for (the
 * season's main competition, a preseason, a tour's games or other), and with
 * Playing up on, the moves it allows, each athlete's games played up and the
 * games still to confirm from PlayHQ's lineup or by hand.
 */
export default function CompetitionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const playingUp = useFeature('playingUp');
  const [comp, setComp] = useState<Competition | null>(null);
  const [tab, setTab] = useState<Tab>('about');
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [limit, setLimit] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setComp(await fetchCompetition(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t load the competition');
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function run(key: string, action: () => Promise<string | null>, done?: string) {
    setBusy(key);
    setError(null);
    setNotice(null);
    const failure = await action();
    setBusy(null);
    if (failure) setError(failure);
    else if (done) setNotice(done);
    await load();
    return !failure;
  }

  if (!comp) return <Screen>{error ? <ErrorText>{error}</ErrorText> : null}</Screen>;

  const tabs: { value: Tab; label: string }[] = [
    { value: 'about', label: 'About' },
    ...(playingUp
      ? [
          { value: 'moves' as const, label: `Moves (${comp.moves.length})` },
          {
            value: 'games' as const,
            label: comp.to_confirm.length ? `Games (${comp.to_confirm.length} to confirm)` : 'Games',
          },
        ]
      : []),
  ];
  const maxGames = limit.trim() ? Number(limit.trim()) : null;
  const limitOk = maxGames === null || (Number.isInteger(maxGames) && maxGames >= 1 && maxGames <= 50);
  const copyFrom = comp.others.filter((o) => o.moves > 0);

  async function addMove() {
    if (!from || !to) return;
    const saved = await run('add', () => savePlayUpMove(comp!.id, from, to, maxGames), 'Move saved.');
    if (saved) {
      setFrom(null);
      setTo(null);
      setLimit('');
    }
  }

  async function checkLineup(fixtureId: string) {
    setBusy(`check-${fixtureId}`);
    setError(null);
    setNotice(null);
    const result = await checkPlayhqLineup(fixtureId);
    setBusy(null);
    if ('error' in result) setError(result.error);
    else
      setNotice(
        result.marked
          ? `PlayHQ’s lineup marked ${result.marked} ${result.marked === 1 ? 'athlete' : 'athletes'}.`
          : 'PlayHQ has no lineup for this game. Mark them by hand.',
      );
    await load();
  }

  return (
    <Screen>
      <View>
        <ThemedText type="subtitle" accessibilityRole="header">{comp.name}</ThemedText>
      </View>
      {tabs.length > 1 ? (
        <ChipGroup oneLine options={tabs} selected={[tab]} onToggle={setTab} />
      ) : null}
      <ErrorText>{error}</ErrorText>
      {notice ? <ThemedText type="small">{notice}</ThemedText> : null}

      {tab === 'about' ? (
        <>
          <ChipGroup
            label="What it’s for"
            options={COMPETITION_KINDS}
            selected={[comp.kind]}
            onToggle={(kind: CompetitionKind) => {
              if (kind === 'tour') {
                setComp({ ...comp, kind });
                return;
              }
              run('kind', () => setCompetition(comp.id, kind, null));
            }}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Main is the season’s league: one a season. A preseason runs before it. A tour’s
            competition puts its games on the tour.
          </ThemedText>
          {comp.kind === 'tour' ? (
            comp.tours.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                Set up the tour first, from Tours in the Club tab.
              </ThemedText>
            ) : (
              <ChipGroup
                label="Which tour"
                options={comp.tours.map((t) => ({ value: t.id, label: t.name }))}
                selected={comp.tour_id ? [comp.tour_id] : []}
                onToggle={(tourId) => run('tour', () => setCompetition(comp.id, 'tour', tourId))}
              />
            )
          ) : null}
          {playingUp ? (
            <View style={styles.row}>
              <View style={styles.rowText}>
                <ThemedText type="smallBold">Ask before bringing in</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  For every competition. A head coach asks the athlete’s own head coach, who releases
                  them or keeps them. An ask nobody answers in 24 hours, or by 7 am on game day,
                  goes to the admins. Admins never need to ask.
                </ThemedText>
              </View>
              <SettingSwitch
                label="Ask before bringing in"
                value={comp.ask_first}
                onValueChange={(on) => run('ask', () => setAskFirst(on))}
              />
            </View>
          ) : null}
        </>
      ) : null}

      {tab === 'moves' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Only these moves are offered for this competition’s games. A move that isn’t listed
            can’t happen. HQ warns at a limit and never blocks: the competition decides.
          </ThemedText>
          {comp.moves.map((m) => (
            <Card key={m.id} style={styles.card}>
              <ThemedText type="cardTitle">
                {m.from_name} → {m.to_name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {m.max_games
                  ? `${m.max_games} ${m.max_games === 1 ? 'game' : 'games'}, then they must move up`
                  : 'No limit'}
              </ThemedText>
              <Button
                title="Remove"
                variant="secondary"
                onPress={() => run(`delete-${m.id}`, () => deletePlayUpMove(m.id), 'Move removed.')}
                busy={busy === `delete-${m.id}`}
              />
            </Card>
          ))}
          {comp.moves.length === 0 && copyFrom.length > 0 ? (
            <View style={styles.group}>
              {copyFrom.map((o) => (
                <Button
                  key={o.id}
                  title={`Copy ${o.moves} ${o.moves === 1 ? 'move' : 'moves'} from ${o.name}`}
                  variant="secondary"
                  onPress={() => run(`copy-${o.id}`, () => copyPlayUpMoves(o.id, comp.id), 'Moves copied.')}
                  busy={busy === `copy-${o.id}`}
                />
              ))}
            </View>
          ) : null}
          <ThemedText type="section">Add a move</ThemedText>
          <ChipGroup
            label="From"
            options={comp.teams.map((t) => ({ value: t.id, label: t.name }))}
            selected={from ? [from] : []}
            onToggle={setFrom}
          />
          <ChipGroup
            label="Up to"
            options={comp.teams.filter((t) => t.id !== from).map((t) => ({ value: t.id, label: t.name }))}
            selected={to ? [to] : []}
            onToggle={setTo}
          />
          <TextField
            label="Games before they must move up"
            value={limit}
            onChangeText={setLimit}
            keyboardType="number-pad"
            maxLength={2}
            placeholder="Empty for no limit"
          />
          {!limitOk ? <ErrorText>A limit is between 1 and 50 games.</ErrorText> : null}
          <Button title="Save move" onPress={addMove} busy={busy === 'add'} disabled={!from || !to || !limitOk} />
        </>
      ) : null}

      {tab === 'games' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            A game counts once PlayHQ’s lineup names the athlete or you mark it. HQ never guesses.
          </ThemedText>
          {comp.to_confirm.length > 0 ? <ThemedText type="section">To confirm</ThemedText> : null}
          {comp.to_confirm.map((g) => (
            <Card key={g.id} style={styles.card}>
              <ThemedText type="cardTitle">{g.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[g.team_name, g.opponent ? `v ${g.opponent}` : null, g.round_name, formatShortDay(new Date(g.starts_at))]
                  .filter(Boolean)
                  .join(' · ')}
              </ThemedText>
              <View style={styles.buttons}>
                <Button
                  title="Check PlayHQ’s lineup"
                  variant="secondary"
                  onPress={() => checkLineup(g.fixture_id)}
                  busy={busy === `check-${g.fixture_id}`}
                />
                <Button
                  title="Played"
                  variant="secondary"
                  onPress={() => run(`yes-${g.id}`, () => setPlayUpPlayed(g.id, true))}
                  busy={busy === `yes-${g.id}`}
                />
                <Button
                  title="Didn’t play"
                  variant="secondary"
                  onPress={() => run(`no-${g.id}`, () => setPlayUpPlayed(g.id, false))}
                  busy={busy === `no-${g.id}`}
                />
              </View>
            </Card>
          ))}
          <ThemedText type="section">Games played up</ThemedText>
          {comp.athletes.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Nobody has played up in this competition yet.
            </ThemedText>
          ) : null}
          {comp.athletes.map((a) => {
            const warning = limitWarning(a.name, a.played, a.max_games);
            return (
              <Card key={`${a.profile_id}-${a.to_team_id}`} style={styles.card}>
                <ThemedText type="cardTitle">{a.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {[`Into ${a.to_name}`, playedUpLabel(a.played, a.max_games), a.to_confirm ? `${a.to_confirm} to confirm` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </ThemedText>
                {warning ? <StatusLine text={warning} tone="attention" /> : null}
              </Card>
            );
          })}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
  buttons: { gap: Spacing.two, marginTop: Spacing.one },
  group: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  rowText: { flex: 1, gap: Spacing.half },
});
