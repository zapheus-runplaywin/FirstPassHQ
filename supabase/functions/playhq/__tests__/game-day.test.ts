/**
 * @jest-environment node
 */
// The playhq function gives a game day card PlayHQ's score (GAME-11). These
// tests pin who gets it (the database decides, as the caller), that only the
// two totals leave the function, and what happens before PlayHQ has a score.

import { API, CORS } from '../fixtures';
import { handleGameDayScore } from '../game-day';
import { handle, readScore, SCORE_QUERY, type RawGame } from '../results';

const TOKEN = 'Bearer eyJ-member-token';
const FIXTURE = '00000000-0000-0000-0000-0000000000f1';

const fakeLogger = () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() });

const GAME_ROW = { fixture_id: FIXTURE, playhq_game_id: 'r1', tenant: 'netball-australia', is_home: false };

/** Sample people only. */
const GAME: RawGame = {
  id: 'r1',
  result: { home: { score: 41 }, away: { score: 48 } },
  statistics: {
    home: { players: [{ player: { __typename: 'DiscoverParticipant', profile: { firstName: 'Their', lastName: 'Shooter' } }, statistics: [] }] },
    away: { players: [{ player: { __typename: 'DiscoverParticipant', profile: { firstName: 'Jordan', lastName: 'Junior' } }, statistics: [] }] },
  },
};

function post(body: unknown, headers: Record<string, string> = { Authorization: TOKEN }) {
  return new Request('https://example.test/functions/v1/playhq', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function setup({
  row = { data: GAME_ROW, error: null } as { data: unknown; error: { message: string; code?: string } | null },
  game = GAME as RawGame | null | 'fail',
} = {}) {
  const rpc = jest.fn(async (_fn: string, _args?: unknown) => row);
  const makeClient = jest.fn((_authorization: string) => ({ rpc }));
  const fetch = jest.fn(async (_url: string, _init: RequestInit) =>
    game === 'fail'
      ? new Response('blocked', { status: 403 })
      : new Response(JSON.stringify({ data: { discoverGame: game } }), { status: 200 }),
  );
  const logger = fakeLogger();
  return { deps: { fetch, logger, makeClient }, rpc, makeClient, fetch, logger };
}

describe('readScore', () => {
  it('gives our score first, home or away', () => {
    expect(readScore(false, GAME)).toEqual({ us: 48, them: 41 });
    expect(readScore(true, GAME)).toEqual({ us: 41, them: 48 });
  });

  it('works the score out from the team counts when PlayHQ gives no total', () => {
    const game: RawGame = {
      id: 'r2',
      statistics: {
        home: { statistics: [{ count: 30, type: { value: '1_POINT_SCORE' } }] },
        away: { statistics: [{ count: 20, type: { value: '1_POINT_SCORE' } }, { count: 2, type: { value: '2_POINT_SCORE' } }] },
      },
    };
    expect(readScore(true, game)).toEqual({ us: 30, them: 24 });
  });

  it('gives nothing before PlayHQ has a score', () => {
    expect(readScore(true, { id: 'r3', result: null, statistics: null })).toBeNull();
  });
});

describe('who gets a game day score', () => {
  it('asks the database as the caller, with their Authorization header and the game', async () => {
    const { deps, makeClient, rpc } = setup();
    const response = await handle(post({ gameDayFixtureId: FIXTURE }), deps);
    expect(response.status).toBe(200);
    expect(makeClient).toHaveBeenCalledWith(TOKEN);
    expect(rpc).toHaveBeenCalledWith('game_day_playhq_game', { p_fixture_id: FIXTURE });
  });

  it('refuses whoever the database refuses, without asking PlayHQ', async () => {
    const { deps, fetch } = setup({ row: { data: null, error: { message: 'Only the team’s own people…', code: '42501' } } });
    const response = await handle(post({ gameDayFixtureId: FIXTURE }), deps);
    expect(response.status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
    for (const [name, value] of Object.entries(CORS)) expect(response.headers.get(name)).toBe(value);
  });

  it.each([[''], ['f1'], [42], [null], [`${FIXTURE}' or 1=1`]])('refuses the game %p before asking anything', async (id) => {
    const { deps, makeClient, fetch } = setup();
    const response = await handleGameDayScore(id, post({ gameDayFixtureId: id }), deps);
    expect(response.status).toBe(400);
    expect(makeClient).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('what leaves the function', () => {
  it('asks PlayHQ for the totals only, on the game’s own site', async () => {
    const { deps, fetch } = setup();
    await handle(post({ gameDayFixtureId: FIXTURE }), deps);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(API);
    expect((init.headers as Record<string, string>).tenant).toBe('netball-australia');
    expect(JSON.parse(init.body as string)).toEqual({ query: SCORE_QUERY, variables: { gameID: 'r1' } });
    expect(SCORE_QUERY).not.toMatch(/players|profile|firstName/);
  });

  it('answers the two totals and nothing else, never a player', async () => {
    const { deps } = setup();
    const response = await handle(post({ gameDayFixtureId: FIXTURE }), deps);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ score: { us: 48, them: 41 } });
    expect(text).not.toMatch(/Jordan|Shooter/);
  });

  it('answers no score, without asking PlayHQ, when there is no game to ask for yet', async () => {
    const { deps, fetch } = setup({ row: { data: null, error: null } });
    const response = await handle(post({ gameDayFixtureId: FIXTURE }), deps);
    expect(await response.json()).toEqual({ score: null });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('answers no score when PlayHQ hasn’t got one', async () => {
    const { deps } = setup({ game: { id: 'r1', result: null } });
    expect(await (await handle(post({ gameDayFixtureId: FIXTURE }), deps)).json()).toEqual({ score: null });
  });

  it('answers 502 when PlayHQ can’t be reached', async () => {
    const { deps } = setup({ game: 'fail' });
    expect((await handle(post({ gameDayFixtureId: FIXTURE }), deps)).status).toBe(502);
  });

  it('logs ids, never a name', async () => {
    const { deps, logger } = setup();
    await handle(post({ gameDayFixtureId: FIXTURE }), deps);
    const lines = JSON.stringify([...logger.info.mock.calls, ...logger.warn.mock.calls]);
    expect(lines).toContain(FIXTURE);
    expect(lines).not.toMatch(/Jordan|Shooter/);
  });
});
