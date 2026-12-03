// The PlayHQ check on Administration, Fixtures: what PlayHQ sent back after a
// look-up or a refresh. Run with MODE=admin (awards.mjs reads it).
// The sample competition's games are spread from about 16 months ago to
// 8 months ahead, so the 12-month counts have something either side of today.
import { readFileSync } from 'node:fs';
import { handle as awardsHandle, user } from './awards.mjs';

export { user };

const day = (offset) => {
  const t = new Date();
  t.setDate(t.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
};
const comp = JSON.parse(readFileSync(new URL('./playhq-ec69e46d.json', import.meta.url)));
comp.games = comp.games.map((g, i) => ({ ...g, date: day(i * 5 - 490) }));

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const saved = [{
  playhq_season_id: comp.id, name: comp.name, url: 'https://www.playhq.com/netball-australia/org/australian-mens-and-mixed-netball-association/australian-championships-summer-202526/ec69e46d', season: 2026,
  imported_at: new Date(Date.now() - 26 * 3600e3).toISOString(), playhq_teams: [
    { playhq_team_id: 'cd47ac22', playhq_name: 'WA Open Mixed', team_id: uuid(102) },
    { playhq_team_id: '353cc2d3', playhq_name: 'WA Open', team_id: uuid(103) },
  ],
}];

export function handle(req) {
  if (req.path === '/functions/v1/playhq') return comp;
  if (req.path === '/rest/v1/playhq_seasons') return saved;
  if (req.path === '/rest/v1/rpc/save_playhq_fixtures') return req.body.p_games.length;
  return awardsHandle(req);
}

const link = 'https://www.playhq.com/netball-australia/org/australian-mens-and-mixed-netball-association/australian-championships-summer-202526/ec69e46d';
const prShots = [
  { name: '1-lookup-check', guide: 'playhq-lookup', path: '/admin/fixtures', height: 1500, fill: [['https://www.playhq.com/netball-australia/org/…', link]], click: ['Look up'], then: { fill: [['Type part of a team name', 'WA Open']], click: ['WA Open Mixed', 'Mixed Open A'] } },
  { name: '2-refresh-check', guide: 'playhq-check', path: '/admin/fixtures', height: 1100, click: ['Refresh from PlayHQ'], settle: 1200 },
];

// GUIDE=1 shoots the user guide's copies: 700 px tall (1400 at 2x).
export const shots = process.env.GUIDE
  ? prShots.map((s) => ({ ...s, name: s.guide, height: 700 }))
  : prShots;
