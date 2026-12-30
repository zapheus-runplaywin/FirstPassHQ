// Screenshots of the web build with a signed-in user and sample data, in FirstPass HQ's own look
// with the made-up Bayside Netball Club: never a real club's name, logo or colours (Matt, 24 December 2026).
// Usage: node shoot.mjs <fixtures.mjs> <outDir> [baseUrl]
// The fixtures module exports { user, handle(req) -> data | {__error: message} | undefined, ics(url) -> ICS text, shots: [{name, path, wait?, fill?: {placeholder: text} | [placeholder, text][], click?, choose?: {button, file}, then?: {fill?, click?, press?: [accessibility label]}, last?: {fill?, click?}, toggle?: [switch label], to?: text | [text, n], scroll?, settle?, dblclick?: [x, y], drag?: [x1, y1, x2, y2], hold?: text, signedOut?, cachedClub?, noClub?, recentClubs?, savedClubs?, download?}] }.
// handle can answer with { __file: path, contentType } to send a file (such as a storage download).
// staticRoutes (optional) maps a URL prefix to a local folder, for CDN files the browser can't fetch here.
// Supabase must be built with EXPO_PUBLIC_SUPABASE_URL=https://example.supabase.co.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [fixturesPath, outDir, base = 'http://127.0.0.1:8099'] = process.argv.slice(2);
// CLOCK_SHIFT_HOURS moves the fixtures' "now" and every phone's clock by that many hours, so a
// shoot at 2 am gives the same Today and Yesterday groups as one in the working day.
const SHIFT = Number(process.env.CLOCK_SHIFT_HOURS ?? 0) * 3600e3;
if (SHIFT) {
  const RealDate = Date;
  globalThis.Date = class extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + SHIFT); }
    static now() { return RealDate.now() + SHIFT; }
  };
}
const fx = await import(path.resolve(fixturesPath));
// The fixtures were written with West Coast Thunder's name and saved settings (fixtures/thunder-club.mjs).
// Everything they answer, type or tap is swapped to the made-up club, with the app's built-in look,
// unless a fixture exports a clubProfile of its own (such as the Hawks, to show a club's branding).
const { thunderProfile, brandingDir } = await import('./fixtures/thunder-club.mjs');
const ED = { code: 'BAYSIDE', name: 'Bayside Netball Club', short: 'Bayside', look: { club_name: null, short_name: null, background_colour: null, text_colour: null, hero_colour: null, logo_path: null } };
const edText = (s) => typeof s !== 'string' ? s : s.replaceAll('West Coast Thunder', ED.name).replaceAll('Thunder', ED.short).replaceAll('THUNDER', ED.code);
const edFill = (s) => (s === 'thunder' ? ED.code.toLowerCase() : edText(s));
const edJson = (v) => (v == null ? v : JSON.parse(edText(JSON.stringify(v))));
const baseProfile = 'clubProfile' in fx ? fx.clubProfile : process.env.CLUB === 'generic' ? null : thunderProfile;
const isThunderLook = (p) => p && (p.club_name === 'West Coast Thunder' || p.club_name == null);
const clubProfile = baseProfile === null || isThunderLook(baseProfile)
  ? { ...(baseProfile ?? { features: {}, updated_at: '2026-10-08T03:00:00Z' }), ...ED.look }
  : baseProfile;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/opt/pw-browsers/chromium' });

const session = {
  access_token: 'header.' + Buffer.from(JSON.stringify({ sub: fx.user.id, exp: 4102444800, role: 'authenticated' })).toString('base64url') + '.sig',
  refresh_token: 'refresh',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: 4102444800,
  user: { id: fx.user.id, email: fx.user.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} },
};

// ONLY=<name,name> takes just those shots. KEEP_GOING=1 says which shots failed and carries on.
const only = process.env.ONLY?.split(',');
const take = async (shot) => {
  // timezone: the phone's time zone (an IANA name). clock: an ISO time the phone's clock is
  // pinned to, so a session can be "tonight" whenever the screenshot is taken.
  const context = await browser.newContext({ locale: 'en-AU', viewport: { width: shot.width ?? 390, height: shot.height ?? 844 }, deviceScaleFactor: Number(process.env.SCALE ?? 2), ...(shot.dark ? { colorScheme: 'dark' } : {}), ...(shot.timezone ? { timezoneId: shot.timezone } : {}) });
  if (shot.clock) await context.clock.setFixedTime(new Date(shot.clock));
  // Only Date moves: a frozen clock would stop animations, such as a tab's badge appearing.
  else if (SHIFT) await context.addInitScript((ms) => {
    const RealDate = Date;
    globalThis.Date = class extends RealDate {
      constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + ms); }
      static now() { return RealDate.now() + ms; }
    };
  }, SHIFT);
  // cachedClub: start with the club's settings already saved on the device, as after a first sign-in.
  if (shot.cachedClub && clubProfile) {
    // 'club-profile' for builds before the club code screen (PR #71), 'club-profile:THUNDER' after.
    await context.addInitScript(([c, code]) => {
      localStorage.setItem('club-profile', JSON.stringify(c));
      localStorage.setItem('club-profile:' + code, JSON.stringify(c));
    }, [clubProfile, ED.code]);
  }
  // From PR #71 the app asks for a club code first. Shots start with Bayside (the
  // build's club, at https://example.supabase.co) already picked unless noClub is set.
  // recentClubs: club codes picked on this device before, shown under "Your clubs".
  if (shot.recentClubs) {
    await context.addInitScript((codes) => localStorage.setItem('club-codes-used', JSON.stringify(codes)), edJson(shot.recentClubs));
  }
  // savedClubs: { CODE: profile } settings saved on the device for other clubs, as after
  // signing in to them (their logos show under "Your clubs").
  if (shot.savedClubs) {
    await context.addInitScript((clubs) => {
      for (const [code, profile] of Object.entries(clubs)) localStorage.setItem('club-profile:' + code, JSON.stringify(profile));
    }, shot.savedClubs);
  }
  if (!shot.noClub) {
    await context.addInitScript((code) => localStorage.setItem('club-code', code), ED.code);
  }
  // storage: { key: text } anything else saved on the device, such as a tablet left in selector mode.
  if (shot.storage) {
    await context.addInitScript((items) => Object.entries(items).forEach(([k, v]) => localStorage.setItem(k, v)), shot.storage);
  }
  if (!shot.signedOut) {
    await context.addInitScript((s) => localStorage.setItem('sb-example-auth-token', JSON.stringify(s)), session);
  }
  await context.route('https://example.supabase.co/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const body = req.postData() ? JSON.parse(req.postData()) : null;
    const single = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object');
    if (url.pathname === '/rest/v1/rpc/club_profile') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(clubProfile ? [clubProfile] : []) });
    }
    if (url.pathname.startsWith('/storage/v1/object/public/club-branding/')) {
      return route.fulfill({ status: 200, path: path.join(brandingDir, path.basename(url.pathname)), headers: { 'access-control-allow-origin': '*' } });
    }
    const data = edJson(fx.handle({ method: req.method(), path: url.pathname, params: url.searchParams, body, single }));
    if (data?.__file) {
      return route.fulfill({ status: 200, path: data.__file, contentType: data.contentType, headers: { 'access-control-allow-origin': '*' } });
    }
    // __error: answer as the database would when a function refuses, such as a record only some people see.
    if (data?.__error) {
      return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: data.__error }) });
    }
    if (data === undefined) {
      console.warn('unhandled', req.method(), url.pathname + url.search);
      return route.fulfill({ status: 200, contentType: 'application/json', body: single ? 'null' : '[]' });
    }
    const count = Array.isArray(data) ? data.length : 1;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'content-range': `0-${Math.max(count - 1, 0)}/${count}`, 'access-control-expose-headers': 'content-range' },
      body: JSON.stringify(data),
    });
  });
  // Other clubs' projects (such as the demo club at https://demo.supabase.co): only their
  // club-branding logos, served from the branding folder.
  await context.route(/^https:\/\/(?!example\.)[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/club-branding\//, (route) =>
    route.fulfill({ status: 200, path: path.join(brandingDir, path.basename(new URL(route.request().url()).pathname)), headers: { 'access-control-allow-origin': '*' } }));
  for (const [prefix, dir] of Object.entries(fx.staticRoutes ?? {})) {
    await context.route(prefix + '**', (route) =>
      route.fulfill({ path: path.join(dir, new URL(route.request().url()).pathname.split('/').pop()), headers: { 'access-control-allow-origin': '*' } }));
  }
  if (fx.ics) {
    await context.route('https://cal.test/**', (route) => route.fulfill({ status: 200, contentType: 'text/calendar', headers: { 'access-control-allow-origin': '*' }, body: edText(fx.ics(route.request().url())) }));
  }
  const page = await context.newPage();
  if (process.env.DEBUG) { page.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack ?? '').split('\n').slice(0, 6).join(' | '))); page.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text().slice(0, 600))); }
  await page.goto(base + shot.path);
  await page.waitForTimeout(shot.wait ?? 2800);
  // The opening screen lies over the app until it has faded, which takes longer on a busy computer.
  // Only the shots of the opening screen itself (intro-…) don't wait for it.
  if (!shot.name.startsWith('intro')) await page.waitForFunction(() => ![...document.querySelectorAll('img[alt="FirstPass HQ"]')].some((i) => i.closest('[style*="opacity"]')), null, { timeout: 12000 }).catch(() => {});
  const fill = async (f) => {
    // The third part, when there is one, says which field of that name (counting from 0), such as the second Target.
    for (const [placeholder, value, nth = 0] of Array.isArray(f) ? f : Object.entries(f ?? {})) {
      // A field without a placeholder is found by its accessibility label instead, or by the words above it.
      const byPlaceholder = page.getByPlaceholder(placeholder);
      const byLabel = page.getByLabel(placeholder);
      const above = page.getByText(placeholder, { exact: true }).locator('xpath=following::*[self::input or self::textarea][1]');
      // One with none of these, such as a goal being edited, is the text field in that place on the screen.
      const named = (await byPlaceholder.count()) ? byPlaceholder : (await byLabel.count()) ? byLabel : above;
      const field = (await named.count()) ? named : page.getByRole('textbox');
      await field.nth(nth).fill(edFill(value));
      await page.waitForTimeout(400);
    }
  };
  await fill(shot.fill);
  for (const text of shot.click ?? []) {
    await page.getByText(edText(text), { exact: true }).filter({ visible: true }).first().click();
    await page.waitForTimeout(400);
  }
  // toggle: switch on each switch named by its accessibility label.
  for (const label of shot.toggle ?? []) {
    await page.getByRole('switch', { name: label }).first().click();
    await page.waitForTimeout(400);
  }
  // choose: press a button (by its text) that opens a file picker and pick a file, given relative to the fixtures folder.
  if (shot.choose) {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByText(shot.choose.button, { exact: true }).first().click()]);
    await chooser.setFiles(path.resolve(path.dirname(path.resolve(fixturesPath)), shot.choose.file));
    await page.waitForTimeout(800);
  }
  // then: another round of fills and clicks, for fields that appear after the first clicks.
  await fill(shot.then?.fill);
  // A then.click can be [text, which one counting from 0], such as the same choice for the third athlete.
  for (const entry of shot.then?.click ?? []) {
    const [text, nth = 0] = Array.isArray(entry) ? entry : [entry];
    await page.getByText(edText(text), { exact: true }).filter({ visible: true }).nth(nth).click();
    await page.waitForTimeout(400);
  }
  // then.press: buttons found by their accessibility label, such as an athlete's tick ("Lena Ortiz: Present").
  // A press can be [label, which one counting from 0], such as the same day in the Ends calendar.
  for (const entry of shot.then?.press ?? []) {
    const [label, nth = 0] = Array.isArray(entry) ? entry : [entry];
    await page.getByLabel(edText(label), { exact: true }).filter({ visible: true }).nth(nth).click();
    await page.waitForTimeout(400);
  }
  // last: one more round of fills and clicks, for what the then clicks and presses show.
  await fill(shot.last?.fill);
  for (const text of shot.last?.click ?? []) {
    await page.getByText(edText(text), { exact: true }).filter({ visible: true }).first().click();
    await page.waitForTimeout(400);
  }
  // last.toggle: a switch that only shows after those, by its accessibility label.
  for (const label of shot.last?.toggle ?? []) {
    await page.getByRole('switch', { name: label }).first().click();
    await page.waitForTimeout(400);
  }
  // settle: extra wait after the clicks, for data they load.
  if (shot.settle) await page.waitForTimeout(shot.settle);
  // drag: [fromX, fromY, toX, toY] in CSS pixels, pressing the mouse and moving in steps, such as a swipe on a row.
  if (shot.drag) {
    const [x1, y1, x2, y2] = shot.drag;
    await page.mouse.move(x1, y1);
    await page.mouse.down();
    await page.mouse.move(x2, y2, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(600);
  }
  if (shot.hold) {
    const box = await page.getByText(shot.hold, { exact: true }).filter({ visible: true }).first().boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(900);
    await page.mouse.up();
    await page.waitForTimeout(600);
  }
  // tap: [x, y] in CSS pixels, one click after the drag, such as the action a swipe shows.
  if (shot.tap) {
    await page.mouse.click(...shot.tap);
    await page.waitForTimeout(800);
  }
  if (shot.dblclick) {
    await page.mouse.dblclick(...shot.dblclick);
    await page.waitForTimeout(800);
  }
  // to: text (or [text, which one, counting from 0]) to bring to the top of what scrolls, such as a
  // heading part-way down a tab, so a short screenshot starts there.
  if (shot.to) {
    const [text, nth = 0] = Array.isArray(shot.to) ? shot.to : [shot.to];
    await page.getByText(edText(text), { exact: true }).filter({ visible: true }).nth(nth).evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await page.mouse.move(195, 400);
    await page.mouse.wheel(0, -12);
    await page.waitForTimeout(800);
  }
  if (shot.scroll) {
    await page.mouse.move(195, 600);
    await page.mouse.wheel(0, shot.scroll);
    await page.waitForTimeout(800);
  }
  // download: press a button (by its text) that saves a file, such as "Export PDF", and keep the file instead of a screenshot.
  if (shot.download) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByText(shot.download, { exact: true }).first().click()]);
    await file.saveAs(path.join(outDir, shot.name + path.extname(file.suggestedFilename())));
    await context.close();
    return;
  }
  await page.screenshot({ path: path.join(outDir, shot.name + '.png'), fullPage: shot.fullPage ?? false });
  // TEXTS=1 also keeps what each line says and how far down it is, to cut the same part of a screen
  // again after its layout has changed (guide-cuts.py).
  if (process.env.TEXTS) {
    const lines = await page.evaluate(() =>
      [...document.querySelectorAll('body *')].flatMap((e) => {
        const own = e.placeholder || [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('').trim();
        const r = e.getBoundingClientRect();
        return own && r.width > 1 && r.height > 1 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden=true]') ? [[own, Math.round(r.top * 2), Math.round(r.left * 2), Math.round(r.height * 2)]] : [];
      }));
    fs.writeFileSync(path.join(outDir, shot.name + '.json'), JSON.stringify(lines));
  }
  await context.close();
};
for (const shot of fx.shots) {
  if (only && !only.includes(shot.name)) continue;
  try {
    await take(shot);
  } catch (e) {
    if (!process.env.KEEP_GOING) throw e;
    console.log('FAILED', shot.name, String(e.message).split('\n')[0]);
  }
}
await browser.close();
