# Günaydın Yasin — Sabah raporu

_Son güncelleme: 8 Aralık 2026, gece oturumu_

## ⚠️ Önce bu: kod henüz GitHub'da değil

Oturumun GitHub token'ı geçersiz olduğu için repo oluşturulamadı ve push yapılamadı. **Tüm iş bu bulut oturumunun içinde, yerel git reposunda commit'li duruyor** (`main` dalı, 30+ commit). Konteyner kapanırsa kaybolabilir.

1. https://claude.ai/connect-github → GitHub'ı yeniden bağlayın (Claude GitHub App kurulu olsun).
2. GitHub'da boş, özel `bina-defteri` reposunu oluşturun.
3. **Bu oturuma** "repoyu bağla ve push et" yazın — gerisini ben yaparım.

iPhone'da denemek için kodun bilgisayarınızda olması gerekiyor; bu yüzden bu adım en öncelikli.

## Ne bitti (Faz 0–2 tamam, Faz 3 devam ediyor)

| Kod | Ne |
| --- | --- |
| Altyapı | Expo SDK 58, TypeScript strict, Expo Router, ESLint/Prettier, Jest (38 test geçiyor), tema (açık/koyu), 30 bileşen |
| DB | Supabase `bina-defteri` (Frankfurt): 15 tablo, RLS, 18 RPC, Storage; ~50 RLS/RPC kontrolü uzak projede geçti |
| GR-01 | E-posta + 6 haneli kod girişi, 60 sn sonra tekrar gönder, ilk girişte ad/soyad/telefon + KVKK onayı |
| GR-03 | Demo hesap ve dolu "Lale Apartmanı" (12 daire, 4 ay aidat, ödemeler, 2 onay bekleyen bildirim, giderler, duyurular, bir taşınma) |
| AP-01…04 | 3 adımlı kurulum sihirbazı (logo yükleme), toplu/tek daire ekleme, daireye özel aidat, apartman ayarları, apartman seçici |
| DV-01…04 | Davet oluştur + paylaş/kopyala/iptal, kodla ya da `binadefteri://davet/KOD` ile katılma, taşındı işaretleme, uygulamasız sakin |
| Sekmeler | Yönetici: Ana sayfa · Daireler · Kasa · Duyurular · Profil — Sakin: Ana sayfa · Geçmiş · Duyurular · Profil (iOS'ta yerel sekme çubuğu, SF Symbols) |
| AD-01 | Aylık aidat: tek dokunuşla oluşturma + ayarlarda açılırsa her ayın 1'inde otomatik (pg_cron, 03:05 UTC) |
| AD-02 | Ek borç (asansör, boya vb.): bir, birkaç ya da tüm dairelere |
| AD-03 | Tahsilat ekranı: tutar, yöntem, tarih, ödeyen; en eski borçtan başlayarak dağıtım, fazlası alacak; iptal (kayıt silinmez) |
| AD-04 | Sakin "Ödedim" + dekont fotoğrafı → yönetici Kasa'da onaylar/reddeder (neden yazar) |
| GD-01 | Gider ekleme (kategori, fiş fotoğrafı; özel depolama, 10 dk'lık imzalı bağlantı) |
| GD-02 | Kasa: ay seçimi, ay sonu bakiye, gider dağılımı çubukları; sakin "Kasa özeti" (yalnız toplamlar, ayarla açılır/kapanır) |
| DY-01 | Duyuru yaz: başlık, metin, fotoğraf (özel depolama), tüm apartman ya da seçili daireler, "Önemli" (üstte sabit) |
| Push | `send-push` Edge Function + token kaydı; izin, Duyurular ekranında gerekçeli kartla istenir (token için `eas init` gerekli, BLOCKERS) |
| DY-02 | Okundu takibi, Duyurular sekmesinde okunmamış rozeti, yönetimde "n/m kişi okudu" |
| DY-03 | Her duyuruda "…": uygunsuz içerik bildir, kişinin duyurularını gizle (Profil'den geri alınır), yönetim/yazar kaldırır |
| DY-04 | Daire detayında sakine duyuru yazma yetkisi ver/al |
| Bonus | Yönetici ana ekranı (ay tahsilatı, gecikenler), daire defteri, Kasa'da "Ödedim" onay/ret, sakin ana ekranı (borç, IBAN kopyala), Geçmiş |

Ekran görüntüleri (web önizleme, gerçek demo verisi): `docs/screenshots/combo1.png`, `combo2.png`, `combo3.png`, `yonetici-ana.png`, `combo4-kasa.png` (Kasa ve sakin kasa özeti), `combo5-duyuru.png` (duyuru akışı ve yazma).

## Nasıl denenir

Kod bilgisayarınıza geldikten sonra:

```bash
npm install
```

```bash
cp .env.example .env
```

`.env` içine Supabase URL'si ve publishable key'i yazın (Dashboard > Project Settings > API; proje `ymsvhjrecyfnoibihmef`).

```bash
npx expo start
```

iPhone'da **Expo Go** (SDK 58) ile QR kodunu okutun.

- **Demo yönetici:** e-posta `demo@binadefteri.app`, kod `246810` (e-posta gelmez, kodu doğrudan yazın).
- **Kendi e-postanızla:** aşağıdaki Supabase e-posta şablonu ayarı yapılınca kod gelir.
- **Davet akışını denemek:** demo hesapta Daireler → bir daire → "Sakin davet et" → kodu kopyalayın; ikinci bir hesapla Profil/Başlangıç → "Davet kodum var".

Kontroller: `npx tsc --noEmit`, `npm run lint`, `npm test` — hepsi temiz.

## Sizden beklenenler (ayrıntı `docs/BLOCKERS.md`)

1. **GitHub'ı bağlayın** (yukarıda) — en önemlisi.
2. **`npx eas-cli@latest init`** (2 dk) — push bildirimleri için proje kimliği; ayrıntı BLOCKERS.
3. **Supabase e-posta şablonu** (5 dk): Magic Link ve Confirm signup şablonuna `{{ .Token }}` ekleyin; gerçek kullanıcılar için kendi SMTP'nizi bağlayın.
4. `docs/QUESTIONS.md` — 9 varsayım (bundle ID, davet alan adı vb.); itirazınız varsa altına yazın.

## Sırada (Faz 3 — duyurular ve yayın)

AD-05 borç hatırlatma, GR-02 hesap silme, hukuki metinler, statik site, `eas.json`. Zamanlanmış devam görevleri bu oturuma kurulu (03:40 ve 08:50 UTC).

_Not: Gerçek iOS uygulamalarından ekran referansı aramak için UXKIN aracı bağlı ama arama ücretli plan istiyor (https://uxkin.com/choose-plan); bu gece kendi iOS tasarım kurallarımızla ilerledim._
