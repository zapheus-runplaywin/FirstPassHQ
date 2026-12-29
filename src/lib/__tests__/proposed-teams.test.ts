import {
  agreementLine,
  auditLine,
  auditedPlaceLine,
  auditedStatusLine,
  beforeConfirming,
  cutWarning,
  decisionFor,
  differencesLine,
  noOtherAgrees,
  placesLine,
  placesOf,
  proposalStatusLine,
  recommendedPlace,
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

describe('whether the selectors agree (SEL-33)', () => {
  const counts = (agreed: number, disagreed = 0, waiting = 0) => ({ agreed, disagreed, waiting });
  it('counts them in words, the head coach included', () => {
    expect(agreementLine(counts(4))).toBe('4 of 4 selectors agree');
    expect(agreementLine(counts(1, 2, 1))).toBe('1 of 4 selectors agrees · 2 don’t · 1 hasn’t answered');
    expect(agreementLine(counts(2, 1, 3))).toBe('2 of 6 selectors agree · 1 doesn’t · 3 haven’t answered');
    expect(agreementLine(counts(1))).toBe('The head coach is the only selector');
  });
  it('tells an admin where the audit stands (SEL-35)', () => {
    const audit = (auditors: number, signed: number, raised = 0) => auditLine({ auditors, signed, raised });
    expect(audit(0, 0)).toEqual({ text: 'This round has no auditor, so nobody has checked it', ready: false });
    expect(audit(1, 0)).toEqual({ text: 'The auditor hasn’t signed off yet', ready: false });
    expect(audit(1, 1, 1)).toEqual({ text: 'An auditor signed off, and raised something that isn’t followed up yet', ready: false });
    // One who signed and was taken off since still counts.
    expect(audit(0, 1)).toEqual({ text: 'An auditor has signed off', ready: true });
  });
  it('warns before confirming only when there is something to say', () => {
    const signed = { auditors: 1, signed: 1, raised: 0 };
    expect(beforeConfirming({ agreement: counts(3), audit: signed })).toBeNull();
    expect(beforeConfirming({ agreement: null, audit: null })).toBeNull();
    expect(beforeConfirming({ agreement: counts(1, 1), audit: { ...signed, signed: 0 } })).toBe(
      'Before you confirm: The auditor hasn’t signed off yet. 1 of 2 selectors agrees · 1 doesn’t. The committee’s report shows this.',
    );
  });
});

describe('a place, as an auditor compares it (SEL-34)', () => {
  const place = { kind: 'team' as const, status: 'confirmed' as const, place: 'touring' as const, confirmed_place: 'touring' as const, places_kept: true };
  it('says when what was confirmed differs from what was proposed', () => {
    expect(auditedPlaceLine(place)).toEqual({ text: 'Proposed and confirmed: Final team', differs: false });
    expect(auditedPlaceLine({ ...place, confirmed_place: null })).toEqual({ text: 'Proposed: Final team. Confirmed: Not in the team', differs: true });
    expect(auditedPlaceLine({ ...place, kind: 'squad', place: null, confirmed_place: null }).text).toBe('Proposed and confirmed: Not staying');
  });
  it('claims nothing it doesn’t know', () => {
    expect(auditedPlaceLine({ ...place, status: 'sent', confirmed_place: null }).text).toBe('Proposed: Final team. Not confirmed yet');
    expect(auditedPlaceLine({ ...place, confirmed_place: null, places_kept: false })).toEqual({ text: 'Proposed: Final team', differs: false });
  });
  it('says what became of each proposal', () => {
    const p = { sent_by_name: 'Casey', sent_at: '2026-10-12T04:00:00Z', answered_by_name: 'Dana', answered_at: '2026-10-13T04:00:00Z', changed: false };
    expect(auditedStatusLine({ ...p, status: 'confirmed', changed: true })).toMatch(/Confirmed by Dana .*, with changes$/);
    expect(auditedStatusLine({ ...p, status: 'sent_back' })).toMatch(/Sent back by Dana/);
    expect(auditedStatusLine({ ...p, status: 'taken_back' })).toMatch(/Taken back/);
    expect(auditedStatusLine({ ...p, status: 'replaced' })).toMatch(/Replaced by a newer one/);
    expect(auditedStatusLine({ ...p, status: 'sent' })).toMatch(/Waiting for an admin$/);
  });
});

describe('where no other selector agrees with the head coach (SEL-36)', () => {
  const signed = (mine: string | null, ...others: (string | null)[]) => [
    { name: 'Casey', mine: true, recommendation: mine },
    ...others.map((recommendation) => ({ name: 'Ola', mine: false, recommendation })),
  ];
  // The same cases as supabase/tests/selection-differences.sql.
  it('knows the place a starting recommendation means, and no club’s own words', () => {
    const all = [' Final Team', 'Training partner', 'Not selected this time', 'More evidence needed', null];
    expect(all.map((r) => recommendedPlace(r, 'squad'))).toEqual(['touring', 'touring', 'out', null, null]);
    expect(all.map((r) => recommendedPlace(r, 'team'))).toEqual(['touring', 'training_partner', 'out', null, null]);
  });
  it('finds it in either direction, and not once one agrees', () => {
    expect(noOtherAgrees('team', 'touring', signed('Final team', 'Training partner', 'Not selected this time'))).toBe(true);
    expect(noOtherAgrees('team', 'touring', signed('Final team', 'Final team', 'Not selected this time'))).toBe(false);
    expect(noOtherAgrees('team', 'out', signed('Not selected this time', 'Final team'))).toBe(true);
    // What is decided counts, not what the head coach signed.
    expect(noOtherAgrees('team', 'touring', signed('Not selected this time', 'Not selected this time'))).toBe(true);
    expect(noOtherAgrees('squad', 'touring', signed('Final team', 'Training partner'))).toBe(false);
  });
  it('compares a club’s own words with what the head coach signed, and claims nothing when it can’t', () => {
    expect(noOtherAgrees('team', 'touring', signed('Ready now', 'Ready next year'))).toBe(true);
    expect(noOtherAgrees('team', 'touring', signed('Ready now', ' ready NOW'))).toBe(false);
    expect(noOtherAgrees('team', 'touring', signed(null, 'Ready next year'))).toBe(false);
    expect(noOtherAgrees('team', 'touring', signed('Final team'))).toBe(false);
    expect(noOtherAgrees('team', null, signed('Final team', 'Training partner'))).toBe(false);
  });
  it('counts someone as left out only when no team of the round has them or is still to come', () => {
    const blue = { team_id: 'b', team_name: 'Blue', kind: 'team' as const, proposal: null };
    const gold = { ...blue, team_id: 'g', team_name: 'Gold' };
    const squad = { ...blue, team_id: 's', kind: 'squad' as const };
    const sentGold = { ...gold, proposal: proposal() };
    expect(decisionFor('a', 'touring', blue, [blue])).toBe('touring');
    expect(decisionFor('a', undefined, squad, [squad, blue, gold])).toBe('out');
    expect(decisionFor('a', undefined, blue, [squad, blue])).toBe('out');
    expect(decisionFor('a', undefined, blue, [blue, gold])).toBeNull();
    expect(decisionFor('a', undefined, blue, [blue, sentGold])).toBeNull();
    expect(decisionFor('b', undefined, blue, [blue, sentGold])).toBe('out');
    expect(decisionFor('b', undefined, blue, [blue, { ...gold, proposal: proposal({ status: 'sent_back' }) }])).toBeNull();
  });
  it('gives the committee a count', () => {
    expect(differencesLine(0)).toBe('Another selector agreed with the head coach on every athlete compared');
    expect(differencesLine(1)).toBe('No other selector agreed with the head coach on 1 athlete');
  });
});
