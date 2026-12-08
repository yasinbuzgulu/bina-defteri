// DK-03: expo-share-intent, eklenti adını Xcode hedef adı olarak da kullanıyor;
// "Bina Defteri" ana hedefle çakıştığı için hedef "ShareExtension" kalır,
// paylaşım menüsünde görünen ad burada, tüm değişikliklerden sonra "Bina Defteri" yapılır.
const fs = require('fs');
const path = require('path');
const { withFinalizedMod } = require('@expo/config-plugins');
const plist = require('@expo/plist').default;

module.exports = function withShareExtensionDisplayName(config, { displayName }) {
  return withFinalizedMod(config, [
    'ios',
    (cfg) => {
      const file = path.join(
        cfg.modRequest.platformProjectRoot,
        'ShareExtension',
        'ShareExtension-Info.plist',
      );
      if (fs.existsSync(file)) {
        const data = plist.parse(fs.readFileSync(file, 'utf8'));
        data.CFBundleDisplayName = displayName;
        fs.writeFileSync(file, plist.build(data));
      }
      return cfg;
    },
  ]);
};
