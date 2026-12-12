import { SUPPORT_EMAIL } from '@/lib/site';

import { legalDocs } from '../docs';

const text = (key: keyof typeof legalDocs) => {
  const d = legalDocs[key];
  return [d.intro, ...d.sections.flatMap((s) => [s.heading, ...s.body])].join('\n');
};

describe('KVKK aydınlatma metni (KVKK m.10 ve Aydınlatma Tebliği unsurları)', () => {
  const t = text('kvkk');
  it.each([
    ['veri sorumlusunun kimliği', /Yasin Büzgülü/],
    ['apartman kayıtlarında yönetimin rolü', /veri işleyen/i],
    ['işleme amaçları', /amaç/i],
    ['toplama yöntemi', /toplama yöntemi/i],
    ['hukuki sebepler madde madde', /m\.5\/2-c[\s\S]*m\.5\/2-ç[\s\S]*m\.5\/2-e[\s\S]*m\.5\/2-f/],
    ['kimlere aktarıldığı', /Supabase[\s\S]*Expo[\s\S]*Apple/],
    ['yurt dışına aktarım dayanağı', /m\.9/],
    ['saklama süreleri', /saklama süre/i],
    ['m.11 hakların tamamı', /aktarıldığı üçüncü kişileri[\s\S]*otomatik sistemler[\s\S]*zarar/],
    ['başvuru yöntemi ve süresi', /30 gün/],
    ['Kurul’a şikâyet hakkı', /Kurul/],
  ])('%s', (_, re) => expect(t).toMatch(re));
});

describe('Gizlilik politikası (Apple 5.1.1)', () => {
  const t = text('gizlilik');
  it.each([
    ['toplanan veriler', /topladığımız/i],
    ['üçüncü tarafların aynı korumayı sağlaması', /aynı düzeyde koruma/i],
    ['saklama ve silme', /hesabı sil/i],
    ['rızayı geri alma', /geri al/i],
    ['güvenlik önlemleri', /şifreli/i],
    ['takip ve reklam yok', /reklam/i],
    ['raporlarda adların gizlenmesi', /baş harf/i],
    ['düzeltmelerin geçmişi', /değişiklik geçmişi/i],
  ])('%s', (_, re) => expect(t).toMatch(re));
});

describe('Kullanım şartları (Apple 1.2 ve lisans)', () => {
  const t = text('sartlar');
  it.each([
    ['uygunsuz içeriğe sıfır tolerans', /hiçbir şekilde tolerans/i],
    ['filtre', /filtre/i],
    ['şikâyet ve 24 saat', /24 saat/],
    ['kullanıcıyı gizleme/engelleme', /gizleyebilir/i],
    ['Apple hükümleri', /Apple/],
    [
      'yönetimin veri sorumlusu yükümlülükleri',
      /yönetim[\s\S]*veri sorumlusu[\s\S]*hukuki dayana/i,
    ],
    ['kast ve ağır ihmal dışında sorumluluk sınırı', /ağır ihmal/],
    ['uygulanacak hukuk', /Türkiye Cumhuriyeti/],
  ])('%s', (_, re) => expect(t).toMatch(re));
});

it('her metin yalnız gerçek destek adresini verir', () => {
  for (const key of Object.keys(legalDocs) as (keyof typeof legalDocs)[]) {
    const emails = text(key).match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? [];
    expect(emails.length).toBeGreaterThan(0);
    for (const e of emails) expect(e).toBe(SUPPORT_EMAIL);
  }
});
