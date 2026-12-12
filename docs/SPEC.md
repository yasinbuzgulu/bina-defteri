# Bina Defteri — Ürün Şartnamesi (SPEC)

Dec 8, 2026 · @ybb

> Kaynak: https://claude.ai/artifact/HXsZMszmu51vpaGtEtZWqb (Docs dokümanından markdown olarak aktarıldı).

## Özet

Bina Defteri, gönüllü yöneticinin kendi kurduğu küçük ve orta apartmanlar (6–60 daire) için aidat, ödeme geçmişi ve duyuruları tek yerde toplayan bir mobil uygulamadır. Yönetici apartmanı 2 dakikada kurar, her daireye özel davet linki gönderir; sakinler kendi borç ve ödemelerini, yönetici ise kim ödedi kim ödemedi tablosunu görür.

**Hedef kullanıcı:** Profesyonel yönetim şirketi tutmayan, bugün işi WhatsApp grubu ve Excel ile yürüten apartmanların yöneticisi ve sakinleri.

**v1 kapsamı (App Store'a ilk gönderim):**

- E-posta + tek kullanımlık kod ile giriş, hesap silme
- Apartman kurma: ad, adres, logo/fotoğraf, daire listesi (toplu ekleme)
- Daireye özel davet linki/kodu; kiracı değişiminde oturumu kapatıp yeni davet
- Aylık aidat tahakkuku (toplu), ek borç (yakıt, tadilat), ödeme kaydı, dekont fotoğrafı
- Gider kaydı (fiş fotoğrafıyla) ve basit gelir-gider özeti
- Duyurular + push bildirimi; yönetici duyuru yetkisi verebilir
- Yönetici ve sakin için ayrı ana ekran (dashboard)

**v1 kapsamı dışı:** Uygulama içinden kartla aidat ödeme, banka entegrasyonu, SMS ile giriş, arıza talepleri, anketler, abonelik/IAP (v1.1), web paneli, Android yayını (kod hazır, hesap alınınca).

## Rakip analizi

Pazar ikiye ayrılıyor: büyük oyuncular profesyonel yönetim şirketlerine satış yapıyor ve sakin uygulaması bu şirketin hizmetine bağlı; kendi kendine kurulan küçük uygulamalar ise henüz kullanıcı ve yorum toplayamamış. Gönüllü yöneticinin kendi başına 2 dakikada kurabileceği, güzel ve güven veren bir uygulama boşluğu var.

| Uygulama | Kime satıyor | Güçlü yanı | Zayıf yanı / fırsat |
| --- | --- | --- | --- |
| [Apsiyon](https://apps.apple.com/tr/app/apsiyon/id742594884) | Profesyonel yönetim şirketleri, büyük siteler | ~3,9 bin oyla 4,5 puan; pano, rezervasyon, anket, ziyaretçi, kargo dahil çok geniş özellik | Kartla ödemede 25–30 TL hizmet bedeli şikâyeti; borç hatırlatma bildirimleri rahatsız edici bulunmuş; ev sahibi kiracının ödemesini ancak kiracı sistemde kayıtlıysa görebiliyor |
| [Yönetimcell](https://apps.apple.com/us/app/-/id6447964574) | Yönetim şirketleri (beyaz etiket uygulamalar) | Ev sahibi kiracının durumunu izleyebiliyor, sanal POS | Giriş yönetimin verdiği şifreyle; sakin kendisi kuramıyor |
| [Huzurlu Yaşam](https://www.getapp.com/all-software/a/huzurlu-yasam/) | Site ve apartmanlar | 33 daireye kadar ücretsiz plan, Excel toplu içe aktarma | Ücretsiz planda reklam var; aylık 28 birimlik Premium reklamı kaldırıyor |
| [VT Site Yönetim](https://apps.apple.com/kz/app/vt-site-yonetim-aidat-takip/id6670739009) | Küçük yönetimler | Daire sayısına göre IAP paketleri (10, 30, 50, 100, 200, 300 daire) | Puan ve yorum yok |
| [APPartman Mobil](https://apps.apple.com/app/id6757444150) | Küçük yönetimler | Talep takibi, önemli numaralar rehberi | Yeni; puan ve yorum yok |

**Bizim farkımız (ürün kararları):**

1. **Kendin kur, 2 dakikada:** Satış ekibi, şifre dağıtma yok. Yönetici uygulamayı indirir, apartmanı kurar, davet linkini WhatsApp grubuna atar.
2. **Kiracı geçmişi doğru tutulur:** Borç ve ödeme daireye bağlı; kiracı değişince geçmiş kaybolmaz, yeni kiracı eskinin borcunu görmez, ev sahibi kendi dairesindeki her dönemi görür.
3. **Şeffaflık:** Sakin, apartmanın toplam gelir-gider özetini ve fiş fotoğraflarını görebilir (yönetici kapatabilir). "Paralar nereye gidiyor" tartışmasını bitirmek ana vaadimiz.
4. **Saygılı bildirimler:** Borç hatırlatması ayda en fazla 2 kez ve sakin kapatabilir; duyurular sessize alınabilir.
5. **Reklam yok, gizli ücret yok:** v1 ücretsiz; para modeli açık ve daire sayısına göre (bkz. Para modeli).

Kaynaklar 8 Aralık 2026 itibarıyla App Store ve GetApp sayfalarıdır; Huzurlu Yaşam'ın para birimi kaynakta belirtilmemiş.

## UX ilkeleri ve tasarım dili

Tasarımın hedefi güven ve sakinliktir: para konuşulan bir uygulama kalabalık ve çığlık olmamalı, her ekran tek bir soruya cevap vermeli ("borcum var mı?", "kim ödedi?").

**Görsel dil — "defter" motifi:**

- Zemin: sıcak kırık beyaz (kâğıt hissi), koyu modda derin lacivert-gri
- Ana renk: mürekkep lacivert (#1F3A5F civarı) — güven; vurgu: kehribar (#E8A33D civarı) — tek bir ana aksiyon butonu için
- Durum renkleri her zaman yazıyla birlikte: Ödendi (yeşil), Bekliyor (kehribar), Gecikti (kırmızı). Renk körü kullanıcı yazıdan anlar.
- Tipografi: sistem fontu (SF Pro / Roboto), Dynamic Type desteği; tutarlar büyük ve tabular rakamlarla
- Köşeler 12–16 pt yuvarlak, ince çizgiler, gölge yok denecek kadar az
- İkonlar: tek set (SF Symbols benzeri, Lucide), dolu/boş tutarlı

**Etkileşim kuralları:**

1. Her ekranda en fazla bir birincil buton (kehribar).
2. Para biçimi her yerde Türkçe: `1.250,00 ₺`; tarih `Ocak 2027`, `8 Ara 2026`.
3. Boş ekranlar yönlendirir: "Henüz daire yok — toplu ekle" gibi tek aksiyonlu boş durum.
4. Geri alınabilir işlemler (ödeme kaydı silme vb.) 5 sn "Geri al" şeridiyle; geri alınamayanlar (sakini çıkarma) onay sayfasıyla.
5. Yüklenirken iskelet (skeleton) görünüm, dönen çark değil; son veriler çevrimdışı da okunabilir.
6. Dokunma alanları en az 44 pt, kontrast en az 4,5:1, tüm ikon butonlarda VoiceOver etiketi.
7. Hafif haptik geri bildirim: ödeme kaydedildiğinde, davet kopyalandığında.
8. Dil: sade, sıcak, "siz" hitabı; teknik terim yok ("tahakkuk" yerine "aidat borcu oluştur").

**Tasarım kaynakları:** Uygulama ikonu ve logo ChatGPT'de üretilecek (1024×1024 PNG, şeffaflık yok, köşe yuvarlatmasız). Ekran tasarımları bu dokümanla birlikte ayrıca hazırlanır ve onaylanır.

## Roller ve yetkiler

Bir kişi birden fazla apartmanda farklı rollerde olabilir; rol apartman üyeliğine bağlıdır, kullanıcıya değil. Her apartmanın tek bir sahibi-yöneticisi vardır ve bu yöneticilik başka bir üyeye devredilebilir.

| Yetki | Yönetici | Yardımcı yönetici | Duyuru yetkilisi | Sakin (ev sahibi) | Sakin (kiracı) |
| --- | --- | --- | --- | --- | --- |
| Apartman bilgisi, logo, aidat tutarı | Düzenler | Düzenler | — | Görür | Görür |
| Daire ekle/sil, davet oluştur, sakini çıkar | Evet | Evet | — | — | — |
| Aidat borcu oluştur, ödeme kaydet | Evet | Evet | — | — | — |
| Gider kaydet | Evet | Evet | — | — | — |
| Tüm dairelerin borç/ödeme tablosu | Görür | Görür | — | — | — |
| Kendi dairesinin borç/ödemeleri | Görür | Görür | Görür | Tüm dönemler | Yalnız kendi oturduğu dönem |
| Dekont yükleyip "ödedim" bildirme | Evet | Evet | Evet | Evet | Evet |
| Gelir-gider özeti ve fişler | Görür | Görür | Ayara bağlı | Ayara bağlı | Ayara bağlı |
| Duyuru yayınla | Evet | Evet | Evet | — | — |
| Rol ver/al, yöneticiliği devret | Evet | — | — | — | — |
| Apartmanı sil | Evet (onaylı) | — | — | — | — |

**Kurallar:**

- Bir dairede aynı anda birden fazla kişi olabilir (örn. karı-koca, ev sahibi + kiracı); her biri ayrı oturum kaydıdır.
- "Duyuru yetkilisi" bir sakine ek olarak verilen bir yetkidir; başka yönetici yetkisi vermez.
- Yönetici apartmandan ayrılamaz; önce yöneticiliği devretmeli ya da apartmanı silmelidir.
- **RL-01 Yönetim ekibi (Profil > Yönetim ekibi):** Yönetici, uygulamayı kullanan bir sakini yardımcı yönetici yapar ya da yardımcılıktan alır. Yardımcılıktan alınan kişinin dairesi yoksa apartmandan çıkar.
- **RL-02 Yöneticiliği devret:** Yönetici bir üyeyi seçip onaylayınca o kişi yönetici olur, devreden yardımcı yönetici olarak kalır; yeni yönetici isterse onu çıkarır.
- Yöneticinin kendisi de bir dairede oturuyorsa aynı zamanda o dairenin sakinidir.

## Kullanıcı hikâyeleri ve kabul kriterleri

Her hikâye, kabul kriterlerinin tamamı otomatik ya da elle test edilerek geçtiğinde biter. Kodlar (GR-01 vb.) görev listesinde ve commit mesajlarında kullanılır.

### Giriş ve hesap

- **GR-01 Giriş:** Kullanıcı e-postasını yazar, 6 haneli kod gelir, kodu girince giriş yapar.
  - Kod 10 dakika geçerli; 60 sn sonra "tekrar gönder" aktif olur.
  - İlk girişte ad, soyad (zorunlu) ve telefon (isteğe bağlı) sorulur.
  - Oturum cihazda kalıcıdır; çıkış Profil ekranındadır.
- **GR-02 Hesap silme:** Profil > Hesabı sil; onay sonrası kişisel bilgiler silinir.
  - Geçmiş ödeme kayıtları daire defterinde "Silinmiş kullanıcı" adıyla kalır (apartmanın muhasebesi bozulmaz).
  - Kullanıcı bir apartmanın yöneticisiyse önce devretmesi ya da apartmanı silmesi istenir.
- **GR-03 Demo hesap:** Apple incelemesi için sabit bir demo e-postası her zaman aynı kodu kabul eder; dolu bir örnek apartmana yönetici olarak girer.

### Apartman kurma (yönetici)

- **AP-01 Apartman oluştur:** Ad (zorunlu), adres, logo/fotoğraf, aylık aidat tutarı ve aidatın son ödeme günü (1–28).
  - Sihirbaz 3 adımdan fazla olmaz; ilk ekranda yalnız ad zorunludur.
- **AP-02 Daireleri ekle:** "1'den 12'ye" toplu ekleme ya da tek tek ekleme; daire adı serbest metin ("Zemin 1", "3B").
  - Daireye özel aidat tutarı (büyük daireye farklı tutar) ve kat bilgisi isteğe bağlıdır.
- **AP-03 Ayarlar:** Sakinler gelir-gider özetini görsün mü (varsayılan: evet); borç hatırlatmaları açık/kapalı.
- **AP-04 Birden fazla apartman:** Kullanıcının birden fazla apartmanı varsa üstte apartman seçici görünür; tek apartmanı varsa seçici görünmez.

### Platformlar (AN-01)
- Aynı apartmanda iPhone ve Android kullanıcıları birlikte çalışır. Sunucu platformdan bağımsızdır: davet kodu, RLS, RPC'ler ve bildirim tablosu (`push_tokens.platform`) iki platformda aynıdır; bildirimler Expo push hizmetiyle APNs/FCM'e gider.
- Davet bağlantısı (`/davet/KOD`) uygulama yüklüyse `binadefteri://davet/KOD` ile açar; değilse ziyaretçinin platformuna göre App Store ya da Google Play'i gösterir. Kod her durumda elle de girilebilir.
- Android'de eylem menüleri ve metin soruları uygulama içi pencereyle (DialogHost) gösterilir; iOS'ta sistem menüsü kullanılır.
- Her ekran testi iki platformda da koşar; Android manifesti CI'da denetlenir.

### Tanıtım turu

- **TN-01 Rol bazlı tanıtım turu:** Kişi bir rolle (yönetim ya da sakin) ilk kez ana sayfaya geldiğinde ekran kararır, anlatılan alan kehribar halkayla vurgulanır ve yanında bir balon açıklama gösterir (4 adım; Geri, İleri, Geç).
  - Görüldü bilgisi hesapta tutulur (cihaz değişse de tekrar çıkmaz). Geçmek de görüldü sayılır.
  - Rol değişince (sakin → yardımcı yönetici ya da yönetici, devir dahil) yönetim turu bir kez gösterilir.
  - Profil > "Uygulama turunu tekrar izle" ile istenildiğinde açılır.
  - Demo hesapta tur her girişte görünür (App Store incelemesi dahil herkes görsün diye görüldü yazılmaz).

### Davet ve kiracı değişimi

- **DV-01 Davet oluştur:** Yönetici daireyi seçer, kişinin adını, soyadını ve ev sahibi/kiracı bilgisini girer; uygulama 8 karakterli kod ve link üretir.
  - Paylaş butonu sistem paylaşım menüsünü açar (WhatsApp, SMS, e-posta).
  - Davet tek kullanımlık, 14 gün geçerli; yönetici iptal edip yenisini üretebilir.
- **DV-02 Davete katıl:** Link uygulamayı açar (yüklü değilse store'a yönlendiren bir web sayfası kodu gösterir); giriş yapmış kullanıcı "Şu apartmanın şu dairesine katıl" onayını görür.
  - Kod elle de girilebilir ("Davet kodum var").
  - Katılınca yöneticiye bildirim gider.
- **DV-03 Sakini çıkar / taşınma:** Yönetici daire detayında kişiyi "Taşındı" olarak işaretler ve çıkış tarihini seçer.
  - Oturum kaydı kapanır, hiçbir borç/ödeme kaydı silinmez.
  - Kişi apartmanı artık göremez; daire boş görünür ve "Yeni sakin davet et" butonu çıkar.
  - Daire defterinde eski sakinin adı ve oturduğu tarih aralığı görünür.
- **DV-05 Yeni sakin eskisinin yerine (kiracı değişimi, daire satışı):** Dairede oturan varken davet oluşturulursa "Bu kişi kimin yerine geliyor?" sorulur; varsayılan "kimsenin yerine değil" (eş, ev arkadaşı).
  - Bir kişi seçilirse yeni sakin davete katıldığı anda eskisinin oturumu o günle kapanır (DV-03 ile aynı sonuç): eski kişi apartmanı ve daireyi göremez, kayıtları silinmez.
  - Yeni sakin daireden devam eder; kendinden önceki dönemlerin borçlarını görmez (ev sahibi hepsini görür).
- **DV-04 Uygulamasız sakin:** Yönetici, uygulamayı kullanmayan bir kişiyi yalnız ad-soyadla daireye kaydedebilir; kişi sonra davetle hesabını bağlayabilir.

### Aidat ve ödemeler

- **AD-01 Aylık aidat oluştur:** Yönetici "Ocak 2027 aidatını oluştur" der; tüm dolu ve boş dairelere tutarıyla borç yazılır.
  - Aynı ay için ikinci kez oluşturma engellenir.
  - İsteğe bağlı: her ayın 1'inde otomatik oluştur.
- **AD-02 Ek borç:** Tek seferlik borç (yakıt, tadilat) tüm dairelere eşit ya da seçili dairelere yazılır; açıklama zorunludur.
- **AD-03 Ödeme kaydet:** Yönetici daireyi ve tutarı seçer, ödeme yöntemi (nakit, havale/EFT), tarih ve ödeyen kişi (dairenin o tarihteki sakinlerinden biri ya da "diğer") girer.
  - Ödeme en eski açık borçtan başlayarak kapatır; kısmi ödeme desteklenir; fazla ödeme alacak olarak görünür.
  - Hatalı ödeme iptal edilebilir (silinmez, "iptal" işaretlenir ve kimin iptal ettiği tutulur).
- **AD-04 "Ödedim" bildirimi:** Sakin tutarı ve dekont fotoğrafını/PDF'ini gönderir; yöneticiye onay bekleyen bir kayıt düşer; yönetici onaylayınca ödeme kesinleşir, reddederse sakin nedenini görür.
- **AD-05 Borç hatırlatma:** Son ödeme gününden 3 gün önce ve 5 gün sonra (ayar açıksa) borcu olan sakinlere push bildirimi gider; ayda en fazla 2 hatırlatma.

### Gider ve şeffaflık

- **GD-01 Gider kaydet:** Tutar, kategori (temizlik, elektrik, su, asansör, bahçe, tamirat, diğer), tarih, açıklama, fiş fotoğrafı.
- **GD-02 Gelir-gider özeti:** Ay seçilerek toplanan aidat, gider toplamı, kasa bakiyesi ve kategori dağılımı görünür. Kişisel daire bilgisi (kim borçlu) sakinlere gösterilmez.

### Duyurular

- **DY-01 Duyuru yayınla:** Başlık, metin, isteğe bağlı fotoğraf; hedef: tüm apartman ya da seçili daireler. Yayınlanınca ilgili sakinlere push bildirimi gider.
  - "Önemli" işareti duyuruyu üstte sabitler.
- **DY-02 Duyuru akışı:** Sakin duyuruları tarihe göre görür, okundu durumu tutulur, okunmamış sayısı sekme rozetinde görünür.
  - Yönetici her duyurunun kaç kişi tarafından okunduğunu görür.
- **DY-03 Şikâyet ve gizleme:** Her duyuruda "Uygunsuz içerik bildir" ve "Bu kişinin duyurularını gizle" seçenekleri vardır (Apple 1.2 kuralı).
- **DY-04 Duyuru yetkisi:** Yönetici sakin listesinden bir kişiye duyuru yetkisi verir/geri alır.

### Ana ekranlar

- **DB-01 Yönetici ana ekranı:** Bu ay toplanan / beklenen tutar (ilerleme çubuğu), onay bekleyen "ödedim" bildirimleri, gecikmiş daire sayısı, kasa bakiyesi, son duyuru, hızlı aksiyonlar (Ödeme kaydet, Duyuru yaz, Gider ekle).
  - Daireler ekranında her daire bir satır: daire adı, sakin(ler), borç durumu rozeti; filtre: Tümü / Borçlu / Boş.
- **DB-02 Sakin ana ekranı:** Büyük kartta güncel borç (ya da "Borcunuz yok" yeşil kart), son ödeme tarihi, "Ödedim" butonu, apartmanın IBAN'ı kopyalama, son duyurular.
  - Geçmiş sekmesi: ay ay borç ve ödemeler, her ödemenin yöntemi ve tarihi.

### Sekme yapısı

- **Yönetici:** Ana sayfa · Daireler · Kasa (aidat, ödeme, gider) · Duyurular · Profil
- **Sakin:** Ana sayfa · Geçmiş · Duyurular · Profil (Kasa özeti ayara bağlı olarak Ana sayfada)

## Veri modeli

Borç ve ödemeler kişiye değil **daireye** bağlanır; kişi ile daire arasındaki ilişki tarihli bir **oturum** kaydıdır. Kiracı değiştiğinde yalnız oturum kapanır, defter olduğu gibi kalır. Para tutarları kuruş cinsinden tam sayı (`bigint`) tutulur.

| Tablo | Ana alanlar | Not |
| --- | --- | --- |
| `profiles` | id (auth.users), ad, soyad, telefon, push\_token, deleted\_at | Silinen kullanıcının adı "Silinmiş kullanıcı" olur |
| `buildings` | id, ad, adres, logo\_url, varsayilan\_aidat, son\_odeme\_gunu, iban, sakin\_kasa\_gorur, hatirlatma\_acik, olusturan |  |
| `memberships` | building\_id, user\_id, rol (`yonetici`, `yardimci`, `sakin`), duyuru\_yetkisi, aktif | Apartman düzeyinde rol |
| `units` | id, building\_id, ad, kat, aidat\_tutari (boşsa varsayılan) | Daire |
| `occupancies` | id, unit\_id, user\_id (boş olabilir), ad, soyad, tip (`ev_sahibi`, `kiraci`), baslangic, bitis | Bitis boşsa aktif; uygulamasız sakin için user\_id boş |
| `invites` | kod, unit\_id, occupancy\_id, olusturan, son\_gecerlilik, kullanildi\_at, iptal\_at | 8 karakter, karıştırılabilen harf/rakam yok (0/O, 1/I) |
| `charges` | id, unit\_id, donem (YYYY-MM), tip (`aidat`, `ek`), tutar, aciklama, son\_odeme, iptal\_at | Borç kalemi |
| `payments` | id, unit\_id, tutar, yontem, tarih, odeyen\_occupancy\_id, kaydeden, durum (`onay_bekliyor`, `onaylandi`, `reddedildi`, `iptal`), dekont\_url, ret\_nedeni |  |
| `payment_allocations` | payment\_id, charge\_id, tutar | Ödemenin hangi borcu kapattığı |
| `expenses` | id, building\_id, tutar, kategori, tarih, aciklama, fis\_url, kaydeden, iptal\_at |  |
| `announcements` | id, building\_id, yazar, baslik, metin, foto\_url, onemli, hedef (`hepsi` / unit id listesi), created\_at |  |
| `announcement_reads` | announcement\_id, user\_id, okundu\_at |  |
| `reports` / `blocks` | şikâyet ve gizleme kayıtları | Apple 1.2 |
| `audit_log` | building\_id, kim, ne, önceki/sonraki değer, zaman | Para işlemlerinin izi |

**Erişim kuralları (Row Level Security):**

1. Kullanıcı yalnız aktif üyesi olduğu apartmanların kayıtlarını okuyabilir.
2. Sakin, `charges` ve `payments` tablolarında yalnız kendi dairesinin kayıtlarını görür; kiracı yalnız kendi oturum tarih aralığına düşen dönemleri, ev sahibi tüm dönemleri görür.
3. Yazma işlemleri (borç, ödeme onayı, gider, daire, davet) yalnız `yonetici` ve `yardimci` rollerine açıktır; sakin yalnız `onay_bekliyor` durumunda ödeme oluşturabilir.
4. Davet kabulü, toplu aidat oluşturma ve ödeme dağıtımı Postgres fonksiyonları (RPC) ile tek işlemde (transaction) yapılır; istemci bu tablolara doğrudan yazmaz.
5. Dosyalar (logo, dekont, fiş) Storage'da `building_id/` klasöründe durur, aynı kurallarla korunur; dekontu yalnız yönetim ve ilgili daire görür.
6. Her RLS kuralı için en az bir "görmemeli" testi yazılır (başka apartman, eski kiracı, yeni kiracının eski borçları).

## Teknik yığın ve mimari

Tek TypeScript kod tabanı iOS ve Android'e çıkar; backend Supabase üzerinde, sunucu yönetmeden çalışır.

| Katman | Seçim | Neden |
| --- | --- | --- |
| Mobil | Expo SDK (güncel kararlı sürüm), React Native, TypeScript (strict), Expo Router | Tek kod, iki platform; dosya tabanlı yönlendirme |
| Arayüz | Kendi küçük bileşen setimiz + tema dosyası (renk, boşluk, tipografi token'ları), react-native-reanimated, expo-haptics, Lucide ikonları | Tasarım dili tek yerden yönetilir |
| Veri | @tanstack/react-query + supabase-js; zod ile şema doğrulama | Önbellek, çevrimdışı okuma, tutarlı hata yönetimi |
| Form | react-hook-form + zod |  |
| Backend | Supabase: Postgres + RLS, Auth (e-posta OTP), Storage, Edge Functions | İlişkisel veri, güvenlik veritabanında |
| Bölge | Supabase Frankfurt (eu-central-1) | Türkiye'ye yakın; KVKK yurt dışı aktarım için açık rıza/aydınlatma metni gerekir |
| Bildirim | expo-notifications + Expo Push API (Edge Function'dan) | APNs/FCM tek arayüz |
| Davet linki | Universal Links / App Links + basit bir statik sayfa (`/davet/KOD`) | Uygulama yoksa store'a yönlendirir |
| Build / yayın | EAS Build + EAS Submit, iki profil: `preview` (TestFlight/iç test), `production` | Mac gerekmeden iOS build |
| Hata takibi | Sentry (ücretsiz katman) — v1'de isteğe bağlı |  |
| Test | Jest + React Native Testing Library (bileşen), pgTAP ya da SQL testleri (RLS), Maestro (uçtan uca akış, Mac'te) |  |

**Klasör yapısı:**

```
bina-defteri/
  app/                # Expo Router ekranları: (auth), (yonetici), (sakin)
  src/components/     # Button, Card, Badge, MoneyText, EmptyState...
  src/theme/          # tokens.ts (renk, boşluk, font), dark/light
  src/features/       # buildings, units, invites, charges, payments, expenses, announcements
  src/lib/            # supabase.ts, money.ts (kuruş <-> TL), date.ts (tr-TR)
  supabase/migrations/  # SQL şema + RLS + RPC fonksiyonları
  supabase/functions/   # send-push, reminders (cron)
  supabase/tests/       # RLS testleri
  docs/               # SPEC kopyası, TASKS.md, store metinleri, gizlilik politikası
  CLAUDE.md
```

**Sırlar:** Supabase URL ve anon anahtar `.env` içinde (`EXPO_PUBLIC_*`), service role anahtarı yalnız Edge Function ortamında; hiçbir anahtar repoya girmez.

## Apple ve Google uyumluluk kontrol listesi

v1 içinde uygulama içi satın alma olmadığı için en riskli kısım demo hesap, hesap silme ve kullanıcı içeriği kurallarıdır. Aşağıdaki maddelerin hepsi gönderimden önce işaretlenir.

**Uygulama içinde (gece çalışmasında yapılacak):**

- [ ] Uygulama içinden hesap silme (Apple 5.1.1(v))
- [ ] Giriş gerektiren tüm özellikler demo hesapla açılabilir; demo apartman örnek verilerle dolu (Apple 2.1)
- [ ] Duyurularda şikâyet et + kişiyi gizle; yönetici uygunsuz duyuruyu kaldırabilir (Apple 1.2)
- [ ] Gizlilik politikası ve kullanım şartları uygulama içinden erişilebilir (Profil > Hukuki)
- [ ] KVKK aydınlatma metni ve yurt dışı aktarım onayı kayıt sırasında
- [ ] Bildirim izni ilk duyuru ekranında gerekçesiyle istenir, ilk açılışta değil
- [ ] Kamera/fotoğraf izni açıklama metinleri Türkçe ve amacı anlatır (`NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`)
- [ ] Üçüncü taraf giriş (Google vb.) yok → Sign in with Apple gerekmez
- [ ] Uygulama içinde ödeme alma yok; aidat yalnız kayıt (Apple 3.1.3(e) ile çelişmez)
- [ ] iPad'de çalışır ya da yalnız iPhone olarak işaretlenir (v1: yalnız iPhone)
- [ ] Boş, bozuk ya da "yakında" ekranı yok; tüm butonlar çalışır (Apple 2.1, 4.2)
- [ ] Çökme yok: TestFlight'ta gerçek iPhone'da tüm akışlar denenir

**App Store Connect'te (Yasin):**

- [ ] Uygulama kaydı: ad "Bina Defteri", alt başlık "Aidat ve Apartman Yönetimi", bundle ID `com.binadefteri.app` (ya da Yasin'in tercihi)
- [ ] Gizlilik etiketleri (App Privacy): iletişim bilgisi (ad, e-posta, telefon), kullanıcı içeriği (fotoğraf, duyuru), finansal bilgi değil ama ödeme kayıtları "Other user content"; izleme (tracking) yok
- [ ] Gizlilik politikası URL'si ve destek URL'si (statik sayfa; taslak gece hazırlanır)
- [ ] Yaş sınırı anketi (4+ beklenir; kullanıcı içeriği olduğu için ilgili soru işaretlenir)
- [ ] Ekran görüntüleri: 6,9" iPhone boyutu zorunlu; demo verilerle 5 ekran
- [ ] Review notları: demo e-posta + kod, "uygulama içi ödeme yok, aidat yalnız kayıt" açıklaması
- [ ] İhracat uyumluluğu: yalnız standart HTTPS → `ITSAppUsesNonExemptEncryption = false`

**Google Play (hesap alınınca):**

- [ ] Data safety formu, hesap silme için web URL'si (Google bunu ayrıca ister)
- [ ] Yeni kişisel geliştirici hesaplarında yayından önce kapalı test şartı olabilir; hesap açılınca güncel kural kontrol edilecek

## Para modeli

v1 tamamen ücretsizdir ve daire sınırı yoktur; ücretli plan v1.1'de apartman başına, daire sayısına göre kademeli abonelik olarak gelir. Sakinler hiçbir zaman ödeme yapmaz.

| Plan | Daire sayısı | Fiyat (başlangıç hipotezi) |
| --- | --- | --- |
| Ücretsiz | 1–6 | 0 |
| Küçük | 7–20 | Aylık \~99 ₺, yıllık \~990 ₺ |
| Orta | 21–50 | Aylık \~199 ₺, yıllık \~1.990 ₺ |
| Büyük | 51–150 | Aylık \~399 ₺, yıllık \~3.990 ₺ |

**Kararlar:**

- Fiyatlar hipotezdir; v1 yayından 1–2 ay sonra kullanım verisiyle kesinleşir. Karşılaştırma: Huzurlu Yaşam 33 daireye kadar ücretsiz ve reklamlı, VT Site Yönetim daire paketleri satar.
- Birden fazla apartman = her apartman kendi planını alır; ayrıca "ek apartman ücreti" yoktur. 6 daireye kadar olan her apartman ücretsiz kalır.
- **Kurucu apartmanlar:** v1 döneminde kurulan ve 6 daireden büyük apartmanlar, ücretli plan geldiğinde 12 ay ücretsiz devam eder. Erken kullanıcıyı ödüllendirir, tavsiyeyi artırır.
- Limit aşılınca veri asla kilitlenmez; yalnız yeni daire/davet ekleme kapanır ve yöneticiye plan önerilir.
- Abonelik Apple In-App Purchase (otomatik yenilenen abonelik) ve Google Play Billing ile satılır; satın alan yönetici aboneliği bir apartmana atar. Uygulama içi satın alma yönetimi için RevenueCat kullanılır (iki platform tek panel).
- Apple Small Business Program başvurusu yapılır (komisyon %15).
- Reklam yoktur.

**Sonraki gelir fikirleri (v2+):** profesyonel yöneticiler için çoklu apartman paketi ve web paneli; iş birliğiyle kartla aidat tahsilatı (lisanslı ödeme kuruluşu üzerinden).

## Gece çalışma planı

İş 3 gecelik faza bölünür; her faz kendi içinde test edilmiş ve çalışır biter. Pro planın 5 saatlik limiti dolunca çalışma durur; zamanlanmış görevler limit yenilendiğinde yeni bir oturum açıp `docs/TASKS.md` dosyasından kaldığı yerden devam eder (gece ve ertesi gün öğleye kadar).

### Faz 0 — Yasin, yatmadan önce (\~45 dk)

- [ ] GitHub'da özel repo: `bina-defteri`
- [ ] Supabase projesi (Frankfurt), ücretsiz plan; Project URL, anon key, project ref ve bir Personal Access Token al
- [ ] expo.dev hesabı ve `EXPO_TOKEN` (Access Token)
- [ ] App Store Connect: uygulama kaydı + bundle ID; Users and Access > Integrations'tan bir App Store Connect API anahtarı (.p8, Key ID, Issuer ID) — EAS'in TestFlight'a yüklemesi için
- [ ] Claude ayarlarında kod ortamının ağ erişimini aç (npm paket kurulumu için); yeni bir Claude Code oturumunu repoyla başlat
- [ ] Anahtarları Claude Code ortam değişkenlerine gir (repoya değil)
- [ ] Ekran tasarımlarını onayla; ChatGPT'den ikon/logo varsa repoya `assets/` altına koy (yoksa geçici ikon kullanılır)

### Faz 1 — Gece 1: temel ve davet sistemi

- [ ] Expo projesi, TypeScript strict, ESLint/Prettier, Expo Router, tema token'ları ve temel bileşenler
- [ ] Supabase migration'ları: tüm tablolar, RLS, RPC fonksiyonları (davet kabulü, toplu aidat, ödeme dağıtımı) + RLS testleri
- [ ] GR-01 giriş, GR-03 demo hesap ve demo apartman seed verisi
- [ ] AP-01…AP-04 apartman kurma, daireler, ayarlar, apartman seçici
- [ ] DV-01…DV-04 davet, katılım, taşınma, uygulamasız sakin
- [ ] Yönetici ve sakin sekme iskeletleri

### Faz 2 — Gece 2: para

- [ ] AD-01…AD-04 aidat, ek borç, ödeme kaydı, "ödedim" + dekont
- [ ] GD-01, GD-02 gider ve gelir-gider özeti
- [ ] DB-01, DB-02 ana ekranlar, daire listesi filtreleri, geçmiş
- [ ] Para ve tarih yardımcılarının birim testleri (kuruş yuvarlama, kısmi ödeme, fazla ödeme)

### Faz 3 — Gece 3: duyuru, yayın hazırlığı

- [ ] DY-01…DY-04 duyurular, push bildirim, okundu, şikâyet/gizleme
- [ ] AD-05 hatırlatma cron'u, GR-02 hesap silme
- [ ] Gizlilik politikası, kullanım şartları, KVKK metni, destek sayfası ve davet sayfası (statik site)
- [ ] Store metinleri (Türkçe + İngilizce), anahtar kelimeler, review notları, ekran görüntüsü senaryosu
- [ ] EAS `preview` build → TestFlight

### Ajanın çalışma kuralları (CLAUDE.md'ye yazılır)

1. Her oturum `docs/TASKS.md` dosyasını okuyarak başlar, ilk tamamlanmamış görevi alır.
2. Her hikâye ayrı commit: `AD-03: ödeme kaydetme`; commit öncesi `tsc`, lint ve testler geçmek zorunda.
3. Biten görev TASKS.md'de işaretlenir ve 1 satırlık not düşülür; oturum bitmeden değişiklikler push edilir.
4. Takılan iş `docs/BLOCKERS.md`'ye yazılır, sıradaki göreve geçilir; SPEC kararı değiştirilmez, soru `docs/QUESTIONS.md`'ye yazılır.
5. Anahtar, token ya da `.env` asla commit edilmez.
6. Sabah için `docs/MORNING.md`: ne bitti, nasıl denenir, Yasin'den ne bekleniyor.

### Sabah — Yasin'in kontrolü (\~20 dk)

- [ ] `docs/MORNING.md`'yi oku, BLOCKERS ve QUESTIONS'ı cevapla
- [ ] Mac'te `npx expo start` ile iPhone'da (Expo Go / development build) ya da Simulator'da aç, demo hesapla gez
- [ ] Beğenmediğin her şeyi bu dokümana yorum olarak yaz; bir sonraki gece düzeltilir
