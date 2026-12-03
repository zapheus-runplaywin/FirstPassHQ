// Prints a card-style HTML file to an A4 PDF with Chromium.
// Usage: node print.mjs <in.html> <out.pdf> [footer text]
// With footer text: 16 mm top and bottom margins and "footer text · page N" at the foot.
// Without: no margins (covers). Run from a folder whose node_modules has playwright.
import { chromium } from 'playwright';
const [inp, out, footer] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/opt/pw-browsers/chromium' });
const p = await b.newPage();
await p.goto('file://' + inp, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(500);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const opts = { path: out, printBackground: true, format: 'A4' };
if (footer) {
  Object.assign(opts, {
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: `<div style="width:100%;font:7.5pt Arial,sans-serif;color:#5a6676;padding:0 16mm;display:flex;justify-content:space-between"><span>${esc(footer)}</span><span class="pageNumber"></span></div>`,
    margin: { top: '16mm', bottom: '16mm', left: '0', right: '0' },
  });
} else {
  opts.preferCSSPageSize = true;
}
await p.pdf(opts);
await b.close();
