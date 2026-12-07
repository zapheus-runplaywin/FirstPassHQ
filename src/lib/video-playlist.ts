import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import type { AppRole } from '@/lib/types';
import {
  VIDEO_AUDIENCES,
  type VideoAudience,
  type VideoGroup,
  type VideoTitle,
  type VideoTutorial,
} from '@/lib/videos';

/**
 * Video tutorials as playlists (Matt, 7 December 2026: "can the videos play in
 * the app rather than link to a webpage? ... act like a playlist where the
 * user can start with video one and move through them one by one"). Each
 * group (For coaches, For athletes...) is a playlist that plays in the app,
 * moves on to the next video when one ends, and remembers on this phone which
 * videos the member has watched and where they got to (DOC-11).
 */

/**
 * Whether a group is the member's own: for everyone, or for a role or title
 * they hold. The list shows a member's own groups open; the others, which
 * only admins have, fold to one row each so the admin list stays short.
 */
export function isOwnAudience(
  audience: VideoAudience,
  roles: AppRole[],
  titles: VideoTitle[],
): boolean {
  const who = VIDEO_AUDIENCES[audience];
  if (!who.roles && !who.titles) return true;
  return (
    (who.roles ?? []).some((role) => roles.includes(role)) ||
    (who.titles ?? []).some((title) => titles.includes(title))
  );
}

/** The groups split into the member's own, open at the top, and the rest, folded. */
export function splitGroups(
  groups: VideoGroup[],
  roles: AppRole[],
  titles: VideoTitle[],
): { open: VideoGroup[]; folded: VideoGroup[] } {
  const open = groups.filter((group) => isOwnAudience(group.audience, roles, titles));
  return { open, folded: groups.filter((group) => !open.includes(group)) };
}

/** What this phone remembers: the videos watched to the end, and the last one played in each group. */
export type VideoProgress = {
  watched: string[];
  last: Partial<Record<VideoAudience, string>>;
};

export const NO_PROGRESS: VideoProgress = { watched: [], last: {} };

/**
 * Where a group's playlist picks up: the last video played, unless it was
 * watched to the end, then the next one not yet watched; from the start when
 * nothing has been played, or everything has been watched.
 */
export function resumeIndex(videos: VideoTutorial[], progress: VideoProgress, audience: VideoAudience): number {
  const last = progress.last[audience];
  const at = last ? videos.findIndex((video) => video.file === last) : -1;
  if (at >= 0 && !progress.watched.includes(videos[at].file)) return at;
  const from = at >= 0 ? at + 1 : 0;
  for (let i = 0; i < videos.length; i++) {
    const index = (from + i) % videos.length;
    if (!progress.watched.includes(videos[index].file)) return index;
  }
  return 0;
}

/** How a folded group, or a group's Continue line, describes where the member is up to. */
export function progressLine(group: VideoGroup, progress: VideoProgress): string {
  const total = group.videos.length;
  const watched = group.videos.filter((video) => progress.watched.includes(video.file)).length;
  const count = `${total} video${total === 1 ? '' : 's'}`;
  if (watched === 0) return count;
  if (watched === total) return `${count}, all watched`;
  return `${count}, ${watched} watched`;
}

/** The playlist's next video, if there is one. */
export function nextIndex(index: number, videos: VideoTutorial[]): number | null {
  return index + 1 < videos.length ? index + 1 : null;
}

// ---------------------------------------------------------------------------
// Kept on this phone, per member: nothing about which videos someone watched
// leaves the phone, and nobody at the club sees it.

const KEY_PREFIX = 'video-tutorials-progress:';

let state: { key: string | null; progress: VideoProgress } = { key: null, progress: NO_PROGRESS };
const listeners = new Set<() => void>();

function emit(next: VideoProgress) {
  state = { ...state, progress: next };
  listeners.forEach((listener) => listener());
}

function read(raw: string | null): VideoProgress {
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<VideoProgress>) : null;
    return {
      watched: Array.isArray(parsed?.watched) ? parsed.watched.filter((f) => typeof f === 'string') : [],
      last: parsed?.last && typeof parsed.last === 'object' ? parsed.last : {},
    };
  } catch {
    return NO_PROGRESS;
  }
}

async function load(key: string) {
  if (state.key === key) return;
  state = { key, progress: NO_PROGRESS };
  const raw = await AsyncStorage.getItem(key).catch(() => null);
  if (state.key === key) emit(read(raw));
}

function save(update: (progress: VideoProgress) => VideoProgress) {
  const next = update(state.progress);
  emit(next);
  if (state.key) AsyncStorage.setItem(state.key, JSON.stringify(next)).catch(() => {});
}

/** Marks a video as watched to the end. */
export function markWatched(file: string) {
  save((p) => (p.watched.includes(file) ? p : { ...p, watched: [...p.watched, file] }));
}

/** Remembers the video a group's playlist is on. */
export function rememberPlace(audience: VideoAudience, file: string) {
  save((p) => (p.last[audience] === file ? p : { ...p, last: { ...p.last, [audience]: file } }));
}

/** This member's progress on this phone, kept up to date as videos play. */
export function useVideoProgress(memberId: string | null | undefined): VideoProgress {
  const key = memberId ? KEY_PREFIX + memberId : null;
  useEffect(() => {
    if (key) load(key);
  }, [key]);
  const progress = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state.progress,
  );
  return key && state.key === key ? progress : NO_PROGRESS;
}

/** Forgets what was loaded, for tests. */
export function resetVideoProgress() {
  state = { key: null, progress: NO_PROGRESS };
}
