// Store screenshots, step 2: puts each screen from shoot.py into the store's frames, with a
// headline in the brand kit (deep navy ground, Montserrat, white with an electric gold accent).
// Usage: node tools/store/compose.mjs <screens dir from shoot.py> <out dir>
// Writes, by store and size (sizes as each store asks for them, December 2026):
//   app-store/iphone-6.9/  1320 x 2868   app-store/ipad-13/  2064 x 2752
//   play/phone/ 1080 x 1920   play/tablet-7/ 1920 x 1080   play/tablet-10/ 2560 x 1440
//   play/feature-graphic.png 1024 x 500
// Every PNG is saved with no transparency, as both stores require.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const [src, out] = process.argv.slice(2).map((p) => path.resolve(p));
const font = (w) => {
  const dir = path.join(repo, "node_modules/@expo-google-fonts/montserrat", w);
  return (
    "file://" +
    path.join(
      dir,
      fs.readdirSync(dir).find((f) => f.endsWith(".ttf")),
    )
  );
};
const logo =
  "file://" +
  path.join(repo, "tools/guides/branding/firstpass-hq/firstpass-hq-dark.svg");
const css = `
@font-face { font-family: M; font-weight: 400; src: url(${font("400Regular")}); }
@font-face { font-family: M; font-weight: 800; src: url(${font("800ExtraBold")}); }
@font-face { font-family: M; font-weight: 900; font-style: italic; src: url(${font("900Black_Italic")}); }
* { margin: 0; box-sizing: border-box; }
body { background: #0F172A; color: #FFFFFF; font-family: M, sans-serif; overflow: hidden; }
.page { position: relative; width: 100vw; height: 100vh; overflow: hidden; }
.glow { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 110%, rgba(34,116,165,0.35), transparent 60%); }
h1 { font-weight: 900; font-style: italic; letter-spacing: -0.02em; line-height: 1.04; }
h1 em { color: #F1C40F; font-style: italic; }
p { font-weight: 400; color: #CBD5E1; }
.shot { position: absolute; border-radius: var(--r); border: var(--b) solid #334155; overflow: hidden; background: #0F172A;
  box-shadow: 0 30px 80px rgba(0,0,0,0.55); }
.shot img { display: block; width: 100%; }
.logo { position: absolute; }
`;
// Headlines: the brochure's answers (tools/guides/build-problems-brochure.py), in the brand voice.
const PHONE = [
  [
    "today",
    "What the club needs, <em>in one list.</em>",
    "Check-ins, clearances and reflections stay on Today until they’re done.",
  ],
  [
    "read-receipts",
    "See exactly <em>who has read it.</em>",
    "Send to a squad, a team or the whole club. No more chasing.",
  ],
  [
    "injury",
    "Every injury, <em>from report to return.</em>",
    "Restrictions, the return date and each step to being cleared.",
  ],
  [
    "consent",
    "Parents decide <em>who sees what.</em>",
    "Consent for check-ins and injuries, given and changed in the app.",
  ],
  [
    "family",
    "In the loop. <em>Not on social media.</em>",
    "A card for each child, saying where things stand for them.",
  ],
  [
    "attendance",
    "Know who’s coming, <em>and why not.</em>",
    "Reported absences are already on the register.",
  ],
  [
    "calendar",
    "One calendar for <em>the whole club.</em>",
    "Club, squad and team events together, filtered with a tap.",
  ],
  [
    "game-day",
    "Game day, <em>on one card.</em>",
    "Where, when, what to wear and the coach’s word, on Today.",
  ],
];
const UPRIGHT = [
  [
    "tablet-team-up",
    "Your team <em>at a glance.</em>",
    "Check-ins, attendance and injuries up top, every athlete below.",
  ],
  [
    "tablet-attendance-up",
    "Take the roll <em>at training.</em>",
    "Reported absences and injuries are on the register before you start.",
  ],
  [
    "tablet-calendar-up",
    "One calendar for <em>the whole club.</em>",
    "Club, squad and team events together, filtered with a tap.",
  ],
  [
    "tablet-today-up",
    "Everything the club needs, <em>on Today.</em>",
    "What’s next, and what needs you, the moment you open it.",
  ],
];
const SIDEWAYS = [
  [
    "tablet-team",
    "Your team <em>at a glance.</em>",
    "Check-ins, attendance and injuries up top, every athlete below.",
  ],
  [
    "tablet-injuries",
    "Every injury, <em>from report to return.</em>",
    "Endorse a clearance beside the list. The committee accepts it.",
  ],
  [
    "tablet-attendance",
    "Take the roll <em>at training.</em>",
    "Reported absences and injuries are on the register before you start.",
  ],
  [
    "tablet-calendar",
    "One calendar for <em>the whole club.</em>",
    "Club, squad and team events together, filtered with a tap.",
  ],
  [
    "tablet-today",
    "Everything the club needs, <em>on Today.</em>",
    "What’s next, and what needs you, the moment you open it.",
  ],
];
const img = (name) => "file://" + path.join(src, name + ".png");

// Upright: logo, headline and line at the top, the screen below running off the foot.
function upright(W, H, [name, head, line]) {
  const pad = Math.round(W * 0.075);
  const hs = Math.round(W * (W / H > 0.6 ? 0.056 : W / H > 0.5 ? 0.064 : 0.07));
  const top = Math.round(H * 0.06);
  const sw = Math.round(W * (W / H > 0.6 ? 0.8 : W / H > 0.5 ? 0.74 : 0.84));
  const shotTop = Math.round(
    H * (W / H > 0.6 ? 0.25 : W / H > 0.5 ? 0.33 : 0.28),
  );
  return `<div class="page"><div class="glow"></div>
  <div style="position:absolute;left:${pad}px;right:${pad}px;top:${top}px">
    <img src="${logo}" style="display:block;height:${Math.round(hs * 0.62)}px">
    <h1 style="margin-top:${Math.round(hs * 0.55)}px;font-size:${hs}px">${head}</h1>
    <p style="margin-top:${Math.round(hs * 0.4)}px;font-size:${Math.round(hs * 0.42)}px;line-height:1.4">${line}</p>
  </div>
  <div class="shot" style="--r:${Math.round(sw * 0.07)}px;--b:${Math.max(3, Math.round(W * 0.004))}px;left:${(W - sw) / 2}px;top:${shotTop}px;width:${sw}px"><img src="${img(name)}"></div>
  </div>`;
}
// On its side: logo, headline and line on the left, the screen on the right running off the edge.
function sideways(W, H, [name, head, line]) {
  const pad = Math.round(W * 0.05);
  const hs = Math.round(H * 0.068);
  const sw = Math.round(W * 0.62);
  const tw = W - sw - pad * 3;
  return `<div class="page"><div class="glow"></div>
  <img class="logo" src="${logo}" style="left:${pad}px;top:${pad}px;height:${Math.round(hs * 0.6)}px">
  <div style="position:absolute;left:${pad}px;width:${tw}px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center">
    <h1 style="font-size:${hs}px">${head}</h1>
    <p style="margin-top:${Math.round(hs * 0.5)}px;font-size:${Math.round(hs * 0.36)}px;line-height:1.4">${line}</p>
  </div>
  <div class="shot" style="--r:${Math.round(H * 0.035)}px;--b:${Math.max(3, Math.round(W * 0.002))}px;left:${W - sw - pad}px;top:${Math.round((H - (sw * 820) / 1180) / 2)}px;width:${sw}px"><img src="${img(name)}"></div>
  </div>`;
}
function feature(W, H) {
  return `<div class="page"><div class="glow"></div>
  <img class="logo" src="${logo}" style="left:60px;top:60px;height:56px">
  <h1 style="position:absolute;left:60px;top:160px;width:560px;font-size:58px">One app for <br><em>the whole club.</em></h1>
  <p style="position:absolute;left:62px;top:330px;width:520px;font-size:21px;line-height:1.4">Messages, calendar, attendance, injuries and child safety, for every role at the club.</p>
  <div class="shot" style="--r:28px;--b:3px;left:660px;top:70px;width:300px"><img src="${img("today")}"></div>
  </div>`;
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium",
  args: ["--allow-file-access-from-files"],
});
const jobs = [];
PHONE.forEach((s, i) => {
  jobs.push(["app-store/iphone-6.9", 1320, 2868, i, s, upright]);
  jobs.push(["play/phone", 1080, 1920, i, s, upright]);
});
UPRIGHT.forEach((s, i) =>
  jobs.push(["app-store/ipad-13", 2064, 2752, i, s, upright]),
);
SIDEWAYS.forEach((s, i) => {
  jobs.push(["play/tablet-7", 1920, 1080, i, s, sideways]);
  jobs.push(["play/tablet-10", 2560, 1440, i, s, sideways]);
});
jobs.push(["play", 1024, 500, -1, ["feature-graphic"], feature]);
for (const [dir, W, H, i, s, draw] of jobs) {
  const page = await browser.newPage({
    viewport: { width: W, height: H },
    deviceScaleFactor: 1,
  });
  const file = path.join(
    out,
    dir,
    i < 0 ? `${s[0]}.png` : `${String(i + 1).padStart(2, "0")}-${s[0]}.png`,
  );
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const html = path.join(out, ".page.html");
  fs.writeFileSync(
    html,
    `<!doctype html><meta charset="utf-8"><style>${css}</style>${draw(W, H, s)}`,
  );
  await page.goto("file://" + html);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  await page.screenshot({ path: file, omitBackground: false });
  await page.close();
}
fs.rmSync(path.join(out, ".page.html"));
await browser.close();
console.log("wrote", jobs.length, "images to", out);
