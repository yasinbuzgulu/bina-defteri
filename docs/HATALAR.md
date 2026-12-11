# Hata defteri

Kural: bir hata ikinci kez yaşanmaz. Her hata düzeltilirken önce onu yakalayan otomatik bir kontrol yazılır (test, CI adımı ya da derleme kontrolü), sonra buraya bir satır eklenir. Otomatik kontrol mümkün değilse "Elle" yazılır ve nedeni belirtilir.

| Tarih | Belirti | Kök neden | Kontrol |
|---|---|---|---|
| 8 Ara | TestFlight'ta "internet bağlantısı yok" | `.env` EAS'a gitmiyor; derlemede Supabase adresi yoktu | `scripts/check-supabase-env.mjs` (derleme başında, eksikse durur); `src/lib/__tests__/errors.test.ts` |
| 9 Ara | Build 3'te giriş "bir şeyler ters gitti" | Expo'nun Supabase entegrasyonu EAS'taki adresi ABD'de açtığı başka projeye çevirdi; anahtar uyuşmadı | `scripts/check-supabase-env.mjs` adres ve anahtarı Supabase'e sorarak doğrular, uyuşmazsa derleme durur |
| 8 Ara | Apartman logosu kaydedilmiyor | Storage `upsert` SELECT kuralı istiyor, `logos`'ta yoktu; hata sessizce yutuluyordu | `supabase/tests/logos_test.sql`; `src/features/building/__tests__/uploadLogo.test.ts`; logo yüklenemezse kullanıcıya uyarı |
| 8 Ara | PDF raporda içerik kenara yapışık | iOS, PDF'te CSS `@page` kenar boşluğunu yok sayıyor | `src/features/report/__tests__/share.test.ts` (kenar boşluğu PDF oluştururken veriliyor) |
| 8 Ara | Web'de rapor yerine ekran yazdırılıyor | expo-print web'de `window.print()` çağırıyor | `src/features/report/__tests__/webPrint.test.ts` |
| 8 Ara | Paylaşım uzantısı yaması uygulanmadı | Eklentide Swift dosya adı yanlıştı; dosya bulunamayınca sessizce geçiyordu | `plugins/__tests__/shareExtension.test.ts`: dosya yoksa eklenti hata verir, derleme durur |
| 8 Ara | Bankadan paylaşılan PDF dekont uzantıyı kapatıyor | Bazı bankalar PDF'i dosya değil veri olarak paylaşıyor | `plugins/__tests__/shareExtension.test.ts` (veri olarak PDF yaması) |
| 9 Ara | Ad-soyad ekranı ikinci kez geliyor | Davet ekranı profil yüklenmeden "profil eksik" sanıp yönlendiriyordu | `src/app/__tests__/davet.test.tsx`, `src/app/__tests__/profil-tamamla.test.tsx` |
| 9 Ara | Build 4'te kod sonrası ad-soyad ekranı yine iki kez | expo-router `Redirect` odaktaki ekran her çizildiğinde yeniden yönlendiriyor; giriş kapısı veriler geldikçe birkaç kez çiziliyor | `src/app/__tests__/gate.test.tsx`; `Redirect` lint ile yasak, yerine `Navigate` (bir kez yönlendirir) |
| 9 Ara | Projede kimsenin eklemediği `expo-sqlite`; kullanılmayan kod | Dışarıdan eklenen bağımlılık ve ölü kod fark edilmiyordu | `npm run unused` (knip), CI'da ve `npm run check`'te |
| 9 Ara | Supabase Storage'da deneme dosyası kaldı | Hata ayıklarken oluşturulan dosya silinmedi | Elle: deneme verisi aynı işin sonunda silinir (CLAUDE.md) |
| 8 Ara | Giriş e-postasında kod yok | Supabase varsayılan şablonu kullanılıyordu | Elle: `node scripts/setup-auth.mjs` (ayar Supabase panelinde; CI'dan erişilemiyor). Yayından önce bir giriş denenir |
| 7 Ara | Test taklitleri devreye girmiyor | Kurulum dosyası uygulama modülünü taklitlerden önce yüklüyordu | `docs/TESTING.md` "tuzaklar"; ilgili ekran testleri |
| 9 Ara | Testler tek tek geçiyor, birlikte kırılıyor | expo-router test aracı gezinme durumunu aynı dosyada sonraki teste taşıyor | `docs/TESTING.md` "tuzaklar" |
| 9 Ara | Build 5'te de ad-soyad formu kaydettikten sonra yeniden açıldı | Form, profil yenilenir yenilenmez yönlendiriyordu; telefonda react-query bildirimi setTimeout ile geldiği için giriş kapısı eski profili görüyordu. Testlerde bildirim anında geldiğinden görünmüyordu | `profil-tamamla-gecikme.test.tsx`, `davet-katil-gecikme.test.tsx` (`withLateQueryNotifications`). Kural: veri değişikliğinden sonra yönlendirme, yeni veri ekrana ulaşınca yapılır (mutation `onSuccess` ya da veriye bağlı effect) |
| 9 Ara | Başlangıç ekranında Çıkış yap'a basınca hiçbir şey olmadı | Oturum kapanınca yönetici ve sakin bölümleri giriş ekranına dönüyordu, başlangıç ekranı oturumu dinlemiyordu | `src/app/__tests__/baslangic.test.tsx`. Kural: Çıkış düğmesi olan her ekran oturum kapanınca `Navigate` ile `/`'a döner |
| 9 Ara | Giriş kodu gönderirken "Bir şeyler ters gitti" | Aynı adrese 60 saniye içinde ikinci kod istendi; Supabase 429 döndü, uygulama bu hatayı tanımıyordu | `giris.test.tsx` (429'da kod ekranına geçer), `errors.test.ts` (429 bekleme mesajı olur) |
| 10 Ara | Duyuru yayınlayan okunma sayısını 0 görüyor; uygulama açıkken gelen duyuru listede yok, bildirime dokununca da yok | Okunma kaydı sunucuya düşüyordu ama ekranlar yalnız elle yenilenince veri çekiyordu; bildirim gelince liste yenilenmiyordu | `live.test.tsx` (Realtime ile yenileme), `PushBootstrap.test.tsx` (bildirim gelince ve dokununca yenileme), `supabase/tests/realtime_test.sql` (tablolar canlı yayında) |
| 10 Ara | iPad'de uygulama dikine uzun, büyütülmüş iPhone gibi | Uygulama yalnız iPhone için derleniyordu; ekranlarda genişlik sınırı yoktu | Duman testi 4 cihaz boyutunda yatay taşma ve 640 pt sütun kontrolü (`e2e/smoke.mjs`), `plugins/__tests__/appConfig.test.ts` |
| 11 Ara | iPad yatayken uygulama dikey kalıyordu | Uygulama yalnız dikey ayarlıydı | `plugins/__tests__/appConfig.test.ts` (tüm yönler, bölünmüş ekran) |
| 11 Ara | Yatay telefonda başlangıç ekranı kesiliyor, Çıkış yap kartın üstüne biniyordu | Ekran kaydırılamıyordu | Duman testi: yatay iPhone, üst üste binme ve ekran dışında kalan öğe kontrolü |
| 11 Ara | iPad bölünmüş ekranda kasa tutarları kesiliyordu | Kutular dar pencerede de yan yana zorlanıyordu | Duman testi: 320 pt pencere, kesilen tutar kontrolü |
