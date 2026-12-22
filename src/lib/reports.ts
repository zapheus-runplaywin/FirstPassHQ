import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { formatDate, isMinor } from '@/lib/age';
import { clubClock, clubDay } from '@/lib/club-time';
import type { ConductStatus } from '@/lib/conduct';
import { formatDateString, injuryStatusLabels, toDateString } from '@/lib/injuries';
import {
  formatLabels,
  progressLabel,
  resultLabels,
  targetLabel,
  type KpiFormat,
  type KpiMeasure,
  type KpiResult,
} from '@/lib/kpis';
import { roleLabels, rolesLabel, teamPositionLabel } from '@/lib/labels';
import { checkStatusLabels, type MedicalCheckStatus, type MedicalComplianceRow } from '@/lib/medical';
import type { Report, ReportLink, ReportList, ReportRow, ReportSection } from '@/lib/pdf';
import type { PlayUpReportLine } from '@/lib/playing-up';
import { reviewState, type ConflictRow, type RegisterPolicy } from '@/lib/registers';
import {
  groupSection,
  inScope,
  placesOf,
  scopeLine,
  WHOLE_CLUB,
  type ReportGroup,
  type ReportScope,
} from '@/lib/report-groups';
import { hasRole, rolesOf } from '@/lib/roles';
import {
  applicationStatus,
  barringNotices,
  committeeChecksDue,
  exemptableRoles,
  exemptionStatus,
  needsWwcc,
  screeningNoticeLabels,
  standDownReasonLabels,
  volunteerExemptionLabels,
  volunteerTimeOff,
  WWCC_WARNING_DAYS,
  wwccApplicationEndLabels,
  wwccRecordIssues,
  wwccStatus,
  wwccValidationLabels,
} from '@/lib/safety';
import type {
  AppRole,
  CoachTitle,
  InjuryReportRow,
  Profile,
  ScreeningNotice,
  StandDown,
  Team,
  TeamRole,
  VolunteerExemption,
  WwccApplication,
} from '@/lib/types';
import { teamLabel } from '@/lib/use-teams';
import {
  APPLICATION_CHECK_DAYS,
  APPLICATION_LAPSE_DAYS,
  applicationKindLabels,
} from '@/lib/wwcc-applications';

/** "West Coast Thunder" -> "west-coast-thunder", for file names. */
export function fileSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'report';
}

/** Opens the share sheet for a PDF. On the web it downloads instead. */
export async function sharePdf(fileName: string, bytes: Uint8Array) {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const file = new File(Paths.cache, fileName);
  await file.write(bytes);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: fileName,
  });
}

/**
 * Supabase returns at most 1,000 rows a request, so long lists are fetched a
 * page at a time.
 */
export async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
) {
  const size = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw new Error(error.message);
    const batch = (data as T[] | null) ?? [];
    rows.push(...batch);
    if (batch.length < size) return rows;
  }
}

/** Splits a list so `.in()` filters stay well inside URL limits. */
export function chunk<T>(items: T[], size = 150) {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

/** A member's place in a squad or team, from `team_members`. */
export type Placement = { team_id: string; profile_id: string; team_role: TeamRole };

export function memberName(member: Pick<Profile, 'full_name' | 'email'>) {
  return member.full_name || member.email || 'Unnamed member';
}

/** The current squads and teams a member is in with one of these team roles. */
function groupsOf(profileId: string, placements: Placement[], teams: Team[], roles: TeamRole[]) {
  return teamNames(
    placements
      .filter((p) => p.profile_id === profileId && roles.includes(p.team_role))
      .map((p) => p.team_id),
    teams,
  );
}

/** Squads and teams by name, in the club's order, one to a line. */
export function teamNames(ids: string[], teams: Team[]) {
  return ids
    .map((id) => teams.find((t) => t.id === id))
    .filter((t): t is Team => !!t)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
    .map((t) => teamLabel(t, teams))
    .join('\n');
}

/** The local day of an ISO time, such as "Tue 7 Oct 2026". */
/** A timestamp as the local day, DD/MM/YYYY. */
export function localDay(iso: string) {
  return formatDateString(clubDay(iso));
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

// ---------------------------------------------------------------------------
// Working With Children Checks
// ---------------------------------------------------------------------------

/** A member accepting the club's policies, from `policy_acknowledgements`. */
export type Acknowledgement = {
  profile_id: string;
  policy_version: string;
  acknowledged_at: string;
};

/** A member's page, which a report row opens for admins. */
export function memberLink(id: string | null | undefined): ReportLink | undefined {
  return id ? { pathname: '/admin/[id]', params: { id } } : undefined;
}

/** Today in the phone's time zone, as YYYY-MM-DD. */
function localIsoDay() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Someone in a safeguarding post, from `safeguarding_post_members`. */
export type PostHolder = { profile_id: string; post: string };

const postLabels: Record<string, string> = {
  child_safety_officer: 'Child Safety Officer',
  complaints_manager: 'Complaints Manager',
  wwc_officer: 'WWC Registration Officer',
};

export function wwccReport(
  members: Profile[],
  placements: Placement[],
  teams: Team[],
  standDowns: StandDown[] = [],
  exemptions: VolunteerExemption[] = [],
  notices: ScreeningNotice[] = [],
  /** The club's WWC Registration Officer, if it has named one. */
  officerName: string | null = null,
  /** Who accepted the club's policies, newest first. */
  acknowledgements: Acknowledgement[] = [],
  /** The day from which committee members need a check, if the club has one. */
  committeeChecksFrom: string | null = null,
  /** Lodged check applications, open or ended in the last year. */
  applications: WwccApplication[] = [],
  /** The day from which statisticians need a check, if the club has one. */
  statisticianChecksFrom: string | null = null,
  /** Who holds a safeguarding post: they need a check whatever their role (SG-1). */
  postHolders: PostHolder[] = [],
  scope: ReportScope = WHOLE_CLUB,
): Report {
  const covers = inScope(scope);
  const approved = members.filter((m) => m.status === 'approved' && covers(m.id));
  const postsOf = (id: string) =>
    postHolders.filter((h) => h.profile_id === id).map((h) => postLabels[h.post] ?? h.post);
  const needsCheck = (m: Profile) => needsWwcc(m, postsOf(m.id).length > 0);
  // Temporary helpers outside their dates need nothing, and are listed on their own.
  const volunteers = approved
    .filter((m) => hasRole(m, 'volunteer'))
    .sort((a, b) => (b.volunteer_from ?? '').localeCompare(a.volunteer_from ?? ''));
  // Only an exemption that applies now (accepted, and still under 18 and
  // linked, or within its dates) stands in for a check they don't have.
  const openExemption = new Map(exemptions.filter((e) => !e.ended_at && e.valid).map((e) => [e.profile_id, e]));
  const screenedByExemption = (m: Profile) => {
    const kind = wwccStatus(m).kind;
    return openExemption.has(m.id) && kind !== 'current' && kind !== 'expiring';
  };
  // So does a lodged application in force, until their card is recorded.
  const applied = new Set(
    applications.filter((a) => !a.ended_at && a.status === 'in_force').map((a) => a.profile_id),
  );
  const screenedByApplication = (m: Profile) => {
    const kind = wwccStatus(m).kind;
    return applied.has(m.id) && kind !== 'current' && kind !== 'expiring' && !screenedByExemption(m);
  };
  const people = approved
    .filter(
      (m) =>
        needsCheck(m) &&
        !screenedByExemption(m) &&
        !screenedByApplication(m) &&
        !volunteerTimeOff(m),
    )
    .map((m) => ({ member: m, name: memberName(m), status: wwccStatus(m) }))
    .sort(byName);
  // Committee members, admins and statisticians another admin excused from the check, with the reason.
  const exempt = approved
    .filter((m) => hasRole(m, ...exemptableRoles) && !needsCheck(m))
    .map((m) => ({ member: m, name: memberName(m) }))
    .sort(byName);
  const nameOf = (id: string | null) => {
    const admin = id ? members.find((m) => m.id === id) : undefined;
    return admin ? memberName(admin) : 'A former admin';
  };

  const current = (status: (typeof people)[number]['status']) =>
    status.kind === 'current' || status.kind === 'expiring';
  const row = ({ member, name, status }: (typeof people)[number]): ReportRow => {
    const recordIssues = current(status) ? wwccRecordIssues(member) : [];
    return {
      cells: [
        name,
        member.wwcc_card_name?.trim() ?? '',
        formatDate(member.date_of_birth),
        [rolesLabel(rolesOf(member)), ...postsOf(member.id)].join('\n'),
        groupsOf(member.id, placements, teams, ['coach', 'manager', 'physio']),
        member.wwcc_number?.trim() ?? '',
        formatDate(member.wwcc_expires_on),
        member.wwcc_validated_at
          ? `${localDay(member.wwcc_validated_at)}, ${wwccValidationLabels[member.wwcc_validation_method ?? 'online'].toLowerCase()} by ${nameOf(member.wwcc_validated_by ?? null)}`
          : '',
        member.wwcc_unit_linked_at ? localDay(member.wwcc_unit_linked_at) : '',
        [status.short, ...recordIssues].join('. '),
      ],
      flag: status.problem || recordIssues.length > 0,
      open: memberLink(member.id),
    };
  };

  const columns = [
    { label: 'Name', width: 1.3 },
    { label: 'Name on card', width: 1.2 },
    { label: 'Born', width: 0.8 },
    { label: 'Roles', width: 1.0 },
    { label: 'Squads and teams', width: 1.2 },
    { label: 'Card number', width: 1.0 },
    { label: 'Expires', width: 0.8 },
    { label: 'Validated', width: 1.5 },
    { label: 'Registered with Unit', width: 0.9 },
    { label: 'Status', width: 1.5 },
  ];
  const count = (kind: string) => people.filter((p) => p.status.kind === kind).length;
  const exemptColumns = [
    { label: 'Name', width: 1.4 },
    { label: 'Roles', width: 1.1 },
    { label: 'Reason', width: 2.6 },
    { label: 'Exempted by', width: 1.1 },
    { label: 'On', width: 0.8 },
  ];

  const exemptRows: ReportRow[] = exempt.map(({ member, name }) => ({
    cells: [
      name,
      rolesLabel(rolesOf(member)),
      member.wwcc_exempt_reason?.trim() ?? '',
      nameOf(member.wwcc_exempted_by),
      member.wwcc_exempted_at ? localDay(member.wwcc_exempted_at) : '',
    ],
    open: memberLink(member.id),
  }));
  const exemptionColumns = [
    { label: 'Name', width: 1.3 },
    { label: 'Exemption', width: 1.5 },
    { label: 'Recorded', width: 1.3 },
    { label: 'Declaration', width: 1.0 },
    { label: 'Status', width: 2.0 },
  ];
  const exemptionRow = (e: VolunteerExemption): ReportRow => {
    const member = members.find((m) => m.id === e.profile_id);
    const status = exemptionStatus(e);
    return {
      cells: [
        member ? memberName(member) : 'A former member',
        `${volunteerExemptionLabels[e.basis]}${e.child_name ? ` for ${e.child_name}` : ''}${e.event_name ? `: ${e.event_name}, run by ${e.organiser ?? 'unknown'}` : ''}${e.starts_on && e.ends_on ? `, ${formatDate(e.starts_on)} to ${formatDate(e.ends_on)}` : ''}`,
        `${localDay(e.set_at)} by ${e.set_by_name ?? 'a former admin'}`,
        e.declared_at ? `Accepted ${localDay(e.declared_at)}` : 'Waiting',
        e.ended_at
          ? `Ended ${localDay(e.ended_at)} by ${e.ended_by_name ?? 'a former admin'}${e.end_note ? ` (${e.end_note})` : ''}`
          : status.label,
      ],
      flag: !e.ended_at && status.problem,
      open: memberLink(member?.id),
    };
  };
  const applicationColumns = [
    { label: 'Name', width: 1.3 },
    { label: 'Application', width: 1.4 },
    { label: 'Recorded', width: 1.3 },
    { label: 'Declaration', width: 1.0 },
    { label: 'Last confirmed', width: 1.2 },
    { label: 'Status', width: 2.0 },
  ];
  const applicationRow = (a: WwccApplication): ReportRow => {
    const status = applicationStatus(a);
    return {
      cells: [
        a.member_name,
        `${a.application_number}, ${applicationKindLabels[a.kind].toLowerCase()}, lodged ${formatDate(a.lodged_on)}`,
        `${localDay(a.recorded_at)} by ${a.recorded_by_name ?? 'a former admin'}`,
        a.declared_at ? `Accepted ${localDay(a.declared_at)}` : 'Waiting',
        a.checked_at ? `${localDay(a.checked_at)} by ${a.checked_by_name ?? 'a former admin'}` : '',
        a.ended_at
          ? `Ended ${localDay(a.ended_at)}${a.ended_reason ? `, ${wwccApplicationEndLabels[a.ended_reason]}` : ''}${a.end_note ? ` (${a.end_note})` : ''}`
          : status.label,
      ],
      flag: !a.ended_at && status.problem,
      open: memberLink(a.profile_id),
    };
  };
  const helperColumns = [
    { label: 'Name', width: 1.3 },
    { label: 'Helping with', width: 1.8 },
    { label: 'Dates', width: 1.3 },
    { label: 'Screened by', width: 2.0 },
    { label: 'Policies accepted', width: 1.0 },
    { label: 'Status', width: 1.0 },
  ];
  const helperRow = (m: Profile): ReportRow => {
    const exemption = exemptions.find((e) => e.profile_id === m.id && !e.ended_at);
    const card = wwccStatus(m);
    const accepted = acknowledgements.find((a) => a.profile_id === m.id);
    const today = localIsoDay();
    const status = m.stood_down_at
      ? 'Stood down'
      : m.volunteer_until && m.volunteer_until < today
        ? 'Finished'
        : m.volunteer_from && m.volunteer_from > today
          ? 'Upcoming'
          : 'Helping now';
    return {
      cells: [
        memberName(m),
        m.volunteer_task ?? '',
        m.volunteer_from && m.volunteer_until
          ? `${formatDate(m.volunteer_from)} to ${formatDate(m.volunteer_until)}`
          : '',
        card.kind === 'current' || card.kind === 'expiring'
          ? `Card ${m.wwcc_number?.trim() ?? ''}, expires ${formatDate(m.wwcc_expires_on)}`
          : exemption
            ? exemptionStatus(exemption).label
            : card.label,
        accepted ? localDay(accepted.acknowledged_at) : 'No',
        status,
      ],
      flag: status === 'Helping now' && needsCheck(m) && card.problem && !exemption?.valid,
      open: memberLink(m.id),
    };
  };
  const standDownColumns = [
    { label: 'Name', width: 1.3 },
    { label: 'Reason', width: 1.6 },
    { label: 'Stood down', width: 1.3 },
    { label: 'Lifted', width: 1.3 },
    { label: 'Notes', width: 1.9 },
  ];
  const standDownRow = (s: StandDown): ReportRow => ({
    cells: [
      s.member_name,
      standDownReasonLabels[s.reason],
      `${localDay(s.started_at)} by ${s.started_by_name ?? 'a former admin'}`,
      s.lifted_at ? `${localDay(s.lifted_at)} by ${s.lifted_by_name ?? 'a former admin'}` : 'Still stood down',
      [s.note, s.lift_note].filter(Boolean).join(' · '),
    ],
    flag: !s.lifted_at,
    open: memberLink(s.profile_id),
  });
  const ofKind = (kind: string): ReportList => ({
    columns,
    rows: people.filter((p) => p.status.kind === kind).map(row),
    empty: 'Nobody.',
  });
  const exemptNow = approved.filter((m) => needsCheck(m) && screenedByExemption(m));
  const appliedNow = approved.filter((m) => needsCheck(m) && screenedByApplication(m));
  const toValidate = people.filter(
    (p) => current(p.status) && wwccRecordIssues(p.member).some((i) => i.includes('validated')),
  );
  const stoodDown = standDowns.filter((s) => covers(s.profile_id));
  const helpingNow = volunteers.filter((m) => !volunteerTimeOff(m) && !m.stood_down_at);

  const places = placesOf(scope.placements);
  const bySquadOrTeam = [
    groupSection(scope, people, (p) => places(p.member.id), 'Need a check', [
      { label: 'Missing', counts: (p) => p.status.kind === 'missing', problem: true },
      { label: 'Expired', counts: (p) => p.status.kind === 'expired', problem: true },
      { label: `Expire within ${WWCC_WARNING_DAYS} days`, counts: (p) => p.status.kind === 'expiring' },
      { label: 'To validate', counts: (p) => toValidate.includes(p) },
    ]),
  ].filter((section) => section !== null);

  return {
    title: 'Working With Children Checks',
    subtitle: `Approved coaches, managers, physios, statisticians, temporary helpers, committee members, admins and people in safeguarding posts${scopeLine(scope)}. WWC Registration ${officerName?.includes(' and ') ? 'Officers' : 'Officer'}: ${officerName ?? 'not named yet'}`,
    landscape: true,
    clear: people.length ? 'Every check is current' : undefined,
    stats: [
      {
        label: 'Need a check',
        value: people.length,
        list: { columns, rows: people.map(row), empty: 'Nobody needs a check.' },
      },
      { label: 'Current', value: count('current'), list: ofKind('current') },
      {
        label: `Expire within ${WWCC_WARNING_DAYS} days`,
        value: count('expiring'),
        list: ofKind('expiring'),
      },
      { label: 'Expired', needs: 'expired', value: count('expired'), list: ofKind('expired') },
      { label: 'Missing', needs: 'missing', value: count('missing'), list: ofKind('missing') },
      {
        label: 'Exempt with a reason',
        value: exempt.length,
        list: {
          columns: exemptColumns,
          rows: exemptRows,
          note: 'Excused from the check by another admin, with the reason they gave.',
          empty: 'Nobody is exempt.',
        },
      },
      {
        label: 'Exempt from a check',
        value: exemptNow.length,
        list: {
          columns: exemptionColumns,
          rows: exemptNow.map((m) => exemptionRow(openExemption.get(m.id)!)),
          note: 'An exemption in the app stands in for their check now.',
          empty: 'Nobody.',
        },
      },
      {
        label: 'Check applied for',
        value: appliedNow.length,
        list: {
          columns: applicationColumns,
          rows: applications
            .filter((a) => !a.ended_at && appliedNow.some((m) => m.id === a.profile_id))
            .map(applicationRow),
          note: 'A lodged application in force stands in for their check until their card is recorded.',
          empty: 'Nobody.',
        },
      },
      {
        label: 'To validate',
        needs: 'to validate',
        value: toValidate.length,
        list: { columns, rows: toValidate.map(row), empty: 'Every current card is validated.' },
      },
      {
        label: 'Stood down now',
        value: stoodDown.filter((s) => !s.lifted_at).length,
        list: {
          columns: standDownColumns,
          rows: stoodDown.filter((s) => !s.lifted_at).map(standDownRow),
          empty: 'Nobody is stood down.',
        },
      },
      {
        label: 'Temporary helpers helping now',
        value: helpingNow.length,
        list: { columns: helperColumns, rows: helpingNow.map(helperRow), empty: 'Nobody is helping now.' },
      },
    ],
    sections: [
      {
        title: 'Needs attention',
        note: `Missing, expired or expiring within ${WWCC_WARNING_DAYS} days, never validated or validated over a year ago, or not registered with the Screening Unit under the club or its association (so the Unit tells them if the card’s status changes). Their coach, manager and physio roles are paused while a check is missing or expired, and committee roles ${
          committeeChecksFrom && !committeeChecksDue(committeeChecksFrom)
            ? `from ${formatDateString(committeeChecksFrom)}`
            : 'too'
        }, and statistician roles ${
          statisticianChecksFrom && !committeeChecksDue(statisticianChecksFrom)
            ? `from ${formatDateString(statisticianChecksFrom)}`
            : 'too'
        }. Admin roles are not paused, so the club is never locked out, but an admin can be stood down, and one whose check has been missing or expired for over 30 days doesn’t see under 18s’ injuries.`,
        columns,
        rows: people
          .filter((p) => p.status.problem || (current(p.status) && wwccRecordIssues(p.member).length > 0))
          .map(row),
        empty: 'Every check is current.',
      },
      ...bySquadOrTeam,
      {
        title: 'Current',
        columns,
        rows: people
          .filter((p) => !p.status.problem && wwccRecordIssues(p.member).length === 0)
          .map(row),
        empty: 'No current checks recorded.',
        // The Current and Expire tiles open these, with Needs attention for any to fix.
        inTiles: true,
      },
      {
        title: 'Exempted with a reason',
        note: 'Excused from the check by another admin, with the reason they gave.',
        columns: exemptColumns,
        rows: exemptRows,
        empty: 'Nobody is exempt.',
        inTiles: true,
      },
      {
        title: 'Exempt from a check',
        note: 'Parent volunteers at their child’s club and volunteers under 18 don’t need a check in WA, and nor does someone not ordinarily resident in WA for two weeks after they arrive or up to 30 days at a national event or tour, once in any 12 months. Each accepts a declaration in the app; the exemption ends by itself when the child or volunteer turns 18, the child leaves, or its last day passes. Ended exemptions are listed after current ones.',
        columns: exemptionColumns,
        rows: exemptions
          .filter((e) => (e.ended_at ? covers(e.profile_id) : approved.some((m) => m.id === e.profile_id)))
          .map(exemptionRow),
        empty: 'No volunteer exemptions recorded.',
      },
      {
        title: 'Checks applied for',
        note: `Someone who has applied for a check, new or a renewal, can start or keep doing child-related work in WA while it’s assessed, with the receipt, unless they’ve had a negative or interim negative notice, been charged with or convicted of a Class 1 offence as an adult, or withdrawn it. Each accepts a declaration saying so in the app. An admin confirms it’s still being assessed every ${APPLICATION_CHECK_DAYS} days, and it lapses after ${APPLICATION_LAPSE_DAYS} days without that. Recording their card ends it. Applications that ended in the last year are listed after open ones.`,
        columns: applicationColumns,
        rows: applications.filter((a) => covers(a.profile_id)).map(applicationRow),
        empty: 'No check applications recorded.',
      },
      {
        title: 'Temporary helpers',
        note: 'Everyone approved to help for a day or a short time, newest first. They get no club features. Each was approved only once they accepted the club’s code of conduct and safeguarding policy and a check or accepted exemption covered every day they help.',
        columns: helperColumns,
        rows: volunteers.map(helperRow),
        empty: 'No temporary helpers.',
      },
      {
        title: 'Screening Unit notices',
        note: 'Every notice recorded, newest first. Interim negative notices, negative notices, interstate decisions and cancelled cards are reported to the governing body in writing.',
        columns: [
          { label: 'Name', width: 1.3 },
          { label: 'Notice', width: 1.3 },
          { label: 'Received', width: 0.8 },
          { label: 'What the club did', width: 2.4 },
          { label: 'Governing body told', width: 1.4 },
        ],
        rows: notices.filter((n) => covers(n.profile_id)).map((n) => {
          const barring = barringNotices.includes(n.kind);
          return {
            cells: [
              n.member_name,
              screeningNoticeLabels[n.kind],
              formatDate(n.received_on),
              n.action,
              n.governing_body_told_on
                ? `${formatDate(n.governing_body_told_on)} by ${n.governing_body_told_by_name ?? 'a former admin'}`
                : barring
                  ? 'Not yet'
                  : 'Not needed',
            ],
            flag: barring && !n.governing_body_told_on,
            open: memberLink(n.profile_id),
          };
        }),
        empty: 'No notices recorded.',
      },
      {
        title: 'Stand-downs',
        note: 'Members an admin stood down from child-related roles, newest first, including ones since lifted.',
        columns: standDownColumns,
        rows: stoodDown.map(standDownRow),
        empty: 'Nobody has been stood down.',
      },
    ],
    footnote:
      'From the cards admins record and validate in Members. Each card is validated online or sighted at least once a year and whenever it is renewed.',
  };
}

// ---------------------------------------------------------------------------
// Under 18s and their parents and guardians
// ---------------------------------------------------------------------------

export type Guardianship = { guardian_id: string; athlete_id: string };

/** The consents in force for an athlete under 18. */
export type ChildConsentStatus = {
  athlete_id: string;
  data: boolean;
  health: boolean;
  /** Whether Daily check-ins is on for the child; their parents are asked for that consent only while it is. */
  check_ins_on: boolean;
};

function viewsLabel(summary: RecordAccessSummary | undefined) {
  if (!summary || Number(summary.views) === 0) return 'None';
  const views = Number(summary.views);
  const viewers = Number(summary.viewers);
  return `${views} by ${viewers} ${viewers === 1 ? 'person' : 'people'}`;
}

function consentLabel(consent: ChildConsentStatus | undefined) {
  if (!consent || (!consent.data && !consent.health)) return 'None given';
  if (consent.data && consent.health) return 'Check-ins and injuries';
  if (consent.data) return 'Check-ins only';
  return consent.check_ins_on ? 'Injuries only' : 'Injuries (check-ins are off)';
}

/** Every consent the child's parents are asked for has been given (CS-12). */
function hasFullConsent(consent: ChildConsentStatus | undefined) {
  return !!consent?.health && (consent.data || !consent.check_ins_on);
}

/** Someone who looks after a child in the app: an approved, verified parent or guardian (CS-4). */
function looksAfterChild(guardian: Profile) {
  return guardian.status === 'approved' && !!guardian.verified_at && hasRole(guardian, 'guardian');
}

function conductLabel(status: ConductStatus | undefined) {
  if (!status) return 'Not asked';
  if (!status.accepted_at) {
    return status.waiting_for_guardian ? 'Waiting for a verified parent or guardian' : 'Not yet';
  }
  return `${localDay(status.accepted_at)}${status.accepted_by_name ? `\nby ${status.accepted_by_name}` : ''}`;
}

/** Views of a child's records by people other than them and their guardians, last 12 months. */
export type RecordAccessSummary = {
  subject_id: string;
  views: number;
  viewers: number;
  last_viewed_at: string;
};

/** Whole years old today. */
export function ageOn(dateOfBirth: string, today = new Date()) {
  const [year, month, day] = dateOfBirth.split('-').map(Number);
  const birthdayPassed =
    today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day);
  return today.getFullYear() - year - (birthdayPassed ? 0 : 1);
}

/** What it means for an athlete to have nobody who looks after them in the app. */
const noGuardianNote =
  'They can’t use the app until an approved, verified parent or guardian is linked. Someone linked but not yet approved or verified doesn’t count.';

export function under18sReport(
  members: Profile[],
  guardianships: Guardianship[],
  placements: Placement[],
  teams: Team[],
  consents: ChildConsentStatus[] = [],
  access: RecordAccessSummary[] = [],
  conduct: ConductStatus[] = [],
  scope: ReportScope = WHOLE_CLUB,
): Report {
  const covers = inScope(scope);
  const conductOf = new Map(conduct.map((c) => [c.profile_id, c]));
  const accessOf = new Map(access.map((a) => [a.subject_id, a]));
  const byId = new Map(members.map((m) => [m.id, m]));
  const consentOf = new Map(consents.map((c) => [c.athlete_id, c]));
  const children = members
    .filter((m) => m.status === 'approved' && covers(m.id) && isMinor(m.date_of_birth, m.under_17))
    .map((m) => ({
      member: m,
      name: memberName(m),
      guardians: guardianships
        .filter((g) => g.athlete_id === m.id)
        .map((g) => byId.get(g.guardian_id))
        .filter((g): g is Profile => !!g)
        .sort((a, b) => memberName(a).localeCompare(memberName(b))),
    }))
    .sort(byName);
  type Child = (typeof children)[number];
  const athletes = children.filter((c) => hasRole(c.member, 'athlete'));
  const inOtherRoles = children.filter((c) => !hasRole(c.member, 'athlete'));
  const lookedAfter = (c: Child) => c.guardians.some(looksAfterChild);

  const birthday = ({ member }: Child) =>
    member.date_of_birth
      ? `${formatDate(member.date_of_birth)} (${ageOn(member.date_of_birth)})`
      : 'Not recorded';
  const guardianCells = ({ guardians }: Child) => [
    guardians.length
      ? guardians
          .map(
            (g) =>
              `${memberName(g)}${g.status !== 'approved' ? ' (not approved)' : !g.verified_at ? ' (not verified)' : ''}`,
          )
          .join('\n')
      : 'None linked',
    guardians.map((g) => g.email ?? g.playhq_email ?? '').join('\n'),
  ];

  const row = (child: Child): ReportRow => {
    const { member, name } = child;
    return {
      cells: [
        name,
        birthday(child),
        groupsOf(member.id, placements, teams, ['athlete']),
        ...guardianCells(child),
        consentLabel(consentOf.get(member.id)),
        conductLabel(conductOf.get(member.id)),
        viewsLabel(accessOf.get(member.id)),
      ],
      flag: !lookedAfter(child),
      open: memberLink(member.id),
    };
  };
  const otherRow = (child: Child): ReportRow => ({
    cells: [
      child.name,
      rolesLabel(rolesOf(child.member)),
      birthday(child),
      groupsOf(child.member.id, placements, teams, ['coach', 'manager', 'physio']),
      ...guardianCells(child),
      conductLabel(conductOf.get(child.member.id)),
      viewsLabel(accessOf.get(child.member.id)),
    ],
    open: memberLink(child.member.id),
  });

  const columns = [
    { label: 'Athlete', width: 1.3 },
    { label: 'Date of birth (age)', width: 1 },
    { label: 'Squad or team', width: 1.2 },
    { label: 'Parents and guardians', width: 1.5 },
    { label: 'Guardian email', width: 1.8 },
    { label: 'Consent', width: 1.1 },
    { label: 'Code of conduct', width: 1.1 },
    { label: 'Record views (12 months)', width: 1 },
  ];
  const otherColumns = [
    { label: 'Member', width: 1.3 },
    { label: 'Role', width: 1 },
    ...columns.slice(1, 5),
    ...columns.slice(6),
  ];
  const fullConsent = athletes.filter((a) => hasFullConsent(consentOf.get(a.member.id)));
  const consentMissing = athletes.filter((a) => !hasFullConsent(consentOf.get(a.member.id)));
  const withGuardian = athletes.filter(lookedAfter);
  const withoutGuardian = athletes.filter((a) => !lookedAfter(a));
  const noBirthday = athletes.filter((a) => !a.member.date_of_birth).length;
  const conductToAccept = (a: Child) => {
    const c = conductOf.get(a.member.id);
    return !!c && !c.accepted_at;
  };
  const list = (rows: Child[], empty = 'Nobody.') => ({
    columns,
    rows: rows.map(row),
    empty,
  });

  const places = placesOf(scope.placements);
  const bySquadOrTeam = groupSection(scope, athletes, (a) => places(a.member.id), 'Athletes under 18', [
    { label: 'No verified parent or guardian', counts: (a) => !lookedAfter(a), problem: true },
    { label: 'Consent missing', counts: (a) => consentMissing.includes(a) },
    { label: 'Code of conduct to accept', counts: conductToAccept },
  ]);

  return {
    title: 'Under 18s and their guardians',
    subtitle: `Approved members under 18${scopeLine(scope)} today`,
    landscape: true,
    clear: athletes.length ? 'Nothing to follow up' : undefined,
    stats: [
      { label: 'Athletes under 18', value: athletes.length, list: list(athletes, 'No athletes under 18.') },
      { label: 'With a verified parent or guardian', value: withGuardian.length, list: list(withGuardian) },
      {
        label: 'No verified parent or guardian',
        needs: 'with no verified parent',
        value: withoutGuardian.length,
        list: {
          ...list(withoutGuardian, 'Every athlete under 18 has a verified parent or guardian.'),
          note: noGuardianNote,
        },
      },
      {
        label: 'No date of birth',
        needs: 'with no date of birth',
        value: noBirthday,
        list: list(athletes.filter((a) => !a.member.date_of_birth)),
      },
      { label: 'Full consent given', value: fullConsent.length, list: list(fullConsent) },
      {
        label: 'Consent missing',
        needs: 'with consent missing',
        value: consentMissing.length,
        list: list(consentMissing),
      },
      {
        label: 'Code of conduct to accept',
        needs: 'with the code of conduct to accept',
        value: athletes.filter(conductToAccept).length,
        list: list(athletes.filter(conductToAccept)),
      },
      {
        label: 'Record views (12 months)',
        value: athletes.reduce((n, a) => n + Number(accessOf.get(a.member.id)?.views ?? 0), 0),
        list: {
          ...list(athletes.filter((a) => Number(accessOf.get(a.member.id)?.views ?? 0) > 0)),
          note: 'Athletes whose records someone other than them or their guardians opened. Each athlete’s page lists who.',
        },
      },
      {
        label: 'Under 18 in other roles',
        value: inOtherRoles.length,
        list: { columns: otherColumns, rows: inOtherRoles.map(otherRow), empty: 'Nobody under 18 is in another role.' },
      },
    ],
    sections: [
      {
        title: 'No verified parent or guardian',
        note: noGuardianNote,
        columns,
        rows: withoutGuardian.map(row),
        empty: 'Every athlete under 18 has a verified parent or guardian.',
        inTiles: true,
      },
      {
        title: 'With a verified parent or guardian',
        columns,
        rows: withGuardian.map(row),
        empty: 'No athletes under 18 have a verified parent or guardian yet.',
        inTiles: true,
      },
      {
        title: 'Under 18 in other roles',
        columns: otherColumns,
        rows: inOtherRoles.map(otherRow),
        empty: 'Nobody under 18 is in another role.',
        inTiles: true,
      },
      ...(bySquadOrTeam ? [bySquadOrTeam] : []),
    ],
    footnote:
      'Under 18 is worked out from the date of birth, or from the admin’s “Under 18” choice when no date of birth is recorded. “Not verified” means the guardian hasn’t been checked with their in-app code or against PlayHQ. Consent is given by a verified parent or guardian in the app; until it is, the athlete’s coaches, physios and the committee don’t see their check-ins or injuries. Check-in consent isn’t asked for, or counted as missing, while Daily check-ins is off. Code of conduct shows this season’s acceptance, by a verified parent or guardian when one is linked; “Not asked” means the club hasn’t linked its code of conduct. Record views counts each time someone other than the athlete or their guardians opened their injuries, injury documents, check-ins, game goals, season KPIs or member record in the last 12 months; each athlete’s page lists who.',
  };
}

// ---------------------------------------------------------------------------
// The code of conduct
// ---------------------------------------------------------------------------

/** A member on a season's code of conduct report, from `admin_conduct_report`. */
export type ConductReportRow = ConductStatus & {
  /** A parent or guardian accepted for them. */
  accepted_for_child: boolean;
  policy_version: string | null;
};

/**
 * Who has accepted the club's code of conduct for a season, adults and under
 * 18s alike (REG-2). An earlier season has only who accepted: who was asked
 * then isn't kept.
 */
export function conductReport(
  seasonName: string,
  allRows: ConductReportRow[],
  thisSeason: boolean,
  scope: ReportScope = WHOLE_CLUB,
): Report {
  const covers = inScope(scope);
  const rows = allRows
    .filter((r) => covers(r.profile_id))
    .map((r) => ({ ...r, name: r.full_name ?? 'Unnamed member' }))
    .sort(byName);
  const columns = [
    { label: 'Member', width: 1.5 },
    { label: 'Role', width: 1 },
    { label: 'Under 18', width: 0.6 },
    { label: 'Accepted', width: 0.9 },
    { label: 'Accepted by', width: 1.3 },
    { label: 'Version', width: 0.7 },
  ];
  const row = (r: (typeof rows)[number]): ReportRow => ({
    cells: [
      r.name,
      roleLabels[r.role as AppRole] ?? r.role,
      r.under_18 ? 'Yes' : '',
      r.accepted_at
        ? localDay(r.accepted_at)
        : r.waiting_for_guardian
          ? 'Waiting for a verified parent or guardian'
          : 'Not yet',
      r.accepted_at
        ? `${r.accepted_by_name ?? 'A former member'}${r.accepted_for_child ? ' (parent or guardian)' : ''}`
        : '',
      r.policy_version ?? '',
    ],
    flag: !r.accepted_at,
    open: memberLink(r.profile_id),
  });
  const accepted = rows.filter((r) => r.accepted_at);
  const toAccept = rows.filter((r) => !r.accepted_at);
  const list = (shown: typeof rows, empty: string): ReportList => ({ columns, rows: shown.map(row), empty });
  const places = placesOf(scope.placements);
  const bySquadOrTeam = groupSection(scope, rows, (r) => places(r.profile_id), thisSeason ? 'Asked' : 'Accepted', [
    ...(thisSeason
      ? [
          { label: 'Accepted', counts: (r: (typeof rows)[number]) => !!r.accepted_at },
          { label: 'Still to accept', counts: (r: (typeof rows)[number]) => !r.accepted_at, problem: true },
        ]
      : []),
  ]);

  return {
    title: 'Code of conduct',
    subtitle: `Acceptances for ${seasonName}${scopeLine(scope)}`,
    clear: thisSeason && rows.length ? 'Everyone asked has accepted it' : undefined,
    stats: [
      ...(thisSeason ? [{ label: 'Members asked', value: rows.length, list: list(rows, 'Nobody is asked to accept it.') }] : []),
      { label: 'Accepted', value: accepted.length, list: list(accepted, 'Nobody has accepted it.') },
      ...(thisSeason
        ? [
            { label: 'Still to accept', needs: 'still to accept', value: toAccept.length, list: list(toAccept, 'Everyone asked has accepted it.') },
            {
              label: 'Waiting for a verified parent',
              value: toAccept.filter((r) => r.waiting_for_guardian).length,
              list: list(
                toAccept.filter((r) => r.waiting_for_guardian),
                'Nobody is waiting for a parent or guardian to be verified.',
              ),
            },
          ]
        : []),
    ],
    sections: [
      ...(thisSeason
        ? [
            {
              title: 'Still to accept',
              columns,
              rows: toAccept.map(row),
              empty: rows.length > 0 ? 'Everyone asked has accepted it.' : 'Nobody is asked to accept it.',
              inTiles: true,
            },
          ]
        : []),
      ...(bySquadOrTeam ? [bySquadOrTeam] : []),
      { title: 'Accepted', columns, rows: accepted.map(row), empty: 'Nobody has accepted it.', inTiles: true },
    ],
    footnote: thisSeason
      ? 'Every member accepts the club’s code of conduct once a season in the app, while the club asks for it. A verified parent or guardian accepts for an under 18. Guests and temporary helpers aren’t asked.'
      : 'Who accepted the code of conduct that season. Who was asked and didn’t accept isn’t kept once a season is over.',
  };
}

// ---------------------------------------------------------------------------
// The policy and conflict registers
// ---------------------------------------------------------------------------

const reviewLabels = { overdue: 'Overdue for review', due: 'Due within 30 days', later: 'Up to date' } as const;

/** The policy register as a PDF: every policy, soonest review first (REG-4). */
export function policyRegisterReport(policies: RegisterPolicy[], today: string): Report {
  const state = (p: RegisterPolicy) => reviewState(p.review_on, today);
  const rows = [...policies].sort((a, b) => a.review_on.localeCompare(b.review_on) || a.title.localeCompare(b.title));
  return {
    title: 'Policy register',
    subtitle: `The club’s policies on ${formatDateString(today)}`,
    landscape: true,
    clear: rows.length ? 'No policy is overdue' : undefined,
    stats: [
      { label: 'Policies', value: rows.length },
      { label: 'Overdue for review', needs: 'overdue for review', value: rows.filter((p) => state(p) === 'overdue').length },
      { label: 'Due within 30 days', value: rows.filter((p) => state(p) === 'due').length },
      { label: 'With no owner', needs: 'with no owner', value: rows.filter((p) => !p.owner_id).length },
    ],
    sections: [
      {
        title: 'Policies',
        note: 'Red: overdue for review, or with nobody to review it.',
        columns: [
          { label: 'Policy', width: 1.6 },
          { label: 'Version', width: 0.6 },
          { label: 'Owner', width: 1.1 },
          { label: 'Next review', width: 0.9 },
          { label: 'Status', width: 1 },
          { label: 'Last reviewed', width: 1.2 },
          { label: 'Link', width: 1.8 },
          { label: 'Notes', width: 1.6 },
        ],
        rows: rows.map((p) => ({
          cells: [
            p.title,
            p.version ?? '',
            p.owner_name ?? 'Nobody yet',
            formatDateString(p.review_on),
            reviewLabels[state(p)],
            p.last_reviewed_at
              ? `${localDay(p.last_reviewed_at)}${p.last_reviewed_by_name ? `\nby ${p.last_reviewed_by_name}` : ''}`
              : 'Never',
            p.link ?? '',
            p.notes ?? '',
          ],
          flag: state(p) === 'overdue' || !p.owner_id,
        })),
        empty: 'No policies in the register yet.',
      },
    ],
  };
}

/** A season's conflict-of-interest register as a PDF (REG-5). */
export function conflictRegisterReport(seasonName: string, rows: ConflictRow[], thisSeason: boolean): Report {
  const withConflict = rows.filter((r) => r.declared && r.has_conflict);
  const none = rows.filter((r) => r.declared && !r.has_conflict);
  const toDeclare = rows.filter((r) => !r.declared);
  const columns = [
    { label: 'Name', width: 1.2 },
    { label: 'Roles', width: 1.2 },
    { label: 'Conflict', width: 2.6 },
    { label: 'Declared', width: 1.2 },
  ];
  const row = (r: ConflictRow): ReportRow => ({
    cells: [
      r.name ?? 'Former member',
      r.roles.map((role) => roleLabels[role]).join(', '),
      r.declared ? (r.has_conflict ? (r.details ?? 'Declared, with no details') : 'None') : 'Not declared yet',
      r.declared_at
        ? `${localDay(r.declared_at)}${r.changed_by_name ? `\nchanged by ${r.changed_by_name}` : ''}`
        : '',
    ],
    flag: !r.declared,
  });
  return {
    title: 'Conflicts of interest',
    subtitle: `Declarations by committee members and coaches for ${seasonName}`,
    landscape: true,
    stats: [
      { label: 'Declared a conflict', value: withConflict.length },
      { label: 'Declared none', value: none.length },
      ...(thisSeason ? [{ label: 'Still to declare', needs: 'still to declare', value: toDeclare.length }] : []),
    ],
    sections: [
      { title: 'Declared a conflict', columns, rows: withConflict.map(row), empty: 'Nobody declared a conflict.' },
      ...(thisSeason
        ? [{ title: 'Still to declare', columns, rows: toDeclare.map(row), empty: 'Everyone has declared this season.' }]
        : []),
      { title: 'Declared none', columns, rows: none.map(row), empty: 'Nobody declared none.' },
    ],
    footnote: thisSeason
      ? undefined
      : 'Only who declared that season. Who was asked and didn’t declare isn’t kept once a season is over.',
  };
}

// ---------------------------------------------------------------------------
// Integrity training
// ---------------------------------------------------------------------------

export type CourseProgress = {
  name: string;
  due_on: string;
  members: {
    profile_id: string;
    full_name: string | null;
    status: 'to_do' | 'submitted' | 'approved' | 'sent_back';
    completed_on: string | null;
    reviewed_by_name: string | null;
    reviewed_at: string | null;
  }[];
};

const courseStatusLabels = {
  to_do: 'To do',
  submitted: 'Waiting to be checked',
  approved: 'Approved',
  sent_back: 'Sent back',
};

export function integrityReport(
  seasonName: string,
  allCourses: CourseProgress[],
  today: string,
  scope: ReportScope = WHOLE_CLUB,
): Report {
  const covers = inScope(scope);
  const courses = allCourses.map((c) => ({ ...c, members: c.members.filter((m) => covers(m.profile_id)) }));
  const people = new Map<string, { id: string; name: string; outstanding: string[]; overdue: boolean }>();
  for (const course of courses) {
    for (const m of course.members) {
      const person = people.get(m.profile_id) ?? {
        id: m.profile_id,
        name: m.full_name ?? 'Unnamed member',
        outstanding: [],
        overdue: false,
      };
      if (m.status !== 'approved') {
        person.outstanding.push(
          m.status === 'to_do' ? course.name : `${course.name} (${courseStatusLabels[m.status].toLowerCase()})`,
        );
        if (course.due_on < today) person.overdue = true;
      }
      people.set(m.profile_id, person);
    }
  }
  const everyone = [...people.values()].sort(byName);
  const outstanding = everyone.filter((p) => p.outstanding.length > 0);
  const personColumns = [
    { label: 'Member', width: 1 },
    { label: 'Courses not yet approved', width: 2 },
  ];
  const personRow = (p: (typeof everyone)[number]): ReportRow => ({
    cells: [p.name, p.outstanding.join('\n') || 'All approved'],
    flag: p.overdue,
    open: memberLink(p.id),
  });
  const people_ = (list: typeof everyone, empty: string): ReportList => ({
    columns: personColumns,
    rows: list.map(personRow),
    note: 'Red: past the due date for at least one course.',
    empty,
  });

  const places = placesOf(scope.placements);
  const bySquadOrTeam = groupSection(scope, everyone, (p) => places(p.id), 'Must complete one', [
    { label: 'All done', counts: (p) => p.outstanding.length === 0 },
    { label: 'Still to finish', counts: (p) => p.outstanding.length > 0 },
    { label: 'Past a due date', counts: (p) => p.overdue, problem: true },
  ]);

  return {
    title: 'Integrity training',
    subtitle: `Sports Integrity Australia courses for ${seasonName}${scopeLine(scope)}`,
    clear: everyone.length ? 'Everyone has finished their training' : undefined,
    stats: [
      { label: 'Courses', value: courses.length },
      {
        label: 'Members who must complete one',
        value: everyone.length,
        list: people_(everyone, 'Nobody has to complete a course.'),
      },
      {
        label: 'All done',
        value: everyone.length - outstanding.length,
        list: people_(
          everyone.filter((p) => p.outstanding.length === 0),
          'Nobody has finished yet.',
        ),
      },
      {
        label: 'Still to finish',
        needs: 'still to finish',
        value: outstanding.length,
        list: people_(outstanding, 'Everyone has finished their training.'),
      },
      {
        label: 'Past a due date',
        needs: 'past a due date',
        value: outstanding.filter((p) => p.overdue).length,
        list: people_(
          outstanding.filter((p) => p.overdue),
          'Nobody is past a due date.',
        ),
      },
    ],
    sections: [
      {
        title: 'Still to finish',
        note: 'Red: past the due date for at least one course.',
        columns: [
          { label: 'Member', width: 1 },
          { label: 'Courses not yet approved', width: 2 },
        ],
        rows: outstanding.map((p) => ({
          cells: [p.name, p.outstanding.join('\n')],
          flag: p.overdue,
          open: memberLink(p.id),
        })),
        empty: 'Everyone has finished their training.',
        inTiles: true,
      },
      ...(bySquadOrTeam ? [bySquadOrTeam] : []),
      ...courses.map((course) => {
        const approved = course.members.filter((m) => m.status === 'approved').length;
        return {
          title: course.name,
          note: `Due ${formatDateString(course.due_on)} · ${approved} of ${course.members.length} approved`,
          columns: [
            { label: 'Member', width: 1.4 },
            { label: 'Status', width: 1.2 },
            { label: 'Completed', width: 0.9 },
            { label: 'Checked by', width: 1.3 },
          ],
          rows: [...course.members]
            .sort((a, b) => (a.full_name ?? '').localeCompare(b.full_name ?? ''))
            .map((m) => ({
              cells: [
                m.full_name ?? 'Unnamed member',
                courseStatusLabels[m.status],
                formatDate(m.completed_on),
                m.reviewed_by_name && m.status !== 'submitted'
                  ? `${m.reviewed_by_name}${m.reviewed_at ? `, ${formatDate(clubDay(m.reviewed_at))}` : ''}`
                  : '',
              ],
              flag: m.status !== 'approved' && course.due_on < today,
              open: memberLink(m.profile_id),
            })),
          empty: 'Nobody has to complete it.',
        };
      }),
    ],
    footnote: 'Approved means a committee member or admin has checked the certificate.',
  };
}

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------

export type AttendanceSessionRow = {
  id: string;
  club_wide: boolean;
  team_id: string | null;
  team_name: string;
  name: string;
  held_at: string;
  taken_by_name: string | null;
};

export type AttendanceMarkRow = {
  session_id: string;
  profile_id: string;
  present: boolean;
  /** The member's name, kept on the mark once their account is deleted. */
  member_name?: string | null;
};

/**
 * A reported absence overlapping the report's period (absence_report_details):
 * its reason from the club's list and who reported it, with the details they
 * typed, if any (absence_report_typed_details).
 */
export type AbsenceReportRow = {
  id: string;
  athlete_id: string;
  from_day: string;
  to_day: string;
  category: string | null;
  /** The reason's place in the club's list. */
  category_order: number | null;
  details?: string | null;
  reported_as: 'athlete' | 'guardian';
  reported_at: string;
  withdrawn_at: string | null;
};

/**
 * An athlete marked absent at a session (attendance_absence_marks), with the
 * absence reported before the register was taken that explains it, or one
 * reported afterwards, which doesn't (ATT-9).
 */
export type AbsenceMarkRow = {
  session_id: string;
  athlete_id: string;
  explained_by: string | null;
  reported_late_by: string | null;
};

/** The day an athlete was added to a squad or team (athlete_team_joins). */
export type TeamJoinRow = { athlete_id: string; team_id: string; joined_on: string };

/**
 * Leaves out absences from before an athlete joined (ATT-11): an absent mark
 * at a squad's or team's session held before the athlete was added to it, and
 * the days of a reported absence before the athlete joined the first of the
 * report's squads and teams (`teamIds`, or every one when null). An athlete
 * with no joining day for a group, and whole-club sessions, are left as they
 * are. Present marks always count: the athlete came.
 */
export function leaveOutBeforeJoining(
  sessions: AttendanceSessionRow[],
  marks: AttendanceMarkRow[],
  absences: AbsenceReportRow[],
  joins: TeamJoinRow[],
  teamIds: Set<string> | null,
) {
  const joined = new Map(joins.map((j) => [`${j.team_id}:${j.athlete_id}`, j.joined_on]));
  const sessionById = new Map(sessions.map((s) => [s.id, s]));
  const keptMarks = marks.filter((m) => {
    if (m.present) return true;
    const s = sessionById.get(m.session_id);
    if (!s || s.club_wide || !s.team_id) return true;
    const on = joined.get(`${s.team_id}:${m.profile_id}`);
    return !on || clubDay(s.held_at) >= on;
  });
  const first = new Map<string, string>();
  for (const j of joins) {
    if (teamIds && !teamIds.has(j.team_id)) continue;
    const was = first.get(j.athlete_id);
    if (!was || j.joined_on < was) first.set(j.athlete_id, j.joined_on);
  }
  const keptAbsences = absences.flatMap((a) => {
    const on = first.get(a.athlete_id);
    if (!on || a.from_day >= on) return [a];
    if (a.to_day < on) return [];
    return [{ ...a, from_day: on }];
  });
  return { marks: keptMarks, absences: keptAbsences };
}

/** How many sessions fit across a landscape page beside the athlete and totals. */
export const SESSIONS_PER_PAGE = 12;

const NO_REASON = 'Not given (reported before reasons)';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-06" as "6 Dec". */
function shortDate(day: string) {
  const [, month, date] = day.split('-').map(Number);
  return `${date} ${MONTHS[month - 1]}`;
}

/** A session's club day as "6 Dec". */
function shortDay(iso: string) {
  return shortDate(clubDay(iso));
}

function daysLabel(from: string, to: string) {
  return from === to ? formatDateString(from) : `${formatDateString(from)} to ${formatDateString(to)}`;
}

function reportedLabel(a: AbsenceReportRow) {
  const who = a.reported_as === 'guardian' ? 'Parent or guardian' : 'Athlete';
  return `${who}, ${shortDay(a.reported_at)}`;
}

/** The details typed with an absence, in quote marks: under its reason in the PDF, after it on screen. */
function withDetails(label: string, a: AbsenceReportRow) {
  const details = a.details?.replace(/\s+/g, ' ').trim();
  return details ? `${label}\n“${details}”` : label;
}

function reasonLabel(a: AbsenceReportRow) {
  const reason = a.category ?? NO_REASON;
  return withDetails(a.withdrawn_at ? `${reason} (withdrawn ${shortDay(a.withdrawn_at)})` : reason, a);
}

export function rateLabel(present: number, total: number) {
  return total === 0 ? '' : `${Math.round((present / total) * 100)}%`;
}

type Mark = 'present' | 'explained' | 'unexplained';

/** P, E or U in a session's column; a dash where the athlete wasn't on that register. */
const MARK_LETTER: Record<Mark, string> = { present: 'P', explained: 'E', unexplained: 'U' };

export function attendanceReport(
  periodLabel: string,
  groupsLabel: string,
  sessions: AttendanceSessionRow[],
  marks: AttendanceMarkRow[],
  names: Map<string, string>,
  absences?: { rows: AbsenceReportRow[]; marks: AbsenceMarkRow[] },
  /** The squads and teams in the report, so ones with no attendance taken show too. */
  chosen: ReportGroup[] = [],
): Report {
  const groupOf = (s: AttendanceSessionRow) => (s.club_wide ? 'Whole club' : s.team_name);
  const ordered = [...sessions].sort((a, b) => a.held_at.localeCompare(b.held_at));
  const sessionById = new Map(ordered.map((s) => [s.id, s]));
  const groups = [...new Set(ordered.map(groupOf))];
  const sessionLabel = (s: AttendanceSessionRow) => `${shortDay(s.held_at)} ${s.name}`;

  const reports = new Map((absences?.rows ?? []).map((a) => [a.id, a]));
  const why = new Map(
    (absences?.marks ?? []).map((m) => [`${m.session_id}:${m.athlete_id}`, m]),
  );
  /** A mark as present, or an absence explained or not, with the reports behind it. */
  const kindOf = (m: AttendanceMarkRow) => {
    if (m.present) return { kind: 'present' as Mark };
    const found = why.get(`${m.session_id}:${m.profile_id}`);
    const explainedBy = found?.explained_by ? reports.get(found.explained_by) : undefined;
    const lateBy = found?.reported_late_by ? reports.get(found.reported_late_by) : undefined;
    return explainedBy
      ? { kind: 'explained' as Mark, report: explainedBy }
      : { kind: 'unexplained' as Mark, late: lateBy };
  };

  const deleted = new Set(marks.filter((m) => m.member_name).map((m) => m.profile_id));
  const nameOf = (id: string) => {
    const kept = marks.find((m) => m.profile_id === id && m.member_name)?.member_name;
    return names.get(id) ?? (kept ? `${kept} (deleted)` : 'Unnamed member');
  };
  // A deleted member has no page to open.
  const linkOf = (id: string) => (deleted.has(id) ? undefined : memberLink(id));

  const counts = (list: AttendanceMarkRow[]) => {
    const c = { present: 0, explained: 0, unexplained: 0 };
    for (const m of list) c[kindOf(m).kind] += 1;
    return c;
  };
  const all = counts(marks);

  // Sessions
  const sessionColumns = [
    { label: 'Date', width: 1.1 },
    { label: 'Squad or team', width: 1.2 },
    { label: 'Session', width: 1.6 },
    { label: 'Present', width: 0.7 },
    { label: 'Explained', width: 0.8 },
    { label: 'Unexplained', width: 0.9 },
    { label: 'Rate', width: 0.6 },
    { label: 'Taken by', width: 1.2 },
  ];
  const sessionRows = ordered.map((s) => {
    const own = marks.filter((m) => m.session_id === s.id);
    const c = counts(own);
    return {
      cells: [
        localDay(s.held_at),
        groupOf(s),
        s.name,
        String(c.present),
        String(c.explained),
        String(c.unexplained),
        rateLabel(c.present, own.length),
        s.taken_by_name ?? '',
      ],
      open: { pathname: '/attendance/[id]', params: { id: s.id } },
    };
  });

  // Each athlete's totals in some sessions, by name.
  const totalColumns = [
    { label: 'Present', width: 0.8 },
    { label: 'Explained', width: 0.9 },
    { label: 'Unexplained', width: 1 },
    { label: 'Attendance', width: 1 },
  ];
  const athletesIn = (list: AttendanceSessionRow[]) => {
    const ids = new Set(list.map((s) => s.id));
    const byAthlete = new Map<string, AttendanceMarkRow[]>();
    for (const m of marks) {
      if (!ids.has(m.session_id)) continue;
      byAthlete.set(m.profile_id, [...(byAthlete.get(m.profile_id) ?? []), m]);
    }
    return [...byAthlete.entries()]
      .map(([id, own]) => ({ id, name: nameOf(id), own, c: counts(own) }))
      .sort(byName);
  };
  const totalCells = (a: { own: AttendanceMarkRow[]; c: ReturnType<typeof counts> }) => [
    String(a.c.present),
    String(a.c.explained),
    String(a.c.unexplained),
    rateLabel(a.c.present, a.own.length),
  ];
  /** On screen: each athlete's totals and the sessions they missed, with why. */
  const awayLines = (own: AttendanceMarkRow[]) =>
    own
      .filter((m) => !m.present)
      .map((m) => ({ m, s: sessionById.get(m.session_id)! }))
      .sort((a, b) => a.s.held_at.localeCompare(b.s.held_at))
      .map(({ m, s }) => {
        const k = kindOf(m);
        return `${sessionLabel(s)} (${k.kind === 'explained' ? (k.report!.category ?? NO_REASON) : 'unexplained'})`;
      })
      .join('\n');
  const tallyColumns = [{ label: 'Athlete', width: 2 }, ...totalColumns, { label: 'Away', width: 2 }];
  const tallyRows = (list: AttendanceSessionRow[]): ReportRow[] =>
    athletesIn(list).map((a) => ({
      cells: [a.name, ...totalCells(a), awayLines(a.own)],
      flag: a.c.unexplained > 0,
      open: linkOf(a.id),
    }));

  /** In the PDF: a column per session, then the totals, a page's worth of sessions at a time. */
  const gridSections = (group: string, list: AttendanceSessionRow[]): ReportSection[] => {
    const athletes = athletesIn(list);
    const pages: AttendanceSessionRow[][] = [];
    for (let i = 0; i < list.length; i += SESSIONS_PER_PAGE) pages.push(list.slice(i, i + SESSIONS_PER_PAGE));
    return pages.map((page, p) => {
      const last = p === pages.length - 1;
      const first = p * SESSIONS_PER_PAGE + 1;
      return {
        title: pages.length > 1 ? `${group}, sessions ${first} to ${first + page.length - 1} of ${list.length}` : group,
        note: `${list.length} ${list.length === 1 ? 'session' : 'sessions'}. P present, E explained absence, U unexplained absence, – not on that register.${last ? ' Red: at least one unexplained absence.' : ''}`,
        columns: [
          { label: 'Athlete', width: 2.2 },
          ...page.map((s) => ({ label: `${shortDay(s.held_at)}\n${s.name.slice(0, 24)}`, width: 0.75 })),
          ...(last ? totalColumns : []),
        ],
        rows: athletes.map((a) => ({
          cells: [
            a.name,
            ...page.map((s) => {
              const m = a.own.find((x) => x.session_id === s.id);
              return m ? MARK_LETTER[kindOf(m).kind] : '–';
            }),
            ...(last ? totalCells(a) : []),
          ],
          flag: last && a.c.unexplained > 0,
        })),
        empty: 'No athletes marked.',
        only: 'pdf' as const,
      };
    });
  };

  // Absences at sessions, explained or not.
  const absent = marks
    .filter((m) => !m.present && sessionById.has(m.session_id))
    .map((m) => ({ m, s: sessionById.get(m.session_id)!, k: kindOf(m), name: nameOf(m.profile_id) }))
    .sort((a, b) => a.s.held_at.localeCompare(b.s.held_at) || a.name.localeCompare(b.name));
  const absentColumns = [
    { label: 'Athlete', width: 1.5 },
    { label: 'Date', width: 1.1 },
    { label: 'Squad or team', width: 1.1 },
    { label: 'Session', width: 1.3 },
    { label: 'Absence', width: 1 },
    { label: 'Reason', width: 1.8 },
    { label: 'Reported', width: 1.3 },
  ];
  const absentRow = ({ m, s, k, name }: (typeof absent)[number]): ReportRow => ({
    cells: [
      name,
      localDay(s.held_at),
      groupOf(s),
      s.name,
      k.kind === 'explained' ? 'Explained' : 'Unexplained',
      k.kind === 'explained'
        ? reasonLabel(k.report!)
        : k.late
          ? withDetails(`Reported after the register: ${k.late.category ?? NO_REASON}`, k.late)
          : 'None reported',
      k.kind === 'explained' ? reportedLabel(k.report!) : k.late ? reportedLabel(k.late) : '',
    ],
    flag: k.kind === 'unexplained',
    open: linkOf(m.profile_id),
  });
  const explainedRows = absent.filter((a) => a.k.kind === 'explained').map(absentRow);
  const unexplainedRows = absent.filter((a) => a.k.kind === 'unexplained').map(absentRow);

  // Reported absences: the ones still standing, and any withdrawn after explaining a session.
  const used = new Set(absent.flatMap((a) => (a.k.report ? [a.k.report.id] : [])));
  const shown = (absences?.rows ?? [])
    .filter((a) => !a.withdrawn_at || used.has(a.id))
    .map((a) => ({ a, name: nameOf(a.athlete_id) }))
    .sort((x, y) => x.a.from_day.localeCompare(y.a.from_day) || x.name.localeCompare(y.name));
  const missedBy = (a: AbsenceReportRow) =>
    absent
      .filter((x) => x.k.report?.id === a.id || x.k.late?.id === a.id)
      .map((x) => `${sessionLabel(x.s)} (${x.k.report?.id === a.id ? 'explained' : 'reported after the register'})`);
  const reportColumns = [
    { label: 'Athlete', width: 1.5 },
    { label: 'Days away', width: 1.6 },
    { label: 'Reason', width: 1.6 },
    { label: 'Reported', width: 1.3 },
    { label: 'Sessions missed', width: 2.2 },
  ];
  const reportRows: ReportRow[] = shown.map(({ a, name }) => {
    const missed = missedBy(a);
    return {
      cells: [name, daysLabel(a.from_day, a.to_day), reasonLabel(a), reportedLabel(a), missed.length ? missed.join('\n') : 'None in this report'],
      open: linkOf(a.athlete_id),
    };
  });

  // By reason, naming the athletes.
  const reasons = new Map<string | null, { order: number; rows: typeof shown }>();
  for (const row of shown) {
    const r = reasons.get(row.a.category) ?? {
      order: row.a.category === null ? Infinity : (row.a.category_order ?? 0),
      rows: [],
    };
    r.rows.push(row);
    reasons.set(row.a.category, r);
  }
  const reasonRows: ReportRow[] = [...reasons.entries()]
    .sort(([a, x], [b, y]) => x.order - y.order || (a ?? '').localeCompare(b ?? ''))
    .map(([category, { rows }]) => {
      const ids = new Set(rows.map((r) => r.a.id));
      return {
        cells: [
          category ?? NO_REASON,
          [...new Set(rows.map((r) => r.name))].sort((a, b) => a.localeCompare(b)).join(', '),
          String(rows.length),
          String(absent.filter((x) => x.k.report && ids.has(x.k.report.id)).length),
        ],
      };
    });
  const reasonColumns = [
    { label: 'Reason', width: 1.6 },
    { label: 'Athletes', width: 3 },
    { label: 'Reports', width: 0.7 },
    { label: 'Sessions explained', width: 1 },
  ];

  const explainedList = {
    columns: absentColumns,
    rows: explainedRows,
    note: 'Reported by the athlete or a parent or guardian before the register was taken.',
    empty: 'No explained absences in this period.',
  };
  const unexplainedList = {
    columns: absentColumns,
    rows: unexplainedRows,
    note: 'Marked absent with no absence reported before the register was taken. A report made later shows beside it but doesn’t change it.',
    empty: 'No unexplained absences in this period.',
  };

  // Every squad and team in the report. One with no register of its own isn't
  // a gap when its teams have them, as a squad's teams train on their own.
  const takenColumns = [
    { label: 'Squad or team', width: 2 },
    { label: 'Sessions', width: 0.8 },
    { label: 'Latest', width: 1.2 },
    { label: 'Attendance', width: 0.9 },
  ];
  const taken = chosen.map((g) => {
    const own = ordered.filter((s) => s.team_id === g.id);
    const ids = new Set(own.map((s) => s.id));
    const ownMarks = marks.filter((m) => ids.has(m.session_id));
    const inTeams = ordered.some((s) => !!s.team_id && g.teamIds.includes(s.team_id));
    return {
      cells: [
        g.name,
        String(own.length),
        own.length > 0 ? localDay(own[own.length - 1].held_at) : inTeams ? 'Taken by its teams' : 'None taken',
        rateLabel(counts(ownMarks).present, ownMarks.length),
      ],
      flag: !inTeams,
    };
  });
  const noneTaken = taken.filter((g) => g.flag);

  return {
    title: 'Attendance',
    subtitle: `${periodLabel} · ${groupsLabel}`,
    landscape: true,
    headline: sessions.length
      ? `${rateLabel(all.present, marks.length) || 'No'} attendance over ${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`
      : 'No attendance taken',
    stats: [
      {
        label: 'Sessions',
        value: sessions.length,
        list: { columns: sessionColumns, rows: sessionRows, empty: 'No attendance taken in this period.' },
      },
      {
        label: 'Athletes',
        value: new Set(marks.map((m) => m.profile_id)).size,
        list: {
          columns: tallyColumns,
          rows: tallyRows(ordered),
          note: 'Across every squad and team in the report.',
          empty: 'No athletes marked.',
        },
      },
      { label: 'Attendance', value: rateLabel(all.present, marks.length) || '–' },
      { label: 'Present', value: all.present },
      ...(absences
        ? [
            { label: 'Explained absences', value: explainedRows.length, list: explainedList },
            { label: 'Unexplained absences', value: unexplainedRows.length, list: unexplainedList },
            {
              label: 'Reported absences',
              value: reportRows.length,
              list: {
                columns: reportColumns,
                rows: reportRows,
                note: 'Each absence the athlete or a parent or guardian reported, overlapping this period, with the sessions it covered.',
                empty: 'No absences reported in this period.',
              },
            },
          ]
        : [{ label: 'Absent', value: all.explained + all.unexplained }]),
      ...(chosen.length > 0
        ? [
            {
              label: 'Squads and teams with none taken',
              value: noneTaken.length,
              list: {
                columns: takenColumns,
                rows: noneTaken,
                note: 'No attendance was taken in this period.',
                empty: 'Every squad and team has attendance taken in this period.',
              },
            },
          ]
        : []),
    ],
    sections: [
      ...(chosen.length > 0
        ? [
            {
              title: 'By squad or team',
              note: 'Red: no attendance taken in this period.',
              columns: takenColumns,
              rows: taken,
            },
          ]
        : []),
      ...groups.flatMap((group) => {
        const list = ordered.filter((s) => groupOf(s) === group);
        return [
          {
            title: group,
            note: `${list.length} ${list.length === 1 ? 'session' : 'sessions'}`,
            columns: tallyColumns,
            rows: tallyRows(list),
            empty: 'No athletes marked.',
            only: 'screen' as const,
          },
          ...gridSections(group, list),
        ];
      }),
      {
        title: 'Sessions',
        columns: sessionColumns,
        rows: sessionRows,
        empty: 'No attendance taken in this period.',
        inTiles: true,
      },
      ...(absences
        ? [
            {
              title: 'Absences at sessions',
              note: 'Every athlete marked absent. Explained: reported before the register was taken. Unexplained: nothing reported before then.',
              columns: absentColumns,
              rows: [...absent.map(absentRow)],
              empty: 'Nobody was marked absent in this period.',
              inTiles: true,
            },
            {
              title: 'Reported absences',
              note: 'Each absence the athlete or a parent or guardian reported, overlapping this period',
              columns: reportColumns,
              rows: reportRows,
              empty: 'No absences reported in this period.',
              inTiles: true,
            },
            {
              title: 'Absences by reason',
              note: 'The reported absences above, by the reason chosen from the club’s list',
              columns: reasonColumns,
              rows: reasonRows,
              empty: 'No absences reported in this period.',
            },
          ]
        : []),
    ],
    footnote: `Attendance is the share of marks that were Present (${all.present} of ${marks.length}); every mark is Present, an explained absence or an unexplained one. An absence is explained when the athlete or a parent or guardian reported it before the coach took the register. It is locked in when the coach marks the athlete absent: a report made later doesn’t change it, and withdrawing one later doesn’t either. Words in quote marks are the details the athlete or their parent or guardian typed.`,
  };
}

// ---------------------------------------------------------------------------
// Award results
// ---------------------------------------------------------------------------

export type VoteBreakdownRow = {
  team_id: string | null;
  fixture_id: string | null;
  fixture_label: string | null;
  starts_at: string | null;
  preseason: boolean;
  nominee_key: string;
  nominee_name: string;
  rank: number;
  votes: number;
  points: number;
};

export type TurnoutRow = {
  team_id: string | null;
  fixture_id: string | null;
  fixture_label: string | null;
  starts_at: string | null;
  preseason: boolean;
  ballots: number;
  voters: number;
};

const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`;

/** Standings for one group, worked out the same way as `award_results`. */
export function standings(rows: VoteBreakdownRow[], places: number, preseasonWeight: number) {
  const tallies = new Map<
    string,
    { name: string; pre: number; main: number; votes: number; byRank: number[] }
  >();
  for (const r of rows) {
    const t = tallies.get(r.nominee_key) ?? {
      name: r.nominee_name,
      pre: 0,
      main: 0,
      votes: 0,
      byRank: Array.from({ length: places }, () => 0),
    };
    if (r.preseason) t.pre += r.points;
    else t.main += r.points;
    t.votes += r.votes;
    // A score card has no places: its rank is only the order on the card.
    if (places > 0) t.byRank[r.rank - 1] = (t.byRank[r.rank - 1] ?? 0) + r.votes;
    tallies.set(r.nominee_key, t);
  }
  const list = [...tallies.values()];
  const totalPre = list.reduce((s, t) => s + t.pre, 0);
  const totalMain = list.reduce((s, t) => s + t.main, 0);
  const scored = list.map((t) => ({
    ...t,
    score:
      preseasonWeight > 0
        ? Math.round(
            (preseasonWeight * (totalPre ? t.pre / totalPre : 0) +
              (100 - preseasonWeight) * (totalMain ? t.main / totalMain : 0)) *
              10,
          ) / 10
        : t.pre + t.main,
  }));
  scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  // Equal scores share a place, shown as "=2".
  return scored.map((t, i) => {
    const first = scored.findIndex((s) => s.score === t.score);
    const tied = scored.filter((s) => s.score === t.score).length > 1;
    return { ...t, place: `${tied ? '=' : ''}${first + 1}` };
  });
}

export function awardReport({
  award,
  seasonName,
  summary,
  groups,
  breakdown,
  turnout,
}: {
  award: {
    name: string;
    closes_at: string;
    points: number[];
    by_match: boolean;
    preseason_weight: number;
    // A score card's top score; each nominee's points are then their scores.
    score_max?: number | null;
  };
  seasonName: string;
  summary: string;
  groups: { id: string | null; name: string }[];
  breakdown: VoteBreakdownRow[];
  turnout: TurnoutRow[];
}): Report {
  const scoreCard = !!award.score_max;
  const places = scoreCard ? 0 : award.points.length;
  const weighted = award.preseason_weight > 0;
  const placeColumns = award.points.slice(0, places).map((p, i) => ({
    label: places === 1 ? 'Votes' : `${ordinal(i + 1)} (${p})`,
    width: 0.6,
  }));
  const ballots = turnout.reduce((s, t) => s + t.ballots, 0);
  const sections: Report['sections'] = [];

  for (const group of groups) {
    const rows = breakdown.filter((r) => r.team_id === group.id);
    const rounds = turnout.filter((t) => t.team_id === group.id);
    const table = standings(rows, places, award.preseason_weight);
    const label = groups.length > 1 || group.id ? ` · ${group.name}` : '';
    const groupBallots = rounds.reduce((s, t) => s + t.ballots, 0);

    sections.push({
      title: `Standings${label}`,
      note: award.by_match
        ? `${groupBallots} ${groupBallots === 1 ? 'ballot' : 'ballots'} over ${rounds.filter((r) => !r.preseason).length} matches${rounds.some((r) => r.preseason) ? ' and the preseason vote' : ''}.`
        : rounds[0]
          ? `${rounds[0].ballots} of ${rounds[0].voters} who could vote cast a ballot.`
          : undefined,
      columns: [
        { label: 'Place', width: 0.5 },
        { label: 'Nominee', width: 1.8 },
        { label: weighted ? 'Score' : 'Points', width: 0.7 },
        ...(weighted
          ? [
              { label: 'Preseason points', width: 0.9 },
              { label: 'Match points', width: 0.8 },
            ]
          : []),
        ...(places > 1 ? [{ label: 'Votes', width: 0.6 }] : []),
        ...(scoreCard
          ? [
              { label: 'Scores', width: 0.6 },
              { label: 'Average', width: 0.7 },
            ]
          : []),
        ...placeColumns,
      ],
      rows: table.map((t) => ({
        cells: [
          t.place,
          t.name,
          weighted ? `${t.score.toFixed(1)}%` : String(t.score),
          ...(weighted ? [String(t.pre), String(t.main)] : []),
          ...(places > 1 ? [String(t.votes)] : []),
          ...(scoreCard
            ? [String(t.votes), String(Math.round(((t.pre + t.main) / (t.votes || 1)) * 10) / 10)]
            : []),
          ...t.byRank.map(String),
        ],
      })),
      empty: 'No votes.',
    });

    if (award.by_match && rounds.length > 0) {
      sections.push({
        title: `Match by match${label}`,
        columns: [
          { label: 'Match', width: 1.4 },
          { label: 'Date', width: 0.9 },
          { label: 'Ballots', width: 0.7 },
          { label: 'Points', width: 2.4 },
        ],
        rows: rounds.map((round) => {
          const votes = standings(
            rows.filter(
              (r) => r.fixture_id === round.fixture_id && r.preseason === round.preseason,
            ),
            places,
            0,
          );
          return {
            cells: [
              round.preseason ? 'Preseason vote' : (round.fixture_label ?? 'Match'),
              round.starts_at ? localDay(round.starts_at) : '',
              `${round.ballots} of ${round.voters}`,
              votes.map((v) => `${v.name} ${v.score}`).join(' · ') || 'No votes',
            ],
          };
        }),
      });
    }
  }

  return {
    title: `${award.name} results`,
    subtitle: `${seasonName} · Closed ${localDay(award.closes_at)} · ${summary}`,
    landscape: places > 3 || weighted,
    stats: [
      { label: 'Ballots cast', value: ballots },
      { label: 'Nominees voted for', value: new Set(breakdown.map((r) => r.nominee_key)).size },
      ...(groups.length > 1 ? [{ label: 'Squads and teams', value: groups.length }] : []),
    ],
    sections,
    footnote: scoreCard
      ? `Score card out of ${award.score_max}: points are the total of every score a nominee got, and the average is that total over the number of scores.${weighted ? ` Score is ${award.preseason_weight}% the share of preseason points and ${100 - award.preseason_weight}% the share of match points.` : ''} Ballots are secret: this shows the scores each nominee got, not who gave them.`
      : weighted
        ? `Score is ${award.preseason_weight}% the share of preseason points and ${100 - award.preseason_weight}% the share of match points. Ballots are secret: this shows how many votes each nominee got at each place, not who voted for whom.`
        : 'Ballots are secret: this shows how many votes each nominee got at each place, not who voted for whom.',
  };
}

// ---------------------------------------------------------------------------
// Injuries
// ---------------------------------------------------------------------------

/** How a physio's clearance was accepted for the record, or null when that wasn't needed. */
export function acceptanceLabel(r: Pick<InjuryReportRow, 'acceptance' | 'accepted_by_name'>) {
  if (r.acceptance === 'waiting') return 'Waiting for the committee to accept it';
  if (r.acceptance === 'automatic') return 'Accepted automatically by HQ';
  if (r.acceptance === 'accepted') {
    return r.accepted_by_name ? `Accepted: ${r.accepted_by_name}` : 'Accepted by the committee';
  }
  return null;
}

/** A coach's endorsement to clear, or a physio's clearance to accept for the record. */
export function waitsForCommittee(r: Pick<InjuryReportRow, 'status' | 'acceptance'>) {
  return r.status === 'coach_endorsed' || r.acceptance === 'waiting';
}

/** The admin injury report: injuries still open, then those cleared in the period. */
/**
 * The sentence the injury report opens with: how many aren't cleared and how
 * many wait for the committee. An admin who can't see under 18s' injuries is
 * never told every injury is cleared.
 */
export function injuryHeadline(rows: InjuryReportRow[], under18sLeftOut: boolean): string {
  const open = rows.filter((r) => r.status !== 'cleared').length;
  const waiting = rows.filter(waitsForCommittee).length;
  const parts = [
    open ? `${open} not cleared` : '',
    waiting ? `${waiting} waiting for the committee` : '',
  ].filter(Boolean);
  if (parts.length) return parts.join(', ');
  return under18sLeftOut ? 'Every injury you can see is cleared' : 'Every injury is cleared';
}

/** Each squad's and team's injuries, for the report and its screen. */
export function injuriesByGroup(rows: InjuryReportRow[], scope: ReportScope) {
  return groupSection(scope, rows, (r) => r.team_ids, 'Injuries', [
    { label: 'Not cleared', counts: (r) => r.status !== 'cleared' },
    { label: 'Suspected concussions', counts: (r) => r.concussion },
    { label: 'Under 18', counts: (r) => r.under_18 },
    { label: 'Waiting for the committee', counts: waitsForCommittee },
  ]);
}

export function injuryReport(
  rows: InjuryReportRow[],
  sinceDate: string,
  teams: Team[] = [],
  /** The reader's check has lapsed, so the database gave no under 18s (INJ-9). */
  under18sLeftOut = false,
  /** The chosen squads and teams, and every group to sum up. `rows` are the injuries to show. */
  scope: ReportScope = WHOLE_CLUB,
): Report {
  const columns = [
    { label: 'Athlete', width: 1.3 },
    { label: 'Squad or team', width: 1.1 },
    { label: 'Injury', width: 1.3 },
    { label: 'Injured on', width: 0.9 },
    { label: 'Reported', width: 0.9 },
    { label: 'Status', width: 1.2 },
    { label: 'Restrictions', width: 1.8 },
    { label: 'Expected back', width: 0.9 },
    { label: 'Signed off by', width: 1.3 },
  ];
  const row = (r: InjuryReportRow): ReportRow => ({
    cells: [
      `${r.athlete_name ?? r.athlete_email ?? 'Unnamed member'}${r.athlete_left_at ? ' (left the club)' : ''}${r.under_18 ? '\nUnder 18' : ''}`,
      teamNames(r.team_ids, teams),
      `${r.body_area}${r.concussion ? '\nSuspected concussion' : ''}`,
      formatDate(r.injured_on),
      formatDate(clubDay(r.reported_at)),
      injuryStatusLabels[r.status],
      r.restrictions ?? '',
      formatDate(r.expected_return),
      [
        r.coach_endorsed_by_name ? `Endorsed: ${r.coach_endorsed_by_name}` : '',
        r.cleared_by_name
          ? `Cleared: ${r.cleared_by_name}${r.cleared_at ? `, ${formatDate(clubDay(r.cleared_at))}` : ''}`
          : '',
        acceptanceLabel(r) ?? '',
      ]
        .filter(Boolean)
        .join('\n'),
    ],
    open: { pathname: '/injuries/[id]', params: { id: r.id } },
  });
  const byInjuredOn = (a: InjuryReportRow, b: InjuryReportRow) =>
    b.injured_on.localeCompare(a.injured_on);
  const open = rows.filter((r) => r.status !== 'cleared').sort(byInjuredOn);
  const cleared = rows.filter((r) => r.status === 'cleared').sort(byInjuredOn);
  const all = [...open, ...cleared];
  const figure = (label: string, shown: InjuryReportRow[], empty: string) => ({
    label,
    value: shown.length,
    list: { columns, rows: shown.map(row), empty },
  });

  const bySquadOrTeam = injuriesByGroup(rows, scope);

  return {
    title: 'Injury report',
    subtitle: `Injuries${scopeLine(scope)} reported or cleared since ${formatDateString(sinceDate)}, and every injury not yet cleared${under18sLeftOut ? '. Under 18s are left out, because the admin who made this report can’t see their injuries' : ''}`,
    landscape: true,
    stats: [
      figure('Injuries', all, 'No injuries in this period.'),
      figure('Not cleared', open, 'No injuries waiting to be cleared.'),
      figure('Cleared', cleared, 'No injuries cleared in this period.'),
      figure('Suspected concussions', all.filter((r) => r.concussion), 'No suspected concussions.'),
      figure('Under 18', all.filter((r) => r.under_18), 'No injuries of members under 18.'),
      figure('Waiting for the committee', all.filter(waitsForCommittee), 'Nothing waiting for the committee.'),
    ],
    sections: [
      { title: 'Not cleared', columns, rows: open.map(row), empty: 'No injuries waiting to be cleared.', inTiles: true },
      { title: 'Cleared', columns, rows: cleared.map(row), empty: 'No injuries cleared in this period.', inTiles: true },
      ...(bySquadOrTeam ? [bySquadOrTeam] : []),
    ],
    footnote:
      'Medical documents aren’t included. Open an injury in the app to see its updates and documents.',
  };
}


// ---------------------------------------------------------------------------
// Session plans
// ---------------------------------------------------------------------------

/** A row from `session_plan_report`. */
export type SessionPlanReportRow = {
  id: string;
  team_id: string | null;
  team_name: string;
  title: string;
  session_on: string;
  starts_at: string | null;
  author_name: string;
  author_position: string;
  run_by: string | null;
  has_notes: boolean;
  file_count: number;
  created_at: string;
  edited_at: string | null;
};

/**
 * The admin governance report: which squads and teams have a session plan for
 * which days, who added it and what it holds. `groups` are the chosen squads
 * and teams, so groups without any plan show too.
 */
export function sessionPlanReport(
  periodLabel: string,
  groupsLabel: string,
  rows: SessionPlanReportRow[],
  groups: { id: string; name: string }[],
): Report {
  const content = (r: SessionPlanReportRow) =>
    [
      r.has_notes ? 'Written plan' : '',
      r.file_count > 0 ? `${r.file_count} ${r.file_count === 1 ? 'file' : 'files'}` : '',
    ]
      .filter(Boolean)
      .join(', ') || 'Empty';
  const time = (t: string | null) => (t ? ` ${t.slice(0, 5)}` : '');

  const planColumns = [
    { label: 'Day', width: 1 },
    { label: 'Squad or team', width: 1.3 },
    { label: 'Session', width: 1.6 },
    { label: 'Added by', width: 1.5 },
    { label: 'Run by', width: 1.1 },
    { label: 'Holds', width: 1.1 },
    { label: 'Added', width: 0.9 },
    { label: 'Last changed', width: 0.9 },
  ];
  const planRows: ReportRow[] = [...rows]
    .sort(
      (a, b) =>
        a.session_on.localeCompare(b.session_on) ||
        a.team_name.localeCompare(b.team_name) ||
        (a.starts_at ?? '').localeCompare(b.starts_at ?? ''),
    )
    .map((r) => ({
      flag: !r.has_notes && r.file_count === 0,
      cells: [
        `${formatDate(r.session_on)}${time(r.starts_at)}`,
        r.team_name,
        r.title,
        `${r.author_name}\n${r.author_position}`,
        r.run_by ?? '',
        content(r),
        formatDate(clubDay(r.created_at)),
        r.edited_at ? formatDate(clubDay(r.edited_at)) : '',
      ],
      open: { pathname: '/session-plans/[id]', params: { id: r.id } },
    }));
  const groupColumns = [
    { label: 'Squad or team', width: 2 },
    { label: 'Plans', width: 0.7 },
    { label: 'Days', width: 0.7 },
    { label: 'Latest session', width: 1 },
  ];

  const byGroup = groups.map((g) => {
    const own = rows.filter((r) => r.team_id === g.id);
    const days = new Set(own.map((r) => r.session_on));
    const last = own.map((r) => r.session_on).sort().pop();
    return {
      flag: own.length === 0,
      cells: [g.name, String(own.length), String(days.size), last ? formatDate(last) : 'None'],
    };
  });

  return {
    title: 'Session plans',
    subtitle: `${periodLabel} · ${groupsLabel}`,
    landscape: true,
    headline: rows.length
      ? `${rows.length} session ${rows.length === 1 ? 'plan' : 'plans'}`
      : 'No session plans',
    stats: [
      {
        label: 'Plans',
        value: rows.length,
        list: { columns: planColumns, rows: planRows, empty: 'No session plans in this period.' },
      },
      { label: 'Days with a plan', value: new Set(rows.map((r) => r.session_on)).size },
      {
        label: 'Squads and teams with a plan',
        value: new Set(rows.map((r) => r.team_id ?? r.team_name)).size,
        list: {
          columns: groupColumns,
          rows: byGroup.filter((g) => !g.flag),
          empty: 'No squad or team has a plan in this period.',
        },
      },
    ],
    sections: [
      {
        title: 'By squad or team',
        note: 'Groups in red have no session plan in this period.',
        columns: groupColumns,
        rows: byGroup,
        empty: 'No squads or teams chosen.',
      },
      {
        title: 'Every plan',
        columns: planColumns,
        rows: planRows,
        empty: 'No session plans in this period.',
        inTiles: true,
      },
    ],
    footnote:
      'Plans are counted by the day of the session. The plans themselves aren’t included; open a plan in the app to read it. Plans aren’t matched against the calendar.',
  };
}

// ---------------------------------------------------------------------------
// Season KPIs
// ---------------------------------------------------------------------------

/** One coach's or manager's KPI in a group, or a row with no KPI when none are set. */
export type KpiReportRow = {
  team_id: string;
  team_name: string;
  profile_id: string;
  full_name: string;
  team_role: TeamRole;
  coach_title: CoachTitle | null;
  left_at: string | null;
  kpi_id: string | null;
  format: KpiFormat | null;
  title: string | null;
  measures: Pick<
    KpiMeasure,
    'title' | 'kind' | 'target' | 'unit' | 'lower_is_better' | 'current_value' | 'done'
  >[];
  result: KpiResult | null;
  result_note: string | null;
  set_by_name: string | null;
  reviews: { name: string; due_on: string; written: boolean; confirmed: boolean }[];
};

function measureLine(m: KpiReportRow['measures'][number]) {
  const full = { ...m, id: '', baseline: null, progress_by_name: null, progress_at: null };
  // The PDF's fonts have no tick, so "Done" is written out.
  const progress = progressLabel(full).replace('✓ ', '');
  const target = m.kind === 'number' ? ` (${targetLabel(full).toLowerCase()})` : '';
  return `${m.title ? `${m.title}: ` : ''}${progress}${target}`;
}

function reviewsLine(reviews: KpiReportRow['reviews'], today: string) {
  return reviews
    .map((r) =>
      r.confirmed
        ? `${r.name}: done, confirmed`
        : r.written
          ? `${r.name}: written, not yet confirmed`
          : `${r.name}: ${r.due_on < today ? 'overdue' : `due ${formatDateString(r.due_on)}`}`,
    )
    .join('\n');
}

export function kpiReport(seasonName: string, rows: KpiReportRow[], today: string): Report {
  const people = new Map<string, KpiReportRow[]>();
  for (const row of rows) {
    const key = `${row.team_id}:${row.profile_id}`;
    people.set(key, [...(people.get(key) ?? []), row]);
  }
  const kpis = rows.filter((r) => r.kpi_id);
  const count = (result: KpiResult | null) => kpis.filter((r) => r.result === result).length;
  const withoutKpis = [...people.values()].filter((list) => !list[0].kpi_id).length;
  const overdue = [...people.values()].filter(
    (list) => list[0].kpi_id && list[0].reviews.some((r) => !r.written && r.due_on < today),
  ).length;

  const groups = new Map<string, KpiReportRow[]>();
  for (const row of rows) groups.set(row.team_id, [...(groups.get(row.team_id) ?? []), row]);

  const kpiColumns = [
    { label: 'Person', width: 1.1 },
    { label: 'KPI or OKR', width: 1.6 },
    { label: 'Progress', width: 2 },
    { label: 'Result', width: 1.2 },
    { label: 'Reviews', width: 1.6 },
  ];
  /** One row of the report; `withGroup` names the squad or team, for a list across groups. */
  const kpiRow = (r: KpiReportRow, withGroup = false): ReportRow => {
    const person = `${r.full_name}\n${withGroup ? `${r.team_name} · ` : ''}${teamPositionLabel(r.team_role, r.coach_title)}${r.left_at ? `\nLeft the club ${localDay(r.left_at)}` : ''}`;
    const reviewOverdue = r.reviews.some((v) => !v.written && v.due_on < today);
    // Their KPIs in that squad or team, where the committee and admins set and review them.
    const open = r.left_at ? undefined : { pathname: '/kpis/person', params: { profile: r.profile_id, team: r.team_id } };
    if (!r.kpi_id) {
      return { cells: [person, 'No KPIs set', '', '', ''], flag: true, open };
    }
    return {
      cells: [
        person,
        `${formatLabels[r.format ?? 'kpi']}: ${r.title ?? ''}${r.set_by_name ? `\nSet by ${r.set_by_name}` : ''}`,
        r.measures.map(measureLine).join('\n'),
        r.result ? `${resultLabels[r.result]}${r.result_note ? `\n${r.result_note}` : ''}` : 'Not yet',
        reviewsLine(r.reviews, today),
      ],
      flag: reviewOverdue,
      open,
    };
  };
  const kpiList = (list: KpiReportRow[], empty = 'None.'): ReportList => ({
    columns: kpiColumns,
    rows: list.map((r) => kpiRow(r, true)),
    empty,
  });
  const firstOfEach = [...people.values()].map((list) => list[0]);

  return {
    title: 'Season KPIs',
    subtitle: `Coaches’ and managers’ KPIs and OKRs for ${seasonName}`,
    landscape: true,
    clear: people.size ? 'Everyone has KPIs, with no review overdue' : undefined,
    stats: [
      {
        label: 'Coaches and managers',
        value: people.size,
        list: kpiList(rows, 'No coaches or managers.'),
      },
      {
        label: 'Without KPIs',
        needs: 'without KPIs',
        value: withoutKpis,
        list: kpiList(firstOfEach.filter((r) => !r.kpi_id), 'Everyone has KPIs set.'),
      },
      { label: 'KPIs and OKRs', value: kpis.length, list: kpiList(kpis, 'No KPIs or OKRs set.') },
      { label: resultLabels.met, value: count('met'), list: kpiList(kpis.filter((r) => r.result === 'met')) },
      {
        label: resultLabels.partly_met,
        value: count('partly_met'),
        list: kpiList(kpis.filter((r) => r.result === 'partly_met')),
      },
      {
        label: resultLabels.not_met,
        value: count('not_met'),
        list: kpiList(kpis.filter((r) => r.result === 'not_met')),
      },
      { label: 'No result yet', value: count(null), list: kpiList(kpis.filter((r) => r.result === null)) },
      {
        label: 'With a review overdue',
        needs: 'with a review overdue',
        value: overdue,
        list: kpiList(
          rows.filter((r) => r.kpi_id && r.reviews.some((v) => !v.written && v.due_on < today)),
          'No reviews overdue.',
        ),
      },
    ],
    sections: [...groups.values()].map((list) => ({
      title: list[0].team_name,
      note: 'Red: no KPIs set, or a review is overdue.',
      columns: kpiColumns,
      rows: list.map((r) => kpiRow(r)),
      empty: 'No coaches or managers.',
    })),
    footnote:
      'Results are recorded by whoever sets the KPIs: the committee and admins for coaches and managers, and head coaches for their assistants. Athletes’ KPIs aren’t in this report. Coaches and managers who have deleted their account stay on it, with the day they left.',
  };
}

// ---------------------------------------------------------------------------
// Medical details checks
// ---------------------------------------------------------------------------

/**
 * Who has checked their medical and emergency details in the last year.
 * Athletes 18 or over keep their own; an under 18's verified parents and
 * guardians keep theirs. Lists no medical details, only whether emergency
 * contacts are saved.
 */
export function medicalCheckReport(
  rows: MedicalComplianceRow[],
  today = new Date(),
  /** The chosen squads and teams, when not the whole club. */
  groups?: string,
): Report {
  const sorted = [...rows].sort((a, b) => a.athlete_name.localeCompare(b.athlete_name));
  const noKeeper = (r: MedicalComplianceRow) => r.minor && !r.has_verified_guardian;
  const of = (status: MedicalCheckStatus) => sorted.filter((r) => r.status === status);
  const checkedInYear = sorted.filter((r) => r.status === 'current' || r.status === 'due_soon').length;

  const columns = [
    { label: 'Athlete', width: 1.3 },
    { label: 'Squad or team', width: 1.3 },
    { label: 'Kept by', width: 1.2 },
    { label: 'Emergency contacts', width: 0.9 },
    { label: 'Last checked', width: 1.4 },
    { label: 'Next check due', width: 1 },
  ];
  const row = (r: MedicalComplianceRow): ReportRow => ({
    cells: [
      r.athlete_name,
      r.teams ?? 'None',
      r.minor
        ? r.has_verified_guardian
          ? 'Parent or guardian'
          : 'No verified parent or guardian'
        : 'Athlete',
      r.has_contacts ? 'Yes' : 'None',
      r.checked_at
        ? `${formatDateString(clubDay(r.checked_at))}\n${r.checked_by_name ?? 'Former member'}`
        : 'Never',
      r.due_on ? formatDateString(r.due_on) : 'Now',
    ],
    flag: r.status === 'overdue' || r.status === 'missing' || noKeeper(r) || !r.has_contacts,
    open: memberLink(r.athlete_id),
  });
  const list = (shown: MedicalComplianceRow[], empty = 'Nobody.'): ReportList => ({
    columns,
    rows: shown.map(row),
    empty,
  });
  const section = (status: MedicalCheckStatus, note: string, empty: string): ReportSection => ({
    title: checkStatusLabels[status],
    note,
    columns,
    rows: of(status).map(row),
    empty,
    // The tiles open overdue, missing and due soon.
    inTiles: status !== 'current',
  });

  return {
    title: 'Medical details checks',
    subtitle: `Approved athletes${groups ? ` in ${groups}` : ''} on ${formatDateString(toDateString(today))}`,
    landscape: true,
    clear: sorted.length ? 'Every athlete’s details are checked' : undefined,
    stats: [
      { label: 'Athletes', value: sorted.length, list: list(sorted, 'No athletes.') },
      {
        label: 'Checked in the last year',
        value: sorted.length ? `${Math.round((checkedInYear / sorted.length) * 100)}%` : '0%',
        list: list(sorted.filter((r) => r.status === 'current' || r.status === 'due_soon')),
      },
      {
        label: checkStatusLabels.overdue,
        needs: 'overdue',
        value: of('overdue').length,
        list: list(of('overdue'), 'Nobody is overdue.'),
      },
      {
        label: checkStatusLabels.missing,
        needs: 'with nothing saved',
        value: of('missing').length,
        list: list(of('missing'), 'Every athlete has details saved.'),
      },
      {
        label: checkStatusLabels.due_soon,
        value: of('due_soon').length,
        list: list(of('due_soon'), 'Nobody is due in the next 30 days.'),
      },
      {
        label: 'No emergency contacts',
        needs: 'with no emergency contacts',
        value: sorted.filter((r) => !r.has_contacts).length,
        list: list(sorted.filter((r) => !r.has_contacts)),
      },
      {
        label: 'Under 18s with no verified parent',
        needs: 'with no verified parent',
        value: sorted.filter(noKeeper).length,
        list: list(sorted.filter(noKeeper)),
      },
    ],
    sections: [
      section(
        'overdue',
        'More than a year since the athlete or a parent last saved or confirmed them.',
        'Nobody is overdue.',
      ),
      section('missing', 'No medical and emergency details saved yet.', 'Every athlete has details saved.'),
      section('due_soon', 'The yearly check falls due in the next 30 days.', 'Nobody is due in the next 30 days.'),
      section('current', 'Saved or confirmed in the last 11 months.', 'Nobody is up to date yet.'),
    ],
    footnote:
      'Athletes 18 or over check their own details once a year, and a verified parent or guardian checks an under 18’s. Saving the details or tapping “Still correct” counts as the check, and the app reminds them from 30 days before it’s due. This report shows no medical details. Under 18s with no verified parent or guardian can’t be checked until one is verified.',
  };
}

// ---------------------------------------------------------------------------
// Playing up: asks and releases (PLAY-7)
// ---------------------------------------------------------------------------

/** How long an answer took, such as "40 min", "5 h" or "3 days". */
export function waitLabel(from: string, to: string) {
  const minutes = Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h`;
  return `${Math.round(hours / 24)} days`;
}

function when(at: string) {
  return `${formatDateString(clubDay(at))} ${clubClock(at)}`;
}

/** Where an ask ended up, in a word or two. */
export function askOutcome(line: PlayUpReportLine): string {
  if (line.answer === 'released') return line.ended === 'taken_off' ? 'Released, then taken off' : 'Released';
  if (line.answer === 'declined') return 'Kept';
  if (line.ended === 'taken_back') return 'Taken back';
  return 'Not answered';
}

function playedLabel(line: PlayUpReportLine) {
  if (line.ended === 'taken_off' || (line.asked && line.answer !== 'released')) return '-';
  if (line.played === true) return 'Played';
  if (line.played === false) return 'Didn’t play';
  return 'To confirm';
}

/**
 * The season's asks to bring athletes in for a game, who answered and how
 * quickly, which went to the admins, and the athletes brought in without an
 * ask (PLAY-7).
 */
export function playUpReport(seasonName: string, lines: PlayUpReportLine[]): Report {
  const asks = lines.filter((l) => l.asked);
  const direct = lines.filter((l) => !l.asked);
  const game = (l: PlayUpReportLine) =>
    `${formatDateString(l.game_day)}${l.opponent ? ` v ${l.opponent}` : ''}${l.competition ? `\n${l.competition}` : ''}`;
  const athlete = (l: PlayUpReportLine) => `${l.athlete}\n${l.from_team ?? 'Former team'} to ${l.team}`;
  const askColumns = [
    { label: 'Game', width: 1.2 },
    { label: 'Athlete', width: 1.4 },
    { label: 'Asked', width: 1.2 },
    { label: 'Answer', width: 1.4 },
    { label: 'Took', width: 0.6 },
    { label: 'Went to admins', width: 0.7 },
    { label: 'Game played', width: 0.8 },
  ];
  const askRow = (l: PlayUpReportLine): ReportRow => {
    const outcome = askOutcome(l);
    const by = l.answer
      ? `\n${l.answered_by}${l.answered_by_admin ? ' (admin)' : ''}, ${when(l.answered_at as string)}`
      : l.ended
        ? `\n${l.ended_by}, ${when(l.ended_at as string)}`
        : '';
    return {
      cells: [
        game(l),
        athlete(l),
        `${l.asked_by}\n${when(l.asked_at)}`,
        `${outcome}${by}`,
        l.answered_at ? waitLabel(l.asked_at, l.answered_at) : '-',
        l.went_to_admins ? 'Yes' : 'No',
        playedLabel(l),
      ],
      flag: l.went_to_admins || outcome === 'Not answered',
      open: memberLink(l.athlete_id),
    };
  };
  const directColumns = [
    { label: 'Game', width: 1.2 },
    { label: 'Athlete', width: 1.4 },
    { label: 'Brought in by', width: 1.2 },
    { label: 'Taken off', width: 1.2 },
    { label: 'Game played', width: 0.8 },
  ];
  const directRow = (l: PlayUpReportLine): ReportRow => ({
    cells: [
      game(l),
      athlete(l),
      `${l.asked_by}\n${when(l.asked_at)}`,
      l.ended === 'taken_off' ? `${l.ended_by}, ${when(l.ended_at as string)}` : '-',
      playedLabel(l),
    ],
    open: memberLink(l.athlete_id),
  });
  const askList = (shown: PlayUpReportLine[], empty: string): ReportList => ({
    columns: askColumns,
    rows: shown.map(askRow),
    empty,
  });
  const of = (outcome: string) => asks.filter((l) => askOutcome(l).startsWith(outcome));
  const answered = asks.filter((l) => l.answered_at);
  const quickest = answered.length
    ? waitLabel(
        '1970-01-01T00:00:00Z',
        new Date(
          [...answered]
            .map((l) => new Date(l.answered_at as string).getTime() - new Date(l.asked_at).getTime())
            .sort((a, b) => a - b)[Math.floor((answered.length - 1) / 2)],
        ).toISOString(),
      )
    : '-';

  return {
    title: 'Playing up: asks and releases',
    subtitle: seasonName,
    landscape: true,
    clear: asks.length ? 'Every ask is answered' : undefined,
    stats: [
      { label: 'Asks', value: asks.length, list: askList(asks, 'No asks this season.') },
      { label: 'Released', value: of('Released').length, list: askList(of('Released'), 'None released.') },
      { label: 'Kept by their head coach', value: of('Kept').length, list: askList(of('Kept'), 'None kept.') },
      { label: 'Not answered', needs: 'not answered', value: of('Not answered').length, list: askList(of('Not answered'), 'Every ask is answered.') },
      {
        label: 'Went to the admins',
        value: asks.filter((l) => l.went_to_admins).length,
        list: askList(asks.filter((l) => l.went_to_admins), 'No ask went to the admins.'),
      },
      { label: 'Taken back', value: of('Taken back').length, list: askList(of('Taken back'), 'No ask was taken back.') },
      { label: 'Typical time to answer', value: quickest },
      {
        label: 'Brought in without an ask',
        value: direct.length,
        list: { columns: directColumns, rows: direct.map(directRow), empty: 'Nobody this season.' },
      },
    ],
    sections: [
      {
        title: 'Asks',
        note: 'A head coach asked the athlete’s own head coach to release them for the game.',
        columns: askColumns,
        rows: asks.map(askRow),
        empty: 'No asks this season.',
        inTiles: true,
      },
      {
        title: 'Brought in without an ask',
        note: 'By an admin, or by a head coach while the club doesn’t ask first.',
        columns: directColumns,
        rows: direct.map(directRow),
        empty: 'Nobody this season.',
        inTiles: true,
      },
    ],
    footnote:
      'An ask goes to the admins when nobody answers it within 24 hours, or by 7 am on game day if that is sooner; “Went to admins” also counts an ask an admin answered instead of the athlete’s own head coach. “Typical time to answer” is the middle one of the answered asks. Games played count only once PlayHQ’s lineup or an admin confirms them.',
  };
}
