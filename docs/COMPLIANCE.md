# Apple ve Google uyumluluk kontrolü

SPEC "Apple ve Google uyumluluk kontrol listesi"nin madde madde sonucu (8 Aralık 2026). İşaretler: ✅ uygulandı ve doğrulandı · 🟡 hazır ama sizin adımınız gerekiyor · ⬜ yapılmadı.

## Uygulama içinde

| Madde | Durum | Nasıl doğrulandı / nerede |
| --- | --- | --- |
| Uygulama içinden hesap silme (5.1.1(v)) | ✅ | Profil > Hesabı sil → `delete_my_account` RPC. Test: `supabase/tests/delete_account_test.sql` uzak projede geçti (anonimleştirme, devretme engeli, demo koruması). Yönetici + başka aktif üye varsa engellenir (QUESTIONS #10). Demo hesapta kapalı. |
| Demo hesapla tüm özellikler açılır, demo apartman dolu (2.1) | ✅ | Uzak veritabanında `demo@binadefteri.app` var; "Lale Apartmanı": 12 daire, aidat 2026-12'ye kadar, 15 gider, 3 duyuru, onay bekleyen bildirimler. ⚠️ İncelemeye göndermeden önce o ayın aidatı yoksa demo hesapla oluşturun (veri taze görünsün). |
| Duyurularda şikâyet + kişiyi gizle; yönetici kaldırabilir (1.2) | ✅ | Duyuru "…" menüsü; `announcements_test.sql` geçti. Duyurular yayından önce küfür/hakaret filtresinden geçer; şikâyet anında yöneticiye ve geliştiriciye push gider (`moderation_test.sql`). Şartlarda sıfır tolerans + 24 saat. |
| Gizlilik politikası ve kullanım şartları uygulama içinden (Profil > Hukuki) | ✅ | `/hukuki/[doc]` ekranı; metinler taslak (QUESTIONS #11). |
| KVKK aydınlatma ve yurt dışı aktarım onayı kayıtta | ✅ | İlk giriş ekranında zorunlu onay kutusu (Frankfurt'a aktarım açıkça yazıyor) + metin bağlantıları. |
| Bildirim izni ilk duyuru ekranında gerekçesiyle | ✅ | `requestPermissionsAsync` yalnız `PushPrompt` kartındaki butondan çağrılıyor; açılışta yalnız mevcut izin okunur. |
| Kamera/fotoğraf izin metinleri Türkçe ve amaçlı | ✅ | `app.json` infoPlist + expo-image-picker eklentisi; mikrofon izni kapatıldı (video yok). Kamera izni yalnız "Fotoğraf çek" seçilince istenir. |
| Üçüncü taraf giriş yok → Sign in with Apple gerekmez | ✅ | Yalnız e-posta + tek kullanımlık kod. |
| Uygulama içinde ödeme yok (3.1.3) | ✅ | Ödeme kaydı yalnız kayıt; IAP/kart yok. Review notunda açıkça yazıyor. |
| iPhone ve iPad | ✅ | `ios.supportsTablet: true`, tüm yönler ve iPad bölünmüş ekran. İçerik geniş ekranda 640 pt sütunda ortalanır; duman testi 7 cihaz boyutunda (dikey/yatay, 320 pt pencere dahil) taşma, üst üste binme, ulaşılamayan öğe ve kesilen tutar kontrolü yapar. |
| Boş/bozuk/"yakında" ekranı yok (2.1, 4.2) | ✅ | Kodda "yakında" metni yok; tüm boş durumlar tek aksiyonla yönlendiriyor. Profil'deki hukuki satırlar artık gerçek metne bağlı. |
| Çökme yok: TestFlight'ta gerçek iPhone'da tüm akışlar | 🟡 | Bu konteynerde iOS cihaz/simulator yok; web önizleme + 38 birim testi + SQL testleri geçti. Sizin adımınız: BLOCKERS "EAS build" → preview build ile iPhone'da deneme. |

## App Store Connect'te (Yasin)

| Madde | Durum | Hazırlanan |
| --- | --- | --- |
| Uygulama kaydı: ad, alt başlık, bundle ID | 🟡 | `com.yasinbuzgulu.binadefteri`; metinler `docs/store/app-store-tr.md` |
| Gizlilik etiketleri | 🟡 | `docs/store/privacy-labels.md` (tracking yok) |
| Gizlilik ve destek URL'si | 🟡 | `npm run build:web` → `web/`; yayın yeri QUESTIONS #12 |
| Yaş sınırı (4+, kullanıcı içeriği) | 🟡 | `docs/store/app-store-tr.md` |
| Ekran görüntüleri 6,9" | 🟡 | Senaryo `docs/store/screenshots.md`; görüntüler Simulator'da alınmalı |
| Review notları (demo hesap, ödeme yok) | 🟡 | `docs/store/review-notes.md` (İngilizce, yapıştırmaya hazır) |
| İhracat uyumluluğu | ✅ | `ITSAppUsesNonExemptEncryption = false` |

## Google Play (hesap alınınca)

| Madde | Durum | Not |
| --- | --- | --- |
| Data safety + web'den hesap silme URL'si | 🟡 | `privacy-labels.md` sonu; `destek.html#hesap-silme` |
| Kapalı test şartı | ⬜ | Hesap açılınca güncel kural kontrol edilmeli |

## Ek gözlemler
- Push bildirimleri `eas init` yapılana kadar token kaydetmez (BLOCKERS); izin kartı yine düzgün görünür, uygulama bozulmaz.
- Davet linkleri (`binadefteri.app/davet/KOD`) şimdilik web sayfası üzerinden `binadefteri://` şemasıyla açılır; Universal Links (associated domains) site yayına girince eklenebilir.
