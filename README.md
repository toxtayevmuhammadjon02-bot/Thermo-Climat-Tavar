# Thermo Climat · React

O‘zbekcha va ruscha savdo hamda ombor dasturi. React, Vite va oddiy CSS bilan yozilgan. Ma’lumotlarni brauzerda saqlash uchun localStorage ishlatiladi. Python, PostgreSQL hamda alohida server talab qilinmaydi.

## Mac’da ochish

Tayyor dasturni ko‘rish uchun `dist/index.html` faylini Google Chrome’da oching. Internet kerak bo‘lmaydi. Asosiy papkadagi `index.html` fayli React loyihasi uchun ishlatiladi.

Kodni o‘zgartirib ishlash uchun quyidagilarni bajaring.

1. ZIP faylni ikki marta bosib oching.
2. VS Code’da **File → Open Folder** orqali `Thermo-Climat-Import` papkasini tanlang. Shu papkada `package.json` bor.
3. Node.js 22 yoki 24 o‘rnatilgan bo‘lsin. **Terminal → New Terminal** ni oching.
4. Quyidagi ikki buyruqni ketma-ket bajaring. Birinchi o‘rnatishda internet kerak.

```bash
npm install
npm run dev
```

Brauzer avtomatik ochiladi. Ochilmasa, terminaldagi Local havolasini bosing. Serverni to‘xtatish uchun Control + C ni bosing.

Agar oldingi nusxa `http://localhost:5175` da ishlayotgan bo‘lsa, avval o‘sha terminalda Control + C ni bosing. Yangi nusxa shu manzilda ochiladi. Saqlangan ma’lumotlar kerak bo‘lsa, bir xil Chrome profili va manzildan foydalaning. Importdan avval **Sozlamalar → Zaxirani yuklab olish** orqali nusxa saqlang.

## Narxlar katalogini yuklash

1. Administrator sifatida kiring. **Mahsulotlar → Excel import** tugmasini bosing.
2. Bitta `.xlsx` faylni yoki `Tovarlar_Excel.zip` arxivini tanlang. Loyiha kodi saqlangan ZIP faylni tanlamang.
3. Fayldagi narx turiga qarab **Diler narxi**, **Ulgurji** yoki **Chakana** ni tanlang. Narx turi bir vaqtda tanlangan barcha kataloglarga qo‘llanadi. Turlicha bo‘lsa, ularni alohida yuklang.
4. Faqat «Количество» ustunida haqiqiy ombor qoldig‘i berilgan bo‘lsa, shu katakchani belgilang. Aks holda yangi mahsulotlarning qoldig‘i 0 bo‘ladi.
5. Yangi va yangilanadigan mahsulotlar sonini tekshiring. **Import qilish** ni bosing. Narxi ko‘rsatilmagan yangi mahsulotlar uchun narxni **Tahrirlash** orqali kiriting.

Dastur birinchi varaqdagi «Номер товара», «Наименование товара» va «Цена за единицу» sarlavhalarini taniydi. «Количество» ixtiyoriy. Jadvalda maxsus ustunlar bo‘lmasa, yangi mahsulot kategoriyasiga fayl nomi, o‘lchov birligiga dona yoziladi. Bir xil nomdagi turli artikullarni saqlash mumkin. Artikul qayta yuklansa mahsulot yangilanadi, qoldig‘i saqlanadi. Bir xil artikul bir importda ikki marta kelsa yoki shtrix-kod boshqa mahsulotga tegishli bo‘lsa, dastur xato qatorini ko‘rsatadi va importni bekor qiladi.

Har bir XLSX fayl 5 MB gacha. Bitta importda ko‘pi bilan 100 ta XLSX fayl, jami 20 MB va 10 000 ta mahsulot qabul qilinadi.

## Demo hisoblar

Hisobni tanlab, **Kirish** ni bosing. Maydonlar avtomatik to‘ladi.

| Rol | Login | Parol |
| --- | --- | --- |
| Administrator | admin | admin123 |
| Sotuvchi | sotuvchi | savdo123 |

Administrator barcha bo‘limlarni ko‘radi. Sotuvchi savdo qilishi, qoldiqni ko‘rishi va mijozlardan to‘lov olishi mumkin. Rollar faqat interfeysdagi imkoniyatlarni ajratadi. Hisoblar kodda ochiq turadi. Haqiqiy maxfiy ma’lumotlarni kiritmang.

## Birinchi sotuv

1. Birinchi kirishda barcha ro‘yxatlar bo‘sh. **Ombor qoldig‘i → Mahsulot qo‘shish** ni bosing. Mahsulot nomi, artikuli, diler narxi va boshlang‘ich qoldig‘ini kiriting. **Saqlash** ni bosing. Shartli dollar kursini **Sozlamalar** bo‘limida o‘zgartiring.
2. **Yangi sotuv** ni oching. Mahsulot kartasini bosing yoki nomi, artikuli, shtrix-kodi bilan qidiring.
3. Miqdorni tanlang. To‘liq to‘lov uchun **To‘langan** maydonini bo‘sh qoldiring. Qarzga sotish uchun mijozni tanlang va haqiqiy to‘lov miqdorini yozing. **Qarzga** tugmasi nol kiritadi.
4. **Sotuvni yakunlash** ni bosing. **Sotuvlar tarixi** orqali chekni ko‘rish va chop etish mumkin. Administrator sotuvni bekor qilganda qoldiq va qarz qayta hisoblanadi.

## Mahsulot va ombor

- **Mijozlar va qarzlar → Qo‘shish** orqali yangi mijozni kiriting. Faqat ism majburiy.
- **Mahsulotlar → Qo‘shish** orqali diler narxini, birlikni va boshlang‘ich qoldiqni kiriting. Ulgurji narx diler narxini 0,8 ga, chakana narx esa 0,64 ga bo‘lish orqali hisoblanadi.
- **Mahsulot kirimi** yangi partiyani qabul qiladi. Kirim bekor qilinganda diler narxi avtomatik qaytarilmaydi.
- **Mahsulotlar → Namuna fayl** orqali Excel shablonini oling. Ustunlar sarlavhalarini saqlang. Mavjud artikul yangilanadi. Boshlang‘ich qoldiq faqat yangi artikulga yoziladi.
- **Sozlamalar → Bo‘sh ombordan boshlash** joriy ro‘yxatlarni tasdiqdan keyin tozalaydi. Avval zaxira nusxa oling.

## Ma’lumotlarni saqlash

Oldingi demo nusxaning yozuvlari bu versiyaga avtomatik ko‘chmaydi. Bu bir brauzerda sinab ko‘rish va o‘rganish uchun mo‘ljallangan mahalliy versiya. Eski PostgreSQL bazasiga ulanmaydi. Kompyuterlar o‘rtasida avtomatik sinxronlash va haqiqiy foydalanuvchi autentifikatsiyasi yo‘q.

- HTML fayl va Vite manzili alohida xotiradan foydalanadi. Fayl joyi, brauzer yoki port o‘zgarsa, boshqa ma’lumotlar ko‘rinishi mumkin.
- Kerakli ma’lumotlarni **Sozlamalar → Zaxirani yuklab olish** orqali JSON faylga saqlang. Boshqa manzilda **Fayldan tiklash** ni tanlang. Tasdiqlash mavjud ma’lumotlarning o‘rnini bosadi.
- Brauzer xotirasi cheklangan. Uni tozalasangiz yoki maxfiy oynani yopsangiz, ma’lumotlar yo‘qolishi mumkin. Avtomatik zaxiralash yo‘q.

## Kodni o‘rganish

| Fayl | Vazifasi |
| --- | --- |
| `src/main.jsx` | React’ni ishga tushiradi |
| `src/App.jsx` | Hisob, til, savat va umumiy holatni boshqaradi |
| `src/components/Layout.jsx` | Menyu va sahifalar o‘rtasida o‘tishni boshqaradi |
| `src/pages/Login.jsx` | Login va parolni tekshiradi |
| `src/pages/Products.jsx` | Mahsulotlar ro‘yxati va qo‘shish formasi |
| `src/pages/NewSale.jsx` | Sotuv oynasi |
| `src/data/initial.js` | Kirish hisoblari va bo‘sh ro‘yxatlar |
| `src/data/storage.js` | Brauzerga saqlash va zaxirani tekshirish |
| `src/data/catalog.js` | Excel va ZIP importi, ustunlarni aniqlash va narxlarni o‘qish |
| `src/data/inventory.js` | Mahsulotlar, narx, ombor va xarajatlar |
| `src/data/trade.js` | Sotuv, kirim va qarz hisobi |
| `src/data/report.js` | Hisobot va grafik uchun hisoblar |
| `src/i18n.js` | O‘zbekcha va ruscha matnlar |

Hisob-kitoblarni tekshirish uchun `npm test` buyrug‘ini ishlating. O‘zgarishlardan keyin `npm run build` buyrug‘i yangi `dist/index.html` faylini tayyorlaydi.
