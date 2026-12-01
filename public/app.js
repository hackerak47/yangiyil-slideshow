/* ═══════════════ 🎄 Yangi Yil Slayd-shou — ekran mantiqi ═══════════════ */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const BOOT = Date.now();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const params = new URLSearchParams(location.search);
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ══════════════════ 0. Tezlik: avtomatik yengil rejim ══════════════════ */
  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
    del(k) { try { localStorage.removeItem(k); } catch (_) {} },
  };
  const PERF = (() => {
    const ua = navigator.userAgent || '';
    const tvUA = /SmartTV|SMART-TV|Tizen|Web0S|WebOS|NetCast|HbbTV|BRAVIA|Android TV|AFT[A-Z]|CrKey|VIDAA|Hisense|Philips|Roku|Opera TV|TV Safari/i.test(ua);
    const weakHW = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2);
    let lite;
    if (params.has('lite')) lite = true;
    else if (params.has('full')) lite = false;
    else lite = LS.get('ny_lite') === '1' || tvUA || !!weakHW;
    const api = {
      lite, forced: params.has('lite') || params.has('full'), tvUA,
      maxSide() {
        const scr = Math.max(screen.width || 1920, screen.height || 1080) * Math.min(window.devicePixelRatio || 1, 2);
        return api.lite ? Math.min(1920, Math.max(1280, scr)) : Math.min(2560, Math.max(1920, scr));
      },
      k: () => (api.lite ? 0.45 : 1),       // effektlar miqdori
    };
    if (lite) document.documentElement.classList.add('lite');
    return api;
  })();

  const S = {
    photos: [], music: [], greetings: [], bot: null,
    settings: { slideSeconds: 9, title: 'Happy New Year', subtitle: 'Yangi yil muborak!' },
    loaded: false,
  };

  function unitPx() {
    return innerWidth < innerHeight ? innerWidth * 0.0056 : innerHeight * 0.01;
  }

  /* ══════════════════ 1. Osmon: yulduzlar + qor ══════════════════ */
  const Sky = (() => {
    const cv = $('sky'), ctx = cv.getContext('2d');
    let W, H, stars = [], flakes = [], shooting = null, density = PERF.lite ? 0.45 : 1, last = performance.now(), slowFrames = 0;
    function resize() {
      W = cv.width = innerWidth; H = cv.height = innerHeight;
      const area = W * H;
      stars = Array.from({ length: Math.round(area / (PERF.lite ? 22000 : 11000)) }, () => ({
        x: Math.random() * W, y: Math.random() * H * 0.85, r: Math.random() < 0.08 ? rand(1.4, 2.2) : rand(0.4, 1.2),
        p: Math.random() * Math.PI * 2, s: rand(0.6, 2.2),
      }));
      makeFlakes();
    }
    function makeFlakes() {
      const n = Math.round((W * H / 8500) * density);
      flakes = Array.from({ length: n }, () => newFlake(true));
    }
    function newFlake(anywhere) {
      const z = Math.random();             // chuqurlik: 0 = uzoq, 1 = yaqin
      return {
        x: Math.random() * W, y: anywhere ? Math.random() * H : -10,
        r: 0.8 + z * z * 3.6, vy: 0.35 + z * 1.4, ph: Math.random() * 6.28, sw: rand(0.4, 1.4), a: 0.35 + z * 0.6,
      };
    }
    function frame(now) {
      const dt = Math.min(50, now - last); last = now;
      // zaif televizorlar uchun avtomatik yengillashtirish
      if (dt > 34) { if (++slowFrames > 90 && density > 0.35) { density *= 0.6; makeFlakes(); slowFrames = 0; } } else slowFrames = Math.max(0, slowFrames - 1);
      const k = dt / 16.7, t = now / 1000;
      ctx.clearRect(0, 0, W, H);
      for (const s of stars) {
        const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.s + s.p));
        ctx.globalAlpha = a;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
        if (s.r > 1.4) { ctx.globalAlpha = a * 0.25; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 3.5, 0, 6.283); ctx.fill(); }
      }
      // uchar yulduz
      if (!shooting && Math.random() < 0.0016 * k) shooting = { x: rand(W * 0.1, W * 0.7), y: rand(0, H * 0.3), vx: rand(9, 14), vy: rand(3, 5), life: 1 };
      if (shooting) {
        const s = shooting, g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 10, s.y - s.vy * 10);
        g.addColorStop(0, 'rgba(255,255,255,' + s.life + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 10, s.y - s.vy * 10); ctx.stroke();
        s.x += s.vx * k; s.y += s.vy * k; s.life -= 0.012 * k;
        if (s.life <= 0) shooting = null;
      }
      ctx.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.vy * k; f.ph += 0.01 * k * f.sw; f.x += Math.sin(f.ph) * 0.5 * f.sw * k;
        if (f.y > H + 10) Object.assign(f, newFlake(false));
        if (f.x > W + 10) f.x = -10; else if (f.x < -10) f.x = W + 10;
        ctx.globalAlpha = f.a;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    addEventListener('resize', resize);
    resize(); requestAnimationFrame(frame);
    return {
      setDensity(d) { density = d; resize(); },
      reset() { shooting = null; resize(); },
    };
  })();

  /* ══════════════════ 2. Girlyanda ══════════════════ */
  function buildGarland() {
    const svg = $('garland');
    const W = svg.clientWidth || innerWidth, H = svg.clientHeight || 80;
    const NS = 'http://www.w3.org/2000/svg';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = '';
    const colors = ['#ff3048', '#ffd23f', '#2df07a', '#38b6ff', '#ff5fd2', '#ff8a2b'];
    const seg = Math.max(3, Math.round(W / 300));
    const sag = H * 0.42, perSeg = W / seg > 260 ? 7 : 5;
    const bulbR = Math.max(4, H * 0.085);
    let n = 0;
    const defs = document.createElementNS(NS, 'defs');
    colors.forEach((c, i) => {
      const g = document.createElementNS(NS, 'radialGradient');
      g.setAttribute('id', 'bg' + i);
      g.innerHTML = `<stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".9"/>`;
      defs.appendChild(g);
      const gl = document.createElementNS(NS, 'radialGradient');
      gl.setAttribute('id', 'gl' + i);
      gl.innerHTML = `<stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>`;
      defs.appendChild(gl);
    });
    svg.appendChild(defs);
    for (let i = 0; i < seg; i++) {
      const x0 = (i * W) / seg, x1 = ((i + 1) * W) / seg, y0 = 3, cx = (x0 + x1) / 2, cy = y0 + sag * 2;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${x0},${y0} Q${cx},${cy} ${x1},${y0}`);
      p.setAttribute('class', 'wire');
      svg.appendChild(p);
      for (let j = 0; j < perSeg; j++) {
        const t = (j + 0.5) / perSeg, u = 1 - t;
        const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
        const y = u * u * y0 + 2 * u * t * cy + t * t * y0;
        const dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y0 - cy);
        const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
        const ci = n % colors.length;
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'g-' + 'abc'[n % 3]);
        g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(ang * 0.6).toFixed(1)})`);
        g.innerHTML =
          `<circle class="bulb-glow" cx="0" cy="${bulbR * 1.9}" r="${bulbR * 3.2}" fill="url(#gl${ci})"/>` +
          `<rect x="${-bulbR * 0.45}" y="0" width="${bulbR * 0.9}" height="${bulbR * 0.8}" rx="1" fill="#2c3b33"/>` +
          `<ellipse class="bulb" cx="0" cy="${bulbR * 1.9}" rx="${bulbR * 0.75}" ry="${bulbR * 1.2}" fill="url(#bg${ci})"/>`;
        svg.appendChild(g);
        n++;
      }
    }
  }

  /* ══════════════════ 3. Sarlavha ══════════════════ */
  const subtitles = ['Yangi yil muborak!', 'С Новым годом!', "Baxt · Sog'lik · Omad", 'Merry Christmas & Happy New Year'];
  let subIdx = 0;
  function rotateSubtitle() {
    const el = $('subtitle');
    el.classList.add('swap');
    setTimeout(() => {
      subIdx = (subIdx + 1) % subtitles.length;
      el.textContent = subIdx === 0 ? (S.settings.subtitle || subtitles[0]) : subtitles[subIdx];
      el.classList.remove('swap');
    }, 800);
  }
  setInterval(rotateSubtitle, 11000);

  /* ══════════════════ 4. Salyut va konfetti ══════════════════ */
  const FX = (() => {
    const cv = $('fx'), ctx = cv.getContext('2d');
    const cv2 = document.createElement('canvas'); cv2.id = 'confetti'; document.body.appendChild(cv2);
    const ctx2 = cv2.getContext('2d');
    let W, H, parts = [], rockets = [], showUntil = 0, running = false, nextLaunch = 0;
    const palette = ['#ffd76a', '#ff4d6d', '#5ad1ff', '#7dff9a', '#ff8af0', '#ffffff', '#ffb347', '#b18cff'];
    function resize() { W = cv.width = cv2.width = innerWidth; H = cv.height = cv2.height = innerHeight; }
    addEventListener('resize', resize); resize();
    function burst(x, y, color, count) {
      count = count || Math.round(rand(70, 110) * PERF.k());
      const c2 = pick(palette), type = Math.random();
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
        const sp = type < 0.3 ? rand(3.5, 4.2) : rand(1, 5.2);   // ba'zan aniq halqa
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: rand(0.008, 0.016), c: Math.random() < 0.25 ? c2 : color, s: rand(1.4, 2.6), tw: Math.random() < 0.3 });
      }
      parts.push({ flash: true, x, y, life: 1, decay: 0.08, c: color });
    }
    function launch() {
      const x = rand(W * 0.12, W * 0.88);
      rockets.push({ x, y: H + 10, vx: rand(-1, 1), vy: -rand(H * 0.0105, H * 0.0145), ty: rand(H * 0.12, H * 0.45), c: pick(palette) });
    }
    function confetti(n) {
      for (let i = 0; i < Math.round((n || 160) * PERF.k()); i++) {
        parts.push({ conf: true, x: rand(0, W), y: rand(-H * 0.4, -10), vx: rand(-1.2, 1.2), vy: rand(2, 4.5), rot: rand(0, 6.28), vr: rand(-0.2, 0.2), w: rand(6, 12), h: rand(10, 18), c: pick(palette), life: 1, decay: 0.0035 });
      }
      start();
    }
    function show(ms) { showUntil = Math.max(showUntil, performance.now() + ms); start(); }
    function start() { if (!running) { running = true; requestAnimationFrame(loop); } }
    let lastT = performance.now();
    function loop(now) {
      const k = Math.min(3, (now - lastT) / 16.7); lastT = now;
      if (now < showUntil && now > nextLaunch) { launch(); if (!PERF.lite && Math.random() < 0.35) launch(); nextLaunch = now + (PERF.lite ? rand(600, 1400) : rand(250, 900)); }
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx2.clearRect(0, 0, W, H);
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx * k; r.y += r.vy * k; r.vy += 0.06 * k;
        ctx.fillStyle = r.c; ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(r.x, r.y, 2.4, 0, 6.283); ctx.fill();
        ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(r.x - r.vx * 2, r.y - r.vy * 2, 1.6, 0, 6.283); ctx.fill();
        if (r.y <= r.ty || r.vy >= 0) { burst(r.x, r.y, r.c); rockets.splice(i, 1); }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life -= p.decay * k;
        if (p.life <= 0 || p.y > H + 40) { parts.splice(i, 1); continue; }
        if (p.flash) {
          ctx.globalAlpha = p.life * 0.6; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 120);
          g.addColorStop(0, p.c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g;
          ctx.fillRect(p.x - 120, p.y - 120, 240, 240); continue;
        }
        if (p.conf) {
          p.x += (p.vx + Math.sin(p.rot) * 0.6) * k; p.y += p.vy * k; p.rot += p.vr * k;
          ctx2.save(); ctx2.translate(p.x, p.y); ctx2.rotate(p.rot); ctx2.scale(1, Math.cos(p.rot * 2));
          ctx2.globalAlpha = Math.min(1, p.life * 2); ctx2.fillStyle = p.c; ctx2.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx2.restore(); continue;
        }
        p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.045 * k;
        p.x += p.vx * k; p.y += p.vy * k;
        ctx.globalAlpha = p.tw ? p.life * (0.5 + 0.5 * Math.sin(now / 40 + i)) : p.life;
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (parts.length || rockets.length || now < showUntil) requestAnimationFrame(loop);
      else { running = false; ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H); ctx2.clearRect(0, 0, W, H); }
    }
    return { show, confetti, burst: (x, y) => { burst(x, y, pick(palette)); start(); }, clear: () => { parts.length = 0; rockets.length = 0; } };
  })();

  /* ══════════════════ 5. Yangi yilgacha sanoq ══════════════════ */
  const midnightSim = params.has('midnight') ? Number(params.get('midnight')) || 15 : null;
  let timeOffset = 0;
  (function setupClock() {
    if (midnightSim != null) {
      const n = new Date();
      const target = new Date(n.getFullYear() + 1, 0, 1).getTime();
      timeOffset = target - midnightSim * 1000 - Date.now();
    }
  })();
  const nowMs = () => Date.now() + timeOffset;
  let celebrated = false, lastVals = {};
  function newYearInfo() {
    const n = new Date(nowMs());
    const isEarlyJan = n.getMonth() === 0 && n.getDate() <= 10;
    const year = n.getMonth() === 11 ? n.getFullYear() + 1 : n.getFullYear();
    const target = new Date(n.getFullYear() + 1, 0, 1).getTime();
    return { year, isEarlyJan, left: target - n.getTime() };
  }
  function setDigit(id, v) {
    const s = String(v).padStart(2, '0');
    if (lastVals[id] !== s) {
      lastVals[id] = s; const el = $(id); el.textContent = s;
      const unit = el.parentElement; unit.classList.remove('tick'); void unit.offsetWidth; unit.classList.add('tick');
    }
  }
  function tickClock() {
    const info = newYearInfo();
    $('yearText').textContent = info.year; $('yearInline').textContent = info.year; $('celYear').textContent = info.year;
    const cd = $('countdown');
    if (info.isEarlyJan) {
      cd.classList.add('done'); $('cdLabel').textContent = 'Yangi yil muborak! 🎉';
      if (!celebrated && midnightSim != null) celebrate();
      return;
    }
    cd.classList.remove('done'); $('cdLabel').textContent = 'Yangi yilgacha';
    const sec = Math.max(0, Math.floor(info.left / 1000));
    const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    setDigit('cdD', d); setDigit('cdH', h); setDigit('cdM', m); setDigit('cdS', s);
    $('cdD').parentElement.style.display = d > 0 ? '' : 'none';
    const big = $('bigCount');
    if (sec <= 10 && sec >= 1) {
      big.classList.remove('hidden');
      const num = $('bigCountNum');
      if (num.textContent !== String(sec)) { num.textContent = sec; num.classList.remove('beat'); void num.offsetWidth; num.classList.add('beat'); }
    } else big.classList.add('hidden');
    if (sec === 0 && !celebrated) celebrate();
  }
  let celTimers = [];
  function celebrate(kind) {
    const isMid = kind !== 'mosaic';
    if (isMid) celebrated = true;
    celTimers.forEach(clearTimeout); celTimers = [];
    $('bigCount').classList.add('hidden');
    const cel = $('celebrate');
    Mosaic.stop();
    cel.classList.remove('hidden', 'out');
    $('celSub').textContent = isMid ? "Yangi yilingiz muborak bo'lsin! 🎉" : 'Bizning eng yaxshi lahzalarimiz ✨';
    Mosaic.start(cel);
    if (isMid) {
      document.body.classList.add('chase');
      FX.show(90000); FX.confetti(260);
      celTimers.push(setTimeout(() => FX.confetti(200), 6000));
      celTimers.push(setTimeout(() => Sleigh.fly(), 4000));
      celTimers.push(setTimeout(() => document.body.classList.remove('chase'), 90000));
    } else { FX.show(9000); FX.confetti(160); }
    const stay = isMid ? 40000 : 24000;
    celTimers.push(setTimeout(() => cel.classList.add('out'), stay - 2000));
    celTimers.push(setTimeout(() => { cel.classList.add('hidden'); Mosaic.stop(); }, stay));
  }
  setInterval(tickClock, 250);

  /* ══════════════════ 6. Slayd-shou ══════════════════ */
  const stage = $('stage');
  const cache = new Map();          // id -> {img|el, w, h, promise, ok}
  let cursor = 0;
  const priority = [];              // yangi kelgan rasm/video navbati
  const greetPriority = [];         // yangi kelgan tabriklar navbati
  let greetCursor = 0, mediaSinceGreet = 0;
  let forced = null;                // "orqaga" uchun
  const history = [];
  let current = null;               // {el, items, shownAt}
  let wake = null, wakeTimer = null;
  let showLoopRunning = false;
  let lastSlideAt = Date.now();

  const HOLLY = `<svg class="holly" viewBox="0 0 120 90"><g><path d="M58 50 C40 20 14 22 4 30 C14 32 16 40 10 46 C20 44 24 52 20 60 C30 54 40 58 42 66 C46 56 54 54 58 50Z" fill="#1f8a4c"/><path d="M58 50 C40 20 14 22 4 30" stroke="#0f5a30" stroke-width="2" fill="none"/><path d="M62 50 C78 18 104 16 116 22 C106 26 106 34 112 40 C100 40 98 48 102 56 C92 52 82 56 80 64 C76 54 68 54 62 50Z" fill="#26a35a"/><path d="M62 50 C78 18 104 16 116 22" stroke="#127038" stroke-width="2" fill="none"/></g><circle cx="52" cy="56" r="9" fill="#e31b3a"/><circle cx="66" cy="58" r="9" fill="#ff2b4a"/><circle cx="59" cy="45" r="9" fill="#d0122f"/><circle cx="49" cy="53" r="2.5" fill="#fff" opacity=".7"/><circle cx="63" cy="55" r="2.5" fill="#fff" opacity=".7"/><circle cx="56" cy="42" r="2.5" fill="#fff" opacity=".7"/></svg>`;
  const BOW = `<svg class="bow" viewBox="0 0 100 80"><path d="M50 36 C30 6 4 10 6 30 C8 46 32 46 50 36Z" fill="#e5283f"/><path d="M50 36 C70 6 96 10 94 30 C92 46 68 46 50 36Z" fill="#ff3b52"/><path d="M46 40 L30 76 L40 72 L46 80 L52 42Z" fill="#c4152b"/><path d="M54 40 L70 76 L60 72 L54 80 L48 42Z" fill="#d81d34"/><circle cx="50" cy="37" r="9" fill="#ff5468"/><path d="M14 26 C20 18 32 20 40 30" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none"/></svg>`;

  function load(p) {
    if (p.kind === 'greeting') return Promise.resolve({ ok: true });
    let c = cache.get(p.id);
    if (c) return c.promise;
    c = { ok: false };
    c.promise = new Promise((res) => {
      if (p.kind === 'video') {
        const v = document.createElement('video');
        v.preload = 'auto'; v.playsInline = true; v.setAttribute('playsinline', ''); v.muted = true;
        const t = setTimeout(() => res(c), 15000);
        v.onloadedmetadata = () => { clearTimeout(t); c.ok = v.videoWidth > 0; c.w = v.videoWidth; c.h = v.videoHeight; c.el = v; c.duration = v.duration; c.round = !!p.round || (c.w === c.h && c.w > 0 && c.w <= 800); res(c); };
        v.onerror = () => { clearTimeout(t); c.ok = false; res(c); };
        v.src = p.url;
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      const tmo = setTimeout(() => { img.src = ''; res(c); }, 20000);   // osilib qolmasin
      const done = (im) => { clearTimeout(tmo); c.ok = true; c.img = im; res(c); };
      img.onload = () => {
        c.w = img.naturalWidth; c.h = img.naturalHeight;
        const maxSide = PERF.maxSide(), big = Math.max(c.w, c.h);
        // Juda katta rasmni ekran o'lchamigacha kichraytiramiz — televizor xotirasi va tezligi uchun
        if (big > maxSide * 1.15) {
          try {
            const k = maxSide / big, cv = document.createElement('canvas');
            cv.width = Math.round(c.w * k); cv.height = Math.round(c.h * k);
            cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
            return cv.toBlob((b) => {
              if (!b) return done(img);
              const u = URL.createObjectURL(b), im2 = new Image();
              im2.onload = () => { c.blob = u; done(im2); };
              im2.onerror = () => { URL.revokeObjectURL(u); done(img); };
              im2.src = u;
            }, 'image/jpeg', 0.9);
          } catch (_) { /* davom etamiz */ }
        }
        done(img);
      };
      img.onerror = () => { clearTimeout(tmo); c.ok = false; res(c); };
      img.src = p.url;
    });
    cache.set(p.id, c);
    return c.promise;
  }
  function dropCache(id) {
    const c = cache.get(id);
    if (c && c.blob) { const u = c.blob; setTimeout(() => URL.revokeObjectURL(u), 5000); }
    if (c && c.el) { try { c.el.removeAttribute('src'); c.el.load(); } catch (_) {} }
    cache.delete(id);
  }
  const isPortraitImg = (p, c) => p.kind !== 'video' && c && c.ok && c.h > c.w * 1.05;
  const stageLandscape = () => stage.clientWidth > stage.clientHeight * 1.15;

  function peek() {
    if (priority.length) return S.photos.find((p) => p.id === priority[0]) || (priority.shift(), peek());
    if (!S.photos.length) return null;
    return S.photos[cursor % S.photos.length];
  }
  function take() {
    if (priority.length) {
      const id = priority.shift();
      const p = S.photos.find((x) => x.id === id);
      return p ? Object.assign({ isNew: true }, p) : take();
    }
    if (!S.photos.length) return null;
    const p = S.photos[cursor % S.photos.length];
    cursor = (cursor + 1) % S.photos.length;
    return p;
  }
  /* — Tabriklar tartibi —
     Avto: tabrik rasmlar soniga mutanosib chiqadi (har bir tabrik taxminan har bir rasm qadar),
     lekin 5 slayddan tez-tez emas va 30 slayddan siyrak emas; bitta tabrik 4 daqiqada bir martadan ko'p takrorlanmaydi.
     Admin Mini App'da "har N slaydda" yoki "o'chiq" ni tanlashi mumkin. Yangi tabrik baribir darhol bir marta chiqadi. */
  const greetShownAt = new Map();
  const GREET_COOLDOWN = 4 * 60 * 1000;
  const greetMode = () => Number(S.settings.greetEvery) || 0;       // 0 = avto, -1 = o'chiq, N = har N slaydda
  function greetGap() {
    const m = greetMode();
    if (m > 0) return m;
    const media = S.photos.length, gs = Math.max(1, S.greetings.length);
    return Math.max(5, Math.min(30, Math.round(media / gs)));
  }
  function takeGreeting(ignoreCooldown) {
    while (greetPriority.length) {
      const id = greetPriority.shift();
      const g = S.greetings.find((x) => x.id === id);
      if (g) { greetShownAt.set(g.id, Date.now()); return Object.assign({ kind: 'greeting', isNew: true }, g); }
    }
    const n = S.greetings.length;
    if (!n) return null;
    const useCooldown = !ignoreCooldown && greetMode() === 0;
    for (let k = 0; k < n; k++) {
      const g = S.greetings[greetCursor % n];
      greetCursor = (greetCursor + 1) % n;
      if (useCooldown && Date.now() - (greetShownAt.get(g.id) || 0) < GREET_COOLDOWN) continue;
      greetShownAt.set(g.id, Date.now());
      return Object.assign({ kind: 'greeting' }, g);
    }
    return null;          // hammasi yaqinda ko'rsatilgan — hozircha rasmlar davom etadi
  }

  async function nextItems() {
    if (forced) { const f = forced; forced = null; return f; }
    // tabriklar: yangisi darhol, qolganlari rasmlar soniga mutanosib (yuqoridagi izohga qarang)
    const gOff = greetMode() === -1;
    if (gOff) greetPriority.length = 0;
    if (!gOff && (greetPriority.length || (S.greetings.length && (mediaSinceGreet >= greetGap() || !S.photos.length)))) {
      const g = takeGreeting(!S.photos.length);
      if (g) { mediaSinceGreet = 0; return [g]; }
    }
    for (let tries = 0; tries < 5; tries++) {
      const first = take();
      if (!first) return null;
      const c1 = await load(first);
      if (!c1.ok) continue;
      const items = [first];
      if (stageLandscape() && isPortraitImg(first, c1) && S.photos.length > 1) {
        const second = peek();
        if (second && second.id !== first.id && second.kind !== 'video') {
          const c2 = await load(second);
          if (isPortraitImg(second, c2)) { const t = take(); items.push(Object.assign({}, second, { isNew: !!(t && t.isNew) })); }
        }
      }
      mediaSinceGreet++;
      return items;
    }
    return null;
  }

  const isRound = (p) => !!(p.round || (cache.get(p.id) || {}).round);
  function cardHTML(p, i, n) {
    if (isRound(p)) p = Object.assign({}, p, { round: true });
    const capText = p.caption ? `<span class="cap-text">${esc(p.caption)}</span>` : '';
    const from = p.from ? `<span class="cap-from">${p.round ? '⭕' : p.kind === 'video' ? '🎬' : '📸'} ${esc(p.from)}</span>` : '';
    const deco = (i === 0 ? HOLLY : '') + (i === n - 1 && (n === 2 || Math.random() < 0.5) ? BOW : '');
    const badge = p.isNew ? '<div class="badge-new">✨ YANGI</div>' : (p.kind === 'video' ? `<div class="badge-video">${p.round ? '⭕ Video xabar' : '🎬 Video tabrik'}</div>` : '');
    return `<div class="card${p.kind === 'video' ? ' is-video' : ''}${p.round ? ' round' : ''}" data-id="${p.id}">
      <div class="frame">${deco}<div class="frame-inner"></div>${badge}</div>
      <div class="caption">${capText}${from}</div>
    </div>`;
  }

  function greetingHTML(g) {
    const len = g.text.length;
    const cyr = /[Ѐ-ӿ]/.test(g.text);
    const size = len < 40 ? 'xl' : len < 90 ? 'l' : len < 170 ? 'm' : 's';
    return `<div class="greet-card ${size}${cyr ? ' cyr' : ''}">
      ${HOLLY}${BOW}
      <div class="gc-flakes"></div>
      <div class="gc-icon">💌</div>
      <div class="gc-label">Tabrik</div>
      <div class="gc-text"><span class="gc-q">“</span>${esc(g.text).replace(/\n/g, '<br>')}<span class="gc-q end">”</span></div>
      <div class="gc-divider"><span></span>✦<span></span></div>
      <div class="gc-from">${esc(g.from || 'Mehmon')}</div>
      ${g.isNew ? '<div class="badge-new">✨ YANGI</div>' : ''}
    </div>`;
  }

  function layout(el, items) {
    if (items[0] && items[0].kind === 'greeting') return;
    const W = stage.clientWidth, H = stage.clientHeight, u = unitPx();
    const portraitScreen = innerWidth < innerHeight;
    const capH = (portraitScreen ? 9.5 : 6.6) * u;
    const pad = (portraitScreen ? 1 : 0.75) * u * 2;
    const gap = items.length > 1 ? innerWidth * 0.035 : 0;
    const maxW = (W * 0.96 - gap) / items.length - pad;
    const maxH = H - capH - pad;
    el.querySelectorAll('.card').forEach((card, i) => {
      const c = cache.get(items[i].id);
      const ar = isRound(items[i]) ? 1 : (c && c.ok ? c.w / c.h : 16 / 9);
      let w = maxW, h = w / ar;
      if (h > maxH) { h = maxH; w = h * ar; }
      if (isRound(items[i])) { w = h = Math.min(w, h, maxH * 0.94); }
      const media = card.querySelector('img, video');
      if (media) { media.style.width = Math.round(w) + 'px'; media.style.height = Math.round(h) + 'px'; }
      card.querySelector('.caption').style.maxWidth = Math.round(w + pad) + 'px';
      if (items.length > 1) card.style.transform = `rotate(${i === 0 ? -2.2 : 2.2}deg) translateY(${i === 0 ? -0.6 : 0.6}vh)`;
    });
  }

  const ENTER = [
    { k: [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'scale(1)' }], e: 'cubic-bezier(.2,.8,.2,1)', d: 1500 },
    { k: [{ opacity: 0, transform: 'translateX(22vw) rotate(5deg)' }, { opacity: 1, transform: 'none' }], e: 'cubic-bezier(.2,.9,.25,1)', d: 1400 },
    { k: [{ opacity: 0, transform: 'translateX(-22vw) rotate(-5deg)' }, { opacity: 1, transform: 'none' }], e: 'cubic-bezier(.2,.9,.25,1)', d: 1400 },
    { k: [{ opacity: 0, transform: 'translateY(-16vh) rotate(-7deg) scale(.9)' }, { opacity: 1, transform: 'none' }], e: 'cubic-bezier(.25,1.45,.4,1)', d: 1600 },
    { k: [{ opacity: 0, transform: 'perspective(1400px) rotateY(75deg) scale(.9)' }, { opacity: 1, transform: 'perspective(1400px) rotateY(0) scale(1)' }], e: 'cubic-bezier(.2,.8,.2,1)', d: 1600 },
    { k: [{ opacity: 0, transform: 'scale(1.25)', filter: 'blur(14px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }], e: 'ease-out', d: 1700 },
  ];
  const EXIT = [
    { k: [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.08)' }], d: 1100 },
    { k: [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8vh) rotate(3deg) scale(.92)' }], d: 1100 },
    { k: [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], d: 1000 },
  ];

  function setPhotoBg(url) {
    const holder = $('photoBg');
    const old = [...holder.children];
    if (url) {
      const d = document.createElement('div');
      d.className = 'pbg';
      d.style.backgroundImage = `url("${url}")`;
      holder.appendChild(d);
      requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on')));
    }
    old.forEach((o) => { o.classList.remove('on'); setTimeout(() => o.remove(), 2600); });
  }

  function retireCurrent(items) {
    if (!current || !current.el) return;
    const old = current.el, ex = pick(EXIT);
    old.querySelectorAll('video').forEach((v) => { try { v.pause(); } catch (_) {} });
    if (current.ducked) Music.duck(false);
    if (old.animate) old.animate(ex.k, { duration: ex.d, easing: 'ease-in', fill: 'forwards' }).onfinish = () => old.remove();
    else old.remove();
    const keep = new Set(items.map((p) => p.id));
    (current.items || []).forEach((p) => { if (!keep.has(p.id)) dropCache(p.id); });
  }

  function display(items) {
    const el = document.createElement('div');
    const isGreet = items[0].kind === 'greeting';
    el.className = 'slide' + (items.length > 1 ? ' duo' : '') + (isGreet ? ' greet' : '');
    let dur = (S.settings.slideSeconds || 9) * (items.length > 1 ? 1.35 : 1) * 1000;
    let videoEl = null;
    if (isGreet) {
      el.innerHTML = greetingHTML(items[0]);
      dur = Math.max((S.settings.slideSeconds || 9) * 1400, Math.min(14000, 4500 + items[0].text.length * 60));
    } else {
      el.innerHTML = items.map((p, i) => cardHTML(p, i, items.length)).join('');
      el.querySelectorAll('.card').forEach((card, i) => {
        const p = items[i], c = cache.get(p.id);
        if (p.kind === 'video') {
          videoEl = c.el;
          videoEl.loop = false;
          card.querySelector('.frame-inner').appendChild(videoEl);
          return;
        }
        const img = c.img.cloneNode();
        img.alt = '';
        card.querySelector('.frame-inner').appendChild(img);
        // Ken Burns — sekin kattalashish va siljish
        if (img.animate) {
          const dx = rand(-3, 3), dy = rand(-3, 3), zoomIn = Math.random() < 0.7;
          const a = zoomIn ? 'scale(1)' : `scale(1.12) translate(${dx}%, ${dy}%)`;
          const b = zoomIn ? `scale(1.12) translate(${dx}%, ${dy}%)` : 'scale(1)';
          img.animate([{ transform: a }, { transform: b }], { duration: dur + 2500, easing: 'ease-in-out', fill: 'forwards' });
        }
      });
    }
    stage.appendChild(el);
    layout(el, items);
    const enter = pick(PERF.lite ? ENTER.filter((e) => !e.k[0].filter) : ENTER);
    if (el.animate) el.animate(enter.k, { duration: enter.d, easing: enter.e, fill: 'both' });
    retireCurrent(items);
    current = { el, items, shownAt: performance.now(), ducked: false };
    lastSlideAt = Date.now();
    setPhotoBg(isGreet ? null : items[0].url);

    if (videoEl) {
      const cur = current;
      const withSound = Music.isUnlocked();
      videoEl.muted = !withSound;
      try { videoEl.currentTime = 0; } catch (_) {}
      const pr = videoEl.play();
      if (pr && pr.catch) pr.catch(() => { videoEl.muted = true; videoEl.play().catch(() => {}); });
      if (withSound) { Music.duck(true); cur.ducked = true; }
      const len = isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : 15;
      dur = Math.min(35, len) * 1000 + 1200;
      videoEl.onended = () => { if (current === cur) { if (cur.ducked) { Music.duck(false); cur.ducked = false; } wakeUp(600); } };
    }

    const fresh = items.filter((p) => p.isNew);
    if (fresh.length) {
      const f = fresh[0], who = f.from ? ' — ' + f.from : '';
      if (f.kind === 'greeting') showToast('Yangi tabrik' + who + '!', '💌');
      else if (f.kind === 'video') showToast('Yangi video tabrik' + who + '!', '🎬');
      else showToast('Yangi rasm' + who + '!', '📸');
      FX.confetti(140);
      setTimeout(() => {
        const r = el.getBoundingClientRect();
        FX.burst(r.left + r.width * 0.2, r.top + r.height * 0.1);
        FX.burst(r.left + r.width * 0.8, r.top + r.height * 0.15);
      }, 700);
    }
    return dur;
  }

  function waitOrWake(ms) {
    return new Promise((res) => {
      wake = res;
      wakeTimer = setTimeout(res, ms);
    });
  }
  function wakeUp(minShownMs) {
    if (!wake) return;
    const shown = current ? performance.now() - current.shownAt : 1e9;
    const delay = Math.max(0, (minShownMs || 0) - shown);
    clearTimeout(wakeTimer);
    const w = wake;
    wakeTimer = setTimeout(() => { wake = null; w(); }, delay);
  }

  async function showLoop() {
    if (showLoopRunning) return;
    showLoopRunning = true;
    for (;;) {
      if (!S.photos.length && (!S.greetings.length || greetMode() === -1)) {
        $('empty').classList.remove('hidden');
        if (current) { retireCurrent([]); current = null; setPhotoBg(null); }
        await waitOrWake(3000);
        continue;
      }
      $('empty').classList.add('hidden');
      const items = await nextItems();
      if (!items) { await waitOrWake(2000); continue; }
      history.push(items); if (history.length > 50) history.shift();
      const dur = display(items);
      // keyingi rasmlarni oldindan yuklab qo'yish
      const pk = peek(); if (pk) load(pk);
      await waitOrWake(dur);
      wake = null;
    }
  }

  function goPrev() {
    if (history.length < 2) return;
    history.pop();
    const prev = history.pop();
    forced = prev.map((p) => Object.assign({}, p, { isNew: false }));
    Promise.all(forced.map(load)).then(() => wakeUp(0));
  }
  function goNext() { wakeUp(0); }

  addEventListener('resize', () => {
    buildGarland();
    if (current) layout(current.el, current.items);
  });

  /* ══════════════════ 7. Bildirishnoma ══════════════════ */
  let toastTimer;
  function showToast(text, ico) {
    const t = $('toast');
    $('toastText').textContent = text;
    t.querySelector('.toast-ico').textContent = ico || '✨';
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 4500);
  }

  /* ══════════════════ 8. Musiqa ══════════════════ */
  const Music = (() => {
    const audio = new Audio();
    audio.preload = 'auto';
    let actx = null, analyser = null, graphReady = false, synthGain = null;
    let curTitle = 'Jingle Bells — kuy qutichasi', mode = 'none', index = 0, currentId = null, paused = false, fails = 0, unlocked = false;
    const AC = window.AudioContext || window.webkitAudioContext;

    function ensureCtx() {
      if (!AC) return null;
      if (!actx) { try { actx = new AC(); } catch (_) { actx = null; } }
      return actx;
    }
    function buildGraph() {
      if (graphReady || !actx || actx.state !== 'running') return;
      try {
        analyser = actx.createAnalyser(); analyser.fftSize = 128; analyser.smoothingTimeConstant = 0.8;
        const src = actx.createMediaElementSource(audio);
        src.connect(analyser); analyser.connect(actx.destination);
        synthGain = actx.createGain(); synthGain.gain.value = 0.0; synthGain.connect(analyser);
        graphReady = true;
      } catch (e) { console.warn(e); }
    }

    /* — Jingle Bells (xalq kuyi, 1857) — kuy qutichasi sintezatori — */
    const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, C3: 130.81, F3: 174.61, G3: 196 };
    const MEL = [
      ['E5',1],['E5',1],['E5',2], ['E5',1],['E5',1],['E5',2], ['E5',1],['G5',1],['C5',1.5],['D5',.5], ['E5',4],
      ['F5',1],['F5',1],['F5',1.5],['F5',.5], ['F5',1],['E5',1],['E5',1],['E5',.5],['E5',.5], ['E5',1],['D5',1],['D5',1],['E5',1], ['D5',2],['G5',2],
      ['E5',1],['E5',1],['E5',2], ['E5',1],['E5',1],['E5',2], ['E5',1],['G5',1],['C5',1.5],['D5',.5], ['E5',4],
      ['F5',1],['F5',1],['F5',1.5],['F5',.5], ['F5',1],['E5',1],['E5',1],['E5',.5],['E5',.5], ['G5',1],['G5',1],['F5',1],['D5',1], ['C5',4],
    ];
    const CHORDS = ['C','C','C','C','F','C','G','G','C','C','C','C','F','C','G','C'];
    const CH = { C: ['C3', ['C4','E4','G4']], F: ['F3', ['F4','A4','C5']], G: ['G3', ['G4','B4','D5']] };
    const BPM = 128, BEAT = 60 / BPM, LOOP_BEATS = 64;
    let synthTimer = null, loopStart = 0, melIdx = 0, melTime = 0, beatIdx = 0, noiseBuf = null;

    function bell(t, f, vol, len) {
      const o1 = actx.createOscillator(), o2 = actx.createOscillator(), g = actx.createGain();
      o1.type = 'sine'; o2.type = 'sine'; o1.frequency.value = f; o2.frequency.value = f * 3.01;
      const g2 = actx.createGain(); g2.gain.value = 0.18;
      o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(synthGain);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o1.start(t); o2.start(t); o1.stop(t + len + 0.05); o2.stop(t + len + 0.05);
    }
    function soft(t, f, vol, len, type) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'triangle'; o.frequency.value = f; o.connect(g); g.connect(synthGain);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.start(t); o.stop(t + len + 0.05);
    }
    function jingle(t, vol) {
      if (!noiseBuf) {
        noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.25, actx.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const s = actx.createBufferSource(), hp = actx.createBiquadFilter(), g = actx.createGain();
      s.buffer = noiseBuf; hp.type = 'highpass'; hp.frequency.value = 7000;
      s.connect(hp); hp.connect(g); g.connect(synthGain);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      s.start(t); s.stop(t + 0.2);
    }
    function schedule() {
      const ahead = actx.currentTime + 0.25;
      while (loopStart + melTime * BEAT < ahead) {
        const [n, b] = MEL[melIdx];
        bell(loopStart + melTime * BEAT, NOTE[n], 0.22, Math.max(0.6, b * BEAT * 1.6));
        melTime += b; melIdx++;
        if (melIdx >= MEL.length) { melIdx = 0; melTime = 0; loopStart += (LOOP_BEATS + 2) * BEAT; }
      }
      while (true) {
        const loopN = Math.floor(beatIdx / (LOOP_BEATS + 2)), inLoop = beatIdx % (LOOP_BEATS + 2);
        const t = synthBase + (loopN * (LOOP_BEATS + 2) + inLoop) * BEAT;
        if (t >= ahead) break;
        if (inLoop < LOOP_BEATS) {
          const [root, tri] = CH[CHORDS[Math.floor(inLoop / 4)]];
          if (inLoop % 2 === 0) soft(t, NOTE[root], 0.16, BEAT * 1.6, 'triangle');
          else tri.forEach((x) => soft(t, NOTE[x] / 2, 0.035, BEAT * 0.9, 'sine'));
          jingle(t, 0.05); jingle(t + BEAT / 2, 0.025);
        }
        beatIdx++;
      }
    }
    let synthBase = 0;
    function startSynth() {
      if (!actx || actx.state !== 'running' || !graphReady) return false;
      stopTrack();
      if (synthTimer) return true;
      synthBase = loopStart = actx.currentTime + 0.15; melIdx = 0; melTime = 0; beatIdx = 0;
      synthGain.gain.cancelScheduledValues(actx.currentTime);
      synthGain.gain.setValueAtTime(0.0001, actx.currentTime);
      synthGain.gain.exponentialRampToValueAtTime(0.9, actx.currentTime + 1.5);
      synthTimer = setInterval(schedule, 60); schedule();
      mode = 'synth'; setTitle('Jingle Bells — kuy qutichasi 🎶');
      return true;
    }
    function stopSynth() {
      if (!synthTimer) return;
      clearInterval(synthTimer); synthTimer = null;
      if (synthGain) { synthGain.gain.cancelScheduledValues(actx.currentTime); synthGain.gain.setValueAtTime(0.0001, actx.currentTime + 0.05); }
    }
    function stopTrack() { try { audio.pause(); } catch (_) {} }

    function setTitle(t) {
      curTitle = t;
      const el = $('npTitle'), box = el.parentElement;
      box.classList.remove('marquee');
      el.innerHTML = '<span>' + esc(t) + '</span>';
      if (el.scrollWidth > box.clientWidth + 4) {
        box.classList.add('marquee');
        el.innerHTML = '<span>' + esc(t) + '</span><span>' + esc(t) + '</span>';
      }
    }
    function fadeIn() {
      audio.volume = 0;
      let v = 0; const iv = setInterval(() => { v = Math.min(1, v + 0.05); audio.volume = v; if (v >= 1) clearInterval(iv); }, 80);
    }
    function playTrack(i) {
      if (!S.music.length) return startSynth();
      stopSynth();
      index = ((i % S.music.length) + S.music.length) % S.music.length;
      const m = S.music[index];
      currentId = m.id; mode = 'track';
      audio.src = m.url;
      setTitle(m.title + (m.performer ? ' — ' + m.performer : ''));
      fadeIn();
      const pr = audio.play();
      if (pr && pr.catch) pr.catch((e) => { if (e && e.name === 'NotAllowedError') { unlocked = false; needUnlock(); } });
    }
    audio.addEventListener('ended', () => { fails = 0; if (window.__guardTrackEnd && window.__guardTrackEnd()) return; playTrack(index + 1); });
    audio.addEventListener('playing', () => { fails = 0; });
    audio.addEventListener('error', () => {
      if (!audio.src) return;
      fails++;
      if (fails >= Math.max(1, S.music.length)) { fails = 0; startSynth(); return; }
      setTimeout(() => playTrack(index + 1), 800);
    });

    function begin() {             // foydalanuvchi tugmani bosganidan keyin
      ensureCtx();
      const go = () => {
        unlocked = true;
        buildGraph();
        paused = false; $('nowPlaying').classList.remove('paused');
        if (S.music.length) playTrack(index); else startSynth();
      };
      if (actx && actx.state !== 'running') actx.resume().then(go, go); else go();
    }
    async function tryAutostart() {
      ensureCtx();
      if (actx) { try { await Promise.race([actx.resume(), sleep(500)]); } catch (_) {} }
      if (actx && actx.state === 'running') { begin(); return true; }
      if (!actx && S.music.length) {
        try { await audio.play(); unlocked = true; playTrack(index); return true; } catch (_) {}
      }
      return false;
    }
    function onListChanged(newMusicId) {
      if (!unlocked) return;
      if (newMusicId) {
        const i = S.music.findIndex((m) => m.id === newMusicId);
        if (i >= 0) { showToast('Yangi qo\'shiq: ' + S.music[i].title, '🎵'); if (!paused) playTrack(i); else index = i; }
        return;
      }
      if (mode === 'track' && !S.music.some((m) => m.id === currentId)) { if (!paused) playTrack(index); }
      if (mode === 'synth' && S.music.length && !paused) playTrack(0);
      if (!S.music.length && mode === 'track') startSynth();
    }
    function next() { if (!unlocked) return; paused = false; $('nowPlaying').classList.remove('paused'); if (S.music.length) playTrack(index + 1); }
    function pause() {
      paused = true; $('nowPlaying').classList.add('paused');
      stopTrack(); stopSynth();
    }
    function play() {
      if (!unlocked) return;
      paused = false; $('nowPlaying').classList.remove('paused');
      if (mode === 'track' && S.music.length) { const p = audio.play(); if (p && p.catch) p.catch(() => {}); } else if (S.music.length) playTrack(index); else startSynth();
    }
    function toggle() { paused ? play() : pause(); }
    function prev() { if (!unlocked) return; paused = false; $('nowPlaying').classList.remove('paused'); if (S.music.length) playTrack(index - 1); }
    function playId(id) {
      if (!unlocked) return;
      const i = S.music.findIndex((m) => m.id === id);
      if (i >= 0) { paused = false; $('nowPlaying').classList.remove('paused'); playTrack(i); }
    }
    function status() { return { mode, paused, unlocked, trackId: mode === 'track' ? currentId : null, title: curTitle }; }
    let duckIv = null;
    function duck(on) {              // video tabrik paytida musiqani pasaytirish
      const target = on ? 0.12 : 1;
      clearInterval(duckIv);
      duckIv = setInterval(() => {
        const v = audio.volume + (target - audio.volume) * 0.25;
        audio.volume = Math.abs(v - target) < 0.02 ? target : v;
        if (audio.volume === target) clearInterval(duckIv);
      }, 60);
      if (synthGain && actx) {
        synthGain.gain.cancelScheduledValues(actx.currentTime);
        synthGain.gain.setTargetAtTime(synthTimer ? (on ? 0.12 : 0.9) : 0.0001, actx.currentTime, 0.3);
      }
    }

    // vizualizator
    const viz = $('viz'), vctx = viz.getContext('2d');
    let data = null;
    function drawViz() {
      const W = viz.width = viz.clientWidth * 2, H = viz.height = viz.clientHeight * 2;
      vctx.clearRect(0, 0, W, H);
      const bars = 14, bw = W / bars;
      if (analyser) { data = data || new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(data); }
      const t = performance.now() / 1000;
      const grad = vctx.createLinearGradient(0, H, 0, 0);
      grad.addColorStop(0, '#e8a93a'); grad.addColorStop(1, '#fff6c9');
      vctx.fillStyle = grad;
      for (let i = 0; i < bars; i++) {
        let v;
        if (analyser && !paused) v = Math.min(1, 1.25 * data[Math.min(data.length - 1, 1 + Math.floor(Math.pow(i / bars, 1.5) * data.length * 0.55))] / 255);
        else v = paused || !unlocked ? 0.08 : 0.25 + 0.2 * Math.sin(t * 4 + i);
        const h = Math.max(H * 0.08, v * H * 0.95);
        const x = i * bw + bw * 0.18, w = bw * 0.64, r = Math.min(w / 2, 6);
        vctx.beginPath();
        if (vctx.roundRect) vctx.roundRect(x, H - h, w, h, r); else vctx.rect(x, H - h, w, h);
        vctx.fill();
      }
      requestAnimationFrame(drawViz);
    }
    requestAnimationFrame(drawViz);

    return { begin, tryAutostart, onListChanged, next, prev, playId, status, pause, play, toggle, duck, isUnlocked: () => unlocked, refreshTitle: () => setTitle(curTitle) };
  })();

  /* ══════════════════ 9. Boshlash oynasi ══════════════════ */
  let overlayTimer = null;
  function needUnlock() {
    if (Music.isUnlocked()) return;
    $('startOverlay').classList.remove('hidden');
    $('soundChip').classList.add('hidden');
    setTimeout(() => { try { $('startBtn').focus(); } catch (_) {} }, 50);
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(() => {         // hech kim bosmasa — slayd-shou ko'rinib tursin
      $('startOverlay').classList.add('hidden');
      if (!Music.isUnlocked()) $('soundChip').classList.remove('hidden');
    }, 25000);
  }
  function userStart() {
    $('startOverlay').classList.add('hidden');
    $('soundChip').classList.add('hidden');
    clearTimeout(overlayTimer);
    Music.begin();
    goFullscreen();
    requestWakeLock();
  }
  function goFullscreen() {
    const d = document.documentElement;
    const fn = d.requestFullscreen || d.webkitRequestFullscreen;
    if (fn && !document.fullscreenElement && !document.webkitFullscreenElement) { try { const p = fn.call(d); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
  }
  $('startBtn').addEventListener('click', (e) => { e.stopPropagation(); userStart(); });
  document.addEventListener('click', () => { if (!Music.isUnlocked()) userStart(); });
  document.addEventListener('dblclick', goFullscreen);

  addEventListener('keydown', (e) => {
    const k = e.key;
    if (!Music.isUnlocked() && (k === 'Enter' || k === ' ' || k === 'OK' || k === 'Accept' || e.keyCode === 13)) { e.preventDefault(); userStart(); return; }
    if (k === 'ArrowRight' || k === 'MediaTrackNext') goNext();
    else if (k === 'ArrowLeft' || k === 'MediaTrackPrevious') goPrev();
    else if (k === 'f' || k === 'F') goFullscreen();
    else if (k === 'm' || k === 'M' || k === ' ' || k === 'MediaPlayPause') { e.preventDefault(); Music.toggle(); }
    else if (k === 'n' || k === 'N') Music.next();
    else if (k === 's' || k === 'S') { FX.show(8000); }
    else if (k === 'z' || k === 'Z') { celebrate('mosaic'); }
    else if (k === 'c' || k === 'C') { Sleigh.fly(); }
    else if (!Music.isUnlocked()) userStart();
  });

  // kursorni yashirish
  let curTimer;
  addEventListener('mousemove', () => {
    document.body.classList.remove('hide-cursor');
    clearTimeout(curTimer); curTimer = setTimeout(() => document.body.classList.add('hide-cursor'), 2500);
  });
  document.body.classList.add('hide-cursor');

  // ekran o'chib qolmasin
  let wakeLock = null;
  async function requestWakeLock() {
    try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (_) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') requestWakeLock(); });

  /* ══════════════════ 10. Santa chanasi ══════════════════ */
  const Sleigh = (() => {
    const host = $('sleigh');
    const VBW = 900;
    const leg = (cls, hx, hy, fill, th) =>
      `<g class="${cls}" transform="translate(${hx} ${hy})"><g class="up">` +
      `<path d="M${-th},0 C${-th},10 ${-th * 0.6},19 -2.6,27 L2.6,27 C${th * 0.6},19 ${th},10 ${th},0Z" fill="${fill}"/>` +
      `<g class="lo" transform="translate(0 26)"><path d="M-2.7,0 L-2.2,21 L2.4,21 L2.7,0Z" fill="${fill}"/><path d="M-3.6,20 h8 l-1,5.5 h-7z" fill="#24160a"/></g></g></g>`;
    const deer = (id, rud) => `<g id="${id}">
      ${leg('lh far', -30, 4, '#4a2c12', 7)}
      ${leg('lf far', 40, 4, '#4a2c12', 5.5)}
      <path d="M-54,-12 C-63,-18 -68,-10 -62,-4 C-58,-6 -55,-8 -54,-12Z" fill="#f6efe2"/>
      <path d="M-56,-6 C-57,-24 -32,-30 -2,-29 C22,-28 44,-26 52,-12 C58,0 50,16 30,18 C8,20 -20,20 -40,16 C-54,13 -58,4 -56,-6Z" fill="url(#deerG)"/>
      <path d="M-44,6 C-24,16 14,16 40,6 C38,14 30,18 20,18 C0,20 -24,19 -38,15 C-44,12 -46,9 -44,6Z" fill="#d6a874" opacity=".85"/>
      <path d="M30,-22 C40,-34 52,-50 62,-60 L78,-50 C68,-38 56,-20 50,-8 Z" fill="url(#deerG)"/>
      <path d="M44,-12 C54,-6 54,8 46,12 C49,4 49,-4 44,-12Z" fill="#efe0c4"/>
      <path d="M-6,-29 C-4,-12 -3,4 -5,19" stroke="#c8102e" stroke-width="6" fill="none"/>
      <g fill="#ffd36a"><circle cx="-5" cy="-20" r="1.6"/><circle cx="-4" cy="-8" r="1.6"/><circle cx="-4" cy="4" r="1.6"/><circle cx="-5" cy="14" r="1.6"/></g>
      <path d="M36,-24 C42,-14 52,-10 60,-16" stroke="#c8102e" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="44" cy="-12" r="3.4" fill="url(#bellG)"/><circle cx="52.5" cy="-10.5" r="3.4" fill="url(#bellG)"/>
      <g class="head" transform="translate(70 -54)">
        <path d="M0,-9 C-2,-20 -8,-30 -16,-38 M-4,-21 C-10,-22 -15,-21 -19,-18 M-9,-30 C-8,-36 -6,-41 -3,-45 M6,-10 C8,-22 13,-30 20,-36 M10,-22 C15,-22 19,-20 22,-17 M14,-29 C14,-35 13,-40 11,-44" stroke="#ead3a6" stroke-width="3.2" fill="none" stroke-linecap="round"/>
        <path d="M-4,-8 C-10,-14 -16,-16 -18,-14 C-14,-10 -9,-6 -2,-5Z" fill="#7a4b25"/>
        <path d="M-8,-6 C0,-14 16,-13 26,-7 C34,-3 37,3 31,7 C23,10 8,9 -3,6 C-11,3 -13,-3 -8,-6Z" fill="url(#deerG)"/>
        <path d="M20,-5 C28,-3 33,1 31,6 C26,8 20,7 18,4Z" fill="#b9844f"/>
        <circle cx="9" cy="-4" r="2.3" fill="#1b1008"/><circle cx="9.8" cy="-4.8" r=".8" fill="#fff"/>
        ${rud ? '<circle class="nose-glow" cx="33" cy="2" r="13" fill="url(#noseG)"/><circle cx="33" cy="2" r="5" fill="#ff2a2a"/><circle cx="31.6" cy="0.6" r="1.4" fill="#fff" opacity=".8"/>' : '<circle cx="33" cy="2" r="3.3" fill="#2a1a0c"/>'}
      </g>
      ${leg('lh near', -40, 7, '#6b4220', 7.5)}
      ${leg('lf near', 34, 7, '#7a4b25', 6)}
    </g>`;
    host.innerHTML = `<svg viewBox="0 0 900 260" overflow="visible">
      <defs>
        <linearGradient id="deerG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a86f3a"/><stop offset="1" stop-color="#6a401f"/></linearGradient>
        <radialGradient id="bellG" cx=".35" cy=".35"><stop offset="0" stop-color="#fff6c9"/><stop offset="1" stop-color="#d99a1e"/></radialGradient>
        <radialGradient id="noseG"><stop offset="0" stop-color="#ff5050" stop-opacity=".9"/><stop offset="1" stop-color="#ff2020" stop-opacity="0"/></radialGradient>
        <linearGradient id="slRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4040"/><stop offset=".6" stop-color="#d0101f"/><stop offset="1" stop-color="#8e0616"/></linearGradient>
        <linearGradient id="slGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".5" stop-color="#ffd15a"/><stop offset="1" stop-color="#d4951c"/></linearGradient>
        <linearGradient id="slSack" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a77440"/><stop offset="1" stop-color="#6b4423"/></linearGradient>
      </defs>
      <g id="slg">
        <path d="M58,150 C36,112 66,72 102,76 C132,80 140,118 126,150Z" fill="url(#slSack)"/>
        <path d="M84,84 C94,78 108,78 116,84" stroke="#4a2e15" stroke-width="4" fill="none" stroke-linecap="round"/>
        <g transform="rotate(-12 83 73)"><rect x="70" y="62" width="26" height="22" rx="2" fill="#2bb673"/><rect x="80" y="62" width="6" height="22" fill="#ffd34d"/></g>
        <g transform="rotate(10 109 68)"><rect x="98" y="56" width="22" height="24" rx="2" fill="#3a7bff"/><rect x="106" y="56" width="5" height="24" fill="#fff"/></g>
        <path d="M150,142 C146,112 156,94 180,94 C204,94 214,112 212,142Z" fill="url(#slRed)"/>
        <path d="M178,96 L184,96 L184,142 L178,142Z" fill="#f4f4f4"/>
        <circle cx="181" cy="80" r="15" fill="#ffd9c2"/>
        <circle cx="172" cy="83" r="4" fill="#ff9a9a" opacity=".5"/><circle cx="190" cy="83" r="4" fill="#ff9a9a" opacity=".5"/>
        <path d="M164,80 C162,98 170,114 181,118 C192,114 200,98 198,80 C192,90 186,92 181,92 C176,92 170,90 164,80Z" fill="#fff"/>
        <path d="M181,88 C175,84 168,86 165,91 C172,90 176,93 181,90 C186,93 190,90 197,91 C194,86 187,84 181,88Z" fill="#fff" stroke="#e1e8f2" stroke-width=".8"/>
        <circle cx="181" cy="84" r="3.2" fill="#f08a7a"/>
        <path d="M172,78 q3,-3 6,0 M184,78 q3,-3 6,0" stroke="#3b2418" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M164,72 C166,52 186,44 202,52 C212,58 216,68 216,80 C208,72 198,68 190,68 Z" fill="url(#slRed)"/>
        <rect x="162" y="64" width="38" height="11" rx="5.5" fill="#fff"/>
        <circle cx="216" cy="82" r="5.5" fill="#fff"/>
        <path d="M200,112 C214,116 228,114 240,106" stroke="url(#slRed)" stroke-width="12" fill="none" stroke-linecap="round"/>
        <circle cx="238" cy="107" r="6" fill="#fff"/><circle cx="246" cy="104" r="6" fill="#1d1d24"/>
        <path d="M40,142 C38,112 58,98 82,106 L228,138 C258,144 270,166 254,190 C248,198 238,201 226,201 L72,201 C52,201 40,182 40,142Z" fill="url(#slRed)"/>
        <path d="M40,142 C38,112 58,98 82,106 L228,138" stroke="url(#slGold)" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M90,172 C108,150 140,150 152,170 C157,182 142,190 133,181 M170,176 C182,160 206,160 214,174" stroke="url(#slGold)" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M254,190 C272,170 274,148 262,140 C254,134 246,142 252,148" stroke="url(#slGold)" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M40,142 C30,128 34,112 46,112 C54,112 54,122 48,124" stroke="url(#slGold)" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M80,200 L80,224 M200,200 L200,224" stroke="url(#slGold)" stroke-width="4"/>
        <path d="M24,224 L252,224 C288,224 304,206 302,190 C300,178 288,176 284,186" stroke="url(#slGold)" stroke-width="6" fill="none" stroke-linecap="round"/>
      </g>
      <g fill="none" stroke="#ffd36a" stroke-width="2.2" stroke-linecap="round"><path id="rein1"/><path id="rein2"/><path id="rein3"/></g>
      ${deer('d3', false)}${deer('d2', false)}${deer('d1', true)}
    </svg>`;
    const base = [[420, 152], [600, 140], [780, 128]];          // d3, d2, d1
    const deers = ['d3', 'd2', 'd1'].map((id) => {
      const g = host.querySelector('#' + id);
      const legs = {};
      ['lh far', 'lf far', 'lh near', 'lf near'].forEach((c) => {
        const el = g.querySelector('.' + c.replace(' ', '.'));
        legs[c] = { el, hip: el.getAttribute('transform'), up: el.querySelector('.up'), lo: el.querySelector('.lo') };
      });
      return { g, legs, head: g.querySelector('.head') };
    });
    const slg = host.querySelector('#slg');
    const reins = [1, 2, 3].map((i) => host.querySelector('#rein' + i));

    // uchqunlar izi
    const cv = document.createElement('canvas'); cv.id = 'trail'; document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    let parts = [], flying = false, t0 = 0, trailOn = false;
    const DUR = 21000;
    const COLORS = ['#fff6c9', '#ffd76a', '#ffffff', '#ffe9a8', '#bfe3ff'];

    function rot(el, a) { el.setAttribute('transform', `rotate(${a.toFixed(1)})`); }
    function fly() {
      if (flying) return;
      flying = true; t0 = performance.now();
      cv.width = innerWidth; cv.height = innerHeight;
      requestAnimationFrame(step);
      if (!trailOn) { trailOn = true; requestAnimationFrame(trail); }
    }
    function step(now) {
      const u = (now - t0) / DUR;
      if (u >= 1) { flying = false; host.style.opacity = 0; return; }
      const W = innerWidth, H = innerHeight, portrait = W < H;
      const sw = portrait ? W * 0.85 : H * 0.72, k = sw / VBW;
      const span = W + sw * 1.15;
      const base0 = portrait ? H * 0.13 : H * 0.21, A = portrait ? H * 0.045 : H * 0.1;
      // chapdan pastdan ko'tarilib, o'rtada eng balandda, o'ngda oy yonidan pastga tushadi
      const yf = (q) => base0 - A * Math.sin(q * Math.PI) + A * 0.6 * q + H * 0.006 * Math.sin(q * Math.PI * 7);
      const x = -sw * 1.05 + span * u, y = yf(u);
      const ang = (Math.atan2(yf(u + 0.002) - y, span * 0.002) * 180) / Math.PI * 0.8;
      const top = y - sw * 0.145;
      host.style.width = sw + 'px';
      host.style.opacity = Math.min(1, u * 14, (1 - u) * 14);
      host.style.transform = `translate(${x.toFixed(1)}px, ${top.toFixed(1)}px) rotate(${ang.toFixed(2)}deg)`;

      const t = (now - t0) / 1000;
      const pos = [];
      deers.forEach((d, i) => {
        const ph = t * Math.PI * 2 * 1.15 + i * 0.95;
        const bob = 5 * Math.sin(ph + Math.PI / 2);
        const [bx, by] = base[i];
        pos.push([bx, by + bob]);
        d.g.setAttribute('transform', `translate(${bx} ${(by + bob).toFixed(1)}) rotate(${(2.5 * Math.sin(ph)).toFixed(1)})`);
        d.head.setAttribute('transform', `translate(70 -54) rotate(${(5 * Math.sin(ph + 0.8)).toFixed(1)} -6 8)`);
        const L = d.legs;
        const f = (p) => { rot(L[p.k].up, p.u); rot(L[p.k].lo, p.l); };
        f({ k: 'lf near', u: -38 + 40 * Math.sin(ph), l: 22 + 38 * (0.5 + 0.5 * Math.sin(ph - 1.3)) });
        f({ k: 'lf far', u: -38 + 40 * Math.sin(ph + 0.55), l: 22 + 38 * (0.5 + 0.5 * Math.sin(ph - 0.75)) });
        f({ k: 'lh near', u: 38 - 36 * Math.sin(ph), l: -22 - 30 * (0.5 + 0.5 * Math.sin(ph + 1.6)) });
        f({ k: 'lh far', u: 38 - 36 * Math.sin(ph + 0.55), l: -22 - 30 * (0.5 + 0.5 * Math.sin(ph + 2.15)) });
      });
      const sb = 3 * Math.sin(t * 2.6);
      slg.setAttribute('transform', `translate(0 ${sb.toFixed(1)})`);
      const q = (a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + 14; return `M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`; };
      reins[0].setAttribute('d', q([247, 104 + sb], [pos[0][0] - 5, pos[0][1] - 18]));
      reins[1].setAttribute('d', q([pos[0][0] + 56, pos[0][1] - 13], [pos[1][0] - 5, pos[1][1] - 18]));
      reins[2].setAttribute('d', q([pos[1][0] + 56, pos[1][1] - 13], [pos[2][0] - 5, pos[2][1] - 18]));

      // uchqunlar: chana yugurdagi va bug'ular tuyog'idan
      const rad = (ang * Math.PI) / 180, cs = Math.cos(rad), sn = Math.sin(rad);
      const toScr = (px, py) => [x + px * k * cs - py * k * sn, top + px * k * sn + py * k * cs];
      const emit = (px, py, n, spread) => {
        for (let j = 0; j < n; j++) {
          const [sx, sy] = toScr(px + rand(-spread, spread), py + rand(-4, 4));
          parts.push({ x: sx, y: sy, vx: rand(-1.4, 0.2), vy: rand(-0.4, 0.7), life: 1, d: rand(0.008, 0.018), s: rand(0.8, 3.2), c: pick(COLORS), ph: Math.random() * 6 });
        }
      };
      emit(30, 224, PERF.lite ? 1 : 3, 10); if (!PERF.lite) emit(150, 224, 2, 60);
      pos.forEach((p) => { if (Math.random() < 0.35) emit(p[0] - 30, p[1] + 50, 1, 20); });
      requestAnimationFrame(step);
    }
    function trail(now) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life -= p.d; if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.x += p.vx; p.y += p.vy; p.vy += 0.006;
        const a = p.life * (0.6 + 0.4 * Math.sin(now / 90 + p.ph));
        ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = p.c; ctx.strokeStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s * p.life, 0, 6.283); ctx.fill();
        if (p.s > 2.4) {        // 4 qirrali yulduzcha
          const r = p.s * 3 * p.life; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x - r, p.y); ctx.lineTo(p.x + r, p.y); ctx.moveTo(p.x, p.y - r); ctx.lineTo(p.x, p.y + r); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (flying || parts.length) requestAnimationFrame(trail);
      else { trailOn = false; ctx.clearRect(0, 0, cv.width, cv.height); }
    }
    function schedule() { setTimeout(() => { fly(); schedule(); }, rand(50000, 85000)); }
    setTimeout(fly, params.has('sleigh') ? 500 : 8000);
    schedule();
    return { fly };
  })();

  /* ══════════════════ 10b. "2027" mozaikasi ══════════════════ */
  const Mosaic = (() => {
    const cv = $('mosaicCv'), ctx = cv.getContext('2d');
    let tiles = [], running = false, t0 = 0, raf = 0, region = null;
    function loadImg(url) { return new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; }); }
    function thumbOf(img, size) {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
      return c;
    }
    async function start(cel) {
      stop();
      const photos = S.photos.filter((p) => p.kind !== 'video');
      if (!photos.length) return false;
      const list = photos.slice().sort(() => Math.random() - 0.5).slice(0, 48);
      const imgs = (await Promise.all(list.map((p) => loadImg(p.url)))).filter(Boolean);
      if (!imgs.length || cel.classList.contains('hidden')) return false;
      cel.classList.add('with-mosaic');
      const W = (cv.width = innerWidth), H = (cv.height = innerHeight);
      const yel = $('celYear');
      const r = { left: yel.offsetLeft + yel.offsetParent.offsetLeft * 0, top: yel.offsetTop, width: yel.offsetWidth, height: yel.offsetHeight };
      let el = yel.offsetParent, ox = 0, oy = 0;
      while (el && el !== cel) { ox += el.offsetLeft; oy += el.offsetTop; el = el.offsetParent; }
      r.left = yel.offsetLeft + ox; r.top = yel.offsetTop + oy;
      const text = (yel.textContent || '2027').trim();
      const m = document.createElement('canvas');
      m.width = Math.max(1, Math.round(r.width)); m.height = Math.max(1, Math.round(r.height));
      const mx = m.getContext('2d');
      const fam = '"Cinzel", "Arial Black", Impact, sans-serif';
      let fs = m.height * 1.02;
      mx.font = `900 ${fs}px ${fam}`;
      const tw = mx.measureText(text).width;
      if (tw > m.width * 0.96) { fs *= (m.width * 0.96) / tw; mx.font = `900 ${fs}px ${fam}`; }
      mx.fillStyle = '#000'; mx.textAlign = 'center'; mx.textBaseline = 'middle';
      mx.fillText(text, m.width / 2, m.height / 2 + fs * 0.04);
      const data = mx.getImageData(0, 0, m.width, m.height).data;
      const cell = Math.max(9, Math.round(fs / (PERF.lite ? 11 : 17)));
      const thumbs = imgs.map((i) => thumbOf(i, Math.min(128, cell * 2)));
      tiles = []; let n = 0;
      for (let y = cell / 2; y < m.height; y += cell) for (let x = cell / 2; x < m.width; x += cell) {
        if (data[(Math.floor(y) * m.width + Math.floor(x)) * 4 + 3] > 120) {
          const a = Math.random() * Math.PI * 2, dist = Math.max(W, H) * rand(0.55, 0.95);
          tiles.push({ tx: r.left + x - cell / 2, ty: r.top + y - cell / 2, sx: W / 2 + Math.cos(a) * dist, sy: H / 2 + Math.sin(a) * dist,
            rot: rand(-3, 3), delay: (x / m.width) * 1500 + rand(0, 700), th: thumbs[n++ % thumbs.length] });
        }
      }
      region = { r, cell };
      running = true; t0 = performance.now(); raf = requestAnimationFrame(frame);
      return true;
    }
    const easeOutBack = (p) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
    function frame(now) {
      if (!running) return;
      const t = now - t0, cell = region.cell, gap = Math.max(1, cell * 0.08);
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (const tl of tiles) {
        const p = Math.min(1, Math.max(0, (t - tl.delay) / 1300));
        if (p <= 0) continue;
        const e = easeOutBack(p), s = (cell - gap) * (0.4 + 0.6 * Math.min(1, p * 1.2));
        ctx.save();
        ctx.globalAlpha = Math.min(1, p * 2);
        ctx.translate(tl.sx + (tl.tx - tl.sx) * e + cell / 2, tl.sy + (tl.ty - tl.sy) * e + cell / 2);
        ctx.rotate(tl.rot * (1 - p));
        ctx.drawImage(tl.th, -s / 2, -s / 2, s, s);
        ctx.restore();
      }
      if (t > 2800) {       // tilla nur yugurishi
        const r = region.r, band = (((t - 2800) / 2800) % 1.6) - 0.3, bx = r.left + band * r.width;
        ctx.globalCompositeOperation = 'source-atop';
        const g = ctx.createLinearGradient(bx - r.width * 0.12, 0, bx + r.width * 0.12, 0);
        g.addColorStop(0, 'rgba(255,230,160,0)'); g.addColorStop(0.5, 'rgba(255,242,200,.55)'); g.addColorStop(1, 'rgba(255,230,160,0)');
        ctx.fillStyle = g; ctx.fillRect(r.left, r.top, r.width, r.height);
        ctx.fillStyle = 'rgba(255,200,90,.07)'; ctx.fillRect(r.left, r.top, r.width, r.height);
        ctx.globalCompositeOperation = 'source-over';
      }
      raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; cancelAnimationFrame(raf); ctx.clearRect(0, 0, cv.width, cv.height); $('celebrate').classList.remove('with-mosaic'); }
    return { start, stop };
  })();

  /* ══════════════════ 11. Server bilan aloqa ══════════════════ */
  function applyState(s, hint) {
    const known = new Set(S.photos.map((p) => p.id));
    const fresh = S.loaded ? s.photos.filter((p) => !known.has(p.id)) : [];
    const prevMusic = new Set(S.music.map((m) => m.id));
    const freshMusic = S.loaded ? s.music.filter((m) => !prevMusic.has(m.id)) : [];
    const knownG = new Set(S.greetings.map((g) => g.id));
    const freshG = S.loaded ? (s.greetings || []).filter((g) => !knownG.has(g.id)) : [];
    const curId = S.photos.length ? S.photos[cursor % S.photos.length].id : null;
    S.greetings = s.greetings || [];
    if (greetCursor >= S.greetings.length) greetCursor = 0;
    S.photos = s.photos; S.music = s.music; S.bot = s.bot; S.settings = Object.assign(S.settings, s.settings || {});
    // kursorni joyida saqlash
    if (curId != null) { const i = S.photos.findIndex((p) => p.id === curId); cursor = i >= 0 ? i : (S.photos.length ? cursor % S.photos.length : 0); }
    for (let i = priority.length - 1; i >= 0; i--) if (!S.photos.some((p) => p.id === priority[i])) priority.splice(i, 1);
    if (!S.loaded) {          // tungi himoya qayta yuklagan bo'lsa — joyidan davom etamiz
      try {
        const st = JSON.parse(LS.get('ny_state') || 'null');
        if (st && Date.now() - st.t < 15 * 60000 && S.photos.length) {
          const i = S.photos.findIndex((p) => p.id === st.photoId);
          if (i >= 0) cursor = (i + 1) % S.photos.length;
        }
      } catch (_) {}
      LS.del('ny_state');
    }
    S.loaded = true;

    $('titleText').textContent = S.settings.title || 'Happy New Year';
    const botName = S.bot && S.bot.username ? '@' + S.bot.username : null;
    $('hintText').innerHTML = botName
      ? `📸 Rasm, 🎬 video, 💌 tabrik va 🎵 musiqa yuboring: <b>${esc(botName)}</b>`
      : 'Rasm, video, tabrik va musiqani Telegram botga yuboring';
    $('emptyBot').textContent = botName ? '👉 ' + botName : '';
    renderQR(S.bot && S.bot.username);

    if (fresh.length) {
      fresh.forEach((p) => { priority.push(p.id); load(p); });
      wakeUp(2500);
    }
    if (freshG.length) { freshG.forEach((g) => greetPriority.push(g.id)); wakeUp(2500); }
    const hasContent = S.photos.length || S.greetings.length;
    const emptyShown = !$('empty').classList.contains('hidden');
    if ((hasContent && emptyShown) || (!hasContent && !emptyShown)) wakeUp(0);
    Music.onListChanged(freshMusic.length ? freshMusic[freshMusic.length - 1].id : null);
  }

  /* — Admin "Ekranda ko'rsatish" — */
  function showNow(type, id) {
    if (type === 'greeting') { if (S.greetings.some((g) => g.id === id)) { greetPriority.unshift(id); wakeUp(0); } return; }
    const p = S.photos.find((x) => x.id === id);
    if (!p) return;
    load(p).then(() => { forced = [Object.assign({}, p)]; wakeUp(0); });
  }
  /* — Televizor holatini admin oynasiga yuborish — */
  function reportStatus() {
    const it = current && current.items && current.items[0];
    const body = { lite: PERF.lite, up: Math.round((Date.now() - BOOT) / 60000), music: Music.status(), slide: it ? { kind: it.kind || 'photo', id: it.id } : null, photos: S.photos.length, greetings: S.greetings.length };
    fetch('/api/tv/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});
  }
  setInterval(reportStatus, 4000);

  /* — Botga kirish QR kodi — */
  let qrFor = null;
  function renderQR(username) {
    if (username === qrFor) return;
    qrFor = username;
    const card = $('qrCard');
    if (!username || !window.makeQR || params.has('noqr')) { card.classList.add('hidden'); document.body.classList.remove('has-qr'); return; }
    try {
      const q = window.makeQR('https://t.me/' + username);
      const n = q.size, pad = 2;
      let d = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.get(x, y)) d += `M${x + pad} ${y + pad}h1v1h-1z`;
      const svg = $('qrSvg');
      svg.setAttribute('viewBox', `0 0 ${n + pad * 2} ${n + pad * 2}`);
      svg.innerHTML = `<rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#0b1640"/>`;
      $('qrUser').textContent = '@' + username;
      card.classList.remove('hidden');
      document.body.classList.add('has-qr');
    } catch (e) { card.classList.add('hidden'); document.body.classList.remove('has-qr'); }
    if (current) layout(current.el, current.items);
  }

  let loadTimer = null, loading = false;
  async function loadState() {
    if (loading) { clearTimeout(loadTimer); loadTimer = setTimeout(loadState, 400); return; }
    loading = true;
    try {
      const r = await fetch('/api/state', { cache: 'no-store' });
      applyState(await r.json());
    } catch (e) { /* server vaqtincha ishlamayapti */ }
    loading = false;
  }
  const debouncedLoad = () => { clearTimeout(loadTimer); loadTimer = setTimeout(loadState, 250); };

  function connectEvents() {
    if (!window.EventSource) return;
    const es = new EventSource('/events');
    ['photo', 'music', 'greeting', 'update'].forEach((ev) => es.addEventListener(ev, debouncedLoad));
    es.addEventListener('command', (e) => {
      let d = {}; try { d = JSON.parse(e.data); } catch (_) {}
      switch (d.action) {
        case 'next': goNext(); break;
        case 'prev': goPrev(); break;
        case 'music-next': Music.next(); break;
        case 'music-pause': Music.pause(); break;
        case 'music-play': Music.play(); break;
        case 'fireworks': FX.show(12000); FX.confetti(180); break;
        case 'mosaic': celebrate('mosaic'); break;
        case 'sleigh': Sleigh.fly(); break;
        case 'music-prev': Music.prev(); break;
        case 'music-play-id': Music.playId(d.id); break;
        case 'show': showNow('photo', d.id); break;
        case 'show-greeting': showNow('greeting', d.id); break;
      }
    });
    es.onopen = debouncedLoad;   // qayta ulanganda holatni yangilash
  }


  /* ══════════════════ 12. Tungi himoya va tezlik nazorati ══════════════════ */
  const Guard = (() => {
    const RELOAD_H = params.has('reload') ? Math.max(0.01, Number(params.get('reload')) || 3.5) : 3.5;   // soat
    const g = { autoplayOk: false };
    let softAt = Date.now(), dueReload = false, errors = [];

    // — Kadr tezligini kuzatish: sekinlashsa avtomatik yengil rejim, butunlay qotsa — qayta yuklash —
    let ema = 16.7, lastT = performance.now(), slowSince = 0, deadSince = 0;
    function fpsLoop(now) {
      const dt = now - lastT; lastT = now;
      if (document.visibilityState === 'visible' && dt < 2000) {
        ema = ema * 0.95 + dt * 0.05;
        if (!PERF.lite && !PERF.forced) {
          if (ema > 40) { slowSince = slowSince || now; if (now - slowSince > 4000) enableLite('sekin (' + Math.round(1000 / ema) + ' fps)'); }
          else slowSince = 0;
        }
        if (ema > 160) { deadSince = deadSince || now; if (now - deadSince > 60000) { LS.set('ny_lite', '1'); reload('juda sekin', true); } }
        else deadSince = 0;
      }
      requestAnimationFrame(fpsLoop);
    }
    requestAnimationFrame(fpsLoop);

    function enableLite(why) {
      if (PERF.lite) return;
      PERF.lite = true; LS.set('ny_lite', '1');
      document.documentElement.classList.add('lite');
      Sky.setDensity(0.45);
      console.log('⚡ Yengil rejim yoqildi:', why);
    }

    // — Bayram paytida va video o'ynayotganda hech narsaga tegmaymiz —
    function busy() {
      const d = new Date(nowMs()), m = d.getMonth(), day = d.getDate(), h = d.getHours(), mi = d.getMinutes();
      const midnight = (m === 11 && day === 31 && h === 23 && mi >= 40) || (m === 0 && day === 1 && h === 0 && mi < 45);
      const video = current && current.items && current.items.some((p) => p.kind === 'video');
      return midnight || video || !$('celebrate').classList.contains('hidden') || !$('bigCount').classList.contains('hidden');
    }
    // — Yumshoq tozalash: sahifani qayta yuklamay xotirani bo'shatadi, musiqa uzilmaydi —
    function softReset() {
      const keep = new Set((current && current.items || []).map((p) => p.id));
      const pk = peek(); if (pk) keep.add(pk.id);
      [...cache.keys()].forEach((id) => { if (!keep.has(id)) dropCache(id); });
      [...stage.children].forEach((el) => { if (!current || el !== current.el) el.remove(); });
      const bg = $('photoBg'); while (bg.children.length > 1) bg.firstChild.remove();
      FX.clear(); Sky.reset();
      if (history.length > 10) history.splice(0, history.length - 10);
      errors = [];
      softAt = Date.now();
      console.log('🧹 Tungi himoya: xotira tozalandi');
    }
    // — To'liq qayta yuklash: faqat musiqa uzilmaydigan bo'lsa yoki boshqa iloj qolmasa —
    function canHardReload() {
      const m = Music.status();
      return !m.unlocked || g.autoplayOk || m.paused;
    }
    function reload(why, force) {
      if (busy() && !force) return false;
      if (!force && !canHardReload()) return false;
      try {
        const it = current && current.items && current.items[0];
        LS.set('ny_state', JSON.stringify({ t: Date.now(), photoId: it && it.kind !== 'greeting' ? it.id : null, why }));
      } catch (_) {}
      console.log('🔄 Tungi himoya: sahifa yangilanmoqda —', why);
      location.reload();
      return true;
    }
    // qo'shiq tugaganda — qayta yuklash uchun eng qulay payt
    window.__guardTrackEnd = () => (dueReload && !busy() && g.autoplayOk ? reload('rejali (qo\'shiqlar orasida)') : false);

    setInterval(() => {
      const now = Date.now();
      // 1) har 40 daqiqada yumshoq tozalash
      if (now - softAt > 40 * 60000 && !busy()) softReset();
      // 2) brauzer xotirasi to'lib borsa (Chrome) — darhol tozalash
      const pm = performance.memory;
      if (pm && pm.jsHeapSizeLimit && pm.usedJSHeapSize / pm.jsHeapSizeLimit > 0.7 && now - softAt > 60000 && !busy()) {
        softReset();
        if (pm.usedJSHeapSize / pm.jsHeapSizeLimit > 0.85) dueReload = true;
      }
      // 3) har ~3.5 soatda to'liq yangilanish (musiqa uzilmaydigan paytda)
      if (now - BOOT > RELOAD_H * 3600000) dueReload = true;
      if (dueReload && !busy()) {
        const m = Music.status();
        if (!m.unlocked || m.paused || (g.autoplayOk && m.mode !== 'track')) reload('rejali');
        // musiqa yangrayotgan bo'lsa — qo'shiq tugashini kutamiz (__guardTrackEnd), avtoplay bo'lmasa faqat yumshoq tozalash
        else if (!g.autoplayOk && now - softAt > 10 * 60000) { softReset(); dueReload = false; }
      }
      // 4) slayd-shou osilib qolsa — turtki, keyin qayta yuklash
      const expected = ((S.settings.slideSeconds || 9) * 1.35 + 40) * 1000;
      if ((S.photos.length || S.greetings.length) && !busy() && now - lastSlideAt > expected) {
        wakeUp(0);
        if (now - lastSlideAt > expected + 90000) reload('slayd-shou osilib qoldi', canHardReload());
      }
    }, 30000);

    // 5) ketma-ket ko'p xatolik — qayta yuklash
    window.addEventListener('error', () => {
      const now = Date.now();
      errors.push(now); errors = errors.filter((t) => now - t < 300000);
      if (errors.length > 25) reload('ko\'p xatolik', canHardReload());
    });
    return g;
  })();

  /* ══════════════════ Ishga tushirish ══════════════════ */
  (async function init() {
    buildGarland();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { buildGarland(); Music.refreshTitle(); if (current) layout(current.el, current.items); });
    tickClock();
    await loadState();
    connectEvents();
    setInterval(loadState, 20000);
    showLoop();
    const ok = params.has('nostart') ? true : await Music.tryAutostart();
    Guard.autoplayOk = ok && !params.has('nostart');
    if (!ok) needUnlock();
  })();
})();
