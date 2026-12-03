// Asking to join, in steps (1 December 2026, thread "Make unclear jobs step-by-step").
// MODE=you|role|child|guardian|noapp|hidden|under13|setup|helper|send. Each mode is someone on the
// join screen whose earlier answers fill the steps, so a shot only taps Next to reach its step.
// Sample people only. Built from the e2e web build (`npm run e2e:build`), served on 8099.
const mode = process.env.MODE ?? 'you';
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const hidden = mode === 'hidden';
export const user = { id: uuid(2), email: hidden ? 'x7q2k9@privaterelay.appleid.com' : 'jordan.lee@example.com' };

const squads = ['Open Squad', '20 & Under Squad', '17 & Under Squad'].map((name, i) => ({
  id: uuid(100 + i), name, season: 2026, squad_id: null, kind: 'squad', archived_at: null,
}));

const answers = {
  you: { full_name: 'Jordan Lee', declared_date_of_birth: '1999-07-02' },
  role: { full_name: 'Jordan Lee', declared_date_of_birth: '1999-07-02', requested_role: 'coach' },
  child: {
    full_name: 'Mia Lee', declared_date_of_birth: '2011-03-14', requested_role: 'athlete',
    requested_team_id: squads[2].id, guardian_email: 'chris.lee@example.com',
  },
  send: {
    full_name: 'Mia Lee', declared_date_of_birth: '2011-03-14', requested_role: 'athlete',
    requested_team_id: squads[2].id, guardian_email: 'chris.lee@example.com',
  },
  guardian: { full_name: 'Chris Lee', declared_date_of_birth: '1984-07-02', requested_role: 'guardian' },
  noapp: { full_name: 'Chris Lee', declared_date_of_birth: '1984-07-02', requested_role: 'guardian' },
  hidden: { full_name: 'Jordan Lee', declared_date_of_birth: '1999-07-02', requested_role: 'coach', requested_team_id: squads[0].id },
  under13: { full_name: 'Sam Small', declared_date_of_birth: '2015-03-14' },
  setup: { full_name: 'Sam First' },
  helper: {
    full_name: 'Pat Helper', declared_date_of_birth: '1990-05-05', requested_role: 'volunteer',
    volunteer_task: 'Bench helper at the State carnival', volunteer_from: '2026-12-12', volunteer_until: '2026-12-13',
    volunteer_screening: 'card', declared_wwcc_number: 'WWC2468135',
  },
}[mode];

const profile = {
  id: user.id, email: user.email, playhq_email: null, role: 'guest', extra_roles: [], status: 'pending',
  requested_role: null, requested_team_id: null, join_requested_at: null, ...answers,
};

export function handle({ path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return profile;
  if (table === 'rpc/first_admin_setup_open') return mode === 'setup';
  if (table === 'rpc/join_password_required') return mode === 'send';
  if (table === 'teams') return squads;
  if (table === 'calendars' || table === 'team_members') return [];
  return undefined;
}

const path = '/join';
const next = (n) => Array.from({ length: n }, () => 'Next');
export const shots = {
  you: [{ name: 'join', path, height: 600 }],
  role: [{ name: 'join-role', path, click: next(1), height: 1150 }],
  child: [{ name: 'join-under-18', path, click: next(2), height: 760 }],
  guardian: [{ name: 'join-guardian', path, click: next(2), then: { fill: { '7KQ-4MD': '7KQ-4MD' } }, height: 700 }],
  noapp: [{
    name: 'no-app-child-join', path, click: [...next(2), 'No, they won’t use the app'],
    then: { fill: { 'DD/MM/YYYY': '04/05/2016' }, click: ['17 & Under Squad'] }, height: 900,
  }],
  hidden: [{ name: 'join-hidden-email', path, click: next(3), height: 600 }],
  under13: [{ name: 'join-under-13', path, click: next(1), height: 700 }],
  setup: [{ name: 'join-first-admin', path, fill: { '7KQ4-MD2P-XY9Z': '7KQ4-MD2P-XY9Z' }, height: 900 }],
  helper: [{ name: 'join-volunteer', path, click: next(2), height: 1000 }],
  send: [
    { name: 'join-confirm', path, click: next(3), then: { fill: { 'Ask a club admin for it': 'netball42' } }, height: 600 },
    { name: 'join-send', path, click: next(3), then: { fill: { 'Ask a club admin for it': 'netball42' }, click: ['Next'] }, height: 900 },
  ],
}[mode];
