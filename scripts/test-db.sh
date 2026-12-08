#!/usr/bin/env bash
# Veritabanı testleri: yerel Supabase'de migration'ları sıfırdan kurar ve supabase/tests/*.sql dosyalarını koşturur.
# Her test dosyası bir DO bloğudur; başarıda 'TUM_TESTLER_GECTI' istisnasıyla biter (böylece her şey geri alınır).
# Kullanım: npm run test:db   (önce: npx supabase db start)   |   SKIP_RESET=1 ile kurulum atlanır.
set -uo pipefail
cd "$(dirname "$0")/.."

DB_URL="${DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"

if [ "${SKIP_RESET:-0}" != "1" ]; then
  echo "▸ Migration'lar sıfırdan kuruluyor…"
  if ! npx supabase db reset --local >/tmp/bina-db-reset.log 2>&1; then
    cat /tmp/bina-db-reset.log
    echo "✗ Migration kurulumu başarısız"
    exit 1
  fi
fi

pass=0
fail=0
failed=()
for f in supabase/tests/*.sql; do
  out=$(psql "$DB_URL" -v ON_ERROR_STOP=1 -q -X -f "$f" 2>&1)
  if grep -q "TUM_TESTLER_GECTI" <<<"$out"; then
    echo "✓ $(basename "$f")"
    pass=$((pass + 1))
  else
    echo "✗ $(basename "$f")"
    echo "$out" | sed 's/^/    /' | head -20
    fail=$((fail + 1))
    failed+=("$f")
  fi
done

echo
echo "Veritabanı testleri: $pass geçti, $fail kaldı"
[ "$fail" -eq 0 ]
