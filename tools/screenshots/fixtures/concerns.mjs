// Safeguarding contacts, Raise a concern and the concerns register
// (child-safety audit finding 3). MODE=raise|settings|register|concern|home|wellbeing|injurycommittee|lights|reported|report|guardians|titles|about.
//   raise    - a parent raising a concern, with one raised earlier
//   settings - an admin's Safeguarding settings
//   register - the Child Safety Officer's concerns register
//   concern  - one concern with the referral prompt and what's been done
//   home     - a parent's home screen, scrolled to Raise a concern
//   lights   - an admin's home: the Urgent new-concern to-do and the Concerns card's traffic lights
//   reported - a concern raised with Report this message, its copy of the message, and Who it's about searched with "A"
//   report   - an athlete reporting a message: the message shown on the Raise a concern form
//   wellbeing - the Child Safety Officer's wellbeing flags (dates relative to today)
//   injurycommittee - Safeguarding settings with injuries seen by chosen committee members (R7)
//   guardians - a concern about a child showing their verified parents and guardians, and who has looked
//   titles   - the home header of a statistician who is the Child Safety Officer and WWC Registration Officer
//   acting   - an admin acting in every empty safeguarding post: home titles with "(acting)", and the contacts on Raise a concern
//   clocks   - the Child Safety Officer's to-dos: an Urgent concern escalated to them and an Important one they lead (concern-clock-todos.png)
//   escalation - a concern that escalated: the Escalation card with a step passed over (concern-escalation.png)
//   times    - an admin's Concern times (concern-times.png)
//   chain    - the Complaints Manager's escalation chain (escalation-chain.png)
//   access-ask    - the Child Safety Officer asking to read messages for concern C-0012 (message-access-ask.png)
//   access-answer - an admin answering that request, justification typed (message-access-answer.png)
//   access-read   - the officer reading under the approved request, one message opened (message-access-read.png)
// Sample people only.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'raise';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, stood_down_at: null };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' };
const officer = { ...base, id: uuid(2), email: 'jo@example.com', full_name: 'Jo Bennett', role: 'committee', title: 'Child Safety Officer', wwcc_number: 'WWC0200002', wwcc_expires_on: '2028-06-01' };
const manager = { ...base, id: uuid(3), email: 'priya@example.com', full_name: 'Priya Shah', role: 'committee', title: 'Secretary', wwcc_number: 'WWC0300003', wwcc_expires_on: '2027-11-20' };
const parent = { ...base, id: uuid(4), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'guardian' };
const president = { ...base, id: uuid(5), email: 'chris@example.com', full_name: 'Chris Taylor', role: 'committee', title: 'President', wwcc_number: 'WWC0500005', wwcc_expires_on: '2028-02-01' };
const treasurer = { ...base, id: uuid(6), email: 'dana@example.com', full_name: 'Dana Wills', role: 'committee', title: 'Treasurer', wwcc_exempt_reason: 'Treasurer, no contact with children' };
const stats = { ...officer, id: uuid(2), full_name: 'Sam Stats', role: 'statistician', title: null };
const me = { clocks: officer, escalation: officer, times: admin, chain: admin, acting: admin, about: officer, 'access-ask': officer, 'access-answer': admin, 'access-read': officer, guardians: officer, titles: stats, raise: parent, home: parent, settings: admin, phoneflag: admin, phonelocal: admin, phoneintl: admin, phoneemail: admin, register: officer, concern: officer, wellbeing: officer, injurycommittee: admin, lights: admin, reported: officer, report: { ...parent, id: uuid(8), full_name: 'Sixteen Athlete', role: 'athlete' } }[mode];
export const user = { id: me.id, email: me.email };

const contacts = { child_safety_officer_id: officer.id, child_safety_officer_name: 'Jo Bennett', complaints_manager_id: manager.id, complaints_manager_name: 'Priya Shah', governing_body_name: 'State netball association', governing_body_phone: process.env.PHONE ?? '1800 000 000', governing_body_url: 'https://example.com/complaints', policy_url: 'https://example.com/safeguarding-policy' };
const concerns = [
  { id: uuid(501), reference: 'C-0009', created_at: '2026-10-12T08:10:00Z', raised_by_name: 'Alex Morgan', anonymous: false, contact_ok: true, contact_details: '0400 000 000, after 5pm', about_member_id: null, about_member_name: null, about_text: 'A parent at the Saturday game', happened_on: '2026-10-11', body: 'A parent on the sideline was shouting at the 15s and grabbed one girl by the arm after the game. She looked upset and left with her mum.', involves_child: 'yes', context: null, status: 'received', closed_at: null, last_action_at: null },
  { id: uuid(502), reference: 'C-0008', created_at: '2026-10-09T03:00:00Z', raised_by_name: null, anonymous: true, contact_ok: false, contact_details: null, about_member_id: null, about_member_name: null, about_text: null, happened_on: null, body: 'Someone keeps commenting on my photos online and says they know me from netball.', involves_child: 'yes', context: 'Daily check-in', status: 'referred', closed_at: null, last_action_at: '2026-10-09T05:00:00Z' },
  { id: uuid(503), reference: 'C-0005', created_at: '2026-09-20T03:00:00Z', raised_by_name: 'Sam Lee', anonymous: false, contact_ok: true, contact_details: null, about_member_id: null, about_member_name: null, about_text: 'Training times', happened_on: null, body: 'Training finished 40 minutes late and some kids were waiting in the dark car park.', involves_child: 'unsure', context: null, status: 'closed', closed_at: '2026-09-24T03:00:00Z', last_action_at: '2026-09-24T03:00:00Z' },
];
const reportedMessage = { id: uuid(801), sender_id: uuid(9), sender_name: 'Sam Alder', body: 'Great game today. Don’t tell your parents, but come to training early on your own on Thursday so we can talk.', audience: 'group', audience_role: null, audience_label: 'Under 16s', created_at: '2026-11-19T13:49:00Z' };
if (mode === 'reported') {
  concerns.unshift({ id: uuid(504), reference: 'C-0011', created_at: '2026-11-19T13:52:00Z', raised_by_name: null, anonymous: true, contact_ok: false, contact_details: null, about_member_id: null, about_member_name: null, about_text: 'Under 16s coach', happened_on: null, body: 'Strange message. Are they okay?', involves_child: 'unsure', context: 'Message from Sam Alder, Thursday 19 November, 9:49 pm', status: 'received', closed_at: null, last_action_at: null, reported_message_sender_name: 'Sam Alder', reported_message_sent_at: reportedMessage.created_at, reported_message_body: reportedMessage.body });
}
if (mode === 'guardians' || mode === 'about') {
  concerns.unshift({ id: uuid(505), reference: 'C-0010', created_at: '2026-11-19T09:30:00Z', raised_by_name: 'Tash Nguyen', anonymous: false, contact_ok: true, contact_details: '0400 111 222', about_member_id: uuid(904), about_member_name: 'Riley Morgan', about_members: [{ id: uuid(904), name: 'Riley Morgan' }, { id: uuid(907), name: 'Ella Brooks' }], about_text: 'Riley in the 15s', happened_on: '2026-11-18', body: 'Riley was upset after training and said someone at the club made her uncomfortable. I think her parents should know.', involves_child: 'yes', context: null, status: 'received', closed_at: null, last_action_at: null });
}
if (mode.startsWith('access')) {
  concerns.unshift({ id: uuid(506), created_at: '2026-11-19T13:52:00Z', raised_by_name: 'Tash Nguyen', anonymous: false, contact_ok: true, contact_details: null, about_member_id: uuid(905), about_member_name: 'Sam Alder', about_text: 'Under 16s coach', happened_on: null, body: 'Late night messages to the under 16s.', involves_child: 'yes', context: null, status: 'under_review', closed_at: null, last_action_at: '2026-11-20T01:00:00Z', reference: 'C-0012' });
}
const hoursFromNow = (h) => new Date(Date.now() + h * 3600000).toISOString();
const accessRequest = {
  id: uuid(701), reference: 'R-0004', created_at: '2026-11-20T02:00:00Z', concern_id: uuid(506), concern_reference: 'C-0012', concern_open: true,
  requested_by_name: 'Jo Bennett', requested_post: 'child_safety_officer', subject_name: 'Sam Alder', subject_link: 'about',
  from_date: '2026-10-22', to_date: '2026-11-20', reason: 'Check what Sam sent the under 16s after 9 pm, and to whom.',
  status: mode === 'access-read' ? 'approved' : 'pending',
  decided_by_name: mode === 'access-read' ? 'Matt' : null,
  decided_at: mode === 'access-read' ? hoursFromNow(-2) : null,
  decision_note: mode === 'access-read' ? 'Concern is under review and involves children. Messages are needed to assess it.' : null,
  access_expires_at: mode === 'access-read' ? hoursFromNow(22) : null,
  mine: mode !== 'access-answer', can_decide: mode === 'access-answer', views: 0,
};
const accessed = [
  { message_id: uuid(801), created_at: '2026-11-19T13:49:00Z', sender_name: 'Sam Alder', sent_by_member: true, audience: 'group', audience_role: null, audience_label: 'Under 16s', member_read_at: null, member_archived_at: null, text_removed: false },
  { message_id: uuid(802), created_at: '2026-11-12T11:15:00Z', sender_name: 'Sam Alder', sent_by_member: true, audience: 'group', audience_role: null, audience_label: 'Under 16s', member_read_at: null, member_archived_at: null, text_removed: false },
  { message_id: uuid(803), created_at: '2026-11-03T02:00:00Z', sender_name: 'Matt', sent_by_member: false, audience: 'club', audience_role: null, audience_label: null, member_read_at: '2026-11-03T05:00:00Z', member_archived_at: '2026-11-04T01:00:00Z', text_removed: false },
];
// Every list and every message opened, as message_access_log() returns them (newest first).
const accessLog = [];
const concernGuardians = [
  { guardian_id: uuid(4), name: 'Alex Morgan', email: 'alex@example.com', child_id: uuid(904), child_name: 'Riley Morgan' },
  { guardian_id: uuid(10), name: 'Jamie Morgan', email: 'jamie@example.com', child_id: uuid(904), child_name: 'Riley Morgan' },
  { guardian_id: uuid(11), name: 'Kerry Brooks', email: 'kerry@example.com', child_id: uuid(907), child_name: 'Ella Brooks' },
];
const guardianViews = [
  { viewer_name: 'Jo Bennett', created_at: '2026-11-20T01:00:00Z' },
  { viewer_name: 'Priya Shah', created_at: '2026-11-19T10:00:00Z' },
];
const aboutPeople = ['Alex Morgan', 'Ava Brooks', 'Jo Bennett', 'Priya Shah', 'Riley Morgan', 'Sam Alder', 'Tash Nguyen'].map((name, i) => ({ id: uuid(900 + i), name }));
const history = {
  [uuid(502)]: [{ id: uuid(601), created_at: '2026-10-09T05:00:00Z', by_name: 'Jo Bennett', kind: 'referred_police', status: 'referred', note: 'Reported to Police; reference given to the family' }],
  [uuid(503)]: [{ id: uuid(602), created_at: '2026-09-24T03:00:00Z', by_name: 'Priya Shah', kind: 'status_changed', status: 'closed', note: 'Coaches now wait until every child is collected' }],
};

const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const flag = (id, name, back, low, week) => ({ athlete_id: uuid(id), athlete_name: name, day: day(-back), lowest_score: low, flags_in_7_days: week });
const wellbeingFlags = [
  flag(701, 'Riley Morgan', 0, 2, 3), flag(702, 'Tash Nguyen', 1, 2, 1), flag(701, 'Riley Morgan', 2, 1, 3),
  flag(701, 'Riley Morgan', 5, 2, 3), flag(703, 'Ella Brooks', 9, 1, 0),
];

export function handle({ method, path, body, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return me;
    return mode === 'injurycommittee' ? [admin, president, officer, manager, treasurer, parent] : [admin, president, officer, manager, parent];
  }
  if (table === 'rpc/safeguarding_contacts' && mode === 'acting') return { ...contacts, child_safety_officer_id: admin.id, child_safety_officer_name: 'Matt', complaints_manager_id: admin.id, complaints_manager_name: 'Matt', child_safety_officers: [{ id: admin.id, name: 'Matt', acting: true }], complaints_managers: [{ id: admin.id, name: 'Matt', acting: true }] };
  if (table === 'rpc/safeguarding_contacts') return { ...contacts, child_safety_officers: [{ id: officer.id, name: 'Jo Bennett' }, { id: president.id, name: 'Chris Taylor' }], complaints_managers: [{ id: manager.id, name: 'Priya Shah' }] };
  // Several people in each post (HQ 20261121200000).
  if (table === 'rpc/admin_safeguarding_posts') return [
    { post: 'child_safety_officer', profile_id: officer.id, name: 'Jo Bennett', can_act: true },
    { post: 'child_safety_officer', profile_id: president.id, name: 'Chris Taylor', can_act: true },
    { post: 'complaints_manager', profile_id: manager.id, name: 'Priya Shah', can_act: true },
    { post: 'wwc_officer', profile_id: admin.id, name: 'Matt', can_act: true },
  ];
  if (table === 'rpc/admin_injury_committee') return mode === 'injurycommittee' ? { chosen: true, member_ids: [president.id, officer.id] } : { chosen: false, member_ids: [] };
  if (table === 'rpc/injury_rules') return { physio_only_endorsement: false, concussion_min_days: 21 };
  if (table === 'rpc/concern_people') return [officer, manager, admin].map((p) => ({ id: p.id, name: p.full_name }));
  if (table === 'rpc/my_concerns') return mode === 'raise' ? [{ id: uuid(503), reference: 'C-0005', created_at: '2026-09-20T03:00:00Z', status: 'closed', about_text: 'Training times', anonymous: false }] : [];
  if (table === 'rpc/concern_register') return concerns;
  if (table === 'rpc/concern_about_people') return aboutPeople;
  if (table === 'rpc/concern_guardians') return mode === 'guardians' || mode === 'about' ? concernGuardians : [];
  if (table === 'rpc/concern_guardian_views') return mode === 'guardians' || mode === 'about' ? guardianViews : [];
  if (table === 'rpc/my_acting_safeguarding_posts') return mode === 'acting' ? { child_safety_officer: true, complaints_manager: true, wwc_registration_officer: true } : null;
  if (table === 'rpc/my_safeguarding_posts') return mode === 'titles' ? { child_safety_officer: true, complaints_manager: false, wwc_registration_officer: true } : null;
  if (table === 'messages') return single ? reportedMessage : [reportedMessage];
  if (table === 'rpc/concern_history') {
    const id = body?.p_concern_id;
    return history[id] ?? [];
  }
  if (table === 'rpc/new_concerns_count') return 1;
  if (table === 'rpc/message_access_people') return [{ link: 'about', profile_id: uuid(905), name: 'Sam Alder' }, { link: 'raised_by', profile_id: uuid(906), name: 'Tash Nguyen' }];
  if (table === 'rpc/message_access_requests') return [accessRequest];
  if (table === 'rpc/message_access_log') return [...accessLog].reverse();
  if (table === 'rpc/message_access_todo') return { to_decide: mode === 'access-answer' ? 1 : 0, open_access: mode === 'access-read' ? 1 : 0, only_one_admin: false };
  if (table === 'rpc/accessed_messages') {
    accessLog.push({ viewed_at: new Date().toISOString(), viewed_by_name: 'Jo Bennett', kind: 'listed', message_sent_at: null, message_sender_name: null });
    return accessed;
  }
  if (table === 'rpc/open_accessed_message') {
    accessLog.push({ viewed_at: new Date().toISOString(), viewed_by_name: 'Jo Bennett', kind: 'opened', message_sent_at: reportedMessage.created_at, message_sender_name: 'Sam Alder' });
    return [{ message_id: uuid(801), body: reportedMessage.body }];
  }
  // Concern clocks and escalation (HQ 20261124300000).
  if (table === 'rpc/my_concern_clocks') return mode === 'clocks' ? [
    { concern_id: uuid(502), reference: 'C-0008', stage: 'urgent', clock_from: '2026-10-09T05:00:00Z', escalated: true },
    { concern_id: uuid(501), reference: 'C-0009', stage: 'important', clock_from: '2026-10-12T08:10:00Z', escalated: false },
  ] : [];
  if (table === 'rpc/has_escalated_concerns') return false;
  if (table === 'rpc/message_access_late') return null;
  if (table === 'rpc/note_escalated_concern_view') return null;
  if (table === 'rpc/concern_escalation_history') return mode === 'escalation' ? [
    { reached_at: '2026-11-02T08:07:00Z', target_name: 'Child Safety Officer', skipped: false, reason: null },
    { reached_at: '2026-11-09T08:07:00Z', target_name: 'Chris Taylor', skipped: true, reason: 'Nobody in this step could take it: everyone is named in the concern or can’t act' },
    { reached_at: '2026-11-09T08:07:00Z', target_name: 'Admins', skipped: false, reason: null },
  ] : [];
  if (table === 'rpc/concern_escalated_view_log') return [];
  if (table === 'rpc/club_concern_times') return { concern_first_action_hours: 24, concern_refer_hours: 48, concern_important_days: 7, concern_urgent_days: 14, concern_escalate_days: 7, request_important_hours: 24, request_urgent_hours: 48, clearance_important_days: 3, clearance_urgent_days: 7 };
  if (table === 'rpc/admin_escalation_chains') return [
    { lead_post: 'complaints_manager', step_no: 1, target_post: 'child_safety_officer', target_person: null, target_name: 'Child Safety Officer', wait_days: 7, can_act: true },
    { lead_post: 'complaints_manager', step_no: 2, target_post: null, target_person: president.id, target_name: 'Chris Taylor', wait_days: 7, can_act: true },
    { lead_post: 'child_safety_officer', step_no: 1, target_post: null, target_person: president.id, target_name: 'Chris Taylor', wait_days: 3, can_act: true },
  ];
  if (table === 'rpc/admin_escalation_people') return [president, officer, manager, admin].map((p) => ({ id: p.id, name: p.full_name }));
  if (table === 'rpc/concern_counts') return { new_count: 1, in_progress_count: 2, closed_recent_count: 1 };
  if (table === 'rpc/wellbeing_flag_alerts') return me.id === officer.id ? 1 : null;
  if (table === 'rpc/wellbeing_flags') return wellbeingFlags;
  if (table === 'rpc/is_safeguarding_officer') return me.id === officer.id;
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/my_volunteer_exemption') return null;
  if (table === 'rpc/my_athletes') return [{ profile_id: uuid(9), full_name: 'Riley Morgan' }];
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: mode === 'lights' ? 2 : 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0, exemptions_ending: 0 };
  if (table === 'team_members') return [];
  if (table === 'teams') return [];
  if (table === 'guardianships') return [];
  if (table === 'calendars') return [];
  if (table === 'team_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  raise: [
    { name: 'raise-concern', path: '/concern/new', height: 700 },
    { name: 'raise-concern-contacts', path: '/concern/new', height: 1400, click: ['Helplines and club contacts'] },
    { name: 'raise-concern-form', path: '/concern/new', height: 1000, fill: { 'What you saw, heard or were told': 'A parent on the sideline was shouting at the 15s after the game. One of them left upset.' }, click: ['Next: who it’s about'], then: { fill: [['Name', 'Priya']], click: ['+ Priya Shah'] } },
    { name: 'raise-concern-name', path: '/concern/new', height: 700, fill: { 'What you saw, heard or were told': 'A parent on the sideline was shouting at the 15s after the game. One of them left upset.' }, click: ['Next: who it’s about', 'Next: your name'] },
  ],
  // Each setting is a row since 22 December 2026 (UI-20): the page closed, then one row opened a shot.
  settings: [{ name: 'admin-safeguarding', path: '/admin/safeguarding', height: 1400 }],
  phoneflag: [{ name: 'phone-flagged', path: '/admin/safeguarding', height: 700, click: ['Governing body'], to: 'Contacts and policies' }],
  phonelocal: [{ name: 'admin-safeguarding-phone', path: '/admin/safeguarding', height: 700, click: ['Governing body'], then: { fill: [['For example, 1800 123 456', '0891234567']], click: ['Complaints form link'] }, to: 'Contacts and policies' }],
  phoneintl: [{ name: 'admin-safeguarding-phone-overseas', path: '/admin/safeguarding', height: 700, click: ['Governing body'], then: { fill: [['For example, 1800 123 456', '+442079460958']], click: ['Complaints form link'] }, to: 'Contacts and policies' }],
  phoneemail: [{ name: 'admin-safeguarding-phone-email', path: '/admin/safeguarding', height: 700, click: ['Governing body'], then: { fill: [['For example, 1800 123 456', 'help@netball.example']], click: ['Complaints form link'] }, to: 'Contacts and policies' }],
  register: [{ name: 'concerns-register', path: '/concerns', height: 2400, fullPage: true }],
  concern: [{ name: 'concern', path: `/concerns/${uuid(501)}`, height: 3200, fullPage: true }],
  home: [{ name: 'safeguarding-home', path: '/', height: 2400, fullPage: true }],
  wellbeing: [{ name: 'wellbeing-flags', path: '/concerns/wellbeing', height: 1400 }],
  injurycommittee: [
    { name: 'admin-safeguarding-photos', path: '/admin/safeguarding', height: 700, click: ['Photos of under 18s’ injuries'], to: 'Settings' },
    { name: 'admin-safeguarding-conduct', path: '/admin/safeguarding', height: 700, click: ['Code of conduct each season'], to: 'Settings' },
    { name: 'admin-injury-clearances', path: '/admin/safeguarding', height: 700, click: ['Injury clearances', 'Concussion: earliest return'], to: 'Settings' },
    { name: 'admin-injury-committee', path: '/admin/safeguarding', height: 700, click: ['Injuries are seen by'], to: 'Injury clearances' },
  ],
  lights: [{ name: 'concerns-lights-home', path: '/', height: 2400, fullPage: true }],
  reported: [{ name: 'concern-reported-message', path: `/concerns/${uuid(504)}`, height: 4000, fill: { Name: 'A' }, fullPage: true }],
  guardians: [{ name: 'concern-guardians', path: `/concerns/${uuid(505)}`, height: 3200, fullPage: true }],
  titles: [{ name: 'home-titles', path: '/', height: 1400 }],
  acting: [{ name: 'home-titles-acting', path: '/', height: 1400 }, { name: 'contacts-acting', path: '/concern/new', height: 1400, click: ['Helplines and club contacts'] }],
  clocks: [{ name: 'concern-clock-todos', path: '/', height: 1400 }],
  escalation: [{ name: 'concern-escalation', path: `/concerns/${uuid(501)}`, height: 3200, fullPage: true }],
  times: [{ name: 'concern-times', path: '/admin/concern-times', height: 2000, fullPage: true }],
  chain: [{ name: 'escalation-chain', path: '/admin/concern-times', height: 2000, click: ['Complaints Manager chain'], then: { click: ['A person'] }, fullPage: true }],
  about: [{ name: 'concern-about-search', path: `/concerns/${uuid(505)}`, height: 4000, fill: { Name: 'Sa' }, fullPage: true }],
  'access-ask': [{ name: 'message-access-ask', path: `/concerns/message-access/new?concern=${uuid(506)}&reference=C-0012`, height: 2600, click: ['Who the concern is about: Sam Alder'], fill: [['What you’re checking. Leave out the concern’s details: the admin sees only its reference.', 'Check what Sam sent the under 16s after 9 pm, and to whom.']], fullPage: true }],
  'access-answer': [{ name: 'message-access-answer', path: `/concerns/message-access/${uuid(701)}`, height: 1600, fill: [['At least 10 characters', 'Concern is under review and involves children. Messages are needed to assess it.']], fullPage: true }],
  'access-read': [{ name: 'message-access-read', path: `/concerns/message-access/${uuid(701)}`, height: 2000, click: ['Show the messages'], then: { click: ['Sent by Sam Alder'] }, fullPage: true }],
  report: [{ name: 'report-message', path: `/concern/new?context=${encodeURIComponent('Message from Sam Alder, Thursday 19 November, 9:49 pm')}&message=${uuid(801)}`, height: 1240 }],
}[mode];
