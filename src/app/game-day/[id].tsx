import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { SettingSwitch } from '@/components/setting-switch';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDay } from '@/lib/format';
import {
  KIT_MAX,
  LINE_MAX,
  loadGameDayCard,
  loadPlayhqScore,
  parseScore,
  saveGameDayKit,
  saveGameDayLine,
  saveGameDayScore,
  scoreLine,
  type GameDayCard,
  type Score,
} from '@/lib/game-day';

/**
 * A game's game day card, for those who change it (GAME-10, GAME-11): the
 * team's coaches write a line to the team, its coaches and managers choose
 * what to wear, and they or an admin add the score once the game has started,
 * when PlayHQ has none. Opened from the card on Today and from the game in
 * the calendar.
 */
export default function GameDayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<GameDayCard | null | undefined>(undefined);
  const [playhq, setPlayhq] = useState<Score | null>(null);

  const load = useCallback(async () => {
    const loaded = await loadGameDayCard(id);
    setCard(loaded);
    if (loaded && new Date(loaded.starts_at) <= new Date()) setPlayhq(await loadPlayhqScore(id));
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (card === undefined) return <Screen>{null}</Screen>;
  if (card === null || !(card.can_edit_line || card.can_edit_kit || card.can_add_score)) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          Only the team’s coaches and managers, and admins, change a game day card.
        </ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <ThemedText type="subtitle" accessibilityRole="header">
          {card.team_name} v {card.opponent}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {formatDay(new Date(card.starts_at))}
        </ThemedText>
      </View>
      {card.can_edit_line ? <LineForm card={card} onSaved={load} /> : null}
      {card.can_edit_kit ? <KitForm card={card} onSaved={load} /> : null}
      {card.can_add_score ? <ScoreForm card={card} playhq={playhq} onSaved={load} /> : null}
    </Screen>
  );
}

function LineForm({ card, onSaved }: { card: GameDayCard; onSaved: () => void }) {
  const [line, setLine] = useState(card.coach_line ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  async function save() {
    setBusy(true);
    const failed = await saveGameDayLine(card.fixture_id, line);
    setBusy(false);
    setError(failed);
    setSaved(!failed);
    if (!failed) onSaved();
  }
  return (
    <View style={styles.section} testID="game-day-line-form">
      <TextField
        label="Your line to the team"
        value={line}
        onChangeText={(text) => {
          setLine(text);
          setSaved(false);
        }}
        maxLength={LINE_MAX}
        multiline
        placeholder="Tight defence, quick hands, and be loud on court."
      />
      <ThemedText type="small" themeColor="textSecondary">
        The team’s athletes, their parents and its staff read it on Today. Nobody can reply. {line.trim().length} of{' '}
        {LINE_MAX}
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      {saved ? <StatusLine tone="done" text="Saved" /> : null}
      <Button title={line.trim() ? 'Save the line' : 'Take the line away'} onPress={save} busy={busy} />
    </View>
  );
}

function KitForm({ card, onSaved }: { card: GameDayCard; onSaved: () => void }) {
  const [kit, setKit] = useState(card.game_kit ?? card.usual_kit ?? '');
  const [usual, setUsual] = useState(!card.game_kit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  async function save() {
    setBusy(true);
    const failed = await saveGameDayKit(card.fixture_id, kit, usual);
    setBusy(false);
    setError(failed);
    setSaved(!failed);
    if (!failed) onSaved();
  }
  return (
    <View style={styles.section} testID="game-day-kit-form">
      <TextField
        label="What to wear"
        value={kit}
        onChangeText={(text) => {
          setKit(text);
          setSaved(false);
        }}
        maxLength={KIT_MAX}
        placeholder="Home dress, black and gold"
      />
      <View style={styles.switchRow}>
        <ThemedText type="small" style={styles.grow}>
          The team’s usual kit, for every game
        </ThemedText>
        <SettingSwitch label="The team’s usual kit, for every game" value={usual} onValueChange={setUsual} />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {usual
          ? 'Every game shows this unless you change it for one game.'
          : card.usual_kit
            ? `For this game only. The usual kit is ${card.usual_kit}.`
            : 'For this game only.'}
      </ThemedText>
      <ErrorText>{error}</ErrorText>
      {saved ? <StatusLine tone="done" text="Saved" /> : null}
      <Button title="Save what to wear" onPress={save} busy={busy} />
    </View>
  );
}

function ScoreForm({
  card,
  playhq,
  onSaved,
}: {
  card: GameDayCard;
  playhq: Score | null;
  onSaved: () => void;
}) {
  const [us, setUs] = useState(card.our_score?.toString() ?? '');
  const [them, setThem] = useState(card.their_score?.toString() ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = new Date(card.starts_at) <= new Date();

  if (!started) {
    return (
      <Card style={styles.section}>
        <ThemedText type="cardTitle">Score</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Add the score here once the game has started, if PlayHQ doesn’t have it.
        </ThemedText>
      </Card>
    );
  }
  if (playhq) {
    return (
      <Card style={styles.section} testID="game-day-playhq-score">
        <ThemedText type="cardTitle">Score</ThemedText>
        <ThemedText type="small">
          {scoreLine(playhq.us, playhq.them)}, from PlayHQ. The card shows PlayHQ’s score, so there’s nothing to add.
        </ThemedText>
      </Card>
    );
  }

  async function save(clear: boolean) {
    const ours = clear ? null : parseScore(us);
    const theirs = clear ? null : parseScore(them);
    if (!clear && (ours === undefined || theirs === undefined || ours === null || theirs === null)) {
      setError('Add both scores, as numbers from 0 to 300');
      return;
    }
    setBusy(true);
    const failed = await saveGameDayScore(card.fixture_id, ours ?? null, theirs ?? null);
    setBusy(false);
    setError(failed);
    if (!failed) {
      if (clear) {
        setUs('');
        setThem('');
      }
      onSaved();
    }
  }

  return (
    <View style={styles.section} testID="game-day-score-form">
      <ThemedText type="section">Score</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        PlayHQ doesn’t have the score yet. Add it and the team sees it on Today.
      </ThemedText>
      <View style={styles.scores}>
        <View style={styles.grow}>
          <TextField label={card.team_name} accessibilityLabel={card.team_name} value={us} onChangeText={setUs} keyboardType="number-pad" maxLength={3} />
        </View>
        <View style={styles.grow}>
          <TextField label={card.opponent} accessibilityLabel={card.opponent} value={them} onChangeText={setThem} keyboardType="number-pad" maxLength={3} />
        </View>
      </View>
      {card.score_by_name && card.our_score !== null && card.their_score !== null ? (
        <ThemedText type="small" themeColor="textSecondary">
          {scoreLine(card.our_score, card.their_score)}, added by {card.score_by_name}
        </ThemedText>
      ) : null}
      <ErrorText>{error}</ErrorText>
      <Button title="Save the score" onPress={() => save(false)} busy={busy} />
      {card.our_score !== null ? (
        <Button title="Take the score away" variant="secondary" onPress={() => save(true)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.half,
  },
  section: {
    gap: Spacing.two,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  scores: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  grow: {
    flex: 1,
    minWidth: 0,
  },
});
