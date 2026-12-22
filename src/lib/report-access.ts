import { useAuth } from '@/lib/auth';
import { hasRole } from '@/lib/roles';
import { canWorkWithChildren } from '@/lib/safety';

/**
 * Whether the member reads the governance reports: admins, and committee
 * members screened to work with children (a current check, a volunteer
 * exemption or an application in force), not stood down. Same rule as
 * `public.can_read_reports` in the database. The reports name children, so a
 * committee member exempted with a reason, or still in the committee checks
 * grace period without a check, reads none.
 */
export function useCanReadReports() {
  const { profile, isAdmin, exemption, wwccApplication } = useAuth();
  if (isAdmin) return true;
  // canWorkWithChildren also needs the member approved and not stood down.
  return (
    hasRole(profile, 'committee') &&
    canWorkWithChildren(profile, !!exemption?.valid || !!wwccApplication?.valid)
  );
}

/**
 * Whether the member keeps the club's Working With Children Check records:
 * admins, and a WWC Registration Officer who can act in the post (any adult
 * member with a current check, Matt, 7 December 2026). Same rule as
 * `public.can_keep_wwcc_records` in the database. They read the checks
 * report and record, check and register cards; notices and stand-downs stay
 * with admins.
 */
export function useKeepsWwccRecords() {
  const { isAdmin, safeguardingPosts } = useAuth();
  return isAdmin || safeguardingPosts.includes('wwc_registration_officer');
}

/**
 * For a WWC Registration Officer who isn't an admin, reading the checks report:
 * a person's row opens their card steps (record, check, register), never their
 * member page. Rows that aren't a person's page don't open.
 */
export function toCardSteps(
  to: unknown,
): { pathname: '/admin/wwcc-check'; params: { id: string } } | null {
  // Stryker disable next-line ConditionalExpression: a string, number or true has no pathname, so the next line refuses it anyway
  if (!to || typeof to !== 'object') return null;
  const link = to as { pathname?: unknown; params?: { id?: unknown } };
  if (link.pathname !== '/admin/[id]' || typeof link.params?.id !== 'string') return null;
  return { pathname: '/admin/wwcc-check', params: { id: link.params.id } };
}
