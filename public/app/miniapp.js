/* 🎄 Telegram Mini App — foydalanuvchi va admin oynasi */
(function () {
  'use strict';
  const tg = window.Telegram && window.Telegram.WebApp;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const st = { token: null, isAdmin: false, user: null, bot: null, tab: null, data: null, tv: null, sheetItem: null };

  // ─── Telegram sozlamalari ───
  if (tg) {
    try { tg.ready(); tg.expand(); } catch (_) {}
    try { tg.setHeaderColor('#5c0a1c'); tg.setBackgroundColor('#070c26'); } catch (_) {}
    try { tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } catch (_) {}
  }
  const haptic = (t) => { try { t === 'ok' ? tg.HapticFeedback.notificationOccurred('success') : t === 'err' ? tg.HapticFeedback.notificationOccurred('error') : tg.HapticFeedback.impactOccurred(t || 'light'); } catch (_) {} };
  function confirmBox(text) {
    return new Promise((res) => {
      if (tg && tg.showConfirm && tg.platform !== 'unknown') { try { tg.showConfirm(text, (ok) => res(!!ok)); return; } catch (_) {} }
      res(window.confirm(text));
    });
  }
  let toastT;
  function toast(text) {
    const t = $('toast'); t.textContent = text; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // girlyanda chiroqlari
  const lights = document.querySelector('.lights');
  ['#ff3048', '#ffd23f', '#2df07a', '#38b6ff', '#ff5fd2'].concat(['#ff3048', '#ffd23f', '#2df07a', '#38b6ff', '#ff5fd2', '#ff8a2b', '#2df07a']).forEach((c, i) => {
    const b = document.createElement('i'); b.style.background = c; b.style.boxShadow = `0 0 8px ${c}`; b.style.animationDelay = (i % 3) * -0.5 + 's'; lights.appendChild(b);
  });

  // ─── API ───
  const media = (u) => (u ? u + (u.includes('?') ? '&' : '?') + 't=' + st.token : '');
  async function api(path, body) {
    const opt = { headers: { 'X-Token': st.token || '' } };
    if (body !== undefined) { opt.method = 'POST'; opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    const r = await fetch(path, opt);
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && path !== '/api/app/auth') { await auth(); return api(path, body); }
    if (!r.ok) throw new Error(j.error || 'Xatolik');
    return j;
  }
  async function auth() {
    const initData = (tg && tg.initData) || '';
    const r = await fetch('/api/app/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Kirish xatosi');
    Object.assign(st, { token: j.token, isAdmin: j.isAdmin, user: j.user, bot: j.bot });
  }

  // ─── Yordamchilar ───
  const fmtDate = (d) => { if (!d) return ''; const x = new Date(d); return x.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' }) + ', ' + x.toTimeString().slice(0, 5); };
  const fmtDur = (s) => s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '';
  const emptyBox = (icon, title, text) => `<div class="empty"><div class="big">${icon}</div><b>${title}</b>${text}</div>`;
  const botHint = () => st.bot ? `<a style="color:var(--gold)" href="https://t.me/${esc(st.bot)}">@${esc(st.bot)}</a>` : 'botga';

  // ─── Tablar ───
  function tabsDef() {
    const d = st.data || {};
    if (st.isAdmin) return [
      ['control', '🎛 Boshqaruv'],
      ['photos', '📸 Rasm/Video', (d.photos || []).length],
      ['greet', '💌 Tabriklar', (d.greetings || []).length],
      ['music', '🎵 Musiqa', (d.music || []).length],
      ['people', '👥 Odamlar', (d.users || []).length],
    ];
    return [
      ['mphotos', '📸 Rasmlarim', (d.photos || []).length],
      ['mmusic', '🎵 Musiqalarim', (d.music || []).length],
      ['mgreet', '💌 Tabriklarim', (d.greetings || []).length],
    ];
  }
  function renderTabs() {
    const defs = tabsDef();
    if (!st.tab || !defs.some((t) => t[0] === st.tab)) st.tab = defs[0][0];
    $('tabs').innerHTML = defs.map(([id, label, n]) => `<button class="tab${id === st.tab ? ' on' : ''}" data-tab="${id}">${label}${n != null ? `<span class="n">${n}</span>` : ''}</button>`).join('');
  }
  $('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    st.tab = b.dataset.tab; haptic('light'); render(true);
  });

  // ─── Ko'rinishlar ───
  function tileHTML(p, opts) {
    const live = st.tv && st.tv.slide && st.tv.slide.kind !== 'greeting' && st.tv.slide.id === p.id;
    const bg = p.thumb ? `style="background-image:url('${media(p.thumb)}')"` : '';
    const tag = p.kind === 'video' ? `<span class="tag">${p.round ? '⭕' : '🎬'} ${fmtDur(p.duration)}</span>` : '';
    const play = p.kind === 'video' ? '<div class="play">▶</div>' : '';
    return `<div class="tile${p.round ? ' round' : ''}${live ? ' live' : ''}" data-open="${p.id}" ${bg}>${play}${tag}
      ${opts.who ? `<div class="who">${esc(p.from || '')}</div>` : ''}
      ${opts.del ? `<button class="del" data-del="photo:${p.id}" aria-label="O'chirish">🗑</button>` : ''}</div>`;
  }
  function photosView(list, isAll) {
    if (!list.length) return emptyBox('📸', isAll ? 'Hali rasm yo\'q' : 'Siz hali rasm yubormadingiz', `<br>Rasm, video yoki doira video xabarni ${botHint()} yuboring — u darhol televizorda chiqadi.`);
    const v = list.filter((p) => p.kind === 'video').length;
    return `<div class="section-title">${isAll ? 'Hamma yuborganlar' : 'Siz yuborganlar'} <small>${list.length - v} rasm · ${v} video</small></div>
      <div class="hint">Bosib ko'ring${isAll ? ', ekranga chiqaring' : ''} yoki 🗑 bilan o'chiring.</div>
      <div class="grid">${list.map((p) => tileHTML(p, { who: isAll, del: true })).join('')}</div>`;
  }
  function musicView(list, isAll) {
    if (!list.length) return emptyBox('🎵', 'Musiqa yo\'q', `<br>MP3 yoki M4A faylni ${botHint()} yuboring — fonda yangraydi.`);
    const tvTrack = st.tv && st.tv.music && st.tv.music.trackId;
    return `<div class="section-title">${isAll ? 'Pleylist' : 'Siz yuborgan qo\'shiqlar'} <small>${list.length} ta</small></div>` +
      list.map((m) => {
        const live = tvTrack === m.id;
        return `<div class="row${live ? ' live' : ''}">
          <div class="row-ico">${live ? '🔊' : '🎵'}</div>
          <div class="row-main"><div class="row-title">${esc(m.title)}</div><div class="row-sub">${esc(m.performer || '')}${m.performer ? ' · ' : ''}${isAll ? esc(m.from || '') : fmtDate(m.date)}</div></div>
          ${isAll ? `<button class="ibtn gold" data-act="music-play-id:${m.id}" aria-label="Ijro etish">▶</button>` : ''}
          <button class="ibtn red" data-del="music:${m.id}" aria-label="O'chirish">🗑</button>
        </div>`;
      }).join('');
  }
  function greetView(list, isAll) {
    const form = isAll ? '' : `<div class="card"><h3>✍️ Yangi tabrik yozish</h3>
      <textarea id="gtext" maxlength="280" placeholder="Yaqinlaringizga iliq so'zlar... ✨"></textarea>
      <div class="count"><span id="gcount">0</span>/280</div>
      <button class="btn primary block" id="gsend">💌 Ekranga yuborish</button></div>`;
    if (!list.length) return form + emptyBox('💌', 'Tabriklar yo\'q', `<br>Botga oddiy matn yozsangiz ham tabrik bo'lib ekranda chiqadi.`);
    const liveId = st.tv && st.tv.slide && st.tv.slide.kind === 'greeting' ? st.tv.slide.id : null;
    return form + `<div class="section-title">${isAll ? 'Hamma tabriklar' : 'Sizning tabriklaringiz'} <small>${list.length} ta</small></div>` +
      list.map((g) => `<div class="greet${liveId === g.id ? ' live' : ''}"><div class="greet-text">${esc(g.text).replace(/\n/g, '<br>')}</div>
        <div class="greet-foot"><div class="greet-from">${isAll ? '— ' + esc(g.from || '') : fmtDate(g.date)}</div>
        <div class="greet-acts">${isAll ? `<button class="ibtn gold" data-act="show-greeting:${g.id}" aria-label="Ekranda ko'rsatish">📺</button>` : ''}
        <button class="ibtn red" data-del="greeting:${g.id}" aria-label="O'chirish">🗑</button></div></div></div>`).join('');
  }
  function controlView() {
    const d = st.data, tv = st.tv, m = tv && tv.music;
    const paused = !m || m.paused || !m.unlocked;
    const v = d.photos.filter((p) => p.kind === 'video').length;
    const npTitle = m ? (m.unlocked ? esc(m.title || '—') : 'Televizorda hali OK bosilmagan') : '—';
    const npSub = !tv ? 'Televizor oflayn' : m && m.mode === 'synth' ? 'Kuy qutichasi (musiqa yuborilmagan)' : m && m.paused ? 'Pauza' : 'Yangramoqda';
    return `
    <div class="card">
      <h3>📺 Televizor <span class="tv" style="margin-left:auto"><span class="dot${tv ? ' on' : ''}"></span>${tv ? 'onlayn' : 'oflayn'}</span></h3>
      <div class="np"><div class="np-art${paused ? ' paused' : ''}"><i>🎶</i></div>
        <div style="min-width:0;flex:1"><div class="np-title">${npTitle}</div><div class="np-sub">${npSub}</div>
        ${tv ? `<div class="np-sub">${tv.lite ? '⚡ Yengil rejim' : '✨ To\'liq rejim'} · ${tv.up >= 60 ? Math.floor(tv.up / 60) + ' soat ' : ''}${tv.up % 60} daq ishlayapti</div>` : ''}</div></div>
      <div class="player">
        <button class="btn" data-act="music-prev" aria-label="Oldingi qo'shiq">⏮</button>
        <button class="btn primary" data-act="${paused ? 'music-play' : 'music-pause'}" aria-label="Ijro/pauza">${paused ? '▶' : '⏸'}</button>
        <button class="btn" data-act="music-next" aria-label="Keyingi qo'shiq">⏭</button>
      </div>
    </div>
    <div class="card"><h3>🖼 Slayd-shou</h3>
      <div class="btns c2"><button class="btn" data-act="prev">◀ Oldingi</button><button class="btn" data-act="next">Keyingi ▶</button></div>
      <div style="height:14px"></div>
      <div class="slider"><span>⏱</span><input type="range" id="secs" min="3" max="30" step="1" value="${d.settings.slideSeconds}"><b id="secsV">${d.settings.slideSeconds} s</b></div>
      <div style="height:12px"></div>
      <label class="selrow"><span>💌 Tabriklar</span>
        <select id="greetEvery">${[[0, 'Avto (tavsiya)'], [5, 'Har 5 slaydda'], [10, 'Har 10 slaydda'], [20, 'Har 20 slaydda'], [-1, 'Ko\'rsatilmasin']].map(([v, t]) => `<option value="${v}"${Number(d.settings.greetEvery || 0) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <div class="hint" style="padding-bottom:0">Avto: tabriklar rasmlar soniga qarab chiqadi, bitta tabrik 4 daqiqada bir martadan ko'p takrorlanmaydi. Yangi tabrik baribir darhol bir marta chiqadi.</div>
    </div>
    <div class="card"><h3>✨ Effektlar</h3>
      <div class="btns c3">
        <button class="btn fx" data-act="fireworks"><span>🎆</span>Salyut</button>
        <button class="btn fx" data-act="mosaic"><span>🧩</span>Mozaika</button>
        <button class="btn fx" data-act="sleigh"><span>🛷</span>Santa chanasi</button>
      </div>
    </div>
    <div class="card"><h3>📊 Statistika</h3>
      <div class="stats">
        <div class="stat"><b>${d.photos.length - v}</b><span>rasm</span></div>
        <div class="stat"><b>${v}</b><span>video</span></div>
        <div class="stat"><b>${d.greetings.length}</b><span>tabrik</span></div>
        <div class="stat"><b>${d.music.length}</b><span>qo'shiq</span></div>
      </div>
    </div>
    <div class="card"><h3>🧹 Tozalash</h3>
      <div class="hint">Diqqat: bu amallarni ortga qaytarib bo'lmaydi.</div>
      <div class="btns">
        <button class="btn danger" data-act="clear-photos">Barcha rasm va videolarni o'chirish</button>
        <button class="btn danger" data-act="clear-greetings">Barcha tabriklarni o'chirish</button>
        <button class="btn danger" data-act="clear-music">Barcha musiqani o'chirish</button>
      </div>
    </div>`;
  }
  function peopleView() {
    const list = st.data.users || [];
    if (!list.length) return emptyBox('👥', 'Hali hech kim yo\'q', '');
    return `<div class="section-title">Botdan foydalanganlar <small>${list.length} kishi</small></div>
      <div class="hint">👑 tugmasi bilan boshqa odamni ham admin qilishingiz mumkin.</div>` +
      list.map((u) => `<div class="row"><div class="row-ico">${u.admin ? '👑' : '🙂'}</div>
        <div class="row-main"><div class="row-title">${esc(u.name)}${u.id === st.data.me ? ' (siz)' : ''}</div>
        <div class="row-sub">${u.username ? '@' + esc(u.username) + ' · ' : ''}${u.items} ta yuborgan</div></div>
        ${u.id !== st.data.me ? `<button class="ibtn${u.admin ? ' gold' : ''}" data-admin="${u.id}" aria-label="Admin">${u.admin ? '👑' : '＋'}</button>` : ''}</div>`).join('');
  }

  function render(scrollTop) {
    renderTabs();
    const d = st.data; if (!d) return;
    let html = '';
    switch (st.tab) {
      case 'control': html = controlView(); break;
      case 'photos': html = photosView(d.photos, true); break;
      case 'greet': html = greetView(d.greetings, true); break;
      case 'music': html = musicView(d.music, true); break;
      case 'people': html = peopleView(); break;
      case 'mphotos': html = photosView(d.photos, false); break;
      case 'mmusic': html = musicView(d.music, false); break;
      case 'mgreet': html = greetView(d.greetings, false); break;
    }
    const focused = document.activeElement && document.activeElement.id === 'gtext';
    if (focused) return;      // yozayotgan bo'lsa, xalaqit bermaymiz
    const keep = $('gtext') ? $('gtext').value : '';
    $('view').innerHTML = html;
    if ($('gtext')) { $('gtext').value = keep; $('gcount').textContent = keep.length; }
    if (scrollTop) window.scrollTo({ top: 0 });
  }

  async function load() {
    let d;
    try { d = await api(st.isAdmin ? '/api/app/all' : '/api/app/me'); }
    catch (e) { if (st.isAdmin && /admin/i.test(e.message)) { st.isAdmin = false; $('role').classList.add('hidden'); return load(); } throw e; }
    if (d.isAdmin !== undefined && d.isAdmin !== st.isAdmin) { st.isAdmin = d.isAdmin; $('role').classList.toggle('hidden', !st.isAdmin); return load(); }
    st.data = d; st.tv = d.tv || st.tv;
    render(false);
  }

  // ─── Pastdan chiquvchi ko'rish oynasi ───
  function openSheet(p) {
    st.sheetItem = p;
    const mine = st.user && p.fromId === st.user.id;
    const prev = p.kind === 'video'
      ? `<div class="preview${p.round ? ' round' : ''}"><video src="${media(p.url)}" ${p.thumb ? `poster="${media(p.thumb)}"` : ''} controls playsinline autoplay ${p.round ? 'loop' : ''}></video></div>`
      : `<div class="preview"><img src="${media(p.url)}" alt=""></div>`;
    $('sheetContent').innerHTML = prev +
      `<div class="meta">${p.round ? '⭕ Doira video' : p.kind === 'video' ? '🎬 Video' : '📸 Rasm'} · <b>${esc(p.from || '')}</b> · ${fmtDate(p.date)}${p.caption ? `<br>“${esc(p.caption)}”` : ''}</div>
      <div class="btns">${st.isAdmin ? `<button class="btn primary" data-act="show:${p.id}">📺 Hozir ekranda ko'rsatish</button>` : ''}
      ${st.isAdmin || mine ? `<button class="btn danger" data-del="photo:${p.id}">🗑 O'chirish</button>` : ''}
      <button class="btn" data-close>Yopish</button></div>`;
    $('sheet').classList.remove('hidden');
    try { tg.BackButton.show(); } catch (_) {}
    haptic('light');
  }
  function closeSheet() {
    const v = $('sheetContent').querySelector('video'); if (v) v.pause();
    $('sheet').classList.add('hidden'); st.sheetItem = null;
    try { tg.BackButton.hide(); } catch (_) {}
  }
  if (tg && tg.BackButton) tg.BackButton.onClick(closeSheet);

  // ─── Amallar ───
  const DANGER = { 'clear-photos': 'Barcha rasm va videolar o\'chiriladi. Rozimisiz?', 'clear-greetings': 'Barcha tabriklar o\'chiriladi. Rozimisiz?', 'clear-music': 'Barcha musiqa o\'chiriladi. Rozimisiz?' };
  const DONE = { fireworks: '🎆 Salyut!', mosaic: '🧩 Mozaika ekranda', sleigh: '🛷 Santa uchib ketdi!', next: '➡️ Keyingi slayd', prev: '⬅️ Oldingi slayd', 'music-next': '⏭ Keyingi qo\'shiq', 'music-prev': '⏮ Oldingi qo\'shiq', 'music-pause': '⏸ Pauza', 'music-play': '▶ Davom etmoqda', 'music-play-id': '🎵 Televizorda yangramoqda', show: '📺 Ekranga chiqdi', 'show-greeting': '📺 Ekranga chiqdi' };
  async function doAction(spec) {
    const [action, id] = spec.split(':');
    if (DANGER[action] && !(await confirmBox(DANGER[action]))) return;
    try {
      await api('/api/app/control', { action, id: id ? Number(id) : undefined });
      haptic(DANGER[action] ? 'ok' : 'medium');
      toast(DONE[action] || '✅ Bajarildi');
      if (action === 'show') closeSheet();
      setTimeout(refresh, action.startsWith('music') ? 900 : 300);
    } catch (e) { haptic('err'); toast('⚠️ ' + e.message); }
  }
  async function doDelete(spec) {
    const [type, id] = spec.split(':');
    const what = { photo: 'Bu rasm/video', music: 'Bu qo\'shiq', greeting: 'Bu tabrik' }[type];
    if (!(await confirmBox(`${what} o'chirilsinmi? Televizordan ham olib tashlanadi.`))) return;
    try {
      await api('/api/app/delete', { type, id: Number(id) });
      haptic('ok'); toast('🗑 O\'chirildi');
      if (st.sheetItem) closeSheet();
      refresh();
    } catch (e) { haptic('err'); toast('⚠️ ' + e.message); }
  }
  document.addEventListener('click', (e) => {
    const t = e.target;
    const del = t.closest('[data-del]'); if (del) { e.stopPropagation(); return doDelete(del.dataset.del); }
    const act = t.closest('[data-act]'); if (act) return doAction(act.dataset.act);
    if (t.closest('[data-close]')) return closeSheet();
    const adm = t.closest('[data-admin]');
    if (adm) {
      const id = Number(adm.dataset.admin);
      const u = (st.data.users || []).find((x) => x.id === id);
      confirmBox(u && u.admin ? `${u.name} adminlikdan olinsinmi?` : `${u ? u.name : 'Bu odam'} admin qilinsinmi? U hamma narsani boshqara oladi.`).then(async (ok) => {
        if (!ok) return;
        try { await api('/api/app/control', { action: 'admin-toggle', id }); haptic('ok'); toast('✅ Saqlandi'); refresh(); } catch (er) { toast('⚠️ ' + er.message); }
      });
      return;
    }
    const open = t.closest('[data-open]');
    if (open) { const p = st.data.photos.find((x) => x.id === Number(open.dataset.open)); if (p) openSheet(p); return; }
    if (t.id === 'gsend') sendGreeting();
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'gtext') $('gcount').textContent = e.target.value.length;
    if (e.target.id === 'secs') $('secsV').textContent = e.target.value + ' s';
  });
  document.addEventListener('change', async (e) => {
    if (e.target.id === 'greetEvery') {
      try { await api('/api/app/control', { action: 'greetEvery', value: Number(e.target.value) }); haptic('ok'); toast('💌 Saqlandi'); } catch (er) { toast('⚠️ ' + er.message); }
      return;
    }
    if (e.target.id !== 'secs') return;
    try { await api('/api/app/control', { action: 'slideSeconds', value: Number(e.target.value) }); haptic('ok'); toast(`⏱ Har slayd ${e.target.value} soniya`); } catch (er) { toast('⚠️ ' + er.message); }
  });
  async function sendGreeting() {
    const el = $('gtext'); const text = el.value.trim();
    if (text.length < 3) { haptic('err'); toast('Tabrik juda qisqa'); return; }
    const b = $('gsend'); b.disabled = true;
    try { await api('/api/app/greeting', { text }); el.value = ''; el.blur(); haptic('ok'); toast('💌 Tabrigingiz ekranga chiqdi!'); refresh(); }
    catch (e) { toast('⚠️ ' + e.message); }
    b.disabled = false;
  }

  // ─── Yangilab turish ───
  let busy = false;
  async function refresh() { if (busy) return; busy = true; try { await load(); } catch (_) {} busy = false; }
  setInterval(() => { if (document.visibilityState === 'visible' && !st.sheetItem) refresh(); }, 6000);

  // ─── Boshlash ───
  (async function init() {
    try {
      await auth();
    } catch (e) {
      $('hello').textContent = 'Kirish imkoni bo\'lmadi';
      $('view').innerHTML = emptyBox('🔒', 'Bu oyna Telegram ichida ochiladi', `<br>Botdagi <b style="display:inline;color:var(--gold)">🎄 Boshqaruv</b> tugmasini bosing yoki /app yozing.<br><br><small>${esc(e.message)}</small>`);
      $('tabs').innerHTML = '';
      return;
    }
    $('hello').textContent = `Salom, ${st.user.name}! ✨`;
    $('role').classList.toggle('hidden', !st.isAdmin);
    try { await load(); } catch (e) { $('view').innerHTML = emptyBox('😔', 'Yuklab bo\'lmadi', '<br>' + esc(e.message)); }
  })();
})();
