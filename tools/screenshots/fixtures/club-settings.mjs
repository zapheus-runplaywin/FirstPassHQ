// Club settings: an admin sets the club's name, colours, logo and features.
// MODE=default (built-in generic look), MODE=thunder (West Coast Thunder's
// saved settings), MODE=hawks (another club's colours with
// Injuries, Awards and Daily check-ins turned off), MODE=light (a light
// background with dark text), MODE=records (Thunder's settings scrolled to
// Keeping records, with removal switched on; one tall shot of the bottom of
// the page, height 4100, 8200 px tall since medical details: club-settings-records
// is the earlier crop of the top; crop 990-2390, 2455-3585 and 3585-4470 px
// into -safety, -surveys and -injury). MODE=stalled: an admin's home with the
// red "Old records haven't been removed" to-do (records-removal-stalled).
// MODE=pilot (team pilot, 2026-11-16): Thunder's settings with Injuries and
// Attendance on for pilot teams only and the 20 & Under squad in the pilot:
// club-settings-features (the features with Who sees each) and
// club-settings-pilot (Pilot squads and teams). Crop features 660-2060 px.
// MODE=off (2026-11-19): Thunder's settings with Injuries just switched off
// before saving, with 3 injuries open and 2 clearances waiting:
// club-settings-feature-off (the warning under the Injuries switch).
// 2026-11-20: Club settings split into four pages: /admin/club/brand,
// /admin/club/features, /admin/club/options and /admin/club/records.
// MODE=thunder also shoots Club options (club-settings-physios). MODE=records
// shoots Record keeping (club-settings-records, and -safety with a row opened).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(1), email: 'admin@example.com' };
const admin = {
  id: user.id, email: user.email, full_name: 'Sam', playhq_email: null, role: 'admin', status: 'approved',
  requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: null,
};
const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, archived: false };
const pilotGroups = [
  squad,
  { id: uuid(102), name: '20 & Under', sort_order: 2, kind: 'squad', season: 2026, squad_id: null, archived: false },
  { id: uuid(103), name: '20 & Under A', sort_order: 3, kind: 'team', season: 2026, squad_id: uuid(102), archived: false },
  { id: uuid(104), name: '17 & Under', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, archived: false },
];

import { thunderProfile } from './thunder-club.mjs';

const hawks = process.env.MODE === 'hawks';
const stalled = process.env.MODE === 'stalled';
const records = process.env.MODE === 'records' || stalled;
const pilot = process.env.MODE === 'pilot';
const off = process.env.MODE === 'off';
// MODE=zone (2026-11-22): Club options with the Time zone setting, Sydney chosen.
const zone = process.env.MODE === 'zone';
// MODE=wellbeing (2026-12-02): Club options with Wellbeing flags, adults to
// their physios and Include under 18s ticked.
const wellbeing = process.env.MODE === 'wellbeing';
const thunder = process.env.MODE === 'thunder' || records || pilot || off || zone || wellbeing;
const light = process.env.MODE === 'light';
const profile = thunder
  ? thunderProfile
  : light
  ? {
      club_name: 'Bayside Sharks', short_name: 'Sharks', background_colour: '#F2F5F8', text_colour: '#000000',
      hero_colour: '#0057B8', logo_path: null, features: {}, updated_at: '2026-10-08T03:00:00Z',
    }
  : hawks
  ? {
      club_name: 'Coastal Hawks', short_name: 'Hawks', background_colour: '#0A1F44', text_colour: '#FFFFFF',
      hero_colour: '#E31B23', logo_path: null, features: { injuries: false, awards: false, checkIns: false },
      updated_at: '2026-10-08T03:00:00Z',
    }
  : {
      club_name: null, short_name: null, background_colour: null, text_colour: null, hero_colour: null,
      logo_path: null, features: {}, updated_at: null,
    };

export const clubProfile = profile;

export function handle({ method, path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return method === 'HEAD' ? [{}, {}] : admin;
  if (table === 'team_members') return [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }];
  if (table === 'teams') return pilot ? pilotGroups : [squad];
  if (table === 'rpc/physios_get_club_messages') return thunder;
  // Since 8 December 2026 an admin picks any number of roles for adults' flags.
  if (table === 'rpc/wellbeing_flag_routes') {
    return wellbeing
      ? { adult_roles: ['physios', 'head_coach'], committee_member: null, include_under_18: true, adults: 'physios' }
      : { adult_roles: ['physios'], committee_member: null, include_under_18: false, adults: 'physios' };
  }
  if (table === 'rpc/wellbeing_flag_committee_choices') {
    return [{ id: uuid(40), full_name: 'Kim Committee', can_act: true }];
  }
  if (pilot && table === 'rpc/admin_pilot_settings') {
    return [{ pilot_features: ['attendance', 'injuries'], pilot_team_ids: [uuid(102)] }];
  }
  if (off && table === 'rpc/visible_injuries') {
    return [{ id: uuid(201), status: 'injured' }, { id: uuid(202), status: 'clearance_requested' }, { id: uuid(203), status: 'coach_endorsed' }];
  }
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return method === 'HEAD' ? [{}] : [];
  if (table === 'rpc/record_retention') {
    return {
      enabled: records, check_ins_months: 12, goals_months: 12, messages_months: 36,
      attendance_months: 12, certificates_months: 12, access_log_months: 84,
      updated_by_name: records ? 'Sam Admin' : null, updated_at: records ? '2026-10-16T02:30:00Z' : null,
    };
  }
  if (table === 'rpc/child_messages_keep_months') return 84;
  if (table === 'rpc/injury_documents_keep_days') return 365;
  if (table === 'rpc/medical_keep_months') return 24;
  if (table === 'rpc/removal_run_status') {
    // The nightly run at 2:17 am Perth, or four days ago for MODE=stalled.
    const day = new Date();
    day.setUTCDate(day.getUTCDate() - (stalled ? 4 : 0));
    const ran = `${day.toISOString().slice(0, 10)}T02:17:00Z`;
    return { last_run_at: ran, last_ok_at: ran, failed_step: null, overdue: stalled };
  }
  if (stalled && table === 'rpc/admin_safety_todos') {
    return {
      wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0, exemptions_ending: 0,
      athletes_without_date_of_birth: 0, wwcc_to_validate: 0, wwcc_to_link: 0, notices_to_report: 0,
      wwc_officer_missing: 0, child_safety_officer_missing: 0, complaints_manager_missing: 0, wwcc_people: 0,
    };
  }
  if (table === 'rpc/club_season_start_month') return 5;
  if (table === 'rpc/club_season_start_chosen') return true;
  if (table.startsWith('rpc/')) return [];
  return undefined;
}

export const shots = wellbeing
  ? [{ name: 'club-settings-wellbeing-flags', path: '/admin/club/options', height: 2600, settle: 800 }]
  : zone
  ? [{ name: 'club-settings-time-zone', path: '/admin/club/options', height: 2300, click: ['Sydney'], settle: 800 }]
  : off
  ? [{ name: 'club-settings-feature-off', path: '/admin/club/features', height: 1700, click: ['Injuries'], toggle: ['Injuries'], settle: 1200, scroll: 0 }]
  : stalled
  ? [{ name: 'records-removal-stalled', path: '/', height: 1400 }]
  : pilot
  ? [
      { name: 'club-settings-features', path: '/admin/club/features', height: 1400 },
      { name: 'club-settings-pilot', path: '/admin/club/features', height: 1400, click: ['Pilot squads and teams'], scroll: 3000 },
    ]
  : records
  ? [
      { name: 'club-settings-records', path: '/admin/club/records', height: 1400 },
      // Attendance kept 5 years, so its row says what's recommended.
      { name: 'club-settings-records-safety', path: '/admin/club/records', height: 1400, click: ['Attendance', '5 years'] },
    ]
  : thunder
  ? [
      { name: 'club-settings', path: '/admin/club/brand', height: 1400 },
      { name: 'club-settings-features', path: '/admin/club/features', height: 1400 },
      { name: 'club-settings-physios', path: '/admin/club/options', height: 1400 },
    ]
  : light
  ? [
      { name: 'light-home', path: '/', height: 844 },
      { name: 'light-club-settings', path: '/admin/club/brand', height: 1400, scroll: 1100 },
    ]
  : hawks
  ? [
      { name: 'hawks-home', path: '/', height: 844 },
      { name: 'hawks-club-settings', path: '/admin/club/brand', height: 1400 },
      { name: 'hawks-features', path: '/admin/club/features', height: 1400 },
      { name: 'hawks-administration', path: '/administration', height: 844 },
    ]
  : [
      { name: 'generic-home', path: '/', height: 844 },
      { name: 'generic-club-settings', path: '/admin/club/brand', height: 1400 },
      { name: 'generic-sign-in', path: '/', signedOut: true },
      { name: 'administration', path: '/administration', height: 1400 },
    ];
