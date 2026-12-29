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
  `<div class="tabs">${['Today', 'Calendar', 'Messages', hub].map((t) =>
    `<div class="${t === on ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[t]}</svg>${t}</div>`).join('')}</div>`;
const phone = (screens, on = 'Team', style = 'left:220px; top:5px;', hub = 'Team') =>
  `<div class="phone" style="${style}"><div class="sb"><span>9:41</span><span>●●● ▮</span></div>${screens}${tabs(hub, on)}</div>`;
const scr = (inner, attrs = '') => `<div class="screen" ${attrs}>${inner}</div>`;
const body = (inner, top = 400) => `<div class="body" style="top:${top}px">${inner}</div>`;
const stack = (inner, gap = 24) => `<div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:${gap}px">${inner}</div>`;
const point = (n, t, w, c, cap) =>
  `<div class="big-card row" style="justify-content:flex-start;gap:28px;padding:24px 32px" data-cap="${cap}"><div class="num" style="background:${c};color:#0F172A">${n}</div><div><div style="font-weight:800">${t}</div>${w ? `<div class="who">${w}</div>` : ''}</div></div>`;
const todo = (t, sub = '', attrs = '') =>
  `<div class="card todo" ${attrs}><span class="bang">!</span><span>${t}${sub ? `<div style="font-weight:400;color:var(--app-muted);font-size:22px">${sub}</div>` : ''}</span></div>`;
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
const teamTop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>${tiles(at)}`;

// A field that opens a month calendar (DateField), and the calendar it opens: December 2026.
const dfield = (v, at = '') => `<div class="inp row" ${at}><span>${v}</span><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--app-muted)" stroke-width="2">${ICON.Calendar}</svg></div>`;
const month = (sel, dots = [], at = '') => `<div class="month" ${at}><div class="row" style="padding:0 6px 8px"><b class="y">‹</b><b>December 2026</b><b class="y">›</b></div><div class="days">${'MTWTFSS'.split('').map((d) => `<i>${d}</i>`).join('')}<span></span>${Array.from({ length: 31 }, (_, i) => `<span class="${i + 1 === sel ? 'on' : ''}">${i + 1}<em>${dots.includes(i + 1) ? '•' : ''}</em></span>`).join('')}</div></div>`;
// The Calendar tab's one row of controls: List, Month and Today, and the filter button with what it shows.
const ctop = (at = {}) => `<div class="app-h1">Calendar</div><div class="row" style="margin:10px 0 14px"><div ${at.view || ''} style="border-radius:999px;white-space:nowrap"><span class="chipb on">List</span><span class="chipb">Month</span><span class="chipb"><b>Today</b></span></div><span class="chipb" style="margin:0" ${at.filter || ''}>⧩ ${at.shows || 'All'}</span></div>`;
// Buttons fixed under a form, above the tabs, so they show however far down it is.
const foot = (inner) => `<div class="foot">${inner}</div>`;
// The register: a tick and a cross for each athlete.
const ath = (n, sub, st, at = '') => `<div class="reg" ${at}><span>${n}${sub ? `<div class="mini">${sub}</div>` : ''}</span><span class="tc"><span class="${st === 'p' ? 'on' : ''}">✓</span><span class="${st === 'a' ? 'off' : ''}">✕</span></span></div>`;
// Raise a concern (src/app/concern/new.tsx): Call 000, the contacts under one tap, then three steps.
const call000 = (at = '', open = '', openAt = '') => `<div class="card row" style="border:2px solid var(--app-edge);padding:14px 18px;margin-bottom:12px" ${at}><span><b>Is a child in danger now?</b><div class="k" style="font-size:20px">Call 000 first</div></span><span class="btn" style="margin:0;padding:14px 20px;font-size:22px;white-space:nowrap">Call 000</span></div><div class="card" style="padding:14px 18px;margin-bottom:14px" ${openAt}><div class="row"><b style="font-size:23px">Helplines and club contacts</b><span>${open ? '⌃' : '⌄'}</span></div>${open}</div>`;
const cstep = (n, t) => `<div style="display:flex;gap:8px">${[1, 2, 3].map((i) => `<i style="flex:1;height:7px;border-radius:4px;background:${i <= n ? 'var(--app-accent)' : 'var(--app-edge)'}"></i>`).join('')}</div><div class="mini" style="margin-top:8px">Step ${n} of 3</div><div class="app-h1" style="font-size:36px;margin:2px 0 8px">${t}</div>`;
const helpline = (t, sub, n) => `<div class="row" style="margin-top:10px;font-size:22px"><span>${t}${sub ? `<div class="k" style="font-size:19px">${sub}</div>` : ''}</span><span class="y" style="white-space:nowrap">${n}</span></div>`;

// Safeguarding parts for the Child Safety Officer videos.
ICON.Club = '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>';
PEOPLE.jo = { n: 'Jo', r: 'Child Safety Officer', c: '#F472B6' };
PEOPLE.robin = { n: 'Robin', r: 'Complaints Manager', c: '#FCA5A5' };
const lights = (n = 1, p = 2, c = 1, at = '') => `<div class="lights" ${at}><span><i style="background:#E5484D">${n}</i>New</span><span><i style="background:#F28C28">${p}</i>In progress</span><span><i style="background:#30A46C">${c}</i>Closed, 4 weeks</span></div>`;
const sgRow = (t, sub, tag = '', col = '#E5484D', at = '') => `<div class="sgrow" style="border-left-color:${col}" ${at}><b>${t}</b><div class="k">${sub}</div>${tag ? `<span class="tag2" style="background:${col}">${tag}</span>` : ''}</div>`;
const sgPanel = (rows, at = {}) => `<div class="card" style="padding:16px 20px"><div class="row" ${at.h || ''}><b>🛡 Safeguarding</b><span class="mini">Concerns register ›</span></div><div ${at.l || ''}>${lights()}</div>${rows}</div>`;
const joTop = () => `<div class="row"><span class="mini">Mon Dec 7</span><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div><div class="me-row" style="margin-top:8px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Jo</div><div class="app-sub" style="margin-bottom:4px">Committee</div><div class="mini" style="color:var(--app-accent);margin-bottom:14px">Child Safety Officer</div></div><span class="me-chev">›</span></div>`;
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
      `<div style="text-align:center;margin-top:30px;font-size:32px;color:#CBD5E1" data-cap="1">${next ? `Next: <b style="color:var(--app-accent)">${next}</b><br>` : ''}The full guide: tap your <b style="color:#fff">name</b> on Today, then <b style="color:#fff">Help</b></div>
      <img src="assets/firstpass-hq-dark.svg" style="width:440px;margin:40px auto 0" data-cap="1+1" data-move="none">`, 22), 300)}`,
  captions: [
    'In short: ' + recap.map((r) => r.replace(/<[^>]+>/g, '')).join('. ') + '.',
    next ? `Next video: **${next}**. The full guide is in HQ: tap your name on **Today**, then **Help**.` : 'The full guide is in HQ: tap your name on **Today**, then **Help**.',
  ],
});

// Messages and chat groups as the app draws them (docs/specs/messages-and-chat.md, MSG-18).
const ini = (n) => n.split(' ').filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
// The Messages tab's top: the name, then the search box with Archived beside it.
const mtop = (o = {}) => `<div class="app-h1">Messages</div><div class="row" style="margin:8px 0 12px"><div class="msearch" ${o.search || ''}>Search messages</div><span class="boxbtn" ${o.box || ''}>${o.boxLabel || 'Archived'}</span></div>`;
// The one line of filters; `lead` is the unread count or All read.
const mchips = (list, on = '', lead = '', at = '') => `<div style="white-space:nowrap;overflow:hidden" ${at}>${lead}${list.map((c) => `<span class="mchip${c === on ? ' on' : ''}">${c}</span>`).join('')}</div>`;
// A heading over the rows; the first one carries Mark all read.
const mhead = (t, mark = '') => `<div class="mhead"><span>${t}</span>${mark ? `<span style="color:#fff" ${mark === true ? '' : mark}>Mark all read</span>` : ''}</div>`;
// One plain row: o.tag (Broadcast, Sent), o.dot (unread), o.icon (a group or sent), o.under (more lines).
const mrow = (who, txt, o = {}) => `<div class="mrow" ${o.at || ''}><div class="ini">${o.icon || ini(who)}</div><div class="tx"><div class="top"><span style="font-weight:${o.dot ? 800 : 500};min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${who}</span>${o.tag ? `<span class="mtag">${o.tag}</span>` : ''}<span class="when">${o.when || '4:10 pm'}</span></div><div class="k" style="color:var(--app-muted)">${txt}</div>${o.under || ''}</div>${o.dot ? '<span class="mdot"></span>' : ''}</div>`;
// A chat group's top: Back, and the pill with its name and how many are in it.
const gtop = (name, sub = '6 people', at = '') => `<div class="row" style="margin-bottom:10px"><span class="rnd">‹</span><div class="gpill" ${at}><b>${name}</b><span style="color:var(--app-muted)">${sub} ⌄</span></div></div>`;
const gpost = (who, txt, when = '5:40 pm', at = '') => `<div class="gpost" ${at}><div class="ini">${ini(who)}</div><div><div class="nm">${who}<span>${when}</span></div>${txt}</div></div>`;
const gmine = (txt, meta = '', at = '') => `<div ${at}><div class="gmine">${txt}</div><div class="gmeta">${meta}</div></div>`;
// The floating box to write in, on one row: the plus, the words, the arrow that posts.
const gbox = (typed = '', at = '') => `<div class="gbox" ${at}><div class="row" style="gap:10px;align-items:flex-end"><span class="rnd" style="width:48px;height:48px;font-size:26px;background:var(--app-line)">＋</span><div style="flex:1;min-width:0;padding:8px 4px">${typed || '<span style="color:var(--app-muted)">Write a message</span>'}</div><span class="rnd send" style="width:48px;height:48px;font-size:26px">↑</span></div></div>`;
// An open message's top: who sent it, who to, and the round buttons.
const mopen = (who, to, when, icons = ['✉', '▣'], at = '') => `<div class="row" style="align-items:flex-start;margin:6px 0 14px"><div class="row" style="justify-content:flex-start;gap:14px"><div class="ini" style="width:60px;height:60px;border-radius:50%;background:var(--app-card);display:grid;place-items:center;font-weight:700;font-size:21px">${ini(who)}</div><div style="font-size:22px;line-height:1.3"><b>${who}</b><div style="color:var(--app-muted)">To ${to}</div><div style="color:var(--app-muted);font-size:19px">${when}</div></div></div><div class="row" style="gap:10px" ${at}>${icons.map((i) => `<span class="rnd" style="width:52px;height:52px;font-size:24px">${i}</span>`).join('')}</div></div>`;

// Extra styles for the coach videos.
document.head.insertAdjacentHTML('beforeend', `<style>
.flag { position:absolute; left:60px; top:318px; display:inline-block; background:#334155; color:#F1C40F; font-weight:700; font-size:26px; border-radius:999px; padding:8px 22px; }
.tile { flex:1; padding:18px 18px; font-size:22px; margin-bottom:0; }
.tile .big { font-weight:800; font-size:48px; margin:6px 0; }
.tile .warn { font-weight:700; margin-top:6px; }
.seg { display:flex; background:var(--app-card); border-radius:16px; padding:5px; margin:8px 0 14px; }
.seg div { flex:1; text-align:center; font-size:22px; padding:12px 4px; border-radius:12px; color:var(--app-soft); }
.seg div.on { background:var(--app-accent); color:#000; font-weight:700; }
.reg { display:flex; justify-content:space-between; align-items:center; padding:14px 0; border-bottom:1px solid var(--app-line); font-size:25px; }
.reg .k { font-size:21px; }
.pm { display:flex; gap:8px; }
.pm span { border:2px solid var(--app-edge); border-radius:14px; padding:8px 14px; font-size:21px; font-weight:600; }
.pm span.on { background:#4ADE80; border-color:#4ADE80; color:#000; }
.pm span.off.on { background:#F28B82; border-color:#F28B82; color:#000; }
.inp { border:2px solid var(--app-edge); background:var(--app-bg); }
.pill { border:2px solid var(--app-edge); background:var(--app-bg); padding:10px 22px; }
.pill.on { border-color:var(--app-accent); background:var(--app-accent); }
.month { border:2px solid var(--app-edge); border-radius:18px; padding:14px 12px 8px; margin-top:10px; font-size:23px; }
.days { display:grid; grid-template-columns:repeat(7,1fr); text-align:center; row-gap:2px; }
.days i { font-style:normal; font-size:18px; color:var(--app-muted); }
.days span { padding:7px 0 3px; border-radius:14px; font-size:22px; line-height:1.1; }
.days span.on { background:var(--app-accent); color:#000; font-weight:700; }
.days em { display:block; height:12px; line-height:12px; font-style:normal; font-size:18px; color:var(--app-accent); }
.days span.on em { color:#000; }
.chipb { display:inline-block; border-radius:999px; border:2px solid var(--app-edge); padding:9px 18px; font-size:21px; margin-right:8px; white-space:nowrap; }
.chipb.on { background:var(--app-accent); border-color:var(--app-accent); color:#000; font-weight:600; }
.foot { position:absolute; left:0; right:0; bottom:0; background:var(--app-bg); border-top:2px solid var(--app-line); padding:14px 30px 16px; display:flex; gap:14px; }
.foot > * { flex:1; margin:0 !important; padding:18px 10px !important; font-size:24px !important; }
.fab { position:absolute; right:26px; bottom:20px; background:var(--app-accent); color:#000; font-weight:700; font-size:24px; border-radius:999px; padding:18px 28px; }
.tc { display:flex; flex:none; border:2px solid var(--app-edge); border-radius:14px; overflow:hidden; }
.tc span { width:62px; height:54px; display:grid; place-items:center; font-weight:700; font-size:26px; }
.tc span + span { border-left:2px solid var(--app-edge); }
.tc .on { background:#4ADE80; color:#000; }
.tc .off { background:#F28B82; color:#000; }
.away { color:var(--app-accent); font-size:20px; font-weight:600; }
.mrow { display:flex; gap:16px; padding:14px 0; border-bottom:2px solid var(--app-line); align-items:flex-start; }
.mrow .ini, .gpost .ini { flex:none; width:56px; height:56px; border-radius:50%; background:var(--app-card); display:grid; place-items:center; font-weight:700; font-size:20px; color:var(--app-soft); }
.mrow .tx { flex:1; min-width:0; font-size:22px; line-height:1.3; }
.mrow .top { display:flex; align-items:center; gap:10px; font-size:23px; }
.mrow .when { margin-left:auto; flex:none; font-size:18px; color:var(--app-muted); }
.mtag { flex:none; border:2px solid var(--app-edge); border-radius:999px; padding:0 10px; font-size:16px; color:var(--app-muted); font-weight:600; }
.mdot { flex:none; width:16px; height:16px; border-radius:50%; background:var(--app-accent); margin-top:34px; }
.boxbtn { flex:none; border-radius:999px; background:var(--app-card); padding:12px 20px; font-size:21px; font-weight:700; }
.msearch { flex:1; border-radius:999px; background:var(--app-card); padding:12px 20px; font-size:21px; color:var(--app-muted); }
.mchip { display:inline-block; border-radius:999px; padding:7px 16px; background:var(--app-card); font-size:20px; margin-right:8px; }
.mchip.on { background:var(--app-accent); color:#000; font-weight:600; }
.mhead { display:flex; justify-content:space-between; align-items:center; margin:12px 0 0; font-size:20px; font-weight:700; color:var(--app-muted); }
.rnd { flex:none; width:58px; height:58px; border-radius:50%; background:var(--app-card); display:grid; place-items:center; font-size:28px; font-weight:700; }
.rnd.send { background:#fff; color:#000; }
.gpill { flex:1; min-width:0; background:var(--app-card); border-radius:999px; padding:9px 22px; text-align:center; font-size:21px; line-height:1.25; }
.gpill b { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.gpost { display:flex; gap:14px; margin:16px 0; font-size:23px; line-height:1.3; }
.gpost .nm { font-weight:700; font-size:20px; }
.gpost .nm span { font-weight:400; color:var(--app-muted); margin-left:8px; }
.gmine { margin:16px 0 4px auto; width:fit-content; max-width:80%; background:var(--app-line); border-radius:26px; padding:14px 22px; font-size:23px; line-height:1.3; }
.gmeta { text-align:right; font-size:17px; color:var(--app-muted); }
.gbox { position:absolute; left:24px; right:24px; bottom:16px; background:var(--app-card); border-radius:36px; padding:8px 10px; font-size:23px; }
.bubble { background:var(--app-card); border-radius:22px; padding:14px 20px; font-size:23px; margin:8px 0; max-width:82%; line-height:1.3; }
.bubble.me { background:var(--app-line); margin-left:auto; }
.bubble .nm { color:var(--app-accent); font-weight:700; font-size:20px; }
.bar { height:12px; border-radius:6px; background:var(--app-line); overflow:hidden; margin-top:8px; }
.bar i { display:block; height:100%; background:#4ADE80; }
.mini { font-size:21px; color:var(--app-muted); }
.tk .box { width:34px;height:34px;border-radius:8px;border:3px solid var(--app-edge);color:transparent;display:grid;place-items:center;font-weight:800;flex:none; }
.tk.on .box { border-color:var(--app-accent);background:var(--app-accent);color:#000; }
.lights { display:flex; flex-wrap:wrap; gap:10px 18px; margin:12px 0 6px; font-size:22px; }
.lights i { display:inline-grid; place-items:center; width:38px; height:38px; border-radius:50%; color:#fff; font-style:normal; font-weight:800; margin-right:8px; }
.sgrow { border-left:6px solid #E5484D; padding:12px 16px; margin:10px 0 0; background:var(--app-inset); border-radius:12px; font-size:23px; }
.sgrow .k { font-size:20px; }
.tag2 { display:inline-block; margin-top:6px; color:#000; font-weight:700; font-size:19px; border-radius:8px; padding:2px 12px; }
.redbox { border:2px solid #E5484D; border-radius:18px; padding:14px 18px; font-size:22px; margin-bottom:14px; }
.y { color:var(--app-accent); }
.g { color:#4ADE80; }
.r { color:#F28B82; }
</style>`);

// Real screenshots of the app, for the new-feature videos (more-*, milestones-*). Each is a PNG in
// shots/, taken from the screenshot fixtures by ../retake-feature-shots.sh, 390 points wide.
// shot(name, o) is a phone screen showing it from o.y points down; o.hl lists boxes to light up,
// [x, y, w, h, 'from:to'] in the screenshot's points, and o.tap taps, [x, y, 'when'].
// rphone(screens) is the phone around them: the app's own tab bar is in the screenshot.
const SHOT_K = 640 / 390;
const shot = (name, o = {}) => {
  const k = SHOT_K, y = o.y || 0;
  const box = ([x, y0, w, h, when]) =>
    `<div class="shl" data-hl="${when}" style="left:${x * k - 4}px;top:${(y0 - y) * k - 4}px;width:${w * k + 8}px;height:${h * k + 8}px"></div>`;
  const tap = ([x, y0, when]) => `<div class="stap" data-tap="${when}" style="left:${x * k}px;top:${(y0 - y) * k}px"></div>`;
  return `<div class="screen real" ${o.at || ''}><img src="shots/${name}.png" alt="" style="top:${-y * k}px">${(o.hl || []).map(box).join('')}${(o.tap || []).map(tap).join('')}</div>`;
};
const rphone = (screens, style = 'left:210px; top:5px;') =>
  `<div class="phone" style="${style}"><div class="sb"><span>9:41</span><span>●●● ▮</span></div>${screens}</div>`;
document.head.insertAdjacentHTML('beforeend', `<style>
.phone .screen.real { padding:0; bottom:0; }
.phone .screen.real img { position:absolute; left:0; width:640px; display:block; }
.shl { position:absolute; border-radius:18px; pointer-events:none; }
.stap { position:absolute; width:2px; height:2px; }
</style>`);
// Who the screenshots belong to, as a chip under the title: the sample people in the fixtures.
const chip = (n, r, c = '#F1C40F') =>
  `<span class="role"><span class="av" style="background:${c};color:#0F172A">${n[0]}</span>${n} <small>${r}</small></span>`;
// One scene of real screenshots: the header, the phone, and its captions.
const rscene = (name, tag, heading, who, screens, captions) =>
  ({ name, html: hdr(tag, heading, who) + body(rphone(screens), 400), captions });

// Process guides (Matt, 27 December 2026): no characters. A map of the stages along the top, the
// same four facts for every step (what happens, who does it, who can see it, what is kept), then
// the app's own screen for it. STAGES is set by each guide.
let STAGES = [];
const pmap = (now) =>
  `<div class="stepper" style="top:56px">${STAGES.map((s, i) => `<div class="st${i < now ? ' done' : i === now ? ' now' : ''}"><div class="bar"></div>${s}</div>`).join('')}</div>`;
const phead = (now, tag, heading, sub = '') =>
  `${pmap(now)}<div class="hdr" style="top:160px"><div class="tag">${tag}</div><div class="title">${heading}</div>${sub}</div>`;
const FACTS = ['What happens', 'Who does it', 'Who can see it', 'What is kept'];
// The four facts, each shown as its caption is read out: facts is [[on screen, caption] x 4].
const pfacts = (now, tag, heading, facts) => ({
  name: heading,
  html: phead(now, tag, heading) +
    `<div class="pfacts">${facts.map(([text], i) => `<div class="pfact" data-cap="${i}" data-hl="${i}:${i + 1}"><div class="tag">${FACTS[i]}</div><div>${text}</div></div>`).join('')}</div>`,
  captions: facts.map(([, caption]) => caption),
});
// The same step on the app's real screens, with who can see it kept in view.
const papp = (now, tag, heading, sees, screens, captions) => ({
  name: `${heading}: in the app`,
  beside: true,
  html: phead(now, tag, heading, `<div class="psees"><b>Who can see it</b> ${sees}</div>`) + body(rphone(screens), 420),
  captions,
});
// A tablet on its side: a real screenshot 860 points wide.
// Each y is how far down the screen to start, in its own points, from caption n: [[y, n], ...].
// ptablet stands taller in the upright video, where there's room: views is [[y wide, y upright, highlight upright], ...],
// one for each caption, and the highlight is [x, y, w, h] in the screen's points. A fourth names another screen to show from then on.
const TAB_K = 948 / 860;
const WIDE = typeof location !== 'undefined' && /wide=1/.test(location.href);
const rtablet = (name, h = 583, top = 330, ys = [[0, 0]]) =>
  `<div class="rtablet" style="top:${top}px;height:${h}px">${ys.map(([y, n, other], i) => `<img src="shots/${other || name}.png" alt="" style="top:${-y * TAB_K}px"${i ? ` data-cap="${n}" data-move="none"` : ''}>`).join('')}</div>`;
const ptablet = (name, views) => {
  const ys = views.map(([wide, tall, , other], n) => [WIDE ? wide : tall, n, other || name]).filter(([y, , on], n, all) => n === 0 || y !== all[n - 1][0] || on !== all[n - 1][2]);
  const marks = WIDE ? '' : views.map(([, tall, [x, y, w, h]], n) =>
    `<div class="shl" style="left:${x * TAB_K}px;top:${(y - tall) * TAB_K}px;width:${w * TAB_K}px;height:${h * TAB_K}px" data-hl="${n}:${n + 1}"></div>`).join('');
  return rtablet(name, WIDE ? 583 : 1110, 420, ys).replace(/<\/div>$/, marks + '</div>').replace('rtablet', 'rtablet alone');
};
// Numbered lines, each with its caption.
// `side`: beside a tablet when the video is widescreen.
const plines = (lines, top, side = false) =>
  `<div class="plines${side ? ' side' : ''}" style="top:${top}px">${lines.map(([text, cap], i) => `<div class="pline" data-cap="${cap}"><b>${i + 1}</b><span>${text}</span></div>`).join('')}</div>`;
document.head.insertAdjacentHTML('beforeend', `<style>
.pfacts { position:absolute; left:60px; right:60px; top:400px; display:flex; flex-direction:column; gap:26px; }
.pfact { background:var(--soft); border-radius:24px; padding:28px 36px 32px; font-size:38px; line-height:1.34; border-left:10px solid var(--blue); }
.pfact .tag { margin-bottom:10px; }
.psees { font-size:28px; color:var(--muted); margin-top:16px; }
.psees b { color:#fff; margin-right:8px; }
.rtablet { position:absolute; left:50px; width:980px; border-radius:34px; border:16px solid #05080F; box-shadow:0 0 0 3px #475569, 0 30px 80px rgba(0,0,0,.55); overflow:hidden; background:var(--app-bg); }
.rtablet img { position:absolute; left:0; width:100%; display:block; }
.plines { position:absolute; left:60px; right:60px; display:flex; flex-direction:column; gap:20px; }
.pline { display:flex; gap:28px; align-items:center; background:var(--soft); border-radius:22px; padding:24px 32px; font-size:36px; line-height:1.3; }
/* Widescreen, 1920x1080, for YouTube: the same scenes, laid out side by side. */
html.wide, .wide body, .wide #stage { width:1920px; height:1080px; }
.wide #bg .stripe { width:2400px; margin-top:-560px; }
.wide #cap { left:60px; right:60px; top:890px; height:150px; }
.wide #capbox { min-height:120px; padding:20px 42px; }
.wide #captext { font-size:38px; }
.wide #cap.beside { left:60px; right:auto; width:1080px; top:430px; height:420px; }
.wide #cap.beside #capbox { min-height:260px; padding:40px 52px; }
.wide #cap.beside #captext { font-size:50px; text-align:left; }
.wide .stepper { top:36px !important; }
.wide .stepper .st { font-size:24px; }
.wide .hdr { top:126px !important; }
.wide .title { margin-top:6px; font-size:56px; }
.wide .center { top:450px !important; width:1500px !important; }
.wide .center img { width:460px !important; }
.wide .pfacts { top:270px; display:grid; grid-template-columns:1fr 1fr; gap:26px; }
.wide .pfact { font-size:36px; min-height:262px; }
.wide .body { top:75px !important; }
.wide .body:not(:has(.phone)) img { display:none !important; }
/* The recap's last line is its caption too, and there's no room for both. */
.wide .body:not(:has(.phone)) [data-cap="1"] { display:none !important; }
.wide .body:has(.phone) { top:0 !important; height:1080px; }
.wide .phone { left:1290px !important; top:118px !important; transform-origin:0 0; transform:scale(.85); }
.wide .rtablet { top:250px !important; left:60px; }
.wide .rtablet.alone { left:660px; transform-origin:0 0; transform:scale(1.22); }
.wide #cap.narrow { width:540px; }
.wide #cap.narrow #captext { font-size:42px; }
.wide .plines { top:270px !important; display:grid; grid-template-columns:1fr 1fr; gap:22px 26px; align-items:stretch; }
.wide .plines.side { left:1090px; grid-template-columns:1fr; }
.pline b { flex:none; width:58px; height:58px; border-radius:50%; background:var(--blue); display:grid; place-items:center; font-size:30px; }
</style>`);
