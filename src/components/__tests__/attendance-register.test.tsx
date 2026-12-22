/**
 * The attendance register (src/components/attendance-register.tsx) on a
 * tablet: athletes sit two or three a row so a whole squad fits on the screen,
 * and marking someone works the same as on a phone. From "Take attendance" in
 * section 4 of docs/user-guide.md.
 */
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';

import { AttendanceRegister } from '@/components/attendance-register';
import { Colors } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import type { AttendanceMark } from '@/lib/types';

jest.mock('@/global.css', () => ({}));
jest.mock('@/constants/club', () =>
  jest.requireActual('../../__tests__/helpers/harness').constantsClubMock(),
);
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club-choice', () =>
  jest.requireActual('../../__tests__/helpers/harness').clubChoiceModuleMock(),
);
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// a3 is run by a parent and never signs in.
const query = {
  select: () => query,
  eq: () => query,
  in: () => query,
  then: (resolve: (r: { data: { id: string }[] }) => void) => resolve({ data: [{ id: 'a3' }] }),
};
beforeEach(() => {
  jest.mocked(supabase.from).mockImplementation(() => query as never);
});

const REGISTER: AttendanceMark[] = [
  { profile_id: 'a1', full_name: 'Alice Athlete', present: true },
  { profile_id: 'a2', full_name: 'Bea Athlete', present: false },
  { profile_id: 'a3', full_name: 'Cal Athlete', present: null },
  { profile_id: 'a4', full_name: 'Dee Athlete', present: null },
  { profile_id: 'a5', full_name: null, present: null },
];

async function layOut(width: number) {
  const grid = screen.getByTestId(/^card-grid-/);
  await fireEvent(grid, 'layout', { nativeEvent: { layout: { width, height: 600, x: 0, y: 0 } } });
}

const names = (node: ReturnType<typeof screen.getByTestId>) =>
  within(node)
    .queryAllByText(/athlete/i)
    .map((t) => t.props.children);

/** The window's width: a phone lists athletes in one card, a tablet in a grid. */
function windowWidth(width: number) {
  const size = { width, height: 900, scale: 2, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
}
beforeEach(() => windowWidth(820));
afterEach(() => windowWidth(430));

it('lists the athletes in one card on a phone, saying how many are left to mark', async () => {
  windowWidth(390);
  await render(<AttendanceRegister register={REGISTER} onChange={jest.fn()} />);
  expect(screen.queryByTestId(/^card-grid-/)).toBeNull();
  expect(screen.getByRole('header', { name: '1 of 5 present' })).toBeTruthy();
  expect(screen.getByText('3 to mark')).toBeTruthy();
});

it('leaves out of what is left the line of the person taking it (ACC-19)', async () => {
  await render(<AttendanceRegister register={REGISTER} onChange={jest.fn()} ownId="a3" />);
  expect(screen.getByText('2 to mark')).toBeTruthy();
});

it('a tick and a cross for each athlete, each at least 44 points, named for a screen reader', async () => {
  windowWidth(320);
  await render(<AttendanceRegister register={REGISTER} onChange={jest.fn()} />);
  for (const name of ['Alice Athlete: Present', 'Alice Athlete: Absent', 'Unnamed athlete: Present']) {
    const { width, height } = StyleSheet.flatten(screen.getByRole('radio', { name }).props.style);
    expect(width).toBeGreaterThanOrEqual(44);
    expect(height).toBeGreaterThanOrEqual(44);
  }
  // Chosen marks are filled in green and red, never the club's colour (UI-4).
  const fill = (name: string) => StyleSheet.flatten(screen.getByRole('radio', { name }).props.style).backgroundColor;
  expect(fill('Alice Athlete: Present')).toBe(Colors.positive);
  expect(fill('Bea Athlete: Absent')).not.toBe(Colors.accent);
  expect(fill('Bea Athlete: Present')).toBe(Colors.background);
});

it('puts two athletes a row on an upright tablet, in the register’s order', async () => {
  await render(<AttendanceRegister register={REGISTER} onChange={jest.fn()} />);
  await layOut(752);
  const rows = screen.getByTestId('card-grid-2').children as ReturnType<typeof screen.getByTestId>[];
  expect(rows).toHaveLength(3);
  expect(names(rows[0])).toEqual(['Alice Athlete', 'Bea Athlete']);
  expect(names(rows[1])).toEqual([expect.stringMatching(/^Cal Athlete/), 'Dee Athlete']);
  expect(names(rows[2])).toEqual(['Unnamed athlete']);
});

it('marks an athlete present or absent from the grid', async () => {
  const onChange = jest.fn();
  await render(<AttendanceRegister register={REGISTER} onChange={onChange} />);
  await layOut(1192);
  expect(screen.getByTestId('card-grid-3')).toBeTruthy();
  const present = screen.getAllByRole('radio', { name: /: Present$/ });
  const absent = screen.getAllByRole('radio', { name: /: Absent$/ });
  expect(present).toHaveLength(5);
  await fireEvent.press(present[3]);
  expect(onChange).toHaveBeenLastCalledWith('a4', true);
  await fireEvent.press(absent[0]);
  expect(onChange).toHaveBeenLastCalledWith('a1', false);
  expect(present[0].props.accessibilityState).toEqual({ selected: true, checked: true });
});

it('makes every athlete in a row the same height on a tablet only', async () => {
  await render(
    <AttendanceRegister
      register={REGISTER.slice(0, 2)}
      onChange={jest.fn()}
      away={{ a2: 'Away: school camp, back Friday' }}
    />,
  );
  // The athlete's line: the nearest box round their name with the line's height.
  const rowOf = () => {
    let node = screen.getByText('Alice Athlete');
    while (StyleSheet.flatten(node.props.style)?.minHeight !== 64) node = node.parent!;
    return node;
  };
  const grows = () => StyleSheet.flatten(rowOf().props.style).flexGrow;
  await layOut(290);
  expect(grows()).toBeUndefined();
  await layOut(752);
  expect(grows()).toBe(1);
});

it('read only, shows each athlete’s mark in the grid', async () => {
  await render(<AttendanceRegister register={REGISTER} />);
  await layOut(752);
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
  expect(screen.getByText('Present')).toBeTruthy();
  expect(screen.getByText('Absent')).toBeTruthy();
  expect(screen.getAllByText('Not marked')).toHaveLength(3);
});
