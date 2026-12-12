# Kurulum rehberi (Yasin için)

Sırayla yapılacak iki iş: Gmail ile giriş e-postaları, Expo ile iPhone'a kurulum.

## 1. Gmail ile giriş kodları (yaklaşık 10 dk)

Uygulamaya girişte kullanıcıya 6 haneli kod e-postayla gider. Şimdilik bunu bir Gmail hesabı gönderecek. Alan adı alınınca Resend'e geçilir (bkz. `BLOCKERS.md`).

**a) Gmail tarafı**
1. Uygulama için ayrı bir Gmail hesabı açın (ör. `binadefteri.app@gmail.com`). Kişisel hesabınızı kullanmayın.
2. Bu hesapta **2 adımlı doğrulamayı** açın: myaccount.google.com → Güvenlik → 2 Adımlı Doğrulama.
3. **Uygulama şifresi** oluşturun: myaccount.google.com/apppasswords → ad "Supabase" → 16 haneli şifre çıkar. Bu şifreyi kimseyle ve sohbette paylaşmayın; doğrudan Supabase'e yapıştıracaksınız.

**b) Supabase tarafı** (supabase.com/dashboard → Bina Defteri projesi)
1. Authentication → **SMTP Settings** → "Enable custom SMTP":
   - Sender email: Gmail adresiniz
   - Sender name: `Bina Defteri`
   - Host: `smtp.gmail.com`
   - Port: `465`
   - Username: Gmail adresiniz
   - Password: 16 haneli uygulama şifresi
   - Minimum interval: 60 saniye
2. Authentication → **Emails → Templates** → **Magic Link** ve **Confirm signup** şablonlarının ikisine de:
   - Konu: `Bina Defteri giriş kodunuz`
   - İçerik:
     ```html
     <h2>Bina Defteri giriş kodunuz</h2>
     <p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
     <p>Kod 10 dakika geçerlidir. Bu isteği siz yapmadıysanız e-postayı yok sayın.</p>
     ```
3. Authentication → **Providers → Email**: "Email OTP Expiration" `600`, "Email OTP Length" `6`.
4. Authentication → **Rate Limits**: "Emails sent per hour" en fazla `30` (Gmail sınırına ve kötüye kullanıma karşı).

**Deneme:** Uygulamada kendi e-postanızla giriş yapın. Kod gelmezse istenmeyen kutusuna bakın.

Sınırlar: Gmail günde yaklaşık 500 e-posta gönderir ve kodlar gmail adresinden gelir. Kullanıcı sayısı artınca alan adı alıp Resend'e geçilir.

## 2. Expo ve iPhone'a kurulum

Expo, uygulamayı Apple'ın istediği biçimde derleyip (EAS Build, bulutta) iPhone'a kurulacak hâle getiren hizmet. Ücretsiz katman yeterli (ayda 15 iOS build).

**a) Hesap** (tarayıcıdan, 2 dk)
1. expo.dev → Sign up (ücretsiz).

**b) Bilgisayarınızda** (Mac ya da Windows fark etmez; derleme Expo'nun bulutunda yapılır)
1. Node.js 22 kurulu değilse: nodejs.org → LTS.
2. Repoyu indirin ve klasöre girin:
   ```bash
   git clone https://github.com/yasinbuzgulu/bina-defteri.git
   ```
   ```bash
   cd bina-defteri
   ```
   ```bash
   npm ci
   ```
3. Expo'ya giriş yapın ve projeyi bağlayın:
   ```bash
   npx eas-cli@latest login
   ```
   ```bash
   npx eas-cli@latest init
   ```
   `init`, `app.json`'a projectId yazar. Bu değişikliği commit ve push edin (ya da bana "projectId eklendi" deyin, `git pull` ile alırım). Push bildirimleri bununla açılır.
4. iPhone'unuzu kaydedin:
   ```bash
   npx eas-cli@latest device:create
   ```
   Çıkan bağlantıyı iPhone'da Safari ile açın ve profili yükleyin. Ayarlar → Genel → VPN ve Aygıt Yönetimi'nden onaylayın.
5. iPhone build'i:
   ```bash
   npx eas-cli@latest build --profile preview --platform ios
   ```
   Apple ID'nizle giriş ister (2 adımlı kod gelir). Sertifikaları ve App Group'u (paylaşım menüsü için) EAS kendisi oluşturur; sorduğu her şeye "Yes" deyin. 10–20 dk sonra çıkan QR kodu iPhone kamerasıyla okutup kurun.
6. iPhone'da Ayarlar → Gizlilik ve Güvenlik → **Geliştirici Modu**'nu açmanız istenebilir.

**c) Sonra** (isteğe bağlı): Bana bu adımları bulut oturumunda yaptırmak isterseniz expo.dev → Account settings → **Access tokens** → token oluşturun. Claude'da bulut ortamı menüsü → bina-defteri → Edit → Network secrets bölümüne host `api.expo.dev` ile ekleyin. Yeni oturumda güncelleme ve build'leri ben tetiklerim. İlk iOS build yine sizin bilgisayarınızdan yapılmalı, çünkü Apple girişi iki adımlı doğrulama istiyor.

### EAS ortam değişkenleri (TestFlight / App Store derlemesi)
`.env` repoda olmadığı için EAS sunucusuna gitmez. Supabase adresi ve publishable anahtar EAS'ta tanımlıdır (production ve preview):
```bash
npx eas-cli env:list --environment production
```
Değişirse: `npx eas-cli env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value ... --visibility plaintext --force`. Eksikse uygulama "sunucuya bağlanacak şekilde derlenmemiş" der (ilk TestFlight derlemesinde bu yüzden "internet yok" görüldü).

### Giriş e-postası ayarı (tek komut)
`node scripts/setup-auth.mjs` Supabase Auth ayarlarını yapar: Gmail SMTP (binadefteri.app@gmail.com), 6 haneli kodlu e-posta şablonları, 10 dk kod süresi, saatlik 30 e-posta sınırı ve `binadefteri://` yönlendirmesi.
İki gizli bilgi sorar (ekranda görünmez, kaydedilmez): Supabase kişisel erişim anahtarı (supabase.com/dashboard/account/tokens) ve Gmail uygulama şifresi (myaccount.google.com/apppasswords). Ortam değişkeniyle de verilebilir: `SUPABASE_ACCESS_TOKEN`, `GMAIL_APP_PASSWORD`. İş bitince Supabase anahtarını silin.

Derleme başında `scripts/check-supabase-env.mjs` adres ile anahtarın aynı projeye ait olduğunu doğrular; uyuşmazsa derleme durur. (9 Ara: Expo panelindeki Supabase entegrasyonu adresi ABD'de açtığı yeni bir projeye çevirmiş, Build 3'te giriş çalışmamıştı.)

### iOS derlemesi Mac'te (Expo ücretsiz planın aylık bulut hakkı bitince)
Gereken: Xcode, `brew install cocoapods fastlane`. Komut, Terminal'de: `scripts/derle-ios.command` (Finder'dan çift tıklanabilir).
Derler, `../bina-defteri-builds/` altına .ipa yazar ve TestFlight'a yükler. Anahtar zinciri kullandığı için kullanıcının kendi Terminal'inde çalışmalı.
İlk denemede "Distribution certificate … hasn't been imported successfully" hatası Apple WWDR G3 ara sertifikası eksikliğindendir; betik onu kurar.

### Android (Play'e çıkmadan önce)
- Deneme APK'sı: `npx eas-cli@latest build -p android --profile preview` → çıkan bağlantıdan Android telefona kurulur. Play hesabı gerekmez.
- Mağaza paketi: `--profile production` (AAB). Yüklemek için Google Play geliştirici hesabı gerekir (QUESTIONS #23).
- Bildirim için Firebase'de proje açılıp FCM anahtarı EAS'a yüklenir: `npx eas-cli@latest credentials -p android`.
- Yerel kontrol: `npm run test:android` (ekran testleri Android'de), `npm run check:android` (manifest + JS paketi).

