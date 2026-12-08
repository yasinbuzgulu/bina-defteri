# Günaydın Yasin — Sabah raporu

_Son güncelleme: 8 Aralık 2026, gece oturumu sonu — Faz 0–3 görev listesi tamam_

## ⚠️ Önce bu: kod henüz GitHub'da değil

Oturumun GitHub token'ı geçersiz olduğu için repo oluşturulamadı ve push yapılamadı. **Tüm iş bu bulut oturumunun içinde, yerel git reposunda commit'li duruyor** (`main` dalı, 40 commit). Konteyner kapanırsa kaybolabilir.

1. https://claude.ai/connect-github → GitHub'ı yeniden bağlayın (Claude GitHub App kurulu olsun).
2. GitHub'da boş, özel `bina-defteri` reposunu oluşturun.
3. **Bu oturuma** "repoyu bağla ve push et" yazın — gerisini ben yaparım.

**Yedek:** tüm geçmiş tek dosya olarak size gönderildi (`bina-defteri.bundle`). Bilgisayarınızda: `git clone bina-defteri.bundle bina-defteri`, sonra `git remote set-url origin <yeni repo>` ve `git push -u origin main`.

iPhone'da denemek için kodun bilgisayarınızda olması gerekiyor; bu yüzden bu adım en öncelikli.

## Ne bitti (Faz 0–3 tamam)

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
| AD-05 | Borç hatırlatma: pg_cron her gün 09:10 (TR), son ödemeden 3 gün önce ve 5 gün sonra, kişi başı ayda en fazla 2; Apartman ayarlarından açılır/kapanır |
| GR-02 | Profil > Hesabı sil: kişisel bilgiler silinir, defterde "Silinmiş kullanıcı" kalır; başka üyesi olan apartmanın yöneticisi önce devretmeli (QUESTIONS #10); test uzak projede geçti |
| Hukuki | Gizlilik politikası, KVKK aydınlatma, kullanım şartları (uygulamada Profil > Hukuki, kayıtta bağlantılar) — taslak, hukukçuya okutun (QUESTIONS #11) |
| Statik site | `npm run build:web` → `web/`: ana sayfa, gizlilik, KVKK, şartlar, destek (web'den hesap silme yolu), `/davet/KOD` sayfası (uygulamayı açar, yoksa App Store) |
| Yayın | `app.json` (bundle `com.binadefteri.app`, TR izin metinleri, mikrofon kapalı, yalnız iPhone), `eas.json` (preview, production), `docs/store/` (TR/EN metinler, review notları, gizlilik etiketi, ekran görüntüsü senaryosu), `docs/COMPLIANCE.md` |
| Bonus | Yönetici ana ekranı (ay tahsilatı, gecikenler), daire defteri, Kasa'da "Ödedim" onay/ret, sakin ana ekranı (borç, IBAN kopyala), Geçmiş |

Ekran görüntüleri (web önizleme, gerçek demo verisi): `docs/screenshots/combo1.png`, `combo2.png`, `combo3.png`, `yonetici-ana.png`, `combo4-kasa.png` (Kasa ve sakin kasa özeti), `combo5-duyuru.png` (duyuru akışı ve yazma), `combo7-hukuki.png` (hukuki metinler, hesap silme).

## Tasarım yenilemesi (v2)

`docs/screenshots/v2-tasarim.png`:
- **Yönetici ana ekranı:**
  - Tutar sayarak geliyor; "Hareketi azalt" açıksa sayma yok.
  - Daire şeridi her daire için bir dilim gösteriyor.
  - Yuvarlak ikonlu hızlı işlemler var.
  - Koyu kasa karosunda bu ay giren/çıkan ve kasa bakiyesi; yanında onay bekleyen ve geciken sayaçları.
- **Sakin ana ekranı:** borçsuz durumda onay işaretli kart, hızlı işlemler.
- **Daireler:** durum sayaçları, durum rengine göre tonlanan daire plakaları.
- **Kasa:**
  - Lacivert bakiye kartı, gelir/gider kutucukları.
  - Tek parça kategori şeridi.
  - İçerik ekranlarında başlıklar büyük harf yerine normal yazım.

- **Duyurular:** yazar avatarı, "Önemli" duyurular sabit bölümde, yeni olanlarda "Yeni" etiketi, yöneticiye okunma çubuğu ("6/10 kişi okudu"). Görüntü: `docs/screenshots/v2-duyuru-profil.png`.
- **Profil:** lacivert kimlik kartı (baş harf avatarı, rol · apartman, e-posta, biçimli telefon, "Bilgilerimi düzenle"); ayarlar listesi iOS düzeninde kaldı.

Referans: Behance'teki "property management app" ve "fintech mobile app" aramalarının ilk sonuçları (VANTA, Nivara, Payno). Dribbble ve 21st.dev bu ortamdan açılamadı (bot koruması / görsel sunucusu).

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

## Sizden beklenenler (ayrıntı `docs/BLOCKERS.md`, `docs/QUESTIONS.md`)

1. **GitHub'ı bağlayın** (yukarıda) — en önemlisi. Ya da bundle dosyasından klonlayıp kendiniz push edin.
2. **iPhone'a kurulum** (BLOCKERS "EAS build"): `npx eas-cli@latest login`, `init`, `device:create`, `build --profile preview --platform ios`. `init` push bildirimlerini de açar.
3. **Supabase e-posta şablonu** (5 dk): Magic Link ve Confirm signup şablonuna `{{ .Token }}` ekleyin; gerçek kullanıcılar için kendi SMTP'nizi bağlayın.
4. **Statik site:** `web/` klasörünü Netlify/Cloudflare Pages'e yükleyin, alan adını bağlayın (QUESTIONS #12).
5. **Hukuki metinler:** veri sorumlusu adı/adresi ve hukukçu kontrolü (QUESTIONS #11).
6. **Şikâyetlerin size ulaşması** (Apple 1.2, 24 saat kuralı): e-posta bildirimi isteyip istemediğiniz (QUESTIONS #14).
7. QUESTIONS #10–14'teki varsayımlara bakın; itirazınız varsa altına yazın.

## App Store'a giden yol (`docs/COMPLIANCE.md` özeti)

Uygulama içi maddelerin hepsi tamam (hesap silme, demo hesap, şikâyet/gizleme, hukuki metinler, izin metinleri, bildirim izni zamanlaması). Kalan: TestFlight'ta gerçek iPhone denemesi, App Store Connect kaydı (metinler `docs/store/`'da hazır), 6,9" ekran görüntüleri. Gönderim (`eas submit`) geri alınamaz sayıldığı için sizde.

## Sırada

TASKS.md'deki Faz 0–3 görevleri bitti. Sonraki adayları ben önermiyorum, siz seçin: yöneticilik devri ekranı (QUESTIONS #10), Universal Links (site yayına girince), şikâyet e-posta bildirimi, v1.1 abonelik.
