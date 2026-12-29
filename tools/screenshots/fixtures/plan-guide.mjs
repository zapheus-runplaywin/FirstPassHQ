// The app screens in the session plans process guide (tools/videos, ps01), taken by tools/videos/retake-plan-shots.sh.
// Sample people only. One plan, for the 17 & Under Squad's training on Tuesday 24 November 2026, runs through the guide.
// WHO is whose phone it is: casey (head coach), jordan (athlete, 16) or dana (admin).
// STAGE is how far the plan has got: none (not written yet), shared (before the session) or updated (after it).
// The phone's clock is pinned, so the screens don't depend on when they are taken.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const WHO = process.env.WHO || 'casey';
const STAGE = process.env.STAGE || 'none';
const at = { clock: STAGE === 'updated' ? '2026-11-25T01:30:00Z' : '2026-11-24T08:10:00Z', timezone: 'Australia/Perth' };

const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-02-01T00:00:00Z', status: 'approved', extra_roles: [], preferred_name: null, title: null, head_physio: false, date_of_birth: '1985-05-05', wwcc_number: 'WWC0012345E', wwcc_expires_on: '2029-06-30', wwcc_exempt_reason: null, stood_down_at: null };
const people = {
  casey: { ...base, id: uuid(2), email: 'casey@example.com', full_name: 'Casey Morris', role: 'coach' },
  jordan: { ...base, id: uuid(10), email: 'jordan@example.com', full_name: 'Jordan Lee', role: 'athlete', under_17: true, date_of_birth: '2010-07-01', wwcc_number: null, wwcc_expires_on: null },
  dana: { ...base, id: uuid(1), email: 'dana@example.com', full_name: 'Dana Price', role: 'admin' },
};
const me = people[WHO];
export const user = { id: me.id, email: me.email };

const group = (n, name) => ({ id: uuid(n), name, sort_order: n - 100, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null });
const u17 = group(101, '17 & Under Squad'), u20 = group(102, '20 & Under Squad'), open = group(103, 'Open Squad');
const teams = [u17, u20, open];
const memberships = { casey: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: u17 }], jordan: [{ team_role: 'athlete', coach_title: null, selection: null, team: u17 }], dana: [] }[WHO];

const NOTES = 'Warm up, 15 min: ladder footwork\n1. 3v2 attack, centre third\n2. Defence on the circle edge\n3. Shooting pairs, 10 shots each\nMatch play, 25 min: 7v7\nCool down, 5 min';
const AFTER = `${NOTES}\n\nAfterwards: we spent longer on the 3v2 and left out the shooting pairs. Start with them on Thursday.`;
const plan = (n, team, title, session_on, o = {}) => ({
  id: uuid(700 + n), team_id: team.id, team_name: team.name, title, session_on, starts_at: '18:00:00', ends_at: '19:30:00', location: 'Main courts', notes: null, run_by: null,
  share_team_coaches: true, share_athletes: true, author_id: uuid(2), author_name: 'Casey Morris', author_position: 'Head coach', copied_from: null, file_count: 0, is_new: false, has_notes: true,
  created_at: `${session_on}T04:20:00Z`, edited_at: null, edited_by_name: null, ...o,
});
const mia = { author_id: uuid(5), author_name: 'Mia Lopez', author_position: 'Head coach' };
const admin = { author_id: uuid(1), author_name: 'Dana Price', author_position: 'Admin' };
const tuesday = plan(1, u17, 'Tuesday training', '2026-11-24', {
  notes: STAGE === 'updated' ? AFTER : NOTES, file_count: 1, is_new: WHO === 'jordan',
  ...(STAGE === 'updated' ? { edited_at: '2026-11-25T01:05:00Z', edited_by_name: 'Casey Morris' } : {}),
});
const thursday = plan(2, u17, 'Thursday training', '2026-11-19');
const earlier = plan(3, u17, 'Tuesday training', '2026-11-17', { file_count: 2 });
const circuit = plan(4, u17, 'Conditioning circuit', '2026-11-21', { ...admin, run_by: 'Peak Performance Gym', starts_at: '08:00:00', ends_at: '09:00:00' });
const clinic = plan(5, u20, 'Shooting clinic', '2026-11-18', { ...mia, is_new: true, file_count: 1, notes: 'Warm up (10 min): ball handling in pairs.\n\nStations (40 min), 8 minutes each:\n1. Balance and follow through\n2. Shots off one step\n3. Turn and shoot\n4. Rebounds\n5. Feeder and shooter pairs\n\nFinish (10 min): first to 15 goals.' });
const report = [tuesday, thursday, earlier, circuit, clinic, plan(6, u20, 'Wednesday training', '2026-11-11', { ...mia, file_count: 1 }), plan(7, u17, 'Thursday training', '2026-11-12', { author_id: uuid(6), author_name: 'Alex Nguyen', author_position: 'Assistant coach' }), plan(8, u20, 'Wednesday training', '2026-11-04', mia)];
const written = STAGE !== 'none';
const file = (n, of, name, type) => ({ id: uuid(n), plan_id: of.id, path: `${of.id}/${uuid(n + 100)}/${name}`, name, content_type: type, size_bytes: 820000, added_by_name: of.author_name, created_at: of.created_at });
const files = [file(801, tuesday, 'court-drill.jpg', 'image/jpeg'), file(802, clinic, 'Shooting stations.pdf', 'application/pdf')];
const coaches = [
  { profile_id: uuid(5), full_name: 'Mia Lopez', groups: '20 & Under Squad', team_ids: [u20.id] },
  { profile_id: uuid(7), full_name: 'Tom Becker', groups: 'Open Squad', team_ids: [open.id] },
  { profile_id: uuid(6), full_name: 'Alex Nguyen', groups: '17 & Under Squad', team_ids: [u17.id] },
];

const vevent = (uid, from, to, title) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${from}`, `DTEND:${to}`, `SUMMARY:${title}`, 'LOCATION:Main courts', 'END:VEVENT'].join('\r\n');
export const ics = () => ['BEGIN:VCALENDAR', 'VERSION:2.0',
  vevent('s0', '20261119T100000Z', '20261119T113000Z', 'Thursday training'), vevent('s1', '20261124T100000Z', '20261124T113000Z', 'Tuesday training'),
  vevent('s2', '20261126T100000Z', '20261126T113000Z', 'Thursday training'), 'END:VCALENDAR'].join('\r\n');

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  const asked = (key) => params.get(key)?.replace(/^eq\./, '');
  if (table === 'profiles') return params.get('status') ? [me, me] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return teams;
  if (table === 'calendars') return [{ id: uuid(601), name: '17 & Under Squad', url: 'https://cal.test/squad.ics', color: null, team: null, calendar_audiences: [{ kind: 'team', role: null, post: null, team_id: u17.id, team: { kind: 'squad' } }] }];
  if (table === 'rpc/session_plan_summary') return [{ can_add: WHO !== 'jordan', shared: 2, new_shared: 1 }];
  if (table === 'rpc/shared_session_plans') return WHO === 'jordan' ? [...(written ? [tuesday] : []), circuit, thursday, earlier] : WHO === 'casey' ? [circuit, clinic] : [];
  if (table === 'rpc/session_plan_coaches') return coaches;
  if (table === 'rpc/session_plan_report') return report;
  if (table === 'rpc/mark_session_plan_seen') return null;
  if (table === 'session_plans') {
    if (asked('id')) return report.find((p) => p.id === asked('id')) ?? null;
    return WHO === 'casey' ? [...(written ? [tuesday] : []), thursday, earlier].map((p) => ({ ...p, session_plan_files: [{ count: p.file_count }] })) : [];
  }
  if (table === 'session_plan_files') return files.filter((f) => f.plan_id === asked('plan_id'));
  // Only the plan's author and admins are given the names it is shared with.
  if (table === 'session_plan_shares') return WHO === 'casey' && asked('plan_id') === tuesday.id ? [{ profile_id: uuid(5) }] : [];
  if (table === 'rpc/check_in_summary') return WHO === 'casey' ? [{ team_id: u17.id, team_name: u17.name, team_kind: 'squad', squad_id: null, athlete_count: 12, checked_in_count: 9, flagged_count: 0 }] : [];
  if (table === 'rpc/club_season_start_month') return 5;
  if (table === 'fixtures' || table === 'message_recipients' || table === 'personal_tasks') return [];
  return undefined;
}

const EDIT = '/session-plans/edit';
const write = { 'Warm up, drills, focus areas, anything you want to record': NOTES };
const conditioning = [['For example, Tuesday training', 'Conditioning circuit'], ['6:00 pm', '8:00 am'], ['7:30 pm', '9:00 am'], ['For example, Main court', 'Main courts'],
  ['For example, the S&C partner', 'Peak Performance Gym'], ['Warm up, drills, focus areas, anything you want to record', 'Four stations, three rounds: sled, box step, medicine ball, shuttle run.']];
export const shots = [
  { name: 'plan-switch', path: '/admin/club/features', height: 1900 },
  { name: 'plan-session', path: '/', height: 844, click: ['Tuesday training'] },
  { name: 'plan-new', path: EDIT, height: 1300, wait: 3500 },
  { name: 'plan-write', path: EDIT, height: 1700, wait: 3500, click: ['Tuesday training'], then: { fill: write } },
  { name: 'plan-files', path: EDIT, height: 2300, wait: 3500, click: ['Tuesday training', 'Photos and files'], choose: { button: 'Choose photos', file: 'documents/court-drill.jpg' }, then: { fill: write } },
  { name: 'plan-share', path: EDIT, height: 2200, wait: 3500, click: ['Tuesday training', 'Share with'], then: { fill: write } },
  { name: 'plan-share-ticked', path: EDIT, height: 2200, wait: 3500, click: ['Tuesday training', 'Share with', 'Its athletes', 'Mia Lopez (20 & Under Squad)'], then: { fill: write } },
  { name: 'plan-athlete', path: '/session-plans', height: 844 },
  { name: 'plan-read', path: `/session-plans/${tuesday.id}`, height: 1000 },
  { name: 'plan-session-has', path: '/', height: 844, click: ['Tuesday training'] },
  { name: 'plan-own', path: `/session-plans/${tuesday.id}`, height: 1250 },
  { name: 'plan-admin', path: EDIT, height: 1700, wait: 3500, click: ['17 & Under Squad'], then: { fill: conditioning } },
  { name: 'plan-shared', path: '/session-plans', height: 844, click: ['Shared with me (1 new)'] },
  { name: 'plan-shared-open', path: `/session-plans/${clinic.id}`, height: 1000 },
  { name: 'plan-report-tablet', path: '/admin/reports/session-plans', width: 860, height: 1100, wait: 3500 },
  { name: 'plan-report-groups', path: '/admin/reports/session-plans', width: 860, height: 1100, wait: 3500, click: ['By squad or team'] },
].map((shot) => ({ ...shot, ...at }));
