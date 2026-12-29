import { useSyncExternalStore } from 'react';

import { routeRpcs, secretStorage, supabase } from '@/lib/supabase';

/**
 * Selector mode: a club tablet handed to a guest selector for one round
 * (docs/specs/selections.md, SEL-37). The admin who started it is signed out,
 * so this device holds no sign-in, only a random token. Everything the
 * selector's screens ask goes to the database with that token, which answers
 * for that round and that guest and nothing else.
 */
export type SelectorTablet = {
  club: string;
  token: string;
  selectorName: string;
  roundId: string;
  endsAt: string;
  /** setup: no PIN chosen yet. locked: the PIN is needed. */
  status: 'setup' | 'locked' | 'open';
};

type Answer = { data: unknown; error: { message: string } | null };
type Reply = {
  state: 'setup' | 'locked' | 'pin_wrong' | 'open' | 'ended';
  how?: string;
  tries_left?: number;
  data?: unknown;
};

/** Unused this long, the screen locks. The database locks it too, a little later. */
export const IDLE_MS = 10 * 60 * 1000;

const NO_ANSWER = 'Couldn’t reach the club. Check the connection and try again.';
const ENDED = 'Selector mode has ended on this tablet.';

let tablet: SelectorTablet | null = null;
/** Why the last one ended, for the sign-in screen, or null. */
let endedNote: string | null = null;
let loadedClub: string | null = null;
type Snapshot = { tablet: SelectorTablet | null; endedNote: string | null; loadedClub: string | null };
let snapshot: Snapshot = { tablet, endedNote, loadedClub };
const listeners = new Set<() => void>();
/** Questions asked while the screen was locked, sent once it opens. */
let waiting: (() => void)[] = [];

function publish() {
  snapshot = { tablet, endedNote, loadedClub };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const read = () => snapshot;

/** The tablet in selector mode, or null on every member's own device. */
export function useSelectorTablet() {
  return useSyncExternalStore(subscribe, read, read);
}

/** For code outside a component. */
export function inSelectorMode() {
  return !!tablet;
}

const keyFor = (club: string) => `selector-mode-${club}`;

function set(next: SelectorTablet | null) {
  const before = tablet;
  tablet = next;
  routeRpcs(next ? tabletRpc : null);
  if (before && (!next || (before.status !== 'open' && next.status === 'open'))) {
    const held = waiting;
    waiting = [];
    held.forEach((go) => go());
  }
  publish();
}

/** Said on the sign-in screen when selector mode ended for a reason the guest didn't choose. */
export function endedLine(how: string | undefined): string | null {
  switch (how) {
    case 'logged_out':
      return null;
    case 'time':
      return 'Selector mode logged out because its time was up. What was saved is kept. An admin can start it again.';
    case 'tries':
      return 'Selector mode logged out after too many wrong PINs. What was saved is kept. An admin can start it again.';
    case 'admin':
      return 'An admin ended selector mode on this tablet. What was saved is kept.';
    case 'replaced':
      return 'Selector mode was started for this selector on another tablet, so it ended on this one.';
    default:
      return 'Selector mode has ended on this tablet. An admin can check the round’s selectors.';
  }
}

async function end(how: string | undefined) {
  const club = tablet?.club;
  endedNote = endedLine(how);
  set(null);
  if (club) await secretStorage.removeItem(keyFor(club));
}

/** Asks the club, and moves the tablet to where the answer says it stands. */
async function send(call: string, args: Record<string, unknown> = {}): Promise<{ reply: Reply | null; error: string | null }> {
  const asked = tablet;
  if (!asked) return { reply: null, error: ENDED };
  let result: { data: unknown; error: { message: string } | null };
  try {
    result = await supabase.rpc('selector_mode_call', { p_token: asked.token, p_call: call, p_args: args });
  } catch {
    return { reply: null, error: NO_ANSWER };
  }
  if (result.error) return { reply: null, error: result.error.message || NO_ANSWER };
  const reply = result.data as Reply | null;
  if (!reply?.state) return { reply: null, error: NO_ANSWER };
  // Logged out while it was asking: that answer is about a tablet that's gone.
  if (tablet?.token !== asked.token) return { reply: null, error: ENDED };
  if (reply.state === 'ended') await end(reply.how);
  else if (reply.state !== 'pin_wrong' && reply.state !== tablet.status) {
    // An answer sent before the screen locked never opens it again.
    const late = reply.state === 'open' && call !== 'unlock' && call !== 'set_pin';
    if (!late) set({ ...tablet, status: reply.state });
  }
  return { reply, error: null };
}

function triesLeft(reply: Reply) {
  const left = reply.tries_left ?? 0;
  return `That PIN isn’t right. ${left === 1 ? '1 try' : `${left} tries`} left before this tablet logs out.`;
}

async function answer(name: string, args: Record<string, unknown> = {}): Promise<Answer> {
  for (;;) {
    if (!tablet) return { data: null, error: { message: ENDED } };
    if (tablet.status !== 'open') await new Promise<void>((go) => waiting.push(go));
    if (!tablet) return { data: null, error: { message: ENDED } };
    const { reply, error } = await send(name, args);
    if (error || !reply) return { data: null, error: { message: error ?? NO_ANSWER } };
    if (reply.state === 'pin_wrong') return { data: null, error: { message: triesLeft(reply) } };
    if (reply.state === 'ended') return { data: null, error: { message: ENDED } };
    // Locked in between: it is asked again once the PIN is entered, so nothing typed is lost.
    if (reply.state === 'open') return { data: reply.data ?? null, error: null };
  }
}

/** Stands in for `supabase.rpc` on the selector's screens. */
export function tabletRpc(name: string, args?: Record<string, unknown>) {
  const asked = answer(name, args);
  const one = () =>
    asked.then((result) => (Array.isArray(result.data) ? { ...result, data: result.data[0] ?? null } : result));
  return Object.assign(asked, { maybeSingle: one, single: one });
}

/** What `admin_start_selector_mode` gives the tablet, once. */
export type StartedSelectorMode = { token: string; round_id: string; selector_name: string; ends_at: string };

/** Puts this device into selector mode. The admin is already signed out of it. */
export async function beginSelectorMode(club: string, started: StartedSelectorMode) {
  const next: SelectorTablet = {
    club,
    token: started.token,
    selectorName: started.selector_name,
    roundId: started.round_id,
    endsAt: started.ends_at,
    status: 'setup',
  };
  endedNote = null;
  loadedClub = club;
  await secretStorage.setItem(keyFor(club), JSON.stringify(next));
  set(next);
}

/** Reads whether this device was left in selector mode. It always opens locked. */
export async function loadSelectorTablet(club: string) {
  if (loadedClub === club) return;
  let saved: SelectorTablet | null = null;
  try {
    const text = await secretStorage.getItem(keyFor(club));
    saved = text ? (JSON.parse(text) as SelectorTablet) : null;
  } catch {
    saved = null;
  }
  loadedClub = club;
  if (!saved?.token) {
    set(null);
    return;
  }
  set({ ...saved, club, status: 'locked' });
  // Finds out if no PIN was chosen yet, or it has ended since.
  await send('lock');
}

/** Locks the screen at once; the database is told as well. */
export async function lockTablet() {
  if (tablet?.status !== 'open') return;
  set({ ...tablet, status: 'locked' });
  await send('lock');
}

/** Whether its time is up, asked when the clock says so. */
export async function checkTablet() {
  await send('state');
}

/** Chooses the PIN. Returns what is wrong with it, or null. */
export async function choosePin(pin: string): Promise<string | null> {
  return (await send('set_pin', { p_pin: pin })).error;
}

/** Opens the screen. Returns what went wrong, or null. */
export async function unlockTablet(pin: string): Promise<string | null> {
  const { reply, error } = await send('unlock', { p_pin: pin });
  return error ?? (reply?.state === 'pin_wrong' ? triesLeft(reply) : null);
}

/**
 * The only way out, and it goes to sign-in. The token is forgotten here even
 * with no connection; the club ends it when it is told, or when its time is up.
 */
export async function logOutTablet() {
  await send('log_out');
  if (tablet) await end('logged_out');
}

/** The sign-in screen has been left, so its note has been read. */
export function clearEndedNote() {
  if (!endedNote) return;
  endedNote = null;
  publish();
}

/** What is wrong with a PIN before it is sent, or null. The database checks again. */
export function pinProblem(pin: string, again?: string): string | null {
  if (!/^\d{4}$/.test(pin)) return 'Enter 4 numbers.';
  if (/^(\d)\1{3}$/.test(pin) || '01234567890'.includes(pin) || '09876543210'.includes(pin)) {
    return 'Choose a PIN that is harder to guess.';
  }
  if (again !== undefined && again !== pin) return 'The two PINs don’t match.';
  return null;
}
