/**
 * The game day card (GAME-9 to GAME-11): on the day of one of the member's
 * PlayHQ games it takes Next up's place at the top of Today. Before the game
 * it counts down and says where to be and what to wear, with a coach's line
 * to the team; once the game is over it shows the score, when known, and how
 * the team went on its team goals.
 *
 * Nothing here can be liked, reacted to or answered: the coach's line is one
 * way. Won and lost are words, and goal outcomes are words with a mark beside
 * them, never the club's colour (UI-4).
 */
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatEventTime } from '@/lib/format';
import {
  countdown,
  loadGameDayCard,
  loadPlayhqScore,
  OUTCOME_LABELS,
  scoreLine,
  shownScore,
  type GameDay,
  type GameDayCard as CardData,
  type GoalOutcome,
  type Score,
} from '@/lib/game-day';
import type { SessionAction } from '@/lib/session';
import { startTime } from '@/lib/today';

/**
 * The card's data and PlayHQ's score for today's game, reloaded when the game
 * or its phase changes. `card` is undefined while loading and null when the
 * member doesn't see it (the switch is off for them, or it isn't their team).
 */
export function useGameDayCard(fixtureId: string | null, over: boolean) {
  const [loaded, setLoaded] = useState<{ fixtureId: string; card: CardData | null } | null>(null);
  const [score, setScore] = useState<{ fixtureId: string; score: Score | null } | null>(null);
  useEffect(() => {
    if (!fixtureId) return;
    let live = true;
    loadGameDayCard(fixtureId).then((c) => {
      if (live) setLoaded({ fixtureId, card: c && c.on_team ? c : null });
    });
    return () => {
      live = false;
    };
  }, [fixtureId, over]);
  useEffect(() => {
    if (!over || !fixtureId) return;
    let live = true;
    loadPlayhqScore(fixtureId).then((s) => {
      if (live) setScore({ fixtureId, score: s });
    });
    return () => {
      live = false;
    };
  }, [fixtureId, over]);
  // The last card for this game stays up while it reloads for a new phase.
  const card = !fixtureId ? null : loaded?.fixtureId === fixtureId ? loaded.card : undefined;
  const playhq = over && fixtureId && score?.fixtureId === fixtureId ? score.score : null;
  return { card, playhq };
}

const OUTCOME_MARKS: Record<Exclude<GoalOutcome, null>, IconName> = {
  achieved: 'check',
  partly: 'slash',
  not_yet: 'x',
};

export function GameDayCard({
  game,
  card,
  playhq,
  now,
  arriveBy,
  actions = [],
}: {
  game: GameDay;
  /** From useGameDayCard, once loaded and the member's. */
  card: CardData;
  playhq: Score | null;
  now: Date;
  /** The start of the team's warm-up before the game (src/lib/game-day.ts, arriveBy). */
  arriveBy: Date | null;
  /** Can't make it and Take attendance, as under Next up. */
  actions?: SessionAction[];
}) {
  const theme = useTheme();
  const over = game.phase === 'over';
  const { event } = game;
  const opponent = event.title.includes(' v ') ? event.title.split(' v ').slice(1).join(' v ') : event.title;
  const score = over ? shownScore(card, playhq) : null;
  const eyebrow = [
    game.phase === 'before' ? 'Game day' : game.phase === 'on' ? 'On now' : 'Full time',
    event.calendarName,
    event.description,
  ]
    .filter(Boolean)
    .join(' · ');
  const editable = card.can_edit_line || card.can_edit_kit || card.can_add_score;

  return (
    <View style={styles.wrap} testID="game-day-card">
      <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
        <View style={[styles.strip, { backgroundColor: event.color }]} />
        <View style={styles.body}>
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.eyebrow}>
            {eyebrow}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${eyebrow}, against ${opponent}. Opens the game`}
            onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}>
            <ThemedText style={styles.opponent} numberOfLines={2}>
              vs {opponent}
            </ThemedText>
          </Pressable>

          {game.phase === 'before' ? (
            <View style={styles.countdownRow} testID="game-day-countdown">
              <ThemedText style={styles.big} numberOfLines={1} adjustsFontSizeToFit>
                {event.allDay ? 'Today' : countdown(event.start, now)}
              </ThemedText>
              <View style={styles.grow}>
                <ThemedText type="small" themeColor="textSecondary">
                  {event.allDay ? 'Start time to be confirmed' : `to the ${startTime(event)} start`}
                </ThemedText>
                {arriveBy ? (
                  <ThemedText type="smallBold">Arrive by {startTime({ ...event, start: arriveBy, allDay: false })}</ThemedText>
                ) : null}
              </View>
            </View>
          ) : game.phase === 'on' ? (
            <ThemedText type="small" themeColor="textSecondary" testID="game-day-on">
              Started {formatEventTime(event)}
            </ThemedText>
          ) : score ? (
            <View testID="game-day-score">
              <ThemedText style={styles.big} accessibilityLabel={`${scoreLine(score.us, score.them)} against ${opponent}`}>
                {scoreLine(score.us, score.them)}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {score.from === 'PlayHQ' ? 'Score from PlayHQ' : `Score added by ${score.from}`}
              </ThemedText>
            </View>
          ) : (
            <ThemedText type="small" themeColor="textSecondary" testID="game-day-no-score">
              No score yet
            </ThemedText>
          )}

          {!over && event.location ? (
            <View style={styles.row}>
              <Icon name="map-pin" size={16} color={theme.textSecondary} />
              <ThemedText type="small" style={styles.grow}>
                {event.location}
              </ThemedText>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`Directions to ${event.location}. Opens your maps app`}
                hitSlop={8}
                onPress={() => Linking.openURL(mapsLink(event.location!)).catch(() => {})}>
                <ThemedText type="smallBold" style={{ color: theme.tint }}>
                  Directions
                </ThemedText>
              </Pressable>
            </View>
          ) : null}
          {!over && card.kit ? (
            <View style={styles.row} testID="game-day-kit">
              <Icon name="user" size={16} color={theme.textSecondary} />
              <ThemedText type="small" style={styles.grow}>
                Wear: <ThemedText type="smallBold">{card.kit}</ThemedText>
              </ThemedText>
            </View>
          ) : null}

          {!over && card.coach_line ? (
            <View style={[styles.quote, { backgroundColor: theme.backgroundSelected }]} testID="game-day-line">
              <ThemedText style={styles.quoteText}>“{card.coach_line}”</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[card.line_by_name, card.line_by_title].filter(Boolean).join(', ')}
              </ThemedText>
            </View>
          ) : null}

          {over && card.team_goals && card.team_goals.length > 0 ? (
            <View style={styles.goals} testID="game-day-goals">
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.eyebrow}>
                Team goals
              </ThemedText>
              {card.team_goals.map((goal, index) => (
                <View key={index} style={styles.row}>
                  {goal.outcome ? (
                    <Icon
                      name={OUTCOME_MARKS[goal.outcome]}
                      size={16}
                      color={goal.outcome === 'achieved' ? theme.positive : theme.text}
                    />
                  ) : (
                    <View style={styles.markSpace} />
                  )}
                  <ThemedText type="small" style={styles.grow}>
                    {goal.outcome ? (
                      <ThemedText
                        type="smallBold"
                        style={goal.outcome === 'achieved' ? { color: theme.positive } : undefined}>
                        {OUTCOME_LABELS[goal.outcome]} ·{' '}
                      </ThemedText>
                    ) : null}
                    {goal.body}
                  </ThemedText>
                </View>
              ))}
              {card.team_review ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Coaches: “{card.team_review}”
                </ThemedText>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      {actions.length > 0 || editable ? (
        <View style={styles.actions} testID="game-day-actions">
          {actions.map((action) => (
            <ActionPill key={action.key} icon={action.icon} title={action.title} onPress={() => router.push(action.href)} />
          ))}
          {editable ? (
            <ActionPill
              icon="edit-2"
              title={over && card.can_add_score && !score ? 'Add the score' : 'Edit game day'}
              onPress={() => router.push({ pathname: '/game-day/[id]', params: { id: game.fixtureId } })}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function ActionPill({ icon, title, onPress }: { icon: IconName; title: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
      ]}>
      <Icon name={icon} size={14} color={theme.tint} />
      <ThemedText type="smallBold">{title}</ThemedText>
    </Pressable>
  );
}

/** The phone's own maps app, searching for the venue. */
export function mapsLink(place: string) {
  const q = encodeURIComponent(place);
  return Platform.OS === 'ios' ? `http://maps.apple.com/?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.two,
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  strip: {
    height: 6,
  },
  body: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  eyebrow: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  opponent: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 24,
    lineHeight: 30,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  big: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 38,
    lineHeight: 44,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  grow: {
    flex: 1,
    minWidth: 0,
  },
  quote: {
    borderRadius: 12,
    padding: Spacing.three,
    gap: Spacing.half,
  },
  quoteText: {
    fontFamily: BrandFonts.bold,
    fontSize: 16,
    lineHeight: 22,
  },
  goals: {
    gap: Spacing.one,
  },
  markSpace: {
    width: 16,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
    borderRadius: 999,
  },
});
