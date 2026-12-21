// Times the app's screens against the 200-member sample club (docs/screen-speed.md).
// Opens the web build (npm run e2e:build) in Chromium at phone size, signed in
// as each member in the plan, with the app's Supabase requests answered by a
// real PostgREST over the sample club's database. Each request waits
// <latencyMs> more (half each way), as a phone's distance from the database
// would, and <cpuThrottle> slows the page as a mid-range phone is slower.
// For each screen it prints how many requests it made, in how many trips
// (a request's trip is one more than the deepest request that had finished
// before it started), and how long until its last answer arrived.
//
// usage: node measure.cjs <latencyMs> <cpuThrottle> <plan.json> [out.json]
//   BASE   the served web build (default http://127.0.0.1:8123)
//   PGRST  PostgREST (default http://localhost:3000)
//   SHOTS  a folder to save a screenshot of each screen in (optional)
const { chromium } = require('playwright');
const crypto = require('crypto');
const fs = require('fs');

const LAT = Number(process.argv[2] ?? 0);
const CPU = Number(process.argv[3] ?? 1);
const plan = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
const outFile = process.argv[5];
// Only this throwaway PostgREST knows it (run.sh); it signs the sample members' sessions.
const SECRET = 'screen-speed-local-only-secret-0123456789';
const BASE = process.env.BASE ?? 'http://127.0.0.1:8123';
const SUPA = 'https://example.supabase.co';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt(sub) {
  const h = b64({ alg: 'HS256', typ: 'JWT' });
  const p = b64({ sub, role: 'authenticated', aud: 'authenticated', exp: 4102444800 });
  const s = crypto.createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url');
  return `${h}.${p}.${s}`;
}
function session(id) {
  const payload = b64({ sub: id, exp: 4102444800, role: 'authenticated' });
  return {
    access_token: `header.${payload}.sig`, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800,
    user: { id, email: `${id}@x.test`, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} },
  };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  // CHROMIUM: a Chromium to use when Playwright's own isn't installed.
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const results = [];
  for (const who of plan) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'en-AU', timezoneId: 'Australia/Perth',
      reducedMotion: 'reduce',
    });
    await context.addInitScript(([s]) => {
      localStorage.setItem('club-code', 'THUNDER');
      localStorage.setItem('sb-example-auth-token', JSON.stringify(s));
    }, [session(who.id)]);
    let log = [];
    let open = 0;
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
    await context.route(`${SUPA}/**`, async (route) => {
      const req = route.request();
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      const url = new URL(req.url());
      if (url.pathname.startsWith('/auth/v1/')) {
        return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ id: who.id, email: `${who.id}@x.test`, aud: 'authenticated' }) });
      }
      if (url.pathname.startsWith('/storage/')) return route.fulfill({ status: 400, headers: cors, body: '{}' });
      if (url.pathname.startsWith('/functions/')) return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: 'null' });
      const name = url.pathname.replace('/rest/v1/', '');
      const entry = { name, start: Date.now(), end: 0, db: 0, status: 0 };
      log.push(entry);
      open++;
      try {
        await sleep(LAT / 2);
        const headers = { ...req.headers(), authorization: `Bearer ${jwt(who.id)}` };
        delete headers.host;
        const t0 = Date.now();
        const res = await fetch(`${process.env.PGRST ?? 'http://localhost:3000'}${url.pathname.replace('/rest/v1', '')}${url.search}`, {
          method: req.method(), headers, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postDataBuffer(),
        });
        const body = Buffer.from(await res.arrayBuffer());
        entry.db = Date.now() - t0;
        entry.status = res.status;
        entry.bytes = body.length;
        await sleep(LAT / 2);
        const h = {};
        res.headers.forEach((v, k) => { if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(k)) h[k] = v; });
        await route.fulfill({ status: res.status, headers: { ...h, ...cors }, body });
      } finally {
        entry.end = Date.now();
        open--;
      }
    });
    const page = await context.newPage();
    if (CPU > 1) {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    }
    // Waits until no request has been open for `quiet` ms.
    async function settle(t0, quiet = 700, max = 30000) {
      let lastBusy = Date.now();
      while (Date.now() - t0 < max) {
        await sleep(50);
        if (open > 0) lastBusy = Date.now();
        else if (Date.now() - lastBusy > quiet) break;
      }
    }
    function summarise(label, t0, extra = {}) {
      const reqs = log.filter((e) => e.start >= t0);
      // A request's trip: one more than the deepest request that had finished before it started.
      for (const e of reqs) {
        const before = reqs.filter((o) => o !== e && o.end && o.end <= e.start);
        e.trip = 1 + Math.max(0, ...before.map((o) => o.trip ?? 1));
      }
      const last = Math.max(t0, ...reqs.map((e) => e.end));
      const r = {
        who: who.name, screen: label, requests: reqs.length, trips: Math.max(0, ...reqs.map((e) => e.trip)),
        dataMs: last - t0, dbMax: Math.max(0, ...reqs.map((e) => e.db)), dbSum: reqs.reduce((a, e) => a + e.db, 0),
        failed: reqs.filter((e) => e.status >= 400).map((e) => `${e.name}:${e.status}`),
        slowest: [...reqs].sort((a, b) => b.db - a.db).slice(0, 3).map((e) => `${e.name.split('?')[0]} ${e.db}ms`),
        calls: reqs.map((e) => `${e.trip}:${e.name.split('?')[0]}`),
        ...extra,
      };
      results.push(r);
      console.log(`${r.who.padEnd(10)} ${label.padEnd(28)} req ${String(r.requests).padStart(3)} trips ${String(r.trips).padStart(2)} data ${String(r.dataMs).padStart(5)}ms dbMax ${r.dbMax}ms ${r.failed.length ? 'FAILED ' + r.failed.join(',') : ''}`);
      return r;
    }
    // Cold start on Today.
    let t0 = Date.now();
    await page.goto(`${BASE}/`);
    await settle(t0, 1200);
    summarise('cold start (Today)', t0);
    for (const step of who.steps) {
      t0 = Date.now();
      try {
        if (step.tab) await page.locator(`a[role="tab"][href="${step.tab}"]`).click({ timeout: 5000 });
        else if (step.testid) await page.getByTestId(step.testid).first().click({ timeout: 5000 });
        else if (step.text) await page.getByText(step.text, { exact: step.exact ?? false }).first().click({ timeout: 5000 });
        else if (step.goto) await page.goto(`${BASE}${step.goto}`);
      } catch (e) { console.log(`skip ${who.name} ${step.label}: ${e.message.split('\n')[0]}`); continue; }
      // see: words the screen shows once it is usable (seeBox: a box's
      // placeholder), timed from the tap.
      let shownMs;
      if (step.see || step.seeBox) {
        try {
          const shown = step.seeBox ? page.getByPlaceholder(step.seeBox) : page.getByText(step.see, { exact: true });
          await shown.last().waitFor({ state: 'visible', timeout: 15000 });
          shownMs = Date.now() - t0;
        } catch { shownMs = -1; }
      }
      await settle(t0);
      summarise(step.label, t0, shownMs === undefined ? {} : { shownMs });
      if (shownMs !== undefined) console.log(`${''.padEnd(10)} ${'  shown after'.padEnd(28)} ${shownMs}ms`);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${who.name}-${step.label.replace(/\W+/g, '-')}.png` });
    }
    await context.close();
  }
  await browser.close();
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(results, null, 2));
}
run().catch((e) => { console.error(e); process.exit(1); });
