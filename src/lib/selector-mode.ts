import { parseDate } from '@/lib/age';
import { formatTime } from '@/lib/clock';
import { clubClock, clubDay } from '@/lib/club-time';
import { shortDate } from '@/lib/assessments';

/** One time a club tablet was in selector mode, from `selection_round_tablets`. */
export type RoundTablet = {
  id: string;
  selector_name: string;
  started_by_name: string;
  started_at: string;
  ends_at: string;
  ended_at: string | null;
  ended_how: 'logged_out' | 'admin' | 'time' | 'tries' | 'replaced' | 'not_selector' | null;
  signed: number;
};

/** How long a tablet stays in selector mode before it logs itself out. */
export const SELECTOR_MODE_HOURS = [2, 4, 8, 12] as const;

const HOW: Record<NonNullable<RoundTablet['ended_how']>, string> = {
  logged_out: 'logged out',
  admin: 'ended by an admin',
  time: 'logged out when its time was up',
  tries: 'logged out after wrong PINs',
  replaced: 'ended by another tablet',
  not_selector: 'ended when they stopped being a selector',
};

const at = (iso: string) => `${shortDate(clubDay(iso), true)} at ${formatTime(clubClock(iso))}`;

/** "Started by Jo Admin on Tue 29 Dec at 9:05 am, logged out Tue 29 Dec at 11:40 am. 6 summaries signed on it." */
export function roundTabletLine(tablet: RoundTablet) {
  const signed = tablet.signed === 1 ? '1 summary' : `${tablet.signed} summaries`;
  const end =
    tablet.ended_at && tablet.ended_how
      ? `${HOW[tablet.ended_how]} ${at(tablet.ended_at)}`
      : `in use until ${at(tablet.ends_at)}`;
  return `Started by ${tablet.started_by_name} on ${at(tablet.started_at)}, ${end}. ${signed} signed on it.`;
}

/** What is missing before a guest is added, or null. The database checks again. */
export function guestDetailsProblem(name: string, dateOfBirth: string) {
  if (!name.trim()) return 'Enter the guest’s name.';
  if (!parseDate(dateOfBirth)) return 'Enter their date of birth as DD/MM/YYYY, checked against ID.';
  return null;
}
