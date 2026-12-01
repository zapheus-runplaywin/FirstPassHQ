import { isMinor } from '@/lib/age';
import type { AppRole } from '@/lib/types';

type HasRoles = { role: AppRole; extra_roles?: AppRole[] | null };

/** Every role a member holds, their main role first. */
export function rolesOf(member: HasRoles): AppRole[] {
  return [...new Set([member.role, ...(member.extra_roles ?? [])])];
}

/** Whether a member holds any of these roles. */
export function hasRole(member: HasRoles | null | undefined, ...roles: AppRole[]) {
  return !!member && rolesOf(member).some((r) => roles.includes(r));
}

/**
 * Why a set of roles can't go together, or null when they can. Same rules as
 * `public.role_combination_problem` in the database.
 */
export function roleCombinationProblem(
  roles: AppRole[],
  dateOfBirth: string | null | undefined,
  under18: boolean,
  /** The club lets an admin also be an athlete (Club options, off by default). */
  adminsCanBeAthletes = false,
): string | null {
  roles = [...new Set(roles)];
  const has = (r: AppRole) => roles.includes(r);
  if (has('guest') && roles.length > 1) return 'Guests can’t have another role.';
  if (has('volunteer') && roles.length > 1) return 'Temporary helpers can’t have another role.';
  if (has('admin') && has('athlete') && !adminsCanBeAthletes) {
    return 'Admins can’t also be athletes. Club options can allow it.';
  }
  if (has('athlete') && has('manager')) return 'Athletes can’t also be managers.';
  if (has('athlete') && has('physio')) return 'Athletes can’t also be physios.';
  if (
    has('athlete') &&
    isMinor(dateOfBirth ?? null, under18) &&
    roles.some((r) => r !== 'athlete' && r !== 'coach')
  ) {
    return 'Athletes under 18 can only also be a coach.';
  }
  if (has('guardian') && isMinor(dateOfBirth ?? null, under18)) {
    return 'Parents and guardians must be 18 or over.';
  }
  return null;
}

/** Roles that are held alone: ticking one replaces every other role, and ticking another replaces it. */
const SOLE_ROLES: AppRole[] = ['guest', 'volunteer'];

/**
 * The roles a member holds after an admin ticks or unticks one, main role
 * first. Ticking adds the role and keeps the main role, so a committee member
 * who starts coaching stays on the committee. Unticking the main role makes
 * the next one main. The last role can't be unticked: a member always holds
 * one. Guests and temporary helpers hold their role alone.
 */
export function toggleHeldRole(roles: AppRole[], role: AppRole): AppRole[] {
  const held = [...new Set(roles)];
  if (held.includes(role)) return held.length > 1 ? held.filter((r) => r !== role) : held;
  if (SOLE_ROLES.includes(role)) return [role];
  if (held.length > 0 && held.every((r) => SOLE_ROLES.includes(r))) return [role];
  return [...held, role];
}

/** The same roles with `role` as the main one, the others in the order they were. */
export function withMainRole(roles: AppRole[], role: AppRole): AppRole[] {
  const held = [...new Set(roles)];
  return held.includes(role) ? [role, ...held.filter((r) => r !== role)] : held;
}
