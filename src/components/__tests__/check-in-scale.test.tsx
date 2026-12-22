/**
 * The check-in's word buttons and the bars a coach reads them as (HQ UX
 * review, item 1): words both ways, so a 1 for stress can't be read as calm.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';

import { CheckInBars } from '@/components/check-in-bars';
import { CheckInScale, fiveAcross } from '@/components/check-in-scale';
import { checkInQuestions } from '@/lib/check-ins';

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

const stress = checkInQuestions[2];

function windowOf(width: number, fontScale = 1) {
  const size = { width, height: 800, scale: 2, fontScale };
  Dimensions.set({ window: size, screen: size });
}
afterEach(() => windowOf(430));

it('shows every answer in words, and sends the score behind the one tapped', async () => {
  windowOf(390);
  const onChange = jest.fn();
  await render(<CheckInScale question={stress.question} answers={stress.answers} value={2} onChange={onChange} />);
  for (const answer of stress.answers) expect(screen.getByText(answer)).toBeTruthy();
  expect(screen.queryByText(/[1-5]/)).toBeNull();
  await fireEvent.press(screen.getByText('Very stressed'));
  expect(onChange).toHaveBeenCalledWith(1);
  expect(screen.getByRole('button', { name: 'Stressed' }).props.accessibilityState).toEqual({ selected: true });
});

it('puts five across where the words fit, and wraps them where they would break', async () => {
  expect(fiveAcross(390, 1)).toBe(true);
  expect(fiveAcross(360, 1)).toBe(true);
  expect(fiveAcross(320, 1)).toBe(false);
  expect(fiveAcross(390, 1.5)).toBe(false);
  windowOf(320);
  await render(<CheckInScale question={stress.question} answers={stress.answers} value={null} onChange={jest.fn()} />);
  // The row of buttons: the nearest box round one that lays out in a row.
  let row = screen.getByText('Very stressed').parent!;
  while (StyleSheet.flatten(row.props.style)?.flexDirection !== 'row') row = row.parent!;
  expect(StyleSheet.flatten(row.props.style).flexWrap).toBe('wrap');
});

it('reads as a bar and the word picked for each question, the low ones bold', async () => {
  await render(<CheckInBars scores={{ sleep: 4, soreness: 5, stress: 1, mood: 2 }} />);
  expect(screen.getAllByTestId('bar-full', { includeHiddenElements: true })).toHaveLength(12);
  expect(screen.getByLabelText('Stress: Very stressed')).toBeTruthy();
  const weight = (word: string) => StyleSheet.flatten(screen.getByText(word).props.style).fontFamily;
  expect(weight('Very stressed')).toBe('Montserrat_700Bold');
  expect(weight('Low')).toBe('Montserrat_700Bold');
  expect(weight('Well')).toBe('Montserrat_400Regular');
});
