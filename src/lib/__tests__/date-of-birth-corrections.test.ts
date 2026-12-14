import {
  correctionCrossing,
  correctionLine,
  correctionWarning,
  type DobCorrection,
  lockMessage,
  needsVerifyingAgain,
  parentAccountWarning,
} from '@/lib/date-of-birth-corrections';

// Local-time "now" so the tests mean the same in any time zone: 14 December 2026.
beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 14, 12));
});

afterEach(() => {
  jest.useRealTimers();
});

describe('correctionCrossing', () => {
  it('is under 18 when an adult is found to be a child', () => {
    expect(correctionCrossing('2001-01-01', '2011-06-01')).toBe('under_18');
  });

  it('is under 13 when someone of 13 or over is found to be younger, adult or child before', () => {
    expect(correctionCrossing('2001-01-01', '2014-06-01')).toBe('under_13');
    expect(correctionCrossing('2011-01-01', '2014-06-01')).toBe('under_13');
  });

  it('turns 18 and 13 on the birthday itself, as the database does', () => {
    // 18 today: not a child.
    expect(correctionCrossing('2001-01-01', '2008-12-14')).toBeNull();
    // 18 tomorrow: a child.
    expect(correctionCrossing('2001-01-01', '2008-12-15')).toBe('under_18');
    // 13 today: not under 13.
    expect(correctionCrossing('2011-01-01', '2013-12-14')).toBeNull();
    expect(correctionCrossing('2011-01-01', '2013-12-15')).toBe('under_13');
  });

  it('is nothing for a date that crosses no line, or an older one', () => {
    expect(correctionCrossing('2001-01-01', '1999-01-01')).toBeNull();
    expect(correctionCrossing('2011-01-01', '2012-01-01')).toBeNull();
    expect(correctionCrossing('2014-01-01', '2001-01-01')).toBeNull();
    expect(correctionCrossing('2014-01-01', '2014-06-01')).toBeNull();
  });

  it('is nothing without both dates', () => {
    expect(correctionCrossing(null, '2014-06-01')).toBeNull();
    expect(correctionCrossing('2001-01-01', null)).toBeNull();
    expect(correctionCrossing(undefined, undefined)).toBeNull();
  });
});

describe('correctionWarning', () => {
  const flag =
    'Every admin and Child Safety Officer is sent a safeguarding red flag: a child giving an older age must be handled with care.';

  it.each<[Parameters<typeof correctionWarning>[0], boolean, string]>([
    ['under_18', true, 'Saving locks their app until a verified parent or guardian is linked.'],
    ['under_18', false, 'Approve them only as an athlete under 18, locked until a verified parent or guardian is linked.'],
    ['under_13', true, 'Saving locks their app until they turn 13, whoever is linked to them.'],
    ['under_13', false, 'FirstPass HQ is for members aged 13 and over: decline their request.'],
  ])('%s, approved %s: says what saving does', (crossing, approved, what) => {
    expect(correctionWarning(crossing, '2001-01-01', approved)).toBe(
      `They told the club they were born on 01/01/2001. ${what} ${flag}`,
    );
  });
});

describe('correctionLine', () => {
  const c: DobCorrection = {
    claimed_date_of_birth: '2001-01-01',
    date_of_birth: '2014-06-01',
    crossed: 'under_13',
    corrected_by_name: 'Alex Admin',
    corrected_at: '2026-12-14T03:00:00Z',
    needs_verifying: true,
  };

  it('says who, what, when and what they had said', () => {
    expect(correctionLine(c)).toBe(
      'Alex Admin corrected their date of birth to 01/06/2014 (under 13) on 14/12/2026. They had said 01/01/2001.',
    );
  });

  it('names a former admin as an admin, and under 18', () => {
    expect(correctionLine({ ...c, corrected_by_name: null, crossed: 'under_18' })).toBe(
      'An admin corrected their date of birth to 01/06/2014 (under 18) on 14/12/2026. They had said 01/01/2001.',
    );
  });
});

describe('needsVerifyingAgain', () => {
  const c = { needs_verifying: true } as DobCorrection;

  it('is true while any correction still needs verifying', () => {
    expect(needsVerifyingAgain([c])).toBe(true);
    expect(needsVerifyingAgain([{ ...c, needs_verifying: false }, c])).toBe(true);
  });

  it('is false with none, or all verified since', () => {
    expect(needsVerifyingAgain([])).toBe(false);
    expect(needsVerifyingAgain([{ ...c, needs_verifying: false }])).toBe(false);
  });

  it('warns to verify again before a parent’s account', () => {
    expect(parentAccountWarning).toMatch(/verify again who uses it/);
  });
});

describe('lockMessage', () => {
  it('tells a member under 13 they wait for their 13th birthday', () => {
    expect(lockMessage('under_13')).toMatch(/so the app stays locked until you turn 13\. Your parent or guardian/);
  });

  it('tells a corrected member their club checked their date', () => {
    expect(lockMessage('date_of_birth_corrected')).toBe(
      'Your club has checked your date of birth and you’re under 18, so the app stays locked until a parent or guardian is linked to you.',
    );
  });

  it('tells anyone else they wait for a parent', () => {
    const plain = 'You’re under 18, so the app stays locked until a parent or guardian is linked to you.';
    expect(lockMessage('no_guardian')).toBe(plain);
    expect(lockMessage(null)).toBe(plain);
  });
});
