// A new award in six steps (step flows job 5, 1 December 2026). The admin and club of awards.mjs.
// node shoot.mjs fixtures/award-steps.mjs <outDir>; crops are in README.md.
process.env.MODE = 'admin';
const awards = await import('./awards.mjs');
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const dayLabel = (d) => { const t = new Date(); t.setDate(t.getDate() + d); return t.toDateString(); };
export const user = awards.user;
export const handle = awards.handle;

const name = [['Volunteer of the year', 'Coach’s MVP']];
const voters = ['Next', 'Chosen squads and teams', 'Mixed Open A', 'Open A', 'A winner for each', 'Coaches'];
const nominees = [...voters, 'Next', 'Athletes'];
const ballot = [...nominees, 'Next', '3-2-1 votes', 'After every match', '25%'];
const dates = [...ballot, 'Next', 'On a day I choose'];
export const shots = [
  { name: 'new-award', path: '/admin/awards/edit', height: 900, fill: name },
  { name: 'award-voters', path: '/admin/awards/edit', height: 1100, fill: name, click: voters },
  { name: 'award-age-limit', path: '/admin/awards/edit', height: 1500, fill: [['Volunteer of the year', 'Rising star']], click: ['Next', 'Next', 'Athletes', 'Set ages', 'A day I choose'], then: { fill: [['e.g. 16', '16'], ['e.g. 21', '21']], click: ['Choose a day', '15'] } },
  { name: 'award-ballot', path: '/admin/awards/edit', height: 1500, fill: name, click: ballot },
  { name: 'award-close-date', path: '/admin/awards/edit', height: 1500, fill: name, click: dates, then: { press: ['Voting opens on', dayLabel(3)] } },
  // shoot.mjs clicks before it presses, so the read-back keeps voting opening when saved.
  { name: 'award-check', path: '/admin/awards/edit', height: 1000, fill: name, click: [...ballot, 'Next', 'Next'] },
  { name: 'award-duplicate', path: `/admin/awards/edit?from=${uuid(201)}`, height: 900 },
];
