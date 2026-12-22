/**
 * Screen's footer (src/components/screen.tsx): a form's main button stays in
 * reach under what scrolls, and goes to the end of it while the keyboard is up.
 */
import { act, render, screen, within } from '@testing-library/react-native';
import { Keyboard, Text } from 'react-native';

import { Screen } from '@/components/screen';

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
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useIsFocused: () => true,
  useFocusEffect: jest.fn(),
}));

type Listener = (event: { endCoordinates: { height: number } }) => void;
const listeners: Record<string, Listener> = {};
beforeEach(() => {
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, listener: Listener) => {
    listeners[name] = listener;
    return { remove: jest.fn() };
  }) as never);
});
afterEach(() => jest.restoreAllMocks());

it('stays under what scrolls, and is always there exactly once', async () => {
  await render(
    <Screen footer={<Text>Save</Text>}>
      <Text>The form</Text>
    </Screen>,
  );
  expect(within(screen.getByTestId('screen-footer')).getByText('Save')).toBeTruthy();
  expect(screen.getAllByText('Save')).toHaveLength(1);

  await act(async () => listeners.keyboardWillShow({ endCoordinates: { height: 300 } }));
  expect(screen.queryByTestId('screen-footer')).toBeNull();
  expect(screen.getAllByText('Save')).toHaveLength(1);

  await act(async () => listeners.keyboardWillHide({ endCoordinates: { height: 0 } }));
  expect(screen.getByTestId('screen-footer')).toBeTruthy();
});

it('has no bar when the screen gives it nothing', async () => {
  await render(
    <Screen>
      <Text>The form</Text>
    </Screen>,
  );
  expect(screen.queryByTestId('screen-footer')).toBeNull();
});
