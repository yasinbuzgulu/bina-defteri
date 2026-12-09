const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!url || !key) {
  console.error('EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_KEY tanımlı değil.');
  process.exit(1);
}

const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
if (!res.ok) {
  console.error(`Supabase adresi ve anahtarı uyuşmuyor (${url}, HTTP ${res.status}).`);
  process.exit(1);
}
console.log(`Supabase ayarı doğru: ${url}`);
