// Unit tests never reach a club's Supabase project. Tests that need data mock
// the calls they make on this client.
jest.mock('@/lib/supabase', () => ({
  supabase: { rpc: jest.fn(), from: jest.fn(), auth: {}, storage: { from: jest.fn() } },
  connectToClub: jest.fn(),
  signOutOfClub: jest.fn(async () => {}),
  routeRpcs: jest.fn(),
  secretStorage: { getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}), removeItem: jest.fn(async () => {}) },
}));

// The phone's own time picker is native. In tests the iPhone wheels are a
// plain view carrying the picker's props (fire its onValueChange to choose a
// time), and Android's dialog is a mock to check what it was opened with.
jest.mock('@react-native-community/datetimepicker', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createElement } = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: (props: Record<string, unknown>) => createElement(View, props),
    DateTimePickerAndroid: { open: jest.fn(), dismiss: jest.fn(async () => true) },
  };
});
