/**
 * The game day card on Today (GAME-9 to GAME-11): on the day of one of the
 * member's PlayHQ games, Today leads with it. Before the game it counts down
 * and says where to be and what to wear, with a coach's line to the team;
 * once it's over it shows the score, when known, and the team goal outcomes.
 *
 * The database decides who sees a card (game_day_card); this file picks the
 * game from the events Today already has and talks to the database.
 */
import type { CalendarEvent } from '@/lib/calendar';
import { clubDay } from '@/lib/club-time';
import { supabase } from '@/lib/supabase';

/** Fixtures from PlayHQ are in the calendar under this id (src/lib/use-events.ts). */
const FIXTURE_PREFIX = 'fixture:';

/** A warm-up counts as the arrive-by time when it starts this long before the game, or less. */
export const WARM_UP_MINUTES = 120;

/** The longest a coach's line can be, as the database allows. */
export const LINE_MAX = 120;
/** The longest a kit can be. */
export const KIT_MAX = 60;

export type GamePhase = 'before' | 'on' | 'over';

export type GameDay = {
  event: CalendarEvent;
  /** The fixture's id in HQ. */
  fixtureId: string;
  phase: GamePhase;
};

/** The fixture's id behind a calendar event, or null when it isn't a PlayHQ game. */
export function fixtureIdOf(event: CalendarEvent): string | null {
  return event.id.startsWith(FIXTURE_PREFIX) ? event.id.slice(FIXTURE_PREFIX.length) : null;
}

/** A game, not a bye: PlayHQ byes are titled "<team> · Bye". */
function isGame(event: CalendarEvent) {
  return fixtureIdOf(event) !== null && !event.title.endsWith(' · Bye') && !event.cancelled;
}

export function phaseOf(event: CalendarEvent, now: Date): GamePhase {
  if (event.allDay || now < event.start) return 'before';
  return now < event.end ? 'on' : 'over';
}

/**
 * Today's game for the card: the next one today that isn't over, or, once
 * they all are, the last one played today. Null on a day without a game.
 */
export function gameDayOf(events: CalendarEvent[], now: Date): GameDay | null {
  const today = clubDay(now);
  const games = events
    .filter((event) => isGame(event) && clubDay(event.start) === today)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  if (games.length === 0) return null;
  const event = games.find((g) => phaseOf(g, now) !== 'over') ?? games[games.length - 1];
  return { event, fixtureId: fixtureIdOf(event)!, phase: phaseOf(event, now) };
}

/**
 * When to arrive: the start of a warm-up or meeting the team has in its
 * calendar just before the game (ending by the start, beginning at most
 * WARM_UP_MINUTES before). Null when there isn't one.
 */
export function arriveBy(game: CalendarEvent, events: CalendarEvent[]): Date | null {
  const teams = new Set(game.teamIds ?? []);
  if (teams.size === 0 || game.allDay) return null;
  const earliest = game.start.getTime() - WARM_UP_MINUTES * 60 * 1000;
  const before = events.filter(
    (e) =>
      e !== game &&
      !e.allDay &&
      !e.cancelled &&
      fixtureIdOf(e) === null &&
      (e.teamIds ?? []).some((id) => teams.has(id)) &&
      e.start.getTime() >= earliest &&
      e.start < game.start &&
      e.end <= game.start,
  );
  if (before.length === 0) return null;
  return new Date(Math.min(...before.map((e) => e.start.getTime())));
}

/** Such as "2h 15m", "45m" or "Under a minute", until the game starts. */
export function countdown(start: Date, now: Date): string {
  return countdownMinutes(Math.ceil((start.getTime() - now.getTime()) / 60000));
}

/** The same for a number of minutes, such as "2h 15m". */
export function countdownMinutes(minutes: number): string {
  if (minutes <= 1) return 'Under a minute';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** Such as "Won 48–41", "Lost 30–35" or "Drew 40–40". */
export function scoreLine(us: number, them: number): string {
  const word = us > them ? 'Won' : us < them ? 'Lost' : 'Drew';
  return `${word} ${us}–${them}`;
}

export type GoalOutcome = 'achieved' | 'partly' | 'not_yet' | null;

export const OUTCOME_LABELS: Record<Exclude<GoalOutcome, null>, string> = {
  achieved: 'Achieved',
  partly: 'Partly',
  not_yet: 'Not yet',
};

/** What the database gives the card (game_day_card). */
export type GameDayCard = {
  fixture_id: string;
  team_name: string;
  opponent: string;
  starts_at: string;
  /** False for an admin outside the team, who opens it only to add the score. */
  on_team: boolean;
  coach_line: string | null;
  line_by_name: string | null;
  line_by_title: string | null;
  /** This game's kit, or else the team's usual kit. */
  kit: string | null;
  usual_kit: string | null;
  game_kit: string | null;
  our_score: number | null;
  their_score: number | null;
  score_by_name: string | null;
  /** Null for those who don't read team goals (GOAL-3). */
  team_goals: { body: string; outcome: GoalOutcome }[] | null;
  team_review: string | null;
  can_edit_line: boolean;
  can_edit_kit: boolean;
  can_add_score: boolean;
};

/** The card, or null when the member doesn't see it (or the switch is off). */
export async function loadGameDayCard(fixtureId: string): Promise<GameDayCard | null> {
  const { data, error } = await supabase.rpc('game_day_card', { p_fixture_id: fixtureId });
  if (error || !data) return null;
  return data as GameDayCard;
}

export type Score = { us: number; them: number };

/** PlayHQ's score for the game, or null when it has none (or can't be reached). */
export async function loadPlayhqScore(fixtureId: string): Promise<Score | null> {
  try {
    const { data, error } = await supabase.functions.invoke('playhq', { body: { gameDayFixtureId: fixtureId } });
    if (error || !data) return null;
    const score = (data as { score?: Score | null }).score;
    return score && typeof score.us === 'number' && typeof score.them === 'number' ? score : null;
  } catch {
    return null;
  }
}

/**
 * The score to show: PlayHQ's when it has one, otherwise the one the team's
 * coach, manager or an admin added. Null when neither is known.
 */
export function shownScore(
  card: Pick<GameDayCard, 'our_score' | 'their_score' | 'score_by_name'> | null,
  playhq: Score | null,
): (Score & { from: string }) | null {
  if (playhq) return { ...playhq, from: 'PlayHQ' };
  if (card && card.our_score !== null && card.their_score !== null) {
    return { us: card.our_score, them: card.their_score, from: card.score_by_name ?? 'the club' };
  }
  return null;
}

async function call(fn: string, args: Record<string, unknown>) {
  const { error } = await supabase.rpc(fn, args);
  return error ? error.message : null;
}

export function saveGameDayLine(fixtureId: string, line: string) {
  return call('save_game_day_line', { p_fixture_id: fixtureId, p_line: line.trim() });
}

export function saveGameDayKit(fixtureId: string, kit: string, usual: boolean) {
  return call('save_game_day_kit', { p_fixture_id: fixtureId, p_kit: kit.trim(), p_usual: usual });
}

/** Both empty takes the score away. */
export function saveGameDayScore(fixtureId: string, us: number | null, them: number | null) {
  return call('save_game_day_score', { p_fixture_id: fixtureId, p_ours: us, p_theirs: them });
}

/** A score box's text as a number from 0 to 300, null when empty, or undefined when it isn't one. */
export function parseScore(text: string): number | null | undefined {
  const t = text.trim();
  if (t === '') return null;
  if (!/^\d{1,3}$/.test(t)) return undefined;
  const n = Number(t);
  return n <= 300 ? n : undefined;
}
