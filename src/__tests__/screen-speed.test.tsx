/**
 * How many round trips to the club's database each main screen waits for
 * (docs/specs/engineering-rules.md, ENG-14). A phone in Perth is about 90 ms
 * from the club's database in Sydney, so every trip the app makes one after
 * another adds that much before the screen is complete, whatever the database
 * does. Measured against the 200-member sample club (docs/screen-speed.md),
 * the slow screens were slow for two reasons: questions asked in a chain,
 * each waiting for the last, and many questions at once. So each screen here
 * has a budget for both, for each kind of member:
 *
 *   - trips: how many times the screen has to wait for an answer before it
 *     can ask its next question. Every answer is held until everything
 *     asked so far has been asked, then all are let go together; the count
 *     of those rounds is the trips.
 *   - asks: how many questions it asks in all (table reads and RPCs).
 *
 * A change that adds a trip or more questions to a screen fails here, on its
 * branch. If the new question is needed, raise the budget in the same pull
 * request and say why; better, ask it beside the others, not after them.
 */
import { router } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';

import { FEATURES } from '@/lib/club';
import { forgetPictureEmojis } from '@/lib/picture-emoji';

import {
  personas,
  placeholderScreens,
  resetClub,
  setClubFeatures,
  settle,
  signInAs,
  TEAM,
  TODAY,
  type PersonaName,
} from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({ on: true, permission: 'granted', save: jest.fn() })),
  useMessageNotifications: jest.fn(() => ({ settings: { messages: true, chat: true }, save: jest.fn() })),
  openNotificationSettings: jest.fn(),
  unregisterForPush: jest.fn(async () => {}),
}));
jest.mock('@/lib/log', () => ({ ...jest.requireActual('@/lib/log'), startAppLog: jest.fn() }));
jest.mock('@/components/brand-intro', () => ({ BrandIntro: () => null }));
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));

// ---------------------------------------------------------------------------
// The trip meter

type Held = { name: string; release: () => void };
let held: Held[] = [];
let asked: string[] = [];

/**
 * Wraps one query so that awaiting it waits until the meter lets it go. The
 * harness's builder returns itself from every filter, so the wrapper does too.
 */
function holding(name: string, built: unknown): unknown {
  const real = built as Record<string | symbol, (...args: unknown[]) => unknown>;
  let gate: Promise<void> | null = null;
  const wait = () => {
    if (!gate) {
      asked.push(name);
      gate = new Promise<void>((release) => held.push({ name, release }));
    }
    return gate;
  };
  const wrapper: object = new Proxy(function wrapped() {}, {
    get(_target, prop) {
      if (prop === 'then') {
        return (ok?: (r: unknown) => unknown, fail?: (e: unknown) => unknown) =>
          wait().then(() => (real.then as (a?: unknown, b?: unknown) => unknown)(ok, fail));
      }
      if (prop === 'single' || prop === 'maybeSingle') return () => wait().then(() => real[prop]());
      if (typeof prop === 'symbol') return undefined;
      return (...args: unknown[]) => {
        real[prop](...args);
        return wrapper;
      };
    },
  });
  return wrapper;
}

/** Lets pending work finish, including anything put off with setTimeout(…, 0). */
async function settleNow() {
  for (let i = 0; i < 3; i++) {
    await settle();
    await act(async () => {
      jest.advanceTimersByTime(0);
    });
  }
}

/** Lets every held answer go, round by round, and counts the rounds. */
async function meter(start: () => Promise<unknown>) {
  held = [];
  asked = [];
  await start();
  await settleNow();
  let trips = 0;
  const rounds: string[][] = [];
  while (held.length > 0) {
    trips += 1;
    if (trips > 12) throw new Error(`Still asking after 12 trips: ${rounds.map((r) => r.join(' ')).join(' | ')}`);
    const now = held;
    held = [];
    rounds.push(now.map((h) => h.name));
    await act(async () => {
      for (const h of now) h.release();
    });
    await settleNow();
  }
  return { trips, asks: asked.length, rounds };
}

// ---------------------------------------------------------------------------
// The club: every feature on, as the slowest club would have it.

const EVERYTHING_ON = Object.fromEntries(FEATURES.map((f) => [f.key, true]));

const SCREENS = [
  '(tabs)/index',
  '(tabs)/team',
  '(tabs)/family',
  '(tabs)/club',
  '(tabs)/me',
  '(tabs)/messages',
  '(tabs)/calendar',
  'admin/index',
  'admin/[id]',
  'messages/group/[id]',
  'team/[id]',
];

async function openApp(who: PersonaName) {
  jest.useFakeTimers({ now: TODAY });
  setClubFeatures(EVERYTHING_ON);
  forgetPictureEmojis();
  signInAs(personas[who], {}, { wrapQuery: holding });
  return meter(() =>
    renderRouter({ appDir: 'src/app', overrides: placeholderScreens(...SCREENS) }, { initialUrl: '/' }),
  );
}

// expo-router/testing-library adds this at run time but ships no type for it.
const pathname = () => (screen as unknown as { getPathname(): string }).getPathname();

async function go(url: string) {
  return meter(() =>
    act(async () => {
      router.navigate(url as Parameters<typeof router.navigate>[0]);
    }),
  );
}

afterEach(() => {
  resetClub();
  jest.useRealTimers();
});

/**
 * The budgets, from the measurements of 21 December 2026 after the fixes in
 * that pull request (docs/screen-speed.md). Opening the app takes two trips:
 * the member's sign-in details, then everything Today, the hubs and Me show,
 * all at once. Moving to another tab, or opening a page, takes one.
 *
 * One more question for everyone since 2 January 2027: the member's own daily
 * actions, asked beside the rest and only while Daily streaks is on (TODO-8).
 * And one more for athletes, parents and physios: their rehab exercises, the
 * same way, only while Rehab exercises is on (INJ-21).
 */
const OPEN_APP: Record<PersonaName, { trips: number; asks: number }> = {
  athlete: { trips: 2, asks: 50 },
  minorAthlete: { trips: 2, asks: 50 },
  // One of them since 23 December 2026: whether it's a child's birthday, asked beside the rest (UI-21).
  guardian: { trips: 2, asks: 50 },
  coach: { trips: 2, asks: 51 },
  manager: { trips: 2, asks: 43 },
  committee: { trips: 2, asks: 48 },
  admin: { trips: 2, asks: 64 },
} as Record<PersonaName, { trips: number; asks: number }>;

const WHO = Object.keys(OPEN_APP) as PersonaName[];

/** Each tab, and the pages most opened from them, with the most any member asks there. */
const PAGES: { url: string; asks: number; who?: PersonaName[] }[] = [
  { url: '/team', asks: 9 },
  // 4 since 22 December 2026: each child's sessions and the days they checked in,
  // asked together, for how they're going on their card (UI-18).
  { url: '/family', asks: 4 },
  { url: '/club', asks: 3 },
  { url: '/calendar', asks: 11 },
  { url: '/messages', asks: 9 },
  { url: '/me', asks: 2 },
  { url: '/', asks: 2 },
  { url: `/team/${TEAM.id}`, asks: 7, who: ['athlete', 'coach', 'manager'] },
  // 13 since 22 December 2026: who holds a safeguarding post, asked beside the rest (SG-1).
  { url: '/admin', asks: 13, who: ['admin'] },
];

describe('opening the app on Today', () => {
  it.each(WHO)('a %s waits two trips, asking no more than its budget', async (who) => {
    const { trips, asks, rounds } = await openApp(who);
    // The first trip is the member's sign-in details, which everything else needs.
    expect(rounds[0]).toContain('profiles');
    expect({ who, trips }).toEqual({ who, trips: OPEN_APP[who].trips });
    expect(asks).toBeLessThanOrEqual(OPEN_APP[who].asks);
    expect(screen.toJSON()).toBeTruthy();
  });

  it('asks for the member’s sign-in details once, not once for each way supabase-js tells the app', async () => {
    const { rounds } = await openApp('coach');
    expect(rounds.flat().filter((name) => name === 'profiles')).toHaveLength(1);
    expect(rounds.flat().filter((name) => name === 'rpc/my_safeguarding_posts')).toHaveLength(1);
  });

  it('asks for the calendar’s events beside the calendars, not after them', async () => {
    const { rounds } = await openApp('admin');
    const round = (name: string) => rounds.findIndex((r) => r.includes(name));
    expect(round('calendars')).toBeGreaterThan(0);
    for (const name of ['fixtures', 'rpc/team_events_between', 'rpc/hq_events_between', 'rpc/tour_list'])
      expect([name, round(name)]).toEqual([name, round('calendars')]);
  });
});

describe('moving to a tab or page', () => {
  it.each(WHO)('a %s waits one trip for each, asking no more than its budget', async (who) => {
    await openApp(who);
    for (const page of PAGES.filter((p) => !p.who || p.who.includes(who))) {
      const from = pathname();
      const { trips, asks } = await go(page.url);
      // A tab they don't have sends them to Today; already there, nothing changes and nothing is asked.
      const stayed = from === '/' && pathname() === '/' && page.url !== '/';
      expect({ who, url: page.url, trips }).toEqual({ who, url: page.url, trips: stayed ? 0 : 1 });
      expect({ who, url: page.url, asks: Math.min(asks, page.asks) }).toEqual({ who, url: page.url, asks });
    }
  }, 30_000);

  it('an admin opens a member’s page in two trips: the member, then what their tabs show', async () => {
    await openApp('admin');
    await go('/admin');
    const { trips, asks } = await go('/admin/athlete-1');
    expect(trips).toBeLessThanOrEqual(2);
    // 18 since 22 December 2026: whether they hold a safeguarding post, asked beside the rest.
    expect(asks).toBeLessThanOrEqual(18);
  });
});

describe('the meter', () => {
  it('counts answers waited for one after another as separate trips', async () => {
    jest.useFakeTimers({ now: TODAY });
    signInAs(personas.coach, {}, { wrapQuery: holding });
    const { supabase } = jest.requireMock('@/lib/supabase') as typeof import('@/lib/supabase');
    const result = await meter(async () => {
      void (async () => {
        await Promise.all([supabase.rpc('first'), supabase.from('beside')]);
        await supabase.rpc('second');
        await supabase.rpc('third').maybeSingle();
      })();
    });
    expect(result.trips).toBe(3);
    expect(result.asks).toBe(4);
    expect(result.rounds).toEqual([['rpc/first', 'beside'], ['rpc/second'], ['rpc/third']]);
  });
});
