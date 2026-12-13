# Google Play — mağaza kaydı ve formlar

Hesap açılınca Play Console'da **Uygulama oluştur**: ad "Bina Defteri", varsayılan dil Türkçe, Uygulama, Ücretsiz.
Paket adı (değişmez): `com.yasinbuzgulu.binadefteri`.

## Ana mağaza girişi

| Alan | Metin | Sınır |
| --- | --- | --- |
| Uygulama adı | Bina Defteri: Aidat ve Apartman | 30 |
| Kısa açıklama | Aidat, ödeme, gider ve duyurular tek defterde. Gönüllü yöneticiler için. | 80 |
| Tam açıklama | `app-store-tr.md` > Açıklama bölümü aynen (4000 sınırının altında); sonuna "Android ve iPhone kullanıcıları aynı apartmanda birlikte çalışır." satırı eklenir | 4000 |
| Kategori | İş (Business) — Play'de "Verimlilik" yerine yöneticiler bu kategoriyi arıyor; Finans da olur | |
| E-posta | binadefteri.app@gmail.com | |
| Web sitesi | https://yasinbuzgulu.github.io/bina-defteri/ | |
| Gizlilik politikası | https://yasinbuzgulu.github.io/bina-defteri/gizlilik.html | |

Görseller: `docs/store/play/` (simge 512×512, öne çıkan görsel 1024×500, telefon ekranları). Tablet ekranı isteğe bağlı; iPad görüntüleri 7"/10" alanına yüklenebilir.

## Uygulama içeriği (Policy > App content)

| Form | Cevap |
| --- | --- |
| Gizlilik politikası | Yukarıdaki URL |
| Uygulama erişimi | Bazı işlevler kısıtlı → giriş bilgisi: e-posta `demo@binadefteri.app`, kod `246810`. Not: "Girişte e-posta adresini yazın, kod ekranına 246810 girin; e-posta gönderilmez." |
| Reklamlar | Hayır, reklam içermiyor |
| İçerik derecelendirmesi (IARC) | Kategori: Yardımcı program/Verimlilik. Şiddet, cinsellik, kumar, uyuşturucu: Hayır. Kullanıcılar etkileşim kurabiliyor / içerik paylaşabiliyor: **Evet** (duyurular, yalnız aynı apartman). Konum paylaşımı: Hayır. Dijital satın alma: Hayır |
| Hedef kitle | 18 yaş ve üstü (apartman yönetimi). "Çocuklara hitap ediyor mu": Hayır |
| Haber uygulaması | Hayır |
| Devlet uygulaması | Hayır |
| Finansal özellikler | "Uygulamam finansal özellik sunmuyor" — ödeme almaz, yalnız kayıt tutar (App Store notuyla aynı) |
| Sağlık | Hayır |
| Hesap silme | Uygulama içi: Profil > Hesabı sil. Web: https://yasinbuzgulu.github.io/bina-defteri/destek.html#hesap-silme |

## Veri güvenliği (Data safety)

Toplanıyor mu: **Evet**. Paylaşılıyor mu (üçüncü tarafa): **Hayır** (Supabase ve Expo hizmet sağlayıcıdır; Play tanımında "paylaşım" sayılmaz).
Aktarımda şifreleme: **Evet**. Kullanıcı silme isteyebilir: **Evet**.

| Play türü | Toplanıyor | Zorunlu mu | Amaç |
| --- | --- | --- | --- |
| Kişisel bilgi > Ad | Evet | Zorunlu | Uygulama işlevi, hesap yönetimi |
| Kişisel bilgi > E-posta adresi | Evet | Zorunlu | Uygulama işlevi, hesap yönetimi |
| Kişisel bilgi > Telefon numarası | Evet | İsteğe bağlı | Uygulama işlevi |
| Kişisel bilgi > Kullanıcı kimlikleri | Evet | Zorunlu | Hesap yönetimi |
| Fotoğraflar ve videolar > Fotoğraflar | Evet | İsteğe bağlı | Uygulama işlevi (dekont, fiş, logo) |
| Dosyalar ve belgeler | Evet | İsteğe bağlı | Uygulama işlevi (PDF dekont) |
| Uygulama etkinliği > Uygulama içinde oluşturulan içerik | Evet | Zorunlu | Uygulama işlevi (duyuru, ödeme/gider kaydı) |
| Uygulama bilgileri ve performans > Kilitlenme günlükleri, Tanılama | Hayır | | |
| Konum, Kişiler, Tarama geçmişi, Finansal bilgiler, Sağlık | Hayır | | |

## Test ve yayın

1. Bireysel yeni hesaplarda Google, üretime çıkmadan önce **en az 12 test kullanıcısının 14 gün kesintisiz** kapalı testte kalmasını istiyor. Önce **Test > Kapalı test** kanalı açılır, testçilerin Google hesap e-postaları listeye eklenir, katılım bağlantısı WhatsApp'tan paylaşılır.
2. Paket: `npx eas-cli@latest build -p android --profile production` (AAB, sürüm kodu kendiliğinden artar).
3. İlk yükleme Play Console'dan elle yapılır (Google, ilk AAB'yi API ile kabul etmiyor). Sonrakiler: `npx eas-cli@latest submit -p android --profile production` — bunun için Play Console'da bir hizmet hesabı anahtarı (JSON) oluşturulup `../bina-defteri-builds/play-service-account.json` olarak kaydedilir (repoya girmez).
4. İmza: Play App Signing açık kalır; EAS'taki anahtar "yükleme anahtarı" olur.
5. 14 gün sonunda **Üretime erişim başvurusu**; ardından inceleme (genelde 1–7 gün).
