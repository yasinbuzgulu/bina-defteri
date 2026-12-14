# App Review notları (App Store Connect > App Review Information)

**Sign-in required:** Yes

- **User name:** demo@binadefteri.app
- **Password:** 246810

## Notes (İngilizce yapıştırın)

```
Thank you for reviewing Bina Defteri.

HOW TO SIGN IN
The app uses passwordless e-mail sign-in with a 6-digit one-time code.
For review, use the demo account below. No e-mail is sent for it: type the
code directly on the code screen.
  E-mail: demo@binadefteri.app
  Code:   246810
The demo account is the manager of a sample building ("Lale Apartmanı")
with 13 units, four months of dues, payments, pending "I paid" notices,
expenses and announcements, so every feature can be tried.

FIRST SCREEN
For the demo account a short guided tour opens on the home screen every
time; tap "İleri" (Next) to follow it or "Geç" (Skip) to close it.

SHARE EXTENSION
Residents can share a bank receipt (image or PDF) from another app's Share
sheet to Bina Defteri; the app then opens the "I paid" form with the file.

PAYMENTS
The app does not take or process any payments. Residents pay their building
dues outside the app (cash or bank transfer) as they always have; the app
only records them. There is no in-app purchase or subscription in this
version.

USER-GENERATED CONTENT (Guideline 1.2)
Announcements are visible only to members of the same building.
- Filter: announcements are checked on the server before they are saved;
  text with profanity or insults is rejected with an explanation.
- Report: every announcement has a "..." menu with "Report inappropriate
  content". A report instantly sends a push notification to the building's
  managers and to the developer, and is reviewed within 24 hours.
- Block: the same menu has "Hide this person's announcements".
- Managers can remove any announcement; violating accounts are suspended.
- The Terms of Use (shown at sign-up and in Profile > Legal) state zero
  tolerance for objectionable content. Contact: binadefteri.app@gmail.com

ACCOUNT DELETION (Guideline 5.1.1(v))
Profile tab > "Hesabı sil" (Delete account). (Disabled for the shared demo
account so the review data stays intact; it works for any other account.)

PERMISSIONS
Camera / photo library: only when the user attaches a receipt, expense
photo, logo or announcement photo. Notifications: asked on the
Announcements screen with an explanation, never at first launch.

The app's interface is in Turkish.
```

## Kontrol (gönderimden önce)
- [ ] Demo hesapla giriş üretim veritabanında çalışıyor (`supabase/seed` demo verisi uzak projede)
- [ ] Demo apartmanın verisi taze: en az son 3 ayın aidatı var (gerekirse yönetici olarak bu ayın aidatını oluşturun)
- [ ] Contact information: ad, telefon, e-posta (Yasin)
