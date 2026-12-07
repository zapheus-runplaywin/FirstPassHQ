// Shared parts for the coach videos. Each scenes/NN.js sets SCENES with
// title(), its own scenes, then end().
const PEOPLE = {
  casey: { n: 'Casey', r: 'Head Coach', c: '#F75C03' },
  alex: { n: 'Alex', r: 'Assistant Coach', c: '#FDBA74' },
  sam: { n: 'Sam', r: 'Team manager', c: '#CBD5E1' },
  jordan: { n: 'Jordan', r: 'Athlete, 16', c: '#2274A5', fg: '#fff' },
  priya: { n: 'Priya', r: 'Athlete', c: '#60A5FA' },
  mia: { n: 'Mia', r: 'Athlete, 17', c: '#93C5FD' },
  logan: { n: 'Logan', r: 'Jordan’s parent', c: '#F1C40F' },
  ella: { n: 'Ella', r: 'Athlete, 19', c: '#A78BFA' },
  finley: { n: 'Finley', r: 'Club physio', c: '#4ADE80' },
  morgan: { n: 'Morgan', r: 'Committee', c: '#FFFFFF' },
  admin: { n: 'Admins', r: 'Club admin', c: '#94A3B8' },
};
const av = (k, size) => {
  const p = PEOPLE[k];
  const s = size ? `width:${size}px;height:${size}px;font-size:${size * 0.45}px;` : '';
  return `<span class="av" style="background:${p.c};color:${p.fg || '#0F172A'};${s}">${p.n[0]}</span>`;
};
const role = (k, attrs = '') => {
  const p = PEOPLE[k];
  return `<span class="role" ${attrs}>${av(k)}${p.n} <small>${p.r}</small></span>`;
};
const hdr = (tag, title, roles = '') =>
  `<div class="hdr"><div class="tag">${tag}</div><div class="title">${title}</div><div class="roles">${roles}</div></div>`;
const ICON = {
  Today: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  Calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  Messages: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  Team: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 8M22 21v-1a6 6 0 0 0-4-5.6"/>',
  Family: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
  Me: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/>',
};
const tabs = (hub, on) =>
  `<div class="tabs">${['Today', 'Calendar', 'Messages', hub, 'Me'].map((t) =>
    `<div class="${t === on ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[t]}</svg>${t}</div>`).join('')}</div>`;
const phone = (screens, on = 'Team', style = 'left:220px; top:5px;', hub = 'Team') =>
  `<div class="phone" style="${style}"><div class="sb"><span>9:41</span><span>●●● ▮</span></div>${screens}${tabs(hub, on)}</div>`;
const scr = (inner, attrs = '') => `<div class="screen" ${attrs}>${inner}</div>`;
const body = (inner, top = 400) => `<div class="body" style="top:${top}px">${inner}</div>`;
const stack = (inner, gap = 24) => `<div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:${gap}px">${inner}</div>`;
const point = (n, t, w, c, cap) =>
  `<div class="big-card row" style="justify-content:flex-start;gap:28px;padding:24px 32px" data-cap="${cap}"><div class="num" style="background:${c};color:#0F172A">${n}</div><div><div style="font-weight:800">${t}</div>${w ? `<div class="who">${w}</div>` : ''}</div></div>`;
const todo = (t, sub = '', attrs = '') =>
  `<div class="card todo" ${attrs}><span class="bang">!</span><span>${t}${sub ? `<div style="font-weight:400;color:#A3A3A3;font-size:22px">${sub}</div>` : ''}</span></div>`;
const crow = (t, attrs = '', right = '›') => `<div class="card row" ${attrs}><span>${t}</span><span>${right}</span></div>`;
const back = (t) => `<div class="app-back">‹ ${t}</div>`;
const done = (t, sub) => `<div style="text-align:center;padding-top:200px"><div style="width:120px;height:120px;border-radius:50%;background:#4ADE80;color:#000;font-size:70px;font-weight:800;display:grid;place-items:center;margin:0 auto">✓</div>
  <div class="app-h1" style="margin-top:30px">${t}</div><div class="app-sub" style="padding:0 20px">${sub}</div></div>`;
// "Only if your club has turned it on" flag, under the header.
const flag = (t = 'If your club has turned it on', cap = 0) =>
  `<div class="flag" data-cap="${cap}">${t}</div>`;
// The Team tab's three tiles.
const tiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.c || ''}><b>Check-ins</b><div class="big">10/12</div><div class="k">checked in today</div><div class="warn">ⓘ 1 flagged</div></div>
  <div class="card tile" ${at.a || ''}><b>Attendance</b><div class="big">90%</div><div class="k">at sessions in 4 weeks</div></div>
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big">2</div><div class="k">current injuries</div><div class="warn">ⓘ 1 waiting for you</div></div></div>`;
const teamTop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid #333;background:#000">🛡 Raise a concern</span></div>${tiles(at)}`;

// Safeguarding parts for the Child Safety Officer videos.
ICON.Club = '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>';
PEOPLE.jo = { n: 'Jo', r: 'Child Safety Officer', c: '#F472B6' };
PEOPLE.robin = { n: 'Robin', r: 'Complaints Manager', c: '#FCA5A5' };
const lights = (n = 1, p = 2, c = 1, at = '') => `<div class="lights" ${at}><span><i style="background:#E5484D">${n}</i>New</span><span><i style="background:#F28C28">${p}</i>In progress</span><span><i style="background:#30A46C">${c}</i>Closed, 4 weeks</span></div>`;
const sgRow = (t, sub, tag = '', col = '#E5484D', at = '') => `<div class="sgrow" style="border-left-color:${col}" ${at}><b>${t}</b><div class="k">${sub}</div>${tag ? `<span class="tag2" style="background:${col}">${tag}</span>` : ''}</div>`;
const sgPanel = (rows, at = {}) => `<div class="card" style="padding:16px 20px"><div class="row" ${at.h || ''}><b>🛡 Safeguarding</b><span class="mini">Concerns register ›</span></div><div ${at.l || ''}>${lights()}</div>${rows}</div>`;
const joTop = () => `<div class="row"><span class="mini">Mon Dec 7</span><span class="pill" style="margin:0;border:2px solid #333;background:#000;font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div><div class="app-h1" style="margin-top:8px">Hi Jo</div><div class="app-sub" style="margin-bottom:4px">Committee</div><div class="mini" style="color:#F1C40F;margin-bottom:14px">Child Safety Officer</div>`;
const robinTop = () => joTop().replace('Hi Jo', 'Hi Robin').replace('>Child Safety Officer<', '>Complaints Manager<');
const cso = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const ccard = (ref, head, txt, meta, at = '') => `<div class="card" ${at}><b>${ref} · ${head}</b><div style="font-size:23px;margin:6px 0">${txt}</div><div class="k" style="font-size:21px">${meta}</div></div>`;

const SERIES = { label: 'For coaches', total: 16 };
const title = (num, t, sub, cap0, cap1 = 'Sound on, or just read along.') => ({
  name: 'Title',
  lead: 1.6,
  html: `
    <div class="center" style="top:660px; width:900px; text-align:center">
      <img src="assets/firstpass-hq-dark.svg" style="width:560px" data-cap="0-1.2" data-move="none">
      <div style="font-weight:800; font-size:30px; letter-spacing:.14em; text-transform:uppercase; color:#F75C03; margin-top:90px" data-cap="0-0.9">${SERIES.label} · ${num} of ${SERIES.total}</div>
      <div style="font-weight:900; font-style:italic; font-size:96px; line-height:1.02; margin-top:22px; letter-spacing:-2px" data-cap="0-0.6">${t}</div>
      <div style="font-size:40px; color:#CBD5E1; margin-top:36px; line-height:1.35" data-cap="0-0.2">${sub}</div>
      <div style="margin-top:80px; font-size:30px; color:#CBD5E1; font-weight:600" data-cap="1">${cap1}</div>
    </div>`,
  captions: [cap0, cap1],
});
const end = (recap, next) => ({
  name: 'Recap',
  tail: 2.5,
  html: `
    <div class="hdr"><div class="tag">Recap</div><div class="title">In short</div></div>
    ${body(stack(recap.map((r, i) => `<div class="big-card row" style="justify-content:flex-start;gap:26px;padding:22px 30px" data-cap="0+${i * 0.6}"><div class="num" style="background:#4ADE80;color:#0F172A;width:60px;height:60px;font-size:32px">✓</div><div style="font-size:34px">${r}</div></div>`).join('') +
      `<div style="text-align:center;margin-top:30px;font-size:32px;color:#CBD5E1" data-cap="1">${next ? `Next: <b style="color:#F1C40F">${next}</b><br>` : ''}The full guide: <b style="color:#fff">Me</b> tab, then <b style="color:#fff">Help</b></div>
      <img src="assets/firstpass-hq-dark.svg" style="width:440px;margin:40px auto 0" data-cap="1+1" data-move="none">`, 22), 300)}`,
  captions: [
    'In short: ' + recap.map((r) => r.replace(/<[^>]+>/g, '')).join('. ') + '.',
    next ? `Next video: **${next}**. The full guide is in HQ: **Me** tab, then **Help**.` : 'The full guide is in HQ: **Me** tab, then **Help**.',
  ],
});

// Extra styles for the coach videos.
document.head.insertAdjacentHTML('beforeend', `<style>
.flag { position:absolute; left:60px; top:318px; display:inline-block; background:#334155; color:#F1C40F; font-weight:700; font-size:26px; border-radius:999px; padding:8px 22px; }
.tile { flex:1; padding:18px 18px; font-size:22px; margin-bottom:0; }
.tile .big { font-weight:800; font-size:48px; margin:6px 0; }
.tile .warn { font-weight:700; margin-top:6px; }
.seg { display:flex; background:#1F1F1F; border-radius:16px; padding:5px; margin:8px 0 14px; }
.seg div { flex:1; text-align:center; font-size:22px; padding:12px 4px; border-radius:12px; color:#D4D4D4; }
.seg div.on { background:#F1C40F; color:#000; font-weight:700; }
.reg { display:flex; justify-content:space-between; align-items:center; padding:14px 0; border-bottom:1px solid #262626; font-size:25px; }
.reg .k { font-size:21px; }
.pm { display:flex; gap:8px; }
.pm span { border:2px solid #3F3F46; border-radius:14px; padding:8px 14px; font-size:21px; font-weight:600; }
.pm span.on { background:#4ADE80; border-color:#4ADE80; color:#000; }
.pm span.off.on { background:#F28B82; border-color:#F28B82; color:#000; }
.away { color:#F1C40F; font-size:20px; font-weight:600; }
.bubble { background:#1F1F1F; border-radius:22px; padding:14px 20px; font-size:23px; margin:8px 0; max-width:82%; line-height:1.3; }
.bubble.me { background:#3F3F00; margin-left:auto; }
.bubble .nm { color:#F1C40F; font-weight:700; font-size:20px; }
.bar { height:12px; border-radius:6px; background:#333; overflow:hidden; margin-top:8px; }
.bar i { display:block; height:100%; background:#4ADE80; }
.mini { font-size:21px; color:#A3A3A3; }
.tk .box { width:34px;height:34px;border-radius:8px;border:3px solid #555;color:transparent;display:grid;place-items:center;font-weight:800;flex:none; }
.tk.on .box { border-color:#F1C40F;background:#F1C40F;color:#000; }
.lights { display:flex; flex-wrap:wrap; gap:10px 18px; margin:12px 0 6px; font-size:22px; }
.lights i { display:inline-grid; place-items:center; width:38px; height:38px; border-radius:50%; color:#fff; font-style:normal; font-weight:800; margin-right:8px; }
.sgrow { border-left:6px solid #E5484D; padding:12px 16px; margin:10px 0 0; background:#111; border-radius:12px; font-size:23px; }
.sgrow .k { font-size:20px; }
.tag2 { display:inline-block; margin-top:6px; color:#000; font-weight:700; font-size:19px; border-radius:8px; padding:2px 12px; }
.redbox { border:2px solid #E5484D; border-radius:18px; padding:14px 18px; font-size:22px; margin-bottom:14px; }
.y { color:#F1C40F; }
.g { color:#4ADE80; }
.r { color:#F28B82; }
</style>`);
