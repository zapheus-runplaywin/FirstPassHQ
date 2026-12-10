import { calendarColorKeys } from '@/constants/calendar-colors';
import {
  GROUP_ICON_CHOICES,
  groupCircle,
  groupLooks,
  SOLID,
  withColour,
  withIcon,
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
  it('offers admins the same icons the database accepts, and a solid circle', () => {
    expect(listAfter('icon in (')).toEqual([SOLID, ...GROUP_ICON_CHOICES.map((c) => c.key)]);
  });

  it('offers the calendar colours, the same ones the database accepts', () => {
    expect(listAfter('colour in (')).toEqual(calendarColorKeys);
  });

  it('draws the default group icon when nothing is chosen', () => {
    expect(groupCircle(undefined)).toEqual({ icon: 'users', hex: null, solid: false });
    expect(groupCircle({ icon: null, colour: null })).toEqual({ icon: 'users', hex: null, solid: false });
  });

  it('draws the icon in its colour, and a solid circle with nothing in it', () => {
    expect(groupCircle({ icon: 'star', colour: 'teal' })).toEqual({ icon: 'star', hex: '#00C9A7', solid: false });
    expect(groupCircle({ icon: null, colour: 'pink' })).toEqual({ icon: 'users', hex: '#FF3EA5', solid: false });
    expect(groupCircle({ icon: SOLID, colour: 'blue' })).toEqual({ icon: 'users', hex: '#1E90FF', solid: true });
  });

  it('falls back to the default for an icon or colour a later version added', () => {
    expect(groupCircle({ icon: 'rocket', colour: 'mauve' })).toEqual({ icon: 'users', hex: null, solid: false });
    expect(groupCircle({ icon: SOLID, colour: 'mauve' }).solid).toBe(false);
  });

  it('reads the looks by group', () => {
    const looks = groupLooks([{ group_id: 'g1', icon: 'flag', colour: null }]);
    expect(looks.get('g1')).toEqual({ icon: 'flag', colour: null });
    expect(groupLooks(null).size).toBe(0);
  });

  it('gives a solid circle a colour, and takes it back to the default without one', () => {
    expect(withIcon({ icon: null, colour: null }, SOLID)).toEqual({ icon: SOLID, colour: 'blue' });
    expect(withIcon({ icon: 'star', colour: 'red' }, SOLID)).toEqual({ icon: SOLID, colour: 'red' });
    expect(withIcon({ icon: SOLID, colour: 'red' }, 'flag')).toEqual({ icon: 'flag', colour: 'red' });
    expect(withColour({ icon: SOLID, colour: 'red' }, null)).toEqual({ icon: null, colour: null });
    expect(withColour({ icon: 'star', colour: 'red' }, null)).toEqual({ icon: 'star', colour: null });
    expect(withColour({ icon: 'star', colour: null }, 'lime')).toEqual({ icon: 'star', colour: 'lime' });
  });
});
