import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { RowGroup } from '@/components/row-group';
import { ThemedText } from '@/components/themed-text';
import { Card, PressableCard } from '@/components/ui';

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

const size = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style).fontSize;

describe('heading sizes', () => {
  it('a section is 20 and a heading for a screen reader, a card’s name is 16, a label is 14', async () => {
    await render(
      <>
        <ThemedText type="section">Your KPIs</ThemedText>
        <ThemedText type="cardTitle">17 & Under Squad</ThemedText>
        <ThemedText type="smallBold">Name</ThemedText>
      </>,
    );
    expect(size('Your KPIs')).toBe(20);
    expect(size('17 & Under Squad')).toBe(16);
    expect(size('Name')).toBe(14);
    expect(screen.getAllByRole('header')).toHaveLength(1);
    expect(screen.getByRole('header', { name: 'Your KPIs' })).toBeOnTheScreen();
  });
});

describe('related rows in one card', () => {
  it('draws a line between rows, never above the first, and leaves out what isn’t there', async () => {
    await render(
      <RowGroup testID="rows">
        <Card>
          <ThemedText>First</ThemedText>
        </Card>
        {null}
        {false}
        <>
          <Card>
            <ThemedText>Second</ThemedText>
          </Card>
        </>
      </RowGroup>,
    );
    const rows = screen.getByTestId('rows').children as unknown as { props: { style: unknown } }[];
    const lines = rows.map((row) => StyleSheet.flatten(row.props.style as object) ?? {});
    expect(lines).toHaveLength(2);
    expect(lines[0]).not.toHaveProperty('borderTopWidth');
    expect(lines[1]).toHaveProperty('borderTopWidth', 1);
  });

  it('each row still opens its own thing', async () => {
    const first = jest.fn();
    const second = jest.fn();
    await render(
      <RowGroup>
        <PressableCard onPress={first}>
          <ThemedText>First</ThemedText>
        </PressableCard>
        <PressableCard onPress={second}>
          <ThemedText>Second</ThemedText>
        </PressableCard>
      </RowGroup>,
    );
    await fireEvent.press(screen.getByRole('button', { name: /Second/ }));
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it('with nothing in it, there is no empty card', async () => {
    await render(<RowGroup testID="rows">{[]}</RowGroup>);
    expect(screen.queryByTestId('rows')).toBeNull();
  });
});
