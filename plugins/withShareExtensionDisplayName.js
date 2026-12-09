// DK-03: expo-share-intent, eklenti adını Xcode hedef adı olarak da kullanıyor;
// "Bina Defteri" ana hedefle çakıştığı için hedef "ShareExtension" kalır,
// paylaşım menüsünde görünen ad burada, tüm değişikliklerden sonra "Bina Defteri" yapılır.
// TF-05: bazı banka uygulamaları dekont PDF'ini dosya yolu değil veri (Data) olarak paylaşır;
// expo-share-intent bu durumda "Cannot load pdf content" deyip kapanıyor. Veri geçici bir
// .pdf dosyasına yazılır ve normal dosya akışına verilir.
const fs = require('fs');
const path = require('path');
const { withFinalizedMod } = require('@expo/config-plugins');
const plist = require('@expo/plist').default;

const MARK = '// bina-defteri: pdf-data';

function patchPdfHandler(src) {
  if (src.includes(MARK)) return src;
  const start = src.indexOf('private func handlePdf');
  const end = src.indexOf('private func handleFiles');
  if (start < 0 || end < 0) return src;
  const fn = src.slice(start, end);
  const needle = '      } else {\n        NSLog("[ERROR] Cannot load pdf content';
  if (!fn.includes(needle)) return src;
  const patched = fn.replace(
    needle,
    `      } else if let data = try? await attachment.loadItem(forTypeIdentifier: self.pdfContentType) as? Data {
        ${MARK}
        let tmp = FileManager.default.temporaryDirectory
          .appendingPathComponent("dekont-\\(UUID().uuidString).pdf")
        if (try? data.write(to: tmp)) != nil {
          Task { @MainActor in
            await self.handleFileURL(content: content, url: tmp, index: index)
          }
        } else {
          await self.dismissWithError(message: "Cannot write pdf data")
        }
${needle}`,
  );
  return src.slice(0, start) + patched + src.slice(end);
}

function withShareExtensionDisplayName(config, { displayName }) {
  return withFinalizedMod(config, [
    'ios',
    (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'ShareExtension');
      const file = path.join(dir, 'ShareExtension-Info.plist');
      if (fs.existsSync(file)) {
        const data = plist.parse(fs.readFileSync(file, 'utf8'));
        data.CFBundleDisplayName = displayName;
        fs.writeFileSync(file, plist.build(data));
      }
      const swift = path.join(dir, 'ShareViewController.swift');
      if (fs.existsSync(swift)) {
        fs.writeFileSync(swift, patchPdfHandler(fs.readFileSync(swift, 'utf8')));
      }
      return cfg;
    },
  ]);
}

module.exports = withShareExtensionDisplayName;
module.exports.patchPdfHandler = patchPdfHandler;
