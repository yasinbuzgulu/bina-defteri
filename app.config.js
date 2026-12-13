const fs = require('node:fs');

// Veri KVKK metninde yazdığı gibi Frankfurt'ta kalır; yerel bir .env.local başka projeye bağlamasın.
const SUPABASE_URL = 'https://ymsvhjrecyfnoibihmef.supabase.co';

module.exports = ({ config }) => {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  if (url && url !== SUPABASE_URL && !new URL(url).hostname.endsWith('.test'))
    throw new Error(
      `EXPO_PUBLIC_SUPABASE_URL Frankfurt projesi değil: ${url}. .env.local gibi bir dosya .env'yi eziyor olabilir.`,
    );
  // Android bildirimleri (FCM) için Firebase dosyası; yoksa uygulama bildirimsiz derlenir.
  return fs.existsSync('./google-services.json')
    ? { ...config, android: { ...config.android, googleServicesFile: './google-services.json' } }
    : config;
};
