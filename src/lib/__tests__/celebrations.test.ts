/** The celebration cards on Today (src/lib/celebrations.ts, UI-21). */
import { celebrationsOn, isBirthday, type ChildBirthday } from '@/lib/celebrations';
import { setClubTimeZone } from '@/lib/club-time';

/** A moment on the club's clock in Perth (UTC+8). */
const perth = (day: string, time = '10:00') => new Date(`${day}T${time}:00+08:00`);

const on = (
  now: Date,
  over: { dateOfBirth?: string | null; children?: ChildBirthday[]; firstName?: string } = {},
) =>
  celebrationsOn({
    now,
    firstName: 'Alex',
    dateOfBirth: null,
    children: [],
    clubName: 'Sample Club',
    ...over,
  });

beforeEach(() => setClubTimeZone('Australia/Perth'));
afterEach(() => setClubTimeZone(null));

describe('Christmas and New Year', () => {
  it.each([
    ['2026-12-18', null, null],
    ['2026-12-24', null, null],
    ['2026-12-25', 'Merry Christmas', 'Have a great day, Alex'],
    ['2026-12-26', null, null],
    ['2026-12-31', null, null],
    ['2027-01-01', 'Happy New Year', 'Here’s to a great 2027, Alex'],
    ['2027-01-02', null, null],
  ])('on %s says %p, %p', (day, greeting, title) => {
    const cards = on(perth(day));
    expect(cards.map((c) => [c.greeting, c.title, c.note])).toEqual(
      greeting ? [[greeting, title, 'From everyone at Sample Club']] : [],
    );
  });

  it('says nothing on New Year’s Eve, right up to midnight at the club', () => {
    expect(on(perth('2026-12-31', '23:59'))).toEqual([]);
    expect(on(perth('2027-01-01', '00:00'))[0].key).toBe('new-year');
  });

  it('goes by the club’s day, not the phone’s', () => {
    // Still Christmas Eve in London, already Christmas Day at the club.
    expect(on(new Date('2026-12-24T16:30:00Z'))[0].greeting).toBe('Merry Christmas');
  });

  it('leaves the name out when there is none', () => {
    expect(on(perth('2026-12-25'), { firstName: '' })[0].title).toBe('Have a great day');
    expect(on(perth('2027-01-01'), { firstName: '' })[0].title).toBe('Here’s to a great 2027');
  });
});

describe('birthdays', () => {
  it('greets the member on their own birthday only, and never says how old they are', () => {
    const [card, ...rest] = on(perth('2026-06-05'), { dateOfBirth: '1990-06-05' });
    expect(rest).toEqual([]);
    expect([card.greeting, card.title]).toEqual(['Happy birthday', 'Have a great day, Alex']);
    expect(JSON.stringify(card)).not.toMatch(/36|1990/);
    expect(on(perth('2026-06-04'), { dateOfBirth: '1990-06-05' })).toEqual([]);
    expect(on(perth('2026-06-06'), { dateOfBirth: '1990-06-05' })).toEqual([]);
  });

  it('has a card for each child whose birthday it is', () => {
    const children = [
      { athlete_id: 'a', first_name: 'Sam' },
      { athlete_id: 'b', first_name: 'Pat' },
    ];
    expect(on(perth('2026-06-05'), { children }).map((c) => [c.key, c.title])).toEqual([
      ['birthday-a', 'It’s Sam’s birthday'],
      ['birthday-b', 'It’s Pat’s birthday'],
    ]);
  });

  it('puts birthdays before Christmas: the member’s, then their children’s', () => {
    const cards = on(perth('2026-12-25'), {
      dateOfBirth: '1990-12-25',
      children: [{ athlete_id: 'a', first_name: 'Sam' }],
    });
    expect(cards.map((c) => c.key)).toEqual(['birthday', 'birthday-a', 'christmas']);
  });

  it.each([
    ['2027-03-01', true],
    ['2027-02-28', false],
    ['2028-02-29', true],
    ['2028-03-01', false],
    ['2100-03-01', true],
    ['2000-02-29', true],
    ['2000-03-01', false],
  ])('someone born on 29 February: %s is their birthday, %p', (today, expected) => {
    expect(isBirthday('1996-02-29', today)).toBe(expected);
  });

  it('knows nothing without a date of birth', () => {
    expect(isBirthday(null, '2026-06-05')).toBe(false);
    expect(isBirthday(undefined, '2026-06-05')).toBe(false);
  });
});
