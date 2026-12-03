// Made-up game for screenshots: Hawks v Kestrels, 4 x 15 min, seeded random.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const Q = 15 * 60_000;
const T0 = Date.parse(process.env.T0 || '2026-11-18T09:00:00Z');
export const config = { us: 'Hawks', them: 'Kestrels', quarterMs: Q, q1AttackEnd: 'right', firstCentrePass: 'us' };
const US = { GS: '7 Priya', GA: '9 Jade', WA: '5 Kim', C: '4 Tess', WD: '6 Lily', GD: '3 Sam', GK: '1 Ruby' };
const BENCH = ['8 Jo', '11 Mia', '14 Ava'];
const THEM = { GS: 'Harper', GA: 'Ellie', WA: 'Maya', C: 'Grace', WD: 'Isla', GD: 'Chloe', GK: 'Amelia' };
const LOST = ['Bad pass', 'Bad hands', 'Held ball', 'Offside', 'Footwork', 'Contact', 'Obstruction', 'Out of court'];
const WON = ['Intercept', 'Deflection, gain', 'Block', 'Pickup', 'Rebound'];
export function makeGame({ gameId = 'g-demo', periods = 3, stopAt = 6 * 60_000, endLast = false, startSeed = 7 } = {}) {
  let seq = 0, wall = 0; seed = startSeed;
  const out = [];
  const ev = (type, payload) => { seq++; wall += 4000 + rnd() * 6000; out.push({ id: `e${String(seq).padStart(4, '0')}`, gameId, stream: 'primary', seq, type, payload, recordedAt: new Date(T0 + wall).toISOString() }); };
  let lineup = { ...US }, bench = [...BENCH];
  for (let p = 1; p <= periods; p++) {
    const attackEnd = p % 2 ? 'right' : 'left';
    const cpFirst = p % 2 ? 'us' : 'them';
    ev('period_start', { period: p, clockMs: Q, attackEnd, centrePass: cpFirst, mode: 'core' });
    if (p === 1) { ev('lineup_change', { period: 1, clockMs: Q, team: 'us', lineup, bench, detail: 'Starting lineup' }); ev('lineup_change', { period: 1, clockMs: Q, team: 'them', lineup: THEM, bench: [], detail: 'Starting lineup' }); }
    if (p === 3) { const old = lineup.GA; lineup = { ...lineup, GA: '11 Mia' }; bench = bench.filter((b) => b !== '11 Mia').concat(old); ev('lineup_change', { period: 3, clockMs: Q, team: 'us', lineup, bench, detail: `11 Mia on at GA, ${old} off` }); }
    ev('clock_start', { period: p, clockMs: Q });
    let clock = Q, team = cpFirst, cp = true, nextCp = cpFirst === 'us' ? 'them' : 'us';
    const last = p === periods ? stopAt : 0;
    const usGood = p === 2 ? 0.45 : 0.62; // a flat second quarter
    while (clock > last + 20_000) {
      clock -= 9_000 + Math.floor(rnd() * 14_000);
      const t = clock;
      if (cp) ev('action', { period: p, clockMs: t + 2000, team, player: team === 'us' ? 'C' : null, action: 'Receive' });
      const good = team === 'us' ? usGood : 0.55;
      const r = rnd();
      if (r < good) {
        // shot
        const shooter = rnd() < 0.6 ? 'GS' : 'GA';
        const at = { x: 0.88 + rnd() * 0.1, y: 0.3 + rnd() * 0.4 };
        if (team === 'us') ev('action', { period: p, clockMs: t + 1000, team, player: rnd() < 0.5 ? 'WA' : 'C', action: 'Feed' });
        if (rnd() < (shooter === 'GS' ? 0.86 : 0.74)) {
          ev('action', { period: p, clockMs: t, team, player: team === 'us' ? shooter : null, action: 'Goal', at });
          team = nextCp; nextCp = nextCp === 'us' ? 'them' : 'us'; cp = true; continue;
        }
        const reb = rnd() < 0.5 ? 'ours' : 'theirs';
        ev('action', { period: p, clockMs: t, team, player: team === 'us' ? shooter : null, action: 'Miss', at, rebound: reb, ...(reb === 'ours' && team === 'us' ? { rebounder: 'GS' } : {}) });
        if (reb === 'theirs') team = team === 'us' ? 'them' : 'us';
        cp = false; continue;
      }
      // turnover
      const forced = rnd() < 0.5;
      const at = { x: 0.2 + rnd() * 0.75, y: rnd() };
      if (forced) {
        const other = team === 'us' ? 'them' : 'us';
        ev('action', { period: p, clockMs: t, team: other, player: other === 'us' ? pick(['WD', 'GD', 'GK', 'C']) : null, action: 'Won it', cause: pick(WON.slice(0, 4)), at: { x: 1 - at.x, y: at.y } });
      } else {
        ev('action', { period: p, clockMs: t, team, player: team === 'us' ? pick(['WA', 'C', 'GA', 'WD']) : null, action: 'Lost it', cause: pick(LOST), at });
      }
      team = team === 'us' ? 'them' : 'us'; cp = false;
    }
    if (p < periods || endLast) { ev('clock_stop', { period: p, clockMs: 0 }); ev('period_end', { period: p, clockMs: 0 }); }
  }
  return out;
}
if (process.argv[1].endsWith('gen-game.mjs')) { const g = makeGame(); console.log(g.length, JSON.stringify(g.slice(-3))); }
