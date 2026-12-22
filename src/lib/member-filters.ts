import { isMinor } from '@/lib/age';
import { pluralRoleLabels } from '@/lib/labels';
import { hasRole, rolesOf } from '@/lib/roles';
import { needsWwcc, volunteerTimeOff, wwccStatus } from '@/lib/safety';
import type { AppRole, Profile } from '@/lib/types';

/**
 * Filters on the admin's Members list (src/app/admin/index.tsx), folded away
 * under Filters so the screen stays short (UI-3, UI-11). Within a group any
 * chosen chip matches; across groups a member must match every group used.
 */

/** Stands for "in no current squad or team" among the chosen groups. */
export const NO_GROUP = 'none';

export const ageFilters = ['under-18', 'adult'] as const;
export type AgeFilter = (typeof ageFilters)[number];

export const statusFilters = ['needs-checking', 'check-expiring', 'check-missing', 'no-app'] as const;
export type StatusFilter = (typeof statusFilters)[number];

export type MemberFilters = {
  roles: AppRole[];
  /** Current squad or team ids, or NO_GROUP. */
  groups: string[];
  age: AgeFilter[];
  status: StatusFilter[];
};

export const NO_FILTERS: MemberFilters = { roles: [], groups: [], age: [], status: [] };

export const ageFilterLabels: Record<AgeFilter, string> = {
  'under-18': 'Under 18',
  adult: '18 and over',
};

export const statusFilterLabels: Record<StatusFilter, string> = {
  'needs-checking': 'Needs checking',
  'check-expiring': 'Check expires soon',
  'check-missing': 'Check expired or missing',
  'no-app': 'Won’t use the app',
};

/** What else decides whether a member matches, from the list's own data. */
export type MemberFilterContext = {
  /** Ids of the current squads and teams they're in, in any role. */
  groupIds: string[];
  /** They're listed under Needs checking. */
  needsChecking: boolean;
  /** They hold a safeguarding post, so need a check whatever their role (SG-1). */
  holdsPost?: boolean;
};

/** How many filters are chosen. */
export function filterCount(filters: MemberFilters) {
  return filters.roles.length + filters.groups.length + filters.age.length + filters.status.length;
}

/** Turns a chip on or off. */
export function toggleFilter<K extends keyof MemberFilters>(
  filters: MemberFilters,
  key: K,
  value: MemberFilters[K][number],
): MemberFilters {
  const list = filters[key] as string[];
  const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  return { ...filters, [key]: next };
}

/** A member who helps with children and whose check is the one asked about. */
function checkIs(member: Profile, kinds: string[], holdsPost?: boolean) {
  if (!needsWwcc(member, holdsPost) || volunteerTimeOff(member)) return false;
  return kinds.includes(wwccStatus(member).kind);
}

function matchesStatus(member: Profile, status: StatusFilter, context: MemberFilterContext) {
  switch (status) {
    case 'needs-checking':
      return context.needsChecking;
    case 'check-expiring':
      return checkIs(member, ['expiring'], context.holdsPost);
    case 'check-missing':
      return checkIs(member, ['expired', 'missing'], context.holdsPost);
    case 'no-app':
      return !!member.no_sign_in;
  }
}

/** Whether a member is one the chosen filters keep. */
export function memberMatchesFilters(
  member: Profile,
  filters: MemberFilters,
  context: MemberFilterContext,
): boolean {
  if (filters.roles.length > 0 && !hasRole(member, ...filters.roles)) return false;
  if (filters.groups.length > 0) {
    const inGroup = filters.groups.some((g) =>
      g === NO_GROUP ? context.groupIds.length === 0 : context.groupIds.includes(g),
    );
    if (!inGroup) return false;
  }
  if (filters.age.length > 0) {
    // Same as the rest of the app: no date of birth means an adult, unless marked under 18.
    const child = isMinor(member.date_of_birth, member.under_17);
    if (!filters.age.includes(child ? 'under-18' : 'adult')) return false;
  }
  if (filters.status.length > 0 && !filters.status.some((s) => matchesStatus(member, s, context))) {
    return false;
  }
  return true;
}

/** The roles members of the list hold, in the app's usual order. */
export function roleFilterOptions(members: Profile[]) {
  const held = new Set(members.flatMap((m) => rolesOf(m)));
  return (Object.keys(pluralRoleLabels) as AppRole[])
    .filter((r) => held.has(r))
    .map((r) => ({ value: r, label: pluralRoleLabels[r] }));
}

/** One line saying which filters are on, for the closed Filters fold. */
export function filtersSummary(filters: MemberFilters, groupName: (id: string) => string) {
  const parts = [
    ...filters.roles.map((r) => pluralRoleLabels[r]),
    ...filters.groups.map(groupName),
    ...filters.age.map((a) => ageFilterLabels[a]),
    ...filters.status.map((s) => statusFilterLabels[s]),
  ];
  return parts.length > 0 ? parts.join(' · ') : 'None. By role, squad or team, age or checks';
}
