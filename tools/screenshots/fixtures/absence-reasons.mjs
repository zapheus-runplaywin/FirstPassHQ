// Absence reasons: the admin's list (Administration > Absence reasons), with
// two of the starting reasons switched off and one the club added. The list
// is also used by family-attendance.mjs for the Report an absence screen.
// Admin user and other data come from reports.mjs. Sample data only.
import { handle as reportsHandle } from './reports.mjs';
export { user } from './reports.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const absenceReasons = [
  ['Planned holidays', true], ['Personal illness', true], ['Caring duties', true], ['Planned event', true],
  ['National team', true], ['Volunteering', false], ['West Coast Fever', true], ['Representative or elite program', true], ['School or uni exam', true],
  ['Work commitment', false], ['Other', true], ['State League final', true],
].map(([name, active], i) => ({ id: uuid(950 + i), name, active, sort_order: i + 1 }));

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'absence_categories') return absenceReasons;
  return reportsHandle(req);
}

export const shots = [
  { name: 'admin-absence-reasons', path: '/admin/absence-reasons', height: 1700 },
];
