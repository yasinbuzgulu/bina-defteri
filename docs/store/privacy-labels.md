# App Privacy (gizlilik etiketi) cevapları

Kaynak: uygulamanın gerçek veri akışı (Supabase Frankfurt, Expo push). Üçüncü taraf analitik, reklam ya da çökme SDK'sı **yok**.

**Do you or your third-party partners collect data from this app?** → Yes

**Tracking:** No (hiçbir veri izleme amacıyla kullanılmıyor, IDFA yok, App Tracking Transparency gerekmez)

| Apple kategorisi | Veri türü | Toplanıyor mu | Kullanıcıya bağlı | Amaç |
| --- | --- | --- | --- | --- |
| Contact Info | Name (ad, soyad) | Evet | Evet | App Functionality |
| Contact Info | Email Address (giriş) | Evet | Evet | App Functionality |
| Contact Info | Phone Number (isteğe bağlı) | Evet | Evet | App Functionality |
| User Content | Photos or Videos (dekont, fiş, logo, duyuru fotoğrafı) | Evet | Evet | App Functionality |
| User Content | Other User Content (duyurular, ödeme/borç kayıtları, giderler) | Evet | Evet | App Functionality |
| Identifiers | User ID (hesap kimliği) | Evet | Evet | App Functionality |
| Financial Info | — | Hayır (SPEC kararı: ödeme kayıtları "Other User Content" sayılır; kart/banka bilgisi alınmaz) | | |
| Location, Contacts, Browsing, Search, Health, Purchases, Usage Data, Diagnostics, Sensitive Info | — | Hayır | | |

Notlar:
- Push bildirim anahtarı (Expo push token) Apple'ın listesinde ayrı bir tür değildir; yalnız bildirim iletmek için kullanılır ve çıkışta/hesap silmede silinir.
- Apartmanın IBAN'ı yöneticinin kendi girdiği apartman bilgisidir (kişinin finansal hesabı olarak işlenmez); temkinli olmak isterseniz Financial Info > Other Financial Info (App Functionality, linked) işaretlenebilir — QUESTIONS'a bakın.
- Veri silme: Profil > Hesabı sil (uygulama içi) ve destek e-postası.

## Google Play — Data safety (hesap alınınca)
Aynı tablo; ek olarak "Data is encrypted in transit: Yes", "Users can request deletion: Yes", hesap silme web URL'si: https://yasinbuzgulu.github.io/bina-defteri/destek.html#hesap-silme.
