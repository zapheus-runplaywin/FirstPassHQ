import {
  attendanceCountLabel,
  filledFromAbsences,
  marksToSave,
  unmarkedCount,
  percent,
  presentLabel,
  withReportedAbsences,
} from '@/lib/attendance';

// The modules load auth and club context, which need native storage.
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));

describe('presentLabel', () => {
  it('counts who was present', () => {
    expect(presentLabel(12, 15)).toBe('12 of 15 present');
    expect(presentLabel(0, 0)).toBe('0 of 0 present');
  });
});

describe('percent', () => {
  it('rounds to a whole percent', () => {
    expect(percent(12, 15)).toBe('80%');
    expect(percent(1, 3)).toBe('33%');
    expect(percent(2, 3)).toBe('67%');
    expect(percent(0, 5)).toBe('0%');
    expect(percent(5, 5)).toBe('100%');
  });

  it('is blank with nothing to count', () => {
    expect(percent(0, 0)).toBe('');
  });
});

describe('marksToSave', () => {
  it('keeps only athletes who were marked', () => {
    expect(
      marksToSave([
        { profile_id: 'a', full_name: 'A', present: true },
        { profile_id: 'b', full_name: 'B', present: null },
        { profile_id: 'c', full_name: 'C', present: false },
      ]),
    ).toEqual([
      { profile_id: 'a', present: true },
      { profile_id: 'c', present: false },
    ]);
  });

  it('is empty when nobody was marked', () => {
    expect(marksToSave([{ profile_id: 'a', full_name: null, present: null }])).toEqual([]);
  });

  it('never sends the mark of the person taking it (ACC-19)', () => {
    const register = [
      { profile_id: 'me', full_name: 'Me', present: true },
      { profile_id: 'b', full_name: 'B', present: false },
    ];
    expect(marksToSave(register, 'me')).toEqual([{ profile_id: 'b', present: false }]);
    expect(marksToSave(register, null)).toHaveLength(2);
  });
});

describe('unmarkedCount', () => {
  const register = [
    { profile_id: 'me', full_name: 'Me', present: null },
    { profile_id: 'b', full_name: 'B', present: null },
    { profile_id: 'c', full_name: 'C', present: true },
  ];

  it('counts everyone not marked yet', () => {
    expect(unmarkedCount(register)).toBe(2);
  });

  it('leaves out the person taking it, whom someone else marks', () => {
    expect(unmarkedCount(register, 'me')).toBe(1);
    expect(unmarkedCount(register.slice(0, 1), 'me')).toBe(0);
  });
});

describe('reported absences in a new register', () => {
  const register = [
    { profile_id: 'a1', full_name: 'Alice', present: null },
    { profile_id: 'a2', full_name: 'Bea', present: null },
    { profile_id: 'a3', full_name: 'Cal', present: true },
    { profile_id: 'a4', full_name: 'Dee', present: false },
  ];

  it('marks an unmarked athlete who was reported away as Absent', () => {
    expect(withReportedAbsences(register, ['a2']).map((m) => m.present)).toEqual([
      null,
      false,
      true,
      false,
    ]);
    expect(filledFromAbsences(register, ['a2'])).toEqual(['a2']);
  });

  it('never changes a mark made by hand', () => {
    expect(withReportedAbsences(register, ['a3', 'a4']).map((m) => m.present)).toEqual([
      null,
      null,
      true,
      false,
    ]);
    expect(filledFromAbsences(register, ['a3', 'a4'])).toEqual([]);
  });

  it('leaves the register alone with nobody away, or only people outside it', () => {
    expect(withReportedAbsences(register, [])).toEqual(register);
    expect(withReportedAbsences(register, ['someone-else'])).toEqual(register);
    expect(filledFromAbsences(register, ['someone-else'])).toEqual([]);
  });

  it('does not change the register it was given', () => {
    const before = JSON.stringify(register);
    withReportedAbsences(register, ['a1', 'a2']);
    expect(JSON.stringify(register)).toBe(before);
  });
});

describe('the attendance count on a card', () => {
  it('counts the sessions the athlete was at', () => {
    expect(attendanceCountLabel([{ present: true }, { present: true }, { present: false }])).toBe(
      'At 2 of 3 sessions in 4 weeks',
    );
    expect(attendanceCountLabel([{ present: false }])).toBe('At 0 of 1 session in 4 weeks');
  });

  it('says nothing with no sessions to count, so the card says what it opens', () => {
    expect(attendanceCountLabel([])).toBeNull();
    expect(attendanceCountLabel(null)).toBeNull();
    expect(attendanceCountLabel(undefined)).toBeNull();
  });
});
