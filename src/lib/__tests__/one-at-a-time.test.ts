import { oneAtATime } from '@/lib/one-at-a-time';

/** A load the test finishes by hand, counting how often it starts. */
function loads() {
  const finish: ((value: number) => void)[] = [];
  const fail: ((error: Error) => void)[] = [];
  let started = 0;
  const run = () =>
    new Promise<number>((resolve, reject) => {
      started += 1;
      const n = started;
      finish.push(() => resolve(n));
      fail.push(reject);
    });
  return { run, finish, fail, started: () => started };
}

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

describe('oneAtATime (MSG-22)', () => {
  it('starts a load when none is running', async () => {
    const l = loads();
    const load = oneAtATime(l.run);
    const first = load();
    expect(l.started()).toBe(1);
    l.finish[0](0);
    await expect(first).resolves.toBe(1);
  });

  it('starts no second load alongside a running one, and every ask meanwhile shares one more after it', async () => {
    const l = loads();
    const load = oneAtATime(l.run);
    const first = load();
    const second = load();
    const third = load();
    const fourth = load();
    expect(l.started()).toBe(1);
    expect(second).toBe(third);
    expect(third).toBe(fourth);
    l.finish[0](0);
    await first;
    await flush();
    expect(l.started()).toBe(2);
    l.finish[1](0);
    await expect(second).resolves.toBe(2);
    await expect(fourth).resolves.toBe(2);
    expect(l.started()).toBe(2);
  });

  it('loads again after a load that failed, and passes the failure to its own askers', async () => {
    const l = loads();
    const load = oneAtATime(l.run);
    const first = load();
    const again = load();
    l.fail[0](new Error('offline'));
    await expect(first).rejects.toThrow('offline');
    await flush();
    expect(l.started()).toBe(2);
    l.finish[1](0);
    await expect(again).resolves.toBe(2);
  });

  it('starts fresh once everything has finished', async () => {
    const l = loads();
    const load = oneAtATime(l.run);
    const first = load();
    l.finish[0](0);
    await first;
    const later = load();
    expect(l.started()).toBe(2);
    l.finish[1](0);
    await expect(later).resolves.toBe(2);
  });

  it('asks during the second load wait for it and then load once more', async () => {
    const l = loads();
    const load = oneAtATime(l.run);
    void load();
    const queued = load();
    l.finish[0](0);
    await flush();
    expect(l.started()).toBe(2);
    const afterThat = load();
    expect(afterThat).not.toBe(queued);
    l.finish[1](0);
    await queued;
    await flush();
    expect(l.started()).toBe(3);
    l.finish[2](0);
    await expect(afterThat).resolves.toBe(3);
  });
});
