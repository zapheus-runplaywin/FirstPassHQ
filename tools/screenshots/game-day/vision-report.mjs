import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { makeGame, config } from '../gen-game.mjs';
const OUT = process.argv[2];
const MODE = process.env.MODE || 'live';
const SEASON = MODE === 'season' || MODE === 'season-playhq';
const SB = 'https://gfadnwpxyartrfkrhhlr.supabase.co';
const now = Date.now();
const raw = makeGame(MODE === 'break' ? { periods: 2, endLast: true } : MODE === 'report' || MODE === 'markers' ? { periods: 4, stopAt: 0, endLast: true } : {});
const lastWall = Date.parse(raw.at(-1).recordedAt);
const shift = now - 2000 - lastWall;
const events = raw.map((e) => ({ game_id: e.gameId, stream: e.stream, seq: e.seq, id: e.id, type: e.type, payload: e.payload, recorded_at: new Date(Date.parse(e.recordedAt) + shift).toISOString() }));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(now / 1000) + 3600;
const jwt = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: 'u1', role: 'authenticated', exp, email: 'coach@example.com' }) + '.sig';
const user = { id: 'u1', email: 'coach@example.com', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date(now - 864e5).toISOString() };
const session = { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r1', user };
const games = [
  { id: 'g-demo', config, status: MODE === 'report' || MODE === 'markers' ? 'final' : 'live', created_at: new Date(now - 50 * 60e3).toISOString(), teams: { name: '17 & Under' } },
  { id: 'g-old', config: { ...config, them: 'Falcons' }, status: 'final', created_at: new Date(now - 26 * 3600e3).toISOString(), teams: { name: '17 & Under' } },
  { id: 'g-old2', config: { ...config, us: 'Hawks Development', them: 'Swifts' }, status: 'final', created_at: new Date(now - 49 * 3600e3).toISOString(), teams: { name: '15 & Under' } },
];
const earlier = [
  { id: 'g-e1', config: { ...config, them: 'Magpies' }, status: 'final', created_at: new Date(now - 8 * 864e5).toISOString(), teams: { name: '17 & Under' } },
  { id: 'g-e2', config: { ...config, them: 'Storm' }, status: 'final', created_at: new Date(now - 15 * 864e5).toISOString(), teams: { name: '17 & Under' } },
  { id: 'g-e3', config: { ...config, them: 'Falcons' }, status: 'final', created_at: new Date(now - 22 * 864e5).toISOString(), teams: { name: '17 & Under' } },
];
// MODE=season: four finished games of one team, each a different made-up game, for the Season view.
const seasonGames = ['Kestrels', 'Falcons', 'Magpies', 'Storm'].map((them, i) => ({
  id: `g-s${i}`, team_id: 't-17', config: { ...config, them }, status: 'final', created_at: new Date(now - (22 - i * 7) * 864e5).toISOString(), teams: { name: '17 & Under' },
  events: makeGame({ gameId: `g-s${i}`, periods: 4, stopAt: 0, endLast: true, startSeed: 7 + i * 13 }).map((e) => ({ game_id: e.gameId, stream: e.stream, seq: e.seq, id: e.id, type: e.type, payload: e.payload, recorded_at: e.recordedAt })),
}));
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SEASON ? 2 : 3, locale: 'en-AU' });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
if (MODE !== 'signin') await page.addInitScript(([s]) => { localStorage.setItem('firstpass-vision:club', 'THUNDER'); localStorage.setItem('sb-thunder-auth', s); }, [JSON.stringify(session)]);
else await page.addInitScript(() => localStorage.setItem('firstpass-vision:club', 'THUNDER'));
await page.routeWebSocket(/realtime/, (ws) => {
  ws.onMessage((m) => { try { const j = JSON.parse(m); if (Array.isArray(j)) { const [jr, ref, topic, event] = j; if (event === 'phx_join' || event === 'heartbeat' || event === 'access_token') ws.send(JSON.stringify([jr, ref, topic, 'phx_reply', { status: 'ok', response: { postgres_changes: [] } }])); } } catch {} });
});
await page.route(SB + '/**', async (route) => {
  const u = new URL(route.request().url());
  const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  if (u.pathname.startsWith('/auth/v1/user')) return json(user);
  if (u.pathname.startsWith('/auth/v1/token')) return json(session);
  if (u.pathname.endsWith('/functions/v1/playhq')) return json({ failed: 0, games: MODE === 'season-playhq' ? [
    { id: 'f-p1', playedAt: new Date(now - 29 * 864e5).toISOString(), opponent: 'Swifts', round: 'Round 1', us: 44, them: 39, players: [
      { name: '7 Priya', positions: ['GS'], goals: 27, shots: 33 }, { name: '9 Jade', positions: ['GA'], goals: 17, shots: 24 }, { name: '4 Tess', positions: ['C'], goals: 0, shots: null }, { name: 'Nina Fill', positions: ['WA'], goals: 0, shots: null } ] },
    { id: 'f-p2', playedAt: new Date(now - 4 * 864e5).toISOString(), opponent: 'Ravens', round: 'Round 6', us: 36, them: 36, players: [
      { name: '7 Priya', positions: ['GS'], goals: 21, shots: null }, { name: '11 Mia', positions: ['GA'], goals: 15, shots: null } ] },
  ] : [] });
  if (u.pathname.endsWith('/rpc/follow_game')) return json({ id: 'g-demo' });
  if (u.pathname.endsWith('/games')) {
    if (SEASON && (u.searchParams.get('select') || '').startsWith('team_id')) return json([...seasonGames, { team_id: 't-15', teams: { name: '15 & Under' } }].map((g) => ({ team_id: g.team_id, teams: g.teams })));
    if (SEASON && u.searchParams.get('team_id')) return json(u.searchParams.get('team_id') === 'eq.t-17' ? [...seasonGames].reverse().map(({ events: _e, ...g }) => g) : []);
    if (u.searchParams.get('id')) return json(games.find((g) => 'eq.' + g.id === u.searchParams.get('id')) ?? null);
    if ((u.searchParams.get('created_at') || '').startsWith('lt.')) return json(earlier);
    return json(games);
  }
  if (u.pathname.endsWith('/game_events')) {
    if ((u.searchParams.get('stream') || '').startsWith('like')) return json([]);
    const sg = seasonGames.find((g) => 'eq.' + g.id === u.searchParams.get('game_id'));
    if (SEASON && sg) return json(sg.events);
    const gt = Number((u.searchParams.get('seq') || 'gt.0').slice(3));
    return json(events.filter((e) => e.seq > gt).slice(0, 1000));
  }
  return json([]);
});
const base = process.env.BASE || 'http://localhost:8092';
const shot = (n, o = {}) => page.screenshot({ path: `${OUT}/${n}.png`, ...o });
if (MODE === 'signin') { await page.goto(base + '/'); await page.waitForTimeout(2500); await shot('vision-sign-in'); }
if (MODE === 'live') {
  await page.goto(base + '/'); await page.waitForTimeout(3000); await shot('vision-games');
  await page.goto(base + '/game?id=g-demo'); await page.waitForTimeout(5000);
  await shot('vision-live', { fullPage: true });
  for (const [t, n] of [['Court', 'vision-court'], ['On court', 'vision-on-court'], ['Changes', 'vision-changes'], ['Alerts', 'vision-alerts']]) {
    await page.getByRole('tab', { name: new RegExp('^' + t) }).click(); await page.waitForTimeout(1200); await shot(n, { fullPage: true });
  }
}
if (MODE === 'report') {
  await page.goto(base + '/'); await page.waitForTimeout(3000);
  await page.getByText('Earlier games', { exact: true }).click(); await page.waitForTimeout(1500); await shot('vision-earlier-games');
  await page.goto(base + '/game?id=g-demo'); await page.waitForTimeout(5000); await shot('vision-report', { fullPage: true });
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
  await page.evaluate(() => { window.__printed = 0; const d = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentWindow'); Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', { get() { const w = d.get.call(this); if (w && !w.__stub) { w.__stub = true; w.print = () => { window.__printed++; }; } return w; } }); });
  await page.getByText('Print or save', { exact: true }).click(); await page.waitForTimeout(1500);
  const info = await page.evaluate(() => { const f = document.querySelector('iframe'); return { printed: window.__printed, sandbox: f?.getAttribute('sandbox'), title: f?.contentDocument?.title, tables: f?.contentDocument?.querySelectorAll('table').length, html: f?.srcdoc }; });
  console.log('PRINT', info.printed, info.sandbox, info.title, info.tables);
  const p2 = await ctx.newPage(); await p2.setContent(info.html); await p2.pdf({ path: `${OUT}/report.pdf`, format: 'A4' }); await p2.setViewportSize({ width: 794, height: 1123 }); await p2.screenshot({ path: `${OUT}/report-print.png`, fullPage: true }); await p2.close();
  await shot('vision-report');
}
if (MODE === 'markers') {
  await page.goto(base + '/game?id=g-demo'); await page.waitForTimeout(5000);
  await page.getByLabel('How far into the video the first quarter starts').fill('3:12');
  for (const [label, name] of [['For DaVinci Resolve', 'markers.edl'], ['For Premiere Pro', 'markers.xml'], ['Plain list', 'markers.txt']]) {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByText(label, { exact: true }).click()]);
    console.log('DOWNLOAD', dl.suggestedFilename()); await dl.saveAs(`${OUT}/${name}`);
  }
  await page.waitForTimeout(500);
  await page.getByText('Video markers', { exact: true }).scrollIntoViewIfNeeded();
  await shot('vision-markers', { fullPage: true });
}
if (SEASON) {
  await page.setViewportSize({ width: 820, height: 1100 });
  await page.goto(base + '/'); await page.waitForTimeout(3000); await shot('vision-games-season');
  await page.goto(base + '/season?team=t-17'); await page.waitForTimeout(5000); await shot('vision-season', { fullPage: true });
  await page.getByRole('button', { name: MODE === 'season-playhq' ? /^7 Priya/ : /^11 Mia/ }).click(); await page.waitForTimeout(800); await shot('vision-season-athlete', { fullPage: true });
}
if (MODE === 'break') { await page.goto(base + '/game?id=g-demo'); await page.waitForTimeout(5000); await shot('vision-break', { fullPage: true }); }
console.log((await page.locator('body').innerText()).slice(0, 300));
await b.close();
