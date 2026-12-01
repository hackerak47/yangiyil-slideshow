🎄  YANGI YIL SLAYD-SHOU — TELEGRAM BOT + TELEVIZOR EKRANI  🎅
=====================================================================

Oila va do'stlar rasm/musiqani Telegram botga yuboradi -> rasm darhol
dasturxon yonidagi televizorda chiroyli slayd-shouda chiqadi, fonda musiqa yangraydi.


1-QADAM. Node.js o'rnating (bir marta)
---------------------------------------
  https://nodejs.org  ->  "LTS" versiyani yuklab, oddiy o'rnating.


2-QADAM. Telegram bot yarating (bir marta, 1 daqiqa)
-----------------------------------------------------
  1) Telegramda  @BotFather  ni oching
  2) /newbot  yozing, botga nom bering (masalan: Bizning Yangi Yil)
  3) username bering (oxiri "bot" bilan tugashi kerak, masalan: oilamiz_2027_bot)
  4) BotFather bergan TOKENni nusxalang (123456789:AAH... ko'rinishida)


3-QADAM. Ishga tushiring
-------------------------
  start.bat  ni ikki marta bosing.
  Birinchi marta token so'raladi — nusxalagan tokenni qo'ying va Enter bosing.
  (Token config.json fayliga saqlanadi, keyingi safar so'ralmaydi.)

  Oynada manzil chiqadi, masalan:
      Televizorda oching: http://192.168.1.25


4-QADAM. Televizorda oching
----------------------------
  * Televizor va kompyuter BIR XIL Wi-Fi/routerga ulangan bo'lsin.
  * Televizor brauzerida oynada ko'rsatilgan manzilni oching (http://192.168.x.x).
  * "Boshlash" tugmasini pultdagi OK bilan bosing — musiqa yoqiladi va ekran to'liq bo'ladi.
  * Ochilmasa: firewall-ochish.bat ni o'ng tugma -> "Run as administrator" bilan bir marta ishga tushiring.
  * Yana bir yo'l: kompyuterni HDMI kabel bilan televizorga ulang va http://localhost ni
    Chrome'da oching, F11 bosing (to'liq ekran).


BOTDAN FOYDALANISH
-------------------
  Botni oching -> /start bosing (birinchi /start bosgan kishi ADMIN bo'ladi).
  Bot havolasini (t.me/sizning_bot) oila guruhiga yuboring.

  📸 Rasm yuboring        -> darhol ekranda chiqadi ("✨ YANGI" belgisi va konfetti bilan)
                             Rasmga izoh (caption) yozsangiz, u rasm ostida chiroyli yoziladi.
  🎬 Video (30 soniyagacha) -> ekranda ovozi bilan ijro etiladi (musiqa shu payt pasayadi)
  💌 Oddiy matn yozing     -> chiroyli tabrik kartochkasi bo'lib chiqadi (har 3 slayddan keyin aylanadi)
  🎵 MP3/M4A yuboring     -> pleylistga qo'shiladi va darhol yangraydi
                             (musiqa bo'lmasa, ekranda "Jingle Bells" kuy qutichasi chalinadi)

  /rasmlar        nechta rasm, video va tabrik bor
  /albom          barcha rasm, video va tabriklar ZIP arxivda keladi (xotira uchun) 📦
                  Uydagi Wi-Fi'da:  http://KOMPYUTER-IP/albom.zip  — to'liq arxiv
  /mozaika        rasmlardan yig'ilgan "2027" mozaikasi ekranda 🧩
  /app            📱 boshqaruv oynasi (Mini App)
  /musiqa         pleylist
  /keyingi        keyingi qo'shiq
  /pauza /davom   musiqani to'xtatish / davom ettirish
  /keyingi_rasm   /oldingi_rasm — slaydni boshqarish
  /salyut         ekranda salyut 🎆
  /del_5          5-rasm/videoni o'chirish (o'zingiz yuborgan bo'lsa)
  /tdel_7         7-tabrikni o'chirish

  Admin uchun:
  /tozalash         barcha rasmlarni o'chirish
  /musiqa_tozalash  barcha musiqani o'chirish
  /tabrik_tozalash  barcha tabriklarni o'chirish
  /vaqt 12          har bir slayd necha soniya ko'rsatilsin


📱 TELEGRAM MINI APP (BOSHQARUV OYNASI)
----------------------------------------
  Botda chap pastdagi "🎄 Boshqaruv" tugmasini bosing yoki /app yozing.

  Oddiy foydalanuvchi:
    * O'zi yuborgan rasm, video, doira video, musiqa va tabriklarini ko'radi
    * Yoqmaganini 🗑 bilan o'chiradi (televizordan ham darhol yo'qoladi)
    * Shu yerning o'zidan yangi tabrik yozib yuborishi mumkin

  Admin (👑):
    * Hamma yuborgan rasm/video/tabrik/musiqani ko'radi va o'chiradi
    * "📺 Hozir ekranda ko'rsatish" — istalgan rasm yoki tabrikni darhol televizorga chiqaradi
    * Musiqa: ⏮ ⏯ ⏭, pleylistdan istalgan qo'shiqni ▶ bilan yoqish
    * Slaydlar: oldingi/keyingi, har slayd davomiyligi (3–30 soniya)
    * Effektlar: 🎆 salyut, 🧩 mozaika, 🛷 Santa chanasi
    * Televizor onlaynmi, hozir nima yangrayapti — jonli ko'rinadi
    * 👥 Odamlar: kim nechta yuborgan, boshqalarni admin qilish
    * Tozalash: barcha rasm/tabrik/musiqani o'chirish

  Qanday ishlaydi: Telegram Mini App faqat https manzilda ochiladi. start.bat birinchi
  ishga tushganda Cloudflare'ning bepul "cloudflared" dasturini yuklab oladi, server uni
  o'zi ishga tushiradi va https manzilni bot tugmasiga avtomatik qo'yadi. Hech qanday
  ro'yxatdan o'tish shart emas. Har safar server qayta ishga tushganda manzil yangilanadi —
  tugma ham avtomatik yangilanadi.

  Xavfsizlik: internetdan faqat Mini App ochiladi va u har bir kishini Telegram imzosi bilan
  tekshiradi. Televizor sahifasi faqat uydagi Wi-Fi'da ochiladi.


EKRAN IMKONIYATLARI
--------------------
  * 16:9 va 9:16 rasmlar avtomatik moslashadi; ikkita tik rasm keng ekranda yonma-yon chiqadi
  * Yog'ayotgan qor, yulduzlar, uchar yulduz, girlyanda chiroqlari, oy
  * Qo'l silkitayotgan Santa, archa, vaqti-vaqti bilan bug'ular tortgan chana uchib o'tadi
  * Yangi yilgacha sanoq; oxirgi 10 soniyada katta raqamlar,
    yarim tunda — rasmlaringizdan yig'ilgan "2027" mozaikasi va 90 soniyalik salyut! 🎆
  * Ekranda botga kirish QR kodi
  * Telegram'dagi doira shaklidagi video xabarlar televizorda ham doira bo'lib,
    aylanuvchi oltin halqa ichida ijro etiladi
  * Santa 3 ta bug'u tortgan chanada, orqasidan sehrli uchqunlar qoldirib uchib o'tadi
  * Tik ekranda (telefon yoki burilgan televizor) ham chiroyli ko'rinadi

  Klaviatura/pult: ← → slayd, M yoki Probel — musiqa pauza, N — keyingi qo'shiq,
                   F — to'liq ekran, S — salyut, Z — mozaika, C — chana
  Yarim tun sinovi: manzil oxiriga  ?midnight=15  qo'shing (15 soniyadan keyin "yangi yil" bo'ladi)


⚡ TEZLIK VA TUNGI HIMOYA
-------------------------
  * Avtomatik yengil rejim: televizor kuchsiz bo'lsa (yoki ekran sekinlashsa), og'ir effektlar
    (xiralik, soyalar) o'zi o'chadi, qor/salyut kamayadi. Dizayn deyarli o'zgarmaydi.
    Qaror eslab qolinadi. Majburan:  http://IP/?lite  (yengil)   http://IP/?full  (to'liq)
  * Juda katta rasmlar ekran o'lchamigacha kichraytirib ko'rsatiladi — xotira tejaladi.
  * Tungi himoya:
      - har 40 daqiqada xotira sahifani yangilamay tozalanadi (musiqa uzilmaydi)
      - ~3.5 soatda bir sahifa to'liq yangilanadi, lekin faqat musiqa uzilmaydigan paytda;
        rasmlar joyidan davom etadi
      - slayd-shou osilib qolsa yoki ekran butunlay qotsa — o'zi tiklanadi
      - 23:40–00:45 (yarim tun) va video o'ynayotganda hech narsaga tegmaydi
  * Mini App'dagi "Televizor" kartochkasida rejim (⚡/✨) va qancha vaqtdan beri ishlayotgani ko'rinadi.
  * Maslahat: Chrome'ni  --autoplay-policy=no-user-gesture-required  bayrog'i bilan ochsangiz,
    to'liq yangilanishdan keyin ham musiqa o'zi davom etadi.


MUAMMOLAR
----------
  * "80-port band" deb yozsa — server avtomatik 8080 portda ishlaydi, manzil http://192.168.x.x:8080 bo'ladi.
    80-portni Skype, IIS, XAMPP kabi dasturlar egallagan bo'lishi mumkin.
  * Telegram fayl cheklovi: bot 20 MB dan katta faylni yuklay olmaydi.
  * iPhone'dan "fayl" sifatida HEIC yuborilsa, ko'rinmaydi — oddiy rasm sifatida yuboring.
  * Kompyuter uyquga ketmasin: Sozlamalar -> Quvvat -> Uyqu: "Hech qachon".
  * Shriftlar internetdan yuklanadi — televizorda internet bo'lsa eng chiroyli ko'rinadi.
  * Hamma rasm va musiqa  data\  papkasida saqlanadi. Bayramdan keyin xotira uchun nusxa oling!

Yangi yilingiz muborak bo'lsin! ✨
