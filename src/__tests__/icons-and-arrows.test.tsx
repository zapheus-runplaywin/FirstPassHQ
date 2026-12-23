/**
 * Arrows and icons (UI-22, Matt, 22 December 2026): every row that opens
 * something has the app's own arrow, pointing right for a screen and down or
 * up for more under it, and files and folds use the icon set, never an emoji
 * or a typed arrow, which look different on every phone.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ConfirmDelete, PressableCard } from '@/components/ui';
import { ThemedText } from '@/components/themed-text';

jest.mock('@/global.css', () => ({}));
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club-choice', () =>
  jest.requireActual('./helpers/harness').clubChoiceModuleMock(),
);
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/components/icon', () => {
  const { Text } = jest.requireActual('react-native');
  return { Icon: ({ name }: { name: string }) => <Text>{`icon:${name}`}</Text> };
});

type DirEntry = { name: string; isDirectory(): boolean };
const { readdirSync, readFileSync } = jest.requireActual('fs') as {
  readdirSync(dir: string, options: { withFileTypes: true }): DirEntry[];
  readFileSync(path: string, encoding: 'utf8'): string;
};
const SRC = `${process.cwd()}/src`;

function screens(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : screens(path);
    return entry.name.endsWith('.tsx') ? [path] : [];
  });
}

/** Emoji for files, and an arrow typed as a mark of its own (not "Settings › Connectors", a path in words). */
const TYPED = /📎|🖼|📝|📄|📁|[‹›▸▾▶◀]\s*['"`<]/gu;

describe('arrows and icons', () => {
  it('no screen types an arrow or uses an emoji for a file', () => {
    const found = screens(SRC).filter((path) => readFileSync(path, 'utf8').match(TYPED));
    expect(found.map((path) => path.slice(SRC.length + 1))).toEqual([]);
  });

  it('the pattern finds the ones there were, and leaves a path in words alone', () => {
    const typed = (source: string) => (source.match(TYPED) ?? []).length;
    expect(typed('📎 {file.name}')).toBe(1);
    expect(typed("{shown ? '▾' : '▸'}")).toBe(2);
    expect(typed('{row.athlete_name} ›</ThemedText>')).toBe(1);
    expect(typed('open Settings › Connectors › Add')).toBe(0);
  });

  it.each([
    [undefined, 'icon:chevron-right'],
    ['more', 'icon:chevron-down'],
    ['less', 'icon:chevron-up'],
  ] as const)('a card that opens %s shows %s', async (opens, icon) => {
    await render(
      <PressableCard opens={opens} onPress={jest.fn()}>
        <ThemedText>Row</ThemedText>
      </PressableCard>,
    );
    expect(screen.getByText(icon)).toBeTruthy();
  });

  it('a card that opens nothing has no arrow', async () => {
    await render(
      <PressableCard opens="none" onPress={jest.fn()}>
        <ThemedText>Bring in Kai</ThemedText>
      </PressableCard>,
    );
    expect(screen.queryByText(/^icon:/)).toBeNull();
  });

  it('a red delete still asks once more before doing anything', async () => {
    const gone = jest.fn();
    await render(
      <ConfirmDelete
        red
        title="Delete member"
        warning="For good."
        confirmTitle="Delete permanently"
        onConfirm={gone}
      />,
    );
    await fireEvent.press(screen.getByText('Delete member'));
    expect(gone).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Delete permanently'));
    expect(gone).toHaveBeenCalledTimes(1);
  });
});
