// Integrity training (Sports Integrity Australia compliance). MODE=athlete|guardian|committee|admin; MULTI=1 with athlete shoots one certificate ticked for three courses.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved', preferred_name: null, title: null, extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null };
const people = {
  athlete: { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete' },
  guardian: { ...base, id: uuid(7), email: 'gina@example.com', full_name: 'Gina Young', role: 'guardian' },
  committee: { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee', preferred_name: 'Kim', title: 'Secretary' },
  admin: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const groups = [
  { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null },
  { id: uuid(102), name: 'Open Squad', sort_order: 2, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null },
  { id: uuid(103), name: '20 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null },
  { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null },
  { id: uuid(105), name: 'Lightning Academy', sort_order: 5, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null },
];
const memberships = {
  athlete: [{ team_role: 'athlete', coach_title: null, selection: null, team: groups[1] }],
  guardian: [{ team_role: 'guardian', coach_title: null, selection: null, team: groups[3] }],
}[mode] ?? [];

const SIA = 'https://elearning.sportintegrity.gov.au';
const requirements = [
  { id: uuid(901), season: 2026, name: 'Competition Manipulation and Sports Wagering', details: 'Sports Integrity Australia course for everyone who coaches or manages a team. About 30 minutes.', course_url: SIA, due_on: '2026-12-15', roles: ['coach', 'manager'], all_teams: true, archived: false, training_requirement_teams: [] },
  { id: uuid(902), season: 2026, name: 'Clean Sport: Anti-Doping Level 1', details: 'Required for senior athletes selected for national events.', course_url: SIA, due_on: '2027-02-28', roles: ['athlete'], all_teams: false, archived: false, training_requirement_teams: [{ team_id: uuid(101) }, { team_id: uuid(102) }, { team_id: uuid(103) }] },
  { id: uuid(903), season: 2026, name: 'Safeguarding in Sport', details: 'Sports Integrity Australia e-learning. About 45 minutes. Download the certificate at the end.', course_url: SIA, due_on: '2027-03-31', roles: ['athlete', 'coach', 'manager'], all_teams: true, archived: false, training_requirement_teams: [] },
  { id: uuid(904), season: 2026, name: 'Junior Integrity Basics', details: 'A short course for junior athletes. Parents and guardians can help and upload the certificate.', course_url: SIA, due_on: '2027-03-31', roles: ['athlete'], all_teams: false, archived: false, training_requirement_teams: [{ team_id: uuid(104) }, { team_id: uuid(105) }] },
  { id: uuid(911), season: 2025, name: 'Safeguarding in Sport', details: null, course_url: SIA, due_on: '2026-03-31', roles: ['athlete', 'coach', 'manager'], all_teams: true, archived: false, training_requirement_teams: [] },
];
const req = (id) => requirements.find((r) => r.id === id);
const row = (id, profile, name, isMe, status, extra = {}) => {
  const r = req(id);
  return {
    requirement_id: id, season: r.season, name: r.name, details: r.details, course_url: r.course_url, due_on: r.due_on,
    profile_id: profile, profile_name: name, is_me: isMe, status, certificate_id: status === 'to_do' ? null : uuid(700 + Number(id.slice(-3))),
    completed_on: null, document_path: null, document_name: null, review_note: null, reviewed_by_name: null, reviewed_at: null, ...extra,
  };
};
const doc = (owner, name) => ({ document_path: `${owner}/${uuid(555)}/${name}`, document_name: name });
const myTraining = {
  athlete: process.env.MULTI ? [
    row(uuid(901), uuid(10), 'Alex Nguyen', true, 'to_do'),
    row(uuid(902), uuid(10), 'Alex Nguyen', true, 'to_do'),
    row(uuid(903), uuid(10), 'Alex Nguyen', true, 'to_do'),
  ] : [
    row(uuid(902), uuid(10), 'Alex Nguyen', true, 'submitted', { completed_on: '2026-10-06', ...doc(uuid(10), 'Clean Sport certificate.pdf') }),
    row(uuid(903), uuid(10), 'Alex Nguyen', true, 'to_do'),
  ],
  guardian: [
    row(uuid(903), uuid(14), 'Finn Young', false, 'sent_back', { completed_on: '2026-10-02', review_note: 'The name on the certificate is cut off. Upload the whole page.', reviewed_by_name: 'Kim Walsh', reviewed_at: '2026-10-04T09:00:00Z' }),
    row(uuid(904), uuid(14), 'Finn Young', false, 'approved', { completed_on: '2026-09-20', reviewed_by_name: 'Kim Walsh', ...doc(uuid(14), 'Junior Integrity Basics.pdf') }),
  ],
}[mode] ?? [];

const toReview = [
  { certificate_id: uuid(801), requirement_id: uuid(902), requirement_name: 'Clean Sport: Anti-Doping Level 1', due_on: '2027-02-28', profile_id: uuid(10), profile_name: 'Alex Nguyen', submitted_by_name: 'Alex Nguyen', completed_on: '2026-10-06', notes: null, ...doc(uuid(10), 'Clean Sport certificate.pdf'), created_at: '2026-10-06T08:00:00Z', can_review: true },
  { certificate_id: uuid(802), requirement_id: uuid(903), requirement_name: 'Safeguarding in Sport', due_on: '2027-03-31', profile_id: uuid(12), profile_name: 'Tom Becker', submitted_by_name: 'Tom Becker', completed_on: '2026-10-07', notes: 'Did it at the club workshop.', ...doc(uuid(12), 'Safeguarding certificate.jpg'), created_at: '2026-10-07T08:00:00Z', can_review: true },
  { certificate_id: uuid(803), requirement_id: uuid(901), requirement_name: 'Competition Manipulation and Sports Wagering', due_on: '2026-12-15', profile_id: uuid(2), profile_name: 'Cam Roberts', submitted_by_name: 'Cam Roberts', completed_on: '2026-10-08', notes: null, ...doc(uuid(2), 'Competition manipulation.pdf'), created_at: '2026-10-08T08:00:00Z', can_review: true },
];
const overview = [
  { requirement_id: uuid(901), required: 14, approved: 9, submitted: 1, outstanding: 4 },
  { requirement_id: uuid(902), required: 38, approved: 12, submitted: 1, outstanding: 25 },
  { requirement_id: uuid(903), required: 71, approved: 30, submitted: 1, outstanding: 40 },
  { requirement_id: uuid(904), required: 24, approved: 6, submitted: 0, outstanding: 18 },
];
const names = ['Alex Nguyen', 'Billie Stone', 'Cam Roberts', 'Charlie Wade', 'Dana Lowe', 'Eden Park', 'Finn Young', 'Jordan Park', 'Lena Ortiz', 'Mia Chen', 'Priya Shah', 'Sam Lee', 'Tom Becker'];
const statuses = ['submitted', 'approved', 'approved', 'to_do', 'approved', 'to_do', 'sent_back', 'approved', 'approved', 'to_do', 'approved', 'to_do', 'submitted'];
const members = names.map((full_name, i) => ({
  profile_id: uuid(30 + i), full_name, status: statuses[i],
  completed_on: statuses[i] === 'to_do' ? null : `2026-${String(9 + (i % 2)).padStart(2, '0')}-${String(3 + i).padStart(2, '0')}`,
  certificate_id: null, ...(statuses[i] === 'to_do' || statuses[i] === 'sent_back' ? { document_path: null, document_name: null } : doc(uuid(30 + i), 'certificate.pdf')),
  reviewed_by_name: statuses[i] === 'approved' ? 'Kim Walsh' : null, reviewed_at: statuses[i] === 'approved' ? `2026-10-${String(12 + (i % 5)).padStart(2, '0')}T09:00:00Z` : null,
  review_note: statuses[i] === 'sent_back' ? 'The name is cut off. Upload the whole page.' : null,
}));

const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'team_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'teams') return groups;
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/my_athletes') return mode === 'guardian' ? [{ profile_id: uuid(14), full_name: 'Finn Young' }] : [];
  if (table === 'rpc/admin_safety_todos') return [{ wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0 }];
  if (table === 'rpc/my_training') return myTraining;
  if (table === 'rpc/training_to_review') return mode === 'committee' || mode === 'admin' ? toReview : [];
  if (table === 'rpc/training_overview') return overview;
  if (table === 'rpc/training_requirement_members') return members;
  if (table === 'training_requirements') {
    const id = eq(params, 'id');
    if (id) return single ? req(id) : [req(id)];
    return requirements;
  }
  if (table === 'check_ins') return single ? null : [];
  return undefined;
}

export const shots = {
  athlete: process.env.MULTI ? [
    { name: 'training-submit', path: `/training/submit?profile=${uuid(10)}&requirement=${uuid(903)}`, height: 1300, click: ['Clean Sport: Anti-Doping Level 1', 'Competition Manipulation and Sports Wagering'] },
  ] : [
    { name: 'training-athlete-home', path: '/', height: 900 },
    { name: 'training-athlete', path: '/training', height: 1100 },
    { name: 'training-submit', path: `/training/submit?profile=${uuid(10)}&requirement=${uuid(903)}`, height: 1100 },
  ],
  guardian: [
    { name: 'training-guardian', path: '/training', height: 1000 },
  ],
  committee: [
    { name: 'training-committee-home', path: '/', height: 900 },
    { name: 'training-review', path: '/training/review', height: 1300 },
    { name: 'training-send-back', path: '/training/review', height: 900, click: ['Send back'], then: { fill: { 'The member sees this note': 'The name on the certificate is cut off. Upload the whole page.' } } },
    { name: 'training-progress', path: '/training/progress', height: 1000 },
    { name: 'training-requirement', path: `/training/requirement/${uuid(903)}`, height: 1200 },
  ],
  admin: [
    { name: 'training-administration', path: '/administration', height: 1300 },
    { name: 'training-admin', path: '/admin/training', height: 1000 },
    { name: 'training-edit', path: `/admin/training/edit?id=${uuid(902)}`, height: 1500 },
  ],
}[mode];
