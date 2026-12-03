// Daily check-ins. MODE=athlete|sheet|done|coach|committee|sessions.
//   sheet - the check-in as a sheet over Today, and Today once its last answer has saved
//   sessions - an athlete logging a training session under the check-in, with four weeks of sessions (R10)
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: '1980-01-01', wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01', wwcc_exempt_reason: null, stood_down_at: null };
const coach = mode === 'coach';
const me = coach
  ? { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' }
  : mode === 'committee'
    ? { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee' }
    : { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete' };
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const team = { id: uuid(102), name: 'Open A', sort_order: 1, kind: 'team', season: 2026, squad_id: uuid(101) };
const memberships = mode === 'committee' ? [] : coach
  ? [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }, { team_role: 'coach', coach_title: 'head_coach', selection: null, team }]
  : [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }];

const pad = (n) => String(n).padStart(2, '0');
const dayOffset = (d) => { const t = new Date(); t.setDate(t.getDate() - d); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
const scores = [[4, 4, 3, 4], [3, 2, 3, 3], [5, 4, 4, 5], [4, 3, 2, 3], [2, 3, 3, 3], [4, 4, 4, 4], [5, 5, 4, 5]];
const notes = { 1: 'Tight calves after Sunday’s game', 4: 'Late night finishing an assignment' };
const history = scores.map(([sleep, soreness, stress, mood], i) => ({
  id: uuid(500 + i), athlete_id: uuid(10), day: dayOffset(i + (mode === 'done' ? 0 : 1)), sleep, soreness, stress, mood,
  note: notes[i] ?? null, updated_at: new Date().toISOString(),
}));

// Four weeks of logged sessions: [days ago, kind, minutes, effort].
const sessionRows = [
  [0, 'training', 90, 6], [2, 'game', 60, 8], [3, 'gym', 45, 4], [5, 'training', 90, 7],
  [8, 'training', 90, 5], [9, 'game', 60, 7], [12, 'training', 75, 5],
  [15, 'training', 90, 5], [16, 'game', 60, 6], [19, 'gym', 40, 4],
  [22, 'training', 60, 5], [24, 'game', 60, 7],
];
const sessionLogs = sessionRows.map(([ago, kind, minutes, rpe], i) => ({
  id: uuid(800 + i), athlete_id: uuid(10), day: dayOffset(ago), kind, minutes, rpe, updated_at: new Date().toISOString(),
}));

const athletes = [
  ['Priya Shah', [2, 2, 3, 3], 'Hamstring still tight, slept badly'],
  ['Tom Becker', [4, 4, 1, 2], null],
  ['Alex Nguyen', [4, 4, 3, 4], null],
  ['Lena Ortiz', [5, 4, 4, 5], null],
  ['Sam Lee', [4, 3, 4, 4], 'Feeling good for Saturday'],
  ['Mia Chen', null, null],
  ['Jordan Park', null, null],
];
const board = athletes.map(([full_name, s, note], i) => ({
  athlete_id: uuid(10 + i), full_name,
  sleep: s?.[0] ?? null, soreness: s?.[1] ?? null, stress: s?.[2] ?? null, mood: s?.[3] ?? null,
  note, checked_in_at: s ? new Date().toISOString() : null,
}));

// What the check-in sheet saved (MODE=sheet), so Today shows it done afterwards.
let savedToday = null;

export function handle({ path, params, single, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return [squad, team];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'session_logs') return mode === 'sessions' || coach ? sessionLogs : [];
  if (table === 'rpc/save_session_log') return uuid(899);
  if (table === 'rpc/save_check_in') {
    savedToday = { id: uuid(599), athlete_id: uuid(10), day: body.p_day, sleep: body.p_sleep, soreness: body.p_soreness, stress: body.p_stress, mood: body.p_mood, note: body.p_note || null, updated_at: new Date().toISOString() };
    return savedToday.id;
  }
  if (table === 'check_ins') {
    if (single) return mode === 'done' ? history[0] : savedToday;
    // Today's check-in alone (Today asks for one day), or the last two weeks.
    const asked = params.get('day') ?? '';
    const day = asked.startsWith('eq.') ? asked.slice(3) : null;
    if (day) return [savedToday, ...history].filter((c) => c && c.day === day);
    return savedToday ? [savedToday, ...history] : history;
  }
  if (table === 'rpc/check_in_summary') return [
    { team_id: uuid(101), team_name: 'Open Squad', team_kind: 'squad', squad_id: null, athlete_count: 7, checked_in_count: 5, flagged_count: 2 },
    { team_id: uuid(102), team_name: 'Open A', team_kind: 'team', squad_id: uuid(101), athlete_count: 5, checked_in_count: 4, flagged_count: 2 },
  ];
  if (table === 'rpc/check_in_board') return board;
  if (table === 'rpc/check_in_trend') {
    const n = Math.round((new Date(body.p_until) - new Date(body.p_since)) / 86400000) + 1;
    // A team of 12 that doesn't all check in every day: single days rarely
    // reach 5, but the rolling three days usually do.
    const dayCount = (i) => {
      const d = new Date(body.p_since); d.setDate(d.getDate() + i);
      const weekend = d.getDay() === 0 || d.getDay() === 6;
      return weekend ? (i % 3 === 0 ? 0 : 2) : 2 + ((i * 7) % 4);
    };
    return Array.from({ length: n }, (_, i) => {
      const d = new Date(body.p_since); d.setDate(d.getDate() + i);
      const checked = dayCount(i);
      const window = checked + dayCount(i - 1) + dayCount(i - 2);
      const w = (base, amp, phase) => Math.round((base + amp * Math.sin((i + phase) / 3.5)) * 10) / 10;
      const ok = window >= 5;
      return {
        day: d.toISOString().slice(0, 10), checked_in_count: checked, window_count: window,
        flagged_count: ok ? (i % 4 === 0 ? 2 : i % 3 === 0 ? 1 : 0) : null,
        avg_sleep: ok ? w(3.7, 0.5, 0) : null, avg_soreness: ok ? w(3.3, 0.6, 2) - (i > n - 6 ? 0.6 : 0) : null,
        avg_stress: ok ? w(3.5, 0.4, 4) : null, avg_mood: ok ? w(3.9, 0.3, 1) : null,
      };
    });
  }
  if (table === 'rpc/check_in_overview') {
    const g = (id, name, kind, athletes, checked, flagged, s) => ({
      team_id: uuid(id), team_name: name, team_kind: kind, season: 2026, athlete_count: athletes, checked_in_count: checked,
      flagged_count: s ? flagged : null, avg_sleep: s?.[0] ?? null, avg_soreness: s?.[1] ?? null, avg_stress: s?.[2] ?? null, avg_mood: s?.[3] ?? null,
    });
    return [
      g(102, 'Open A', 'team', 12, 10, 2, [3.8, 3.1, 3.4, 3.9]),
      g(103, 'Open', 'team', 9, 6, 0, [4.1, 3.6, 3.8, 4.2]),
      g(104, '20 & Under Squad', 'squad', 18, 11, 3, [3.2, 3.5, 2.9, 3.6]),
      g(105, '17 & Under Squad', 'squad', 16, 2, null, null),
      g(106, 'Lightning Academy', 'squad', 14, 9, 1, [4.0, 4.2, 3.7, 4.3]),
    ];
  }
  return undefined;
}

export const shots = {
  athlete: [
    { name: '1-athlete-home', path: '/', height: 844 },
    { name: '2-check-in', path: '/check-in', height: 1500 },
  ],
  done: [{ name: '3-check-in-done', path: '/check-in', height: 1900 }],
  // The check-in as a sheet over Today (redesign item 9): two answered, then all four (it saves and closes).
  sheet: [
    { name: 'check-in-sheet', path: '/', height: 700, click: ['Do your daily check-in'], then: { press: ['4: Well', '2: Sore'] }, settle: 600 },
    { name: 'check-in-saved', path: '/', height: 560, click: ['Do your daily check-in'], then: { press: ['4: Well', '2: Sore', '4: Relaxed', '5: Great'] }, settle: 800 },
  ],
  sessions: [
    { name: 'session-log-weeks', path: '/check-in', height: 3200 },
    { name: 'session-log', path: '/check-in', height: 3600, click: ['Log a session'], then: { fill: { 'For example, 90': '75' }, click: ['Game', '7'] } },
  ],
  committee: [
    { name: '7-committee-home', path: '/', height: 844 },
    { name: '8-committee-overview', path: '/check-ins', height: 1300 },
    { name: '9-committee-club-trends', path: '/check-ins', height: 1500, click: ['Trends'] },
  ],
  coach: [
    { name: '4-coach-home', path: '/', height: 844 },
    { name: '5-coach-board', path: '/check-ins', height: 1300 },
    { name: '10-coach-trends', path: '/check-ins', height: 1500, click: ['Trends', '2 weeks'] },
    { name: '6-athlete-history', path: `/check-ins/athlete/${uuid(10)}`, height: 1200 },
    { name: '11-athlete-sessions', path: `/check-ins/athlete/${uuid(10)}`, height: 3000 },
  ],
}[mode];
