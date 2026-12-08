# Engeller (Yasin'den beklenenler)

Biçim: tarih — başlık · ne denendi · hata · Yasin'den ne lazım. Çözülünce `~~üstü çizili~~` yapın ya da altına "Çözüldü:" yazın.

## 2026-12-07 — GitHub erişimi yok (repo oluşturulamadı, push yapılamıyor) — ÇÖZÜLDÜ (8 Ara: repo yasinbuzgulu/bina-defteri, main push edildi)
- **Denendi:** `gh auth status` (GH_TOKEN ve GITHUB_TOKEN ile), `list_repos` (oturuma bağlı repo yok).
- **Hata:** "The token in GH_TOKEN is invalid." Oturumda geçerli GitHub kimliği yok; `bina-defteri` reposu oluşturulamadı.
- **Sonuç:** Tüm iş bu bulut oturumunun konteynerinde **yerel git reposunda** (`/home/user/bina-defteri`, dal `main`) commit'lendi ama push edilemedi. Konteyner kapanırsa iş kaybolabilir.
- **Yasin'den:** https://claude.ai/connect-github adresinden GitHub hesabını yeniden bağla (Claude GitHub App'in kurulu olduğundan emin ol), özel `bina-defteri` reposunu oluştur (boş), sonra bu oturuma "repoyu bağla ve push et" yaz. Ben `git remote add origin ... && git push -u origin main` yaparım.
- **Not:** Yeni bir oturum (zamanlanmış görev dahil) bu yerel repoyu göremez; bu yüzden devam görevleri yeni oturum açmak yerine **bu oturuma** kuruldu.

## ~~2026-12-07 — İkon ve logo dosya olarak gelmedi~~
- **Çözüldü (8 Ara):** Görseller dosya olarak geldi; `assets/icon.png` (1024) ve `assets/logo.png` artık sizin orijinalleriniz. Splash ve uygulama içi işaret SVG kopyadan üretilmeye devam ediyor.

- Görseller sohbete resim olarak geldi ama dosyaya kaydedilmedi. Tasarımınız birebir SVG olarak yeniden çizildi (`assets/brand/*.svg`) ve `assets/icon.png` (1024, şeffaflıksız), `assets/logo.png`, splash ve favicon bundan üretildi.
- İsterseniz ChatGPT'deki orijinal PNG'leri `assets/icon.png` ve `assets/logo.png` üzerine koyun; uygulama içindeki marka işareti SVG'den çizilir (`src/components/BrandMark.tsx`).

## 2026-12-07 — E-posta ile kod girişi için Supabase ayarı (GR-01)
- Uygulama `signInWithOtp` + `verifyOtp` (6 haneli kod) kullanıyor. Supabase'in varsayılan e-postası **yalnız link** içerir, kod içermez.
- **Yasin'den (5 dk):** Supabase Dashboard > Authentication > Emails > Templates > **Magic Link** ve **Confirm signup** şablonlarına kodu ekleyin, ör.:
  `<h2>Bina Defteri giriş kodunuz</h2><p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p><p>Kod 10 dakika geçerlidir.</p>`
- Authentication > Providers > Email: "Email OTP Expiration" = 600 sn, OTP uzunluğu 6.
- **Önemli:** Supabase'in yerleşik e-posta servisi saatte ~2 e-posta ve yalnız proje ekibindeki adreslere gönderir. Gerçek sakinler için Authentication > SMTP Settings'ten kendi SMTP'nizi (Resend, Brevo, Amazon SES vb.) bağlayın. O zamana kadar kendi e-postanız ve demo hesap çalışır.
- Demo hesap (`demo@binadefteri.app` / `246810`) e-posta göndermeden şifreyle girer; bu ayardan etkilenmez.

## 2026-12-07 — Konteynerden Supabase API'sine ağ erişimi yok — ÇÖZÜLDÜ (8 Ara: "bina-defteri" bulut ortamı açıldı, demo hesapla canlı giriş/okuma/kasa özeti doğrulandı; oturumsuz erişim reddediliyor)
- `ymsvhjrecyfnoibihmef.supabase.co` bu bulut oturumunun ağ izin listesinde değil (403). Veritabanı işleri MCP ile yapıldı ve test edildi; ancak uygulamayı bu konteynerde canlı backend ile çalıştıramıyorum. Web önizleme ekran görüntüleri örnek (mock) veriyle alındı.
- İsterseniz ortam ayarlarında bu host'a izin verin; sonraki oturumlar uçtan uca deneyebilir.

## 2026-12-08 — Push bildirimleri için EAS projectId (Push görevi)
- Push altyapısı hazır: `push_tokens` tablosu (yalnız sahibi görür), `register_push_token` RPC'si, `send-push` Edge Function (deploy edildi; yalnız duyurunun yazarı, duyuru başına bir kez tetikler; engelleyenlere gitmez).
- Expo push token almak için `app.json` içinde `extra.eas.projectId` gerekiyor. Bu konteynerde Expo hesabı yok (EXPO_TOKEN yok), `eas init` çalıştıramadım.
- **Yasin'den (2 dk):** bilgisayarınızda proje klasöründe `npx eas-cli@latest init` çalıştırın (projectId `app.json`'a yazılır), commit edin. O zamana kadar uygulama izin kartını gösterir ama token kaydetmez; hiçbir şey bozulmaz.
- İsteğe bağlı: Expo hesabında "Enhanced push security" açarsanız bir Access Token üretip Supabase > Edge Functions > Secrets'a `EXPO_ACCESS_TOKEN` olarak ekleyin.
- Not: Expo Go'da iOS push çalışır; Android'de SDK 53'ten beri yalnız development build ile.

## EAS build (iPhone'a kurulum) — EXPO_TOKEN yok
- `eas.json` hazır: `preview` (internal dağıtım, iPhone'unuza doğrudan kurulur) ve `production` (App Store, build numarası otomatik artar; sürüm kaynağı EAS sunucusu).
- Bu konteynerde Expo hesabı ve Apple geliştirici hesabı olmadığı için build denenmedi.
- **Yasin'den:** bilgisayarınızda proje klasöründe sırayla:
  1. `npx eas-cli@latest login` ve `npx eas-cli@latest init` (yukarıdaki push maddesini de çözer)
  2. `npx eas-cli@latest device:create` → iPhone'unuzu kaydedin (açılan bağlantıyı telefonda açın)
  3. `npx eas-cli@latest build --profile preview --platform ios` → bitince QR ile kurun
- App Store'a gönderim (`eas submit`) geri alınamaz sayıldığı için yapılmadı; App Store Connect'te uygulama kaydını siz açınca `eas.json > submit.production.ios.ascAppId` doldurulur.

## 2026-12-08 — "Paylaş → Bina Defteri" (DK-03) yalnız EAS build'de denenebilir
- Kod ve ayar hazır: `expo-share-intent` + `plugins/withShareExtensionDisplayName.js`. `expo prebuild` iOS'ta `ShareExtension` hedefini ("Bina Defteri" adıyla) ve Android'de görsel/PDF filtrelerini üretiyor; bunu kontrol ettim.
- Expo Go ve web önizlemesinde çalışmaz, çünkü yerel kod gerekiyor.
- **Sizden:** EAS build sırasında Apple hesabınızda App Group `group.com.yasinbuzgulu.binadefteri` ve `com.yasinbuzgulu.binadefteri.share-extension` kimliği oluşturulacak; EAS bunu genelde kendisi yapar, sorarsa onaylayın. Sonra iPhone'da: banka uygulaması → dekont → Paylaş → Bina Defteri. Açılan "Ödedim" ekranında dosya seçili gelir.
- Bilinen sınır: giriş yapılmamışsa paylaşılan dosya tutulmaz; giriş yapıp yeniden paylaşmanız istenir.

## 2026-12-08 — Aylık rapor e-postası için e-posta servisi anahtarı (RP-02) — KISMEN ÇÖZÜLDÜ (8 Ara: Resend anahtarı Vault'a kondu, `resend_api_key` + `rapor_eposta_from`; anahtar geçerli ve yalnız gönderim yetkili. Alan adı doğrulanana kadar Resend yalnız hesap sahibinin adresine gönderir)
- Hazır olan: her ayın 1'inde 09:20'de (İstanbul) yöneticiye **push** "Kasım 2026 raporu hazır" gidiyor. Bildirime dokununca o ayın rapor ekranı açılıyor. Ayarlar > Aylık rapor ile kapatılabiliyor.
- **E-posta** gönderimi anahtar bekliyor. Varsayılan servis Resend (ücretsiz katman ayda 3.000 e-posta). Anahtar repoya değil, Supabase **Vault**'a konuyor.
- **Sizden:** resend.com'da hesap açın ve alan adınızı doğrulayın. Ardından Supabase Dashboard > SQL Editor'de şunları çalıştırın:
  ```sql
  select vault.create_secret('re_...ANAHTARINIZ...', 'resend_api_key');
  select vault.create_secret('Bina Defteri <rapor@alanadiniz.com>', 'rapor_eposta_from');
  ```
  Bu iki sır olmadan e-posta adımı sessizce atlanır, push yine gider. Başka bir servis isterseniz söyleyin (QUESTIONS #18).

## 2026-12-08 — Anahtar isteyen işler bu oturumdan yapılamıyor
- Supabase yönetim API'si (giriş e-postasına kod, OTP süresi, SMTP) ve Expo (`eas init`, build) için anahtar gerekiyor. Bu oturumdan güvenli anahtar formu açılamadı.
- **Sizden:** Claude'da oturum başlığındaki bulut ortamı menüsü → **bina-defteri** → Edit → **Network secrets** bölümüne ekleyin:
  - Host `api.supabase.com`: supabase.com/dashboard/account/tokens'tan aldığınız anahtar.
  - Host `api.expo.dev`: expo.dev'de (ücretsiz hesap) Account settings → Access tokens'tan aldığınız anahtar.
- Sonra bu ortamda **yeni bir oturum** açıp "BLOCKERS'taki anahtarlı işleri yap" yazın. Supabase e-posta şablonu ve OTP ayarını, `eas init` ve projectId'yi ben yaparım.
- Apple Developer üyeliği (ücretli), alan adı ve Resend hesabı sizin kimliğinizle ve ödemenizle açılır; bunları ben açamam.

## 2026-12-08 — Alan adı: neden gerekli
- Mobil uygulama için web sitesi şart değil. Ama **e-posta** için doğrulanmış bir alan adı gerekiyor. Resend (ve benzerleri) alan adı olmadan yalnız hesap sahibinin kendi adresine gönderir; sakinlere giriş kodu gidemez.
- Gizlilik ve destek sayfaları (App Store bunları ister) alan adı olmadan GitHub Pages'te ücretsiz yayınlanabilir.
- **Karar (8 Ara, Yasin):** Gmail ile başlanıyor, alan adı sonra. Adımlar: `docs/KURULUM.md` bölüm 1 ya da tek komut `node scripts/setup-auth.mjs`.
- **Seçenekler:** (a) alan adı almak, yıllık yaklaşık 10–15 $, önerilen; (b) başlangıç için Gmail SMTP: ücretsiz, günde ~500 e-posta, uygulama şifresiyle çalışır, ama kodlar gmail adresinden gelir ve istenmeyen kutusuna düşebilir.
- Alan adı alınınca: Resend → Domains → alan adını ekleyip DNS kayıtlarını girin. Ardından Supabase → Authentication → SMTP Settings: host `smtp.resend.com`, port 465, kullanıcı `resend`, şifre Resend anahtarı, gönderen `giris@alanadiniz`. Vault'taki `rapor_eposta_from` değeri de güncellenir.
- Not: Resend anahtarı sohbete yazıldı. Yalnız gönderim yetkili olduğu için risk düşük; yine de alan adını bağlarken yeni bir anahtar üretip eskisini silmeniz iyi olur.
