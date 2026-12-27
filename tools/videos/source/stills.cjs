// node stills.cjs <id> ...: one sheet of stills per video, a frame near the end of each scene,
// saved to /tmp/prev/<id>.png. For looking over a new or changed video before building it.
const launch = require('./browser.cjs');
const { execFileSync } = require('child_process');
const fs = require('fs');
const page = require('./page.cjs');
(async () => {
  fs.mkdirSync('/tmp/prev', { recursive: true });
  const b = await launch();
  for (const v of process.argv.slice(2)) {
    const p = await b.newPage({ viewport: page.size });
    p.on('pageerror', (e) => console.log(v, 'PAGEERROR', e.message));
    await p.goto(page(v, true));
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
    const ch = await p.evaluate(() => window.CHAPTERS.map((c) => c.t));
    const total = await p.evaluate(() => window.TOTAL);
    ch.push(total);
    const files = [];
    for (let i = 0; i + 1 < ch.length; i++) {
      await p.evaluate((t) => window.seek(t), ch[i + 1] - 1.6);
      const f = `/tmp/prev/${v}-${i}.png`;
      await p.screenshot({ path: f });
      files.push(f);
    }
    execFileSync('python3', ['-c', `
import sys
from PIL import Image
fs = sys.argv[2:]
w, h = Image.open(fs[0]).size
w, h, across = (360, 640, len(fs)) if h > w else (800, 450, 2)
im = Image.new('RGB', (w * across, h * -(-len(fs) // across)))
for i, f in enumerate(fs): im.paste(Image.open(f).resize((w, h)), (w * (i % across), h * (i // across)))
im.save(sys.argv[1])`, `/tmp/prev/${v}.png`, ...files]);
    console.log(v, total.toFixed(0) + 's', `/tmp/prev/${v}.png`);
    await p.close();
  }
  await b.close();
})();
