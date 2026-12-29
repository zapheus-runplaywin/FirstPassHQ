/**
 * The one way to choose a date (docs/specs/app-design.md, UI-19): closed it
 * says the day; a tap opens the quick choices and a month calendar.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { DateField, dateFieldText } from '@/components/date-field';

import { dateField, dateShown, openCalendarAt, pickDay, quickPick } from './helpers/dates';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({ on: true, permission: 'granted', save: jest.fn() })),
}));
jest.mock('@/global.css', () => ({}));

type DirEntry = { name: string; isDirectory(): boolean };
const { readdirSync, readFileSync } = jest.requireActual('fs') as {
  readdirSync(dir: string, options: { withFileTypes: true }): DirEntry[];
  readFileSync(path: string, encoding: 'utf8'): string;
};

/** Jest runs from the project root. */
const SRC = `${process.cwd()}/src`;

const TODAY = '2026-10-18';

beforeEach(() => jest.useFakeTimers({ now: new Date(`${TODAY}T02:00:00Z`), doNotFake: ['queueMicrotask'] }));
afterEach(() => jest.useRealTimers());

const changed = jest.fn();
beforeEach(() => changed.mockClear());

const PICKS = [
  { label: 'Today', days: 0 },
  { label: 'Yesterday', days: -1 },
  { label: 'In a week', days: 7 },
];

function Form({
  start = null,
  clear,
  ...limits
}: {
  start?: string | null;
  clear?: string;
  earliest?: string;
  latest?: string;
  eventDays?: Map<string, string[]>;
}) {
  const [day, setDay] = useState<string | null>(start);
  const field = {
    label: 'Day',
    value: day,
    quickPicks: PICKS,
    onChange: (value: string | null) => {
      changed(value);
      setDay(value);
    },
    ...limits,
  };
  return clear ? <DateField {...field} emptyLabel={clear} clearLabel={clear} /> : <DateField {...field} />;
}

describe('a date field', () => {
  it('starts closed, saying the day, and a tap opens the calendar on its month', async () => {
    await render(<Form start="2027-01-08" />);
    expect(dateShown('Day')).toBe(dateFieldText('2027-01-08'));
    expect(dateField('Day').props.accessibilityState).toEqual({ expanded: false });
    expect(screen.queryByText('January 2027')).toBeNull();
    await fireEvent.press(dateField('Day'));
    expect(dateField('Day').props.accessibilityState).toEqual({ expanded: true });
    expect(screen.getByText('January 2027')).toBeTruthy();
    expect(screen.getByLabelText('Fri Jan 08 2027').props.accessibilityState).toMatchObject({ selected: true });
    // Tapping again closes it and changes nothing.
    await fireEvent.press(dateField('Day'));
    expect(screen.queryByText('January 2027')).toBeNull();
    expect(changed).not.toHaveBeenCalled();
  });

  it('says when the day is today', () => {
    expect(dateFieldText(TODAY)).toMatch(/^Today, /);
    expect(dateFieldText('2026-10-17')).not.toMatch(/^Today/);
  });

  it('takes a day from the calendar, any month away, and closes', async () => {
    await render(<Form />);
    expect(dateShown('Day')).toBe('Choose a day');
    await pickDay('Day', '2027-02-14');
    expect(changed).toHaveBeenCalledWith('2027-02-14');
    expect(dateShown('Day')).toBe(dateFieldText('2027-02-14'));
    expect(dateField('Day').props.accessibilityState).toEqual({ expanded: false });
  });

  it('keeps the quick choices, counted from the club’s today', async () => {
    await render(<Form />);
    await quickPick('Day', 'In a week');
    expect(changed).toHaveBeenCalledWith('2026-10-25');
    await quickPick('Day', 'Yesterday');
    expect(changed).toHaveBeenLastCalledWith('2026-10-17');
  });

  it('offers no day or quick choice outside its limits', async () => {
    await render(<Form earliest="2026-10-17" latest={TODAY} />);
    await fireEvent.press(dateField('Day'));
    expect(screen.getByText('Yesterday')).toBeTruthy();
    expect(screen.queryByText('In a week')).toBeNull();
    expect(screen.getByLabelText('Previous month').props.accessibilityState).toEqual({ disabled: true });
    expect(screen.getByLabelText('Next month').props.accessibilityState).toEqual({ disabled: true });
    for (const [label, disabled] of [
      ['Fri Oct 16 2026', true],
      ['Sat Oct 17 2026', false],
      ['Sun Oct 18 2026', false],
      ['Mon Oct 19 2026', true],
    ] as const) {
      expect(screen.getByLabelText(label).props.accessibilityState).toMatchObject({ disabled });
    }
  });

  it('opens on the nearest day allowed when today isn’t', async () => {
    await render(<Form earliest="2027-03-10" />);
    await fireEvent.press(dateField('Day'));
    expect(screen.getByText('March 2027')).toBeTruthy();
  });

  it('can leave the day out only where the form allows it', async () => {
    await render(<Form start={TODAY} clear="Not sure yet" />);
    await fireEvent.press(dateField('Day'));
    await fireEvent.press(screen.getByText('Not sure yet'));
    expect(changed).toHaveBeenLastCalledWith(null);
    expect(dateShown('Day')).toBe('Not sure yet');
    // With nothing chosen there is nothing to take out.
    await fireEvent.press(dateField('Day'));
    expect(screen.getAllByText('Not sure yet')).toHaveLength(1);
  });

  it('opens on the month of a day set elsewhere, such as a loaded one', async () => {
    const { rerender } = await render(<DateField label="Day" value={null} onChange={changed} />);
    await rerender(<DateField label="Day" value="2027-05-04" onChange={changed} />);
    await openCalendarAt('Day', '2027-05-04');
    expect(screen.getByText('May 2027')).toBeTruthy();
  });
});

describe('every date in the app', () => {
  function screens(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      if (entry.name === '__tests__') return [];
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return screens(path);
      return entry.name.endsWith('.tsx') ? [path] : [];
    });
  }
  const sources = screens(SRC).map((path) => ({
    file: path.slice(SRC.length + 1),
    source: readFileSync(path, 'utf8'),
  }));

  // Typing is quicker than going back 15 years a month at a time, or than
  // finding the date printed on a card (Matt, 22 December 2026, UX review item 8).
  const TYPED: Record<string, number> = {
    'app/admin/[id].tsx': 1, // date of birth
    'app/admin/wwcc-check.tsx': 1, // card expiry
    'app/join.tsx': 2, // dates of birth: their own, a child's
    'app/wwcc.tsx': 1, // card expiry
    'components/no-app-child.tsx': 1,
    'components/selector-mode-start.tsx': 1, // date of birth
  };

  it('is typed only for a date of birth or a card’s expiry', () => {
    const typed: Record<string, number> = {};
    for (const { file, source } of sources) {
      const count = source.match(/placeholder="DD\/MM\/YYYY/g)?.length ?? 0;
      if (count > 0) typed[file] = count;
    }
    expect(typed).toEqual(TYPED);
  });

  it('is otherwise chosen with this field: only it and the Calendar tab draw a month', () => {
    const drawn = sources.filter(({ source }) => source.includes('<MonthGrid')).map(({ file }) => file);
    expect(drawn.sort()).toEqual(['app/(tabs)/calendar.tsx', 'components/date-field.tsx']);
  });
});
