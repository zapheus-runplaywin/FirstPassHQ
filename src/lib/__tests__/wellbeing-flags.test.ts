import { act, renderHook, waitFor } from '@testing-library/react-native';

import { supabase } from '@/lib/supabase';
import {
  ADULT_FLAG_ROLES,
  NEVER_UNDER_18,
  includeUnder18Adds,
  toggleFlagRole,
  under18Roles,
  type AdultFlagRole,
  type WellbeingFlagRoutes,
  adultFlagsGoTo,
  DEFAULT_FLAG_ROUTES,
  groupWellbeingFlags,
  physiosGetFlags,
  readFlagRoutes,
  under18FlagsGoTo,
  REPEAT_FLAGS,
  useWellbeingFlagAlerts,
  WELLBEING_FLAG_DAYS,
  type WellbeingFlag,
} from '@/lib/wellbeing-flags';

jest.mock('expo-router', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    useFocusEffect(effect: () => void) {
      React.useEffect(effect, [effect]);
    },
  };
});

const rpc = jest.mocked(supabase.rpc);
const answers = (data: unknown) => {
  rpc.mockReset();
  rpc.mockResolvedValue({ data, error: null } as never);
};

const flag = (extra: Partial<WellbeingFlag>): WellbeingFlag => ({
  athlete_id: 'a1',
  athlete_name: 'Sample Athlete',
  day: '2026-10-18',
  lowest_score: 2,
  flags_in_7_days: 1,
  ...extra,
});

describe('wellbeing flags', () => {
  it('puts the officer on notice at 3 flags in 7 days, over 14 days of flags', () => {
    expect(REPEAT_FLAGS).toBe(3);
    expect(WELLBEING_FLAG_DAYS).toBe(14);
  });

  it('is empty with no flags', () => {
    expect(groupWellbeingFlags([])).toEqual([]);
  });

  it('groups each athlete’s days, newest first, with the lowest score', () => {
    const [athlete] = groupWellbeingFlags([
      flag({ day: '2026-10-14', lowest_score: 1, flags_in_7_days: 2 }),
      flag({ day: '2026-10-17', lowest_score: 2, flags_in_7_days: 2 }),
    ]);
    expect(athlete).toEqual({
      id: 'a1',
      name: 'Sample Athlete',
      days: [
        { day: '2026-10-17', lowestScore: 2 },
        { day: '2026-10-14', lowestScore: 1 },
      ],
      inLast7Days: 2,
      repeated: false,
    });
  });

  it('marks an athlete flagged on 3 or more days in 7, and only them', () => {
    const grouped = groupWellbeingFlags([
      flag({ athlete_id: 'two', athlete_name: 'Two', flags_in_7_days: 2 }),
      flag({ athlete_id: 'three', athlete_name: 'Three', flags_in_7_days: 3 }),
      flag({ athlete_id: 'four', athlete_name: 'Four', flags_in_7_days: 4 }),
    ]);
    expect(Object.fromEntries(grouped.map((a) => [a.id, a.repeated]))).toEqual({
      two: false,
      three: true,
      four: true,
    });
  });

  it('lists repeated flags first, then the most recently flagged, then by name', () => {
    const grouped = groupWellbeingFlags([
      flag({ athlete_id: 'old', athlete_name: 'Avery', day: '2026-10-10', flags_in_7_days: 0 }),
      flag({ athlete_id: 'new-b', athlete_name: 'Blake', day: '2026-10-18' }),
      flag({ athlete_id: 'new-a', athlete_name: 'Alex', day: '2026-10-18' }),
      flag({ athlete_id: 'repeat', athlete_name: 'Zed', day: '2026-10-12', flags_in_7_days: 3 }),
    ]);
    expect(grouped.map((a) => a.id)).toEqual(['repeat', 'new-a', 'new-b', 'old']);
  });
});

describe('useWellbeingFlagAlerts', () => {
  it('asks the database, and reports the officer and how many were flagged 3 times', async () => {
    answers(2);
    const { result } = await renderHook(() => useWellbeingFlagAlerts(true));
    await waitFor(() => expect(result.current).toEqual({ getsFlags: true, repeated: 2 }));
    expect(rpc).toHaveBeenCalledWith('wellbeing_flag_alerts');
  });

  it('reports the officer with nobody flagged 3 times', async () => {
    answers(0);
    const { result } = await renderHook(() => useWellbeingFlagAlerts(true));
    await waitFor(() => expect(result.current).toEqual({ getsFlags: true, repeated: 0 }));
  });

  it('treats a null answer as not the officer', async () => {
    answers(null);
    const { result } = await renderHook(() => useWellbeingFlagAlerts(true));
    await waitFor(() => expect(rpc).toHaveBeenCalled());
    expect(result.current).toEqual({ getsFlags: false, repeated: 0 });
  });

  it('treats anything but a number as not the officer', async () => {
    answers('2');
    const { result } = await renderHook(() => useWellbeingFlagAlerts(true));
    await waitFor(() => expect(rpc).toHaveBeenCalled());
    await act(async () => {});
    expect(result.current).toEqual({ getsFlags: false, repeated: 0 });
  });

  it('never asks, and reports nothing, when not enabled', async () => {
    answers(2);
    const { result } = await renderHook(() => useWellbeingFlagAlerts(false));
    expect(rpc).not.toHaveBeenCalled();
    expect(result.current).toEqual({ getsFlags: false, repeated: 0 });
  });

  it('stops reporting when turned off after an answer', async () => {
    answers(3);
    const { result, rerender } = await renderHook(({ on }: { on: boolean }) => useWellbeingFlagAlerts(on), {
      initialProps: { on: true },
    });
    await waitFor(() => expect(result.current.repeated).toBe(3));
    await rerender({ on: false });
    expect(result.current).toEqual({ getsFlags: false, repeated: 0 });
  });

  it('asks once it is turned on', async () => {
    answers(1);
    const { result, rerender } = await renderHook(({ on }: { on: boolean }) => useWellbeingFlagAlerts(on), {
      initialProps: { on: false },
    });
    expect(rpc).not.toHaveBeenCalled();
    await rerender({ on: true });
    await waitFor(() => expect(result.current).toEqual({ getsFlags: true, repeated: 1 }));
  });
});

describe('where the club sends wellbeing flags (Matt, 8 December 2026)', () => {
  const routes = (
    adultRoles: AdultFlagRole[],
    includeUnder18 = false,
    committeeMember: string | null = null,
  ): WellbeingFlagRoutes => ({ adultRoles, includeUnder18, committeeMember });

  it('reads the database answer, roles in the screen’s order', () => {
    expect(
      readFlagRoutes({
        adult_roles: ['admins', 'cso', 'committee_member'],
        committee_member: 'u-74',
        include_under_18: true,
        adults: 'cso',
      }),
    ).toEqual(routes(['cso', 'committee_member', 'admins'], true, 'u-74'));
  });

  it('reads an older database answer with the three choices', () => {
    expect(readFlagRoutes({ adults: 'cso_and_physios', include_under_18: true })).toEqual(
      routes(['physios', 'cso'], true),
    );
    expect(readFlagRoutes({ adults: 'cso', include_under_18: false })).toEqual(routes(['cso']));
  });

  it('falls back to the defaults: adults to their physios, under 18s not included', () => {
    expect(DEFAULT_FLAG_ROUTES).toEqual(routes(['physios']));
    expect(readFlagRoutes(null)).toEqual(DEFAULT_FLAG_ROUTES);
    expect(readFlagRoutes({ adults: 'coaches', include_under_18: 'yes' })).toEqual(DEFAULT_FLAG_ROUTES);
    expect(readFlagRoutes({ adult_roles: ['teammates'] })).toEqual(DEFAULT_FLAG_ROUTES);
  });

  it('forgets a committee member when that role isn’t chosen', () => {
    expect(readFlagRoutes({ adult_roles: ['cso'], committee_member: 'u-74' }).committeeMember).toBeNull();
  });

  it('offers the seven roles Matt listed, with physios and the officer first', () => {
    expect(ADULT_FLAG_ROLES.map((r) => r.value)).toEqual([
      'physios',
      'cso',
      'head_coach',
      'manager',
      'complaints_manager',
      'committee_member',
      'admins',
    ]);
  });

  it('switches roles on and off, keeping at least one', () => {
    expect(toggleFlagRole(routes(['physios']), 'admins')).toEqual(routes(['physios', 'admins']));
    expect(toggleFlagRole(routes(['admins']), 'head_coach')).toEqual(routes(['head_coach', 'admins']));
    expect(toggleFlagRole(routes(['physios', 'cso']), 'physios')).toEqual(routes(['cso']));
    expect(toggleFlagRole(routes(['cso']), 'cso')).toBeNull();
  });

  it('switching the committee member off forgets who was named', () => {
    expect(toggleFlagRole(routes(['cso', 'committee_member'], false, 'u-74'), 'committee_member')).toEqual(
      routes(['cso']),
    );
    expect(toggleFlagRole(routes(['cso', 'committee_member'], false, 'u-74'), 'admins')).toEqual(
      routes(['cso', 'committee_member', 'admins'], false, 'u-74'),
    );
  });

  it('physios get flags only when chosen', () => {
    expect(physiosGetFlags(routes(['physios']))).toBe(true);
    expect(physiosGetFlags(routes(['cso', 'physios']))).toBe(true);
    expect(physiosGetFlags(routes(['cso', 'head_coach']))).toBe(false);
  });

  it('says who gets adults’ flags, with the officer when nobody chosen can act', () => {
    expect(adultFlagsGoTo(routes(['physios']))).toBe(
      'Their physios. Their physios are the physios in their squads and teams, and the Head Physio. If none of them can act for an athlete, the Child Safety Officer.',
    );
    expect(adultFlagsGoTo(routes(['cso']))).toBe('The Child Safety Officer.');
    expect(adultFlagsGoTo(routes(['cso', 'head_coach', 'manager']))).toBe(
      'The Child Safety Officer, their team’s head coach and their team’s manager.',
    );
    expect(adultFlagsGoTo(routes(['complaints_manager', 'committee_member', 'admins']), 'Uma Committee')).toBe(
      'The Complaints Manager, Uma Committee and admins with a check. If none of them can act for an athlete, the Child Safety Officer.',
    );
    expect(adultFlagsGoTo(routes(['committee_member']))).toMatch(/^A committee member\./);
  });

  it('never sends a child’s flags to the team manager or the named committee member', () => {
    expect(NEVER_UNDER_18).toEqual(['manager', 'committee_member']);
    expect(under18Roles(routes(['physios', 'cso', 'head_coach', 'manager', 'complaints_manager', 'committee_member', 'admins']))).toEqual([
      'physios',
      'head_coach',
      'complaints_manager',
      'admins',
    ]);
    expect(includeUnder18Adds(routes(['cso', 'manager', 'committee_member']))).toBe(false);
    expect(includeUnder18Adds(routes(['manager', 'head_coach']))).toBe(true);
  });

  it('always sends under 18s’ flags to the officer, and to the chosen roles only when ticked', () => {
    expect(under18FlagsGoTo(routes(['physios']))).toBe('The Child Safety Officer.');
    expect(under18FlagsGoTo(routes(['physios'], true))).toBe('The Child Safety Officer and their physios.');
    expect(under18FlagsGoTo(routes(['physios', 'head_coach', 'manager'], true))).toBe(
      'The Child Safety Officer, their physios and their team’s head coach.',
    );
    // With adults' flags to the officer, ticking adds nobody.
    expect(under18FlagsGoTo(routes(['cso'], true))).toBe('The Child Safety Officer.');
  });
});
