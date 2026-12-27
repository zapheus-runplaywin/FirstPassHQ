import {
  cutWarning,
  placesLine,
  placesOf,
  proposalStatusLine,
  signedLine,
  stayingLine,
  stayingUnder,
  teamChanges,
  toProposedPlaces,
  type TeamProposal,
} from '@/lib/proposed-teams';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn(), useFeature: jest.fn() }));

const proposal = (extra: Partial<TeamProposal> = {}): TeamProposal => ({
  id: 'tp1',
  status: 'sent',
  sent_by_name: 'Casey Coach',
  sent_at: '2026-10-12T04:00:00Z',
  answered_by_name: null,
  answered_at: null,
  places: [{ athlete_id: 'a', selection: 'touring' }],
  ...extra,
});

describe('what everyone signed', () => {
  it('gives each selector’s recommendation by name', () => {
    expect(signedLine({ name: 'Ola', mine: false, recommendation: 'Final team' })).toBe('Ola: Final team');
    expect(signedLine({ name: 'Casey', mine: true, recommendation: null })).toBe('Casey (you): no recommendation');
    expect(signedLine({ name: null, mine: false, recommendation: 'Final team' })).toBe('A selector: Final team');
  });
});

describe('places in a proposed team', () => {
  it('counts them, one training partner in the singular', () => {
    expect(placesLine(['touring', 'touring', 'training_partner', 'out', 'in', undefined])).toBe('2 final team · 1 training partner');
    expect(placesLine([])).toBe('0 final team · 0 training partners');
  });

  it('starts from what was sent, and sends only athletes who have a place', () => {
    expect(placesOf(proposal())).toEqual({ a: 'touring' });
    expect(placesOf(null)).toEqual({});
    expect(toProposedPlaces([{ id: 'a', place: 'touring' }, { id: 'b' }])).toEqual([{ athlete_id: 'a', selection: 'touring' }]);
  });
});

describe('where a proposed team stands', () => {
  it('says who has to do what next', () => {
    const answered = { answered_by_name: 'Dana', answered_at: '2026-10-13T04:00:00Z' };
    expect(proposalStatusLine(proposal())).toMatch(/^Sent .*12.*, waiting for an admin$/);
    expect(proposalStatusLine(proposal({ status: 'sent_back', ...answered }))).toMatch(/^Dana sent it back .*13.*send it again\.$/);
    expect(proposalStatusLine(proposal({ status: 'confirmed', ...answered }))).toMatch(/^Dana confirmed it .*13/);
    expect(proposalStatusLine(proposal({ status: 'confirmed', answered_at: answered.answered_at }))).toMatch(/^An admin confirmed/);
  });

  it('says nothing when nothing is waiting', () => {
    expect(proposalStatusLine(null)).toBeNull();
    expect(proposalStatusLine(proposal({ status: 'taken_back' }))).toBeNull();
    expect(proposalStatusLine(proposal({ status: 'replaced' }))).toBeNull();
  });
});

describe('what saving a team changes', () => {
  const people = [
    { profile_id: 'a', full_name: 'Ava' },
    { profile_id: 'b', full_name: 'Ben' },
    { profile_id: 'c', full_name: 'Cy' },
    { profile_id: 'd', full_name: null },
  ];
  it('names who joins, leaves and changes place', () => {
    expect(
      teamChanges(people, { a: 'out', b: 'touring', c: 'training_partner' }, { a: 'touring', b: 'out', c: 'touring', d: 'in' }),
    ).toBe('Joining: Ava, Unnamed member. Leaving: Ben. New place: Cy.');
  });
  it('is null when nothing changes', () => {
    expect(teamChanges(people, { a: 'touring' }, { a: 'touring' })).toBeNull();
  });
});

describe('cutting a squad (SEL-29)', () => {
  it('counts who stays and who doesn’t', () => {
    expect(stayingLine(24, 6)).toBe('24 staying · 6 not staying');
  });

  it('keeps whoever the head coach couldn’t choose until the admin does', () => {
    const staying = stayingUnder({
      places: [{ athlete_id: 'a1', selection: 'touring' }],
      left_to_you: [{ id: 'a3', name: 'Remy Coach' }],
    });
    expect([...staying]).toEqual(['a1', 'a3']);
  });

  it('names who leaves and asks that someone has talked to them', () => {
    expect(cutWarning(['Ava', 'Ben'])).toMatch(/^Leaving: Ava, Ben\. .*talked to them first\.$/);
    expect(cutWarning([])).toBe('Everyone stays in the squad.');
  });
});
