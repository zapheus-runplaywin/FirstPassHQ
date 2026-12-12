// Playing up's own logic (docs/specs/playing-up.md): the labels, the warning
// at a move's limit and Today's to-dos.
import { competitionKindLabel, limitWarning, playedUpLabel, playUpStatus, playUpTodos } from '@/lib/playing-up';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn() }));


describe('playing up labels', () => {
  it('names what a competition is for', () => {
    expect(competitionKindLabel('main')).toBe('Main competition');
    expect(competitionKindLabel('preseason')).toBe('Preseason');
    expect(competitionKindLabel('tour', 'Nationals')).toBe('Tour: Nationals');
    expect(competitionKindLabel('tour')).toBe('Tour');
    expect(competitionKindLabel(undefined)).toBe('Other');
  });

  it('counts games played up, with or without a limit', () => {
    expect(playedUpLabel(2, 4)).toBe('Played up 2 of 4');
    expect(playedUpLabel(3, null)).toBe('Played up 3');
  });

  it('warns at the limit and never before', () => {
    expect(limitWarning('Holly', 3, 4)).toBeNull();
    expect(limitWarning('Holly', 4, 4)).toMatch(/^Holly has played up 4 of 4\. Another game may mean/);
    expect(limitWarning('Holly', 9, null)).toBeNull();
  });

  it('says where each athlete stands', () => {
    expect(playUpStatus({ state: 'asked', played: null })).toBe('Asked, waiting for their head coach');
    expect(playUpStatus({ state: 'asked', played: null, escalated: true })).toBe('Asked, now with the admins');
    expect(playUpStatus({ state: 'declined', played: null })).toBe('Their head coach said no');
    expect(playUpStatus({ state: 'in', played: null })).toBe('Brought in');
    expect(playUpStatus({ state: 'in', played: true })).toBe('Played');
    expect(playUpStatus({ state: 'in', played: false })).toBe('Didn’t play');
  });
});

describe('playUpTodos', () => {
  it('lists asks, athletes playing up and games to confirm on Today', () => {
    const todos = playUpTodos({
      to_answer: [{ id: 'a1', fixture_id: 'f1', name: 'Holly Reid', team_name: 'Open', starts_at: '2026-12-19T06:00:00Z', escalated: true }],
      told: [{ id: 'a2', fixture_id: 'f2', name: 'Isla Grant', team_name: 'Open', starts_at: '2026-12-19T06:00:00Z' }],
      to_confirm: [{ competition_id: 'c1', name: 'Winter League', count: 2 }],
    });
    expect(todos.map((t) => t.title)).toEqual([
      'Release Holly Reid to play up?',
      'Isla Grant plays up for Open',
      'Confirm 2 games played up',
    ]);
    expect(todos[0].detail).toMatch(/Their head coach hasn’t answered$/);
    expect(todos[0].href).toEqual({ pathname: '/playing-up/[id]', params: { id: 'f1' } });
    expect(todos[2].href).toEqual({ pathname: '/admin/competition', params: { id: 'c1' } });
  });

  it('has nothing while Playing up is off', () => {
    expect(playUpTodos(null)).toEqual([]);
  });
});
