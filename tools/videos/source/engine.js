// Timeline engine: every frame is a pure function of t (seconds), so frames
// can be rendered in any order and in parallel.
(function () {
  const LEAD = 0.8, TAIL = 1.0, FADE = 0.45;
  const words = (s) => s.replace(/\*\*/g, '').trim().split(/\s+/).length;
  const capDur = (s) => Math.max(2.8, words(s) / 2.9 + 0.8);

  const host = document.getElementById('scenes');
  const timeline = [];
  let t0 = 0;
  SCENES.forEach((sc, i) => {
    const el = document.createElement('section');
    el.className = 'scene';
    el.innerHTML = sc.html;
    host.appendChild(el);
    const starts = [];
    let c = (sc.lead ?? LEAD);
    sc.captions.forEach((txt) => {
      starts.push(c);
      // Voiceover: a caption stays up until its line has been spoken.
      const base = capDur(txt) + (sc.extra ?? 0);
      const vo = window.VO_DUR ? window.VO_DUR[timeline.length] : 0;
      const d = vo && vo + 0.3 > base ? vo + 0.45 : base;
      timeline.push({ start: t0 + c, end: t0 + c + d, text: txt });
      c += d;
    });
    starts.push(c);
    const dur = c + (sc.tail ?? TAIL);
    sc._el = el; sc._t0 = t0; sc._dur = dur; sc._starts = starts;
    t0 += dur;
  });
  const TOTAL = t0;

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => { x = clamp(x); return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
  // "N" or "N+d" or "N-d": caption N's start plus d seconds.
  const at = (sc, v) => {
    const m = String(v).match(/^(\d+)([+-][\d.]+)?$/);
    return sc._starts[+m[1]] + (m[2] ? parseFloat(m[2]) : 0);
  };

  const cap = document.getElementById('captext');
  const capbox = document.getElementById('capbox');
  const tap = document.getElementById('tap');
  const prog = document.getElementById('prog');

  function seek(t) {
    let sc = SCENES.find((s) => t >= s._t0 && t < s._t0 + s._dur) || SCENES[SCENES.length - 1];
    SCENES.forEach((s) => { s._el.style.display = s === sc ? 'block' : 'none'; });
    const lt = t - sc._t0;
    const sOp = Math.min(ease(lt / FADE), ease((sc._dur - lt) / FADE));
    sc._el.style.opacity = sc === SCENES[0] && lt < FADE ? 1 : sOp;
    const els = sc._el.querySelectorAll('[data-cap],[data-hide],[data-on],[data-type],[data-hl],[data-tap]');
    let tapShown = false;
    els.forEach((el) => {
      const d = el.dataset;
      if (d.cap !== undefined || d.hide !== undefined) {
        const a = d.cap !== undefined ? at(sc, d.cap) : -1;
        let p = ease((lt - a) / 0.5);
        if (d.hide !== undefined) p *= 1 - ease((lt - at(sc, d.hide)) / 0.4);
        if (el.classList.contains('screen')) {
          el.style.opacity = 1;
          el.style.transform = `translateX(${(1 - p) * 660}px)`;
          el.style.visibility = p < 0.01 ? 'hidden' : 'visible';
          return;
        }
        el.style.opacity = p;
        const move = d.move ?? 'up';
        const off = (1 - p) * 30;
        const base = el.dataset.base || '';
        el.style.transform = base + (move === 'none' ? '' : move === 'left' ? ` translateX(${off * 2}px)` : ` translateY(${off}px)`);
        el.style.visibility = p < 0.01 ? 'hidden' : 'visible';
      }
      if (d.on !== undefined) el.classList.toggle(d.onClass || 'on', lt >= at(sc, d.on) && (d.off === undefined || lt < at(sc, d.off)));
      if (d.type !== undefined) {
        if (d.full === undefined) d.full = el.textContent;
        const a = at(sc, d.type);
        const n = Math.round(clamp((lt - a) / Math.max(0.8, d.full.length * 0.045)) * d.full.length);
        el.textContent = d.full.slice(0, n) + (n > 0 && n < d.full.length ? '|' : '');
      }
      if (d.hl !== undefined) {
        const [a, b] = d.hl.split(':');
        const s = at(sc, a), e = b !== undefined ? at(sc, b) : s + 3.0;
        el.classList.toggle('hl', lt >= s && lt < e);
      }
      if (d.tap !== undefined) {
        const a = at(sc, d.tap);
        const k = (lt - a) / 0.9;
        if (k >= 0 && k <= 1 && !tapShown) {
          const r = el.getBoundingClientRect();
          tap.style.left = (r.left + r.width / 2) + 'px';
          tap.style.top = (r.top + r.height / 2) + 'px';
          tap.style.opacity = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
          tap.style.transform = `translate(-50%,-50%) scale(${0.6 + k * 0.9})`;
          tapShown = true;
        }
        el.style.filter = k >= 0 && k < 0.35 ? 'brightness(0.8)' : '';
      }
    });
    if (!tapShown) tap.style.opacity = 0;
    // A screen fully faded in hides the ones under it.
    sc._el.querySelectorAll('.phone').forEach((ph) => {
      const ss = [...ph.querySelectorAll(':scope > .screen')];
      let covered = false;
      for (let i = ss.length - 1; i >= 0; i--) {
        if (covered) ss[i].style.visibility = 'hidden';
        else if (ss[i].style.visibility !== 'hidden') {
          if (!ss[i].style.transform || /translateX\(0px\)/.test(ss[i].style.transform)) covered = true;
        }
      }
    });
    // In a widescreen video, a scene on the app's screens has its caption beside the phone.
    document.getElementById('cap').className = sc.beside ? `beside ${sc.beside}` : '';
    // Caption
    const c = timeline.find((x) => t >= x.start && t < x.end);
    if (c) {
      const html = c.text.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      if (cap.innerHTML !== html) cap.innerHTML = html;
      const o = Math.min(clamp((t - c.start) / 0.25), clamp((c.end - t) / 0.2));
      cap.style.opacity = o;
      capbox.style.opacity = 1;
    } else {
      cap.style.opacity = 0;
      const near = timeline.some((x) => Math.abs(t - x.start) < 1.2 || Math.abs(t - x.end) < 1.2);
      capbox.style.opacity = near ? 1 : 0;
    }
    prog.style.width = (t / TOTAL * document.getElementById('stage').offsetWidth) + 'px';
  }

  window.TOTAL = TOTAL;
  window.TIMELINE = timeline;
  window.seek = seek;
  window.CHAPTERS = SCENES.map((s) => ({ t: s._t0, title: s.name }));
  seek(Number(new URLSearchParams(location.search).get('t') || 0));
})();
