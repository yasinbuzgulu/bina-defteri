// Site kontrolü: web/ kaynakla güncel mi, bağlantılar alt klasörde (GitHub Pages /bina-defteri/) çalışır mı,
// yalnız gerçek destek adresi mi yazıyor.
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SUPPORT_EMAIL = readFileSync('src/lib/site.ts', 'utf8').match(/SUPPORT_EMAIL = '([^']+)'/)[1];
const problems = [];

execSync('npm run -s build:web', { stdio: 'ignore' });
const diff = execSync('git diff --name-only -- web').toString().trim();
if (diff)
  problems.push(`web/ kaynakla güncel değil; npm run build:web çalıştırıp commit edin:\n${diff}`);

const files = readdirSync('web', { recursive: true }).filter((f) => String(f).endsWith('.html'));
for (const f of files) {
  const html = readFileSync(join('web', String(f)), 'utf8');
  for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g))
    problems.push(`${f}: kök adres "${url}" GitHub Pages alt klasöründe 404 verir`);
  for (const [email] of html.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g))
    if (email !== SUPPORT_EMAIL)
      problems.push(`${f}: bilinmeyen e-posta ${email} (destek: ${SUPPORT_EMAIL})`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Site kontrolü: ${files.length} sayfa sorunsuz`);
