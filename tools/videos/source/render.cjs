// node render.cjs <id> <framesDir> <worker> <workers> [fps]: draws every frame of one video.
// Each frame is a pure function of its time, so several workers share the frames between them,
// a stretch of the video each. Most frames match the one before in everything but the progress
// bar, so a frame is only photographed when something changed or the bar moved a whole pixel;
// the rest are links to the last photograph.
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
  // What the frame shows, in words: everything on the page, with the bar in whole pixels.
  const look = (t) => {
    window.seek(t);
    const bar = document.getElementById('prog');
    const px = Math.floor(parseFloat(bar.style.width));
    bar.style.width = '';
    const all = document.body.innerHTML;
    bar.style.width = px + 'px';
    return px + all;
  };
  const from = Math.floor(frames * W / N), to = Math.floor(frames * (W + 1) / N);
  let last = null, lastFile = null;
  for (let f = from; f < to; f++) {
    const file = `${outDir}/f${String(f).padStart(6, '0')}.jpg`;
    const now = await p.evaluate(look, f / FPS);
    if (now === last) fs.linkSync(lastFile, file);
    else {
      await p.screenshot({ path: file, type: 'jpeg', quality: 90 });
      last = now; lastFile = file;
    }
  }
  await b.close();
})();
