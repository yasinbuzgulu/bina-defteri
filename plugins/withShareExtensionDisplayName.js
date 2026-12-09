const fs = require('fs');
const path = require('path');
const { withFinalizedMod } = require('@expo/config-plugins');
const plist = require('@expo/plist').default;

// Bazı banka uygulamaları PDF'i dosya değil veri olarak paylaşıyor; expo-share-intent bunu açamıyor.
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

function readRequired(file) {
  if (!fs.existsSync(file)) throw new Error(`Paylaşım uzantısı dosyası bulunamadı: ${file}`);
  return fs.readFileSync(file, 'utf8');
}

function applyToShareExtension(dir, displayName) {
  const info = path.join(dir, 'ShareExtension-Info.plist');
  const data = plist.parse(readRequired(info));
  data.CFBundleDisplayName = displayName;
  fs.writeFileSync(info, plist.build(data));
  const swift = path.join(dir, 'ShareViewController.swift');
  fs.writeFileSync(swift, patchPdfHandler(readRequired(swift)));
}

// Hedef adı "ShareExtension" kalmalı ("Bina Defteri" ana hedefle çakışır); görünen ad sonradan yazılır.
function withShareExtensionDisplayName(config, { displayName }) {
  return withFinalizedMod(config, [
    'ios',
    (cfg) => {
      applyToShareExtension(
        path.join(cfg.modRequest.platformProjectRoot, 'ShareExtension'),
        displayName,
      );
      return cfg;
    },
  ]);
}

module.exports = withShareExtensionDisplayName;
module.exports.patchPdfHandler = patchPdfHandler;
module.exports.applyToShareExtension = applyToShareExtension;
