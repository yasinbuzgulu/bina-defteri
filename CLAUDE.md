# Bina Defteri — Ajan çalışma kuralları

Bu repo **Bina Defteri** mobil uygulamasıdır: gönüllü apartman yöneticileri için aidat, ödeme geçmişi, gider ve duyuru uygulaması (iOS önce, Android sonra). Ürün kararlarının tek kaynağı `docs/SPEC.md`, iş listesi `docs/TASKS.md`'dir. Proje sahibi: Yasin (yazılımcı; Türkçe iletişim).

## Her oturumun başında

1. `docs/TASKS.md` dosyasını oku. İlk işaretlenmemiş (`- [ ]`) görevden devam et.
2. `docs/BLOCKERS.md` ve `docs/QUESTIONS.md` dosyalarında Yasin'in cevapladığı bir şey var mı bak; varsa önce onu uygula.
3. `git pull` yap; başka bir oturumun yarım bıraktığı iş varsa (TASKS.md'de `[~]` işaretli) önce onu bitir.

## Çalışma döngüsü (görev başına)

1. Görevi `[~]` (devam ediyor) olarak işaretle, commit + push et.
2. SPEC'teki ilgili hikâyeyi (GR-01, AD-03 ...) ve kabul kriterlerini oku.
3. **Önce test (TDD).** Hikâyenin kabul kriterlerini önce kırmızı yanan testlere çevir (ekran testi ve/veya `supabase/tests/*.sql`), sonra kodu yaz. Hata düzeltmesi de önce hatayı yakalayan bir regresyon testiyle başlar. Ayrıntı: `docs/TESTING.md`.
4. Kontroller: `npm run check` (tip + lint + testler). Ekran/gezinme değiştiyse `npm run test:e2e`. Veritabanı değiştiyse `npm run test:db` (yerel Supabase, migration'lar sıfırdan) ve Supabase advisor'ları. Hepsi geçmeden commit yok. Push sonrası GitHub Actions'ın yeşil olduğunu kontrol et; kırmızıysa önce onu düzelt.
5. Commit mesajı: `<HİKÂYE-KODU>: <kısa açıklama>` (ör. `AD-03: ödeme kaydetme ve borç dağıtımı`). Push et.
6. TASKS.md'de görevi `[x]` yap, yanına bir satır not yaz. Commit + push.

Küçük ve sık commit at: kullanım limiti oturumu her an kesebilir, push edilmemiş iş kaybolur.

## Kesin kurallar

- SPEC'teki bir ürün kararını değiştirme. Belirsizlik ya da daha iyi bir fikir → `docs/QUESTIONS.md`'ye yaz, en makul varsayımla devam et ve varsayımı oraya not et.
- 2 denemede çözülemeyen engel → `docs/BLOCKERS.md`'ye yaz (ne denendi, hata, Yasin'den ne lazım) ve sıradaki göreve geç.
- Anahtar, token, `.env` dosyası asla commit edilmez. `.env.example` güncel tutulur.
- Geri alınamaz işlemler (Supabase projesi silme/duraklatma, veri silme, force push, App Store'a gönderme) yapılmaz; gerekiyorsa BLOCKERS.md'ye yazılır.
- Supabase şema değişiklikleri her zaman `supabase/migrations/` altında dosya olarak tutulur ve aynı SQL MCP ile uzak projeye uygulanır; uzak veritabanında elle, dosyasız değişiklik yapılmaz.
- Yeni paket eklemeden önce Expo uyumluluğunu kontrol et (`npx expo install` kullan).
- Kullanıcıya görünen tüm metinler Türkçe, "siz" hitabıyla, sade. Metinler `src/i18n/tr.ts` içinde toplanır (ileride İngilizce eklenebilsin).

## Test kuralları (kalite güvencesi)

- Test **silinmez, atlanmaz (`skip`/`only`), beklentisi gevşetilmez**. Davranış bilinçli değiştiyse test SPEC ile birlikte güncellenir ve commit mesajında yazılır.
- Kapsam eşiği (`package.json > jest.coverageThreshold`) yalnız yükselir.
- Her yeni ekran ya da akış en az bir ekran testiyle gelir (`src/test/render.tsx` → `renderScreen`); her yeni RPC/RLS kuralı en az bir "görmemeli/yapamamalı" SQL testiyle.
- Refactor öncesi ilgili davranışın testi yoksa önce test yazılır, sonra refactor yapılır.
- **Aynı hata ikinci kez yaşanmaz.** Her hata düzeltilirken önce onu yakalayan otomatik kontrol yazılır (test, CI adımı ya da derleme kontrolü) ve `docs/HATALAR.md`'ye bir satır eklenir: belirti, kök neden, kontrol. Kontrol, düzeltme olmadan kırmızı yandığı görülerek doğrulanır.
- Kullanılmayan kod, bağımlılık ve dosya bırakılmaz (`npm run unused`); hata ayıklarken oluşturulan deneme verisi aynı işin sonunda silinir. Yorumlar yalnız "neden"i anlatır.

## Teknik kararlar (SPEC "Teknik yığın" bölümünün özeti)

- Expo (güncel kararlı SDK), React Native, TypeScript strict, Expo Router.
- Supabase: Postgres + RLS, Auth (e-posta OTP), Storage, Edge Functions. Bölge: Frankfurt (eu-central-1).
- Veri: @tanstack/react-query + supabase-js, zod; formlar react-hook-form + zod.
- Para her yerde **kuruş cinsinden tam sayı**; gösterim `1.250,00 ₺` (`src/lib/money.ts`). Float ile para hesabı yasak.
- Tarihler `tr-TR`, dönemler `YYYY-MM`.
- İstemci kritik tablolara doğrudan yazmaz: davet kabulü, toplu aidat, ödeme dağıtımı, taşınma Postgres RPC fonksiyonlarıyla tek transaction'da yapılır.
- Her RLS kuralı için en az bir "görmemeli" testi (başka apartman, eski kiracı, yeni kiracının eski borçları).

## Tasarım kalitesi

Rakiplerden ayrışmamızın ana yolu arayüz. Hedef: sakin, güven veren, modern; "şablon uygulama" gibi görünmemeli.

- Tema token'ları `src/theme/tokens.ts`: zemin sıcak kırık beyaz (#FAF8F4 civarı), ana renk mürekkep lacivert (#1F3A5F), vurgu kehribar (#E8A33D) yalnız birincil buton için; durum renkleri (Ödendi yeşil, Bekliyor kehribar, Gecikti kırmızı) her zaman yazıyla birlikte. Koyu mod desteklenir.
- Sistem fontu, Dynamic Type; tutarlar büyük ve tabular rakamlarla. Köşeler 12–16, gölge çok az, ince çizgiler.
- Her ekranda en fazla bir birincil buton. Boş durumlar tek aksiyonla yönlendirir. Yüklemede iskelet görünüm.
- Dokunma alanı ≥ 44 pt, kontrast ≥ 4,5:1, ikon butonlarda erişilebilirlik etiketi.
- Cihaz uyumu: iPhone ve iPad, dikey ve yatay, iPad bölünmüş ekran (320 pt'ye kadar). Ekranlar `Screen`/`KeyboardScreen` ile kurulur (640 pt ortalanmış sütun, yan güvenli alanlar, kaydırma); yan yana kutular dar pencerede alt alta geçer, tutar asla kesilmez. Her yeni ekran `e2e/smoke.mjs` SCENARIOS'a eklenir; duman testi 7 cihaz boyutunda taşma, üst üste binme, ulaşılamayan öğe ve kesilen tutar arar.
- Haptik: ödeme kaydedildiğinde, davet kopyalandığında. Geçişler kısa ve doğal (reanimated).
- Logo `assets/logo.png`, ikon `assets/icon.png` (Yasin ChatGPT'de üretti). Yoksa geçici ikon kullan ve BLOCKERS'a not düş.
- Her ana ekran bittiğinde iOS Simulator yoksa bile web önizlemesi ya da bileşen testleriyle düzen kontrol edilir; sabah Yasin'in göreceği ilk izlenim önemli.

## Sabah raporu

Her oturumun sonunda (ya da limit yaklaşınca) `docs/MORNING.md`'yi güncelle:
- Ne bitti (hikâye kodlarıyla), ne yarım kaldı
- Nasıl denenir (komutlar, demo hesap bilgisi)
- Yasin'den beklenenler (BLOCKERS/QUESTIONS özeti)
