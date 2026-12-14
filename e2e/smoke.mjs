/**
 * TS-07 duman testi: web derlemesini gerçek tarayıcıda açar, ana ekranları gezer.
 * Her ekranda beklenen metin görünmeli; "Yüklenemedi" ya da sayfa/konsol hatası olmamalı.
 *
 *   npm run test:e2e            (önce web derlemesi alır)
 *   SKIP_BUILD=1 npm run test:e2e
 *
 * Supabase istekleri tarayıcıda yakalanır ve e2e/fixtures.json'daki demo verisiyle cevaplanır;
 * gerçek projeye istek gitmez. Ekran görüntüleri e2e/.artifacts/ altına yazılır.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const DIST = path.join(here, '.dist');
const OUT = path.join(here, '.artifacts');
const PORT = 8765;
const SUPABASE = 'https://e2e.supabase.test';

if (!process.env.SKIP_BUILD) {
  fs.rmSync(DIST, { recursive: true, force: true });
  execSync(`npx expo export -p web --output-dir ${DIST}`, {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      CI: '1',
      EXPO_OFFLINE: '1',
      EXPO_PUBLIC_SUPABASE_URL: SUPABASE,
      EXPO_PUBLIC_SUPABASE_KEY: 'e2e-anon',
    },
  });
}
fs.mkdirSync(OUT, { recursive: true });

/** Ekran → görünmesi gereken metin (büyük/küçük harf duyarsız). */
const SCENARIOS = {
  yonetici: [
    ['/', 'Kasa bakiyesi'],
    ['/yonetici/daireler', 'Daireler'],
    ['/yonetici/kasa', 'Onay bekleyenler'],
    ['/yonetici/duyurular', 'Asansör revizyonu tamamlandı'],
    ['/yonetici/profil', 'Profil'],
    ['/rapor', 'PDF oluştur ve paylaş'],
    ['/ayarlar', 'Aylık rapor'],
    ['/gider-ekle', 'Gider ekle'],
    ['/duyuru-yaz', 'Duyuru yaz'],
    ['/ek-borc', 'Ek borç'],
    ['/yonetim', 'Yardımcı yöneticiler'],
    ['/yonetici/ana?tur=1', 'Bu ayın tahsilatı'],
    ['/davet-olustur?unit=71c345d1-e43d-439c-9eab-a6d0c9d3d69b', 'kimin yerine'],
    [
      '/odeme-duzelt?unit=71c345d1-e43d-439c-9eab-a6d0c9d3d69b&payment=1a7ead8a-b49b-4d43-80d3-c83d60f30a2d',
      'değişiklik geçmişinde',
    ],
  ],
  yeni: [
    ['/', 'Apartmanımı kuracağım'],
    ['/apartman-yeni', 'Apartman kur'],
  ],
  sakin: [
    ['/', 'Aidat hesabı'],
    ['/sakin/gecmis', 'Ödeme ·'],
    ['/sakin/duyurular', 'Asansör revizyonu tamamlandı'],
    ['/sakin/profil', 'Profil'],
    ['/sakin/ana?tur=1', 'Borcunuz bir bakışta'],
    ['/odedim', 'Bina Defteri dekontları doğrulamaz'],
  ],
  cikis: [
    ['/', 'Apartmanınızın defteri, cebinizde'],
    ['/hukuki/kvkk', 'KVKK'],
  ],
};
// Telefon ve tablet, dikey ve yatay, iPad bölünmüş ekran (en dar pencere 320 pt); uygulama hepsinde düzgün görünmeli.
const DEVICES = [
  ['se', 375, 667],
  ['iphone', 393, 852],
  ['promax', 440, 956],
  ['iphone-yatay', 852, 393],
  ['ipad', 820, 1180],
  ['ipad-yatay', 1180, 820],
  ['ipad-bolunmus', 320, 1180],
];
const CONTENT_MAX = 640;
const FORBIDDEN = ['Yüklenemedi', 'Bir şeyler ters gitti', 'Unmatched Route', 'This screen'];

// ---- Sahte Supabase (PostgREST + Auth), demo verisiyle
function dbFor(role) {
  const db = JSON.parse(fs.readFileSync(path.join(here, 'fixtures.json'), 'utf8'));
  const user = db.profiles[0];
  if (role === 'yeni') db.memberships = [];
  if (role === 'sakin') {
    db.memberships[0].rol = 'sakin';
    const u3 = db.units.find((u) => u.ad === '3');
    db.occupancies.find((o) => o.unit_id === u3.id && !o.bitis).user_id = user.id;
    db.announcements.forEach((a) => (a.yazar = '00000000-0000-0000-0000-00000000aaaa'));
  }
  db.charges = db.charge_balances;
  db.announcement_reads = [];
  return { db, user };
}

const singular = (t) => t.replace(/s$/, '');
function splitTop(s) {
  const out = [];
  let d = 0;
  let cur = '';
  for (const c of s) {
    if (c === '(') d++;
    if (c === ')') d--;
    if (c === ',' && d === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function project(db, table, rows, select) {
  const parts = splitTop(select || '*');
  return rows.map((r) => {
    const o = parts.includes('*') ? { ...r } : {};
    for (const p of parts) {
      const m = p.match(/^(?:(\w+):)?(\w+)(?:!\w+)?\((.*)\)$/);
      if (!m) {
        if (p !== '*') o[p] = r[p];
        continue;
      }
      const [, alias, t, inner] = m;
      const key = alias || t;
      const fk = `${singular(t)}_id`;
      if (fk in r) {
        const row = (db[t] || []).find((x) => x.id === r[fk]);
        o[key] = row ? project(db, t, [row], inner)[0] : null;
      } else {
        const pk = `${singular(table)}_id`;
        o[key] = project(
          db,
          t,
          (db[t] || []).filter((x) => x[pk] === r.id),
          inner,
        );
      }
    }
    return o;
  });
}
function applyFilters(rows, params) {
  const cmp = (a, b) =>
    Number.isNaN(Number(b)) ? (a > b ? 1 : a < b ? -1 : 0) : Number(a) - Number(b);
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset', 'or'].includes(k)) continue;
    const [op, ...rest] = v.split('.');
    const val = rest.join('.');
    rows = rows.filter((r) => {
      const x = r[k];
      if (op === 'eq') return String(x) === val;
      if (op === 'neq') return String(x) !== val;
      if (op === 'gt') return cmp(x, val) > 0;
      if (op === 'lt') return cmp(x, val) < 0;
      if (op === 'gte') return cmp(x, val) >= 0;
      if (op === 'lte') return cmp(x, val) <= 0;
      if (op === 'is') return val === 'null' ? x == null : String(x) === val;
      if (op === 'in') return val.replace(/[()]/g, '').split(',').includes(String(x));
      return true;
    });
  }
  const order = params.get('order');
  if (order)
    for (const o of order.split(',').reverse()) {
      const [c, dir] = o.split('.');
      rows = [...rows].sort(
        (a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (dir === 'desc' ? -1 : 1),
      );
    }
  const lim = params.get('limit');
  return lim ? rows.slice(0, Number(lim)) : rows;
}

function cashSummary(db, d) {
  const [y, m] = d.split('-').map(Number);
  const end = `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`;
  const pays = db.payments.filter((x) => x.durum === 'onaylandi');
  const exps = db.expenses.filter((x) => !x.iptal_at);
  const sum = (a) => a.reduce((s, x) => s + x.tutar, 0);
  const inM = (x) => x.tarih.startsWith(d);
  const cats = {};
  exps.filter(inM).forEach((e) => (cats[e.kategori] = (cats[e.kategori] || 0) + e.tutar));
  return {
    donem: d,
    gelir: sum(pays.filter(inM)),
    gider: sum(exps.filter(inM)),
    bakiye: sum(pays.filter((x) => x.tarih < end)) - sum(exps.filter((x) => x.tarih < end)),
    kategoriler: Object.entries(cats).map(([kategori, tutar]) => ({ kategori, tutar })),
    aidat_beklenen: sum(db.charge_balances.filter((c) => c.donem === d && c.tip === 'aidat')),
  };
}

function handlerFor(db, user) {
  return async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const p = url.pathname;
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': '*',
      'access-control-expose-headers': 'content-range',
    };
    const json = (body, status = 200, headers = {}) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        headers: { ...cors, ...headers },
        body: JSON.stringify(body),
      });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: cors });
    if (p.startsWith('/auth/v1/user'))
      return json({
        id: user.id,
        email: 'demo@binadefteri.app',
        aud: 'authenticated',
        role: 'authenticated',
      });
    if (p.startsWith('/auth/v1/')) return json({});
    if (p.startsWith('/storage/v1/')) return json({ signedURL: '/x' });
    if (p === '/rest/v1/rpc/cash_summary') {
      const { p_donem } = JSON.parse(req.postData() || '{}');
      return json(cashSummary(db, p_donem));
    }
    if (p.startsWith('/rest/v1/rpc/')) return json(null);
    const table = p.replace('/rest/v1/', '');
    if (req.method() !== 'GET' && req.method() !== 'HEAD') return json(null, 201);
    let rows = applyFilters(db[table] || [], url.searchParams);
    const total = rows.length;
    rows = project(db, table, rows, url.searchParams.get('select'));
    const headers = { 'content-range': `0-${Math.max(0, total - 1)}/${total}` };
    if (req.method() === 'HEAD')
      return route.fulfill({ status: 200, headers: { ...cors, ...headers } });
    if ((req.headers().accept || '').includes('vnd.pgrst.object')) {
      if (rows.length !== 1)
        return json(
          { code: 'PGRST116', message: 'JSON object requested', details: `${rows.length} rows` },
          406,
        );
      return json(rows[0], 200, headers);
    }
    return json(rows, 200, headers);
  };
}

// Yatay taşma olmamalı; geniş ekranda metinler ortadaki sütunda kalmalı (üst çubuk ve sekme çubuğu hariç).
function layoutProblems(max) {
  const W = innerWidth;
  const H = innerHeight;
  const out = [];
  const sw = document.documentElement.scrollWidth;
  if (sw > W + 1) out.push(`yatay taşma: ${sw}px > ${W}px`);
  const scrollsTo = (el, axis) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p)[axis === 'y' ? 'overflowY' : 'overflowX'];
      if (o === 'auto' || o === 'scroll') return true;
    }
    return false;
  };
  const scroller = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowY;
      if (o === 'auto' || o === 'scroll') return p;
    }
    return null;
  };
  const items = [...document.querySelectorAll('body *')].filter(
    (el) =>
      el.matches('[role="button"], [role="link"], img') ||
      (!el.children.length && el.textContent.trim()),
  );
  const label = (el) =>
    (el.textContent.trim() || el.getAttribute('aria-label') || el.tagName).slice(0, 24);
  const seen = [];
  for (const el of items) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const box = scroller(el);
    const hit = seen.find(
      (q) =>
        q.box === box &&
        !q.el.contains(el) &&
        !el.contains(q.el) &&
        Math.min(r.right, q.r.right) - Math.max(r.left, q.r.left) > 4 &&
        Math.min(r.bottom, q.r.bottom) - Math.max(r.top, q.r.top) > 4,
    );
    if (hit) {
      out.push(`üst üste: "${label(el)}" / "${label(hit.el)}"`);
      if (out.length > 2) return out;
    }
    seen.push({ el, r, box });
    if (
      el.textContent.includes('₺') &&
      (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) &&
      getComputedStyle(el).overflow === 'hidden'
    ) {
      out.push(`tutar kesildi: "${label(el)}"`);
      if (out.length > 2) return out;
    }
    const offY = (r.bottom > H + 1 || r.top < -1) && !scrollsTo(el, 'y');
    const offX = (r.right > W + 1 || r.left < -1) && !scrollsTo(el, 'x');
    if (offY || offX) {
      out.push(`ekran dışında, kaydırılamıyor: "${label(el)}"`);
      if (out.length > 2) return out;
    }
  }
  if (W <= max) return out;
  const lo = (W - max) / 2 - 1;
  const hi = (W + max) / 2 + 1;
  for (const el of document.querySelectorAll('body *')) {
    if (el.children.length || !el.textContent.trim()) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || r.top < 110 || r.bottom > H - 100) continue;
    if (r.left < lo || r.right > hi) {
      out.push(`sütun dışında: "${el.textContent.trim().slice(0, 30)}"`);
      if (out.length > 2) break;
    }
  }
  return out;
}

// ---- Statik sunucu (SPA geri dönüşlü)
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory())
    f = path.join(DIST, 'index.html');
  const types = {
    '.js': 'application/javascript',
    '.html': 'text/html',
    '.css': 'text/css',
    '.png': 'image/png',
    '.ttf': 'font/ttf',
  };
  res.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
});

const failures = [];
await new Promise((r) => server.listen(PORT, r));
const browser = await chromium.launch();
try {
  for (const [device, width, height] of DEVICES)
    for (const [role, screens] of Object.entries(SCENARIOS)) {
      const { db, user } = dbFor(role);
      const ctx = await browser.newContext({
        viewport: { width, height },
        locale: 'tr-TR',
      });
      await ctx.route(`${SUPABASE}/**`, handlerFor(db, user));
      await ctx.routeWebSocket(/\/realtime\/v1\/websocket/, (ws) =>
        ws.onMessage((m) => {
          const [joinRef, ref, topic] = JSON.parse(String(m));
          ws.send(
            JSON.stringify([joinRef, ref, topic, 'phx_reply', { status: 'ok', response: {} }]),
          );
        }),
      );
      if (role !== 'cikis') {
        const session = {
          access_token: 'x',
          refresh_token: 'y',
          token_type: 'bearer',
          expires_in: 3600,
          expires_at: 4102444800,
          user: {
            id: user.id,
            email: 'demo@binadefteri.app',
            aud: 'authenticated',
            role: 'authenticated',
          },
        };
        const key = `sb-${new URL(SUPABASE).hostname.split('.')[0]}-auth-token`;
        await ctx.addInitScript(
          ([k, v]) => localStorage.setItem(k, v),
          [key, JSON.stringify(session)],
        );
      }
      const page = await ctx.newPage();
      for (const [url, expected] of screens) {
        const errors = [];
        const onError = (e) => errors.push(String(e));
        const onConsole = (m) => m.type() === 'error' && errors.push(m.text());
        page.on('pageerror', onError);
        page.on('console', onConsole);
        await page.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'networkidle' });
        let text = '';
        try {
          await page.getByText(expected, { exact: false }).first().waitFor({ timeout: 8000 });
        } catch {
          // metin aşağıda tekrar kontrol edilir
        }
        text = await page.evaluate(() => document.body.innerText);
        const name = `${device}-${role}${url.replace(/[/?=&]/g, '_')}.png`;
        await page.screenshot({ path: path.join(OUT, name) });
        const problems = [];
        if (!text.toLocaleLowerCase('tr-TR').includes(expected.toLocaleLowerCase('tr-TR')))
          problems.push(`"${expected}" görünmedi`);
        for (const f of FORBIDDEN) if (text.includes(f)) problems.push(`"${f}" göründü`);
        problems.push(...errors.map((e) => `hata: ${e.slice(0, 300)}`));
        problems.push(...(await page.evaluate(layoutProblems, CONTENT_MAX)));
        page.off('pageerror', onError);
        page.off('console', onConsole);
        console.log(`${problems.length ? '✕' : '✓'} ${device} ${role} ${url}`);
        for (const pr of problems) console.log(`    ${pr}`);
        if (problems.length) failures.push(`${device} ${role} ${url}`);
      }
      await ctx.close();
    }

  // Davet sayfası: aynı bağlantı iPhone'da App Store'a, Android'de Play'e (ya da "yakında" notuna) götürür.
  const invite = `file://${path.join(root, 'web/davet/index.html')}?kod=ABCDEFGH`;
  for (const [os, ua] of [
    ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'],
    ['Android', 'Mozilla/5.0 (Linux; Android 15; Pixel 9)'],
  ]) {
    const ctx = await browser.newContext({ userAgent: ua });
    const page = await ctx.newPage();
    await page.route(/^(?!file:)/, (r) => r.abort());
    await page.goto(invite, { waitUntil: 'domcontentloaded' });
    const text = await page.evaluate(() => document.body.innerText);
    const href = await page.getAttribute('#indir', 'href');
    const ok =
      text.includes('ABCDEFGH') &&
      (os === 'iPhone'
        ? /apps\.apple\.com\/.*\/id[1-9]\d+/.test(href) && !text.includes('Android sürümü')
        : href.includes('play.google.com') || text.includes('Android sürümü hazırlanıyor'));
    console.log(`${ok ? '✓' : '✕'} davet sayfası ${os}`);
    if (!ok) failures.push(`davet sayfası ${os}`);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(`\n${failures.length} ekran başarısız: ${failures.join(', ')}`);
  console.error(`Ekran görüntüleri: ${OUT}`);
  process.exit(1);
}
console.log('\nDuman testi geçti.');
