/**
 * No snatching (UI-12, Matt, 17 December 2026): the app never moves where a
 * screen is scrolled to, what is focused or which view shows unless the
 * person just did something that asks for it. The person stays in control.
 *
 * This counts every place the app scrolls or focuses on its own, by file, and
 * says what the person did to cause each one. When it fails for a file you
 * changed: if the move answers something the person just did (a tap, sending,
 * opening a field), add it here with what they did; if it happens without
 * them (data loading, a timer, content changing size), don't move them; keep
 * their place instead (see `KeepHeight` in src/components/keep-height.tsx).
 */
type DirEntry = { name: string; isDirectory(): boolean };
const { readdirSync, readFileSync } = jest.requireActual('fs') as {
  readdirSync(dir: string, options: { withFileTypes: true }): DirEntry[];
  readFileSync(path: string, encoding: 'utf8'): string;
};

/** Jest runs from the project root. */
const SRC = `${process.cwd()}/src`;

/** Scrolling a list or screen, or moving focus, from code. */
const MOVES =
  /(?<![A-Za-z])(?:scrollTo(?:Y|Offset|End|Index)?\(|scrollIntoView\(|\.focus\(\)|autoFocus|contentOffset=)/g;

/** Every move the app makes, by file, and what the person did to cause it. */
const ANSWERS_THE_PERSON: Record<string, { count: number; because: string }> = {
  'components/screen.tsx': {
    count: 3,
    because:
      'the person tapped a field (it scrolls above the keyboard); scrollToY itself; ' +
      'and putting content back in view when the screen shows only empty space past its end',
  },
  'components/focus-anchor.tsx': {
    count: 2,
    because:
      'the person tapped a to-do, so its page opens at the job; it stops following once they scroll',
  },
  'app/messages/group/[id].tsx': {
    count: 3,
    because: 'the person sent a post (twice: as it sends and once sent), or tapped Go to the newest post',
  },
  'app/(tabs)/calendar.tsx': {
    count: 2,
    because: 'the person pressed Today, or tapped a day in the week strip',
  },
  'components/swipe-cards.tsx': {
    count: 1,
    because: 'the person tapped a dot, so its card comes into view',
  },
  'app/assessments/round.tsx': {
    count: 1,
    because: 'the person tapped Find an athlete, so the search is ready to type in',
  },
  'components/task-form.tsx': {
    count: 1,
    because: 'the person tapped to add a task, so the new task’s name is ready to type',
  },
};

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe('no snatching (UI-12)', () => {
  it('moves the person’s scroll or focus only where they just asked for it', () => {
    const found: Record<string, number> = {};
    for (const path of sourceFiles(SRC)) {
      const count = readFileSync(path, 'utf8').match(MOVES)?.length ?? 0;
      if (count > 0) found[path.slice(SRC.length + 1)] = count;
    }
    const expected = Object.fromEntries(
      Object.entries(ANSWERS_THE_PERSON).map(([file, { count }]) => [file, count]),
    );
    expect(found).toEqual(expected);
  });
});
