/**
 * The filters on the admin's Members list (src/lib/member-filters.ts, UI-11):
 * each filter keeps the members it is about and drops the nearest member it
 * isn't; chips in one group widen the list, groups together narrow it.
 */
import {
  filterCount,
  filtersSummary,
  memberMatchesFilters,
  NO_FILTERS,
  NO_GROUP,
  roleFilterOptions,
  toggleFilter,
  type MemberFilterContext,
  type MemberFilters,
} from '@/lib/member-filters';
import type { Profile } from '@/lib/types';

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 9, 18, 12));
});
afterEach(() => {
  jest.useRealTimers();
});

function profile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'p1',
    email: 'sam@example.com',
    full_name: 'Sam Sample',
    preferred_name: null,
    title: null,
    head_physio: false,
    playhq_email: null,
    role: 'athlete',
    extra_roles: [],
    status: 'approved',
    requested_role: null,
    requested_team_id: null,
    join_requested_at: null,
    under_17: false,
    date_of_birth: '1990-01-01',
    declared_date_of_birth: null,
    guardian_email: null,
    wwcc_number: null,
    wwcc_expires_on: null,
    wwcc_exempt_reason: null,
    wwcc_exempted_by: null,
    wwcc_exempted_at: null,
    rejection_reason: null,
    verified_at: null,
    stood_down_at: null,
    ...overrides,
  };
}

const plain: MemberFilterContext = { groupIds: [], needsChecking: false };
const only = (filters: Partial<MemberFilters>): MemberFilters => ({ ...NO_FILTERS, ...filters });

describe('memberMatchesFilters', () => {
  it('keeps everyone with no filters on', () => {
    expect(memberMatchesFilters(profile(), NO_FILTERS, plain)).toBe(true);
    expect(filterCount(NO_FILTERS)).toBe(0);
  });

  it('filters by any role a member holds, including extra roles', () => {
    const coaches = only({ roles: ['coach'] });
    expect(memberMatchesFilters(profile({ role: 'coach' }), coaches, plain)).toBe(true);
    expect(memberMatchesFilters(profile({ role: 'committee', extra_roles: ['coach'] }), coaches, plain)).toBe(true);
    expect(memberMatchesFilters(profile({ role: 'manager' }), coaches, plain)).toBe(false);
    // Two roles chosen: either will do.
    expect(memberMatchesFilters(profile({ role: 'manager' }), only({ roles: ['coach', 'manager'] }), plain)).toBe(true);
  });

  it('filters by current squad or team, or by being in none', () => {
    const openA = only({ groups: ['team-a'] });
    expect(memberMatchesFilters(profile(), openA, { ...plain, groupIds: ['squad-1', 'team-a'] })).toBe(true);
    expect(memberMatchesFilters(profile(), openA, { ...plain, groupIds: ['team-b'] })).toBe(false);
    const none = only({ groups: [NO_GROUP] });
    expect(memberMatchesFilters(profile(), none, plain)).toBe(true);
    expect(memberMatchesFilters(profile(), none, { ...plain, groupIds: ['team-b'] })).toBe(false);
    expect(
      memberMatchesFilters(profile(), only({ groups: ['team-a', NO_GROUP] }), plain),
    ).toBe(true);
  });

  it('filters by age, counting someone marked under 18 with no date of birth as a child', () => {
    const under18 = only({ age: ['under-18'] });
    const adults = only({ age: ['adult'] });
    const child = profile({ date_of_birth: '2012-02-02' });
    const turned18Yesterday = profile({ date_of_birth: '2008-10-17' });
    expect(memberMatchesFilters(child, under18, plain)).toBe(true);
    expect(memberMatchesFilters(child, adults, plain)).toBe(false);
    expect(memberMatchesFilters(turned18Yesterday, under18, plain)).toBe(false);
    expect(memberMatchesFilters(turned18Yesterday, adults, plain)).toBe(true);
    expect(memberMatchesFilters(profile({ date_of_birth: null, under_17: true }), under18, plain)).toBe(true);
    expect(memberMatchesFilters(profile({ date_of_birth: null }), adults, plain)).toBe(true);
  });

  it('filters by Needs checking, as the list above it does', () => {
    const filters = only({ status: ['needs-checking'] });
    expect(memberMatchesFilters(profile(), filters, { ...plain, needsChecking: true })).toBe(true);
    expect(memberMatchesFilters(profile(), filters, plain)).toBe(false);
  });

  it('filters by a check expiring soon or expired or missing, only for those who need one', () => {
    const expiring = only({ status: ['check-expiring'] });
    const missing = only({ status: ['check-missing'] });
    const soon = profile({ role: 'coach', wwcc_number: '1A', wwcc_expires_on: '2026-11-30' });
    const expired = profile({ role: 'coach', wwcc_number: '1A', wwcc_expires_on: '2026-10-01' });
    const current = profile({ role: 'coach', wwcc_number: '1A', wwcc_expires_on: '2029-01-01' });
    expect(memberMatchesFilters(soon, expiring, plain)).toBe(true);
    expect(memberMatchesFilters(current, expiring, plain)).toBe(false);
    expect(memberMatchesFilters(expired, missing, plain)).toBe(true);
    expect(memberMatchesFilters(profile({ role: 'coach' }), missing, plain)).toBe(true);
    expect(memberMatchesFilters(soon, missing, plain)).toBe(false);
    // An adult athlete needs no check, so has none missing.
    expect(memberMatchesFilters(profile(), missing, plain)).toBe(false);
  });

  it('filters by members who won’t use the app', () => {
    const filters = only({ status: ['no-app'] });
    expect(memberMatchesFilters(profile({ no_sign_in: true }), filters, plain)).toBe(true);
    expect(memberMatchesFilters(profile(), filters, plain)).toBe(false);
  });

  it('keeps only members who match every group of filters used', () => {
    const filters = only({ roles: ['athlete'], age: ['under-18'], groups: ['team-a'] });
    const child = profile({ date_of_birth: '2012-02-02' });
    expect(memberMatchesFilters(child, filters, { ...plain, groupIds: ['team-a'] })).toBe(true);
    expect(memberMatchesFilters(child, filters, { ...plain, groupIds: ['team-b'] })).toBe(false);
    expect(memberMatchesFilters(profile(), filters, { ...plain, groupIds: ['team-a'] })).toBe(false);
  });
});

describe('toggleFilter, filterCount and filtersSummary', () => {
  it('turns a chip on and off again, counting what is on', () => {
    const on = toggleFilter(toggleFilter(NO_FILTERS, 'roles', 'coach'), 'age', 'under-18');
    expect(on).toEqual({ ...NO_FILTERS, roles: ['coach'], age: ['under-18'] });
    expect(filterCount(on)).toBe(2);
    expect(toggleFilter(on, 'roles', 'coach').roles).toEqual([]);
    // The filters it started from are left as they were.
    expect(NO_FILTERS.roles).toEqual([]);
  });

  it('says which filters are on, or what they can do when none are', () => {
    const groupName = (id: string) => (id === NO_GROUP ? 'No squad or team' : 'Open A');
    expect(filtersSummary(NO_FILTERS, groupName)).toBe(
      'None. By role, squad or team, age or checks',
    );
    expect(
      filtersSummary(
        only({ roles: ['athlete'], groups: ['team-a'], age: ['under-18'], status: ['needs-checking'] }),
        groupName,
      ),
    ).toBe('Athletes · Open A · Under 18 · Needs checking');
  });
});

describe('roleFilterOptions', () => {
  it('offers only the roles members hold, in the app’s order', () => {
    expect(
      roleFilterOptions([
        profile({ role: 'committee' }),
        profile({ role: 'athlete', extra_roles: ['coach'] }),
      ]).map((o) => o.label),
    ).toEqual(['Coaches', 'Athletes', 'Committee']);
  });
});
