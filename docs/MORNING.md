# Günaydın Yasin — Sabah raporu

_Son güncelleme: 14 Aralık 2026 — App Store başvurusu (Build 21)_

## 13–14 Aralık: başvuru hazırlığı

- YY-03: mağaza metinleri güncel (`docs/store/`), Play hazırlığı (`docs/store/play-store.md`, simge ve öne çıkan görsel).
- YY-04: yerel `.env.local` uygulamayı ABD'deki projeye bağlayamaz (derleme durur).
- UI-12: iOS 27'de görünmeyen sekme başlıkları sayfa içinde çiziliyor.
- YY-05: sitedeki ve davet sayfasındaki App Store bağlantısı gerçek kimlikte (id6844605189).
- Mağaza ekran görüntüleri (6,9" iPhone 1320×2868 ve 13" iPad 2064×2752): Mac'te `bina-defteri-builds/shots/iphone` ve `shots/ipad`. Yeniden çekmek: `maestro test giris.yaml ekranlar.yaml -e OUT=iphone` (aynı klasörde).
- Build 21 Mac'te derlenip TestFlight'a yüklendi; App Store başvurusu Yasin'de.

## 11–12 Aralık

- RL-01/RL-02, DV-05: yardımcı yönetici, yöneticilik devri, yeni kiracı eskisinin yerine (Build 14).
- TN-01: rol bazlı tanıtım turu (Build 15; 0,7 sn gecikme önlemi Build 20'de).
- YY-02: iOS derlemeleri artık Mac'te (`scripts/derle-ios.command`); Build 20 TestFlight'a yüklendi.
- AN-01: Android'e hazır mimari. Aynı apartmana iPhone ve Android'den davet koduyla katılınır; tüm ekran testleri Android'de de koşuyor; Android'de bozulan menü ve ret nedeni sorusu düzeldi. Play hesabı ve Firebase (bildirim) sizde: QUESTIONS #23.

## 9 Aralık: TestFlight düzeltmeleri (Build 4–8)

- Build 4: EAS'taki Supabase adresi yanlış projeye çevrilmişti; derleme başında adres/anahtar kontrolü eklendi.
- Build 6: ad-soyad formu kaydedince ikinci kez açılıyordu (react-query bildirim gecikmesi); doğrulandı, düzeldi.
- Build 7: başlangıç ekranından çıkış; "Bu cihazdaki hesaplar"da sola kaydırıp kaldırma. Yasin telefonda denedi, ikisi de çalışıyor.
- Build 8: 60 sn içinde ikinci kod isteğinde "Bir şeyler ters gitti" yerine kod ekranına geçiş.
- Her hata için otomatik kontrol ve `docs/HATALAR.md` satırı; `npm run unused` CI'da.
- Yasin'den bekleyenler: Expo panelindeki Supabase entegrasyonunu kesmek; ABD'deki boş Supabase projesini silmek; TestFlight harici test incelemesi.

## Kod GitHub'da

https://github.com/yasinbuzgulu/bina-defteri (`main`). ⚠️ Repo şu an **herkese açık**; gizli bilgi yok ama özel olmasını istiyorsanız GitHub'da Settings > General > Danger Zone > Change visibility.

```bash
git clone https://github.com/yasinbuzgulu/bina-defteri
```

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
| Yayın | `app.json` (bundle `com.yasinbuzgulu.binadefteri`, TR izin metinleri, mikrofon kapalı, yalnız iPhone), `eas.json` (preview, production), `docs/store/` (TR/EN metinler, review notları, gizlilik etiketi, ekran görüntüsü senaryosu), `docs/COMPLIANCE.md` |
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

## Faz 4: rapor ve dekont (isteğiniz üzerine)

- **RP-01 Anlık PDF rapor:** Kasa → "Aylık rapor (PDF)". Ay ve tür seçilir, paylaşım menüsünden WhatsApp grubuna gönderilir. "Paylaşım için" raporda isim yoktur; "Yönetici için" raporda daire daire borç ve bir uyarı vardır (QUESTIONS #15). Örnek: `docs/screenshots/rapor-*.png`.
- **RP-02 Aylık otomatik rapor:** her ayın 1'inde 09:20'de yöneticiye "Kasım raporu hazır" bildirimi gider; dokununca rapor açılır. E-posta, Resend anahtarı Vault'a girilince başlar (BLOCKERS). Ayarlar → "Aylık rapor" ile kapatılır.
- **DK-01 Dekont yönetimi:** dekont fotoğraf ya da **PDF** olabilir. Sakin Geçmiş'te ödemeye dokununca dekontu görüntüler, indirir/paylaşır; onaylanmadan önce değiştirebilir. Yönetici onay kartında "Dekont" menüsü vardır. "Bina Defteri dekontları doğrulamaz" notu Ödedim'de, menüde, onay listesinde ve kullanım şartlarında ("Dekontlar" bölümü) yer alır. Eski dekont silinmez.
- **DK-02 Ay seçimi:** Ödedim'de açık aylar çip olarak görünür; seçince tutar kendiliğinden dolar. Aylar geçmişte ve onay kartında "Aylar: Kas, Ara 2026" diye yazar. Dağıtım SPEC gereği en eski borçtan yapılır (QUESTIONS #16).
- **DK-03 Banka uygulamasından paylaş:** banka uygulaması → dekont → Paylaş → **Bina Defteri** → "Ödedim" dekont seçili açılır. Yerel kod gerektirdiği için yalnız EAS build'de denenebilir; prebuild çıktısını doğruladım (BLOCKERS).
- Ekranlar: `docs/screenshots/dk-odedim.png`, `dk-gecmis.png`.

## Faz 5: test güvencesi (isteğiniz üzerine)

Amaç: yeni özellik ya da refactor eski bir özelliği bozarsa push'tan dakikalar sonra kırmızı yansın.

- **Kurallar (TS-01):** `docs/TESTING.md` ve CLAUDE.md "Test kuralları". Önce test (TDD); test silinmez, atlanmaz, gevşetilmez; kapsam eşiği yalnız yükselir; her yeni ekran bir ekran testi, her RPC/RLS kuralı bir "görmemeli" SQL testi ile gelir.
- **Veritabanı (TS-02):** `npm run test:db` yerel Supabase'te 17 migration'ı sıfırdan kurar ve 8 SQL test dosyasını (RLS, RPC, dekont, rapor) koşturur.
- **CI (TS-03, TS-07):** GitHub Actions her push/PR'da üç iş koşturur: tip+lint+testler (kapsam eşiğiyle), veritabanı testleri, web duman testi.
- **Ekran testleri (TS-04, TS-05):** fetch düzeyinde bellek içi sahte Supabase, gerçek sağlayıcılar ve expo-router ile. Ödedim, Ayarlar, Kasa onay kartı, Sakin Geçmiş dekont menüsü, Rapor, dekont paylaşımı, LedgerList. Toplam 107 test. Her yeni testin, kod bilerek bozulduğunda kırmızı yandığını kontrol ettim.
- **Kapsam (TS-06):** tüm `src/` ölçülüyor: satır %32 tabanı. Para ve ay seçimi mantığı %100 şartlı. Yeni testler ekledikçe eşik yükseltilecek.
- **Duman testi (TS-07):** `npm run test:e2e` web derlemesini Chromium'da açar ve yönetici, sakin, oturumsuz olarak 14 ekranı gezer. Konsol hatası ya da "Yüklenemedi" testi kırar.

Tek komutlar: `npm run check` (her şey), `npm run test:db` (Docker gerekir), `npm run test:e2e`.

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

1. **iPhone'a kurulum** (BLOCKERS "EAS build"): `npx eas-cli@latest login`, `init`, `device:create`, `build --profile preview --platform ios`. `init` push bildirimlerini de açar.
2. **Supabase e-posta şablonu** (5 dk): Magic Link ve Confirm signup şablonuna `{{ .Token }}` ekleyin; gerçek kullanıcılar için kendi SMTP'nizi bağlayın.
3. **Statik site:** `web/` klasörünü Netlify/Cloudflare Pages'e yükleyin, alan adını bağlayın (QUESTIONS #12).
4. **Hukuki metinler:** veri sorumlusu adı/adresi ve hukukçu kontrolü (QUESTIONS #11).
5. **Şikâyetlerin size ulaşması** (Apple 1.2, 24 saat kuralı): e-posta bildirimi isteyip istemediğiniz (QUESTIONS #14).
6. **Aylık rapor e-postası:** Resend hesabı ve Vault'a iki sır (BLOCKERS RP-02, 2 dk).
7. **Paylaş menüsü:** EAS build'de banka uygulamasından dekont paylaşmayı deneyin (BLOCKERS DK-03).
8. QUESTIONS #10–18'deki varsayımlara bakın; itirazınız varsa altına yazın. Özellikle #16 (ay seçimi ve dağıtım) ile #17 (dekont sorumluluk metni, hukukçu).

## App Store'a giden yol (`docs/COMPLIANCE.md` özeti)

Uygulama içi maddelerin hepsi tamam (hesap silme, demo hesap, şikâyet/gizleme, hukuki metinler, izin metinleri, bildirim izni zamanlaması). Kalan: TestFlight'ta gerçek iPhone denemesi, App Store Connect kaydı (metinler `docs/store/`'da hazır), 6,9" ekran görüntüleri. Gönderim (`eas submit`) geri alınamaz sayıldığı için sizde.

## Sırada

TASKS.md'deki Faz 0–5 görevleri bitti. Kapsam oranı (%32) özellikle ana ekranlarda artırılabilir; isterseniz bir sonraki adım bu olsun. Sonraki adayları ben önermiyorum, siz seçin: yöneticilik devri ekranı (QUESTIONS #10), Universal Links (site yayına girince), şikâyet e-posta bildirimi, v1.1 abonelik.

## 8 Aralık akşamı: raporlar 2 ve TestFlight

- RP-03..07: Kasa > Raporlar'da beş tür: aylık rapor (yeni tasarım), aidat çizelgesi (daire × ay; ✓ ödendi, ½ kısmi, ✕ gecikti), borçlu listesi, daire ekstresi, yıllık faaliyet raporu. Web'de artık ekran değil rapor yazdırılıyor. 145 test.
- DV-02: davet bağlantısı GitHub Pages'te (https://yasinbuzgulu.github.io/bina-defteri/davet/?kod=…).
- YY-01: ilk iOS derlemesi bitti ve TestFlight'a yüklendi. Paket kimliği `com.yasinbuzgulu.binadefteri`.
- **Sizden:**
  - Supabase e-posta ayarı: yasbu organizasyonunun sahibi hesapla bir token alın, sonra `node scripts/setup-auth.mjs` çalıştırın. Bu yapılmadan davetliler giriş kodu alamıyor.
  - TestFlight'ta kendinizi Internal Testing grubuna ekleyin.
- Yeni sürüm: `npx eas-cli build -p ios --profile production --submit`. Build numarası otomatik artar.
