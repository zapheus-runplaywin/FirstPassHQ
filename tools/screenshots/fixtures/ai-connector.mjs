// The AI connector (docs/specs/ai-connector.md): Club setup > AI connector,
// turned on, with its address and the latest uses. MODE=off shows it before anyone turns it on.
// MODE=committee: a committee member with a current check on Reports, with Ask an AI assistant.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const committee = process.env.MODE === 'committee';
export const user = committee
  ? { id: uuid(21), email: 'gale.committee@example.com' }
  : { id: uuid(1), email: 'alex.admin@example.com' };

const inAYear = new Date(Date.now() + 400 * 86_400_000).toISOString().slice(0, 10);
const profile = committee
  ? {
      id: user.id, email: user.email, full_name: 'Gale Committee', playhq_email: null,
      role: 'committee', status: 'approved', requested_role: null, requested_team_id: null, join_requested_at: null,
      wwcc_number: 'WWC0021', wwcc_expires_on: inAYear, wwcc_validated_at: new Date().toISOString(),
      verified_at: new Date().toISOString(), date_of_birth: '1975-03-02',
    }
  : {
      id: user.id, email: user.email, full_name: 'Alex Admin', playhq_email: null,
      role: 'admin', status: 'approved', requested_role: null, requested_team_id: null, join_requested_at: null,
    };
const off = process.env.MODE === 'off';
const ago = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();
const uses = [
  { at: ago(2), member_name: 'Gale Committee', tool: 'report_attendance', rows: 4 },
  { at: ago(3), member_name: 'Alex Admin', tool: 'approve_join_request', rows: 1 },
  { at: ago(4), member_name: 'Alex Admin', tool: 'join_requests', rows: 3 },
  { at: ago(6), member_name: 'Alex Admin', tool: 'screening_checks', rows: 2 },
  { at: ago(9), member_name: 'Alex Admin', tool: 'club_overview', rows: 1 },
  { at: ago(60 * 26), member_name: 'Jordan Lee', tool: 'upcoming_events', rows: 6 },
  { at: ago(60 * 26 + 2), member_name: 'Jordan Lee', tool: 'members', rows: 41 },
  { at: ago(60 * 50), member_name: 'Alex Admin', tool: 'turned on', rows: 0 },
];

export function handle({ path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return profile;
  if (table === 'rpc/ai_connector_access') return committee ? { tools: 'reports', on: true } : { tools: 'all', on: !off };
  if (table === 'rpc/admin_ai_connector') {
    return off
      ? { on: false, changed_by_name: null, changed_at: null, ready: true, uses: [] }
      : { on: true, changed_by_name: 'Alex Admin', changed_at: ago(60 * 50), ready: true, uses };
  }
  if (table === 'teams' || table === 'calendars' || table === 'team_members') return [];
  return undefined;
}

export const shots = committee
  ? [{ name: 'committee-ai-reports', path: '/admin/reports', height: 1600 }]
  : [{ name: off ? 'ai-connector-off' : 'ai-connector', path: '/admin/club/ai-connector', height: 1500 }];
