// Admin reports (governance and compliance, each saved as a PDF): Working With
// Children Checks, under 18s and their guardians, integrity training,
// attendance and full award results. Sample people only.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null };
const matt = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' };

const squad = (n, name, order) => ({ id: uuid(n), name, sort_order: order, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null });
const team = (n, name, order, squadId) => ({ id: uuid(n), name, sort_order: order, kind: 'team', season: 2026, squad_id: squadId, selections_completed_at: '2026-07-01T00:00:00Z' });
const groups = [
  squad(101, 'Open Squad', 1), team(111, 'Open A', 1, uuid(101)), team(112, 'Open', 2, uuid(101)),
  squad(102, '20 & Under Squad', 2), squad(103, '17 & Under Squad', 3), squad(104, 'Lightning Academy', 4),
];

const p = (n, full_name, role, extra = {}) => ({ ...base, id: uuid(n), email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, role, ...extra });
const members = [
  matt,
  p(2, 'Cam Roberts', 'coach', { wwcc_number: 'WWC1234567', wwcc_expires_on: '2029-03-14', date_of_birth: '1988-05-02', wwcc_card_name: 'Cameron J Roberts', wwcc_validated_at: '2026-09-02T02:00:00Z', wwcc_validated_by: uuid(1), wwcc_validation_method: 'online', wwcc_unit_linked_at: '2026-09-02T02:00:00Z' }),
  p(3, 'Dana Lowe', 'coach', { wwcc_number: 'WWC2345678', wwcc_expires_on: '2026-09-30' }),
  p(4, 'Priya Shah', 'manager', { wwcc_number: 'WWC3456789', wwcc_expires_on: '2026-10-28' }),
  p(5, 'Tom Becker', 'manager'),
  p(6, 'Lena Ortiz', 'physio', { wwcc_number: 'WWC4567890', wwcc_expires_on: '2028-06-01', date_of_birth: '1991-12-09', wwcc_card_name: 'Lena M Ortiz', wwcc_validated_at: '2025-08-14T02:00:00Z', wwcc_validated_by: uuid(1), wwcc_validation_method: 'card_sighted', wwcc_unit_linked_at: '2025-08-14T02:00:00Z' }),
  p(7, 'Sam Lee', 'coach', { wwcc_number: 'WWC5678901', wwcc_expires_on: null, extra_roles: ['guardian'] }),
  p(8, 'Jordan Park', 'coach', { wwcc_number: 'WWC6789012', wwcc_expires_on: '2027-11-20', title: null }),
  // Committee: one with a check, one without, and one an admin exempted.
  p(30, 'Kim Walsh', 'committee', { title: 'President', wwcc_number: 'WWC7890123', wwcc_expires_on: '2028-02-11', date_of_birth: '1975-03-30', wwcc_card_name: 'Kimberley Walsh', wwcc_validated_at: '2026-10-01T02:00:00Z', wwcc_validated_by: uuid(1), wwcc_validation_method: 'online', wwcc_unit_linked_at: '2026-10-01T02:00:00Z' }),
  p(31, 'Noah Grant', 'committee', { title: 'Secretary' }),
  p(32, 'Ruth Allen', 'committee', { title: 'Treasurer', wwcc_exempt_reason: 'Treasurer only. Works from home on the accounts and is never at training or games.', wwcc_exempted_by: uuid(1), wwcc_exempted_at: '2026-10-10T03:00:00Z' }),
  p(10, 'Alex Nguyen', 'athlete', { date_of_birth: '2009-04-02' }),
  p(11, 'Billie Stone', 'athlete', { date_of_birth: '2010-11-05' }),
  p(12, 'Charlie Wade', 'athlete', { date_of_birth: '2011-02-17' }),
  p(13, 'Eden Park', 'athlete', { date_of_birth: '2012-07-30' }),
  p(14, 'Finn Young', 'athlete', { date_of_birth: '2008-10-30' }),
  p(15, 'Mia Chen', 'athlete', { under_17: true }),
  p(18, 'Ollie Reid', 'coach', { date_of_birth: '2010-03-15', wwcc_number: 'WWC8901234', wwcc_expires_on: '2029-01-20' }),
  p(16, 'Riley Adams', 'athlete', { date_of_birth: '2002-05-09' }),
  p(17, 'Jess Morgan', 'athlete', { date_of_birth: '1999-08-21' }),
  p(20, 'Gina Young', 'guardian'),
  p(21, 'Hana Nguyen', 'guardian'),
  p(22, 'Ivan Nguyen', 'guardian', { verified_at: null }),
  p(23, 'Kate Wade', 'guardian'),
  p(24, 'Leo Chen', 'guardian', { playhq_email: 'leo.chen@example.com', email: null }),
];
const guardianships = [
  [20, 14], [21, 10], [22, 10], [23, 12], [7, 13], [24, 15],
].map(([g, a]) => ({ guardian_id: uuid(g), athlete_id: uuid(a) }));
const placements = [
  [111, 2, 'coach'], [112, 3, 'coach'], [101, 4, 'manager'], [102, 5, 'manager'], [103, 7, 'coach'], [104, 8, 'coach'], [102, 3, 'coach'],
  [111, 16, 'athlete'], [111, 17, 'athlete'], [112, 14, 'athlete'], [102, 10, 'athlete'], [102, 14, 'athlete'], [103, 11, 'athlete'], [103, 12, 'athlete'], [104, 13, 'athlete'], [104, 15, 'athlete'],
].map(([t, m, r]) => ({ team_id: uuid(t), profile_id: uuid(m), team_role: r }));

// Attendance: sessions in the last four weeks.
const day = (offset, hour = 18) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
const session = (n, teamN, name, offset, by) => {
  const g = groups.find((x) => x.id === uuid(teamN));
  return { id: uuid(500 + n), club_wide: false, team_id: g.id, team_name: g.name, name, held_at: day(offset), taken_by_name: by };
};
const sessions = [
  session(1, 111, 'Tuesday training', 22, 'Cam Roberts'),
  session(2, 111, 'Thursday training', 20, 'Cam Roberts'),
  session(3, 103, 'Juniors skills', 19, 'Sam Lee'),
  session(4, 111, 'Tuesday training', 15, 'Cam Roberts'),
  session(5, 103, 'Juniors skills', 12, 'Sam Lee'),
  session(6, 111, 'Thursday training', 13, 'Priya Shah'),
  session(7, 103, 'Juniors skills', 5, 'Sam Lee'),
  { id: uuid(508), club_wide: true, team_id: null, team_name: 'Whole club', name: 'Club fitness testing', held_at: day(8, 9), taken_by_name: 'Matt' },
];
const roster = { [uuid(111)]: [16, 17, 14], [uuid(103)]: [11, 12, 13, 15] };
const absent = new Set([`${uuid(502)}:${uuid(17)}`, `${uuid(504)}:${uuid(17)}`, `${uuid(505)}:${uuid(12)}`, `${uuid(506)}:${uuid(14)}`, `${uuid(507)}:${uuid(15)}`, `${uuid(507)}:${uuid(12)}`, `${uuid(508)}:${uuid(16)}`]);
// Absences athletes or parents reported (absence_report_details): the reason,
// who reported it and when. Reported days before the
// session, except Charlie's holiday, reported after the register was taken.
const absenceDay = (offset) => day(offset).slice(0, 10);
const absences = [
  [1, 17, 22, 22, 'Personal illness', 2, 'guardian', 23], [2, 12, 12, 12, 'School or uni exam', 8, 'guardian', 16], [3, 14, 13, 13, 'Personal illness', 2, 'athlete', 13.5], [4, 15, 5, 5, 'Planned holidays', 1, 'guardian', 9], [5, 12, 6, 4, 'Planned holidays', 1, 'guardian', 4],
  [6, 16, 9, 7, 'National team', 5, 'athlete', 15], [7, 11, 3, 3, 'Caring duties', 3, 'guardian', 4], [8, 13, 18, 18, 'West Coast Fever', 7, 'guardian', 20], [9, 10, 25, 25, null, null, 'guardian', 27],
].map(([id, n, from, to, category, category_order, reported_as, ago]) => ({
  id: uuid(700 + id), athlete_id: uuid(n), from_day: absenceDay(from), to_day: absenceDay(to), category, category_order, reported_as,
  reported_at: new Date(Date.now() - ago * 86400000).toISOString(), withdrawn_at: null,
}));
// Each absent mark with the absence that explains it (attendance_absence_marks).
const absenceMarks = [...absent].map((key) => {
  const [session_id, athlete_id] = key.split(':');
  const explained = { [`${uuid(505)}:${uuid(12)}`]: 702, [`${uuid(506)}:${uuid(14)}`]: 703, [`${uuid(507)}:${uuid(15)}`]: 704, [`${uuid(508)}:${uuid(16)}`]: 706 }[key];
  const late = key === `${uuid(507)}:${uuid(12)}` ? 705 : null;
  return { session_id, athlete_id, explained_by: explained ? uuid(explained) : null, reported_late_by: late ? uuid(late) : null };
});
const marks = sessions.flatMap((s) =>
  (s.club_wide ? [10, 11, 12, 13, 14, 15, 16, 17] : roster[s.team_id]).map((n) => ({
    session_id: s.id, profile_id: uuid(n), present: !absent.has(`${s.id}:${uuid(n)}`),
  })),
);

// Integrity training.
const SIA = 'https://elearning.sportintegrity.gov.au';
const requirements = [
  { id: uuid(901), season: 2026, name: 'Competition Manipulation and Sports Wagering', details: null, course_url: SIA, due_on: '2026-09-30', roles: ['coach', 'manager'], all_teams: true, archived: false, training_requirement_teams: [] },
  { id: uuid(903), season: 2026, name: 'Safeguarding in Sport', details: null, course_url: SIA, due_on: '2027-03-31', roles: ['athlete', 'coach', 'manager'], all_teams: true, archived: false, training_requirement_teams: [] },
];
const tm = (n, name, status, extra = {}) => ({ profile_id: uuid(n), full_name: name, status, completed_on: status === 'to_do' ? null : '2026-09-12', certificate_id: null, document_path: null, document_name: null, reviewed_by_name: status === 'approved' || status === 'sent_back' ? 'Kim Walsh' : null, reviewed_at: status === 'approved' || status === 'sent_back' ? '2026-09-15T02:00:00Z' : null, review_note: null, ...extra });
const trainingMembers = {
  [uuid(901)]: [tm(2, 'Cam Roberts', 'approved'), tm(3, 'Dana Lowe', 'to_do'), tm(4, 'Priya Shah', 'approved'), tm(5, 'Tom Becker', 'submitted'), tm(7, 'Sam Lee', 'approved'), tm(8, 'Jordan Park', 'sent_back')],
  [uuid(903)]: [tm(10, 'Alex Nguyen', 'approved'), tm(11, 'Billie Stone', 'to_do'), tm(2, 'Cam Roberts', 'approved'), tm(12, 'Charlie Wade', 'submitted'), tm(3, 'Dana Lowe', 'approved'), tm(13, 'Eden Park', 'approved'), tm(14, 'Finn Young', 'to_do'), tm(16, 'Riley Adams', 'approved'), tm(17, 'Jess Morgan', 'approved'), tm(4, 'Priya Shah', 'approved'), tm(7, 'Sam Lee', 'approved'), tm(5, 'Tom Becker', 'to_do')],
};

// Awards: a players' player voted 3-2-1 after each Open A match, and a club award.
const award = (n, extra) => ({ id: uuid(n), season: 2026, description: '', club_wide: true, per_group: false, voter_roles: ['athlete'], nominees: 'athletes', points: [1], by_match: false, match_vote_hours: 48, preseason_weight: 0, preseason_closes_at: null, annual: false, copied_from: null, nominee_min_age: null, nominee_max_age: null, nominee_age_on: null, award_groups: [], award_candidates: [], ...extra });
const awards = [
  award(601, { name: "Players' Player", closes_at: '2026-10-05T10:00:00Z', club_wide: false, per_group: true, points: [3, 2, 1], by_match: true, award_groups: [{ team_id: uuid(111) }] }),
  award(602, { name: 'Club Person of the Year', closes_at: '2026-09-30T10:00:00Z', voter_roles: ['member'], nominees: 'members' }),
  award(603, { name: 'Volunteer of the Year', closes_at: '2026-11-30T10:00:00Z', voter_roles: ['member'], nominees: 'members' }),
];
const fixtures = [
  { id: uuid(701), label: 'Round 1 v Rockets', starts_at: '2026-09-13T06:00:00Z' },
  { id: uuid(702), label: 'Round 2 v Comets', starts_at: '2026-09-20T06:00:00Z' },
  { id: uuid(703), label: 'Round 3 v Meteors', starts_at: '2026-09-27T06:00:00Z' },
];
const vote = (team_id, f, key, name, rank, votes) => ({ team_id, fixture_id: f?.id ?? null, fixture_label: f?.label ?? null, starts_at: f?.starts_at ?? null, preseason: false, nominee_key: key, nominee_name: name, rank, votes, points: votes * [3, 2, 1][rank - 1] });
const pp = (f, rows) => rows.map(([n, name, rank, votes]) => vote(uuid(111), f, uuid(n), name, rank, votes));
const breakdown = {
  [uuid(601)]: [
    ...pp(fixtures[0], [[16, 'Riley Adams', 1, 4], [17, 'Jess Morgan', 1, 2], [17, 'Jess Morgan', 2, 3], [14, 'Finn Young', 2, 2], [14, 'Finn Young', 3, 4], [16, 'Riley Adams', 3, 1]]),
    ...pp(fixtures[1], [[17, 'Jess Morgan', 1, 5], [16, 'Riley Adams', 2, 4], [14, 'Finn Young', 1, 1], [14, 'Finn Young', 3, 3], [16, 'Riley Adams', 3, 2]]),
    ...pp(fixtures[2], [[14, 'Finn Young', 1, 3], [16, 'Riley Adams', 1, 2], [17, 'Jess Morgan', 2, 4], [16, 'Riley Adams', 2, 1], [17, 'Jess Morgan', 3, 2], [14, 'Finn Young', 3, 3]]),
  ],
  [uuid(602)]: [[5, 'Tom Becker', 9], [4, 'Priya Shah', 7], [2, 'Cam Roberts', 4], [20, 'Gina Young', 3], [8, 'Jordan Park', 1]].map(([n, name, votes]) => ({ ...vote(null, null, uuid(n), name, 1, votes), points: votes })),
};
const turnout = {
  [uuid(601)]: fixtures.map((f, i) => ({ team_id: uuid(111), team_name: 'Open A', fixture_id: f.id, fixture_label: f.label, starts_at: f.starts_at, preseason: false, ballots: [6, 6, 5][i], voters: 9 })),
  [uuid(602)]: [{ team_id: null, team_name: null, fixture_id: null, fixture_label: null, starts_at: null, preseason: false, ballots: 24, voters: 41 }],
};
const results = {
  [uuid(601)]: [['Jess Morgan', 37], ['Riley Adams', 31], ['Finn Young', 26]].map(([nominee_name, score]) => ({ team_id: uuid(111), team_name: 'Open A', nominee_name, preseason_points: 0, match_points: score, votes: 0, score })),
  [uuid(602)]: [],
};

// MODE=committee signs in as Kim Walsh, a committee member with a current
// check, who reads the reports without Under 18s, Injuries, Session plans,
// Season KPIs or Affiliation.
const me = process.env.MODE === 'committee' ? members.find((m) => m.id === uuid(30)) : matt;
export const user = { id: me.id, email: me.email };

const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

// The code of conduct this season: adults and under 18s, with who accepted.
const conductRow = ([n, at, by, waiting = false]) => {
  const m = members.find((x) => x.id === uuid(n));
  const under18 = m.role === 'athlete' && n < 16;
  return { profile_id: m.id, full_name: m.full_name, role: m.role, under_18: under18, accepted_at: at, accepted_by_name: by, accepted_for_child: under18 && !!at, policy_version: at ? '2026.1' : null, waiting_for_guardian: waiting };
};
const conductRows = [[2, '2026-10-01T09:00:00Z', 'Cam Roberts'], [3, null, null], [4, '2026-10-03T09:00:00Z', 'Priya Shah'], [6, '2026-10-04T09:00:00Z', 'Lena Ortiz'], [30, '2026-10-01T09:00:00Z', 'Kim Walsh'], [31, null, null], [10, '2026-10-02T09:00:00Z', 'Hana Nguyen'], [12, null, null], [13, '2026-10-03T09:00:00Z', 'Sam Lee'], [15, null, null, true], [16, '2026-10-06T09:00:00Z', 'Riley Adams'], [17, null, null]].map(conductRow);

export function handle({ path, params, body, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (eq(params, 'id') === me.id) return single ? me : [me];
    if (params.get('status')) return members.filter((m) => m.status === 'approved');
    return members;
  }
  if (table === 'team_members') {
    if (params.get('profile_id')) return [];
    const role = params.get('team_role');
    return placements.filter((x) => !role || role.includes(x.team_role));
  }
  // Approved members without contact details, as public.report_members gives them.
  if (table === 'rpc/report_members' || table === 'rpc/checks_report_members') {
    return members
      .filter((m) => m.status === 'approved')
      .map((m) => ({ ...m, email: null, playhq_email: null, guardian_email: null }));
  }
  if (table === 'guardianships') return guardianships;
  if (table === 'teams') return groups;
  if (table === 'team_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/my_athletes') return [];
  if (table === 'rpc/admin_child_consents') return [{ athlete_id: uuid(10), data: true, health: true, check_ins_on: true }, { athlete_id: uuid(11), data: true, health: false, check_ins_on: true }, { athlete_id: uuid(12), data: false, health: false, check_ins_on: true }, { athlete_id: uuid(13), data: true, health: true, check_ins_on: true }, { athlete_id: uuid(14), data: false, health: true, check_ins_on: true }, { athlete_id: uuid(15), data: false, health: false, check_ins_on: true }];
  // This season's code of conduct acceptances (child safety finding 15).
  if (table === 'rpc/admin_conduct_status') return [[10, '2026-10-02T09:00:00Z', 'Hana Nguyen'], [11, '2026-10-05T09:00:00Z', 'Billie Stone'], [12, null, null], [13, '2026-10-03T09:00:00Z', 'Sam Lee'], [14, null, null], [15, null, null]].map(([n, at, by]) => ({ profile_id: uuid(n), full_name: null, role: 'athlete', under_18: true, accepted_at: at, accepted_by_name: by }));
  // Gina, a parent, is the Child Safety Officer.
  if (table === 'rpc/safeguarding_post_members') return [{ profile_id: uuid(20), post: 'child_safety_officer' }, { profile_id: uuid(30), post: 'wwc_officer' }];
  if (table === 'rpc/club_season_start_month') return 5;
  if (table === 'rpc/admin_conduct_seasons') return [2026, 2025];
  if (table === 'rpc/admin_conduct_report') return conductRows;
  if (table === 'rpc/admin_record_access_summary') return [{ subject_id: uuid(10), views: 14, viewers: 4, last_viewed_at: '2026-10-11T09:00:00Z' }, { subject_id: uuid(11), views: 6, viewers: 2, last_viewed_at: '2026-10-08T09:00:00Z' }, { subject_id: uuid(13), views: 3, viewers: 1, last_viewed_at: '2026-09-20T09:00:00Z' }];
  if (table === 'rpc/admin_wwcc_applications') return [{ id: uuid(501), profile_id: uuid(5), member_name: 'Tom Becker', application_number: 'WWC-A7654321', lodged_on: '2026-10-15', kind: 'new', receipt_path: `${uuid(5)}/r/receipt.pdf`, receipt_name: 'receipt.pdf', recorded_at: '2026-10-16T01:00:00Z', recorded_by_name: 'Matt', declared_at: '2026-10-16T05:00:00Z', checked_at: null, checked_by_name: null, check_due_on: '2026-11-15', lapses_on: '2027-01-14', status: 'in_force', ended_at: null, ended_reason: null, ended_by_name: null, end_note: null }];
  if (table === 'rpc/medical_review_compliance') return medicalChecks;
  if (table === 'rpc/admin_wwc_officer') return { officer_id: uuid(30), officer_name: 'Kim Walsh' };
  if (table === 'rpc/admin_wwc_officers') return [{ officer_id: uuid(30), officer_name: 'Kim Walsh' }];
  if (table === 'screening_notices') return [{ id: uuid(401), profile_id: uuid(3), member_name: 'Dana Lowe', kind: 'interim_negative_notice', received_on: '2026-10-09', action: 'Removed from coaching the same day; parents of the squad told a coach change was made.', governing_body_told_on: '2026-10-10', governing_body_told_by_name: 'Matt', recorded_at: '2026-10-09T03:00:00Z', recorded_by_name: 'Matt' }];
  if (table === 'rpc/admin_safety_todos') return [{ wwcc_missing: 2, wwcc_expiring: 1, minors_without_guardian: 2, turning_18: 1 }];
  if (table === 'rpc/my_training') return [];
  if (table === 'rpc/training_to_review') return [];
  if (table === 'rpc/training_requirement_members') return trainingMembers[body.p_requirement_id] ?? [];
  if (table === 'training_requirements') return requirements;
  if (table === 'attendance_sessions') return sessions;
  if (table === 'attendance_marks') return marks;
  if (table === 'rpc/absence_report_details') return absences;
  if (table === 'rpc/absence_report_typed_details') return [[1, 'Home with a cold'], [2, 'Maths exam that evening'], [4, 'Away with family until Sunday']].map(([id, details]) => ({ absence_id: uuid(700 + id), details }));
  if (table === 'rpc/attendance_absence_marks') return absenceMarks;
  if (table === 'awards') {
    const id = eq(params, 'id');
    if (id) return single ? awards.find((a) => a.id === id) : awards.filter((a) => a.id === id);
    return awards.filter((a) => a.closes_at <= new Date().toISOString()).sort((a, b) => b.closes_at.localeCompare(a.closes_at));
  }
  if (table === 'rpc/award_vote_breakdown') return breakdown[body.p_award_id] ?? [];
  if (table === 'rpc/award_turnout') return turnout[body.p_award_id] ?? [];
  if (table === 'rpc/award_results') return results[body.p_award_id] ?? [];
  if (table === 'rpc/admin_award_missing_birthdays') return 0;
  if (table === 'fixtures') return [];
  if (table === 'check_ins') return single ? null : [];
  return undefined;
}

const screens = [
  { name: 'reports-administration', path: '/administration', height: 1500 },
  { name: 'reports', path: '/admin/reports', height: 900 },
  { name: 'report-wwcc', path: '/admin/reports/wwcc', height: 1500 },
  { name: 'report-wwcc-expired', path: '/admin/reports/wwcc', height: 1500, click: ['Expired'], settle: 600 },
  { name: 'report-under-18s', path: '/admin/reports/under-18s', height: 1500 },
  { name: 'report-medical', path: '/admin/reports/medical', height: 1500 },
  { name: 'report-medical-squad', path: '/admin/reports/medical', height: 1500, click: ['All squads and teams', '17 & Under Squad'], settle: 600 },
  { name: 'report-conduct', path: '/admin/reports/conduct', height: 1400 },
  { name: 'report-under-18s-groups', path: '/admin/reports/under-18s', height: 1400, click: ['By squad or team'], settle: 600 },
  { name: 'report-integrity', path: '/admin/reports/integrity', height: 1400 },
  { name: 'report-attendance', path: '/admin/reports/attendance', height: 1500 },
  { name: 'report-attendance-squad', path: '/admin/reports/attendance', height: 1400, click: ['Last 4 weeks · All squads, teams and club events', '17 & Under Squad'], settle: 600 },
  { name: 'report-attendance-absences', path: '/admin/reports/attendance', height: 1400, click: ['Unexplained absences'], settle: 600 },
  // Crop 1240-2640 px.
  { name: 'report-attendance-details', path: '/admin/reports/attendance', height: 1400, click: ['Explained absences'], settle: 600 },
  { name: 'report-awards', path: '/admin/reports/awards', height: 700 },
  { name: 'report-award', path: `/admin/reports/award?id=${uuid(601)}`, height: 1500 },
  { name: 'award-full-results', path: `/admin/awards/${uuid(601)}`, height: 1100 },
];

// MODE=pdf saves each report's PDF (shoot.mjs `download`) instead of screenshots.
const pdfs = [
  { name: 'wwcc', path: '/admin/reports/wwcc' },
  { name: 'under-18s', path: '/admin/reports/under-18s' },
  { name: 'medical', path: '/admin/reports/medical' },
  { name: 'integrity', path: '/admin/reports/integrity' },
  { name: 'attendance', path: '/admin/reports/attendance' },
  { name: 'conduct', path: '/admin/reports/conduct' },
  { name: 'award-players-player', path: `/admin/reports/award?id=${uuid(601)}` },
  { name: 'award-club-person', path: `/admin/reports/award?id=${uuid(602)}` },
];

// The yearly medical details check, relative to today so the statuses hold.
const daysAgo = (d) => new Date(Date.now() - d * 86400000);
const mc = (n, name, minor, guardian, teams, contacts, days, by) => {
  const at = days === null ? null : daysAgo(days);
  const due = at ? new Date(at.getTime() + 365 * 86400000).toISOString().slice(0, 10) : null;
  const status = days === null ? 'missing' : days > 365 ? 'overdue' : days >= 335 ? 'due_soon' : 'current';
  return { athlete_id: uuid(n), athlete_name: name, minor, has_verified_guardian: guardian, teams, has_contacts: contacts, checked_at: at && at.toISOString(), checked_by_name: by, due_on: due, status };
};
const medicalChecks = [
  mc(10, 'Alex Nguyen', true, true, '20 & Under Squad', true, 40, 'Hana Nguyen'),
  mc(11, 'Billie Stone', true, true, '17 & Under Squad', true, 390, 'Chris Stone'),
  mc(12, 'Charlie Wade', true, true, '17 & Under Squad', false, null, null),
  mc(13, 'Eden Park', true, true, 'Lightning Academy', true, 350, 'Sam Lee'),
  mc(14, 'Finn Young', true, true, '20 & Under Squad, Open', true, 120, 'Jo Young'),
  mc(15, 'Mia Chen', true, false, 'Lightning Academy', false, null, null),
  mc(16, 'Riley Adams', false, false, 'Open A', true, 200, 'Riley Adams'),
  mc(17, 'Jess Morgan', false, false, 'Open A', true, 400, 'Jess Morgan'),
];

const committee = [
  { name: 'committee-home', path: '/', height: 1700 },
  { name: 'committee-reports', path: '/admin/reports', height: 900 },
];

export const shots =
  process.env.MODE === 'pdf'
    ? pdfs.map((s) => ({ ...s, download: 'Export PDF' }))
    : process.env.MODE === 'committee'
      ? committee
      : screens;
