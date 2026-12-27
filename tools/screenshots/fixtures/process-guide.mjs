// The app screens in the selections process guides (tools/videos, pg01 and pg02), taken by
// tools/videos/retake-process-shots.sh. Sample people only. Phones are 390 points wide; tablets 860, so
// they can be read in a video, and tall, so the video can move down them.
// MODE=cut and MODE=proposed are team-allocation.mjs with the names assessments.mjs uses, so one squad and its
// athletes run through the whole guide; every other MODE is assessments.mjs, with only the shots named here.
import { thunderProfile } from './thunder-club.mjs';

const mode = process.env.MODE;
const teams = mode === 'cut' || mode === 'proposed';
// assessments.mjs picks its shots by ONLY too, by their names there, so it doesn't see these names.
const { ONLY } = process.env;
delete process.env.ONLY;
const base = await import(teams ? './team-allocation.mjs' : './assessments.mjs');
if (ONLY) process.env.ONLY = ONLY;
export const user = base.user;
export const clubProfile = base.clubProfile ?? thunderProfile; // shoot.mjs turns it into the made-up club's
const NAMES = !teams ? {} : {
  'Mixed Open Squad': '17 & Under Squad', 'Mixed Open A': '17 & Under Gold', 'Mixed Open B': '17 & Under Blue',
  'Sam Coach': 'Sam Rivera', 'Jo Assistant': 'Jess Okafor',
  ...(mode === 'cut'
    ? { 'Alex Chen': 'Mia Chen', 'Billie Moore': 'Priya Shah', 'Casey Nguyen': 'Ava Thompson', 'Dana Rossi': 'Zoe Williams',
        'Eli Walker': 'Ruby Patel', 'Frankie Singh': 'Ella Nguyen', 'Georgie Taylor': 'Isla Brown', 'Harper Kelly': 'Lena Ortiz' }
    : { 'Alex Chen': 'Nina Brooks', 'Billie Moore': 'Priya Shah', 'Casey Nguyen': 'Tess Hall', 'Dana Rossi': 'Zoe Williams',
        'Eli Walker': 'Ava Thompson', 'Frankie Singh': 'Ella Nguyen', 'Georgie Taylor': 'Mia Chen', 'Harper Kelly': 'Isla Brown' }),
};
const renamed = (data) =>
  data === undefined || !teams ? data : JSON.parse(Object.entries(NAMES).reduce((s, [a, b]) => s.replaceAll(a, b), JSON.stringify(data)));
export const handle = (req) => renamed(base.handle(req));
// The fixture's own shot: [its name in the video]. Tablets get the size above.
const SHOTS = {
  'admin-assessments-open-dates': 'sel-open-dates', 'admin-assessments-open-check': 'sel-open-check',
  'admin-assessments-committee-tablet': 'sel-committee-tablet', 'selection-athlete': 'sel-athlete', 'selection-feedback': 'sel-feedback-read',
  'assessments-observe': 'sel-observe', 'assessments-summary-recommendation': 'sel-recommend', 'assessments-summary-sign': 'sel-sign',
  'assessments-feedback': 'sel-feedback', 'assessments-tests': 'sel-tests', 'assessments-games': 'sel-games',
  'assessments-signed-tablet': 'sel-signed-tablet', 'assessments-propose-tablet': 'sel-propose-tablet',
  'audits-summaries-tablet': 'sel-audit-tablet', 'audits-sign-off': 'sel-signoff',
  'cut-squad-tablet': 'sel-cut-tablet', 'name-team-proposed-tablet': 'sel-team-tablet',
};
export const shots = base.shots
  .filter((s) => SHOTS[s.name])
  .map((s) => ({ ...s, name: SHOTS[s.name], ...(s.width ? { width: 860, height: 1400 } : {}) }));
