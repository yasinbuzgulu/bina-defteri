import fs from 'fs';
import path from 'path';

const { patchPdfHandler } = require('../withShareExtensionDisplayName');

const swiftPath = path.join(
  __dirname,
  '../../node_modules/expo-share-intent/plugin/build/ios/ShareExtensionViewController.swift',
);
const app = JSON.parse(fs.readFileSync(path.join(__dirname, '../../app.json'), 'utf8'));
const shareIntent = app.expo.plugins.find(
  (p: unknown) => Array.isArray(p) && p[0] === 'expo-share-intent',
)[1];

describe('Paylaşım uzantısı (TF-05)', () => {
  it('etkinleşme kuralı: görsel ve PDF dekontlar (veri ya da dosya olarak); her şeyi değil', () => {
    const rule: string = shareIntent.iosActivationRules;
    expect(typeof rule).toBe('string');
    expect(rule).toContain('public.image');
    expect(rule).toContain('com.adobe.pdf');
    expect(rule).not.toMatch(/TRUEPREDICATE/);
  });

  it('PDF veri olarak paylaşılınca geçici dosyaya yazılır (bazı banka uygulamaları)', () => {
    const src = fs.readFileSync(swiftPath, 'utf8');
    const out: string = patchPdfHandler(src);
    const pdfFn = out.slice(
      out.indexOf('private func handlePdf'),
      out.indexOf('private func handleFiles'),
    );
    expect(pdfFn).toContain('as? Data');
    expect(pdfFn).toContain('.pdf');
    expect(patchPdfHandler(out)).toBe(out); // ikinci kez uygulanınca değişmez
  });
});
