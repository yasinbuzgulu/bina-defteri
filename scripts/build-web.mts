/**
 * Statik siteyi üretir: web/ (gizlilik, KVKK, şartlar, destek, davet yönlendirme).
 * Hukuki metinler uygulamadakiyle aynı kaynaktan gelir (src/legal/docs.ts).
 * Çalıştırma: npm run build:web   (Node 22.6+ --experimental-strip-types)
 */
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { legalDocs, type LegalDocKey } from '../src/legal/docs.ts';
import { SITE_URL, SUPPORT_EMAIL } from '../src/lib/site.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'web');
mkdirSync(join(out, 'davet'), { recursive: true });
copyFileSync(join(root, 'assets/icon.png'), join(out, 'icon.png'));
copyFileSync(join(root, 'assets/logo.png'), join(out, 'logo.png'));

const APP_STORE_URL = 'https://apps.apple.com/tr/app/bina-defteri/id0000000000'; // QUESTIONS #12
// Play'de yayına girince bağlantı yazılır; o zamana kadar Android ziyaretçiye "yakında" denir (QUESTIONS #23).
const PLAY_STORE_URL: string | null = null;
const storeButtons = [
  `<a class="btn" href="${APP_STORE_URL}">App Store’dan indirin</a>`,
  PLAY_STORE_URL ? `<a class="btn" href="${PLAY_STORE_URL}">Google Play’den indirin</a>` : '',
].join(' ');
const androidNote = PLAY_STORE_URL
  ? ''
  : '<p class="small">Android sürümü hazırlanıyor; Google Play’de yayına girince bu sayfadan indirebileceksiniz.</p>';
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const css = `
:root{--bg:#FAF8F4;--surface:#fff;--text:#12243F;--muted:#4E5D73;--line:#E3DCCF;--ink:#1F3A5F;--amber:#E89C34}
@media (prefers-color-scheme:dark){:root{--bg:#0D1522;--surface:#152033;--text:#EEF1F6;--muted:#B4BFCF;--line:#2A3A52;--ink:#9DBBE6}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:17px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
main{max-width:680px;margin:0 auto;padding:32px 20px 64px}
header{display:flex;align-items:center;gap:12px;margin-bottom:28px}header img{width:44px;height:44px;border-radius:10px}
header a{color:var(--text);text-decoration:none;font-weight:700;font-size:20px}
h1{font-size:30px;line-height:1.2;margin:0 0 6px}h2{font-size:19px;margin:28px 0 8px}
p,li{color:var(--muted)}a{color:var(--ink)}.small{font-size:14px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:20px;margin:20px 0}
.btn{display:inline-block;background:var(--amber);color:#12243F;font-weight:700;text-decoration:none;padding:14px 22px;border-radius:14px;min-height:44px}
.code{font:700 28px/1.2 ui-monospace,Menlo,monospace;letter-spacing:4px;color:var(--text)}
footer{margin-top:48px;border-top:1px solid var(--line);padding-top:16px;font-size:14px}footer a{margin-right:16px}
`;

const page = (title: string, body: string, extraHead = '') => `<!doctype html>
<html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Bina Defteri</title>
<link rel="icon" href="${SITE_URL}/icon.png"><meta name="color-scheme" content="light dark">
<style>${css}</style>${extraHead}</head>
<body><main>
<header><img src="${SITE_URL}/icon.png" alt=""><a href="${SITE_URL}/">Bina Defteri</a></header>
${body}
<footer><a href="${SITE_URL}/gizlilik.html">Gizlilik</a><a href="${SITE_URL}/kvkk.html">KVKK</a><a href="${SITE_URL}/sartlar.html">Kullanım şartları</a><a href="${SITE_URL}/destek.html">Destek</a></footer>
</main></body></html>
`;

for (const key of Object.keys(legalDocs) as LegalDocKey[]) {
  const d = legalDocs[key];
  const body = `<h1>${esc(d.title)}</h1><p class="small">Son güncelleme: ${esc(d.updated)}</p>
<p>${esc(d.intro)}</p>
${d.sections.map((s) => `<h2>${esc(s.heading)}</h2>${s.body.map((p) => `<p>${esc(p)}</p>`).join('')}`).join('\n')}`;
  writeFileSync(join(out, `${key}.html`), page(d.title, body));
}

writeFileSync(
  join(out, 'index.html'),
  page(
    'Apartman aidatı ve duyuruları, tek defterde',
    `<h1>Apartman aidatı ve duyuruları, tek defterde</h1>
<p>Gönüllü apartman yöneticileri için aidat takibi, ödeme geçmişi, gider ve duyurular. Sakinler kendi borcunu ve apartmanın duyurularını telefonundan görür.</p>
<p>${storeButtons}</p>${androidNote}`,
  ),
);

writeFileSync(
  join(out, 'destek.html'),
  page(
    'Destek',
    `<h1>Destek</h1>
<div class="card"><p>Sorularınız, hata bildirimleri ve KVKK başvurularınız için:</p>
<p><a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p></div>
<h2>Sık sorulanlar</h2>
<p><b>Giriş kodu gelmedi.</b> Gereksiz/spam klasörüne bakın; 60 saniye sonra “Kodu tekrar gönder”e dokunun.</p>
<p><b>Davet kodum çalışmıyor.</b> Kodlar 8 karakterdir ve bir kez kullanılır. Yöneticinizden yeni kod isteyin.</p>
<p id="hesap-silme"><b>Hesabımı nasıl silerim?</b> Uygulamada Profil &gt; Hesabı sil. Uygulamaya erişemiyorsanız kayıtlı e-posta adresinizden destek adresimize “Hesabımı silin” diye yazın; hesabınız en geç 30 gün içinde silinir. Apartmanın ödeme kayıtlarında adınız “Silinmiş kullanıcı” olarak kalır.</p>
<p><b>Uygulama ödeme alıyor mu?</b> Hayır. Ödemeyi apartmanın IBAN’ına yaparsınız; uygulamada “Ödedim” diyerek yöneticinize bildirirsiniz.</p>`,
  ),
);

// /davet/KOD → uygulamayı açmayı dener, olmazsa kodu ve mağaza bağlantısını gösterir.
writeFileSync(
  join(out, 'davet', 'index.html'),
  page(
    'Apartman daveti',
    `<h1>Apartmanınıza davet edildiniz</h1>
<p>Bina Defteri’ni açıp bu kodu girin:</p>
<div id="gecerli"><div class="card"><div class="code" id="kod">—</div></div>
<p><a class="btn" id="ac" href="binadefteri://">Uygulamada aç</a></p></div>
<p id="gecersiz" hidden>Bu bağlantı eksik ya da hatalı. Yöneticinizden davet bağlantısını yeniden göndermesini isteyin.</p>
<p class="small" id="magaza">Uygulama yüklü değilse önce <a id="indir" href="${APP_STORE_URL}">App Store’dan indirin</a>, ardından “Davet kodum var” deyip kodu girin.</p>
<p class="small" id="android-yakinda" hidden>Android sürümü hazırlanıyor. Yayına girince yöneticinizden davet bağlantısını yeniden isteyin.</p>
<script>
(function(){
  var m = location.pathname.match(/davet\\/([A-Za-z0-9]{8})/) || location.search.match(/[?&]kod=([A-Za-z0-9]{8})/);
  var kod = m ? m[1].toUpperCase() : '';
  if (!/^[A-HJ-NP-Z2-9]{8}$/.test(kod)) { document.getElementById('gecerli').hidden = true; document.getElementById('gecersiz').hidden = false; return; }
  document.getElementById('kod').textContent = kod;
  if (/Android/i.test(navigator.userAgent)) {
    var play = ${JSON.stringify(PLAY_STORE_URL)};
    if (play) { var a = document.getElementById('indir'); a.href = play; a.textContent = 'Google Play’den indirin'; }
    else { document.getElementById('magaza').hidden = true; document.getElementById('android-yakinda').hidden = false; }
  }
  var url = 'binadefteri://davet/' + kod;
  document.getElementById('ac').href = url;
  setTimeout(function(){ location.href = url; }, 300);
})();
</script>`,
    '<meta name="robots" content="noindex">',
  ),
);

// Barındırma notu: /davet/* isteklerini davet/index.html'e yönlendirin (Netlify/Vercel/Cloudflare Pages).
writeFileSync(join(out, '_redirects'), '/davet/*  /davet/index.html  200\n');
console.log('web/ üretildi');
