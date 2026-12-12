/**
 * @jest-environment node
 */
// The playhq function reads a game's lineup for an admin counting games
// played up (PLAY-5). These tests pin who may ask (the database decides, as
// the caller), that only our side's names leave the function, never a hidden
// player, and what happens before PlayHQ has a lineup.

import { handlePlayUpLineup, lineupNames } from '../play-ups';
import { GAME_QUERY, handle, type RawGame } from '../results';

const TOKEN = 'Bearer eyJ-admin-token';
const FIXTURE = '00000000-0000-0000-0000-0000000000f1';
const GAME_ROW = { fixture_id: FIXTURE, playhq_game_id: 'r1', tenant: 'netball-australia', is_home: true };

/** Sample people only. */
const GAME: RawGame = {
  id: 'r1',
  statistics: {
    home: {
      players: [
        { player: { __typename: 'DiscoverParticipant', profile: { firstName: 'Kai', lastName: 'Senior' } }, statistics: [{ count: 9, type: { value: '1_POINT_SCORE' } }] },
        { player: { __typename: 'DiscoverGamePermitFillInPlayer', profile: { firstName: 'Riley ', lastName: ' Reserve' } } },
        { player: { __typename: 'DiscoverRegularFillInPlayer', name: 'Kai  Senior' } },
        { player: { __typename: 'DiscoverAnonymousParticipant', name: 'Hidden Person' } },
      ],
    },
    away: { players: [{ player: { __typename: 'DiscoverParticipant', profile: { firstName: 'Their', lastName: 'Player' } } }] },
  },
};

function post(body: unknown) {
  return new Request('https://example.test/functions/v1/playhq', {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: TOKEN },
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
  const logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
  return { deps: { fetch, logger, makeClient }, rpc, makeClient, fetch, logger };
}

describe('lineupNames', () => {
  it('gives our side only, each name once, fill-in players included', () => {
    expect(lineupNames(true, GAME)).toEqual(['Kai Senior', 'Riley Reserve']);
    expect(lineupNames(false, GAME)).toEqual(['Their Player']);
  });

  it('never gives a player PlayHQ hides from the public', () => {
    expect(lineupNames(true, GAME)).not.toContain('Hidden Person');
  });

  it('is empty when the scorer entered no lineup', () => {
    expect(lineupNames(true, { id: 'r1' })).toEqual([]);
  });
});

describe('handlePlayUpLineup', () => {
  it('asks the database as the caller, then PlayHQ for the game', async () => {
    const t = setup();
    const response = await handlePlayUpLineup(FIXTURE, post({ playUpFixtureId: FIXTURE }), t.deps);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ names: ['Kai Senior', 'Riley Reserve'] });
    expect(t.makeClient).toHaveBeenCalledWith(TOKEN);
    expect(t.rpc).toHaveBeenCalledWith('play_up_playhq_game', { p_fixture_id: FIXTURE });
    const sent = JSON.parse(String(t.fetch.mock.calls[0][1].body));
    expect(sent.query).toBe(GAME_QUERY);
    expect(sent.variables).toEqual({ gameID: 'r1' });
  });

  it('passes on names only: no statistics or positions', async () => {
    const t = setup();
    const text = await (await handlePlayUpLineup(FIXTURE, post({ playUpFixtureId: FIXTURE }), t.deps)).text();
    expect(text).not.toMatch(/POINT|count|9/);
  });

  it('refuses anyone the database refuses, without asking PlayHQ', async () => {
    const t = setup({ row: { data: null, error: { message: 'Only admins', code: '42501' } } });
    const response = await handlePlayUpLineup(FIXTURE, post({ playUpFixtureId: FIXTURE }), t.deps);
    expect(response.status).toBe(403);
    expect(t.fetch).not.toHaveBeenCalled();
  });

  it('refuses a game id that isn’t one', async () => {
    const t = setup();
    expect((await handlePlayUpLineup('drop table', post({}), t.deps)).status).toBe(400);
    expect(t.rpc).not.toHaveBeenCalled();
  });

  it('gives no names before the game starts', async () => {
    const t = setup({ row: { data: null, error: null } });
    expect(await (await handlePlayUpLineup(FIXTURE, post({}), t.deps)).json()).toEqual({ names: [] });
    expect(t.fetch).not.toHaveBeenCalled();
  });

  it('says so when PlayHQ can’t be reached', async () => {
    const t = setup({ game: 'fail' });
    expect((await handlePlayUpLineup(FIXTURE, post({}), t.deps)).status).toBe(502);
  });

  it('is what the function does with a playUpFixtureId', async () => {
    const t = setup();
    const response = await handle(post({ playUpFixtureId: FIXTURE }), t.deps);
    expect(await response.json()).toEqual({ names: ['Kai Senior', 'Riley Reserve'] });
  });
});
