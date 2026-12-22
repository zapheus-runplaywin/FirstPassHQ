/**
 * A setting as a row (src/components/setting-row.tsx; docs/specs/app-design.md,
 * UI-20): its name, what it's set to and why it needs a look, with what it
 * does and its choices one tap away.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SettingRow } from '@/components/setting-row';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));

const button = (name: string) => screen.getByRole('button', { name });

describe('a setting’s row', () => {
  it('says what it’s set to and opens in place, and only a tap opens or closes it', async () => {
    const view = await render(
      <SettingRow label="Attendance" value="1 year">
        <Text>Who was at each session</Text>
      </SettingRow>,
    );
    expect(button('Attendance, 1 year').props.accessibilityState).toEqual({ expanded: false });
    expect(screen.queryByText('Who was at each session')).toBeNull();
    await fireEvent.press(button('Attendance, 1 year'));
    expect(button('Attendance, 1 year').props.accessibilityState).toEqual({ expanded: true });
    // Its value changing leaves it open.
    await view.rerender(
      <SettingRow label="Attendance" value="5 years" mark="Recommended: 1 year">
        <Text>Who was at each session</Text>
      </SettingRow>,
    );
    expect(screen.getByText('Who was at each session')).toBeTruthy();
    await fireEvent.press(button('Attendance, 5 years. Recommended: 1 year'));
    expect(screen.queryByText('Who was at each session')).toBeNull();
  });

  it('says why it needs a look, on screen as well as to a screen reader', async () => {
    await render(<SettingRow label="Attendance" value="5 years" mark="Recommended: 1 year" />);
    expect(screen.getByText('Recommended: 1 year')).toBeTruthy();
  });

  it('is only its name until its value is known', async () => {
    await render(<SettingRow label="Attendance" value="" />);
    expect(button('Attendance')).toBeTruthy();
  });

  it('opens a screen of its own instead when it has one, with nothing to expand', async () => {
    const open = jest.fn();
    await render(<SettingRow label="Concern times" onPress={open} />);
    expect(button('Concern times').props.accessibilityState?.expanded).toBeUndefined();
    await fireEvent.press(button('Concern times'));
    expect(open).toHaveBeenCalledTimes(1);
  });
});
