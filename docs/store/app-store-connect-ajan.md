# App Store Connect — Bina Defteri 1.0 başvurusu (ajan için görev)

Bu metin, App Store Connect'te Bina Defteri'nin 1.0 sürümünü incelemeye hazırlayacak tarayıcı ajanı için yazıldı. Her şey burada; başka kaynağa gerek yok.

## Kurallar
- Tarayıcıda zaten giriş yapılmış App Store Connect oturumunu kullan. Şifre ya da iki adımlı doğrulama kodu istenirse dur ve Yasin'e sor.
- Yalnız **Bina Defteri** uygulamasında çalış: Apple kimliği **6844605189**, paket kimliği `com.yasinbuzgulu.binadefteri`. Başka uygulamaya, hesaba, Users and Access'e, sözleşmelere ve ödeme/banka bilgilerine dokunma.
- Metinleri **aynen** kopyala; çevirme, kısaltma, düzeltme yapma.
- Her sayfada işin bitince **Save**'e bas. Kırmızı hata çıkarsa hata metnini aynen not et, tahminle düzeltmeye çalışma; Yasin'e sor.
- **Submit for Review düğmesine basma.** Her şey dolunca dur ve Yasin'e "Hazır, gönderiyor muyum?" diye sor. Gönderme kararı Yasin'in.
- Sorulmayan hiçbir ayarı değiştirme (In-App Purchases, Subscriptions, Game Center, Custom Product Pages, In-App Events, Promo Codes, Xcode Cloud).
- Bilmediğin ya da burada yazmayan bir soru çıkarsa boş bırak, not et, sonunda Yasin'e listele.

## Adres
- Uygulama: https://appstoreconnect.apple.com/apps/6844605189
- App Information: https://appstoreconnect.apple.com/apps/6844605189/distribution/info
- Sürüm sayfası (iOS App > 1.0 Prepare for Submission): https://appstoreconnect.apple.com/apps/6844605189/distribution/ios/version/inflight
- App Privacy: https://appstoreconnect.apple.com/apps/6844605189/distribution/privacy
- Pricing and Availability: https://appstoreconnect.apple.com/apps/6844605189/distribution/pricing

---

## Adım 1 — App Information (sol menü: General > App Information)

1. **Primary Language: Turkish** olmalı. Değilse Turkish yap, Save.
2. Sağ üstteki dil seçicide **Turkish** seçiliyken (Localizable Information):
   - **Name:** `Bina Defterim: Aidat Takibi` (zaten kayıtlıysa dokunma)
   - **Subtitle:** `Apartman ve Site Yönetimi`
   - Privacy Policy URL bu sayfada istenirse: `https://yasinbuzgulu.github.io/bina-defteri/gizlilik.html`
3. **Category:**
   - Primary: **Productivity**
   - Secondary: **Finance**
4. **Content Rights:** "No, it does not contain, show, or access third-party content." (Hayır, üçüncü taraf içerik yok.)
5. **Age Rating:** "Edit" ile anketi aç ve şöyle cevapla:
   - Şiddet, korku, cinsellik, çıplaklık, küfür/kaba mizah, alkol/tütün/uyuşturucu, kumar, yarışma, tıbbi bilgi, silah ve diğer tüm içerik soruları: **None / No**.
   - **User-Generated Content** (kullanıcıların içerik paylaşması: duyurular): **Yes**.
   - **Messaging and Chat**: **No** (duyurular tek yönlü, sohbet yok).
   - **Unrestricted Web Access**: **No**.
   - **Advertising**: **No**.
   - **Parental Controls / Age Assurance**: **No**.
   - Hesaplanan yaş sınırını kabul et (ne çıkarsa not et).
6. Dil seçicide **English (U.S.)** yerelleştirmesi varsa onu kaldır: dil seçicinin yanındaki menüden "Remove English (U.S.)" (birincil dil Turkish olduktan sonra kaldırılabilir). Kaldırılamıyorsa bırak ve Yasin'e not et.
7. **Save**.

## Adım 2 — Sürüm sayfası (iOS App > 1.0 Prepare for Submission), dil: Turkish

### 2a. Ekran görüntüleri (App Previews and Screenshots)
Dosyalar Yasin'in Mac'inde, şu klasörlerde. Her klasörde 5 PNG var; dosya adı sırasıyla yükle (01 → 05):
- **iPhone 6.9" Display** kutusuna: `/Users/yasinbuzgulu/IdeaProjects/bina-defteri-builds/shots/iphone/` (01-ana.png, 02-daireler.png, 03-tahsilat.png, 04-kasa.png, 05-duyurular.png; 1320×2868)
- **iPad 13" Display** kutusuna: `/Users/yasinbuzgulu/IdeaProjects/bina-defteri-builds/shots/ipad/` (aynı 5 dosya adı; 2064×2752)
- Diğer boyutlar (6.5", iPhone Duo vb.) **boş** kalsın; Apple büyük boyuttan türetir.
- **Header** (Header and Search Results) ve App Previews (video): **boş** bırak.
- Dosyaya erişemiyorsan dur ve Yasin'e "ekran görüntülerini sürükler misiniz?" diye sor.

### 2b. Metinler
- **Promotional Text:**
```
Aidatı kim ödedi, kasada ne var, son duyuru ne? WhatsApp grubu ve Excel yerine apartmanınızın tek, düzenli defteri.
```
- **Description:**
```
Bina Defteri, apartmanını gönüllü olarak yöneten komşular için yapıldı. Aidat takibini, ödeme geçmişini, giderleri ve duyuruları tek bir yerde toplar; sakinler de kendi borçlarını ve apartmanın kasasını şeffaf biçimde görür.

YÖNETİCİ İÇİN
• Apartmanınızı iki dakikada kurun: ad, aidat tutarı, son ödeme günü ve daireler.
• Her daireye özel davet kodu gönderin; WhatsApp, SMS ya da e-postayla paylaşın.
• Aylık aidatı tek dokunuşla tüm dairelere yazın; yakıt, tadilat gibi ek borçları ekleyin.
• Ödemeyi kaydedin: en eski borçtan başlayarak kapanır, kısmi ödeme ve fazla ödeme otomatik hesaplanır.
• Sakin "Ödedim" dediğinde anında bildirim alın; dekontu aynı ekranda görüp onaylayın ya da nedenini yazarak reddedin. Sakin de sonucu bildirimle öğrenir.
• Giderleri fiş fotoğrafıyla kaydedin; aylık gelir-gider özeti ve kasa bakiyesi hazır.
• Duyuru yayınlayın; kimlerin okuduğunu görün.
• Hazır raporlar: daire daire, ay ay aidat çizelgesi; borçlu listesi; daire ekstresi; aylık ve yıllık faaliyet raporu (PDF, paylaşılabilir).
• Yönetimi paylaşın: yardımcı yönetici ekleyin, görev süreniz bitince yöneticiliği tek dokunuşla devredin.
• Birden çok apartmanı aynı hesaptan yönetin; bir yerde yönetici, başka yerde sakin olabilirsiniz.
• İsterseniz borç hatırlatmalarını açın: son ödeme gününden önce ve sonra, ayda en fazla iki kez.

SAKİN İÇİN
• Güncel borcunuz ve son ödeme tarihiniz tek bakışta.
• Ödeme yaptığınızda dekontu gönderin: banka uygulamasında "Paylaş" deyip Bina Defteri'ni seçmeniz yeterli. Onay durumunu uygulamadan izleyin.
• Ay ay borç ve ödeme geçmişiniz her zaman elinizde.
• Apartmanın gelir-gider özetini görün (yönetici açtıysa).
• Duyuruları kaçırmayın.

KİRACI DEĞİŞİNCE DEFTER BOZULMAZ
Yeni kiracıyı "eskisinin yerine" davet edin: katıldığı anda eski kiracının erişimi kapanır, geçmiş ödemeleri dairenin defterinde kalır. Yeni gelen kiracı eski borçları görmez.

GÜVENLİ VE SADE
• Şifre yok: e-postanıza gelen tek kullanımlık kodla girersiniz.
• Her apartmanın verisi yalnız o apartmanın üyelerine görünür.
• Reklam yok, takip yok.
• Hesabınızı uygulama içinden istediğiniz an silebilirsiniz.
• iPhone ve iPad'de, dikey ve yatay kullanılır; ilk girişte kısa bir tanıtım turu yol gösterir.

Bina Defteri ödeme almaz; aidat ödemeleri bugün olduğu gibi nakit ya da havale/EFT ile yapılır, uygulama yalnız kaydını tutar.
```
- **Keywords:**
```
aidat,apartman,site,yönetim,yönetici,kiracı,ödeme,gider,kasa,duyuru,komşu,daire,borç,bina,konut
```
- **Support URL:** `https://yasinbuzgulu.github.io/bina-defteri/destek.html`
- **Marketing URL:** `https://yasinbuzgulu.github.io/bina-defteri/`
- **Version:** `1.0` (değiştirme)
- **Copyright:** `2026 Yasin Büzgülü`
- **App Clip / iMessage App / Game Center:** dokunma.

### 2c. Build
- **Build** bölümünde "Add Build" (ya da +) → **1.0 (22)**'yi seç → Done.
- 22 listede yoksa 21'i SEÇME; dur ve Yasin'e sor (Apple henüz işliyor olabilir).
- Şifreleme (Export Compliance) sorusu çıkarsa: "None of the algorithms mentioned above".

### 2d. App Review Information
- **Sign-in required:** işaretli.
  - **User name:** `demo@binadefteri.app`
  - **Password:** `246810`
- **Contact Information:**
  - First name: `Yasin`
  - Last name: `Büzgülü`
  - Phone number: Yasin'e sor (alan boşsa); kendin uydurma.
  - Email: `binadefteri.app@gmail.com`
- **Notes:** aşağıdakini aynen yapıştır:
```
Thank you for reviewing Bina Defteri.

HOW TO SIGN IN
The app uses passwordless e-mail sign-in with a 6-digit one-time code.
For review, use the demo account below. No e-mail is sent for it: type the
code directly on the code screen.
  E-mail: demo@binadefteri.app
  Code:   246810
The demo account is the manager of a sample building ("Lale Apartmanı")
with 13 units, four months of dues, payments, pending "I paid" notices,
expenses and announcements, so every feature can be tried.

FIRST SCREEN
For the demo account a short guided tour opens on the home screen every
time; tap "İleri" (Next) to follow it or "Geç" (Skip) to close it.

SHARE EXTENSION
Residents can share a bank receipt (image or PDF) from another app's Share
sheet to Bina Defteri; the app then opens the "I paid" form with the file.

PAYMENTS
The app does not take or process any payments. Residents pay their building
dues outside the app (cash or bank transfer) as they always have; the app
only records them. There is no in-app purchase or subscription in this
version.

USER-GENERATED CONTENT (Guideline 1.2)
Announcements are visible only to members of the same building.
- Filter: announcements are checked on the server before they are saved;
  text with profanity or insults is rejected with an explanation.
- Report: every announcement has a "..." menu with "Report inappropriate
  content". A report instantly sends a push notification to the building's
  managers and to the developer, and is reviewed within 24 hours.
- Block: the same menu has "Hide this person's announcements".
- Managers can remove any announcement; violating accounts are suspended.
- The Terms of Use (shown at sign-up and in Profile > Legal) state zero
  tolerance for objectionable content. Contact: binadefteri.app@gmail.com

ACCOUNT DELETION (Guideline 5.1.1(v))
Profile tab > "Hesabı sil" (Delete account). (Disabled for the shared demo
account so the review data stays intact; it works for any other account.)

PERMISSIONS
Camera / photo library: only when the user attaches a receipt, expense
photo, logo or announcement photo. Notifications: asked on the
Announcements screen with an explanation, never at first launch.

The app's interface is in Turkish.
```
- **Attachment:** boş.

### 2e. App Store Version Release
- **Manually release this version** seç.

### 2f. Save
Sayfanın en üstündeki **Save**. Hata varsa metnini not et.

## Adım 3 — App Privacy (sol menü: Trust & Safety > App Privacy)

1. **Privacy Policy URL:** `https://yasinbuzgulu.github.io/bina-defteri/gizlilik.html` → Save.
2. **Data Collection** → "Get Started" / "Edit":
   - "Do you or your third-party partners collect data from this app?" → **Yes, we collect data from this app**.
   - İşaretlenecek veri türleri (yalnız bunlar):
     - Contact Info → **Name**, **Email Address**, **Phone Number**
     - User Content → **Photos or Videos**, **Other User Content**
     - Identifiers → **User ID**
   - Diğer her şey (Health, Financial Info, Location, Sensitive Info, Contacts, Browsing History, Search History, Purchases, Usage Data, Diagnostics, Other Data) **işaretlenmez**.
3. Her işaretlenen tür için aynı cevaplar:
   - Kullanım amacı: yalnız **App Functionality**.
   - "Is this data linked to the user's identity?" → **Yes**.
   - "Do you or your third-party partners use this data for tracking purposes?" → **No**.
4. Sonda özeti kontrol et: 6 tür, hepsi "Data Linked to You", hiçbiri "Data Used to Track You".
5. **Publish**.

## Adım 4 — Pricing and Availability (sol menü: Monetization > Pricing and Availability)

1. **Price:** Free (0,00). Daha önce ayarlıysa dokunma; değilse "Add Pricing" → Free → onayla.
2. **App Availability:** tüm ülke ve bölgeler, **China mainland hariç**. ("Edit" → China mainland işaretini kaldır → Done.)
3. "Pre-orders" kapalı. **Save**.

## Adım 5 — App Compliance (sol menü: General > App Compliance)
- Sayfayı aç ve ne istendiğini oku. Çin'e ait maddeler (Security Assessment, AIGC) China mainland dağıtımda olmadığı için gerekmez; dokunma.
- Başka zorunlu bir madde (ör. AB Dijital Hizmetler Yasası "trader status") varsa doldurma; ekran metnini Yasin'e aynen ilet. (Uygulama ücretsiz, Yasin bireysel geliştirici; trader sorusunda cevabı Yasin verir.)

## Adım 6 — App Accessibility
- İsteğe bağlı; atla.

## Adım 7 — Son kontrol ve dur
1. Sürüm sayfasına dön (1.0 Prepare for Submission). **Add for Review** düğmesi aktif mi bak.
2. Aktifse **basma**. Aktif değilse Apple'ın gösterdiği eksik listesini aynen kopyala.
3. Yasin'e şu raporu ver:
   - Doldurulan sayfalar ve her birinde "kaydedildi / hata: …"
   - Seçilen build numarası
   - Age Rating sonucu
   - Boş kalan/sorulması gereken alanlar (ör. telefon)
   - "Add for Review" durumu
4. Yasin "gönder" derse: **Add for Review** → açılan sayfada **Submit for Review**. Başka hiçbir şeyi değiştirme.
