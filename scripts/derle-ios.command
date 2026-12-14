#!/bin/zsh
# Mac'te iOS derlemesi + TestFlight'a yükleme (Expo bulut derleme hakkı gerektirmez). Ayrıntı: docs/KURULUM.md
set -o pipefail
cd "$(dirname "$0")/.." || exit 1
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
export EAS_BUILD_NO_EXPO_GO_WARNING=true
OUT="$(pwd)/../bina-defteri-builds"
mkdir -p "$OUT" && rm -f "$OUT/bina-defteri.ipa"

# İmza sertifikası Apple'ın ara sertifikası (WWDR G3) olmadan geçersiz sayılıyor; zaten varsa "already exists" der.
curl -fsSL -o "$OUT/AppleWWDRCAG3.cer" https://www.apple.com/certificateauthority/AppleWWDRCAG3.cer \
  && security import "$OUT/AppleWWDRCAG3.cer" -k ~/Library/Keychains/login.keychain-db 2>&1 | tail -1

npx --yes eas-cli@latest build -p ios --profile production --local --non-interactive \
  --output "$OUT/bina-defteri.ipa" 2>&1 | tee "$OUT/build.log" || { echo "DERLEME BASARISIZ"; exit 1; }
# App Store Connect bazen geçerli anahtarı bir kez reddediyor; ikinci deneme geçiyor.
for deneme in 1 2; do
  npx --yes eas-cli@latest submit -p ios --path "$OUT/bina-defteri.ipa" --non-interactive 2>&1 \
    | tee "$OUT/submit.log" && break
  [ $deneme = 2 ] && { echo "YUKLEME BASARISIZ"; exit 1; }
  sleep 120
done
echo "BITTI"
