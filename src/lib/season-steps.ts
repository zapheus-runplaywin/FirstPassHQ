/**
 * The change-over to a new season, as the three steps the Seasons screen
 * shows (src/app/admin/seasons.tsx): start the next season, place returning
 * members in it, then archive the season before. It takes weeks, not one
 * sitting, so the screen says which steps are done and which is next each
 * time an admin comes back to it.
 */
import { seasonLabel } from '@/lib/use-teams';

export type SeasonRow = { season: number; archived: boolean; squad_count: number; team_count: number };

export type ChangeoverStepKey = 'start' | 'place' | 'archive';

export type ChangeoverStep = {
  key: ChangeoverStepKey;
  title: string;
  state: 'done' | 'next' | 'later';
  /** Beside the title: "Done", "Next", or how many are still to place. */
  status: string | null;
  /** Under the step to do next: what it does. */
  detail: string | null;
};

export type Changeover = {
  /** The season being changed over to. */
  to: number;
  /** The season being changed over from. */
  from: number;
  /** The new season exists, so members can be placed and the old one archived. */
  started: boolean;
  steps: ChangeoverStep[];
  /** "1 of 3 done". */
  summary: string;
};

/**
 * Where the change-over is up to. `toPlace` is how many of last season's
 * members are in no squad or team of the new season yet, or null when that
 * isn't known. `word` is "squad", or "team" in a club without squads.
 *
 * With one season running, the change-over is the next one, not yet started.
 * With two, it is under way until the older one is archived. Not everyone
 * comes back, so placing is done when the admin moves on, not at zero.
 */
export function changeover(
  seasons: SeasonRow[],
  toPlace: number | null,
  word: 'squad' | 'team',
): Changeover | null {
  const running = seasons.filter((s) => !s.archived).sort((a, b) => b.season - a.season);
  if (running.length === 0) return null;
  const started = running.length > 1;
  const to = started ? running[0].season : running[0].season + 1;
  const from = to - 1;
  const everyonePlaced = started && toPlace === 0;

  const steps: ChangeoverStep[] = [
    {
      key: 'start',
      title: 'Start the new season',
      state: started ? 'done' : 'next',
      status: started ? 'Done' : 'Next',
      detail: started
        ? null
        : `Creates empty ${seasonLabel(to)} ${word}s with the same names and ${word} calendars as ${seasonLabel(from)}. Nobody is moved, and ${seasonLabel(from)} keeps running.`,
    },
    {
      key: 'place',
      title: 'Place returning members',
      state: !started ? 'later' : everyonePlaced ? 'done' : 'next',
      status: !started
        ? null
        : everyonePlaced
          ? 'Everyone placed'
          : toPlace === null
            ? 'Next'
            : `${toPlace} not placed yet`,
      detail:
        started && !everyonePlaced
          ? `Open each ${seasonLabel(to)} ${word} below and pick who’s coming back from ${seasonLabel(from)}. Anyone not coming back stays unplaced.`
          : null,
    },
    {
      key: 'archive',
      title: 'Archive the season before',
      state: everyonePlaced ? 'next' : 'later',
      status: everyonePlaced ? 'Next' : null,
      detail: everyonePlaced
        ? `Once ${seasonLabel(from)} has finished, archive it below. Its ${word}s leave everyone’s tabs, and nothing is deleted.`
        : null,
    },
  ];
  const done = steps.filter((s) => s.state === 'done').length;
  return { to, from, started, steps, summary: `${done} of ${steps.length} done` };
}
