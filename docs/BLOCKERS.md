# Engeller (Yasin'den beklenenler)

Biçim: tarih — başlık · ne denendi · hata · Yasin'den ne lazım. Çözülünce `~~üstü çizili~~` yapın ya da altına "Çözüldü:" yazın.

## 2026-12-07 — GitHub erişimi yok (repo oluşturulamadı, push yapılamıyor)
- **Denendi:** `gh auth status` (GH_TOKEN ve GITHUB_TOKEN ile), `list_repos` (oturuma bağlı repo yok).
- **Hata:** "The token in GH_TOKEN is invalid." Oturumda geçerli GitHub kimliği yok; `bina-defteri` reposu oluşturulamadı.
- **Sonuç:** Tüm iş bu bulut oturumunun konteynerinde **yerel git reposunda** (`/home/user/bina-defteri`, dal `main`) commit'lendi ama push edilemedi. Konteyner kapanırsa iş kaybolabilir.
- **Yasin'den:** https://claude.ai/connect-github adresinden GitHub hesabını yeniden bağla (Claude GitHub App'in kurulu olduğundan emin ol), özel `bina-defteri` reposunu oluştur (boş), sonra bu oturuma "repoyu bağla ve push et" yaz. Ben `git remote add origin ... && git push -u origin main` yaparım.
- **Not:** Yeni bir oturum (zamanlanmış görev dahil) bu yerel repoyu göremez; bu yüzden devam görevleri yeni oturum açmak yerine **bu oturuma** kuruldu.

## ~~2026-12-07 — İkon ve logo dosya olarak gelmedi~~
- **Çözüldü (8 Ara):** Görseller dosya olarak geldi; `assets/icon.png` (1024) ve `assets/logo.png` artık sizin orijinalleriniz. Splash ve uygulama içi işaret SVG kopyadan üretilmeye devam ediyor.

- Görseller sohbete resim olarak geldi ama dosyaya kaydedilmedi. Tasarımınız birebir SVG olarak yeniden çizildi (`assets/brand/*.svg`) ve `assets/icon.png` (1024, şeffaflıksız), `assets/logo.png`, splash ve favicon bundan üretildi.
- İsterseniz ChatGPT'deki orijinal PNG'leri `assets/icon.png` ve `assets/logo.png` üzerine koyun; uygulama içindeki marka işareti SVG'den çizilir (`src/components/BrandMark.tsx`).

## 2026-12-07 — E-posta ile kod girişi için Supabase ayarı (GR-01)
- Uygulama `signInWithOtp` + `verifyOtp` (6 haneli kod) kullanıyor. Supabase'in varsayılan e-postası **yalnız link** içerir, kod içermez.
- **Yasin'den (5 dk):** Supabase Dashboard > Authentication > Emails > Templates > **Magic Link** ve **Confirm signup** şablonlarına kodu ekleyin, ör.:
  `<h2>Bina Defteri giriş kodunuz</h2><p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p><p>Kod 10 dakika geçerlidir.</p>`
- Authentication > Providers > Email: "Email OTP Expiration" = 600 sn, OTP uzunluğu 6.
- **Önemli:** Supabase'in yerleşik e-posta servisi saatte ~2 e-posta ve yalnız proje ekibindeki adreslere gönderir. Gerçek sakinler için Authentication > SMTP Settings'ten kendi SMTP'nizi (Resend, Brevo, Amazon SES vb.) bağlayın. O zamana kadar kendi e-postanız ve demo hesap çalışır.
- Demo hesap (`demo@binadefteri.app` / `246810`) e-posta göndermeden şifreyle girer; bu ayardan etkilenmez.

## 2026-12-07 — Konteynerden Supabase API'sine ağ erişimi yok
- `ymsvhjrecyfnoibihmef.supabase.co` bu bulut oturumunun ağ izin listesinde değil (403). Veritabanı işleri MCP ile yapıldı ve test edildi; ancak uygulamayı bu konteynerde canlı backend ile çalıştıramıyorum. Web önizleme ekran görüntüleri örnek (mock) veriyle alındı.
- İsterseniz ortam ayarlarında bu host'a izin verin; sonraki oturumlar uçtan uca deneyebilir.
