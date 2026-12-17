import { calendarColorKeys } from '@/constants/calendar-colors';
import {
  GROUP_ICON_CHOICES,
  groupCircle,
  groupLooks,
  isInverted,
  lookSaves,
  SOLID,
  withColour,
  withIcon,
  withInverted,
} from '@/lib/chat-group-icons';

const { readFileSync } = jest.requireActual('fs') as {
  readFileSync(path: string, encoding: 'utf8'): string;
};
const migration = readFileSync(
  `${process.cwd()}/supabase/migrations/20261210200000_chat_group_icons.sql`,
  'utf8',
);

function listAfter(marker: string) {
  const check = migration.slice(migration.indexOf(marker));
  return check
    .slice(check.indexOf('(') + 1, check.indexOf(')'))
    .match(/'[^']+'/g)!
    .map((e: string) => e.slice(1, -1));
}

describe('chat group icons', () => {
  it('offers admins the same icons the database accepts (it still takes the old solid circle)', () => {
    expect(listAfter('icon in (')).toEqual([SOLID, ...GROUP_ICON_CHOICES.map((c) => c.key)]);
  });

  it('offers the calendar colours, the same ones the database accepts', () => {
    expect(listAfter('colour in (')).toEqual(calendarColorKeys);
  });

  it('draws the default group icon when nothing is chosen', () => {
    expect(groupCircle(undefined)).toEqual({ icon: 'users', hex: null, inverted: false });
    expect(groupCircle({ icon: null, colour: null })).toEqual({ icon: 'users', hex: null, inverted: false });
  });

  it('draws the icon in its colour, or inverted: filled with it and the icon cut out', () => {
    expect(groupCircle({ icon: 'star', colour: 'teal' })).toEqual({ icon: 'star', hex: '#00C9A7', inverted: false });
    expect(groupCircle({ icon: null, colour: 'pink' })).toEqual({ icon: 'users', hex: '#FF3EA5', inverted: false });
    expect(groupCircle({ icon: 'flag', colour: 'red', inverted: true })).toEqual({ icon: 'flag', hex: '#FF4B4B', inverted: true });
    // Inverted with no colour is filled with the text colour.
    expect(groupCircle({ icon: 'star', colour: null, inverted: true })).toEqual({ icon: 'star', hex: null, inverted: true });
  });

  it('draws an old solid circle as the group icon, inverted', () => {
    expect(groupCircle({ icon: SOLID, colour: 'blue' })).toEqual({ icon: 'users', hex: '#1E90FF', inverted: true });
    expect(isInverted({ icon: SOLID, colour: 'blue' })).toBe(true);
  });

  it('falls back to the default for an icon or colour a later version added', () => {
    expect(groupCircle({ icon: 'rocket', colour: 'mauve' })).toEqual({ icon: 'users', hex: null, inverted: false });
    expect(groupCircle({ icon: SOLID, colour: 'mauve' }).inverted).toBe(false);
  });

  it('reads the looks by group, inverted or not, from a database with or without it', () => {
    const looks = groupLooks([
      { group_id: 'g1', icon: 'flag', colour: null },
      { group_id: 'g2', icon: 'star', colour: 'red', inverted: true },
    ]);
    expect(looks.get('g1')).toEqual({ icon: 'flag', colour: null, inverted: false });
    expect(looks.get('g2')).toEqual({ icon: 'star', colour: 'red', inverted: true });
    expect(groupLooks(null).size).toBe(0);
  });

  it('keeps Invert colours as it is when an icon or colour is tapped', () => {
    expect(withIcon({ icon: null, colour: 'red', inverted: true }, 'flag')).toEqual({ icon: 'flag', colour: 'red', inverted: true });
    expect(withIcon({ icon: 'star', colour: 'red' }, null)).toEqual({ icon: null, colour: 'red', inverted: false });
    expect(withColour({ icon: 'star', colour: 'red', inverted: true }, null)).toEqual({ icon: 'star', colour: null, inverted: true });
    expect(withColour({ icon: 'star', colour: null }, 'lime')).toEqual({ icon: 'star', colour: 'lime', inverted: false });
  });

  it('turns an old solid circle into the group icon, inverted, on any change', () => {
    expect(withIcon({ icon: SOLID, colour: 'red' }, 'flag')).toEqual({ icon: 'flag', colour: 'red', inverted: true });
    expect(withColour({ icon: SOLID, colour: 'red' }, 'lime')).toEqual({ icon: null, colour: 'lime', inverted: true });
    expect(withInverted({ icon: SOLID, colour: 'red' }, false)).toEqual({ icon: null, colour: 'red', inverted: false });
    expect(withInverted({ icon: 'star', colour: 'red' }, true)).toEqual({ icon: 'star', colour: 'red', inverted: true });
  });

  it('saves only what changed', () => {
    const star = { icon: 'star', colour: 'red', inverted: false };
    expect(lookSaves('g1', star, { ...star, colour: 'teal' })).toEqual([
      { fn: 'admin_set_chat_group_icon', args: { p_group_id: 'g1', p_icon: 'star', p_colour: 'teal' } },
    ]);
    expect(lookSaves('g1', star, { ...star, inverted: true })).toEqual([
      { fn: 'admin_set_chat_group_inverted', args: { p_group_id: 'g1', p_inverted: true } },
    ]);
    expect(lookSaves('g1', star, star)).toEqual([]);
    // An old solid circle switched off: the icon goes back to the group icon.
    expect(lookSaves('g1', { icon: SOLID, colour: 'red' }, withInverted({ icon: SOLID, colour: 'red' }, false))).toEqual([
      { fn: 'admin_set_chat_group_icon', args: { p_group_id: 'g1', p_icon: null, p_colour: 'red' } },
    ]);
  });
});
