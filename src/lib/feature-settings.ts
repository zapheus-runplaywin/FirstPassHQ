import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useClub, type ChatReactionSettings, type FeatureKey, type Features } from '@/lib/club';
import {
  saveClubProfile,
  savedLook,
  SAVED_NOTICE,
  useLatestClubSettings,
} from '@/lib/club-settings';
import { loadPilot, pilotFeaturesToSave, savePilot, type PilotSettings } from '@/lib/pilot';

/**
 * The club's feature switches, reaction switches and pilot as the admin pages
 * Club features and Chat groups change them. Every change saves at once (Matt,
 * 1 December 2026: "Can we just have it save on change?"), one after another
 * in the order they were made.
 *
 * Each page keeps only the changes it made itself on top of the club's latest
 * saved settings, so a page left open under another one never puts back a
 * switch the other page changed: Club features never touches Chat groups, and
 * Chat groups never touches the rest.
 */

/** What a change can set: some features, some reaction switches, the pilot. */
export type FeatureChange = {
  features?: Partial<Features>;
  reactions?: Partial<ChatReactionSettings>;
  /** Features to show to pilot teams only (true) or to everyone (false). */
  pilotOnly?: Partial<Record<FeatureKey, boolean>>;
  pilotTeams?: string[];
};

export type SaveState =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved' }
  | { kind: 'failed'; message: string };

/** Shown at the top of a page whose switches save as they change. */
export const SAVES_AS_YOU_GO = 'Changes save as you make them.';
export const SAVING = 'Saving…';
export { SAVED_NOTICE };

function merge(a: FeatureChange, b: FeatureChange): FeatureChange {
  return {
    features: { ...a.features, ...b.features },
    reactions: { ...a.reactions, ...b.reactions },
    pilotOnly: { ...a.pilotOnly, ...b.pilotOnly },
    pilotTeams: b.pilotTeams ?? a.pilotTeams,
  };
}

/** The pilot-only features: as saved, with this page's changes. */
function pilotOnlyWith(saved: FeatureKey[], change: FeatureChange['pilotOnly']): FeatureKey[] {
  const out = saved.filter((key) => change?.[key] !== false);
  for (const [key, on] of Object.entries(change ?? {})) {
    if (on && !out.includes(key as FeatureKey)) out.push(key as FeatureKey);
  }
  return out;
}

const samePilot = (a: PilotSettings, b: PilotSettings) =>
  a.features.join() === b.features.join() && a.teamIds.join() === b.teamIds.join();

export function useFeatureSettings() {
  const club = useClub();
  const settings = useLatestClubSettings(club.reload);
  const [pilot, setPilot] = useState<PilotSettings | null>(null);
  /** This page's changes, kept on top of what the club has saved. */
  const [changes, setChanges] = useState<FeatureChange>({});
  const [state, setState] = useState<SaveState>({ kind: 'idle' });

  // The latest club settings and pilot, for saves that run after a render.
  const clubRef = useRef(club);
  const changesRef = useRef(changes);
  const pilotRef = useRef(pilot);
  useEffect(() => {
    clubRef.current = club;
    pilotRef.current = pilot;
  }, [club, pilot]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const waiting = useRef(0);

  // The pilot, each time the page shows, unless a save is on its way.
  useFocusEffect(
    useCallback(() => {
      if (waiting.current > 0) return;
      loadPilot().then((saved) => {
        if (waiting.current === 0) setPilot(saved);
      });
    }, []),
  );

  const ready = settings === 'loaded' && pilot !== null;

  const features: Features = { ...club.features, ...changes.features } as Features;
  const reactions: ChatReactionSettings = { ...club.chatReactions, ...changes.reactions };
  const pilotOnly = pilotOnlyWith(pilot?.features ?? [], changes.pilotOnly);
  const pilotTeams = changes.pilotTeams ?? pilot?.teamIds ?? [];

  /** Shows a change at once and saves it after any save still on its way. */
  function change(next: FeatureChange) {
    if (!ready) return;
    const all = merge(changesRef.current, next);
    changesRef.current = all;
    setChanges(all);
    setState({ kind: 'saving' });
    waiting.current += 1;
    const profileChanged = !!(next.features || next.reactions);
    queue.current = queue.current.then(async () => {
      const latest = clubRef.current;
      const saved = pilotRef.current ?? { features: [], teamIds: [] };
      const nextFeatures = { ...latest.features, ...all.features } as Features;
      const nextReactions = { ...latest.chatReactions, ...all.reactions };
      const nextPilot: PilotSettings = {
        features: pilotFeaturesToSave(nextFeatures, pilotOnlyWith(saved.features, all.pilotOnly)),
        teamIds: all.pilotTeams ?? saved.teamIds,
      };
      let failure: string | null = null;
      if (profileChanged) {
        failure = await saveClubProfile(
          savedLook(latest.profile),
          nextFeatures,
          latest.squads,
          nextReactions,
        );
      }
      if (!failure && !samePilot(nextPilot, saved)) {
        failure = await savePilot(nextPilot.features, nextPilot.teamIds);
        if (!failure) {
          pilotRef.current = nextPilot;
          setPilot(nextPilot);
        }
      }
      if (!failure && profileChanged) await latest.reload();
      waiting.current -= 1;
      if (failure) {
        // Back to what the club has saved, so the page never shows a switch that didn't save.
        changesRef.current = {};
        setChanges({});
        setState({ kind: 'failed', message: failure });
      } else if (waiting.current === 0) {
        setState((s) => (s.kind === 'failed' ? s : { kind: 'saved' }));
      }
    });
  }

  return {
    settings,
    ready,
    features,
    reactions,
    pilotOnly,
    pilotTeams,
    /** Features this page has turned off, to say what that does. */
    turnedOff: (key: FeatureKey) => changes.features?.[key] === false,
    state,
    change,
  };
}

/** The line at the top of the page: saving, saved, or why a change didn't save. */
export function saveStateText(
  state: SaveState,
  savedText: string = SAVED_NOTICE,
): { text: string; failed: boolean } {
  switch (state.kind) {
    case 'saving':
      return { text: SAVING, failed: false };
    case 'saved':
      return { text: savedText, failed: false };
    case 'failed':
      return { text: state.message, failed: true };
    default:
      return { text: SAVES_AS_YOU_GO, failed: false };
  }
}
