#!/usr/bin/env node
import readline from 'node:readline';

const PROJECT_REF = 'ymsvhjrecyfnoibihmef';
const SENDER = 'binadefteri.app@gmail.com';
const API = `https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`;

const CODE_HTML = `<h2>Bina Defteri giriş kodunuz</h2>
<p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
<p>Kod 10 dakika geçerlidir. Bu isteği siz yapmadıysanız e-postayı yok sayın.</p>`;

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    let muted = false;
    rl._writeToOutput = (s) => {
      if (!muted) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.output.write('\n');
      rl.close();
      resolve(answer.trim());
    });
    muted = true;
  });
}

async function api(method, token, body) {
  const res = await fetch(API, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    const hint =
      res.status === 401
        ? 'Supabase anahtarı geçersiz. Yeni bir anahtar üretip tekrar deneyin.'
        : res.status === 403 || res.status === 404
          ? 'Anahtarın bu projede "Auth config: Read and write" izni yok ya da proje seçilmemiş.'
          : '';
    throw new Error(`Supabase ${method} ${res.status}: ${hint}\nSunucu: ${text.slice(0, 400)}`);
  }
  return text ? JSON.parse(text) : null;
}

const token =
  process.env.SUPABASE_ACCESS_TOKEN || (await askHidden('Supabase erişim anahtarı (sbp_...): '));
if (!token) throw new Error('Supabase anahtarı girilmedi.');

const before = await api('GET', token);
console.log(
  `✓ Proje bulundu (${PROJECT_REF}). Şu anki gönderen: ${before.smtp_admin_email || 'Supabase varsayılanı'}`,
);

const appPassword = (
  process.env.GMAIL_APP_PASSWORD || (await askHidden(`${SENDER} uygulama şifresi (16 hane): `))
).replace(/\s/g, '');
if (!/^[a-z]{16}$/i.test(appPassword)) {
  throw new Error(
    'Gmail uygulama şifresi 16 harf olmalı (boşluklar önemli değil). myaccount.google.com/apppasswords',
  );
}

await api('PATCH', token, {
  site_url: 'binadefteri://',
  uri_allow_list: 'binadefteri://**,exp://**',
  smtp_admin_email: SENDER,
  smtp_sender_name: 'Bina Defteri',
  smtp_host: 'smtp.gmail.com',
  smtp_port: '465',
  smtp_user: SENDER,
  smtp_pass: appPassword,
  smtp_max_frequency: 60,
  rate_limit_email_sent: 30,
  mailer_otp_exp: 600,
  mailer_otp_length: 6,
  mailer_subjects_magic_link: 'Bina Defteri giriş kodunuz',
  mailer_templates_magic_link_content: CODE_HTML,
  mailer_subjects_confirmation: 'Bina Defteri giriş kodunuz',
  mailer_templates_confirmation_content: CODE_HTML,
});

const after = await api('GET', token);
const checks = [
  ['Gönderen', after.smtp_admin_email === SENDER],
  ['SMTP sunucusu', after.smtp_host === 'smtp.gmail.com'],
  [
    'Kod şablonu (giriş)',
    String(after.mailer_templates_magic_link_content).includes('{{ .Token }}'),
  ],
  [
    'Kod şablonu (kayıt)',
    String(after.mailer_templates_confirmation_content).includes('{{ .Token }}'),
  ],
  ['Kod süresi 10 dk', after.mailer_otp_exp === 600],
  ['Site URL', after.site_url === 'binadefteri://'],
];
for (const [name, ok] of checks) console.log(`${ok ? '✓' : '✕'} ${name}`);
if (checks.some(([, ok]) => !ok)) process.exit(1);
console.log(
  '\nTamam. Uygulamada e-postanızı yazıp kod isteyin; kod binadefteri.app@gmail.com adresinden gelmeli.',
);
