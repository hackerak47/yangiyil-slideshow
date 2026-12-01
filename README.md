# 🎄 Yangi yil slayd-shou — Telegram bot + Mini App + TV ekran

Oila va do'stlar Telegram botga rasm, video, doira video, musiqa va tabrik yuboradi. Hammasi bayram dasturxoni yonidagi **televizorda** chiroyli slayd-shou bo'lib chiqadi. Boshqaruv **Telegram Mini App** orqali bo'ladi.

## Imkoniyatlar

**📺 Televizor ekrani** (`http://kompyuter-ip`)
- 16:9 va 9:16 rasmlar avtomatik moslashadi; ikkita tik rasm yonma-yon chiqadi
- 🎬 Videolar ovozi bilan ijro etiladi (shu payt musiqa pasayadi), ⭕ **doira video xabarlar doira shaklida** chiqadi
- 💌 Tabrik kartochkalari, 🎵 fon musiqasi (yo'q bo'lsa "Jingle Bells" sintezi)
- Qor, girlyanda, oy, Santa, archa, uchib o'tuvchi Santa chanasi va bug'ular
- Yangi yilgacha sanoq → yarim tunda rasmlardan yig'ilgan **"2027" mozaikasi** va salyut
- Botga kirish uchun QR kod

**🤖 Telegram bot** — rasm, video, doira video, mp3, matnli tabrik qabul qiladi. `/albom` barcha xotiralarni ZIP qilib yuboradi.

**📱 Telegram Mini App** (`/app/`)
- **Foydalanuvchi:** o'zi yuborgan rasm/video/musiqa/tabriklarni ko'radi, o'chiradi, yangi tabrik yozadi
- **Admin:** hammasini ko'radi va o'chiradi, "Ekranda ko'rsatish", musiqa ⏮⏯⏭, istalgan qo'shiqni yoqish, slayd tezligi, salyut/mozaika/chana effektlari, televizor holati jonli, odamlarni admin qilish

## O'rnatish (Windows)

1. [Node.js LTS](https://nodejs.org) o'rnating
2. Telegram'da [@BotFather](https://t.me/BotFather) → `/newbot` → tokenni oling
3. `start.bat` ni ishga tushiring, tokenni kiriting
4. Televizor brauzerida oynada ko'rsatilgan `http://192.168.x.x` manzilni oching

Mini App uchun HTTPS kerak: `start.bat` [cloudflared](https://github.com/cloudflare/cloudflared) ni yuklab oladi, server bepul tunnelni ochadi va bot menyusiga "🎄 Boshqaruv" tugmasini o'zi qo'yadi. O'z domeningiz bo'lsa, `config.json` da `"publicUrl"` ni yozing.

Tashqi paketlar shart emas — faqat Node.js 18+.

## Xavfsizlik

- `config.json` (bot tokeni) va `data/` (rasmlar) `.gitignore` da — repozitoriyga tushmaydi
- Mini App har bir so'rovni Telegram `initData` HMAC imzosi bilan tekshiradi
- Tunnel orqali faqat Mini App ochiq; televizor sahifasi va API faqat uy tarmog'ida

## Tuzilma

```
server.js              HTTP server, Telegram bot, Mini App API, tunnel
public/index.html      TV ekran (app.js, style.css, qr.js)
public/app/            Telegram Mini App (index.html, miniapp.js, miniapp.css)
config.example.json    sozlamalar namunasi
start.bat              Windows uchun ishga tushirish
```
