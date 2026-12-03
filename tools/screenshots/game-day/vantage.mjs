import { chromium } from 'playwright';
const OUT = process.argv[2];
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1180, height: 760 }, deviceScaleFactor: 2 });
const page = await ctx.newPage(); await page.addInitScript(() => { delete Atomics.pause; });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
const base = 'http://localhost:8091';
await page.goto(base + '/'); await page.waitForTimeout(6000);
await page.screenshot({ path: `${OUT}/vantage-home.png` });
await page.getByText('New game', { exact: true }).click(); await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/vantage-setup.png` });
await page.getByText('Start game', { exact: true }).click(); await page.waitForTimeout(3000); await page.screenshot({ path: `${OUT}/dbg-game0.png` }); console.log((await page.locator('body').innerText()).slice(0,400));
const court = page.getByLabel('Court', { exact: false }).first();
const click = async (t) => { await page.getByText(t, { exact: true }).first().click(); await page.waitForTimeout(250); };
async function tapCourt(fx, fy) {
  const box = await page.locator('[data-testid="court"], svg').first().boundingBox();
  await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy); await page.waitForTimeout(250);
}
await click('Start');
const seq = [
  [0.5, 0.5, 'C', 'Receive'], [0.93, 0.45, 'GS', 'Goal'],
  [0.4, 0.5, 'Kestrels (team)', 'Receive'], [0.2, 0.3, 'WD', 'Won it', 'Intercept'],
  [0.9, 0.6, 'GA', 'Miss', null, 'R'], [0.92, 0.5, 'GS', 'Goal'],
  [0.5, 0.5, 'Kestrels (team)', 'Receive'], [0.08, 0.5, 'Kestrels (team)', 'Goal'],
  [0.5, 0.5, 'C', 'Receive'], [0.75, 0.2, 'WA', 'Lost it', 'Bad pass'],
];
for (const [x, y, who, what, detail] of seq) {
  await tapCourt(x, y); await click(who); await click(what);
  if (detail) await click(detail);
}
// Leave one open: a Lost it waiting for its detail
await tapCourt(0.8, 0.7); await click('GA'); await click('Lost it');
await page.screenshot({ path: `${OUT}/vantage-game.png` });
await click('Held ball');
await click('Stats'); await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/vantage-stats.png` });
await click('Close');
await click('Flag');
await click('End quarter'); await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/vantage-break.png`, fullPage: true });
await click('Subs').catch(() => {});
await b.close();
