(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';

  /* animated marks: swap <use> for a real path so stroke-draw (pathLength) works */
  const d = $('#markPath').getAttribute('d');
  $$('path[data-mark]').forEach(p => { p.setAttribute('d', d); p.setAttribute('fill-rule', 'evenodd'); });
  $$('use.draw, use.c-form').forEach(u => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d); p.setAttribute('fill-rule', 'evenodd');
    p.setAttribute('pathLength', '1'); p.setAttribute('class', u.getAttribute('class'));
    u.replaceWith(p);
  });

  /* construction grid (8 x 8) */
  const grid = $('#cGrid');
  for (let i = 0, k = 0; i <= 8; i++) {
    const x = (607 / 8) * i, y = (602 / 8) * i;
    [[x, -30, x, 632], [-30, y, 637, y]].forEach(([x1, y1, x2, y2]) => {
      const l = document.createElementNS(NS, 'line');
      Object.entries({ x1, y1, x2, y2 }).forEach(([a, v]) => l.setAttribute(a, v));
      l.style.setProperty('--i', k++);
      grid.appendChild(l);
    });
  }

  /* intro (once per session) */
  const intro = $('#intro');
  let seen = false;
  try { seen = sessionStorage.getItem('btlf-intro') === '1'; sessionStorage.setItem('btlf-intro', '1'); } catch (e) {}
  if (reduce || seen) { intro.remove(); document.body.classList.add('ready'); }
  else setTimeout(() => { intro.classList.add('done'); document.body.classList.add('ready'); setTimeout(() => intro.remove(), 1200); }, 2100);

  /* mobile menu */
  const menuBtn = $('#menuBtn'), mnav = $('#mnav');
  const setMenu = open => { mnav.classList.toggle('open', open); menuBtn.classList.toggle('open', open); menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기'); };
  menuBtn.addEventListener('click', () => setMenu(!mnav.classList.contains('open')));
  $$('#mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* reveal */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .grid9').forEach(el => io.observe(el));
  $$('.grid9 img').forEach((img, i) => img.style.transitionDelay = (i * 70) + 'ms');

  /* count up */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now();
    const tick = t => {
      const p = Math.min(1, (t - t0) / 1300);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    if (!reduce) requestAnimationFrame(tick);
    cio.unobserve(el);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* symbol motion (draft E): draw -> charge -> strike (TOUGH) -> thrust (FREE) */
  const symLines = $$('.sym-line span');
  if (!reduce) symLines.forEach(s => s.style.opacity = 0);
  const runSymbol = el => {
    const q = s => $(s, el), qa = s => $$(s, el);
    [...el.getAnimations({ subtree: true }), ...symLines.flatMap(s => s.getAnimations())].forEach(a => a.cancel());
    if (reduce) { q('.e-line').style.strokeDashoffset = 0; q('.e-fill').style.clipPath = 'none'; return; }
    const T = 3400, inE = 'cubic-bezier(.6,0,1,.4)', outE = 'cubic-bezier(.1,.9,.2,1)';
    const A = (e, kf, dur, delay, easing = 'linear') => e.animate(kf, { duration: dur, delay, easing, fill: 'both' });
    const tl = (e, fr) => e.animate(fr.map(([t, p, ez]) => ({ ...p, offset: t / T, easing: ez || 'linear' })), { duration: T, fill: 'both' });
    const shake = (e, delay, dur, amp) => { const k = []; for (let i = 0; i <= 10; i++) { const a = amp * (1 - i / 10); k.push({ transform: i === 10 ? 'none' : `translate(${(Math.random() * 2 - 1) * a}px,${(Math.random() * 2 - 1) * a}px) rotate(${(Math.random() * 2 - 1) * a * .04}deg)` }); } e.animate(k, { duration: dur, delay }); };
    /* 1. draw  2. charge (fill wipes left -> right) */
    A(q('.e-line'), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 780, 60, 'cubic-bezier(.65,0,.35,1)');
    A(q('.e-fill'), [{ clipPath: 'inset(-5% 105% -5% -5%)' }, { clipPath: 'inset(-5% -5% -5% -5%)' }], 240, 840, 'cubic-bezier(.7,0,.3,1)');
    /* 3. strike  4. thrust */
    tl(q('.e-sym'), [
      [0, { transform: 'none' }], [1080, { transform: 'scale(1)' }, 'cubic-bezier(.2,.9,.3,1.6)'],
      [1260, { transform: 'scale(1.2)' }, 'ease-in-out'], [1460, { transform: 'scale(.96)' }, 'ease-in-out'], [1600, { transform: 'scale(1)' }],
      [1900, { transform: 'scale(1)' }, inE], [2060, { transform: 'translateX(-10%) scale(.88,1.07)' }, outE],
      [2300, { transform: 'translateX(28%) scale(1.12,.92)' }, 'cubic-bezier(.4,0,.2,1)'], [2700, { transform: 'translateX(0) scale(1)' }], [T, { transform: 'none' }],
    ]);
    A(q('.e-flash'), [{ opacity: 0 }, { opacity: .85, offset: .12 }, { opacity: 0 }], 360, 1080);
    shake(q('.e-cam'), 1080, 420, 16);
    qa('.e-ring').forEach((r, i) => A(r, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: .9, transform: 'scale(.9)', offset: .01 }, { opacity: 0, transform: 'scale(3.2)' }], 700, 1080 + i * 120, outE));
    qa('.e-echo').forEach((e, i) => A(e, [{ opacity: 0, transform: 'translateX(24%)' }, { opacity: .7, transform: 'translateX(24%)', offset: .01 }, { opacity: 0, transform: `translateX(${90 + i * 60}%) scale(${1.04 + i * .06})` }], 600, 2120 + i * 60, outE));
    qa('.e-bar').forEach((b, i) => A(b, [{ opacity: 1, transform: 'translateX(-110%)' }, { opacity: 0, transform: 'translateX(300%)' }], 460, 2080 + i * 28, outE));
    if (symLines[0]) A(symLines[0], [{ opacity: 0, transform: 'translateY(40%)' }, { opacity: 1, transform: 'none' }], 320, 1100, outE);
    if (symLines[1]) A(symLines[1], [{ opacity: 0, transform: 'translateX(-24px) skewX(-12deg)' }, { opacity: 1, transform: 'none' }], 420, 2180, outE);
  };

  /* motion stages: play once on view, replay on button */
  const steps = $$('#consSteps li');
  const stepAt = [0, 1.0, 1.8, 2.9, 4.1];
  let timers = [];
  const players = {
    logoStage: runSymbol,
    consStage: el => {
      timers.forEach(clearTimeout); timers = [];
      el.classList.remove('play', 'done'); steps.forEach(s => s.classList.remove('on'));
      void el.offsetWidth; el.classList.add('play');
      stepAt.forEach((t, i) => timers.push(setTimeout(() => steps[i].classList.add('on'), t * 1000)));
      timers.push(setTimeout(() => el.classList.add('done'), 6200));
    },
    lockStage: el => { el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); }
  };
  Object.entries(players).forEach(([id, fn]) => {
    const el = document.getElementById(id);
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { fn(el); o.disconnect(); } }), { threshold: .2 }).observe(el);
  });
  $$('[data-replay]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.replay; players[id](document.getElementById(id)); }));

  /* color chips: copy hex */
  const toast = $('#toast');
  $$('.chip').forEach(c => c.addEventListener('click', async () => {
    const hex = c.dataset.hex;
    try { await navigator.clipboard.writeText(hex); toast.textContent = hex + ' copied'; }
    catch (e) { toast.textContent = hex; }
    toast.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => toast.classList.remove('show'), 1400);
  }));

  /* scroll-driven effects */
  const nav = $('#nav'), prog = $('#progress');
  const heroImg = $('.hero-media img');
  const parallax = $$('.sp-img img, .camp-img img');
  const hs = $('#hscroll'), track = $('#hsTrack');
  const sections = $$('main section[id]');
  const links = $$('.nav-links a');
  let hsDist = 0, lastY = scrollY;
  const wide = () => innerWidth > 640;
  const sizeHS = () => {
    if (!wide()) { hs.style.height = ''; track.style.transform = ''; return; }
    hsDist = Math.max(0, track.scrollWidth - innerWidth);
    hs.style.height = (hsDist + innerHeight) + 'px';
  };

  const onScroll = () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    nav.classList.toggle('solid', y > 40);
    /* scrolling down hides the menu (logo stays); scrolling up brings it back */
    const dy = y - lastY;
    if (y < 120 || innerWidth <= 1024) { nav.classList.remove('hide'); lastY = y; }
    else if (Math.abs(dy) > 8) { nav.classList.toggle('hide', dy > 0); lastY = y; }
    if (!reduce) {
      if (y < innerHeight * 1.2) heroImg.style.transform = `translateY(${y * -0.12}px) scale(${1 + y * 0.00012})`;
      parallax.forEach(img => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) {
          const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
          img.style.transform = `translateY(${-7 + p * 9}%)`;
        }
      });
    }
    if (wide()) {
      const r = hs.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, hs.offsetHeight - innerHeight)));
      track.style.transform = `translateX(${-p * hsDist}px)`;
    }
    let cur = '';
    sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = s.id; });
    if (['lockup', 'color'].includes(cur)) cur = 'identity';
    links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur));
  };

  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); } }, { passive: true });
  addEventListener('resize', () => { sizeHS(); onScroll(); });
  addEventListener('load', () => { sizeHS(); onScroll(); });
  sizeHS(); onScroll();
})();

/* web & mobile mockups: slide through once as a demo when they come into view,
   then hand control to the visitor (mouse wheel / trackpad / touch / keys) */
(() => {
  const views = [...document.querySelectorAll('.demo-scroll')];
  if (!views.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const tween = (el, to, ms, state) => new Promise(done => {
    const from = el.scrollTop, t0 = performance.now();
    const step = now => {
      if (state.stopped) return done();
      const p = Math.min(1, (now - t0) / ms);
      el.scrollTop = from + (to - from) * ease(p);
      p < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  });

  const live = (el, state) => {
    state.stopped = true;
    el.closest('.lt-wrap')?.classList.add('is-live');
  };

  const demo = async (el, delay) => {
    const state = { stopped: false };
    const stop = () => {
      state.stopped = true;
      el.closest('.lt-wrap')?.classList.add('is-live', 'is-touched');
    };
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(ev =>
      el.addEventListener(ev, stop, { passive: true, once: true }));
    if (reduce) return live(el, state);
    await wait(delay);
    const max = el.scrollHeight - el.clientHeight;
    if (state.stopped || max <= 0) return live(el, state);
    const down = Math.min(5200, Math.max(1400, max * 3));   // longer pages slide longer
    await tween(el, max, down, state);
    if (!state.stopped) await wait(700);
    if (!state.stopped) await tween(el, 0, Math.min(1800, down * .45), state);
    live(el, state);
  };

  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const img = e.target.querySelector('img');
    const delay = 400 + views.indexOf(e.target) * 250;
    const run = () => demo(e.target, delay);
    img && !img.complete ? img.addEventListener('load', run, { once: true }) : run();
  }), { threshold: .45 });
  views.forEach(v => io.observe(v));
})();

/* instagram mockup: profile tabs + reels play while visible */
(() => {
  const tabs = document.querySelectorAll('.ig-tabs button[data-tab]');
  const panels = document.querySelectorAll('.ig-panels [data-panel]');
  const sync = () => {
    document.querySelectorAll('.share video').forEach(v => {
      const on = v.dataset.inview === '1' && !v.closest('[hidden]');
      if (on) { v.play().catch(() => {}); } else { v.pause(); }
    });
  };
  tabs.forEach(t => t.addEventListener('click', () => {
    if (t.disabled) return;
    tabs.forEach(b => { b.classList.toggle('on', b === t); b.setAttribute('aria-selected', b === t); });
    panels.forEach(p => { p.hidden = p.dataset.panel !== t.dataset.tab; });
    sync();
  }));
  const io = new IntersectionObserver(es => {
    es.forEach(e => { e.target.dataset.inview = e.isIntersecting ? '1' : '0'; });
    sync();
  }, { threshold: .25 });
  document.querySelectorAll('.share video').forEach(v => io.observe(v));
})();

/* instagram: three feed posts shown as light cards (dark header + 4:5 photo) */
(() => {
  const wrap = document.getElementById('igPosts');
  if (!wrap) return;
  const ver = '<svg class="v" viewBox="0 0 40 40"><path d="M19.998 3.094 14.638 0l-2.972 5.15H5.432v6.354L0 14.64 3.094 20 0 25.359l5.432 3.137v5.905h5.975L14.638 40l5.36-3.094L25.358 40l3.232-5.6h6.162v-6.01L40 25.359 36.905 20 40 14.641l-5.248-3.03v-6.46h-6.419L25.358 0l-5.36 3.094Zm7.415 11.225 2.254 2.287-11.43 11.5-6.835-6.93 2.244-2.258 4.587 4.581 9.18-9.18Z"/></svg>';
  const feed = [...document.querySelectorAll('[data-panel="grid"] img')];
  [0, 4, 5].forEach(i => {
    const img = feed[i]; if (!img) return;
    const a = document.createElement('article');
    a.className = 'ig-card';
    a.innerHTML = `<header><span class="ava"><img src="assets/img/ig/gshock-wordmark.png" alt=""></span>gshock_casio_official ${ver}</header>`
      + `<img src="${img.getAttribute('src')}" alt="${img.alt}" loading="lazy">`;
    wrap.appendChild(a);
  });
})();

/* reels: story-style progress bar follows the video */
document.querySelectorAll('.rl-media video').forEach(v => {
  const bar = v.parentElement.querySelector('.rl-prog i');
  v.addEventListener('timeupdate', () => { if (v.duration) bar.style.width = (v.currentTime / v.duration * 100) + '%'; });
});

/* moodboard: drifts on its own; grab and fling it, it glides with inertia */
(() => {
  const strip = document.querySelector('.mood-strip'), track = document.getElementById('moodTrack');
  if (!strip || !track) return;
  [...track.children].forEach(img => { const c = img.cloneNode(); c.alt = ''; c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
  track.querySelectorAll('img').forEach(i => { i.draggable = false; });
  const auto = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : -0.45; // px per frame (60fps)
  let x = 0, v = auto, dragging = false, lastX = 0, lastT = 0, visible = true, prev = performance.now();
  const half = () => track.scrollWidth / 2;
  const wrap = () => { const h = half(); if (h) { x %= h; if (x > 0) x -= h; } };
  const frame = now => {
    const dt = Math.min((now - prev) / 16.67, 3); prev = now;
    if (!dragging && visible) {
      v += (auto - v) * 0.04 * dt;          // fling slowly settles back to the drift speed
      x += v * dt; wrap();
    }
    track.style.transform = `translate3d(${x}px,0,0)`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(strip);
  strip.addEventListener('pointerdown', e => {
    dragging = true; lastX = e.clientX; lastT = performance.now(); v = 0;
    strip.setPointerCapture(e.pointerId); strip.classList.add('grabbing');
  });
  strip.addEventListener('pointermove', e => {
    if (!dragging) return;
    const now = performance.now(), dx = e.clientX - lastX;
    x += dx; wrap();
    v = dx / Math.max((now - lastT) / 16.67, 1) * 0.9 + v * 0.1;
    lastX = e.clientX; lastT = now;
  });
  const end = () => { if (!dragging) return; dragging = false; strip.classList.remove('grabbing'); if (performance.now() - lastT > 80) v = 0; };
  strip.addEventListener('pointerup', end);
  strip.addEventListener('pointercancel', end);
})();
