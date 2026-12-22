/** Choosing dates the way a member does: tap the field, then a quick choice or a day in the calendar. */
import { render } from '@testing-library/react-native';
import { fireEvent, screen, within } from 'expo-router/testing-library';

import { formatMonth } from '@/lib/format';

/** "2026-10-07" as a day. Written here so this file needs none of the app's storage. */
function parseDateString(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** A date field by its label. `nth` picks one when a screen has several with the same label. */
export function dateField(label: string, nth = 0) {
  return screen.getAllByRole('button', { name: label })[nth];
}

/** What the field says, such as "Today, Sun 18 Oct 2026". */
export function dateShown(label: string, nth = 0): string {
  return dateField(label, nth).props.accessibilityValue.text;
}

/** Opens the field and brings the day's month up in its calendar. */
export async function openCalendarAt(label: string, day: string, nth = 0) {
  await fireEvent.press(dateField(label, nth));
  const target = parseDateString(day);
  const monthFrom = (offset: number) =>
    formatMonth(new Date(target.getFullYear(), target.getMonth() + offset, 1));
  const offsets = Array.from({ length: 49 }, (_, i) => i - 24);
  const shown = offsets.find((offset) => screen.queryByText(monthFrom(offset)));
  if (shown === undefined) throw new Error(`No calendar opened under ${label}`);
  for (let i = 0; i < Math.abs(shown); i++) {
    await fireEvent.press(screen.getByLabelText(shown > 0 ? 'Previous month' : 'Next month'));
  }
  return screen.getByLabelText(target.toDateString());
}

/** Chooses a day ("2026-10-07") from the field's calendar, which closes again. */
export async function pickDay(label: string, day: string, nth = 0) {
  const cell = await openCalendarAt(label, day, nth);
  if (cell.props.accessibilityState?.disabled) throw new Error(`${day} can’t be chosen in ${label}`);
  await fireEvent.press(cell);
}

/** Chooses one of the quick choices, such as "Yesterday". */
export async function quickPick(label: string, choice: string, nth = 0) {
  await fireEvent.press(dateField(label, nth));
  await fireEvent.press(within(screen.getByTestId('date-choices')).getByText(choice));
}

// Jest treats every file under __tests__ as a suite, so this file checks its
// own helpers, and only when Jest runs it directly.
if (expect.getState().testPath?.endsWith('/__tests__/helpers/dates.ts')) {
  describe('date helpers', () => {
    it('say which field no calendar opened under', async () => {
      const { createElement } = jest.requireActual('react') as typeof import('react');
      const { Text } = jest.requireActual('react-native') as typeof import('react-native');
      await render(createElement(Text, { accessibilityRole: 'button' }, 'Due'));
      await expect(openCalendarAt('Due', '2026-10-20')).rejects.toThrow('No calendar opened under Due');
    });
  });
}
