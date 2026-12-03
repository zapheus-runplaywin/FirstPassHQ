import { chromium } from 'playwright';
import { makeGame, config } from '../gen-game.mjs';
const OUT = process.argv[2];
const MODE = process.env.MODE || 'live';
const SB = 'https://gfadnwpxyartrfkrhhlr.supabase.co';
const now = Date.now();
const raw = makeGame(MODE === 'break' ? { periods: 2, endLast: true } : {});
const lastWall = Date.parse(raw.at(-1).recordedAt);
const shift = now - 2000 - lastWall;
const events = raw.map((e) => ({ game_id: e.gameId, stream: e.stream, seq: e.seq, id: e.id, type: e.type, payload: e.payload, recorded_at: new Date(Date.parse(e.recordedAt) + shift).toISOString() }));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(now / 1000) + 3600;
const jwt = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: 'u1', role: 'authenticated', exp, email: 'coach@example.com' }) + '.sig';
const user = { id: 'u1', email: 'coach@example.com', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date(now - 864e5).toISOString() };
const session = { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r1', user };
const games = [
  { id: 'g-demo', config, status: 'live', created_at: new Date(now - 50 * 60e3).toISOString(), teams: { name: '17 & Under' } },
  { id: 'g-old', config: { ...config, them: 'Falcons' }, status: 'final', created_at: new Date(now - 26 * 3600e3).toISOString(), teams: { name: '17 & Under' } },
  { id: 'g-old2', config: { ...config, us: 'Hawks Development', them: 'Swifts' }, status: 'final', created_at: new Date(now - 49 * 3600e3).toISOString(), teams: { name: '15 & Under' } },
];
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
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
  if (u.pathname.endsWith('/rpc/follow_game')) return json({ id: 'g-demo' });
  if (u.pathname.endsWith('/games')) {
    if (u.searchParams.get('id')) return json(games.find((g) => 'eq.' + g.id === u.searchParams.get('id')) ?? null);
    return json(games);
  }
  if (u.pathname.endsWith('/game_events')) {
    if ((u.searchParams.get('stream') || '').startsWith('like')) return json([]);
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
if (MODE === 'break') { await page.goto(base + '/game?id=g-demo'); await page.waitForTimeout(5000); await shot('vision-break', { fullPage: true }); }
console.log((await page.locator('body').innerText()).slice(0, 300));
await b.close();
