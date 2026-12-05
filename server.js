/*
 * 🎄 Yangi Yil Slayd-shou — server + Telegram bot
 * Hech qanday qo'shimcha paket kerak emas (faqat Node.js 18+).
 * Ishga tushirish:  node server.js   (yoki start.bat)
 */
'use strict';

const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const readline = require('readline');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const PHOTO_DIR = path.join(DATA_DIR, 'photos');
const MUSIC_DIR = path.join(DATA_DIR, 'music');
const VIDEO_DIR = path.join(DATA_DIR, 'videos');
const THUMB_DIR = path.join(DATA_DIR, 'thumbs');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const CONFIG_FILE = path.join(ROOT, 'config.json');

// ───────────────────────── Sozlamalar ─────────────────────────
const DEFAULT_CONFIG = {
  botToken: '',
  port: 80,
  fallbackPort: 8080,
  slideSeconds: 9,
  greetEvery: 0,      // tabriklar: 0 = avto, -1 = o'chiq, N = har N slaydda
  adminIds: [],
  title: 'Happy New Year',
  subtitle: 'Yangi yil muborak!',
  tunnel: true,       // Mini App uchun bepul HTTPS (Cloudflare)
  publicUrl: '',      // o'z domeningiz bo'lsa: https://...
};

function loadConfig() {
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8').replace(/^﻿/, '')); } catch (_) {}
  return Object.assign({}, DEFAULT_CONFIG, cfg);
}
function saveConfig() {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
}
let config = loadConfig();
const LISTEN_PORT = Number(process.env.PORT) || config.port || 80;
if (process.env.BOT_TOKEN && !config.botToken) config.botToken = process.env.BOT_TOKEN;

for (const d of [DATA_DIR, PHOTO_DIR, MUSIC_DIR, VIDEO_DIR, THUMB_DIR]) fs.mkdirSync(d, { recursive: true });

// ───────────────────────── "Ma'lumotlar bazasi" ─────────────────────────
let db = { nextId: 1, photos: [], music: [], greetings: [], users: {} };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); } catch (_) {}
let saveTimer = null;
function saveDb() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  }, 150);
}
function newId() { return db.nextId++; }

// ───────────────────────── Jonli yangilanish (SSE) ─────────────────────────
const clients = new Set();
function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data || {})}\n\n`;
  for (const res of clients) { try { res.write(msg); } catch (_) {} }
}
setInterval(() => broadcast('ping', { t: Date.now() }), 25000);

function publicState() {
  return {
    photos: db.photos.map(p => ({ id: p.id, kind: p.kind || 'photo', round: !!p.round, url: (p.kind === 'video' ? '/media/videos/' : '/media/photos/') + encodeURIComponent(p.file), from: p.from, caption: p.caption, date: p.date, duration: p.duration || 0 })),
    greetings: (db.greetings || []).map(g => ({ id: g.id, text: g.text, from: g.from, date: g.date })),
    music: db.music.map(m => ({ id: m.id, url: '/media/music/' + encodeURIComponent(m.file), title: m.title, performer: m.performer, from: m.from })),
    bot: botInfo ? { username: botInfo.username, name: botInfo.first_name } : null,
    settings: { slideSeconds: config.slideSeconds, greetEvery: config.greetEvery || 0, title: config.title, subtitle: config.subtitle },
  };
}

// ───────────────────────── HTTP server ─────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/mp4', '.zip': 'application/zip',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.oga': 'audio/ogg',
  '.opus': 'audio/ogg', '.wav': 'audio/wav', '.flac': 'audio/flac', '.woff2': 'font/woff2',
};

function sendFile(req, res, filePath, cacheable) {
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Topilmadi'); }
    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    const headers = {
      'Content-Type': type,
      'Accept-Ranges': 'bytes',
      'Cache-Control': cacheable ? 'public, max-age=31536000, immutable' : 'no-cache',
    };
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      let start = m && m[1] ? parseInt(m[1], 10) : 0;
      let end = m && m[2] ? parseInt(m[2], 10) : st.size - 1;
      if (m && !m[1] && m[2]) { start = st.size - parseInt(m[2], 10); end = st.size - 1; }
      if (start >= st.size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      end = Math.min(end, st.size - 1);
      res.writeHead(206, Object.assign(headers, { 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 }));
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(filePath, { start, end }).pipe(res);
    }
    res.writeHead(200, Object.assign(headers, { 'Content-Length': st.size }));
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
}

function safeJoin(base, rel) {
  const p = path.normalize(path.join(base, rel));
  return p.startsWith(base) ? p : null;
}

const server = http.createServer((req, res) => {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch (_) { res.writeHead(400); return res.end(); }
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch (_) { res.writeHead(400); return res.end(); }

  // Tashqaridan (Cloudflare tunnel orqali) faqat Mini App ochiq; televizor sahifasi faqat uy tarmog'ida
  const remote = !!req.headers['cf-connecting-ip'] || /trycloudflare\.com$/i.test(req.headers.host || '');
  if (pathname === '/app' ) { res.writeHead(302, { Location: '/app/' + url.search }); return res.end(); }
  if (pathname === '/app/') return sendFile(req, res, path.join(PUBLIC_DIR, 'app', 'index.html'), false);
  if (pathname.startsWith('/api/app/')) return handleAppApi(req, res, url, pathname);
  if (remote) {
    const okStatic = pathname.startsWith('/app/');
    const okMedia = pathname.startsWith('/media/') && sessionOf(req, url);
    if (!okStatic && !okMedia) { res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Bu sahifa faqat uy tarmog\'ida ochiladi 🎄'); }
  }
  if (pathname === '/api/tv/status' && req.method === 'POST') {
    return readBody(req).then(b => { tvStatus = Object.assign({}, b, { at: Date.now() }); json(res, 200, { ok: true }); }, () => json(res, 400, {}));
  }
  if (pathname.startsWith('/media/thumbs/')) {
    const f = safeJoin(THUMB_DIR, pathname.slice('/media/thumbs/'.length));
    return f ? sendFile(req, res, f, true) : (res.writeHead(403), res.end());
  }

  if (pathname === '/api/state') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(publicState()));
  }
  if (pathname === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 3000\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (pathname.startsWith('/media/photos/')) {
    const f = safeJoin(PHOTO_DIR, pathname.slice('/media/photos/'.length));
    return f ? sendFile(req, res, f, true) : (res.writeHead(403), res.end());
  }
  if (pathname.startsWith('/media/videos/')) {
    const f = safeJoin(VIDEO_DIR, pathname.slice('/media/videos/'.length));
    return f ? sendFile(req, res, f, true) : (res.writeHead(403), res.end());
  }
  if (pathname === '/albom.zip') {
    const parts = buildAlbumParts(Infinity);
    const buf = parts.length ? parts[0] : buildZip([]);
    res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Length': buf.length, 'Content-Disposition': 'attachment; filename="YangiYil-albom.zip"' });
    return res.end(buf);
  }
  if (pathname.startsWith('/media/music/')) {
    const f = safeJoin(MUSIC_DIR, pathname.slice('/media/music/'.length));
    return f ? sendFile(req, res, f, true) : (res.writeHead(403), res.end());
  }
  const rel = pathname === '/' ? 'index.html' : pathname.slice(1);
  const f = safeJoin(PUBLIC_DIR, rel);
  if (!f) { res.writeHead(403); return res.end(); }
  sendFile(req, res, f, false);
});

function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  }
  return out;
}

function listen(port, isFallback) {
  server.once('error', (err) => {
    if (!isFallback && (err.code === 'EACCES' || err.code === 'EADDRINUSE')) {
      console.log(`\n⚠️  ${port}-port band yoki ruxsat yo'q (${err.code}).`);
      console.log(`   80-port uchun start.bat ni "Administrator sifatida" ishga tushiring yoki port band qilgan dasturni (Skype, IIS, XAMPP) yoping.`);
      console.log(`   Hozircha ${config.fallbackPort}-port ishlatiladi.\n`);
      return listen(config.fallbackPort, true);
    }
    console.error('Server xatosi:', err.message);
    process.exit(1);
  });
  server.listen(port, () => {      // IPv4 + IPv6 (localhost ham, 127.0.0.1 ham ishlaydi)
    const suffix = port === 80 ? '' : ':' + port;
    console.log('\n🎄 ═══════════════════════════════════════════════════════');
    console.log('   YANGI YIL SLAYD-SHOU ishga tushdi!');
    console.log('   Shu kompyuterda:   http://localhost' + suffix);
    for (const ip of lanAddresses()) console.log('   Televizorda oching: http://' + ip + suffix);
    console.log('═══════════════════════════════════════════════════════ 🎅\n');
    console.log('   (To\'xtatish uchun shu oynani yoping yoki Ctrl+C bosing)\n');
    startTunnel(port);
    if (process.platform === 'win32' && !process.env.NO_OPEN) {
      try { require('child_process').exec('start "" "http://localhost' + suffix + '"'); } catch (_) {}
    }
  });
}

// ───────────────────────── Telegram bot ─────────────────────────
let botInfo = null;
const TG_BASE = process.env.TG_API_BASE || 'https://api.telegram.org';
const API = () => `${TG_BASE}/bot${config.botToken}`;

async function tg(method, params, timeoutMs = 30000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(`${API()}/${method}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params || {}), signal: ctrl.signal,
    });
    const j = await r.json();
    if (!j.ok) throw new Error(`${method}: ${j.description}`);
    return j.result;
  } finally { clearTimeout(t); }
}

function reply(chatId, text, extra) {
  return tg('sendMessage', Object.assign({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }, extra || {}))
    .catch(e => console.log('Javob yuborilmadi:', e.message));
}

// Internet bir zum uzilsa ham fayl yo'qolmasin: 4 marta, oraliqni oshirib qayta urinamiz
async function downloadTelegramFile(fileId, destDir, preferredExt) {
  const waits = [0, 2000, 5000, 12000];
  let lastErr;
  for (let i = 0; i < waits.length; i++) {
    if (waits[i]) await new Promise(r => setTimeout(r, waits[i]));
    try {
      return await downloadOnce(fileId, destDir, preferredExt);
    } catch (e) {
      lastErr = e;
      if (/file is too big|wrong file_id|file not found/i.test(e.message)) break;   // qayta urinish foydasiz
      console.log(`⚠️  Fayl yuklanmadi (${i + 1}/${waits.length}): ${e.message}${i + 1 < waits.length ? ' — qayta urinaman' : ''}`);
    }
  }
  throw lastErr;
}
async function downloadOnce(fileId, destDir, preferredExt) {
  const info = await tg('getFile', { file_id: fileId });
  if (!info.file_path) throw new Error('fayl yo\'li yo\'q');
  const ext = (path.extname(info.file_path) || preferredExt || '').toLowerCase();
  const name = Date.now() + '-' + crypto.randomBytes(4).toString('hex') + ext;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 120000);
  try {
    const r = await fetch(`${TG_BASE}/file/bot${config.botToken}/${info.file_path}`, { signal: ctrl.signal });
    if (!r.ok) throw new Error('yuklab olishda xato ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    if (info.file_size && buf.length < info.file_size) throw new Error('fayl to\'liq yuklanmadi');
    const tmp = path.join(destDir, name + '.part');
    await fsp.writeFile(tmp, buf);
    await fsp.rename(tmp, path.join(destDir, name));
    return name;
  } finally { clearTimeout(timer); }
}

function esc(s) { return String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
function displayName(u) {
  if (!u) return 'Mehmon';
  return [u.first_name, u.last_name].filter(Boolean).join(' ') || u.username || 'Mehmon';
}
function isAdmin(userId) { return config.adminIds.includes(userId); }

const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const AUDIO_EXT = { 'audio/mpeg': '.mp3', 'audio/mp3': '.mp3', 'audio/mp4': '.m4a', 'audio/x-m4a': '.m4a', 'audio/aac': '.aac', 'audio/ogg': '.ogg', 'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/flac': '.flac' };

// Albom (bir nechta rasm birga) uchun bitta javob
const albums = new Map();
function albumAck(msg, photo) {
  const key = msg.media_group_id;
  let a = albums.get(key);
  if (!a) { a = { chatId: msg.chat.id, ids: [], timer: null }; albums.set(key, a); }
  a.ids.push(photo.id);
  clearTimeout(a.timer);
  a.timer = setTimeout(() => {
    albums.delete(key);
    reply(a.chatId, `✅ <b>${a.ids.length} ta rasm</b> bayram ekraniga chiqdi! 🎄✨\n\nO'chirish uchun: ${a.ids.map(i => '/del_' + i).join(' ')}`);
  }, 1800);
}

async function addPhoto(msg, fileId, ext, thumbId) {
  const file = await downloadTelegramFile(fileId, PHOTO_DIR, ext);
  let thumb = null;
  if (thumbId && thumbId !== fileId) { try { thumb = await downloadTelegramFile(thumbId, THUMB_DIR, '.jpg'); } catch (_) {} }
  const photo = { id: newId(), file, thumb, from: displayName(msg.from), fromId: msg.from && msg.from.id, caption: (msg.caption || '').slice(0, 140), date: Date.now() };
  db.photos.push(photo);
  saveDb();
  broadcast('photo', { id: photo.id });
  console.log(`📸 Yangi rasm #${photo.id} — ${photo.from}`);
  if (msg.media_group_id) albumAck(msg, photo);
  else reply(msg.chat.id, `✅ Rasm bayram ekraniga chiqdi! 🎄✨\nHozir televizorda ko'rinadi.\n\nO'chirish: /del_${photo.id}`);
}

async function addVideo(msg, media, round) {
  const chatId = msg.chat.id;
  const dur = media.duration || 0;
  if (!round && dur > 31) return reply(chatId, `⏱ Video ${dur} soniya. Iltimos, <b>30 soniyagacha</b> bo'lgan qisqa video tabrik yuboring. 🎬`);
  if (media.file_size > 20 * 1024 * 1024) return reply(chatId, '⚠️ Video 20 MB dan katta (Telegram cheklovi). Qisqaroq yoki sifati pastroq video yuboring.');
  const mime = (media.mime_type || 'video/mp4').toLowerCase();
  const ext = mime.includes('webm') ? '.webm' : '.mp4';
  const file = await downloadTelegramFile(media.file_id, VIDEO_DIR, ext);
  let thumb = null;
  const th = media.thumbnail || media.thumb;
  if (th) { try { thumb = await downloadTelegramFile(th.file_id, THUMB_DIR, '.jpg'); } catch (_) {} }
  const v = { id: newId(), kind: 'video', round: !!round, thumb, file, duration: dur, from: displayName(msg.from), fromId: msg.from && msg.from.id, caption: (msg.caption || '').slice(0, 140), date: Date.now() };
  db.photos.push(v);
  saveDb();
  broadcast('photo', { id: v.id });
  console.log(`🎬 Yangi video #${v.id} — ${v.from} (${dur}s)`);
  reply(chatId, `${round ? '⭕ Doira video' : '🎬 Video'} tabrigingiz ekranga chiqdi! 🎄✨

O'chirish: /del_${v.id}`);
}

async function addGreeting(msg, text) {
  const chatId = msg.chat.id;
  const t = text.trim().replace(/\s+\n/g, '\n').slice(0, 280);
  if (t.length < 3) return reply(chatId, '💌 Tabrik juda qisqa. Bir-ikki iliq so\'z yozing! Yordam: /help');
  db.greetings = db.greetings || [];
  const g = { id: newId(), text: t, from: displayName(msg.from), fromId: msg.from && msg.from.id, date: Date.now() };
  db.greetings.push(g);
  saveDb();
  broadcast('greeting', { id: g.id });
  console.log(`💌 Yangi tabrik #${g.id} — ${g.from}`);
  reply(chatId, `💌 Tabrigingiz bayram ekraniga chiqdi! Rahmat! ✨\n\nO'chirish: /tdel_${g.id}`);
}

// ─── Xotira albomi: ZIP (siqmasdan, qo'shimcha paketsiz) ───
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function buildZip(files) {           // files: [{name, data(Buffer), date}]
  const locals = [], centrals = []; let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8'), crc = crc32(f.data);
    let d = new Date(f.date || Date.now()); if (!(d.getFullYear() >= 1980 && d.getFullYear() < 2100)) d = new Date();
    const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(0, 8);
    lh.writeUInt16LE(dosTime, 10); lh.writeUInt16LE(dosDate, 12); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(f.data.length, 18); lh.writeUInt32LE(f.data.length, 22); lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(0, 10);
    ch.writeUInt16LE(dosTime, 12); ch.writeUInt16LE(dosDate, 14); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(f.data.length, 20); ch.writeUInt32LE(f.data.length, 24); ch.writeUInt16LE(name.length, 28);
    ch.writeUInt32LE(offset, 42);
    locals.push(lh, name, f.data); centrals.push(ch, name);
    offset += 30 + name.length + f.data.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}
function albumFiles() {
  const out = [];
  db.photos.forEach((p, i) => {
    const dir = p.kind === 'video' ? VIDEO_DIR : PHOTO_DIR;
    try {
      const data = fs.readFileSync(path.join(dir, p.file));
      const who = String(p.from || 'mehmon').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 30) || 'mehmon';
      out.push({ name: `${String(i + 1).padStart(3, '0')}_${who}${path.extname(p.file)}`, data, date: p.date });
    } catch (_) {}
  });
  if (db.greetings && db.greetings.length) {
    const txt = '\uFEFF🎄 YANGI YIL TABRIKLARI 🎄\r\n\r\n' + db.greetings.map(g => `💌 ${g.from}:\r\n${g.text}\r\n`).join('\r\n');
    out.push({ name: 'Tabriklar.txt', data: Buffer.from(txt, 'utf8'), date: Date.now() });
  }
  return out;
}
function buildAlbumParts(maxBytes) {
  const files = albumFiles(), parts = []; let cur = [], size = 0;
  for (const f of files) {
    if (cur.length && size + f.data.length > maxBytes) { parts.push(buildZip(cur)); cur = []; size = 0; }
    cur.push(f); size += f.data.length + 100;
  }
  if (cur.length) parts.push(buildZip(cur));
  return parts;
}
async function sendAlbum(chatId) {
  if (!db.photos.length && !(db.greetings || []).length) return reply(chatId, '📭 Hali rasm yo\'q.');
  await reply(chatId, '📦 Xotira albomi tayyorlanmoqda... biroz kuting.');
  const parts = buildAlbumParts(45 * 1024 * 1024);   // Telegram cheklovi 50 MB
  for (let i = 0; i < parts.length; i++) {
    const fd = new FormData();
    fd.append('chat_id', String(chatId));
    fd.append('caption', `🎄 Yangi yil xotira albomi${parts.length > 1 ? ` (${i + 1}/${parts.length}-qism)` : ''} ✨`);
    fd.append('document', new Blob([parts[i]], { type: 'application/zip' }), parts.length > 1 ? `YangiYil-albom-${i + 1}.zip` : 'YangiYil-albom.zip');
    try {
      const r = await fetch(`${API()}/sendDocument`, { method: 'POST', body: fd });
      const j = await r.json();
      if (!j.ok) throw new Error(j.description);
    } catch (e) {
      console.log('Albom yuborilmadi:', e.message);
      return reply(chatId, '😔 Albomni yuborib bo\'lmadi: ' + esc(e.message));
    }
  }
  const ip = lanAddresses()[0];
  const port = server.address() && server.address().port;
  if (ip) reply(chatId, `💡 Uydagi Wi-Fi'da bo'lsangiz, to'liq albomni bu yerdan ham yuklab olasiz:\nhttp://${ip}${port === 80 ? '' : ':' + port}/albom.zip`);
}

async function addMusic(msg, media, fallbackExt) {
  const ext = AUDIO_EXT[media.mime_type] || fallbackExt || '.mp3';
  const file = await downloadTelegramFile(media.file_id, MUSIC_DIR, ext);
  const baseTitle = media.title || (media.file_name ? media.file_name.replace(/\.[^.]+$/, '') : 'Bayram qo\'shig\'i');
  const m = { id: newId(), file, title: baseTitle.slice(0, 80), performer: (media.performer || '').slice(0, 60), from: displayName(msg.from), fromId: msg.from && msg.from.id, date: Date.now() };
  db.music.push(m);
  saveDb();
  broadcast('music', { id: m.id, play: true });
  console.log(`🎵 Yangi musiqa #${m.id} — ${m.title}`);
  reply(msg.chat.id, `🎶 <b>${esc(m.title)}</b> pleylistga qo'shildi va hozir yangraydi!\n\nPleylist: /musiqa\nO'chirish: /mdel_${m.id}`);
}

const HELP = (u) => `🎅 <b>Assalomu alaykum, ${esc(u)}!</b>\n\nMen — <b>Yangi yil bayram ekrani</b> botiman. 🎄\n\n📸 <b>Rasm yuboring</b> — u darhol dasturxon yonidagi televizorda chiroyli slayd-shouda chiqadi (16:9 va 9:16 — ikkalasi ham bo'ladi).\n🎬 <b>Video tabrik</b> (30 soniyagacha) — ekranda ijro etiladi.\n💌 <b>Tabrik yozing</b> — oddiy matn yuborsangiz, ekranda chiroyli kartochka bo'lib chiqadi.\n🎵 <b>Musiqa yuboring</b> (mp3, m4a fayl) — fonda yangraydi.\n\n<b>Buyruqlar:</b>\n/rasmlar — nechta rasm bor\n/app — 📱 boshqaruv oynasi (yuborganlaringizni ko'rish va o'chirish)\n/albom — barcha rasmlar ZIP arxivda (xotira uchun) 📦\n/mozaika — rasmlardan "2027" mozaikasi\n/musiqa — pleylist\n/keyingi — keyingi qo'shiq\n/pauza, /davom — musiqani to'xtatish/davom ettirish\n/oldingi_rasm, /keyingi_rasm — slaydni boshqarish\n/salyut — ekranda salyut! 🎆\n/del_ID — o'zingiz yuborgan rasm/videoni o'chirish\n/tdel_ID — tabrikni o'chirish\n\n${botInfo ? '' : ''}Yangi yilingiz bilan! ✨`;

const ADMIN_HELP = `\n\n👑 <b>Admin buyruqlari:</b>\n/tozalash — barcha rasmlarni o'chirish\n/musiqa_tozalash — barcha musiqani o'chirish\n/tabrik_tozalash — barcha tabriklarni o'chirish\n/vaqt 12 — slayd davomiyligi (soniya)`;

async function handleCommand(msg, text) {
  const chatId = msg.chat.id;
  const uid = msg.from && msg.from.id;
  const cmd = text.split(/\s+/)[0].split('@')[0].toLowerCase();
  const arg = text.split(/\s+/).slice(1).join(' ');

  if (cmd === '/start' || cmd === '/help' || cmd === '/yordam') {
    if (config.adminIds.length === 0 && uid) {
      config.adminIds.push(uid); saveConfig();
      await reply(chatId, '👑 Siz birinchi foydalanuvchisiz — <b>admin</b> etib tayinlandingiz.');
    }
    return reply(chatId, HELP(displayName(msg.from)) + (isAdmin(uid) ? ADMIN_HELP : ''));
  }
  if (cmd === '/rasmlar') {
    const v = db.photos.filter(p => p.kind === 'video').length;
    return reply(chatId, `🖼 Ekranda <b>${db.photos.length - v}</b> ta rasm, <b>${v}</b> ta video va <b>${(db.greetings || []).length}</b> ta tabrik bor.`);
  }
  if (cmd === '/albom') return sendAlbum(chatId);
  if (cmd === '/app' || cmd === '/panel' || cmd === '/boshqaruv') {
    if (!appUrl()) return reply(chatId, '📱 Mini App hali tayyor emas: kompyuterda HTTPS tunnel ishga tushmagan. start.bat ni qayta ishga tushiring.');
    return reply(chatId, isAdmin(uid) ? '👑 Admin paneli — hamma narsani shu yerdan boshqaring:' : '📱 Yuborgan rasm, video, musiqa va tabriklaringiz shu yerda:', { reply_markup: { inline_keyboard: [[{ text: '🎄 Oynani ochish', web_app: { url: appUrl() } }]] } });
  }
  if (cmd === '/mozaika') { broadcast('command', { action: 'mosaic' }); return reply(chatId, '🧩 Ekranda "2027" mozaikasi! ✨'); }
  if (cmd === '/musiqa') {
    if (!db.music.length) return reply(chatId, '🎵 Hali musiqa yo\'q. Mp3 fayl yuboring! (Hozircha ekranda "Jingle Bells" kuy qutichasi chalinadi 🎶)');
    return reply(chatId, '🎶 <b>Pleylist:</b>\n' + db.music.map((m, i) => `${i + 1}. ${esc(m.title)}${m.performer ? ' — ' + esc(m.performer) : ''}  /mdel_${m.id}`).join('\n'));
  }
  if (cmd === '/keyingi') { broadcast('command', { action: 'music-next' }); return reply(chatId, '⏭ Keyingi qo\'shiq!'); }
  if (cmd === '/pauza') { broadcast('command', { action: 'music-pause' }); return reply(chatId, '⏸ Musiqa to\'xtatildi.'); }
  if (cmd === '/davom') { broadcast('command', { action: 'music-play' }); return reply(chatId, '▶️ Musiqa davom etmoqda.'); }
  if (cmd === '/keyingi_rasm') { broadcast('command', { action: 'next' }); return reply(chatId, '➡️'); }
  if (cmd === '/oldingi_rasm') { broadcast('command', { action: 'prev' }); return reply(chatId, '⬅️'); }
  if (cmd === '/salyut') { broadcast('command', { action: 'fireworks' }); return reply(chatId, '🎆🎇 Salyut!'); }

  let m;
  if ((m = /^\/(del|mdel|tdel)_(\d+)$/.exec(cmd))) {
    const type = { del: 'photo', mdel: 'music', tdel: 'greeting' }[m[1]];
    const r = removeItem(type, Number(m[2]), uid);
    return reply(chatId, r.ok ? '🗑 O\'chirildi.' : '⚠️ ' + r.error);
  }
  if (cmd === '/tozalash' || cmd === '/musiqa_tozalash' || cmd === '/tabrik_tozalash' || cmd === '/vaqt') {
    if (!isAdmin(uid)) return reply(chatId, 'Bu buyruq faqat admin uchun.');
    if (cmd === '/tozalash') {
      for (const p of db.photos) fsp.unlink(path.join(p.kind === 'video' ? VIDEO_DIR : PHOTO_DIR, p.file)).catch(() => {});
      db.photos = []; saveDb(); broadcast('update');
      return reply(chatId, '🧹 Barcha rasmlar o\'chirildi.');
    }
    if (cmd === '/tabrik_tozalash') {
      db.greetings = []; saveDb(); broadcast('update');
      return reply(chatId, '🧹 Barcha tabriklar o\'chirildi.');
    }
    if (cmd === '/musiqa_tozalash') {
      for (const x of db.music) fsp.unlink(path.join(MUSIC_DIR, x.file)).catch(() => {});
      db.music = []; saveDb(); broadcast('update');
      return reply(chatId, '🧹 Barcha musiqa o\'chirildi.');
    }
    const s = parseInt(arg, 10);
    if (!(s >= 3 && s <= 120)) return reply(chatId, 'Misol: /vaqt 10  (3–120 soniya)');
    config.slideSeconds = s; saveConfig(); broadcast('update');
    return reply(chatId, `⏱ Har bir slayd endi ${s} soniya ko'rsatiladi.`);
  }
  return reply(chatId, 'Bunday buyruq yo\'q. /help ni bosing.');
}

async function handleMessage(msg) {
  const chatId = msg.chat.id;
  trackUser(msg.from);
  try {
    if (msg.text && msg.text.startsWith('/')) return await handleCommand(msg, msg.text.trim());

    if (msg.photo && msg.photo.length) {
      const best = msg.photo[msg.photo.length - 1];
      const small = msg.photo.find(p => p.width >= 320) || best;
      return await addPhoto(msg, best.file_id, '.jpg', small.file_id);
    }
    if (msg.document) {
      const d = msg.document;
      const mime = (d.mime_type || '').toLowerCase();
      if (IMAGE_MIME.includes(mime)) {
        if (d.file_size > 20 * 1024 * 1024) return reply(chatId, '⚠️ Fayl 20 MB dan katta. Rasmni oddiy "rasm" sifatida yuboring.');
        const th = d.thumbnail || d.thumb;
        return await addPhoto(msg, d.file_id, '.' + mime.split('/')[1].replace('jpeg', 'jpg'), th && th.file_id);
      }
      if (/heic|heif/.test(mime) || /\.hei[cf]$/i.test(d.file_name || '')) {
        return reply(chatId, '⚠️ HEIC formatini televizor ko\'rsata olmaydi. Iltimos, rasmni oddiy <b>rasm</b> sifatida (fayl emas) yuboring.');
      }
      if (mime.startsWith('audio/') || /\.(mp3|m4a|aac|ogg|wav|flac)$/i.test(d.file_name || '')) {
        if (d.file_size > 20 * 1024 * 1024) return reply(chatId, '⚠️ Telegram botlar 20 MB dan katta faylni yuklay olmaydi. Kichikroq mp3 yuboring.');
        return await addMusic(msg, d, path.extname(d.file_name || '').toLowerCase());
      }
      if (mime === 'video/mp4' || mime === 'video/webm' || /\.(mp4|webm)$/i.test(d.file_name || '')) return await addVideo(msg, d);
      if (mime.startsWith('video/')) return reply(chatId, '🎬 Bu video formatini televizor ochmasligi mumkin. Videoni fayl emas, oddiy <b>video</b> sifatida yuboring.');
      return reply(chatId, 'Bu fayl turini qabul qila olmayman. Rasm, video (MP4), musiqa (MP3) yoki matnli tabrik yuboring. 🎄');
    }
    if (msg.audio) {
      if (msg.audio.file_size > 20 * 1024 * 1024) return reply(chatId, '⚠️ Telegram botlar 20 MB dan katta faylni yuklay olmaydi. Kichikroq mp3 yuboring.');
      return await addMusic(msg, msg.audio, '.mp3');
    }
    if (msg.voice) return await addMusic(msg, Object.assign({ title: 'Ovozli tabrik — ' + displayName(msg.from) }, msg.voice), '.ogg');
    if (msg.video) return await addVideo(msg, msg.video);
    if (msg.video_note) return await addVideo(msg, Object.assign({ mime_type: 'video/mp4' }, msg.video_note), true);
    if (msg.animation) return reply(chatId, '🎬 GIF emas, oddiy video yoki rasm yuboring. 🎄');
    if (msg.text) return await addGreeting(msg, msg.text);
  } catch (e) {
    console.log('Xabarni qayta ishlashda xato:', e.message);
    reply(chatId, /fetch failed|abort|network|ECONN|ETIMEDOUT|yuklab|to\'liq/i.test(e.message)
      ? '😔 Internet bilan muammo bo\'ldi, faylni 4 marta yuklashga urindim — bo\'lmadi. Bir daqiqadan keyin qaytadan yuboring.'
      : '😔 Xatolik yuz berdi, qaytadan urinib ko\'ring.');
  }
}

async function botLoop() {
  let offset = 0;
  for (;;) {
    try {
      const updates = await tg('getUpdates', { offset, timeout: 50, allowed_updates: ['message'] }, 65000);
      for (const u of updates) {
        offset = u.update_id + 1;
        if (u.message) await handleMessage(u.message);   // navbat bilan, tartib buzilmasin
      }
    } catch (e) {
      if (/Conflict/.test(e.message)) console.log('⚠️  Bot boshqa joyda ham ishlayapti (faqat bitta nusxa ishga tushiring).');
      else if (e.name !== 'AbortError') console.log('Telegram bilan aloqa xatosi:', e.message, '— 5 soniyadan keyin qayta urinaman');
      await new Promise(r => setTimeout(r, 5000));
    }
  }
}

async function startBot() {
  if (process.env.NO_BOT) { console.log('(NO_BOT: bot o\'chirilgan, faqat veb-sahifa)'); return; }
  if (typeof fetch !== 'function') {
    console.log('❌ Node.js versiyasi eski. https://nodejs.org dan LTS versiyani o\'rnating.');
    return;
  }
  for (;;) {
    try {
      botInfo = await tg('getMe');
      break;
    } catch (e) {
      if (/Unauthorized|Not Found/i.test(e.message)) {
        console.log('❌ Bot tokeni noto\'g\'ri. config.json dagi "botToken" ni tekshiring.');
        return;
      }
      console.log('Telegramga ulanib bo\'lmadi (' + e.message + '). 10 soniyadan keyin qayta urinaman...');
      await new Promise(r => setTimeout(r, 10000));
    }
  }
  console.log(`🤖 Bot ishlayapti: @${botInfo.username}  —  t.me/${botInfo.username}`);
  broadcast('update');
  tg('setMyCommands', { commands: [
    { command: 'start', description: 'Boshlash va yordam' },
    { command: 'rasmlar', description: 'Nechta rasm bor' },
    { command: 'musiqa', description: 'Pleylist' },
    { command: 'keyingi', description: 'Keyingi qo\'shiq' },
    { command: 'pauza', description: 'Musiqani to\'xtatish' },
    { command: 'davom', description: 'Musiqani davom ettirish' },
    { command: 'keyingi_rasm', description: 'Keyingi slayd' },
    { command: 'salyut', description: 'Ekranda salyut 🎆' },
    { command: 'mozaika', description: 'Rasmlardan 2027 mozaikasi 🧩' },
    { command: 'albom', description: 'Barcha rasmlar ZIP arxivda 📦' },
    { command: 'app', description: 'Boshqaruv oynasi (Mini App) 📱' },
  ] }).catch(() => {});
  try { await tg('deleteWebhook', {}); } catch (_) {}
  announceApp();
  botLoop();
}

async function askToken() {
  if (config.botToken || process.env.NO_BOT) return;
  console.log('\n🤖 Telegram bot tokeni hali kiritilmagan.');
  console.log('   1) Telegramda @BotFather ga kiring → /newbot → nom bering');
  console.log('   2) U bergan tokenni (masalan 123456:ABC-xyz...) shu yerga qo\'ying va Enter bosing.\n');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const token = await new Promise(r => rl.question('Bot tokeni: ', a => { rl.close(); r(a.trim()); }));
  if (!/^\d+:[\w-]{20,}$/.test(token)) {
    console.log('Token noto\'g\'ri ko\'rinadi. Keyinroq config.json faylida "botToken" ga yozishingiz mumkin. Hozir faqat veb-sahifa ishlaydi.');
    return;
  }
  config.botToken = token; saveConfig();
  console.log('✅ Token saqlandi (config.json).');
}

// ───────────────────────── Foydalanuvchilar ─────────────────────────
function trackUser(u) {
  if (!u || !u.id) return;
  db.users = db.users || {};
  const prev = db.users[u.id] || {};
  db.users[u.id] = { id: u.id, name: displayName(u), username: u.username || prev.username || '', first: prev.first || Date.now(), last: Date.now() };
  saveDb();
}

// ─── O'chirish (bot va Mini App uchun umumiy) ───
function removeItem(type, id, uid) {
  const lists = { photo: db.photos, music: db.music, greeting: db.greetings || [] };
  const list = lists[type];
  if (!list) return { error: 'Noto\'g\'ri tur' };
  const idx = list.findIndex(x => x.id === id);
  if (idx < 0) return { error: 'Topilmadi' };
  if (list[idx].fromId !== uid && !isAdmin(uid)) return { error: 'Faqat o\'zingiz yuborganini o\'chira olasiz' };
  const [x] = list.splice(idx, 1);
  if (type === 'photo') {
    fsp.unlink(path.join(x.kind === 'video' ? VIDEO_DIR : PHOTO_DIR, x.file)).catch(() => {});
    if (x.thumb) fsp.unlink(path.join(THUMB_DIR, x.thumb)).catch(() => {});
  }
  if (type === 'music') fsp.unlink(path.join(MUSIC_DIR, x.file)).catch(() => {});
  saveDb(); broadcast('update');
  return { ok: true };
}

// ───────────────────────── Telegram Mini App ─────────────────────────
const sessions = new Map();   // token -> { uid, exp }
function checkInitData(initData) {
  if (!initData || !config.botToken) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const dcs = [...p.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(config.botToken).digest();
  const calc = crypto.createHmac('sha256', secret).update(dcs).digest('hex');
  if (calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
  const authDate = Number(p.get('auth_date')) * 1000;
  if (!authDate || Date.now() - authDate > 7 * 24 * 3600 * 1000) return null;
  try { return JSON.parse(p.get('user')); } catch (_) { return null; }
}
function sessionOf(req, url) {
  const t = req.headers['x-token'] || url.searchParams.get('t');
  const s = t && sessions.get(t);
  if (!s || s.exp < Date.now()) return null;
  return s;
}
function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('katta')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
const mediaUrl = (p) => (p.kind === 'video' ? '/media/videos/' : '/media/photos/') + encodeURIComponent(p.file);
const thumbUrl = (p) => p.thumb ? '/media/thumbs/' + encodeURIComponent(p.thumb) : (p.kind === 'video' ? null : mediaUrl(p));
function itemView(p) {
  return { id: p.id, kind: p.kind || 'photo', round: !!p.round, url: mediaUrl(p), thumb: thumbUrl(p), from: p.from, fromId: p.fromId, caption: p.caption, date: p.date, duration: p.duration || 0 };
}
const musicView = (m) => ({ id: m.id, url: '/media/music/' + encodeURIComponent(m.file), title: m.title, performer: m.performer, from: m.from, fromId: m.fromId, date: m.date });
const greetView = (g) => ({ id: g.id, text: g.text, from: g.from, fromId: g.fromId, date: g.date });

let tvStatus = { at: 0 };

async function handleAppApi(req, res, url, pathname) {
  try {
    if (pathname === '/api/app/auth' && req.method === 'POST') {
      const body = await readBody(req);
      let user = checkInitData(body.initData);
      if (!user && process.env.APP_DEV_USER) user = JSON.parse(process.env.APP_DEV_USER);   // faqat sinov uchun
      if (!user) return json(res, 401, { error: 'Telegram orqali oching' });
      trackUser(user);
      if (config.adminIds.length === 0) { config.adminIds.push(user.id); saveConfig(); }
      const token = crypto.randomBytes(24).toString('hex');
      sessions.set(token, { uid: user.id, exp: Date.now() + 24 * 3600 * 1000 });
      return json(res, 200, { token, user: { id: user.id, name: displayName(user) }, isAdmin: isAdmin(user.id), bot: botInfo ? botInfo.username : null });
    }
    const s = sessionOf(req, url);
    if (!s) return json(res, 401, { error: 'Sessiya tugagan, oynani qayta oching' });
    const uid = s.uid, admin = isAdmin(uid);

    if (pathname === '/api/app/me') {
      return json(res, 200, {
        isAdmin: admin,
        photos: db.photos.filter(p => p.fromId === uid).map(itemView),
        music: db.music.filter(m => m.fromId === uid).map(musicView),
        greetings: (db.greetings || []).filter(g => g.fromId === uid).map(greetView),
      });
    }
    if (pathname === '/api/app/all') {
      if (!admin) return json(res, 403, { error: 'Faqat admin uchun' });
      const counts = {};
      for (const p of db.photos) counts[p.fromId] = (counts[p.fromId] || 0) + 1;
      for (const g of db.greetings || []) counts[g.fromId] = (counts[g.fromId] || 0) + 1;
      for (const m of db.music) counts[m.fromId] = (counts[m.fromId] || 0) + 1;
      const users = Object.values(db.users || {}).map(u => Object.assign({}, u, { items: counts[u.id] || 0, admin: isAdmin(u.id) })).sort((a, b) => b.items - a.items || b.last - a.last);
      return json(res, 200, {
        photos: db.photos.map(itemView).reverse(),
        music: db.music.map(musicView),
        greetings: (db.greetings || []).map(greetView).reverse(),
        users, settings: { slideSeconds: config.slideSeconds, greetEvery: config.greetEvery || 0 },
        tv: Date.now() - tvStatus.at < 20000 ? tvStatus : null,
        me: uid,
      });
    }
    if (pathname === '/api/app/status') {
      return json(res, 200, { tv: Date.now() - tvStatus.at < 20000 ? tvStatus : null });
    }
    if (req.method !== 'POST') return json(res, 404, { error: 'Yo\'q' });
    const body = await readBody(req);

    if (pathname === '/api/app/delete') {
      const r = removeItem(String(body.type), Number(body.id), uid);
      return json(res, r.ok ? 200 : 400, r);
    }
    if (pathname === '/api/app/greeting') {
      const t = String(body.text || '').trim().slice(0, 280);
      if (t.length < 3) return json(res, 400, { error: 'Tabrik juda qisqa' });
      const u = (db.users || {})[uid] || {};
      const g = { id: newId(), text: t, from: u.name || 'Mehmon', fromId: uid, date: Date.now() };
      db.greetings = db.greetings || []; db.greetings.push(g); saveDb();
      broadcast('greeting', { id: g.id });
      return json(res, 200, { ok: true, id: g.id });
    }
    if (pathname === '/api/app/control') {
      if (!admin) return json(res, 403, { error: 'Faqat admin uchun' });
      const a = String(body.action || ''), id = Number(body.id);
      const simple = ['next', 'prev', 'music-next', 'music-prev', 'music-pause', 'music-play', 'fireworks', 'mosaic', 'sleigh'];
      if (simple.includes(a)) { broadcast('command', { action: a }); return json(res, 200, { ok: true }); }
      if (a === 'show' || a === 'show-greeting' || a === 'music-play-id') { broadcast('command', { action: a, id }); return json(res, 200, { ok: true }); }
      if (a === 'greetEvery') {
        const v = Math.round(Number(body.value));
        if (!(v === -1 || v === 0 || (v >= 3 && v <= 100))) return json(res, 400, { error: 'Noto\'g\'ri qiymat' });
        config.greetEvery = v; saveConfig(); broadcast('update');
        return json(res, 200, { ok: true });
      }
      if (a === 'slideSeconds') {
        const v = Math.round(Number(body.value));
        if (!(v >= 3 && v <= 60)) return json(res, 400, { error: '3–60 soniya' });
        config.slideSeconds = v; saveConfig(); broadcast('update');
        return json(res, 200, { ok: true });
      }
      if (a === 'clear-photos') { for (const p of db.photos) { fsp.unlink(path.join(p.kind === 'video' ? VIDEO_DIR : PHOTO_DIR, p.file)).catch(() => {}); if (p.thumb) fsp.unlink(path.join(THUMB_DIR, p.thumb)).catch(() => {}); } db.photos = []; saveDb(); broadcast('update'); return json(res, 200, { ok: true }); }
      if (a === 'clear-music') { for (const m of db.music) fsp.unlink(path.join(MUSIC_DIR, m.file)).catch(() => {}); db.music = []; saveDb(); broadcast('update'); return json(res, 200, { ok: true }); }
      if (a === 'clear-greetings') { db.greetings = []; saveDb(); broadcast('update'); return json(res, 200, { ok: true }); }
      if (a === 'admin-toggle') {
        if (id === uid) return json(res, 400, { error: 'O\'zingizni o\'zgartira olmaysiz' });
        if (isAdmin(id)) config.adminIds = config.adminIds.filter(x => x !== id); else config.adminIds.push(id);
        saveConfig();
        return json(res, 200, { ok: true, admin: isAdmin(id) });
      }
      return json(res, 400, { error: 'Noma\'lum buyruq' });
    }
    return json(res, 404, { error: 'Yo\'q' });
  } catch (e) {
    return json(res, 400, { error: e.message });
  }
}

// ───────────────────────── HTTPS tunnel (Cloudflare) ─────────────────────────
let publicUrl = config.publicUrl || '';
const appUrl = () => publicUrl ? publicUrl.replace(/\/$/, '') + '/app/' : '';
async function announceApp() {
  if (!appUrl() || !botInfo) return;
  try {
    await tg('setChatMenuButton', { menu_button: { type: 'web_app', text: '🎄 Boshqaruv', web_app: { url: appUrl() } } });
    console.log('📱 Mini App tugmasi botga qo\'yildi: ' + appUrl());
    // Telegram eski tugmani eslab qolishi mumkin — adminlarga yangi tugmani yuboramiz
    for (const id of config.adminIds) {
      reply(id, '🔄 Boshqaruv oynasi yangilandi. Shu tugma orqali oching:', { reply_markup: { inline_keyboard: [[{ text: '🎄 Boshqaruvni ochish', web_app: { url: appUrl() } }]] } });
    }
  } catch (e) { console.log('Mini App tugmasini qo\'yib bo\'lmadi:', e.message); }
}
let tunnelFails = 0;
function startTunnel(port) {
  if (config.publicUrl || config.tunnel === false || process.env.NO_TUNNEL) { if (publicUrl) announceApp(); return; }
  const { spawn } = require('child_process');
  const local = path.join(ROOT, process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared');
  const bin = fs.existsSync(local) ? local : 'cloudflared';
  // http2 — ba'zi provayderlar QUIC (UDP) ni to'sadi, shunda tunnel ulanmay qoladi (Error 1033)
  const protocol = config.tunnelProtocol || 'http2';
  let child, pendingUrl = '', connected = false;
  try {
    child = spawn(bin, ['tunnel', '--no-autoupdate', '--protocol', protocol, '--url', `http://localhost:${port}`], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  } catch (e) { child = null; }
  if (!child) return console.log('ℹ️  cloudflared topilmadi — Mini App ishlamaydi (start.bat uni avtomatik yuklab oladi).');
  console.log('🌐 HTTPS tunnel ochilmoqda...');
  const onData = (d) => {
    const text = d.toString();
    // Faqat haqiqiy tunnel manzili (api.trycloudflare.com — Cloudflare'ning xizmat manzili, u emas!)
    const m = /https:\/\/(?!api\.)[a-z0-9]+(?:-[a-z0-9]+)+\.trycloudflare\.com/.exec(text);
    if (m) pendingUrl = m[0];
    if (/failed to (request|create) quick Tunnel|429 Too Many Requests|error code: 1015/i.test(text)) {
      console.log('⚠️  Cloudflare yangi tunnel bermadi (ko\'p urinish yoki tarmoq xatosi). Biroz kutib qayta urinaman...');
    }
    // Manzilni faqat tunnel haqiqatan ulangandan keyin e'lon qilamiz
    if (/Registered tunnel connection|Connection [a-f0-9-]+ registered/i.test(text) && pendingUrl && !connected) {
      connected = true; tunnelFails = 0;
      publicUrl = pendingUrl;
      console.log('🌐 HTTPS manzil ulandi: ' + publicUrl);
      announceApp();
    }
    if (/failed to dial|Unable to establish connection|ERR .*quic/i.test(text) && !connected) {
      console.log('⚠️  Tunnel ulanishida muammo: ' + text.trim().split('\n')[0].slice(0, 160));
    }
  };
  child.stdout.on('data', onData); child.stderr.on('data', onData);
  setTimeout(() => {      // ulanish xabari kelmasa ham, 40 soniyadan keyin manzilni sinab ko'ramiz
    if (!connected && pendingUrl) { connected = true; publicUrl = pendingUrl; console.log('🌐 HTTPS manzil (tekshirilmagan): ' + publicUrl); announceApp(); }
  }, 40000);
  child.on('error', () => console.log('ℹ️  cloudflared topilmadi — Mini App ishlamaydi. start.bat ni qayta ishga tushiring (u cloudflared.exe ni yuklab oladi).'));
  child.on('exit', (code) => {
    if (code === null) return;
    // har safar kutish vaqtini oshiramiz: 15 s → 30 s → 1 daq → … → 5 daq (Cloudflare cheklovidan qochish uchun)
    tunnelFails++;
    const wait = Math.min(300, 15 * Math.pow(2, tunnelFails - 1));
    console.log(`Tunnel to'xtadi, ${wait} soniyadan keyin qayta ulanadi...`);
    publicUrl = '';
    setTimeout(() => startTunnel(port), wait * 1000);
  });
  const kill = () => { try { child.kill(); } catch (_) {} };
  process.on('exit', kill);
  process.on('SIGINT', () => { kill(); process.exit(0); });
  process.on('SIGHUP', () => { kill(); process.exit(0); });
}


(async () => {
  await askToken();
  listen(LISTEN_PORT, false);
  if (config.botToken) startBot();
})();
