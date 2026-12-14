# Bina Defteri — Görev listesi

İşaretler: `[ ]` yapılacak · `[~]` devam ediyor · `[x]` bitti · `[!]` engelli (BLOCKERS.md'ye bak)
Kurallar `CLAUDE.md`'de, hikâye ayrıntıları `docs/SPEC.md`'de.

## Faz 0 — Kurulum kontrolü (ilk oturum)

- [!] Ortamı doğrula: node/npm çalışıyor, ağ erişimi var (`npm view expo version`), GitHub push yetkisi var, Supabase MCP bağlı — node 22, npm ağı ve Supabase MCP tamam; **GitHub token geçersiz → BLOCKERS**
- [x] Supabase: `bina-defteri` adlı yeni proje oluştur (bölge eu-central-1, ücretsiz plan). Yasin'in eski "yasinbuzgulu's Project" projesine dokunma. Proje oluşturma maliyet onayı isterse BLOCKERS'a yaz ve yerel şema/test işleriyle devam et — ref `ymsvhjrecyfnoibihmef`, eu-central-1, ücretsiz
- [x] Project URL ve publishable/anon key'i al; `.env` (commit edilmez) ve `.env.example` oluştur — publishable key (`sb_publishable_…`) kullanıldı
- [x] Zamanlanmış devam görevleri: kullanım limiti dolduğunda işin sürmesi için, mümkünse bu oturumun başlangıcından ~5 saat 10 dk sonra ve ondan ~5 saat 10 dk sonra (yarın öğlene kadar) çalışacak, "CLAUDE.md'yi ve docs/TASKS.md'yi oku, kaldığın yerden devam et" diyen tek seferlik görevler kur. Kurulamazsa BLOCKERS'a yaz — 08 Ara 03:40Z ve 08:50Z, bu oturuma (repo push edilemediği için yeni oturum değil)

## Faz 1 — Temel ve davet sistemi

- [x] Expo projesi (TypeScript strict, Expo Router), ESLint + Prettier, Jest + RNTL, `npm run lint/test/typecheck` script'leri — SDK 58, rotalar `src/app/`, app.json Bina Defteri / com.binadefteri.app
- [x] Tema: `src/theme/tokens.ts` (açık/koyu), temel bileşenler: Button, Card, Badge (durum), MoneyText, ListRow, EmptyState, Skeleton, Screen, TextField, Sheet
- [x] `src/lib/money.ts` ve `src/lib/date.ts` + birim testleri — 25 test; float yok, ayrıştırma metin üzerinden
- [x] Migration 001: tablolar (profiles, buildings, memberships, units, occupancies, invites, charges, payments, payment_allocations, expenses, announcements, announcement_reads, reports, blocks, audit_log) — + charge_runs (dönem tekrar engeli), para tablolarında audit tetikleyicisi
- [x] Migration 002: RLS politikaları + yardımcı fonksiyonlar (is_manager, is_member, unit_visible_periods) — yardımcılar `private` şemasında; kolon düzeyi UPDATE yetkileri
- [x] Migration 003: RPC fonksiyonları — create_building, add_units_bulk, create_invite, accept_invite, move_out, create_monthly_charges, record_payment (en eski borçtan dağıtım, kısmi/fazla ödeme), approve/reject_payment, cancel_payment — + add_unit, delete_unit, add_resident, preview_invite, cancel_invite, create_extra_charge, cancel_charge, submit_payment; bakiye görünümleri charge_balances/unit_balances
- [x] RLS ve RPC testleri (`supabase/tests/`): başka apartman, eski kiracı, yeni kiracı, sakin yazma denemesi — `rls_rpc_test.sql` ~50 kontrol, uzak projede TUM_TESTLER_GECTI
- [x] Storage bucket'ları (logos, receipts) ve politikaları — migration 004, yol: building_id/unit_id/…; + FK indeksleri
- [x] GR-01 e-posta OTP girişi + ilk girişte profil (ad, soyad, telefon) — 6 kutulu kod, 60 sn tekrar gönder, KVKK onayı; gerçek e-posta için SMTP/şablon BLOCKERS'ta
- [x] GR-03 demo hesap (sabit kod) + demo apartman seed verisi (12 daire, 3 ay geçmiş, birkaç duyuru, bir taşınma örneği) — demo@binadefteri.app / 246810 (signInWithPassword), Lale Apartmanı
- [x] AP-01 apartman oluşturma sihirbazı (≤ 3 adım, logo yükleme) — ad+logo / adres+IBAN / aidat+son gün
- [x] AP-02 daire ekleme (toplu "1'den 12'ye" + tek tek, daireye özel aidat) — + daire ayarı (ad, kat, aidat, kayıtsızsa sil)
- [x] AP-03 apartman ayarları, AP-04 apartman seçici — seçici yalnız 2+ apartmanda başlıkta
- [x] DV-01 davet oluşturma + paylaşım menüsü — kod kopyala (haptik), iptal
- [x] DV-02 davete katılma (deep link + "Davet kodum var" elle giriş) — binadefteri://davet/KOD; girişsiz açılırsa kod saklanır
- [x] DV-03 taşınma / sakini çıkarma (geçmiş korunur)
- [x] DV-04 uygulamasız sakin kaydı — sonra "Uygulamaya davet et" ile bağlanır
- [x] Yönetici sekmeleri (Ana sayfa, Daireler, Kasa, Duyurular, Profil) ve sakin sekmeleri (Ana sayfa, Geçmiş, Duyurular, Profil) iskeleti, role göre yönlendirme — NativeTabs (SF Symbols); ana ekranlar, kasa (onay/ret) ve geçmiş veriyle dolu
- [x] Faz 1 sonu: MORNING.md güncelle

## Faz 2 — Para

- [x] AD-01 aylık aidat oluşturma (tekrar engeli, isteğe bağlı otomatik) — ana ekranda "Aidatı oluştur"; migration 006: pg_cron her gün 03:05 UTC, ayın 1–3'ünde otomatik_aidat açık apartmanlar (test: 12 daire, tekrar 0)
- [x] AD-02 ek borç (tümüne eşit / seçili daireler) — `ek-borc`: daire başı ya da toplamı kuruşuna kadar böl, önizleme; ana ekranda Tahsilat/Ek borç kısayolları
- [x] AD-03 ödeme kaydetme (yöntem, tarih, ödeyen kişi; iptal) — `odeme-kaydet` sayfası, daire defterinde ödemeye dokun → iptal; dağıtım RPC'de
- [x] AD-04 "Ödedim" + dekont yükleme, yönetici onay/ret akışı — sakin ana ekranında Ödedim; Kasa'da dekontu gör / onayla / reddet (neden)
- [x] GD-01 gider kaydı (kategori, fiş fotoğrafı) — `gider-ekle` (Kasa sağ üst +), fiş özel `receipts` kovasında, imzalı URL ile açılır
- [x] GD-02 gelir-gider özeti (ay seçimi, kasa bakiyesi, kategori dağılımı) — `cash_summary` RPC (yalnız toplamlar); sakin görünümü ayara bağlı
- [x] DB-01 yönetici ana ekranı + Daireler listesi filtreleri (Tümü / Borçlu / Boş)
- [x] DB-02 sakin ana ekranı (borç kartı, IBAN kopyala) + Geçmiş sekmesi
- [x] Daire detay ekranı: sakinler (geçmiş dahil), borç/ödeme defteri
- [x] Faz 2 sonu: MORNING.md güncelle — Faz 2 özeti ve combo4-kasa.png eklendi

## Faz 3 — Duyurular ve yayın hazırlığı

- [x] DY-01 duyuru yayınlama (hedef, önemli/sabitle, fotoğraf) — `duyuru-yaz` modalı, özel foto bucket, yazar adı/hedef sunucuda; push sıradaki görevde
- [x] Push: expo-notifications, token kaydı, `send-push` Edge Function; izin isteği ilk duyuru ekranında gerekçesiyle — push_tokens + send-push deploy edildi; token için `eas init` gerekiyor (BLOCKERS)
- [x] DY-02 duyuru akışı, okundu, rozet, okunma sayısı — ekran görülünce okundu, sekme rozeti, yönetimde "n/m kişi okudu"
- [x] DY-03 şikâyet et + kişiyi gizle, yöneticinin duyuru kaldırması — "…" menüsü: bildir, kişiyi gizle (Profil > Gizlenen kişiler), kaldır; migration 010 RLS düzeltmesi
- [x] DY-04 duyuru yetkisi ver/al — daire detayında sakin satırından ver/al (`set_post_permission` RPC + test)
- [x] AD-05 borç hatırlatma (pg_cron ya da zamanlanmış Edge Function, ayda en fazla 2) — pg_cron 09:10 TR, son ödemeden 3 gün önce/5 gün sonra, kişi başı ayda ≤2, pg_net ile Expo push; ayar: Apartman ayarları
- [x] GR-02 hesap silme (yöneticilik devri kontrolü dahil) — Profil > Hesabı sil; `delete_my_account` RPC, defter "Silinmiş kullanıcı" ile korunur; devret ekranı QUESTIONS #10
- [x] Profil > Hukuki: gizlilik politikası, kullanım şartları, KVKK aydınlatma metni; kayıtta onay — `src/legal/docs.ts`, `/hukuki/[doc]` ekranı, kayıtta onay kutusunun altında bağlantılar; taslak (QUESTIONS #11)
- [x] Statik site (`web/`): gizlilik, destek, `/davet/KOD` sayfası (store'a yönlendirme) — `npm run build:web`; yayın yeri ve App Store ID QUESTIONS #12
- [x] `app.json`/`app.config.ts`: bundle ID, izin açıklama metinleri (Türkçe), `ITSAppUsesNonExemptEncryption=false`, yalnız iPhone, ikon ve splash — com.binadefteri.app, kamera/fotoğraf metinleri TR, mikrofon kapalı, iPad yok, splash lacivert
- [x] `eas.json` (preview, production); EXPO_TOKEN varsa preview build dene, yoksa BLOCKERS'a yaz — EXPO_TOKEN yok; kurulum adımları BLOCKERS
- [x] `docs/store/`: App Store metinleri (TR + EN), anahtar kelimeler, review notları (demo hesap), gizlilik etiketi cevapları, ekran görüntüsü senaryosu — app-store-tr/en, review-notes, privacy-labels, screenshots; QUESTIONS #13
- [x] SPEC'teki "Apple ve Google uyumluluk kontrol listesi"ni tek tek kontrol et, sonucu `docs/COMPLIANCE.md`'ye yaz — uygulama içi maddeler tamam; TestFlight ve App Store Connect adımları sizde
- [x] Son MORNING.md — Faz 0–3 özeti, bundle yedeği, sizden beklenenler

## Faz 4 — Rapor ve dekont paylaşımı (Yasin'in 8 Aralık isteği)

- [x] RP-01 Anlık aylık rapor PDF'i: yönetici ay seçer → PDF (expo-print) → paylaşım menüsü (WhatsApp vb.). İki tür: "Paylaşım için" (yalnız toplamlar, varsayılan) ve "Yönetici için" (daire daire döküm, KVKK uyarısıyla) — QUESTIONS #15 — Kasa > "Aylık rapor (PDF)"; html.ts + 6 test; PDF iOS paylaşım menüsünde (WhatsApp, Mail, Dosyalar)
- [x] RP-02 Aylık otomatik rapor: ayarlardan aç/kapa; her ayın 1'inde önceki ayın raporu yöneticiye e-postayla (Edge Function + e-posta servisi; anahtar BLOCKERS) ve push ile "rapor hazır" — pg_cron (ayın 1i 09:20) + push "rapor hazır" + Resend e-posta (Vault anahtarı bekliyor, BLOCKERS); Ayarlar anahtarı; SQL testleri geçti
- [x] DK-01 Dekont yönetimi: sakin kendi "Ödedim" kaydının dekontunu görüntüler/indirir/paylaşır; onaylanmadan önce değiştirebilir; PDF dekont desteği; "dekontlar doğrulanmaz" uyarısı (ekran + kullanım şartları) — PDF/dosya seçimi, geçmişte görüntüle/indir-paylaş/değiştir, yönetici kartında menü, şartlarda "Dekontlar" bölümü; RPC testleri geçti
- [x] DK-02 "Ödedim"de ay seçimi: açık kalemlerden bir ya da birkaçını seç → tutar otomatik dolar (dağıtım SPEC gereği en eskiden; QUESTIONS #16) — çoklu ay çipleri, tutar otomatik; aylar geçmişte ve onay kartında görünür
- [x] DK-03 iOS paylaşım menüsünde Bina Defteri (Share Extension, expo-share-intent): banka uygulamasından dekont → ay seçimi → "Ödedim". Yalnız EAS build'de test edilebilir; Android intent filter — prebuild ile ShareExtension hedefi ve Android filtreleri doğrulandı; paylaşılan dosya "Ödedim"e seçili gelir. Cihaz denemesi EAS build bekliyor (BLOCKERS)

## Faz 5 — Test güvencesi (Yasin'in 8 Aralık isteği: test odaklı, eski özellik bozulmasın)

- [x] TS-01 Test stratejisi ve kurallar: `docs/TESTING.md`, CLAUDE.md'ye TDD kuralları, `npm run check` (tek komutla tüm kontroller) — test kuralları CLAUDE.md'de; silme/atlama/gevşetme yasak
- [x] TS-02 Veritabanı testleri otomatik: yerel Supabase (Docker) + `npm run test:db` → migration'lar sıfırdan kurulur, `supabase/tests/*.sql` hepsi koşar — 17 migration sıfırdan, 8 SQL test dosyası geçiyor
- [x] TS-03 CI: GitHub Actions — her push/PR'da typecheck, lint, birim/ekran testleri (kapsam raporu), veritabanı testleri — `.github/workflows/ci.yml`, ilk koşu yeşil
- [x] TS-04 Ekran test altyapısı: bellek içi sahte Supabase, sağlayıcılarla `renderScreen`, ortak fixture'lar — `src/test/`, fetch düzeyinde sahte PostgREST/Auth/Storage; Ödedim 6 ekran testi
- [x] TS-05 Kritik akışların ekran testleri: Ödedim (ay seçimi, gönderim, paylaşılan dekont), Geçmiş (dekont menüsü), Kasa onay kartı, Rapor, Ayarlar, LedgerList durumları — 8 ekran/bileşen test dosyası: Ödedim, Ayarlar, Kasa onayı, Geçmiş dekont menüsü, Rapor (paylaşım raporunda daire dökümü yok), dekont-paylaş, LedgerList
- [x] TS-06 Kalan saf mantık testleri (api.ts içindeki dönüştürücüler, hata eşleme, doğrulayıcılar) + kapsam eşiği (düşürülemez) — tüm src/ ölçülüyor (satır %32 taban), para/ay seçimi %100; dekont dosya yardımcıları test edildi
- [x] TS-07 Duman testi: web derlemesi + Playwright, ana ekranlar açılıyor ve konsol hatasız (önizleme düzeneği repoya) — `npm run test:e2e`, 14 ekran (yönetici/sakin/oturumsuz), CI'da "duman" işi

## Faz 7 — Raporlar 2 ve canlıya alma (Yasin'in 8 Aralık isteği: "daire daire ay ay tablo", farklı rapor çıktıları, TestFlight)

- [x] RP-03 Rapor şablonu yenilendi (ortak düzen, tipografi, renk; web'de ekran değil rapor yazdırılır) + rapor türü seçimi — layout.ts ortak kabuk; webPrint.ts (expo-print web'de window.print ile ekranı basıyordu); Kasa > Raporlar'da 5 tür
- [x] RP-04 Aidat çizelgesi (yıllık, daire × ay): ödendi yeşil ✓ / kısmi kehribar ◐ / gecikti kırmızı ✕ / vadesi gelmedi ○; ay ay tahsilat oranı. Kişisel veri: yalnız yönetim (QUESTIONS #19) — matrix.ts + 14 test, yatay A4, uygulamada küçük önizleme
- [x] RP-05 Borçlu listesi: açık dönemler, en eski vade, gecikmiş/toplam borç (yalnız yönetim)
- [x] RP-06 Daire ekstresi: seçilen dairenin borç-ödeme hareketleri ve yürüyen bakiye (sakinle bire bir paylaşmak için)
- [x] RP-07 Yıllık faaliyet raporu (genel kurul): ay ay giren/çıkan/kasa, kategori toplamları, tahsilat oranı; kişisel veri yok
- [x] YY-01 TestFlight: EAS projesi, iOS derlemesi, TestFlight'a yükleme (Apple girişi Yasin'de; gönderim Yasin'in onayıyla) — @yasobusan/bina-defteri, bundle com.yasinbuzgulu.binadefteri, ilk derleme (build 1) 8 Aralık; `eas build -p ios --profile production --submit`

## Faz 8 — TestFlight geri bildirimi (Yasin, 9 Aralık)

- [x] TF-01 PDF raporlarda sol/sağ kenar boşluğu (iOS @page kenarını yok sayıyor; expo-print margins) — PDF_MARGINS ≈12 mm, share.test.ts
- [x] TF-02 Apartman logosu kaydedilmiyor (Storage upsert RLS'e takılıyor: 400/403) — upsert kaldırıldı (canlıda denendi: upsert 403, upsertsiz 200); kurulumda logo yüklenemezse söylenir
- [x] TF-03 Girişi kolaylaştır: oturum açık kalır; son kullanılan hesaplar tek dokunuşla, hesap değiştirme — oturum zaten kalıcı (çıkış yapılmadıkça kod istenmez); giriş ekranında "Bu cihazdaki hesaplar" (en çok 3, yalnız adres)
- [x] TF-04 Aynı kişi bir apartmanda yönetici, başka birinde sakin ya da birçok yerde yönetici: geçiş görünür ve kolay — üyelik apartman başına rol (zaten vardı); başlıktaki geçiş düğmesi artık tek apartmanda da görünür (ekle / davetle katıl)
- [x] TF-05 Bankadan "Paylaş" ile dekont: paylaşım menüsünde Bina Defteri (uzantı doğrulaması, PDF/görsel/bağlantı) — etkinleşme kuralı görsel+PDF (UTI); PDF veri olarak gelirse geçici dosyaya yazılır (eklenti yaması, prebuild'de doğrulandı). Cihazda banka uygulamasıyla denenecek (Yasin)
- [x] RL-01/RL-02 Yönetim ekibi: yardımcı yönetici ver/al, yöneticiliği devret — set_member_role, transfer_management (022); Profil > Yönetim ekibi; roles_tenant_test.sql
- [x] DV-05 Yeni kiracı eskisinin yerine: davette "kimin yerine?" seçimi, katılınca eski oturum kapanır — invites.yerine, accept_invite; eski kiracının görmediği SQL testiyle doğrulandı
- [x] TN-01 Rol bazlı tanıtım turu (vurgu halkası + balon), rol başına bir kez, devirde yönetim turu — profiles.gorulen_turlar + mark_tour_seen (023); src/features/tour/Tour.tsx; 7 cihaz boyutunda duman testi
- [x] TF-06 Yönetici onay/ret ekranında dekontu uygulama içinde görür (tek ekranda dekont + Onayla/Reddet) — /dekont-incele: görsel tam genişlik (dokununca büyür), PDF'i aç, paylaş, Onayla/Reddet; Kasa'da "Dekontu incele"
- [x] AN-01 Android'e hazır mimari: aynı apartmana iPhone ve Android'den davet koduyla katılım (Yasin, 12 Aralık) — sunucu zaten platformdan bağımsız; Android'de menü/metin sorusu uygulama içi pencere (DialogHost: Android uyarısı en çok 3 düğme gösteriyor, metin soramıyor), sekmelerde Material ikonları, Android 13 bildirim kanalı, davet sayfası Android'i tanıyor, SYSTEM_ALERT_WINDOW kapalı; CI: tüm ekran testleri Android'de de koşar (`npm run test:android`), `npm run check:android` (prebuild manifesti + JS paketi). Play hesabı ve FCM Yasin'de (QUESTIONS #23)

## Faz 9 — Başvuru sonrası geri bildirim (Yasin, 14 Aralık)

- [x] OB-01 Onay bekleyen ödemenin dekontu kartta önizleme olarak görünür (kasa); daire defterinde bekleyen ödemeye dokununca dekont ve onay ekranı açılır
- [x] OB-02 "Ödedim" bildirimi yönetici ve yardımcılara, onay/ret (nedeniyle) sakine push olarak gider; bildirime dokununca ilgili ekran açılır
- [x] OB-03 Uygulamasız sakin telefon numarasıyla eklenebilir (yalnız yönetim görür); daire sayfasında numara ve "Ara"

## Faz 6 — Güvenlik denetimi (Yasin'in 8 Aralık isteği: yayından önce son adım, açık kalmasın)

Yayın öncesi en son yapılır. Her madde bulgu + düzeltme + (mümkünse) kalıcı test/CI kontrolü ile kapanır. Rapor: `docs/SECURITY.md`.

- [ ] GV-01 Sır taraması: tüm git geçmişi (gitleaks), `.env`/anahtar sızıntısı yok; CI'a sır taraması adımı. Sohbete yazılan Resend anahtarı yenilenip eskisi silinir (Yasin)
- [ ] GV-02 Supabase: güvenlik advisor'ları sıfır uyarı; her tablo RLS açık; `anon` rolünün hiçbir tabloya erişemediği SQL testi; SECURITY DEFINER fonksiyonlarında `search_path` sabit ve yetki kontrolü
- [ ] GV-03 RLS saldırı testleri: başka apartman, eski kiracı, sakinin yönetici işlemi, başka dairenin dekontu (Storage), sahte `building_id` ile RPC — her biri "yapamamalı" testi
- [ ] GV-04 Auth: OTP süresi/uzunluğu, e-posta hız sınırı, oturum süresi, hesap silme; demo hesabın yetkileri yalnız demo apartmanla sınırlı
- [ ] GV-05 Storage: dekont/fiş/logo kovaları özel, imzalı bağlantı süresi kısa, dosya türü ve boyutu sunucuda da sınırlı
- [ ] GV-06 Edge Functions ve cron: JWT doğrulama, yalnız yetkili tetikleme, hata mesajlarında veri sızmıyor; Vault sırları yalnız gereken fonksiyonda
- [ ] GV-07 İstemci: oturum belirteci güvenli depoda (expo-secure-store), derin bağlantı/paylaşım girdileri doğrulanıyor, rapor HTML'inde kaçış, loglarda kişisel veri yok
- [ ] GV-08 Bağımlılıklar: `npm audit` yüksek/kritik sıfır; CI'da denetim; Dependabot
- [ ] GV-09 KVKK ve mağaza: veri envanteri, saklama süreleri, gizlilik etiketi tutarlılığı; hukukçu incelemesi için not (Yasin)
