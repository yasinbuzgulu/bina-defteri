import { SUPPORT_EMAIL } from '@/lib/site';
export type LegalDocKey = 'gizlilik' | 'kvkk' | 'sartlar';
export type LegalDoc = {
  title: string;
  updated: string;
  intro: string;
  sections: { heading: string; body: string[] }[];
};

const CONTACT = SUPPORT_EMAIL;
const UPDATED = '11 Aralık 2026';
const OWNER = 'Yasin Büzgülü';

export const legalDocs: Record<LegalDocKey, LegalDoc> = {
  kvkk: {
    title: 'KVKK aydınlatma metni',
    updated: UPDATED,
    intro:
      '6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) m.10 ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca, Bina Defteri uygulamasını ve internet sitesini kullanırken kişisel verilerinizin kim tarafından, hangi amaçla, hangi hukuki sebeple ve nasıl işlendiğini, kimlere aktarıldığını ve haklarınızı açıklarız.',
    sections: [
      {
        heading: '1. Veri sorumlusu',
        body: [
          `Bina Defteri’nin geliştiricisi ve işleteni ${OWNER} veri sorumlusudur. İletişim: ${CONTACT}.`,
          'Apartman kayıtlarında roller şöyledir: Hangi daireye hangi borcun yazılacağına, hangi ödemenin onaylanacağına ve hangi duyurunun yayımlanacağına apartman yönetimi (yönetici ve kat malikleri kurulu) karar verir. Bu kayıtlar bakımından apartman yönetimi veri sorumlusu, Bina Defteri ise yönetimin talimatıyla ve yalnız bu hizmet için veri işleyen konumundadır. Hesabınız, giriş işlemleri, bildirimler, güvenlik ve destek talepleriniz bakımından veri sorumlusu Bina Defteri’dir.',
        ],
      },
      {
        heading: '2. İşlenen kişisel veriler',
        body: [
          'Kimlik: ad, soyad.',
          'İletişim: e-posta adresi; isteğe bağlı telefon numarası (yalnız apartman yönetimi görür).',
          'Apartman ve daire bilgileri: apartman adı ve adresi, daire numarası, malik/kiracı bilgisi, oturma ve taşınma tarihleri, apartmandaki rolünüz.',
          'Finansal kayıtlar: aidat ve ek borçlar, yapılan ödemeler, ödeme tarihi ve yöntemi, ödeme bildirimleriniz ve notlarınız, giderler; yönetimin girdiği apartman IBAN’ı. Kart veya kendi banka hesap bilgileriniz istenmez.',
          'Belgeler ve görseller: dekont (fotoğraf veya PDF), gider fişleri, apartman logosu, duyuru fotoğrafları.',
          'Duyuru ve etkileşim: yazdığınız duyurular, okunma bilgisi, şikâyetleriniz ve gizlediğiniz kişiler.',
          'İşlem güvenliği: hesap kimliği, giriş zamanları, sunucu kayıtlarındaki IP adresi ve cihaz/uygulama sürümü bilgisi, bildirim için cihaz anahtarı (push token).',
          'Destek: bize yazdığınız e-postalar ve içerikleri.',
          'Özel nitelikli kişisel veri (sağlık, din, biyometrik vb.) istemeyiz. Duyuru, not veya belgelerde bu tür bilgiler paylaşmamanızı rica ederiz.',
        ],
      },
      {
        heading: '3. İşleme amaçları',
        body: [
          'Hesabınızı oluşturmak ve e-postanıza gönderilen tek kullanımlık kodla giriş yapmanızı sağlamak.',
          'Apartmanın aidat, ödeme, gider ve duyuru kayıtlarını tutmak; size ve yönetime ilgili kayıtları göstermek; rapor ve daire ekstresi üretmek.',
          'Davet koduyla apartmana katılmanızı, taşınma ve kiracı değişikliklerini yönetmek.',
          'Ödeme bildirimlerini ve dekontları yönetimin onayına sunmak.',
          'Duyuru, ödeme onayı ve borç hatırlatma bildirimleri göndermek (cihazınızda bildirim izni verdiyseniz).',
          'Uygunsuz içeriği filtrelemek, şikâyetleri yönetime ve bize iletmek, kötüye kullanımı önlemek; hizmetin ve verilerin güvenliğini sağlamak.',
          'Taleplerinizi ve KVKK başvurularınızı yanıtlamak; hukuki yükümlülükleri yerine getirmek ve olası uyuşmazlıklarda hakları korumak.',
          'Verileriniz reklam, pazarlama veya profil çıkarma amacıyla kullanılmaz ve satılmaz.',
          'Verileriniz KVKK m.4’teki ilkelere uygun olarak; hukuka ve dürüstlük kurallarına uygun, doğru ve güncel, belirli ve meşru amaçlarla, amaçla bağlantılı, sınırlı ve ölçülü biçimde ve gerektiği süre kadar işlenir. Bu nedenle yalnız gerekli veriyi isteriz, raporlarda kişi adlarını varsayılan olarak gizleriz ve kayıt düzeltmelerini değişiklik geçmişinde saklarız.',
        ],
      },
      {
        heading: '4. Toplama yöntemi',
        body: [
          'Veriler, uygulama ve internet sitesi aracılığıyla elektronik ortamda, kısmen otomatik yollarla toplanır: Bilgilerinizin bir kısmını siz girersiniz (profil, ödeme bildirimi, dekont, duyuru). Bir kısmını apartman yönetimi girer (daire, davet sırasında adınız, borç ve ödeme kayıtları, giderler). İşlem güvenliği verileri ise uygulama kullanılırken otomatik olarak oluşur.',
        ],
      },
      {
        heading: '5. Hukuki sebepler',
        body: [
          'Sözleşmenin kurulması ve ifası için gerekli olması (KVKK m.5/2-c): hesap, giriş, apartman kayıtlarının tutulup size gösterilmesi, bildirimler, destek.',
          'Hukuki yükümlülük (KVKK m.5/2-ç): apartman yönetiminin 634 sayılı Kat Mülkiyeti Kanunu kapsamındaki hesap tutma ve gelir-gider bildirme yükümlülükleri; resmî makamların kanuni talepleri.',
          'Bir hakkın tesisi, kullanılması veya korunması (KVKK m.5/2-e): borç ve ödeme kayıtlarının ispatı, dekontların saklanması, uyuşmazlıkların çözümü.',
          'Meşru menfaat (KVKK m.5/2-f), temel hak ve özgürlüklerinize zarar vermemek kaydıyla: güvenlik kayıtları, kötüye kullanımın ve uygunsuz içeriğin önlenmesi, şikâyetlerin incelenmesi, hizmetin iyileştirilmesi.',
          'Açık rızanıza dayalı bir işleme yapmayız. İleride gerekirse ayrıca, işlemeye özgü ve bilgilendirilmiş açık rızanızı isteriz; rızanızı her zaman geri alabilirsiniz.',
        ],
      },
      {
        heading: '6. Kimlere ve hangi amaçla aktarılır',
        body: [
          'Apartman yönetimi: daire kayıtlarınızı, ödeme bildirimlerinizi, dekontlarınızı ve telefonunuzu görür. Apartmandaki diğer sakinler sizin borç, ödeme ve iletişim bilgilerinizi görmez. Yönetim açarsa yalnız apartmanın toplam gelir-gider özetini görürler. Yazdığınız duyurularda adınız görünür.',
          'Hizmet sağlayıcılarımız (veri işleyenler), yalnız hizmetin sunulması için ve sözleşmeyle bağlı olarak: Supabase Inc. (veritabanı, dosya depolama ve kimlik doğrulama; sunucular Avrupa Birliği’nde, Frankfurt’ta); Google LLC (giriş kodu e-postalarının gönderimi); Expo (650 Industries Inc., bildirim iletimi); Apple Inc. ve Google LLC (cihazınıza bildirim iletimi); GitHub Inc. (internet sitesinin barındırılması; sitede kişisel veri toplanmaz).',
          'Yetkili kamu kurum ve kuruluşları ile yargı mercileri: yalnız kanunen zorunlu olduğunda ve talep ölçüsünde.',
        ],
      },
      {
        heading: '7. Yurt dışına aktarım',
        body: [
          'Yukarıdaki hizmet sağlayıcıların sunucuları veya şirket merkezleri Türkiye dışında (Avrupa Birliği ve ABD) bulunduğundan verileriniz yurt dışına aktarılır. Ana veritabanı Avrupa Birliği’ndedir (Frankfurt).',
          'Aktarım, KVKK m.9’da öngörülen şartlara uygun olarak yapılır. Esas olarak uygun güvencelere dayanılır: Kurul’un ilan ettiği standart sözleşmeler imzalanır ve Kurum’a bildirilir. Bu araçların uygulanamadığı arızi durumlarda m.9/6’daki istisnalara başvurulur.',
          'Hizmet sağlayıcılar verilere yalnız hizmet için erişir. Veriler aktarım sırasında ve depolamada şifrelenir.',
        ],
      },
      {
        heading: '8. Saklama süreleri',
        body: [
          'Hesap ve profil bilgileri: hesabınız açık olduğu sürece. Profil > Hesabı sil ile hesabınızı sildiğinizde adınız, e-postanız, telefonunuz ve cihaz anahtarlarınız silinir.',
          'Apartman muhasebe kayıtları (borç, ödeme, gider, dekont): apartmanın hesapları bozulmasın diye hesabınız silindikten sonra da “Silinmiş kullanıcı” adıyla, kimliğinizle ilişkilendirilmeden kalır. Bu kayıtlar apartman yönetimi sildirene veya apartman hesabı kapatılana kadar, en fazla genel zamanaşımı süresi olan 10 yıl saklanır.',
          'Bildirim cihaz anahtarı: çıkış yaptığınızda veya hesabınızı sildiğinizde silinir.',
          'Sunucu ve güvenlik kayıtları: hizmet sağlayıcının saklama süresi kadar, en fazla 1 yıl.',
          'Destek yazışmaları ve KVKK başvuruları: talebin sonuçlanmasından itibaren 2 yıl.',
          'Süresi dolan veriler, Kişisel Verilerin Silinmesi, Yok Edilmesi veya Anonim Hâle Getirilmesi Hakkında Yönetmelik’e uygun olarak ilk periyodik imha işleminde silinir veya anonim hâle getirilir.',
        ],
      },
      {
        heading: '9. Haklarınız (KVKK m.11)',
        body: [
          'Kişisel verilerinizin işlenip işlenmediğini öğrenme ve işlenmişse buna ilişkin bilgi talep etme.',
          'İşlenme amacını ve verilerin amacına uygun kullanılıp kullanılmadığını öğrenme.',
          'Yurt içinde veya yurt dışında verilerinizin aktarıldığı üçüncü kişileri bilme.',
          'Eksik veya yanlış işlenmişse düzeltilmesini, KVKK m.7’deki şartlar oluşmuşsa silinmesini veya yok edilmesini isteme; bu işlemlerin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme.',
          'İşlenen verilerin münhasıran otomatik sistemler vasıtasıyla analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme.',
          'Kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme.',
        ],
      },
      {
        heading: '10. Başvuru yöntemi',
        body: [
          `Başvurunuzu, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ’e uygun olarak, uygulamada kayıtlı e-posta adresinizden ${CONTACT} adresine gönderebilirsiniz. Başvuruda adınız, soyadınız, kayıtlı e-postanız ve talebiniz açıkça yer almalıdır. Kimliğinizi doğrulamak için ek bilgi isteyebiliriz.`,
          'Başvurunuz en geç 30 gün içinde ücretsiz olarak sonuçlandırılır. İşlemin ayrıca bir maliyet gerektirmesi hâlinde Kurul’un belirlediği tarifedeki ücret alınabilir.',
          'Başvurunuz reddedilirse, cevabı yetersiz bulursanız veya süresinde cevap verilmezse, cevabı öğrendiğiniz tarihten itibaren 30 gün ve her hâlde başvuru tarihinden itibaren 60 gün içinde Kişisel Verileri Koruma Kurulu’na şikâyette bulunabilirsiniz.',
          'Apartman kayıtlarına ilişkin düzeltme taleplerinizi öncelikle apartman yönetiminize iletmenizi öneririz; bize ulaşan bu tür talepleri yönetime iletir ve sonucunu size bildiririz.',
        ],
      },
      {
        heading: '11. Değişiklikler',
        body: [
          'Bu metin, işleme faaliyetlerimiz veya mevzuat değiştiğinde güncellenir. Güncel sürüm uygulamada ve internet sitemizde yayımlanır; önemli değişiklikleri uygulama içinden duyururuz.',
        ],
      },
    ],
  },
  gizlilik: {
    title: 'Gizlilik politikası',
    updated: UPDATED,
    intro: `Bina Defteri, gönüllü apartman yöneticileri ve sakinler için aidat, ödeme, gider ve duyuru kayıt uygulamasıdır. Uygulamayı ${OWNER} geliştirir ve işletir. Bu politika hangi bilgileri neden topladığımızı, kimlerle paylaştığımızı, ne kadar sakladığımızı ve bilgileriniz üzerindeki haklarınızı anlatır. Kişisel verilerin işlenmesine dair yasal ayrıntılar KVKK aydınlatma metnindedir.`,
    sections: [
      {
        heading: 'Topladığımız bilgiler',
        body: [
          'Sizin verdikleriniz: e-posta adresiniz (giriş için), adınız ve soyadınız, isteğe bağlı telefonunuz; ödeme bildirimleriniz, notlarınız, yüklediğiniz dekont ve fotoğraflar, yazdığınız duyurular, şikâyetleriniz.',
          'Apartman yönetiminin girdikleri: apartman ve daire bilgileri, malik/kiracı bilgisi, borç ve ödeme kayıtları, giderler, apartman IBAN’ı ve logosu.',
          'Otomatik oluşanlar: hesap kimliği, giriş zamanları, duyuruların okunma bilgisi, bildirim izni verdiyseniz cihazınızın bildirim anahtarı, sunucu kayıtlarındaki IP adresi ve uygulama sürümü.',
          'Toplamadıklarımız: konum, rehber, takvim, sağlık verisi, reklam kimliği (IDFA), kart veya kişisel banka hesap bilgisi. Uygulamada reklam, analitik veya takip yazılımı yoktur. İnternet sitemiz çerez kullanmaz.',
        ],
      },
      {
        heading: 'Bilgileri nasıl kullanırız',
        body: [
          'Yalnız uygulamanın çalışması için: giriş kodu göndermek, apartman kayıtlarını size ve yönetime göstermek, rapor ve ekstre üretmek, duyuru ve hatırlatma bildirimi iletmek, şikâyetleri incelemek, hizmeti güvenli tutmak ve sorularınızı yanıtlamak.',
          'Bilgilerinizi reklam için kullanmayız, satmayız, başka uygulamalar veya sitelerdeki etkinliğinizle birleştirmeyiz (Apple’ın tanımıyla takip yapmayız). Bir amaçla topladığımız bilgiyi, izniniz olmadan başka bir amaç için kullanmayız.',
        ],
      },
      {
        heading: 'Kimler görür',
        body: [
          'Her apartmanın verisi yalnız o apartmanın üyelerine açıktır ve bu, veritabanı düzeyindeki erişim kurallarıyla sağlanır.',
          'Sakinler yalnız kendi dairelerinin kayıtlarını görür. Taşınan kiracı eski apartmanını, yeni kiracı önceki kiracının borçlarını göremez. Telefonunuzu yalnız yönetim görür.',
          'Duyurular apartmanın tüm üyelerine (veya yönetimin seçtiği dairelere) görünür ve yazanın adını taşır.',
          'Apartman grubunda paylaşılabilen raporlar kişi adı ve daire bazında borç içermez. Daire bazında bilgi içeren yönetici raporlarında (aidat çizelgesi, borçlu listesi) sakin adları varsayılan olarak yalnız baş harfleriyle yazılır (A*** K***) ve bu belgeler “Gizli” ibaresi taşır.',
        ],
      },
      {
        heading: 'Paylaştığımız hizmet sağlayıcılar',
        body: [
          'Supabase (veritabanı, dosya depolama, giriş; Frankfurt), Google (giriş kodu e-postası), Expo ile Apple/Google bildirim servisleri (bildirim iletimi), GitHub (internet sitesi barındırma).',
          'Bu sağlayıcılar bilgilere yalnız bize hizmet vermek için erişir. Sözleşmeleri gereği bilgilerinizi bu politikadaki ve yasalardaki ile aynı düzeyde koruma sağlamakla yükümlüdür.',
          'Kanunen zorunlu olduğunda yetkili makamlarla paylaşabiliriz.',
        ],
      },
      {
        heading: 'Güvenlik',
        body: [
          'Bağlantılar şifreli (HTTPS/TLS) yapılır; veriler sunucuda şifreli disklerde tutulur. Dekont, fiş ve fotoğraflar herkese açık olmayan bir depoda saklanır ve yalnız yetkili kişilere kısa süreli bağlantıyla gösterilir.',
          'Giriş şifresizdir: her girişte e-postanıza tek kullanımlık kod gönderilir. Uygulama oturumu cihazınızın güvenli bölümünde saklar.',
          'Borç, ödeme ve gider kayıtlarındaki her ekleme, düzeltme ve iptal; kimin ne zaman yaptığıyla birlikte değişiklik geçmişine yazılır. Böylece yanlış girilen bir kayıt düzeltilse de önceki hâli kaybolmaz ve hesaplar denetlenebilir kalır.',
          'Her kullanıcı yalnız görevi için gereken veriye erişir (en az yetki ilkesi). Telefon numarası isteğe bağlıdır ve yalnız yönetime görünür.',
          'Bir veri ihlali olursa KVKK’ya uygun olarak Kurul’a ve etkilenen kullanıcılara en kısa sürede bildiririz.',
        ],
      },
      {
        heading: 'Saklama ve silme',
        body: [
          'Bilgilerinizi hesabınız açık olduğu sürece saklarız.',
          'Uygulamada Profil > Hesabı sil ile hesabınızı istediğiniz an silebilirsiniz. Adınız, e-postanız, telefonunuz ve cihaz anahtarlarınız silinir. Apartmanın muhasebesi bozulmasın diye geçmiş borç ve ödeme kayıtları “Silinmiş kullanıcı” adıyla, size bağlanmadan kalır.',
          `Uygulamaya erişemiyorsanız kayıtlı e-postanızdan ${CONTACT} adresine “Hesabımı silin” yazın; en geç 30 gün içinde silinir.`,
          'Saklama sürelerinin ayrıntısı KVKK aydınlatma metnindedir.',
        ],
      },
      {
        heading: 'Seçimleriniz ve izinleriniz',
        body: [
          'Bildirim, kamera ve fotoğraf izinleri yalnız ilgili özelliği kullandığınızda istenir. Bu izinleri istediğiniz an iPhone Ayarlar’dan geri alabilirsiniz; uygulamanın geri kalanı çalışmaya devam eder.',
          'Bilgilerinizi Profil > Bilgilerimi düzenle’den güncelleyebilir; bir kişinin duyurularını gizleyebilir, uygunsuz içeriği şikâyet edebilirsiniz.',
          'Erişim, düzeltme, silme ve itiraz haklarınızı kullanmak için bize yazabilirsiniz.',
        ],
      },
      {
        heading: 'Çocuklar',
        body: [
          'Bina Defteri 18 yaşından küçükler için tasarlanmamıştır ve bilerek çocuklardan veri toplamaz. Böyle bir hesap fark ederseniz bize bildirin; sileriz.',
        ],
      },
      {
        heading: 'Değişiklikler',
        body: [
          'Bu politikayı güncelleyebiliriz. Güncel sürüm uygulamada ve internet sitemizde yayımlanır; önemli değişiklikleri uygulama içinden duyururuz.',
        ],
      },
      {
        heading: 'İletişim',
        body: [`Sorularınız ve talepleriniz için: ${CONTACT}`],
      },
    ],
  },
  sartlar: {
    title: 'Kullanım şartları',
    updated: UPDATED,
    intro: `Bu şartlar, ${OWNER} tarafından sunulan Bina Defteri uygulamasının ve internet sitesinin kullanımını düzenler. Uygulamayı kullanarak bu şartları kabul etmiş olursunuz. Kabul etmiyorsanız lütfen uygulamayı kullanmayın.`,
    sections: [
      {
        heading: '1. Hizmet',
        body: [
          'Bina Defteri; apartman yönetiminin aidat, ek borç, ödeme, gider ve duyuru kayıtlarını tutmasını, sakinlerin kendi borç ve ödemelerini görmesini, ödeme bildirmesini ve dekont paylaşmasını sağlayan bir kayıt ve iletişim aracıdır.',
          'Uygulama ücretsizdir. Para transferi yapmaz, ödeme almaz, kart veya banka bilgisi istemez. Ödemeler apartmanın banka hesabına sizin tarafınızdan uygulama dışında yapılır.',
          'Bina Defteri apartman yönetimi değildir; yönetimin kararlarından ve hesaplarından sorumlu değildir.',
        ],
      },
      {
        heading: '2. Hesap',
        body: [
          'Hesap açmak için 18 yaşını doldurmuş olmanız gerekir. Giriş, e-postanıza gönderilen tek kullanımlık kodla yapılır. E-posta hesabınızın ve cihazınızın güvenliğinden siz sorumlusunuz.',
          'Bilgilerinizi doğru ve güncel tutmalısınız. Başkası adına hesap açamaz, başkasının hesabını kullanamazsınız.',
          'Hesabınızı istediğiniz an Profil > Hesabı sil ile silebilirsiniz.',
        ],
      },
      {
        heading: '3. Roller ve sorumluluklar',
        body: [
          'Apartman yönetimi; girdiği daire, borç, ödeme ve gider kayıtlarının doğruluğundan, sakinleri davet etmekten, ödemeleri kontrol edip onaylamaktan ve bu kayıtlara ilişkin kişisel verilerin hukuka uygun işlenmesinden sorumludur.',
          'Sakinler; ödeme bildirimlerinin ve yükledikleri belgelerin doğruluğundan sorumludur.',
          'Bina Defteri, yönetim ile sakinler veya sakinler arasındaki uyuşmazlıklarda taraf değildir.',
        ],
      },
      {
        heading: '4. Apartman yönetiminin veri sorumluluğu',
        body: [
          'Apartmanı kuran ve yöneten kişi, apartman kayıtları bakımından KVKK’ya göre veri sorumlusu olan apartman yönetimi adına hareket eder; Bina Defteri bu kayıtlar için yalnız veri işleyen olarak hizmet verir. Yönetim şunları kabul eder:',
          'Sakinlerin ve kat maliklerinin verilerini girmek için hukuki dayanağı (ör. Kat Mülkiyeti Kanunu kapsamındaki hesap tutma yükümlülüğü) bulunduğunu ve yalnız apartman yönetimi için gerekli verileri gireceğini.',
          'İlgili kişileri, verilerinin bu uygulamada işlendiği konusunda bilgilendireceğini; Bina Defteri’nin aydınlatma metnine bağlantı verebileceğini.',
          'Raporları ve dışa aktarılan belgeleri yalnız yetkili kişilerle paylaşacağını; borç bilgisini apartman grubunda veya ortak alanlarda teşhir etmeyeceğini.',
          'Hatalı kayıtları düzelteceğini ve sakinlerin düzeltme, silme gibi KVKK başvurularını yanıtlayacağını; bize ulaşan bu tür başvuruları yönetime ileteceğimizi.',
          'Yönetimin bu yükümlülüklere aykırı davranmasından doğan sonuçlardan, kanunen sorumlu tutulamayacağımız ölçüde yönetim sorumludur.',
        ],
      },
      {
        heading: '5. İçerik kuralları ve sıfır tolerans',
        body: [
          'Duyurular, notlar, fotoğraflar ve belgeler dâhil hiçbir içerikte şunlar paylaşılamaz: hakaret, küfür, tehdit, taciz, nefret söylemi veya ayrımcılık; müstehcen veya cinsel içerik; şiddeti öven içerik; başkalarının kişisel verilerinin (borç durumu, telefon, adres, fotoğraf) izinsiz ifşası; yasa dışı, yanıltıcı veya başkasının haklarını ihlal eden içerik; reklam ve spam.',
          'Uygunsuz içeriğe ve bu içeriği paylaşan kullanıcılara hiçbir şekilde tolerans gösterilmez.',
          'Duyurular yayımlanmadan önce otomatik bir filtreden geçer; uygunsuz ifade içeren duyuru kaydedilmez.',
          'Uygunsuz bir içeriği duyurudaki “…” menüsünden şikâyet edebilir, o kişinin duyurularını kendiniz için gizleyebilirsiniz. Şikâyetler anında apartman yönetimine ve bize iletilir. En geç 24 saat içinde incelenir; kurallara aykırı içerik kaldırılır ve paylaşan kullanıcının hesabı uyarılmadan askıya alınabilir veya kapatılabilir.',
        ],
      },
      {
        heading: '6. Dekontlar ve belgeler',
        body: [
          'Bina Defteri, yüklenen dekont ve belgelerin gerçekliğini, tutarını veya ödemenin yapılıp yapılmadığını doğrulamaz. Belgeyi yalnız saklar; görüntülenmesini, indirilmesini ve onaydan önce değiştirilmesini sağlar.',
          'Ödemenin hesaba geçtiğini kontrol edip onaylamak apartman yönetiminin sorumluluğundadır. Gerçeğe aykırı belge yükleyen kişi bundan doğan hukuki ve cezai sonuçlardan kendisi sorumludur.',
        ],
      },
      {
        heading: '7. Yasak kullanımlar',
        body: [
          'Uygulamayı yasa dışı amaçlarla kullanmak; başkasının verisine yetkisiz erişmeye çalışmak; uygulamanın güvenliğini aşmaya, tersine mühendislik yapmaya veya hizmeti aşırı yükle aksatmaya çalışmak; otomatik araçlarla veri toplamak yasaktır.',
        ],
      },
      {
        heading: '8. Fikri mülkiyet ve lisans',
        body: [
          'Uygulamanın yazılımı, tasarımı, adı ve logosu üzerindeki haklar geliştiriciye aittir. Size uygulamayı bu şartlara uygun, kişisel ve ticari olmayan amaçla kullanmanız için münhasır olmayan, devredilemez ve geri alınabilir bir lisans verilir.',
          'Yüklediğiniz içerikler size aittir. İçeriklerinizi yalnız hizmetin sunulması için (saklamak, yetkili kişilere göstermek, rapora eklemek) kullanma izni vermiş olursunuz.',
        ],
      },
      {
        heading: '9. Hizmetin sürekliliği ve sorumluluk',
        body: [
          'Hizmeti makul özenle sunarız; ancak kesintisiz, hatasız veya belirli bir amaca uygun olacağını garanti etmeyiz. Önemli kayıtlarınızı raporlar aracılığıyla ayrıca saklamanızı öneririz.',
          'Uygulamadaki tutarlar ve raporlar, yönetimin ve kullanıcıların girdiği kayıtlara dayanır; resmî muhasebe kaydı, mali müşavir onayı veya hukuki görüş yerine geçmez.',
          'Kast ve ağır ihmal hâlleri ile kanunen sınırlandırılamayan durumlar saklı kalmak üzere; kullanıcıların veya apartman yönetiminin girdiği bilgilerden, yönetim kararlarından, üçüncü taraf hizmetlerindeki kesintilerden ve dolaylı zararlardan sorumlu değiliz.',
          'Hizmetin bir kısmını veya tamamını değiştirebilir ya da sonlandırabiliriz. Sonlandırma hâlinde kayıtlarınızı rapor olarak alabilmeniz için makul bir süre önceden duyururuz.',
        ],
      },
      {
        heading: '10. Hesabın askıya alınması ve sona erme',
        body: [
          'Bu şartları ihlal eden hesapları askıya alabilir veya kapatabiliriz. Hesabınızı istediğiniz an silebilirsiniz. Hesap silindiğinde apartman muhasebe kayıtlarının durumu Gizlilik politikasında açıklanmıştır.',
        ],
      },
      {
        heading: '11. Apple ve App Store',
        body: [
          'Bu şartlar yalnız sizinle geliştirici arasındadır; Apple Inc. taraf değildir ve uygulamadan, içeriğinden, bakım ve desteğinden sorumlu değildir. Uygulamayı App Store Kullanım Kuralları’na uygun olarak, sahibi olduğunuz veya kontrol ettiğiniz Apple cihazlarında kullanabilirsiniz.',
          'Uygulamanın yasal bir garantiye uymaması hâlinde Apple’a bildirebilirsiniz; Apple’ın bu konudaki başka bir yükümlülüğü yoktur. Uygulamaya ilişkin talepler, şikâyetler ve fikri mülkiyet ihlali iddiaları Apple’a değil bize yöneltilir.',
          'Uygulamayı ABD ambargosu altındaki bir ülkede bulunmadığınızı ve ABD’nin yasaklı kişiler listelerinde yer almadığınızı kabul ederek kullanırsınız.',
          'Apple ve bağlı şirketleri bu şartların lehtar üçüncü kişileridir ve bu şartları size karşı uygulama hakkına sahiptir.',
        ],
      },
      {
        heading: '12. Uygulanacak hukuk ve uyuşmazlıklar',
        body: [
          'Bu şartlara Türkiye Cumhuriyeti hukuku uygulanır. Uyuşmazlıklarda Türkiye Cumhuriyeti mahkemeleri ve icra daireleri yetkilidir. Tüketici sıfatıyla kullananlar için 6502 sayılı Tüketicinin Korunması Hakkında Kanun’daki tüketici hakem heyetlerine ve tüketici mahkemelerine başvurma hakkı saklıdır.',
        ],
      },
      {
        heading: '13. Değişiklikler',
        body: [
          'Şartları güncelleyebiliriz. Güncel sürüm uygulamada ve internet sitemizde yayımlanır; önemli değişiklikleri uygulama içinden duyururuz. Değişiklikten sonra kullanmaya devam etmeniz güncel şartları kabul ettiğiniz anlamına gelir.',
        ],
      },
      {
        heading: '14. İletişim',
        body: [`Sorularınız, şikâyetleriniz ve bildirimleriniz için: ${CONTACT}`],
      },
    ],
  },
};
