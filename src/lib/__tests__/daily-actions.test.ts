/** The words on a member's own daily actions (src/lib/daily-actions.ts, TODO-8, TODO-9). */
import { actionDetail, dueActions, withSkip, withTick, type DailyAction } from '@/lib/daily-actions';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useFeature: jest.fn() }));

const action = (extra: Partial<DailyAction> = {}): DailyAction => ({
  id: 'a', title: 'Stretch', days: [1, 3, 5], due_today: true, done_today: false, paused: false, streak: 6, best: 9, ...extra,
});

describe('actionDetail', () => {
  it.each([
    [{}, 'Personal · 6-day streak'],
    [{ streak: 0 }, 'Personal · Daily'],
    [{ due_today: false }, 'Personal · Rest day · 6-day streak'],
    [{ due_today: false, streak: 0 }, 'Personal · Rest day'],
    [{ due_today: false, skipped_today: true }, 'Personal · Won’t do today · 6-day streak'],
    [{ due_today: false, paused: true }, 'Personal · Paused · 6-day streak'],
    [{ due_today: false, paused: true, streak: 0 }, 'Personal · Paused'],
  ])('%p reads %p', (extra, words) => {
    expect(actionDetail(action(extra))).toBe(words);
  });

  it('never says a day was missed', () => {
    for (const streak of [0, 1, 6])
      for (const due_today of [true, false])
        for (const paused of [true, false])
          for (const skipped_today of [true, false])
            expect(actionDetail(action({ streak, due_today, paused, skipped_today }))).not.toMatch(/miss|lost|broke|overdue|late/i);
  });
});

describe('dueActions', () => {
  it('leaves out what is done, resting, paused or won’t be done', () => {
    const all = [
      action({ id: 'due' }),
      action({ id: 'done', done_today: true }),
      action({ id: 'rest', due_today: false }),
      action({ id: 'wont', due_today: false, skipped_today: true }),
      action({ id: 'paused', due_today: false, paused: true }),
    ];
    expect(dueActions(all).map((a) => a.id)).toEqual(['due']);
  });
});

describe('withSkip', () => {
  it('takes it off today and puts it back, with the streak as it was', () => {
    const skipped = withSkip(action(), true);
    expect(skipped).toMatchObject({ due_today: false, skipped_today: true, done_today: false, streak: 6, best: 9 });
    expect(withSkip(skipped, false)).toMatchObject({ due_today: true, skipped_today: false, streak: 6 });
  });
});

describe('withTick', () => {
  it('adds today to the streak, and takes it back', () => {
    const ticked = withTick(action(), true);
    expect(ticked).toMatchObject({ done_today: true, streak: 7, best: 9 });
    expect(withTick(ticked, false)).toMatchObject({ done_today: false, streak: 6 });
  });

  it('raises the best once the streak passes it', () => {
    expect(withTick(action({ streak: 9 }), true).best).toBe(10);
  });

  it('a second tick the same day changes nothing', () => {
    const done = action({ done_today: true });
    expect(withTick(done, true)).toBe(done);
  });
});
