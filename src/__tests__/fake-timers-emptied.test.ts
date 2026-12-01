/**
 * jest.after-env.ts empties the fake clock after every test. Jest's test
 * environment keeps each replaced clock until the file ends, so a timer left
 * waiting in one would keep the screen that set it for the whole file: that
 * ran the role tests (route-guards-roles.test.tsx) out of memory on CI.
 *
 * The two tests run in order: the first leaves timers waiting, the second
 * looks at what was left of them.
 */
type Clock = { countTimers(): number };

let earlierClock: Clock | null = null;
const fired = jest.fn();

describe('the fake clock after a test', () => {
  it('a test may leave timers waiting', () => {
    jest.useFakeTimers({ now: new Date('2026-10-18T02:00:00Z') });
    setTimeout(fired, 60_000);
    setInterval(fired, 1_000);
    earlierClock = (setTimeout as unknown as { clock: Clock }).clock;
    expect(earlierClock.countTimers()).toBe(2);
  });

  it('they are gone before the next test, and never ran', () => {
    expect(earlierClock).not.toBeNull();
    expect(earlierClock!.countTimers()).toBe(0);
    expect(fired).not.toHaveBeenCalled();
  });

  it('a test on real timers is left alone', () => {
    jest.useRealTimers();
    expect('clock' in setTimeout).toBe(false);
  });
});
