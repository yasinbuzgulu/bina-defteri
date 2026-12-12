// Android hazırlık kontrolü: yerel proje üretilir, manifest ve JS paketi denetlenir.
// Davet bağlantısı, dekont paylaşımı ve izinler iOS'taki gibi çalışmazsa CI kırmızı yanar.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const pkg = readFileSync('package.json', 'utf8');
const hadAndroid = existsSync('android');
const problems = [];

try {
  execSync('npx expo prebuild -p android --no-install', { stdio: 'ignore' });
  const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
  const need = [
    [
      '<data android:scheme="binadefteri"/>',
      'davet bağlantısı (binadefteri://) uygulamayı açmıyor',
    ],
    ['<data android:mimeType="image/*"/>', 'banka uygulamasından görsel dekont paylaşılamıyor'],
    [
      '<data android:mimeType="application/pdf"/>',
      'banka uygulamasından PDF dekont paylaşılamıyor',
    ],
  ];
  for (const [text, why] of need) if (!manifest.includes(text)) problems.push(why);
  // Play incelemesinde gerekçe isteyen, uygulamanın kullanmadığı izinler.
  for (const perm of [
    'SYSTEM_ALERT_WINDOW',
    'RECORD_AUDIO',
    'ACCESS_FINE_LOCATION',
    'READ_CONTACTS',
  ])
    if (new RegExp(`android\\.permission\\.${perm}"(?![^>]*tools:node="remove")`).test(manifest))
      problems.push(`gereksiz izin: ${perm}`);

  execSync('npx expo export -p android --output-dir .android-export', { stdio: 'ignore' });
} catch (e) {
  problems.push(`Android derleme hazırlığı başarısız: ${e.message.split('\n')[0]}`);
} finally {
  // prebuild package.json betiklerini "expo run:*" yapıyor; repo hâli korunur.
  writeFileSync('package.json', pkg);
  if (!hadAndroid) rmSync('android', { recursive: true, force: true });
  rmSync('.android-export', { recursive: true, force: true });
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Android kontrolü: manifest ve JS paketi sorunsuz');
