# Sorular ve varsayımlar

Biçim: soru · yaptığım varsayım. Cevabı altına yazın; sonraki oturum uygular.


## 2026-12-08 — Faz 1 varsayımları

1. **Bundle ID / şema:** `com.yasinbuzgulu.binadefteri` (`com.binadefteri.app` Apple'da başka hesaba ayrılmış çıktı, 8 Aralık), URL şeması `binadefteri://`.
2. **Davet bağlantısı alan adı:** Paylaşım metninde `https://binadefteri.app/davet/KOD` kullanıldı (statik site Faz 3). Alan adı farklıysa `src/features/invites/api.ts > inviteLink`. Şimdilik uygulama içinde çalışan bağlantı `binadefteri://davet/KOD`; ayrıca kod elle girilebiliyor.
3. **Demo girişi:** Supabase OTP'si sabit kod kabul etmediği için demo e-postası (`demo@binadefteri.app`) kod ekranında `246810` girilince şifreyle (`signInWithPassword`) giriyor; e-posta gönderilmiyor. Diğer herkes gerçek e-posta kodu kullanır.
4. **Kehribar yalnız birincil butonda:** Ana ekran kartındaki ilerleme çubuğu bu yüzden beyaz; kehribar yalnız "Devam et / Giriş kodu gönder / Kaydet" gibi tek birincil butonda.
5. **Kasa sekmesi Faz 1'de boş kalmasın diye** bakiye, bu ayın gelir/gideri, "Ödedim" bildirimlerini **onayla/reddet** ve son giderler şimdiden çalışıyor (Faz 2'deki AD-04/GD-02'nin yönetici tarafının iskeleti). Ret nedeni iOS'ta sorulur; boş bırakılırsa "Ödeme hesaba ulaşmadı".
6. **"Aidatı oluştur" butonu** ana ekranda, ay için aidat yoksa görünüyor (AD-01'in RPC'si hazırdı). Otomatik aidat anahtarı ayarlarda var; zamanlanmış çalıştırma Faz 2'de.
7. **Uygulamasız sakini uygulamaya bağlama:** Daire detayında kişiye dokunup "Uygulamaya davet et" → davet aynı kayda bağlanır (geçmişi korunur).
8. **Profil düzenleme** ilk giriş ekranını tekrar kullanıyor (ad, soyad, telefon). Hesap silme Faz 3 (GR-02).
9. **Hukuki satırlar** (Gizlilik, KVKK) Profil'de görünüyor ama metinler Faz 3'te bağlanacak.

## 10. Hesap silmede yöneticilik devri (GR-02)
- SPEC: "Kullanıcı bir apartmanın yöneticisiyse önce devretmesi ya da apartmanı silmesi istenir." Uygulamada henüz "yöneticiliği devret" ekranı yok.
- **Varsayım:** Apartmanda başka aktif üye varsa silme engellenir ve kullanıcıya destek adresi gösterilir; tek üyeli apartmanın yöneticisi doğrudan silebilir. Devret ekranı (sakin listesinden seç → `transfer_manager` RPC) sonraki sürüme kaldı. Önceliği siz belirleyin.
- Hesap silinince: auth kullanıcısı ve profil silinir; oturum/ödeme/davet/duyuru kayıtlarındaki ad "Silinmiş kullanıcı" olur, denetim izindeki eski adlar da temizlenir. Dekont fotoğrafları muhasebe belgesi sayıldığı için silinmez.

## 11. Hukuki metinler taslaktır
- Gizlilik politikası, KVKK aydınlatma metni ve kullanım şartları `src/legal/docs.ts` içinde, uygulamanın gerçek veri akışına göre yazıldı (Supabase Frankfurt, Expo push, reklam/takip yok, hesap silme).
- **Sizden:** veri sorumlusu olarak tam adınız/unvanınız ve iletişim adresi; destek e-postası (`destek@binadefteri.app` varsayıldı). Yayından önce bir hukukçuya okutmanızı öneririm. VERBİS kaydı gerekip gerekmediğini de kontrol edin.

## 12. Statik site: yayın yeri ve App Store bağlantısı
- `npm run build:web` → `web/` (index, gizlilik, kvkk, sartlar, destek, `davet/KOD`). Metinler uygulamadaki `src/legal/docs.ts` ile aynı kaynaktan.
- **Varsayım:** alan adı `binadefteri.app`; Netlify ya da Cloudflare Pages'e `web/` klasörü olduğu gibi yüklenir (`_redirects` dosyası `/davet/*` yollarını davet sayfasına yönlendirir).
- **Sizden:** alan adı ve barındırma seçimi; App Store'a çıkınca uygulama kimliği (şimdilik `id0000000000`, `scripts/build-web.mts` içindeki `APP_STORE_URL`). App Store Connect'te gizlilik ve destek URL'si olarak `https://binadefteri.app/gizlilik.html` ve `/destek.html` kullanılabilir.

## 13. Mağaza metinleri ve gizlilik etiketi (`docs/store/`)
- Alt başlık SPEC'teki gibi "Aidat ve Apartman Yönetimi"; İngilizce alt başlık "Building Dues & Expenses" önerildi.
- **Varsayım:** kategori Verimlilik + Finans; yaş 4+.
- Gizlilik etiketinde ödeme kayıtları SPEC'e göre "Other User Content". Apartman IBAN'ını Financial Info olarak da işaretlemek daha temkinli olur; karar sizin.
- Destek sayfasına Google'ın istediği web üzerinden hesap silme yolu eklendi (`destek.html#hesap-silme`, e-postayla 30 gün içinde).

## 14. Şikâyetlerin geliştiriciye ulaşması (Apple 1.2)
- Apple, bildirilen uygunsuz içeriğe geliştiricinin 24 saat içinde müdahale etmesini istiyor. Şikâyetler `reports` tablosuna yazılıyor ve yöneticiye sayı olarak görünüyor; size ayrıca bildirim gitmiyor.
- Kullanım şartlarına "bildirimler bize de ulaşır, 24 saat içinde incelenir" yazıldı.
- **Çözüldü (11 Ara, migration 020):** her yeni şikâyet o apartmanın yöneticilerine ve `private.app_admins` listesindeki geliştirici hesabına anında push bildirimi olarak gider. Listede Yasin'in uygulamada kullandığı hesap var. Yeni hesap eklemek: `insert into private.app_admins (user_id) select id from auth.users where email = '...'`.
- İnceleme: Supabase SQL editöründe `select r.created_at, b.ad, a.baslik, a.metin, r.neden from reports r join announcements a on a.id = r.announcement_id join buildings b on b.id = r.building_id order by r.created_at desc;` Kaldırmak: `update announcements set kaldirildi_at = now() where id = '...'`.

## 15. Aylık rapor: grupta paylaşım ve KVKK (RP-01)
- İsteğiniz: yönetici raporu WhatsApp grubunda paylaşabilsin.
- Sorun: "kim ödemedi" listesinin ortak grupta paylaşılması borçluların teşhiri sayılabilir (KVKK); SPEC de "kim borçlu sakinlere gösterilmez" diyor.
- **Uygulanan:** iki tür rapor. **Paylaşım için** (varsayılan): kasa, gelir-gider, kategori, gider listesi, "7/12 daire ödedi" — ad yok. **Yönetici için**: daire daire ad + borç, ekranda ve PDF'te "kişisel veri, grupta paylaşmayın" uyarısıyla.
- **Sizden:** bu ayrım uygun mu? Hukukçunuza da sorun.

## 16. Ödedim'de ay seçimi ve borç dağıtımı (DK-02)
- İsteğiniz: sakin dekontu seçtiği ay ya da aylara yükleyebilsin.
- SPEC: onaylanan ödeme borca **en eski kalemden başlayarak** dağıtılır (AD-03).
- **Uygulanan:** sakin ayları seçer, tutar seçilen ayların kalanıyla otomatik dolar; aylar ödemeye etiket olarak kaydedilir (`ilgili_donemler`), geçmişte ve yöneticinin onay kartında "Aylar: Kas, Ara 2026" diye görünür. Dağıtım yine en eskiden yapılır; sakine ekranda bu söylenir. Böylece eski bir borç açık kalırken yeni ay "ödendi" görünmez.
- **Sizden:** dağıtımın seçilen aylara yapılmasını isterseniz söyleyin. Bu, SPEC değişikliği olur: gecikme hesabı ve hatırlatmalar da etkilenir.

## 17. Dekont sorumluluğu (DK-01)
- **Uygulanan:** "Bina Defteri dekontları doğrulamaz" notu üç yerde var: Ödedim ekranı, dekont menüsü, yöneticinin onay listesi. Kullanım şartlarına da "Dekontlar" bölümü eklendi: belge doğrulanmaz, yalnız saklanır, görüntülenir, indirilir ve onaydan önce değiştirilir; sahte belgeden yükleyen sorumludur. Dekont değişince eski dosya silinmez, depoda kalır.
- **Sizden:** metni hukukçunuza gösterin.

## 18. Aylık rapor e-postası: servis ve içerik (RP-02)
- **Uygulanan:** Resend + Supabase Vault. E-posta paylaşım raporuyla aynı içerikte, kişi adı yok: kasa, gelir, gider, kategoriler, "x/y daire ödedi". PDF eklenmedi; sunucuda PDF üretmek ek servis gerektiriyor. Bunun yerine e-posta ve push "uygulamada Kasa > Aylık rapor'dan PDF'i paylaşın" diyor.
- Varsayılan **açık**: her yönetici ayda bir bildirim alır, Ayarlar'dan kapatabilir.
- **Sizden:** PDF ekli e-posta isterseniz söyleyin; bir PDF servisi gerekir. Varsayılanın kapalı olmasını tercih ederseniz de söyleyin.

## 19. Yeni rapor türleri ve KVKK (RP-03..07)
- İsteğiniz: daire daire, ay ay ödeyen yeşil / ödemeyen kırmızı tablo; farklı rapor çıktıları.
- **Uygulanan:** Kasa > Raporlar'da beş tür var:
  - Aylık rapor (paylaşım / yönetici).
  - Aidat çizelgesi: yıllık daire × ay; ✓ ödendi, ½ kısmi, ✕ gecikti, ○ vadesi gelmedi; renk ve işaret birlikte, siyah-beyaz baskıda da okunur.
  - Borçlu listesi.
  - Daire ekstresi: yürüyen bakiyeyle, sakine bire bir verilir.
  - Yıllık faaliyet raporu: genel kurul için.
- Çizelge, borçlu listesi ve ekstre **kişisel veri** sayılır. Ekranda "Kişisel veri" etiketi, PDF'te kırmızı "Gizli" şeridi var. Daire numarası tek başına kişiyi belli ettiği için çizelgenin "adsız" paylaşım sürümünü yapmadım. Grupla paylaşılacak sürümler aylık paylaşım raporu ve yıllık rapor; ikisinde de yalnız toplamlar var.
- Sakinin kendi ekstresini uygulamadan indirmesi henüz yok; şimdilik yalnız yönetici oluşturuyor.
- **Sizden:**
  - Çizelgenin binada asılması ya da grupta paylaşılması isteniyorsa hukukçunuza sorun.
  - Sakin kendi ekstresini indirebilsin mi?

## 20. Kayıttaki KVKK onay metni (9 Ara)
- Yasin, profil ekranındaki onay cümlesinde "yurt dışındaki (AB, Frankfurt) sunucular" ifadesinin göze battığını ve kuşku uyandırdığını söyledi.
- Yeni cümle: "Aydınlatma metnini okudum, verilerimin bu metinde anlatıldığı şekilde işlenmesini kabul ediyorum." Sunucunun yeri ve yurt dışı aktarım, bağlantısı hemen altında duran aydınlatma metninde anlatılmaya devam ediyor.
- **Varsayım:** SPEC'teki "yurt dışı aktarım onayı kayıt sırasında" kararı korunuyor; onay hâlâ zorunlu ve aydınlatma metnine dayanıyor.
- **Hukukçuya sorulacak:** 2024 KVKK değişikliğinden sonra düzenli yurt dışı aktarımın dayanağı çoğunlukla standart sözleşme (Kurula bildirimiyle); açık rıza yalnız arızi aktarım için kullanılabiliyor. Bu durumda onay kutusunun kapsamı ve Supabase/Expo ile standart sözleşme gerekip gerekmediği netleşmeli (#11 ile birlikte).

## 21. Hukuki metinler (11 Ara)
- KVKK aydınlatma, gizlilik ve kullanım şartları baştan yazıldı (`src/legal/docs.ts`); veri sorumlusu Yasin Büzgülü.
- Varsayımlar: apartman kayıtlarında yönetim veri sorumlusu, Bina Defteri veri işleyen; açık rızaya dayalı işlem yok (onay kutusu artık "şartları kabul ediyorum ve aydınlatma metnini okudum"); yurt dışı aktarım m.9 uygun güvence (standart sözleşme).
- **Sizden:** (1) Supabase ve Expo ile Kurul'un standart sözleşmesinin imzalanıp 5 iş günü içinde Kurum'a bildirilmesi (metin bunu söylüyor); (2) VERBİS muafiyetinin kontrolü; (3) yayından önce bir hukukçuya okutma; (4) isterseniz metne posta adresi eklenmesi.

## 22. Yönetim devri ve kiracı değişimi (11 Ara) — varsayımlar

- Devreden yönetici yardımcı yönetici olarak kalır (devir anında yönetimsiz kalmasın, yeni yönetici işlere alışana kadar destek olabilsin). Yeni yönetici isterse onu Yönetim ekibinden çıkarır. İsterseniz "devredince tamamen ayrıl" seçeneği eklenir.
- "Kimin yerine" seçilen eski sakin, davet oluşturulduğunda değil yeni kişi davete **katıldığında** çıkarılır. Böylece davet hiç kullanılmazsa eski kiracı boşuna dışarıda kalmaz. Hemen çıkarmak isterseniz mevcut "Taşındı" kullanılır.
- Varsayılan seçim "kimsenin yerine değil": yanlışlıkla birinin erişimini kapatmamak için.
- Yardımcı yönetici yalnız uygulamayı kullanan (davete katılmış) kişiden seçilebilir.

## 23. Android / Google Play (12 Ara)

Uygulama Android'e hazır; Play'e çıkmak için sizden şunlar gerekecek (acele yok):
- **Google Play geliştirici hesabı** (tek seferlik 25 USD). Bireysel hesaplarda Google, yayından önce 12 test kullanıcısıyla 14 günlük kapalı test istiyor; apartmandaki Android kullanıcıları bunun için iyi bir başlangıç.
- **Firebase projesi (FCM):** Android'de anlık bildirim için gerekli. Ücretsiz; `google-services.json` dosyası ve EAS'a yüklenecek FCM anahtarı. Bu olmadan Android uygulaması çalışır ama bildirim gelmez.
- **Play mağaza bağlantısı:** yayına girince `scripts/build-web.mts` içindeki `PLAY_STORE_URL` doldurulur; davet sayfası Android ziyaretçiye o zaman Play bağlantısını gösterir. O zamana kadar "Android sürümü hazırlanıyor" yazar.
- **Varsayım:** Play'e çıkmadan önce Android kullanıcıları davete katılamaz. Erken denemek isterseniz `eas build -p android --profile preview` bir APK üretir; telefonla paylaşılıp kurulabilir (Play hesabı gerekmez, EAS Android bulut hakkı ayrı sayılır).
- Play "Data safety" formu App Store gizlilik etiketiyle aynı bilgilerle doldurulur (`docs/store/privacy-labels.md`).
