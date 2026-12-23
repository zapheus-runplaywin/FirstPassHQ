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
    ['2026-12-17', null, null],
    ['2026-12-18', 'Christmas is coming', '7 days'],
    ['2026-12-23', 'Christmas is coming', '2 days'],
    ['2026-12-24', 'Christmas is coming', '1 day'],
    ['2026-12-25', 'Merry Christmas, Alex', null],
    ['2026-12-26', '2027 is nearly here', '6 days'],
    ['2026-12-30', '2027 is nearly here', '2 days'],
    ['2026-12-31', '2027 is nearly here', '14h'],
    ['2027-01-01', 'Happy New Year, Alex', null],
    ['2027-01-02', null, null],
  ])('on %s says %p, counting down %p', (day, title, countdown) => {
    const cards = on(perth(day));
    expect(cards.map((c) => [c.title, c.countdown])).toEqual(title ? [[title, countdown]] : []);
  });

  it('counts New Year’s Eve down to midnight at the club', () => {
    expect(on(perth('2026-12-31', '20:45'))[0]).toMatchObject({ countdown: '3h 15m', note: 'to midnight' });
    expect(on(perth('2026-12-31', '23:59'))[0].countdown).toBe('Under a minute');
    expect(on(perth('2027-01-01', '00:00'))[0].note).toBe('Here’s to a great 2027, from everyone at Sample Club');
  });

  it('goes by the club’s day, not the phone’s', () => {
    // Still Christmas Eve in London, already Christmas Day at the club.
    expect(on(new Date('2026-12-24T16:30:00Z'))[0].title).toBe('Merry Christmas, Alex');
  });

  it('leaves the name out when there is none', () => {
    expect(on(perth('2026-12-25'), { firstName: '' })[0].title).toBe('Merry Christmas');
  });
});

describe('birthdays', () => {
  it('greets the member on their own birthday only, and never says how old they are', () => {
    const [card, ...rest] = on(perth('2026-06-05'), { dateOfBirth: '1990-06-05' });
    expect(rest).toEqual([]);
    expect(card.title).toBe('Happy birthday, Alex');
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
      ['birthday-a', 'Happy birthday to Sam'],
      ['birthday-b', 'Happy birthday to Pat'],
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
