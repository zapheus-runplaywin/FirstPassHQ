import {
  formatHours,
  goalHours,
  hoursToDo,
  targetReached,
  type CommunityHoursProgress,
} from '@/lib/community-hours';
import type { OpportunityReportRow } from '@/lib/community-opportunities';
import { formatDateString } from '@/lib/injuries';
import type { Report, ReportList, ReportRow } from '@/lib/pdf';

/**
 * The season's community hours report, for the committee and admins
 * (docs/specs/community-hours.md, CH-19): every athlete's approved hours
 * against their target, and the season's opportunities in numbers. It lists
 * no logs and no names on an opportunity: who signed up stays on the
 * opportunity's own list.
 */
export function communityHoursReport(
  seasonName: string,
  extraLabel: string,
  athletes: CommunityHoursProgress[],
  opportunities: OpportunityReportRow[],
  /** Community hours apply to coaches or managers too (CH-22): "Members" for "Athletes". */
  members = false,
): Report {
  const one = members ? 'Member' : 'Athlete';
  const many = members ? 'Members' : 'Athletes';
  const reached = athletes.filter(targetReached);
  const todo = athletes.filter((a) => !targetReached(a));
  const sum = (list: number[]) => list.reduce((total, n) => total + (Number(n) || 0), 0);
  const approved = sum(athletes.map((a) => a.approved_hours));
  const pending = sum(athletes.map((a) => a.pending_hours));
  const held = opportunities.filter((o) => !o.cancelled);
  const given = sum(held.map((o) => o.came * Number(o.hours)));

  const athleteColumns = [
    { label: one, width: 1.6 },
    { label: 'Squads and teams', width: 1.6 },
    { label: 'Target' },
    { label: 'Approved' },
    { label: 'Waiting' },
    { label: 'Still to do' },
  ];
  const athleteRow = (a: CommunityHoursProgress): ReportRow => ({
    cells: [
      a.is_child ? `${a.full_name}\nUnder 18` : a.full_name,
      a.groups ?? '',
      Number(a.extra_hours) > 0
        ? `${formatHours(goalHours(a))}\n${formatHours(a.target_hours)} + ${formatHours(a.extra_hours)} ${extraLabel}`
        : formatHours(goalHours(a)),
      formatHours(a.approved_hours),
      formatHours(a.pending_hours),
      targetReached(a) ? 'Reached' : formatHours(hoursToDo(a)),
    ],
    flag: goalHours(a) > 0 && !targetReached(a),
    // The athlete's logs, where the committee and admins read and approve them.
    open: { pathname: '/community-hours/person', params: { profile: a.profile_id } },
  });
  const athleteList = (list: CommunityHoursProgress[], empty: string): ReportList => ({
    columns: athleteColumns,
    rows: list.map(athleteRow),
    empty,
  });

  const opportunityColumns = [
    { label: 'Opportunity', width: 2 },
    { label: 'Day', width: 1.2 },
    { label: 'Hours each' },
    { label: 'Places' },
    { label: 'Came' },
    { label: 'Hours given' },
  ];
  const opportunityRow = (o: OpportunityReportRow): ReportRow => ({
    cells: [
      `${o.title}\n${o.place}${o.outside ? '\nRun outside the club' : ''}`,
      o.cancelled ? `${formatDateString(o.day)}\nCancelled` : formatDateString(o.day),
      formatHours(o.hours),
      `${o.signed_up}${o.places === null ? '' : ` of ${o.places}`} taken${o.waiting > 0 ? `\n${o.waiting} waiting` : ''}`,
      o.cancelled
        ? ''
        : !o.ended
          ? 'Not yet'
          : `${o.came} came${o.absent > 0 ? `\n${o.absent} didn’t` : ''}${o.unconfirmed > 0 ? `\n${o.unconfirmed} to confirm` : ''}`,
      o.cancelled ? '' : formatHours(o.came * Number(o.hours)),
    ],
    // Someone still has to say who came.
    flag: !o.cancelled && o.ended && o.unconfirmed > 0,
    open: { pathname: '/community-hours/opportunity', params: { id: o.id } },
  });
  const opportunityList = (list: OpportunityReportRow[], empty: string): ReportList => ({
    columns: opportunityColumns,
    rows: list.map(opportunityRow),
    empty,
  });
  const toConfirm = held.filter((o) => o.ended && o.unconfirmed > 0);

  return {
    title: 'Community hours',
    subtitle: `${many}’ hours and opportunities for ${seasonName}`,
    stats: [
      { label: many, value: athletes.length, list: athleteList(athletes, `No ${many.toLowerCase()}.`) },
      {
        label: 'Reached their target',
        value: reached.length,
        list: athleteList(reached, 'Nobody has reached their target yet.'),
      },
      {
        label: 'Still to do',
        value: todo.length,
        list: athleteList(todo, `Every ${one.toLowerCase()} has reached their target.`),
      },
      { label: 'Hours approved', value: formatHours(approved) },
      { label: 'Hours waiting', value: formatHours(pending) },
      {
        label: 'Opportunities',
        value: opportunities.length,
        list: opportunityList(opportunities, 'No opportunities posted this season.'),
      },
      {
        label: 'Who came to confirm',
        needs: 'to confirm who came',
        value: toConfirm.length,
        list: opportunityList(toConfirm, 'Nothing waiting.'),
      },
      { label: 'Hours from opportunities', value: formatHours(given) },
    ],
    sections: [
      {
        title: many,
        note: 'Red: still to reach their target.',
        columns: athleteColumns,
        rows: athletes.map(athleteRow),
        empty: `No ${many.toLowerCase()}.`,
        inTiles: true,
      },
      {
        title: 'Opportunities',
        note: 'Red: finished, with who came still to confirm.',
        columns: opportunityColumns,
        rows: opportunities.map(opportunityRow),
        empty: 'No opportunities posted this season.',
        inTiles: true,
      },
    ],
    footnote:
      `Only approved hours count towards a target. Hours from opportunities are part of the approved hours: they are logged when the committee confirms ${members ? 'someone' : 'an athlete'} came. The report lists no logs and nobody’s sign-ups; those stay on the ${one.toLowerCase()}’s own page and the opportunity’s own list.`,
  };
}
