/**
 * The words and rules of community hours opportunities
 * (src/lib/community-opportunities.ts, docs/specs/community-hours.md CH-10
 * to CH-16): what a card says, what each person can do, and what never shows.
 */
import {
  isFull,
  myLine,
  OPPORTUNITY_CALENDAR,
  opportunityEvents,
  opportunityIdOf,
  ordinal,
  parsePlaces,
  personState,
  placesLine,
  runByLine,
  signUpTitle,
  waitTitle,
  sortOpportunities,
  whenLine,
  type Opportunity,
  type OpportunityPerson,
} from '@/lib/community-opportunities';
import { communityHoursTodos } from '@/lib/todos';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn() }));

function opp(extra: Partial<Opportunity> = {}): Opportunity {
  return {
    id: 'o1',
    title: 'Junior clinic helpers',
    details: null,
    place: 'Club courts',
    starts_at: '2026-12-13T02:00:00Z',
    ends_at: '2026-12-13T04:00:00Z',
    day: '2026-12-13',
    start_time: '10:00',
    end_time: '12:00',
    hours: 2,
    places: 10,
    taken: 3,
    outside: false,
    organiser: null,
    supervisor_name: null,
    takes_minors: true,
    cancelled: false,
    started: false,
    ended: false,
    sees_names: false,
    to_confirm: 0,
    people: [],
    ...extra,
  };
}

function person(extra: Partial<OpportunityPerson> = {}): OpportunityPerson {
  return {
    profile_id: 'kai',
    full_name: 'Kai Senior',
    relation: 'self',
    is_child: false,
    signup_id: null,
    status: null,
    attended: null,
    ...extra,
  };
}

const child = (extra: Partial<OpportunityPerson> = {}) =>
  person({ profile_id: 'noah', full_name: 'Noah Chen', is_child: true, ...extra });

describe('an opportunity in words', () => {
  it('says the day and times in the club’s own time', () => {
    expect(whenLine(opp())).toMatch(/Dec.* · 10:00 am – 12:00 pm$/);
  });

  it('counts places taken, and never names anyone', () => {
    expect(placesLine(opp())).toBe('3 of 10 places taken');
    expect(placesLine(opp({ places: 1, taken: 0 }))).toBe('0 of 1 place taken');
    expect(placesLine(opp({ places: 3, taken: 3 }))).toBe('Full · 3 places');
    expect(placesLine(opp({ places: null, taken: 0 }))).toBe('Nobody signed up yet');
    expect(placesLine(opp({ places: null, taken: 4 }))).toBe('4 signed up');
  });

  it('says how many are waiting once it is full', () => {
    expect(placesLine({ places: 3, taken: 3, waiting: 2 })).toBe('Full · 3 places · 2 waiting');
    expect(placesLine({ places: 3, taken: 3, waiting: 0 })).toBe('Full · 3 places');
    expect(placesLine({ places: 3, taken: 3 })).toBe('Full · 3 places');
  });

  it('is full at its places, and never full with no limit', () => {
    expect(isFull(opp({ places: 3, taken: 2 }))).toBe(false);
    expect(isFull(opp({ places: 3, taken: 3 }))).toBe(true);
    expect(isFull(opp({ places: null, taken: 400 }))).toBe(false);
  });

  it('says who runs one outside the club, and which club adult will be there', () => {
    expect(runByLine(opp())).toBeNull();
    expect(runByLine(opp({ outside: true, organiser: 'City Fun Run' }))).toBe('Run by City Fun Run, not the club');
    expect(runByLine(opp({ outside: true, organiser: 'City Fun Run', supervisor_name: 'Sam Rivera' }))).toBe(
      'Run by City Fun Run, not the club. Sam Rivera from the club will be there',
    );
  });
});

describe('what one person can do', () => {
  it('lets an adult athlete sign up, in their own words', () => {
    expect(personState(opp(), person())).toEqual({ text: null, tone: 'quiet', action: 'sign-up' });
    expect(signUpTitle(person(), false)).toBe('Sign up');
    expect(signUpTitle(person(), true)).toBe('Sign myself up');
  });

  it('has a child ask, and a parent sign them up by name', () => {
    expect(signUpTitle(child(), false)).toBe('Ask to sign up');
    expect(signUpTitle(child({ relation: 'guardian' }), false)).toBe('Sign Noah up');
  });

  it('tells a waiting child no place is held, and lets them take it back', () => {
    expect(personState(opp(), child({ status: 'awaiting_parent', signup_id: 's1' }))).toEqual({
      text: 'Waiting for a parent or guardian to say yes. No place is held yet',
      tone: 'attention',
      action: 'withdraw',
    });
  });

  it('asks the parent for a yes or no', () => {
    expect(personState(opp(), child({ relation: 'guardian', status: 'awaiting_parent', signup_id: 's1' }))).toEqual({
      text: 'Noah Chen asked to sign up',
      tone: 'attention',
      action: 'answer',
    });
  });

  it('shows a place held, with a way to withdraw until it starts', () => {
    expect(personState(opp(), person({ status: 'confirmed', signup_id: 's1' }))).toEqual({
      text: 'You have a place',
      tone: 'done',
      action: 'withdraw',
    });
    expect(personState(opp({ started: true }), person({ status: 'confirmed', signup_id: 's1' })).action).toBeNull();
    expect(personState(opp(), child({ relation: 'guardian', status: 'confirmed', signup_id: 's1' })).text).toBe(
      'Noah Chen has a place',
    );
  });

  it('closes one run outside with no club adult to under 18s, both to the child and the parent', () => {
    const closed = opp({ outside: true, takes_minors: false });
    expect(personState(closed, child())).toEqual({
      text: 'This one is for athletes 18 and over',
      tone: 'quiet',
      action: null,
    });
    expect(personState(closed, child({ relation: 'guardian' })).action).toBeNull();
    expect(personState(closed, person()).action).toBe('sign-up');
  });

  it('offers the waiting list when it is full', () => {
    expect(personState(opp({ places: 3, taken: 3 }), person())).toEqual({ text: 'It’s full', tone: 'quiet', action: 'wait' });
    expect(waitTitle(person(), false)).toBe('Join the waiting list');
    expect(waitTitle(person(), true)).toBe('Put myself on the waiting list');
    expect(waitTitle(child(), false)).toBe('Ask to join the waiting list');
    expect(waitTitle(child({ relation: 'guardian' }), false)).toBe('Put Noah on the waiting list');
  });

  it('says whose turn it is on the waiting list, and lets them leave it', () => {
    const full = opp({ places: 3, taken: 3 });
    expect(personState(full, person({ status: 'waiting', signup_id: 's1', turn: 2 }))).toEqual({
      text: 'You’re 2nd on the waiting list. You’ll get a place if one opens',
      tone: 'attention',
      action: 'withdraw',
    });
    expect(personState(full, child({ relation: 'guardian', status: 'waiting', signup_id: 's1', turn: 1 })).text).toBe(
      'Noah Chen is 1st on the waiting list',
    );
    // An older database gives no turn.
    expect(personState(full, person({ status: 'waiting', signup_id: 's1' })).text).toBe(
      'You’re on the waiting list. You’ll get a place if one opens',
    );
  });

  it('tells a parent that a yes to a full one joins the waiting list', () => {
    expect(personState(opp({ places: 3, taken: 3 }), child({ relation: 'guardian', status: 'awaiting_parent', signup_id: 's1' }))).toEqual({
      text: 'Noah Chen asked to sign up. It’s full, so a yes puts them on the waiting list',
      tone: 'attention',
      action: 'answer',
    });
  });

  it('offers no waiting list once it has started or been cancelled, or to a child it doesn’t take', () => {
    const full = { places: 3, taken: 3 };
    expect(personState(opp({ ...full, started: true }), person()).action).toBeNull();
    expect(personState(opp({ ...full, cancelled: true }), person()).action).toBeNull();
    expect(personState(opp({ ...full, takes_minors: false }), child()).action).toBeNull();
    expect(personState(opp({ ...full, started: true }), person({ status: 'waiting', signup_id: 's1', turn: 1 }))).toEqual({
      text: null,
      tone: 'quiet',
      action: null,
    });
  });

  it('counts first, second, third and the teens', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal)).toEqual([
      '1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st', '111th',
    ]);
  });

  it('keeps a place held when it is full', () => {
    expect(personState(opp({ places: 3, taken: 3 }), person({ status: 'confirmed', signup_id: 's1' })).action).toBe('withdraw');
  });

  it('lets a parent who said no change their mind, but not the child', () => {
    expect(personState(opp(), child({ status: 'declined', signup_id: 's1' }))).toEqual({
      text: 'A parent or guardian said no',
      tone: 'quiet',
      action: null,
    });
    expect(personState(opp(), child({ relation: 'guardian', status: 'declined', signup_id: 's1' })).action).toBe('sign-up');
    // When it has filled up since, the child still can't ask and the parent can join the list.
    const full = opp({ places: 3, taken: 3 });
    expect(personState(full, child({ status: 'declined', signup_id: 's1' })).action).toBeNull();
    expect(personState(full, child({ relation: 'guardian', status: 'declined', signup_id: 's1' }))).toEqual({
      text: 'You said no for Noah Chen. It’s full now',
      tone: 'quiet',
      action: 'wait',
    });
  });

  it('lets someone who withdrew sign up again', () => {
    expect(personState(opp(), person({ status: 'withdrawn', signup_id: 's1' }))).toEqual({
      text: 'You withdrew',
      tone: 'quiet',
      action: 'sign-up',
    });
  });

  it('offers nothing once it has started or been cancelled', () => {
    expect(personState(opp({ started: true }), person()).action).toBeNull();
    expect(personState(opp({ cancelled: true }), person()).action).toBeNull();
    expect(personState(opp({ cancelled: true }), person({ status: 'confirmed', signup_id: 's1' }))).toEqual({
      text: null,
      tone: 'quiet',
      action: null,
    });
  });

  it('says whether they came, once the committee has', () => {
    const done = opp({ started: true, ended: true });
    expect(personState(done, person({ status: 'confirmed', signup_id: 's1', attended: true })).text).toBe(
      'You came. Your hours are logged',
    );
    expect(personState(done, person({ status: 'confirmed', signup_id: 's1', attended: false })).text).toBe(
      'Marked as not there',
    );
  });
});

describe('the list', () => {
  it('puts what is coming up first, soonest at the top, then finished ones newest first', () => {
    const list = [
      opp({ id: 'later', starts_at: '2026-12-20T02:00:00Z' }),
      opp({ id: 'old', starts_at: '2026-11-20T02:00:00Z', ended: true }),
      opp({ id: 'soon', starts_at: '2026-12-13T02:00:00Z' }),
      opp({ id: 'recent', starts_at: '2026-12-01T02:00:00Z', ended: true }),
    ];
    const { upcoming, past } = sortOpportunities(list);
    expect(upcoming.map((o) => o.id)).toEqual(['soon', 'later']);
    expect(past.map((o) => o.id)).toEqual(['recent', 'old']);
  });

  it('shows where the member stands on a card only once they are signed up or waiting', () => {
    expect(myLine(opp({ people: [person()] }))).toBeNull();
    expect(myLine(opp({ people: [person({ status: 'confirmed', signup_id: 's1' })] }))).toEqual({
      text: 'You have a place',
      tone: 'done',
    });
    expect(myLine(opp({ people: [child({ relation: 'guardian', status: 'awaiting_parent', signup_id: 's1' })] }))).toEqual({
      text: 'Noah Chen asked to sign up',
      tone: 'attention',
    });
  });
});

describe('places as typed', () => {
  it('takes nothing as no limit, and 1 to 500', () => {
    expect(parsePlaces('')).toBeNull();
    expect(parsePlaces(' 12 ')).toBe(12);
    expect(parsePlaces('500')).toBe(500);
  });

  it.each(['0', '501', '-1', '2.5', 'ten'])('refuses "%s"', (text) => {
    expect(parsePlaces(text)).toBeUndefined();
  });
});

describe('opportunities on the calendar', () => {
  const going = person({ status: 'confirmed', signup_id: 's1' });

  it('shows the ones the member has a place on, opening the opportunity', () => {
    const [event] = opportunityEvents({ can_post: false, opportunities: [opp({ people: [going] })] }, '#123456');
    expect(event).toMatchObject({
      id: 'opportunity:o1',
      title: 'Junior clinic helpers',
      location: 'Club courts',
      allDay: false,
      calendarId: OPPORTUNITY_CALENDAR,
      calendarName: 'Community hours',
      clubWide: false,
      color: '#123456',
    });
    expect(event.start.toISOString()).toBe('2026-12-13T02:00:00.000Z');
    expect(event.end.toISOString()).toBe('2026-12-13T04:00:00.000Z');
    expect(event.description).toBe('You have a place.\n2 hours each.');
    expect(opportunityIdOf(event)).toBe('o1');
    expect(opportunityIdOf({ id: 'fixture:9' })).toBeNull();
  });

  it('leaves out the ones with no place: not signed up, waiting for a parent, on the waiting list, declined or withdrawn', () => {
    const none = (['awaiting_parent', 'waiting', 'declined', 'withdrawn', null] as const).map((status, i) =>
      opp({ id: `o${i}`, people: [person({ status, signup_id: status ? 's' : null })] }),
    );
    expect(opportunityEvents({ can_post: true, opportunities: none }, '#123456')).toEqual([]);
    expect(opportunityEvents(null, '#123456')).toEqual([]);
  });

  it('names the children with a place by first name, and nobody else', () => {
    const [event] = opportunityEvents(
      {
        can_post: false,
        opportunities: [
          opp({
            people: [
              child({ relation: 'guardian', status: 'confirmed', signup_id: 's1' }),
              child({ profile_id: 'mia', full_name: 'Mia Chen', relation: 'guardian', status: 'confirmed', signup_id: 's2' }),
              child({ profile_id: 'ava', full_name: 'Ava Chen', relation: 'guardian', status: 'waiting', signup_id: 's3' }),
            ],
          }),
        ],
      },
      '#123456',
    );
    expect(event.description).toBe('Noah and Mia have a place.\n2 hours each.');
  });

  it('shows the club adult the ones they’re named on, with who runs it', () => {
    const [event] = opportunityEvents(
      {
        can_post: false,
        opportunities: [opp({ supervising: true, outside: true, organiser: 'City Fun Run', supervisor_name: 'Sam Rivera', details: 'Meet at gate 2.' })],
      },
      '#123456',
    );
    expect(event.description).toBe(
      'You’re the club adult who will be there.\n2 hours each.\nRun by City Fun Run, not the club. Sam Rivera from the club will be there.\nMeet at gate 2.',
    );
  });

  it('keeps a cancelled one, marked as cancelled', () => {
    const [event] = opportunityEvents({ can_post: false, opportunities: [opp({ cancelled: true, people: [going] })] }, '#123456');
    expect(event.cancelled).toBe(true);
  });
});

describe('opportunity to-dos', () => {
  const base = { to_approve: 0, people: [] };

  it('tells an athlete or a parent once that a place opened from the waiting list, never naming the opportunity', () => {
    const todos = communityHoursTodos({
      ...base,
      opportunities: {
        asks: [],
        came: [],
        places: [
          { signup_id: 's1', opportunity_id: 'o1', full_name: null },
          { signup_id: 's2', opportunity_id: 'o1', full_name: 'Noah Chen' },
        ],
        new_count: 0,
        newest_id: null,
      },
    });
    expect(todos).toEqual([
      {
        key: 'community-opportunity-place-s1',
        title: 'A place opened up for you',
        detail: 'From the waiting list for a community hours opportunity',
        href: { pathname: '/community-hours', params: { tab: 'opportunities' } },
      },
      {
        key: 'community-opportunity-place-s2',
        title: 'A place opened up for Noah Chen',
        detail: 'From the waiting list for a community hours opportunity',
        href: { pathname: '/community-hours', params: { tab: 'opportunities' } },
      },
    ]);
  });

  it('has none on a database that has no opportunities yet, or when nothing waits', () => {
    expect(communityHoursTodos(base)).toEqual([]);
    expect(communityHoursTodos({ ...base, opportunities: { asks: [], came: [], new_count: 0, newest_id: null } })).toEqual([]);
  });

  it('asks a parent for a yes or no by the child’s name, never naming the opportunity', () => {
    const todos = communityHoursTodos({
      ...base,
      opportunities: { asks: [{ signup_id: 's1', opportunity_id: 'o1', full_name: 'Noah Chen' }], came: [], new_count: 0, newest_id: null },
    });
    expect(todos).toEqual([
      {
        key: 'community-opportunity-parent-s1',
        title: 'Say yes or no to Noah Chen’s sign-up',
        detail: 'They asked to help at a community hours opportunity',
        href: { pathname: '/community-hours/opportunity', params: { id: 'o1' } },
      },
    ]);
  });

  it('asks the committee to confirm who came, opening the sign-ups', () => {
    const todos = communityHoursTodos({ ...base, opportunities: { asks: [], came: ['o1'], new_count: 0, newest_id: null } });
    expect(todos).toEqual([
      {
        key: 'community-opportunity-came-o1',
        title: 'Confirm who came',
        detail: 'A community hours opportunity has finished',
        href: { pathname: '/community-hours/signups', params: { id: 'o1' } },
      },
    ]);
  });

  it('tells an athlete or parent about new opportunities once, counted, opening the tab', () => {
    const one = communityHoursTodos({ ...base, opportunities: { asks: [], came: [], new_count: 1, newest_id: 'o9' } });
    expect(one[0]).toMatchObject({
      key: 'community-opportunity-new-o9',
      title: 'New community hours opportunity',
      href: { pathname: '/community-hours', params: { tab: 'opportunities' } },
    });
    const three = communityHoursTodos({ ...base, opportunities: { asks: [], came: [], new_count: 3, newest_id: 'o9' } });
    expect(three[0].title).toBe('3 new community hours opportunities');
  });
});
