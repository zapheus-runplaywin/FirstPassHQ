/**
 * A date of birth an admin corrects to show a member is younger than they
 * said (Matt, 14 December 2026): "A child pretending to be older than 13 is a
 * big red flag and must be acted upon with caution". The database keeps each
 * correction, locks the member and sends admins and Child Safety Officers a
 * red flag (`public.admin_set_member_details`,
 * supabase/migrations/20261214400000_date_of_birth_corrections.sql); these
 * are the words the app shows around it. The database has the final say.
 */
import { formatDate, isMinor, isUnder13 } from "@/lib/age";

/** The line a correction crosses: from 13 or over to under 13, or from 18 or over to under 18. */
export type Crossing = "under_13" | "under_18";

/** One correction, as `public.admin_date_of_birth_corrections` lists it, newest first. */
export type DobCorrection = {
  claimed_date_of_birth: string;
  date_of_birth: string;
  crossed: Crossing;
  corrected_by_name: string | null;
  corrected_at: string;
  needs_verifying: boolean;
};

/** Why a locked member is locked, as `public.my_lock_reason` says. */
export type LockReason = "under_13" | "date_of_birth_corrected" | "no_guardian";

/**
 * Whether a new date makes someone younger than the date they gave or had,
 * across 13 or 18. The same rule as the database's.
 */
export function correctionCrossing(
  claimed: string | null | undefined,
  next: string | null | undefined,
): Crossing | null {
  if (!claimed || !next) return null;
  if (isUnder13(next) && !isUnder13(claimed)) return "under_13";
  if (isMinor(next, false) && !isMinor(claimed, false)) return "under_18";
  return null;
}

/**
 * What the admin is told before saving a date that crosses a line, so they
 * know it locks the member and is flagged.
 */
export function correctionWarning(
  crossing: Crossing,
  claimed: string,
  approved: boolean,
): string {
  const said = `They told the club they were born on ${formatDate(claimed)}.`;
  const what =
    crossing === "under_13"
      ? approved
        ? "Saving locks their app until they turn 13, whoever is linked to them."
        : "FirstPass HQ is for members aged 13 and over: decline their request."
      : approved
        ? "Saving locks their app until a verified parent or guardian is linked."
        : "Approve them only as an athlete under 18, locked until a verified parent or guardian is linked.";
  return (
    `${said} ${what} Every admin and Child Safety Officer is sent a safeguarding red flag: a ` +
    "child giving an older age must be handled with care."
  );
}

/** One line on the member page for a correction kept. */
export function correctionLine(c: DobCorrection): string {
  const by = c.corrected_by_name ?? "An admin";
  const line = c.crossed === "under_13" ? "under 13" : "under 18";
  return (
    `${by} corrected their date of birth to ${formatDate(c.date_of_birth)} (${line}) on ` +
    `${formatDate(c.corrected_at.slice(0, 10))}. They had said ${formatDate(c.claimed_date_of_birth)}.`
  );
}

/**
 * Whether an account corrected to a child's date of birth must be verified
 * again before it becomes a parent or guardian account (Matt, 14 December
 * 2026: "ensure there is a warning to make sure Admin verifies the account if
 * it gets changed to being the parent account").
 */
export function needsVerifyingAgain(corrections: DobCorrection[]): boolean {
  return corrections.some((c) => c.needs_verifying);
}

/** The warning when such an account is given the parent or guardian role. */
export const parentAccountWarning =
  "This account’s date of birth was corrected to show a child. It may be a child who gave an " +
  "older age, or a parent’s account. Before it becomes a parent or guardian account, verify again " +
  "who uses it: their code in person, or checked against PlayHQ or ID.";

/** What a locked member is told, above their link code. */
export function lockMessage(reason: LockReason | null): string {
  switch (reason) {
    case "under_13":
      return (
        "FirstPass HQ is for members aged 13 and over, and your club has checked your date of " +
        "birth, so the app stays locked until you turn 13. Your parent or guardian looks after " +
        "things with the club until then."
      );
    case "date_of_birth_corrected":
      return (
        "Your club has checked your date of birth and you’re under 18, so the app stays locked " +
        "until a parent or guardian is linked to you."
      );
    default:
      return "You’re under 18, so the app stays locked until a parent or guardian is linked to you.";
  }
}
