// node render.cjs <id> <framesDir> <worker> <workers> [fps]: draws every frame of one video.
// Each frame is a pure function of its time, so several workers share the frames between them.
const launch = require('./browser.cjs');
const fs = require('fs');
const page = require('./page.cjs');
const [,, v, outDir, wi, wn, fpsArg] = process.argv;
const FPS = +fpsArg || 30, W = +wi, N = +wn;
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => { console.error('PAGEERROR', e.message); process.exitCode = 1; });
  await p.goto(page(v));
  await p.evaluate(() => document.fonts.ready);
  // The real screenshots (shots/) are drawn whole before the first frame.
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  const total = await p.evaluate(() => window.TOTAL);
  const frames = Math.ceil(total * FPS);
  if (W === 0) fs.writeFileSync(outDir + '/meta.json', JSON.stringify({ total, frames, timeline: await p.evaluate(() => window.TIMELINE), chapters: await p.evaluate(() => window.CHAPTERS) }));
  for (let f = W; f < frames; f += N) {
    await p.evaluate((t) => window.seek(t), f / FPS);
    await p.screenshot({ path: `${outDir}/f${String(f).padStart(6, '0')}.jpg`, type: 'jpeg', quality: 90 });
  }
  await b.close();
})();
