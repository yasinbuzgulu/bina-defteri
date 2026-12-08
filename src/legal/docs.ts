import { SUPPORT_EMAIL } from '@/lib/site';
/**
 * Hukuki metinler (taslak). Yayından önce bir hukukçuya okutulmalı ve veri sorumlusu
 * bilgileri tamamlanmalı (docs/QUESTIONS.md #11). Statik site (`web/`) aynı metni kullanır.
 */
export type LegalDocKey = 'gizlilik' | 'kvkk' | 'sartlar';
export type LegalDoc = {
  title: string;
  updated: string;
  intro: string;
  sections: { heading: string; body: string[] }[];
};

const CONTACT = SUPPORT_EMAIL;
const UPDATED = '8 Aralık 2026';

export const legalDocs: Record<LegalDocKey, LegalDoc> = {
  kvkk: {
    title: 'KVKK aydınlatma metni',
    updated: UPDATED,
    intro:
      '6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında, Bina Defteri uygulamasını kullanırken kişisel verilerinizin nasıl işlendiğini açıklarız.',
    sections: [
      {
        heading: 'Veri sorumlusu',
        body: [
          `Bina Defteri uygulamasının geliştiricisi veri sorumlusudur. Bize ${CONTACT} adresinden ulaşabilirsiniz.`,
        ],
      },
      {
        heading: 'İşlenen veriler',
        body: [
          'Kimlik ve iletişim: ad, soyad, e-posta adresi, isteğe bağlı telefon.',
          'Apartman bilgileri: apartman adı ve adresi, daire, oturma tarihleri, ev sahibi/kiracı bilgisi.',
          'Mali kayıtlar: aidat ve ek borçlar, ödemeler, ödeme yöntemi, dekont ve fiş fotoğrafları, giderler.',
          'Kullanım verileri: duyuruların okunma bilgisi, bildirim için cihaz anahtarı (push token), şikâyet ve gizleme tercihleri.',
        ],
      },
      {
        heading: 'İşleme amaçları',
        body: [
          'Apartmanın aidat, ödeme, gider ve duyuru kayıtlarını tutmak ve size göstermek.',
          'Giriş yapmanızı sağlamak (e-posta ile tek kullanımlık kod).',
          'Duyuru ve borç hatırlatma bildirimleri göndermek (yalnız izin verirseniz).',
          'Uygunsuz içerik bildirimlerini yönetime iletmek, hizmetin güvenliğini sağlamak.',
        ],
      },
      {
        heading: 'Hukuki sebepler',
        body: [
          'Sözleşmenin kurulması ve ifası için gerekli olması (KVKK m.5/2-c), veri sorumlusunun meşru menfaati (m.5/2-f) ve bildirimler gibi isteğe bağlı işlemler için açık rızanız (m.5/1).',
        ],
      },
      {
        heading: 'Kimler görür, kime aktarılır',
        body: [
          'Apartman yönetimi daire defterinizi görür. Diğer sakinler sizin borç ve ödemelerinizi görmez; yönetim izin verirse yalnızca apartmanın toplam gelir-gider özetini görür.',
          'Veriler Supabase altyapısında, Avrupa Birliği’nde (Frankfurt) barındırılır. Bildirimler Expo ve Apple/Google bildirim servisleri üzerinden iletilir. Bu hizmet sağlayıcılar yurt dışında bulunduğundan aktarım açık rızanıza dayanır.',
          'Verileriniz reklam amacıyla kullanılmaz ve satılmaz.',
        ],
      },
      {
        heading: 'Saklama süresi',
        body: [
          'Hesabınız açık olduğu sürece saklanır. Hesabınızı sildiğinizde kimlik ve iletişim bilgileriniz silinir; apartmanın muhasebesi bozulmasın diye geçmiş ödeme kayıtları "Silinmiş kullanıcı" adıyla kalır.',
        ],
      },
      {
        heading: 'Haklarınız (KVKK m.11)',
        body: [
          'Verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme, aktarıldığı üçüncü kişileri bilme, itiraz etme ve zarar hâlinde tazminat isteme haklarına sahipsiniz.',
          `Başvurularınızı ${CONTACT} adresine iletebilirsiniz; en geç 30 gün içinde yanıtlanır.`,
        ],
      },
    ],
  },
  gizlilik: {
    title: 'Gizlilik politikası',
    updated: UPDATED,
    intro:
      'Bina Defteri, gönüllü apartman yöneticileri ve sakinler için bir kayıt uygulamasıdır. Gizliliğinizi şu ilkelerle koruruz.',
    sections: [
      {
        heading: 'Topladığımız bilgiler',
        body: [
          'Hesap için e-posta adresiniz, adınız ve isteğe bağlı telefonunuz; apartman, daire, borç, ödeme, gider ve duyuru kayıtları; izin verirseniz bildirim anahtarı. Konum, rehber veya reklam kimliği toplamayız.',
        ],
      },
      {
        heading: 'Nasıl kullanırız',
        body: [
          'Yalnızca uygulamanın çalışması için: kayıtları göstermek, giriş kodu göndermek, duyuru ve hatırlatma bildirimi iletmek. Takip, reklam veya profil çıkarma yapmayız.',
        ],
      },
      {
        heading: 'Kimler görür',
        body: [
          'Her apartmanın verisi yalnız o apartmanın üyelerine açıktır. Sakinler yalnız kendi dairelerinin kayıtlarını görür; taşınan kiracı eski apartmanını, yeni kiracı önceki kiracının borçlarını göremez.',
        ],
      },
      {
        heading: 'Fotoğraflar',
        body: [
          'Dekont (fotoğraf ya da PDF), fiş ve duyuru fotoğrafları özel depolamada tutulur ve yalnız yetkili kişilere kısa süreli bağlantıyla gösterilir. Bir dekont değiştirildiğinde önceki dosya kayıt bütünlüğü için saklanır.',
        ],
      },
      {
        heading: 'Hesap silme',
        body: [
          'Profil > Hesabı sil ile hesabınızı istediğiniz an silebilirsiniz. Ayrıntılar KVKK aydınlatma metnindedir.',
        ],
      },
      {
        heading: 'Çocuklar',
        body: ['Uygulama 18 yaşından küçükler için tasarlanmamıştır.'],
      },
      {
        heading: 'İletişim',
        body: [`Sorularınız için: ${CONTACT}`],
      },
    ],
  },
  sartlar: {
    title: 'Kullanım şartları',
    updated: UPDATED,
    intro: 'Bina Defteri’ni kullanarak aşağıdaki şartları kabul etmiş olursunuz.',
    sections: [
      {
        heading: 'Hizmet',
        body: [
          'Bina Defteri bir kayıt ve iletişim aracıdır. Para transferi yapmaz, ödeme almaz; ödemeler apartmanın banka hesabına sizin tarafınızdan yapılır.',
        ],
      },
      {
        heading: 'Sorumluluklarınız',
        body: [
          'Girdiğiniz bilgilerin doğru olmasından ve hesabınızın güvenliğinden siz sorumlusunuz.',
          'Duyurularda yasa dışı, hakaret içeren, kişisel veri ifşa eden veya taciz niteliğinde içerik paylaşılamaz. Bu tür içeriğe ve kötüye kullanan kullanıcılara hiçbir şekilde tolerans gösterilmez.',
          'Uygunsuz içeriği duyurudaki “…” menüsünden bildirebilir, o kişinin duyurularını gizleyebilirsiniz. Bildirimler apartman yönetimine ve bize ulaşır; en geç 24 saat içinde incelenir, içerik kaldırılır ve gerekirse paylaşan kullanıcının hesabı kapatılır.',
        ],
      },
      {
        heading: 'Yönetimin rolü',
        body: [
          'Apartman kayıtlarının doğruluğu apartman yönetiminin sorumluluğundadır. Bina Defteri, yönetim ile sakinler arasındaki uyuşmazlıklarda taraf değildir.',
        ],
      },
      {
        heading: 'Dekontlar',
        body: [
          'Bina Defteri, yüklenen dekont ve belgelerin gerçekliğini, tutarını veya ödemenin yapılıp yapılmadığını doğrulamaz. Uygulama yalnızca yüklenen belgeyi saklar; görüntülenmesini, indirilmesini, paylaşılmasını ve onaylanmadan önce değiştirilmesini sağlar.',
          'Bir ödemenin hesaba geçtiğini kontrol etmek ve onaylamak apartman yönetiminin sorumluluğundadır. Gerçeğe aykırı belge yükleyen kişi bundan doğan hukuki sonuçlardan kendisi sorumludur.',
        ],
      },
      {
        heading: 'Hizmetin sürekliliği',
        body: [
          'Hizmeti makul özenle sunarız ancak kesintisiz veya hatasız olacağını garanti etmeyiz. Önemli kayıtlarınızın ayrıca yedeğini tutmanızı öneririz.',
        ],
      },
      {
        heading: 'Değişiklikler',
        body: ['Şartlar güncellenebilir; önemli değişiklikler uygulama içinde duyurulur.'],
      },
      {
        heading: 'İletişim',
        body: [`${CONTACT}`],
      },
    ],
  },
};
