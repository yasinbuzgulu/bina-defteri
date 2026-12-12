const fs = require('node:fs');

// Android bildirimleri (FCM) için Firebase dosyası; yoksa uygulama bildirimsiz derlenir.
module.exports = ({ config }) =>
  fs.existsSync('./google-services.json')
    ? { ...config, android: { ...config.android, googleServicesFile: './google-services.json' } }
    : config;
