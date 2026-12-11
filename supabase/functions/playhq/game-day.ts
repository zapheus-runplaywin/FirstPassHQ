// PlayHQ's score for one game, for its game day card on HQ's Today (GAME-11).
//
// The card is for the team's own people: its athletes, their parents and its
// staff (the database decides, game_day_playhq_game, as the caller). PlayHQ
// shows the score to the public on playhq.com; this passes on the two totals
// and nothing else: no players, no shooting, no lineup. Nothing is stored,
// and the logs hold ids only.
//
// Like fixtures.ts, this file is free of Deno globals so Jest can test it.

import { json, makeLog, query, type Fetch, type Logger } from './fixtures.ts';
import { readScore, SCORE_QUERY, type RawGame } from './results.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The game to ask PlayHQ for, as game_day_playhq_game gives it. */
export type GameDayGame = {
  fixture_id: string;
  playhq_game_id: string;
  tenant: string;
  is_home: boolean;
};

export interface GameDayClient {
  rpc(
    fn: 'game_day_playhq_game',
    args: { p_fixture_id: string },
  ): PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;
}

export type GameDayDeps = {
  fetch: Fetch;
  logger: Logger;
  makeClient: (authorization: string) => unknown;
};

function asGame(data: unknown): GameDayGame | null {
  const g = data as Partial<GameDayGame> | null;
  return g &&
    typeof g.fixture_id === 'string' &&
    typeof g.playhq_game_id === 'string' &&
    typeof g.tenant === 'string' &&
    /^[a-z0-9-]+$/.test(g.tenant) &&
    typeof g.is_home === 'boolean'
    ? (g as GameDayGame)
    : null;
}

/**
 * { gameDayFixtureId } from a member who sees the game's card: { score: { us,
 * them } } once PlayHQ has one, else { score: null }.
 */
export async function handleGameDayScore(fixtureId: unknown, request: Request, deps: GameDayDeps): Promise<Response> {
  const log = makeLog(deps.logger);
  if (typeof fixtureId !== 'string' || !UUID.test(fixtureId)) {
    log('warn', 'Refused: bad game', {});
    return json({ error: 'Choose a game' }, 400);
  }
  const supabase = deps.makeClient(request.headers.get('Authorization') ?? '') as GameDayClient;
  const { data, error } = await supabase.rpc('game_day_playhq_game', { p_fixture_id: fixtureId });
  if (error) {
    log('warn', 'Refused: not their team\'s game', { fixture_id: fixtureId, code: error.code ?? null });
    return json({ error: 'Only the team’s own people see its score' }, 403);
  }
  const game = asGame(data);
  // Not started yet, a bye, or not from PlayHQ: nothing to ask.
  if (!game) return json({ score: null });

  try {
    const { discoverGame } = await query<{ discoverGame: RawGame | null }>(deps.fetch, log, game.tenant, SCORE_QUERY, {
      gameID: game.playhq_game_id,
    });
    const score = discoverGame ? readScore(game.is_home, discoverGame) : null;
    log('info', 'Game day score read', { fixture_id: fixtureId, found: score !== null });
    return json({ score });
  } catch {
    // query() logged why.
    return json({ error: 'Couldn’t reach PlayHQ' }, 502);
  }
}
