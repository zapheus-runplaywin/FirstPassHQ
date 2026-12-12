// Who played for our side in one PlayHQ game, for counting games played up
// (docs/specs/playing-up.md, PLAY-5).
//
// Only admins ask (the database decides, play_up_playhq_game, as the caller),
// once the game has started. PlayHQ shows the lineup to the public on
// playhq.com when the association's scorer entered it; this passes on our
// side's names and nothing else: no statistics, no positions, and never a
// player PlayHQ hides from the public. The app hands the names straight to
// admin_play_ups_from_playhq, which matches them to the athletes brought in.
// Nothing is stored, and the logs hold ids and counts only.
//
// Like fixtures.ts, this file is free of Deno globals so Jest can test it.

import { json, makeLog, query, type Fetch, type Logger } from './fixtures.ts';
import { GAME_QUERY, type RawGame } from './results.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PlayUpGame = { fixture_id: string; playhq_game_id: string; tenant: string; is_home: boolean };

export interface PlayUpClient {
  rpc(
    fn: 'play_up_playhq_game',
    args: { p_fixture_id: string },
  ): PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;
}

export type PlayUpDeps = {
  fetch: Fetch;
  logger: Logger;
  makeClient: (authorization: string) => unknown;
};

function asGame(data: unknown): PlayUpGame | null {
  const g = data as Partial<PlayUpGame> | null;
  return g &&
    typeof g.fixture_id === 'string' &&
    typeof g.playhq_game_id === 'string' &&
    typeof g.tenant === 'string' &&
    /^[a-z0-9-]+$/.test(g.tenant) &&
    typeof g.is_home === 'boolean'
    ? (g as PlayUpGame)
    : null;
}

/** Our side's names in PlayHQ's lineup, each once, leaving out anyone PlayHQ hides. */
export function lineupNames(isHome: boolean, game: RawGame): string[] {
  const names = new Map<string, string>();
  for (const p of game.statistics?.[isHome ? 'home' : 'away']?.players ?? []) {
    const who = p.player;
    if (!who || who.__typename === 'DiscoverAnonymousParticipant') continue;
    const name = (who.profile ? `${who.profile.firstName ?? ''} ${who.profile.lastName ?? ''}` : (who.name ?? ''))
      .trim()
      .replace(/\s+/g, ' ');
    if (name) names.set(name.toLowerCase(), name);
  }
  return [...names.values()];
}

/**
 * { playUpFixtureId } from an admin: { names } once PlayHQ has a lineup for
 * the game (an empty list when it hasn't), or { names: [] } before it starts.
 */
export async function handlePlayUpLineup(fixtureId: unknown, request: Request, deps: PlayUpDeps): Promise<Response> {
  const log = makeLog(deps.logger);
  if (typeof fixtureId !== 'string' || !UUID.test(fixtureId)) {
    log('warn', 'Refused: bad game', {});
    return json({ error: 'Choose a game' }, 400);
  }
  const supabase = deps.makeClient(request.headers.get('Authorization') ?? '') as PlayUpClient;
  const { data, error } = await supabase.rpc('play_up_playhq_game', { p_fixture_id: fixtureId });
  if (error) {
    log('warn', 'Refused: not an admin', { fixture_id: fixtureId, code: error.code ?? null });
    return json({ error: 'Only admins check games played up with PlayHQ' }, 403);
  }
  const game = asGame(data);
  if (!game) return json({ names: [] });
  try {
    const { discoverGame } = await query<{ discoverGame: RawGame | null }>(deps.fetch, log, game.tenant, GAME_QUERY, {
      gameID: game.playhq_game_id,
    });
    const names = discoverGame ? lineupNames(game.is_home, discoverGame) : [];
    log('info', 'Lineup read for playing up', { fixture_id: fixtureId, names: names.length });
    return json({ names });
  } catch {
    // query() logged why.
    return json({ error: 'Couldn’t reach PlayHQ' }, 502);
  }
}
