// node vo-captions.cjs out.json <id> ...: each video's captions, timed as without a voiceover.
const launch = require('./browser.cjs');
const fs = require('fs');
const page = require('./page.cjs');
(async () => {
  const [,, out, ...vs] = process.argv;
  const b = await launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const res = {};
  for (const v of vs) {
    await p.goto(page(v, true));
    res[v] = await p.evaluate(() => ({ total: window.TOTAL, timeline: window.TIMELINE, chapters: window.CHAPTERS }));
  }
  fs.writeFileSync(out, JSON.stringify(res));
  await b.close();
})();
