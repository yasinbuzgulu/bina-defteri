# Test stratejisi

Amaç: yeni bir özellik ya da refactor, eski bir özelliği **sessizce** bozamasın. Bozarsa testler kırmızı yanar ve CI birleştirmeyi durdurur.

## Katmanlar

| Katman | Ne test eder | Nerede | Komut |
| --- | --- | --- | --- |
| Birim | Saf mantık: para, tarih, dönem, rapor HTML'i, dekont dosyası, IBAN, borç defteri | `src/**/__tests__/*.test.ts` | `npm test` |
| Ekran | Kullanıcının gördüğü ve yaptığı: buton → doğru RPC, doğru parametre; boş/hata/yükleme durumları | `src/app/__tests__/*.test.tsx`, `src/components/__tests__` | `npm test` |
| Veritabanı | Migration'lar sıfırdan kurulur; RLS ve RPC kuralları ("görmemeli", "yapamamalı") | `supabase/tests/*.sql` | `npm run test:db` |
| Duman (smoke) | Web derlemesi açılıyor, ana ekranlarda konsol hatası yok | `e2e/` | `npm run test:e2e` |

CI (`.github/workflows/ci.yml`) her push ve PR'da tip kontrolü, lint, birim/ekran testleri (kapsam eşiğiyle), veritabanı testleri ve web duman testini koşturur.

## Kurallar (TDD)

1. **Önce test.** Yeni hikâye ya da hata düzeltmesi, önce kırmızı yanan bir testle başlar. Sonra kod yazılır, test yeşile döner.
2. **Her hata bir regresyon testi bırakır.** Düzeltilen her hata, tekrarlanırsa yakalayacak bir test ekler. Test adında hikâye ya da hata kodu geçer.
3. **Test silinmez, atlanmaz, gevşetilmez.** Kırmızı bir testi geçirmek için silmek, `skip`/`only` eklemek ya da beklentiyi zayıflatmak yasaktır. Davranış bilinçli olarak değiştiyse test SPEC ile birlikte güncellenir ve commit mesajında yazılır.
4. **Kapsam eşiği düşürülmez.** `package.json > jest.coverageThreshold` yalnız yükselir.
5. **Para, tarih ve RLS testsiz değişmez.** Bunlara dokunan her değişiklikte ilgili birim ya da veritabanı testi olmalı.
6. **Her RLS kuralı için en az bir "görmemeli" testi** yazılır: başka apartman, eski kiracı, yeni kiracının eski borçları, başka sakin.
7. **Commit öncesi:** `npm run check`, veritabanı değiştiyse `npm run test:db`. Hepsi yeşil olmadan commit yok.

## Ekran testleri nasıl yazılır

Ekranlar gerçek sağlayıcılar (tema, react-query, oturum, apartman) ve expo-router ile açılır. Ağ, bellek içi sahte Supabase'e gider (`src/test/fakeBackend.ts`). Gerçek supabase-js kullanıldığı için sorgu kodunun kendisi de test edilir.

```tsx
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import IPaid from '@/app/odedim';
import { charge, residentDb } from '@/test/factories';
import { renderScreen } from '@/test/render';

it('seçilen ayları submit_payment ile iletir', async () => {
  const { backend } = await renderScreen('/odedim', { odedim: IPaid }, {
    db: residentDb({ charges: [charge('2026-11'), charge('2026-12')] }),
    rpc: { submit_payment: () => 'yeni-id' },
  });
  await fireEvent.press(await screen.findByLabelText(/^Kas 2026/));
  await fireEvent.press(screen.getByText('Bildirimi gönder'));
  await waitFor(() => expect(backend.rpcCalls('submit_payment')).toHaveLength(1));
  expect(backend.rpcCalls('submit_payment')[0]).toMatchObject({ p_donemler: ['2026-11'] });
});
```

- Veriyi `src/test/factories.ts` ile kurun (`residentDb`, `managerDb`, `charge`, `payment`…). Her test kendi durumunu açıkça kursun.
- RPC'lerin sonucu `rpc: { ad: (args, db) => ... }` ile verilir; hata için `throw new Error('yetki_yok')`.
- `fireEvent` RNTL v14'te **asenkron**: her zaman `await fireEvent...`.
- Metinleri `tr` sözlüğünden alın (`tr.iPaid.send`); metin değişince test kırılmaz.
- Yerel modüller (haptik, paylaşım, tarayıcı, paylaşım eklentisi) `src/test/setup.ts`'de sahte; çağrıları `jest.mocked(...)` ile doğrulanabilir.

### Test altyapısındaki tuzaklar (çözüldü, bozmayın)

- `renderRouter` kendi içinde `jest.useFakeTimers()` açıyor. `renderScreen` çizimden sonra gerçek zamana döner. Sahte sunucu Node'un `Response`'u yerine yalnız Promise kullanan sade bir yanıt döner; aksi hâlde çizim sırasında başlayan istekler asılı kalır.
- react-query bildirimleri testte mikro görevle yapılır (`notifyManager.setScheduler`), zamanlayıcıyla değil.
- `src/test/setup*.ts` ve `src/test/backend.ts` hiçbir uygulama modülünü (`@/...`, `render.tsx`) import etmez. Ederse modül, test dosyasındaki `jest.mock(...)`'tan önce yüklenir ve taklit sessizce devreye girmez.
- Yerel diyaloglar (eylem menüsü, metin sorusu, uyarı) `captureDialogs()` ile yakalanır (`src/test/dialogs.ts`); `src/lib/actionSheet.ts` gerçekten çalışır.
- Bir dosyada `Redirect` ile gezinen bir testten sonraki test, önceki testin gezinme durumuyla başlayabiliyor (expo-router test aracı). Yönlendirme akışlarını ayrı dosyalara bölün ya da aynı testte doğrulayın.
- Testlerde react-query bildirimleri hemen gelir, telefonda ise setTimeout ile gecikir. Kaydet-sonra-yönlendir akışlarını `withLateQueryNotifications` (`src/test/lateNotify.ts`) ile de deneyin.
- `jest.mock` fabrikasında değişen dönüş değeri için `mock` önekli bir değişken kullanın (ör. `mockPicked`); `jest.fn()` taklitleri her testten sonra `restoreAllMocks` ile sıfırlanır.

## Kapsam eşiği

`npm run check` ve CI testleri `--coverage` ile koşar; eşik altına düşerse kırmızı yanar (`package.json > jest.coverageThreshold`).

- Tüm `src/` sayılır (yalnız testlerin yüklediği dosyalar değil). 2026-12-08 tabanı: satır %32, dal %30, fonksiyon %25.
- Para (`src/lib/money.ts`) ve ay seçimi (`src/features/cash/periods.ts`) %100; rapor HTML'i ve paylaşılan dosya denetimi satırda %100.
- Eşik **yalnız yükselir**. Yeni testler oranı artırdıysa aynı commit'te eşiği yeni değerin bir altına çekin.

## Duman testi (web)

```bash
npm run test:e2e
```

Web derlemesi alır (`e2e/.dist`), gerçek Chromium'da yönetici, sakin ve oturumsuz olarak ana ekranları gezer. Her ekranda beklenen metin görünmeli; "Yüklenemedi", sayfa hatası ya da konsol hatası testi kırar. Supabase istekleri tarayıcıda yakalanır ve `e2e/fixtures.json` (demo apartman verisi) ile cevaplanır; gerçek projeye istek gitmez. Ekran görüntüleri `e2e/.artifacts/` altına yazılır (CI'da "duman-ekranlari" olarak indirilebilir). Derleme hazırsa `SKIP_BUILD=1 npm run test:e2e`.

Yeni ana ekran eklendiğinde `e2e/smoke.mjs` içindeki `SCENARIOS` listesine bir satır eklenir.

## Veritabanı testleri

```bash
npx supabase db start
```

```bash
npm run test:db
```

İlk komut Docker'da yerel Postgres'i açar. İkincisi tüm migration'ları sıfırdan kurar ve `supabase/tests/*.sql` dosyalarını koşturur. Her dosya bir `DO` bloğudur: başarıda `raise exception 'TUM_TESTLER_GECTI'` ile biter, böylece her şey geri alınır. Başka bir hata testi kırmızı yapar.

Yeni bir migration'da:
1. Önce `supabase/tests/<konu>_test.sql`'e beklenen davranışı ve en az bir "görmemeli/yapamamalı" durumu yazın; kırmızı yandığını görün.
2. Migration'ı `supabase/migrations/` altına yazın; `npm run test:db` yeşile dönsün.
3. Aynı SQL'i uzak projeye MCP ile uygulayın.

### Bilinen uyarı

Paralel çalışmada jest bazen "A worker process has failed to exit gracefully" der. Ekran testlerinden birinde
kapanmayan bir zamanlayıcı kalıyor (supabase-js/Toast adayları); her test dosyası `-i` ile tek başına temiz kapanır,
çıkış kodu 0'dır ve CI'ı bekletmez. Kaynağı bulununca bu not silinecek.
