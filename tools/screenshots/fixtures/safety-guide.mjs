// The app screens in the two child safety process guides (tools/videos, wc01 and cs01), taken by
// tools/videos/retake-safety-shots.sh. Sample people only.
// FROM=<fixture> is the fixture that sets the screen up, with this guide's names (MODE is that fixture's).
import { thunderProfile } from './thunder-club.mjs';

const { FROM, ONLY } = process.env;

// The guide's people: Dana Price (admin), Casey Morris (coach), Jordan Lee (under 18), Logan Lee (their parent).
const LEES = { 'Riley Morgan': 'Jordan Lee', 'Jamie Morgan': 'Charlie Lee', 'Alex Morgan': 'Logan Lee' };
const NAMES = {
  'approve-without-wwcc': { 'Jamie Cole': 'Casey Morris', 'Jamie Walsh': 'Casey Morris', 'jamie@': 'casey@' },
  reports: { 'Cam Roberts': 'Casey Morris' },
  'screening-choice': { 'Robin Admin': 'Dana Price', 'Mia Coach': 'Casey Morris', 'Cam Coach': 'Casey Morris' },
  volunteers: { 'Jordan Reid': 'Chris Taylor' },
  'stand-down': { 'Cam Roberts': 'Casey Morris' }, 'wwcc-send': { 'Cam Roberts': 'Casey Morris' },
  'wwcc-steps': { 'Robin Admin': 'Dana Price', 'Cameron J Coach': 'Casey J Morris', 'Cam Coach': 'Casey Morris' },
  'wwcc-application': { 'Jess Nguyen': 'Casey Morris' },
  consents: LEES, 'code-of-conduct': LEES, concerns: LEES,
  'record-access': { ...LEES, 'Jordan Ellis': 'Casey Morris', 'Sam Patel': 'Finley Grant', 'Casey Nguyen': 'Morgan Hale' },
  messages: { 'Cam Roberts': 'Casey Morris', 'Riley Nguyen': 'Jordan Lee', 'Jordan Nguyen': 'Taylor Lee', 'Alex Nguyen': 'Charlie Lee', 'Sam Nguyen': 'Logan Lee' },
  'chat-groups': { 'Cam Roberts': 'Casey Morris' },
  'date-of-birth': { 'Riley Lee': 'Jordan Lee', 'Sam Lee': 'Logan Lee', 'sam.lee': 'logan.lee' }, 'guardian-history': { 'Robin Shaw': 'Logan Lee', 'robin@': 'logan@' },
  'link-codes': { 'Jo Harris': 'Jo Bennett', 'Pat Nguyen': 'Priya Shah', 'Riley Lee': 'Jordan Lee', 'Sam Lee': 'Logan Lee' },
}[FROM] ?? {};
const swaps = { '"Matt"': '"Dana Price"', 'by Matt\\b': 'by Dana Price', ...NAMES };
const swap = (text) => text.replace(new RegExp(Object.keys(swaps).join('|'), 'g'), (n) => swaps[n] ?? 'by Dana Price');
const renamed = (data) => (data == null || data.__file ? data : JSON.parse(swap(JSON.stringify(data))));
delete process.env.ONLY;
const other = await import(`./${FROM}.mjs`);
if (ONLY) process.env.ONLY = ONLY;

// Chat groups start off, so that fixture brings a club with them on. The club is made up, in FirstPass HQ's colours.
export const clubProfile = { ...(other.clubProfile ?? thunderProfile), club_name: 'Bayside Netball Club', short_name: 'Bayside',
  background_colour: null, text_colour: null, hero_colour: null, logo_path: null };
export const user = other.user;
export const ics = other.ics;
export const handle = (req) => renamed(other.handle(req));
// A shot of that fixture's, by its name there, under this guide's name and with any changes.
const their = (theirs, name, extra = {}) => {
  const found = other.shots.find((shot) => shot.name === theirs);
  return found ? [{ ...found, name, fullPage: false, ...extra }] : [];
};
const tall = { height: 1700 };
export const shots = ({
  // Working With Children Checks
  'wwcc-records': () => their('admin-wwc-officer', 'chk-officer'),
  'committee-checks': () => their('admin-committee-checks', 'chk-dates', { height: 844 }),
  'approve-without-wwcc': () => their('join-request-no-wwcc', 'chk-approve', { height: 1100 }),
  'screening-choice': () => their('screening-which', 'chk-which', { click: ['Parent volunteer'], height: 1300 }),
  'volunteer-exemption': () => their('volunteer-declaration', 'chk-declaration', tall),
  'wwcc-application': () => [...their('wwcc-application-declaration', 'chk-applied', tall),
    ...their('member-wwcc-application-open', 'chk-applied-open', { click: ['Checks'], settle: 800, height: 1900 })],
  volunteers: () => their('volunteer-home', 'chk-helper', { height: 2000 }),
  'wwcc-send': () => [...their('role-paused', 'chk-paused'), ...their('wwcc-send', 'chk-send', { height: 1000 }), ...their('wwcc-sent-waiting', 'chk-waiting')],
  'wwcc-steps': () => [
    ...their('wwcc-step-1-card', 'chk-card'), ...their('wwcc-step-2-check', 'chk-how', { height: 1100 }),
    ...their('wwcc-step-3-register', 'chk-register', { height: 1000 }), ...their('wwcc-step-4-confirm', 'chk-confirm'),
    ...their('notice-step-kind', 'chk-notice'), ...their('notice-step-confirm', 'chk-notice-confirm'), ...their('notice-step-told', 'chk-told')],
  'committee-wwcc': () => their('admin-safety-todos', 'chk-todos'),
  'stand-down': () => their('member-stood-down', 'chk-stood', { click: ['Checks'], settle: 800, height: 1900 }),
  reports: () => [...their('report-wwcc', 'chk-report-tablet', { width: 860, height: 1400 }),
    ...their('report-under-18s', 'safe-under-18s-tablet', { width: 860, height: 1300 })],
  // Keeping children safe
  concerns: () => [
    ...their('admin-safeguarding', 'safe-posts'), ...their('raise-concern-contacts', 'safe-contacts'),
    ...their('raise-concern', 'safe-raise', { height: 844 }), ...their('raise-concern-form', 'safe-raise-who'), ...their('raise-concern-name', 'safe-raise-name', { height: 844 }),
    ...their('concerns-register', 'safe-register', tall), ...their('concern', 'safe-concern', { height: 2600 }),
    ...their('concern-clock-todos', 'safe-clocks'), ...their('concern-escalation', 'safe-escalation', { height: 2600 }), ...their('concern-times', 'safe-times'),
    ...their('wellbeing-flags', 'safe-wellbeing')],
  'code-of-conduct': () => their('admin-conduct', 'safe-conduct'),
  integrity: () => their('training-progress', 'safe-training'),
  'join-steps': () => [...their('join-under-13', 'safe-under-13', { height: 1000 }), ...their('join-guardian', 'safe-parent-code', { height: 844 })],
  'date-of-birth': () => their('4-member-date-checked', 'safe-date', { click: ['Full record', 'Checks'], settle: 800 }),
  'link-codes': () => [...their('2-locked-child', 'safe-locked'), ...their('5-member-link-request', 'safe-link', { click: ['Family'], settle: 800, height: 1700 })],
  'guardian-history': () => their('member-verify-id', 'safe-verify', { click: ['Open the full record', 'Checks', 'ID sighted'], settle: 800, height: 1900 }),
  consents: () => their('consent', 'safe-consent', { height: 1300 }),
  messages: () => [...their('messages-guardian', 'safe-copies'), ...their('9-open-message', 'safe-open')],
  'chat-groups': () => their('chat-group', 'safe-chat', { height: 844 }),
  'record-access': () => [...their('records-guardian', 'safe-viewed'), ...their('activity-guardian', 'safe-changed')],
})[FROM]().map((shot) => ({ ...shot, path: swap(shot.path).replace(/Riley%20Morgan/g, 'Jordan%20Lee') }));
