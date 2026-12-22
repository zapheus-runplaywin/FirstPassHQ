/**
 * Where each thing lives once someone is in (src/lib/home-layout.ts): the hubs
 * a member's jobs give them, the tabs in the bar, and the place of every card
 * that used to be on the one Home screen. The rule that matters most: a card
 * the member is shown always has somewhere they can reach, whatever mix of
 * jobs they hold, so nothing they could open before can go missing.
 */
import * as fc from 'fast-check';

import {
  cardsIn,
  HOME_CARDS,
  HUBS,
  HUB_TITLES,
  hubsFor,
  placesFor,
  TAB_LABEL_REACH,
  tabLabelSize,
  tabsFor,
  type HomeCard,
  type HubName,
  type Jobs,
  type Place,
  type PlacementFacts,
} from '@/lib/home-layout';
import type { KpiRelation } from '@/lib/kpis';

fc.configureGlobal({ seed: 20261125, numRuns: 2000 });

const NOBODY: Jobs = { athlete: false, staff: false, guardian: false, clubOfficer: false };

function facts(extra: Partial<PlacementFacts> = {}): PlacementFacts {
  return {
    ...NOBODY,
    canSendSurveys: false,
    hasSurveys: false,
    hasOwnTraining: false,
    kpiRelations: [],
    ...extra,
  };
}

const ATHLETE = facts({ athlete: true });
const COACH = facts({ staff: true, canSendSurveys: true });
const GUARDIAN = facts({ guardian: true });
const COMMITTEE = facts({ clubOfficer: true, canSendSurveys: true });
const GUEST = facts();

describe('hubsFor', () => {
  it.each<[string, Partial<Jobs>, HubName[]]>([
    ['an athlete', { athlete: true }, ['team']],
    ['a coach, manager or physio', { staff: true }, ['team']],
    ['a parent or guardian', { guardian: true }, ['family']],
    ['the committee or an admin', { clubOfficer: true }, ['club']],
    ['a coach who is a parent', { staff: true, guardian: true }, ['team', 'family']],
    ['an admin who coaches', { staff: true, clubOfficer: true }, ['team', 'club']],
    ['an athlete who coaches', { athlete: true, staff: true }, ['team']],
    ['someone with every job', { athlete: true, staff: true, guardian: true, clubOfficer: true }, ['team', 'family', 'club']],
    ['a guest, or someone whose roles are all paused', {}, []],
  ])('%s has %j', (_who, jobs, hubs) => {
    expect(hubsFor({ ...NOBODY, ...jobs })).toEqual(hubs);
  });

  it('names every hub', () => {
    expect(HUBS.map((hub) => HUB_TITLES[hub])).toEqual(['Team', 'Family', 'Club']);
  });
});

describe('tabsFor', () => {
  it('everything on: Today, Calendar, Messages, then the hub; Me has no button', () => {
    expect(
      tabsFor({
        single: false,
        calendar: true,
        messages: true,
        hubs: ['team'],
      }),
    ).toEqual(['index', 'calendar', 'messages', 'team']);
  });

  it('an admin who coaches has a button for Team and one for Club (Matt, 17 December 2026)', () => {
    expect(
      tabsFor({
        single: false,
        calendar: true,
        messages: true,
        hubs: ['team', 'club'],
      }),
    ).toEqual(['index', 'calendar', 'messages', 'team', 'club']);
  });

  it('a coach who is a parent has Team and Family side by side', () => {
    expect(
      tabsFor({
        single: false,
        calendar: true,
        messages: true,
        hubs: ['team', 'family'],
      }),
    ).toEqual(['index', 'calendar', 'messages', 'team', 'family']);
  });

  it('someone with all three hubs has six buttons, hubs in the order Team, Family, Club', () => {
    expect(
      tabsFor({
        single: false,
        calendar: true,
        messages: true,
        hubs: ['club', 'family', 'team'],
      }),
    ).toEqual(['index', 'calendar', 'messages', 'team', 'family', 'club']);
  });

  it('a guest: no messages and no hub', () => {
    expect(tabsFor({ single: false, calendar: true, messages: false, hubs: [] })).toEqual([
      'index',
      'calendar',
    ]);
  });

  it('the calendar switched off drops its tab only', () => {
    expect(
      tabsFor({
        single: false,
        calendar: false,
        messages: true,
        hubs: ['club'],
      }),
    ).toEqual(['index', 'messages', 'club']);
  });

  it('someone with one job to do has their one screen and nothing else, whatever is on', () => {
    expect(
      tabsFor({
        single: true,
        calendar: true,
        messages: true,
        hubs: ['team', 'club'],
      }),
    ).toEqual(['index']);
  });

  it('always starts with Today, never has Me, a button for every hub, and at most six', async () => {
    await fc.assert(
      fc.property(fc.boolean(), fc.boolean(), fc.subarray(HUBS), (calendar, messages, hubs) => {
        const tabs = tabsFor({ single: false, calendar, messages, hubs });
        expect(tabs[0]).toBe('index');
        expect(tabs).not.toContain('me');
        for (const hub of hubs) expect(tabs).toContain(hub);
        expect(new Set(tabs).size).toBe(tabs.length);
        expect(tabs.length).toBeLessThanOrEqual(6);
      }),
    );
  });
});

describe('tabLabelSize', () => {
  it.each<[string, number, number, number]>([
    ['five buttons on the narrowest phone keep 11pt', 5, 320, 11],
    ['six buttons on the narrowest phone drop to 10pt', 6, 320, 10],
    ['six buttons at 340pt drop to 10.5pt', 6, 340, 10.5],
    ['six buttons from 360pt keep 11pt', 6, 360, 11],
    ['four buttons anywhere keep 11pt', 4, 320, 11],
  ])('%s', (_what, buttons, width, size) => {
    expect(tabLabelSize(buttons, width)).toBe(size);
  });

  it('the longest label always fits its button, and is never below 9pt or above 11pt', async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 1, max: 6 }), fc.integer({ min: 320, max: 1400 }), (n, w) => {
        const size = tabLabelSize(n, w);
        expect(size).toBeGreaterThanOrEqual(9);
        expect(size).toBeLessThanOrEqual(11);
        expect(size * 5.1).toBeLessThanOrEqual(w / n - 2 * (5 - TAB_LABEL_REACH));
      }),
    );
  });
});

describe('placesFor', () => {
  it.each<[HomeCard, string, PlacementFacts, Place[]]>([
    ['verification', 'a parent', GUARDIAN, ['today']],
    ['concerns', 'an admin', COMMITTEE, ['today', 'club']],
    ['concerns', 'a coach who is the Child Safety Officer', COACH, ['today']],
    ['dailyCheckIn', 'an athlete', ATHLETE, ['me']],
    ['myAttendance', 'an athlete: with their squad or team', ATHLETE, ['team']],
    ['myAttendance', 'an athlete who coaches: once, with their team', { ...COACH, athlete: true }, ['team']],
    ['awards', 'an athlete: with their squad or team', ATHLETE, ['team']],
    ['awards', 'a coach: with their team', COACH, ['team']],
    ['awards', 'a committee member with no Team tab', COMMITTEE, ['me']],
    ['milestones', 'an athlete', ATHLETE, ['team']],
    ['milestones', 'a coach', COACH, ['team']],
    ['milestones', 'a parent', GUARDIAN, ['family']],
    ['milestones', 'the committee', COMMITTEE, ['club']],
    ['milestones', 'an athlete who coaches and is a parent: once, with their team', { ...COACH, athlete: true, guardian: true }, ['team']],
    ['milestones', 'an admin who coaches: once, with their team', { ...COACH, clubOfficer: true }, ['team']],
    ['tests', 'an athlete', ATHLETE, ['team']],
    ['tests', 'a coach', COACH, ['team']],
    ['tests', 'a parent', GUARDIAN, ['family']],
    ['tests', 'an admin', COMMITTEE, ['club']],
    ['tests', 'a coach who is a parent: once, with their team', { ...COACH, guardian: true }, ['team']],
    ['checkIns', 'a coach', COACH, ['team']],
    ['checkIns', 'the committee', COMMITTEE, ['club']],
    ['checkIns', 'an admin who coaches', { ...COACH, clubOfficer: true }, ['team', 'club']],
    ['wellbeingFlags', 'a team head coach or manager', COACH, ['team']],
    ['wellbeingFlags', 'a named committee member', COMMITTEE, ['club']],
    ['wellbeingFlags', 'a committee member who coaches: once, with their team', { ...COACH, clubOfficer: true }, ['team']],
    ['attendance', 'a coach', COACH, ['team']],
    ['attendance', 'the committee', COMMITTEE, ['club']],
    ['injuries', 'an athlete: with their squad or team', ATHLETE, ['team']],
    ['injuries', 'a parent', GUARDIAN, ['family']],
    ['injuries', 'a coach', COACH, ['team']],
    ['injuries', 'the committee', COMMITTEE, ['club']],
    ['injuries', 'an athlete who coaches and is a parent', { ...COACH, athlete: true, guardian: true }, ['team', 'family']],
    ['sessionPlans', 'an athlete', ATHLETE, ['team']],
    ['sessionPlans', 'a coach', COACH, ['team']],
    ['sessionPlans', 'a parent', GUARDIAN, ['family']],
    ['sessionPlans', 'a coach who is a parent: once, with their squads', { ...COACH, guardian: true }, ['team']],
    ['sessionPlans', 'the committee', COMMITTEE, ['club']],
    ['reports', 'the committee', COMMITTEE, ['club']],
    ['administration', 'an admin', COMMITTEE, ['club']],
    ['registers', 'the committee', COMMITTEE, ['club']],
    ['surveys', 'an athlete with one to answer', { ...ATHLETE, hasSurveys: true }, ['me']],
    ['surveys', 'a captain who can send them', { ...ATHLETE, canSendSurveys: true }, ['team']],
    ['surveys', 'a coach', COACH, ['team']],
    ['surveys', 'a coach with one to answer', { ...COACH, hasSurveys: true }, ['me', 'team']],
    ['surveys', 'the committee', COMMITTEE, ['club']],
    ['surveys', 'a parent with one to answer', { ...GUARDIAN, hasSurveys: true }, ['me']],
    ['integrity', 'a coach with training to do', { ...COACH, hasOwnTraining: true }, ['me']],
    ['integrity', 'the committee', COMMITTEE, ['club']],
    ['integrity', 'an admin with training to do', { ...COMMITTEE, hasOwnTraining: true }, ['me', 'club']],
    ['kpis', 'an athlete with their own: with their squad or team', { ...ATHLETE, kpiRelations: ['self'] }, ['team']],
    ['kpis', 'a parent', { ...GUARDIAN, kpiRelations: ['guardian'] }, ['family']],
    ['kpis', 'a coach who sets them', { ...COACH, kpiRelations: ['setter'] }, ['team']],
    ['kpis', 'an admin who sees everyone’s', { ...COMMITTEE, kpiRelations: ['viewer'] }, ['club']],
    ['kpis', 'a coach with their own, who sets others’: once, in Team', { ...COACH, kpiRelations: ['self', 'setter'] }, ['team']],
    ['communityHours', 'an athlete with hours to do: with their squad or team', { ...ATHLETE, communityHours: { own: true, child: false, athletes: false } }, ['team']],
    ['communityHours', 'a coach or manager with hours of their own: with their team', { ...COACH, communityHours: { own: true, child: false, athletes: false } }, ['team']],
    ['communityHours', 'a coach with their own hours who sees athletes’ totals: once', { ...COACH, communityHours: { own: true, child: false, athletes: true } }, ['team']],
    ['communityHours', 'a parent', { ...GUARDIAN, communityHours: { own: false, child: true, athletes: false } }, ['family']],
    ['communityHours', 'a coach or manager who sees their athletes’ totals', { ...COACH, communityHours: { own: false, child: false, athletes: true } }, ['team']],
    ['communityHours', 'the committee, who approve them', { ...COMMITTEE, communityHours: { own: false, child: false, athletes: true } }, ['club']],
    ['communityHours', 'an admin with hours of their own and no Team tab', { ...COMMITTEE, communityHours: { own: true, child: false, athletes: true } }, ['me', 'club']],
    ['selectionAssessments', 'a coach on a panel', COACH, ['today', 'team']],
    ['selectionAssessments', 'an admin on a panel', COMMITTEE, ['today', 'club']],
    ['selectionAssessments', 'an admin who coaches: once, with their squads', { ...COACH, clubOfficer: true }, ['today', 'team']],
    ['selectionAssessments', 'a guest selector, who has no hub', GUEST, ['today']],
    ['selection', 'an athlete', ATHLETE, ['today', 'me']],
    ['selection', 'a parent', GUARDIAN, ['today', 'family']],
    ['guardianOf', 'a parent', GUARDIAN, ['family']],
    ['children', 'a parent', GUARDIAN, ['family']],
    ['groups', 'an athlete', ATHLETE, ['team']],
    ['groups', 'a coach', COACH, ['team']],
    ['groups', 'a parent', GUARDIAN, ['family']],
    ['groups', 'a coach who is a parent: once, in Team', { ...COACH, guardian: true }, ['team']],
  ])('%s for %s', (card, _who, who, places) => {
    expect(placesFor(card, who)).toEqual(places);
  });

  // The old Home showed these to people the hubs have no place for. They land in Me.
  it.each<[HomeCard, string, PlacementFacts]>([
    ['groups', 'a guest, or someone whose roles are paused', GUEST],
    ['groups', 'a committee member', COMMITTEE],
    ['injuries', 'a guest whose club lets them log injuries', GUEST],
    ['checkIns', 'a guest', GUEST],
    ['wellbeingFlags', 'someone with no hub', GUEST],
    ['attendance', 'a guest', GUEST],
    ['sessionPlans', 'a guest shown a shared plan', GUEST],
    ['surveys', 'someone who can send but has no hub', { ...GUEST, canSendSurveys: true }],
    ['integrity', 'a guest with nothing of their own', GUEST],
    ['kpis', 'someone whose only KPIs are for a child they are no longer a guardian of', { ...ATHLETE, kpiRelations: ['guardian'] }],
    ['communityHours', 'someone shown it with no hours and no hub for it', GUEST],
    ['reports', 'someone with no Club hub', COACH],
    ['guardianOf', 'someone with no Family hub', COACH],
  ])('%s falls back to Me for %s', (card, _who, who) => {
    expect(placesFor(card, who)).toEqual(['me']);
  });

  const anyFacts: fc.Arbitrary<PlacementFacts> = fc.record({
    athlete: fc.boolean(),
    staff: fc.boolean(),
    guardian: fc.boolean(),
    clubOfficer: fc.boolean(),
    canSendSurveys: fc.boolean(),
    hasSurveys: fc.boolean(),
    hasOwnTraining: fc.boolean(),
    kpiRelations: fc.uniqueArray(fc.constantFrom<KpiRelation>('self', 'guardian', 'setter', 'viewer')),
    communityHours: fc.record({ own: fc.boolean(), child: fc.boolean(), athletes: fc.boolean() }),
  });

  it('every card has a place the member can reach, whatever mix of jobs they hold', async () => {
    await fc.assert(
      fc.property(anyFacts, fc.constantFrom(...HOME_CARDS), (who, card) => {
        const places = placesFor(card, who);
        expect(places.length).toBeGreaterThan(0);
        expect(new Set(places).size).toBe(places.length);
        const reachable: Place[] = ['today', 'me', ...hubsFor(who)];
        for (const place of places) expect(reachable).toContain(place);
      }),
    );
  });

  it('nothing is only ever on Today unless it is a job for today', async () => {
    // Today's cards come and go with the work; everything lasting has a home in a hub or Me.
    // Selection audits, like selection assessments, comes and goes with a round (part 3).
    // The WWC Registration Officer's card work is a job too, for an officer who
    // reads no other reports (any adult member can hold the post, 7 December 2026).
    const TODAY_ONLY: HomeCard[] = ['verification', 'concerns', 'wwccChecks', 'selectionAssessments', 'selectionAudits'];
    await fc.assert(
      fc.property(anyFacts, fc.constantFrom(...HOME_CARDS), (who, card) => {
        const places = placesFor(card, who);
        if (places.every((place) => place === 'today')) expect(TODAY_ONLY).toContain(card);
      }),
    );
  });
});

describe('cardsIn', () => {
  it('gives each place only the cards that are shown, in the order Home had them', () => {
    const shown: HomeCard[] = ['groups', 'surveys', 'injuries', 'attendance', 'checkIns'];
    expect(cardsIn('team', shown, COACH)).toEqual(['checkIns', 'attendance', 'injuries', 'surveys', 'groups']);
    expect(cardsIn('me', shown, COACH)).toEqual([]);
    expect(cardsIn('today', shown, COACH)).toEqual([]);
  });

  it('puts a shown card in exactly the places placesFor names', async () => {
    const everyPlace: Place[] = ['today', 'me', ...HUBS];
    await fc.assert(
      fc.property(
        fc.record({
          athlete: fc.boolean(),
          staff: fc.boolean(),
          guardian: fc.boolean(),
          clubOfficer: fc.boolean(),
          canSendSurveys: fc.boolean(),
          hasSurveys: fc.boolean(),
          hasOwnTraining: fc.boolean(),
          kpiRelations: fc.uniqueArray(fc.constantFrom<KpiRelation>('self', 'guardian', 'setter', 'viewer')),
    communityHours: fc.record({ own: fc.boolean(), child: fc.boolean(), athletes: fc.boolean() }),
        }),
        fc.subarray([...HOME_CARDS]),
        (who, shown) => {
          const placed = everyPlace.flatMap((place) => cardsIn(place, shown, who).map((card) => [card, place] as const));
          // Every shown card is somewhere, and nothing that isn't shown is anywhere.
          expect(new Set(placed.map(([card]) => card))).toEqual(new Set(shown));
          for (const [card, place] of placed) expect(placesFor(card, who)).toContain(place);
        },
      ),
    );
  });
});
