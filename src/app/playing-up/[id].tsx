import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDateTime } from '@/lib/format';
import {
  answerPlayUp,
  bringInForGame,
  cancelPlayUp,
  fetchGamePlayUps,
  fetchPlayUpChoices,
  limitWarning,
  playedUpLabel,
  playUpStatus,
  type GamePlayUps,
  type PlayUpChoice,
} from '@/lib/playing-up';

/**
 * One PlayHQ game's playing up (PLAY-3 to PLAY-5). The game's head coach, or
 * an admin, brings in athletes the competition's moves allow, for that game's
 * day. The athlete's own head coach is told and, where the club asks first,
 * releases or declines; an ask nobody answers goes to the admins.
 */
export default function GamePlayUpsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [game, setGame] = useState<GamePlayUps | null>(null);
  const [choices, setChoices] = useState<PlayUpChoice[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const g = await fetchGamePlayUps(id);
      setGame(g);
      setChoices(g?.can_bring_in && g.has_moves ? await fetchPlayUpChoices(id) : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t load this game');
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function run(key: string, action: () => Promise<string | null>) {
    setBusy(key);
    setError(null);
    const failure = await action();
    setBusy(null);
    if (failure) setError(failure);
    await load();
  }

  if (!game) return <Screen>{error ? <ErrorText>{error}</ErrorText> : null}</Screen>;

  const f = game.fixture;
  const groups = new Map<string, PlayUpChoice[]>();
  for (const c of choices) groups.set(c.from_name, [...(groups.get(c.from_name) ?? []), c]);

  return (
    <Screen>
      <View>
        <ThemedText type="subtitle" accessibilityRole="header">
          {f.team_name} {f.opponent ? `v ${f.opponent}` : ''}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[f.round_name, formatDateTime(new Date(f.starts_at)), [f.venue, f.court].filter(Boolean).join(' ')]
            .filter(Boolean)
            .join(' · ')}
        </ThemedText>
        {game.competition ? (
          <ThemedText type="small" themeColor="textSecondary">
            {game.competition.name}
          </ThemedText>
        ) : null}
      </View>
      <ErrorText>{error}</ErrorText>

      <ThemedText type="section">Playing up this game</ThemedText>
      {game.play_ups.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nobody yet.
        </ThemedText>
      ) : null}
      {game.play_ups.map((p) => (
        <Card key={p.id} style={styles.card}>
          <ThemedText type="cardTitle">{p.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {[p.from_name ? `From ${p.from_name}` : null, playedUpLabel(p.games_played, p.max_games)]
              .filter(Boolean)
              .join(' · ')}
          </ThemedText>
          <StatusLine
            text={playUpStatus(p)}
            tone={p.state === 'in' ? 'done' : p.state === 'asked' ? 'attention' : 'quiet'}
          />
          {p.can_answer ? (
            <View style={styles.buttons}>
              <Button
                title="Release"
                onPress={() => run(`release-${p.id}`, () => answerPlayUp(p.id, true))}
                busy={busy === `release-${p.id}`}
              />
              <Button
                title="Keep them"
                variant="secondary"
                onPress={() => run(`decline-${p.id}`, () => answerPlayUp(p.id, false))}
                busy={busy === `decline-${p.id}`}
              />
            </View>
          ) : null}
          {game.can_bring_in && p.played === null ? (
            <Button
              title={p.state === 'asked' ? 'Take back the ask' : 'Take off this game'}
              variant="secondary"
              onPress={() => run(`cancel-${p.id}`, () => cancelPlayUp(p.id))}
              busy={busy === `cancel-${p.id}`}
            />
          ) : null}
        </Card>
      ))}

      {game.can_bring_in ? (
        <>
          <ThemedText type="section">Bring in for this game</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {game.ask_first && !game.is_admin
              ? 'Tap an athlete to ask their head coach. Once they release them, the athlete is in your team for this game’s day and keeps their own team.'
              : 'Tap an athlete to bring them in. They’re in your team for this game’s day and keep their own team. Their head coach is told.'}
          </ThemedText>
          {!game.has_moves ? (
            <ThemedText type="small" themeColor="textSecondary">
              This competition lists no moves into {f.team_name}, so nobody can play up. An admin
              sets the moves from Fixtures.
            </ThemedText>
          ) : choices.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Nobody else to bring in.
            </ThemedText>
          ) : null}
          {[...groups].map(([from, list]) => (
            <View key={from} style={styles.group}>
              <ThemedText type="small" themeColor="textSecondary">
                From {from}
              </ThemedText>
              {list.map((c) => {
                const warning = limitWarning(c.name, c.played, c.max_games);
                return (
                  <Card key={c.id} style={styles.card}>
                    <ThemedText type="cardTitle">{c.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {playedUpLabel(c.played, c.max_games)}
                    </ThemedText>
                    {warning ? <StatusLine text={warning} tone="attention" /> : null}
                    <Button
                      title={game.ask_first && !game.is_admin ? 'Ask their head coach' : 'Bring in'}
                      variant="secondary"
                      onPress={() => run(`in-${c.id}`, () => bringInForGame(id, c.id))}
                      busy={busy === `in-${c.id}`}
                    />
                  </Card>
                );
              })}
            </View>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
  buttons: { gap: Spacing.two, marginTop: Spacing.one },
  group: { gap: Spacing.two },
});
