/**
 * What each step of checking a Working With Children Check and of recording
 * a Screening Unit notice asks for, and what recording a notice will do to
 * the member (src/lib/wwcc-check.ts). The stand-down roles are the same list
 * as `public.admin_record_screening_notice`
 * (supabase/tests/screening-notice-roles.sql checks the database's side for
 * every kind of member).
 */
import { barringNotices, screeningNoticeLabels, standDownRoles } from '@/lib/safety';
import type { AppRole, Profile, ScreeningNoticeKind, WwccSubmission } from '@/lib/types';
import {
  cardProblem,
  CHECK_STEPS,
  checkButtonTitles,
  checkMethodHelp,
  checkNeeded,
  checkProblem,
  checkStart,
  checkStepTitles,
  latestExpiry,
  mustTellGoverningBody,
  noticeEffect,
  noticeEffectText,
  noticeHelp,
  noticeProblem,
  noticeStandDownRoles,
  rolesStoodDown,
  sameCard,
} from '@/lib/wwcc-check';

// Sunday 18 October 2026.
const TODAY = '2026-10-18';
beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 9, 18, 12));
});
afterEach(() => {
  jest.useRealTimers();
});

const SENT: WwccSubmission = {
  id: 'sub-1',
  profile_id: 'coach',
  member_name: 'Sam Coach',
  card_number: 'WWC7654321',
  expires_on: '2029-10-01',
  card_name: 'Sam Coach',
  submitted_at: '2026-10-17T00:00:00Z',
};

const card = (number: string | null, expires: string | null) => ({
  wwcc_number: number,
  wwcc_expires_on: expires,
});

describe('the steps', () => {
  it('are the card, checking it, registering it and confirming, each with a name', () => {
    expect(CHECK_STEPS).toEqual(['card', 'check', 'register', 'confirm']);
    expect(CHECK_STEPS.map((s) => checkStepTitles[s])).toEqual([
      'The card',
      'Check it',
      'Register them with the Screening Unit',
      'Confirm',
    ]);
  });

  it('explain every way of checking a card', () => {
    expect(Object.keys(checkMethodHelp).sort()).toEqual(['card_sighted', 'online', 'unit_letter']);
    for (const help of Object.values(checkMethodHelp)) expect(help.length).toBeGreaterThan(20);
  });
});

describe('checkStart', () => {
  it.each<[string, ReturnType<typeof card>, WwccSubmission | null, string]>([
    ['a card they sent in, whatever is on record', card('1234567A', '2029-06-30'), SENT, 'sent'],
    ['a card they sent in with none on record', card(null, null), SENT, 'sent'],
    ['no card', card(null, null), null, 'first'],
    ['a card with no expiry', card('1234567A', null), null, 'first'],
    ['an expired card', card('1234567A', '2026-10-17'), null, 'renew'],
    ['a card that runs out within 60 days', card('1234567A', '2026-12-01'), null, 'renew'],
    ['a card that runs out today', card('1234567A', TODAY), null, 'renew'],
    ['a current card', card('1234567A', '2029-06-30'), null, 'again'],
  ])('%s', (_label, member, submission, expected) => {
    expect(checkStart(member, submission)).toBe(expected);
  });

  it('names the button for each', () => {
    expect(checkButtonTitles).toEqual({
      sent: 'Check the card they sent in',
      first: 'Add and check their card',
      renew: 'Record their renewed card',
      again: 'Check their card again',
    });
  });
});

describe('checkNeeded', () => {
  const checked = { wwcc_validated_at: '2026-06-01T00:00:00Z', wwcc_unit_linked_at: '2026-06-01T00:00:00Z' };

  it.each<[string, Parameters<typeof checkNeeded>[0], WwccSubmission | null, boolean]>([
    ['a current card, checked this year and registered', { ...card('1', '2029-06-30'), ...checked }, null, false],
    ['a current card never checked', { ...card('1', '2029-06-30'), ...checked, wwcc_validated_at: null }, null, true],
    [
      'a current card checked over a year ago',
      { ...card('1', '2029-06-30'), ...checked, wwcc_validated_at: '2025-10-17T00:00:00Z' },
      null,
      true,
    ],
    ['a current card not registered', { ...card('1', '2029-06-30'), ...checked, wwcc_unit_linked_at: null }, null, true],
    ['no card', { ...card(null, null), wwcc_validated_at: null, wwcc_unit_linked_at: null }, null, true],
    ['an expired card', { ...card('1', '2026-01-01'), ...checked }, null, true],
    ['a card sent in over a checked one', { ...card('1', '2029-06-30'), ...checked }, SENT, true],
  ])('%s', (_label, member, submission, expected) => {
    expect(checkNeeded(member, submission)).toBe(expected);
  });
});

describe('latestExpiry', () => {
  it.each([
    [TODAY, '2029-10-18'],
    ['2026-12-31', '2029-12-31'],
    // 29 February 2028 has no day in 2031.
    ['2028-02-29', '2031-02-28'],
    ['2028-02-28', '2031-02-28'],
  ])('three years from %s is %s', (today, expected) => {
    expect(latestExpiry(today)).toBe(expected);
  });

  it('counts from the club’s today when not told', () => {
    expect(latestExpiry()).toBe('2029-10-18');
  });
});

describe('sameCard', () => {
  const saved = card('1234567A', '2029-06-30');
  it.each<[string, string, string | null, boolean]>([
    ['the same number and expiry', '1234567A', '2029-06-30', true],
    ['typed in small letters with spaces around', ' 1234567a ', '2029-06-30', true],
    ['another number', '7654321B', '2029-06-30', false],
    ['another expiry', '1234567A', '2029-07-01', false],
    ['no expiry', '1234567A', null, false],
  ])('%s', (_label, number, expires, expected) => {
    expect(sameCard(number, expires, saved)).toBe(expected);
  });

  it('nothing typed is the same as nothing on record', () => {
    expect(sameCard('', null, card(null, null))).toBe(true);
    expect(sameCard('1', null, card(null, null))).toBe(false);
  });
});

describe('cardProblem', () => {
  const none = card(null, null);
  it.each<[string, string, string, ReturnType<typeof card>, string | null]>([
    ['no number', '  ', '01/10/2029', none, 'Enter the card number.'],
    ['no expiry', '1234567A', '', none, 'Enter the expiry date on the card as DD/MM/YYYY.'],
    ['an expiry that isn’t a date', '1234567A', '31/02/2029', none, 'Enter the expiry date on the card as DD/MM/YYYY.'],
    ['an expiry written the wrong way', '1234567A', '2029-10-01', none, 'Enter the expiry date on the card as DD/MM/YYYY.'],
    [
      'a card that expired yesterday',
      '1234567A',
      '17/10/2026',
      none,
      'That card expired on 17/10/2026. Ask them for their renewed card.',
    ],
    ['a card that runs out today', '1234567A', '18/10/2026', none, null],
    ['a card that runs out exactly three years from today', '1234567A', '18/10/2029', none, null],
    [
      'a new card that runs out a day later than three years',
      '1234567A',
      '19/10/2029',
      none,
      'A Working With Children Check lasts three years. Check the expiry date on the card.',
    ],
    [
      'a card on record earlier with a longer expiry, unchanged',
      '1234567A',
      '01/03/2030',
      card('1234567A', '2030-03-01'),
      null,
    ],
    [
      'that card with its number changed',
      '7654321B',
      '01/03/2030',
      card('1234567A', '2030-03-01'),
      'A Working With Children Check lasts three years. Check the expiry date on the card.',
    ],
    [
      'an expired card on record, unchanged',
      '1234567A',
      '01/01/2025',
      card('1234567A', '2025-01-01'),
      'That card expired on 01/01/2025. Ask them for their renewed card.',
    ],
  ])('%s', (_label, number, expires, saved, expected) => {
    expect(cardProblem(number, expires, saved)).toBe(expected);
  });

  it('takes the day it is told as today', () => {
    expect(cardProblem('1', '18/10/2026', none, '2026-10-19')).toMatch(/^That card expired/);
    expect(cardProblem('1', '19/10/2029', none, '2026-10-19')).toBeNull();
  });
});

describe('checkProblem', () => {
  it.each<[string, string, Parameters<typeof checkProblem>[1], string | null]>([
    ['no way of checking chosen', 'Sam Coach', null, 'Choose how you checked the card.'],
    ['no name', '  ', 'online', 'Enter the name as it appears on the card.'],
    ['neither: how it was checked comes first', '', null, 'Choose how you checked the card.'],
    ['checked online', 'Sam Coach', 'online', null],
    ['card sighted', 'Sam Coach', 'card_sighted', null],
    ['a Screening Unit letter', 'Sam Coach', 'unit_letter', null],
  ])('%s', (_label, name, method, expected) => {
    expect(checkProblem(name, method)).toBe(expected);
  });
});

// ---------------------------------------------------------------------------
// Notices

const kinds = Object.keys(screeningNoticeLabels) as ScreeningNoticeKind[];

type NoticeMember = Pick<Profile, 'role' | 'extra_roles' | 'stood_down_at'>;
const holding = (role: AppRole, extra: AppRole[] = [], stoodDown = false): NoticeMember => ({
  role,
  extra_roles: extra,
  stood_down_at: stoodDown ? '2026-10-01T00:00:00Z' : null,
});

describe('the roles a notice stands down', () => {
  it('are every role a stand-down pauses', () => {
    expect([...noticeStandDownRoles].sort()).toEqual([...standDownRoles].sort());
  });

  it('explains every kind of notice', () => {
    expect(Object.keys(noticeHelp).sort()).toEqual([...kinds].sort());
  });
});

describe('noticeEffect', () => {
  // Every kind of member, both ways.
  it.each<[string, NoticeMember, string]>([
    ['a coach', holding('coach'), 'stand-down'],
    ['a manager', holding('manager'), 'stand-down'],
    ['a physio', holding('physio'), 'stand-down'],
    ['a committee member', holding('committee'), 'stand-down'],
    ['an admin', holding('admin'), 'stand-down'],
    ['a temporary helper', holding('volunteer'), 'stand-down'],
    ['a statistician', holding('statistician'), 'stand-down'],
    ['a Studio operator', holding('studio'), 'stand-down'],
    ['a parent who also coaches', holding('guardian', ['coach']), 'stand-down'],
    ['an athlete who also keeps the score', holding('athlete', ['statistician']), 'stand-down'],
    ['a stood-down coach', holding('coach', [], true), 'already'],
    ['a stood-down parent', holding('guardian', [], true), 'already'],
    ['an athlete', holding('athlete'), 'record'],
    ['a guardian', holding('guardian'), 'record'],
    ['a guest', holding('guest'), 'record'],
  ])('a barring notice about %s', (_label, member, expected) => {
    for (const kind of barringNotices) expect(noticeEffect(kind, member)).toBe(expected);
  });

  it.each<[string, NoticeMember]>([
    ['a coach', holding('coach')],
    ['a stood-down coach', holding('coach', [], true)],
    ['a statistician', holding('statistician')],
    ['a guardian', holding('guardian')],
  ])('an Other notice about %s is only kept', (_label, member) => {
    expect(noticeEffect('other', member)).toBe('record');
  });

  it('only an Other notice needs no word to the governing body', () => {
    expect(kinds.filter(mustTellGoverningBody).sort()).toEqual([...barringNotices].sort());
    expect(mustTellGoverningBody('other')).toBe(false);
  });
});

describe('rolesStoodDown', () => {
  it('lists the roles a stand-down stops, main role first, leaving the others out', () => {
    expect(rolesStoodDown(holding('guardian', ['coach', 'athlete', 'statistician']))).toEqual([
      'coach',
      'statistician',
    ]);
    expect(rolesStoodDown(holding('admin', ['committee']))).toEqual(['admin', 'committee']);
    expect(rolesStoodDown(holding('athlete', ['guardian']))).toEqual([]);
  });
});

describe('noticeEffectText', () => {
  it('names the one role that stops', () => {
    expect(noticeEffectText('negative_notice', holding('coach'), 'Sam Coach')).toBe(
      'Recording this stands Sam Coach down straight away. Their coach role stops and they’re taken out of this season’s squads and teams until an admin lifts the stand-down.',
    );
  });

  it('names two roles, and three', () => {
    expect(noticeEffectText('interim_negative_notice', holding('coach', ['manager']), 'Sam')).toContain(
      'Their coach and manager roles stop',
    );
    expect(
      noticeEffectText('card_cancelled', holding('admin', ['committee', 'statistician']), 'Sam'),
    ).toContain('Their admin, committee and statistician roles stop');
  });

  it('says someone already stood down stays so', () => {
    expect(noticeEffectText('negative_notice', holding('coach', [], true), 'Sam Coach')).toBe(
      'Sam Coach is already stood down and stays stood down. The notice is kept on their record.',
    );
  });

  it('warns against giving a role to someone barred who holds none a stand-down pauses', () => {
    expect(noticeEffectText('negative_notice', holding('guardian'), 'Pat Parent')).toBe(
      'Pat Parent holds no role that a stand-down pauses, so nothing else changes. The notice is kept on their record: don’t give them a role that works with children.',
    );
  });

  it('says an Other notice changes nothing else', () => {
    expect(noticeEffectText('other', holding('coach'), 'Sam Coach')).toBe(
      'The notice is kept on Sam Coach’s record. Nothing else changes.',
    );
  });
});

describe('noticeProblem', () => {
  it.each<[string, string, string, string | null]>([
    ['no date', '', 'Removed', 'Enter the date it arrived as DD/MM/YYYY.'],
    ['a date that isn’t one', 'yesterday', 'Removed', 'Enter the date it arrived as DD/MM/YYYY.'],
    ['tomorrow', '19/10/2026', 'Removed', 'The date it arrived can’t be after today.'],
    ['today with nothing about what the club did', '18/10/2026', '  ', 'Write what the club did about it.'],
    ['today', '18/10/2026', 'Removed from coaching', null],
    ['last week', '11/10/2026', 'Removed from coaching', null],
  ])('%s', (_label, received, action, expected) => {
    expect(noticeProblem(received, action)).toBe(expected);
  });

  it('takes the day it is told as today', () => {
    expect(noticeProblem('19/10/2026', 'Removed', '2026-10-19')).toBeNull();
  });
});
