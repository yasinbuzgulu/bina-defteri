import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { buildReportHtml, reportFileName, type ReportInput } from './html';
import { printHtmlInFrame } from './webPrint';

/**
 * RP-01 / RP-03: HTML raporu PDF'e çevirir ve sistem paylaşım menüsünü açar (WhatsApp, Mail, Dosyalar...).
 * Web'de yalnız rapor yazdırılır (tarayıcının "PDF olarak kaydet" seçeneği).
 */
export async function shareHtmlPdf(o: {
  html: string;
  fileName: string;
  title: string;
  landscape?: boolean;
}): Promise<void> {
  if (Platform.OS === 'web') {
    await printHtmlInFrame(o.html);
    return;
  }
  // A4: 595 x 842 pt
  const size = o.landscape ? { width: 842, height: 595 } : { width: 595, height: 842 };
  const { uri } = await Print.printToFileAsync({ html: o.html, base64: false, ...size });
  // Anlamlı bir dosya adı: "lale-apartmani-aralik-2026-rapor.pdf"
  const named = new File(Paths.cache, o.fileName);
  if (named.exists) named.delete();
  new File(uri).move(named);
  await Sharing.shareAsync(named.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: o.title,
  });
}

/** RP-01: aylık rapor. */
export async function shareReportPdf(input: Omit<ReportInput, 'generatedAt'>): Promise<void> {
  await shareHtmlPdf({
    html: buildReportHtml({ ...input, generatedAt: new Date() }),
    fileName: reportFileName(input.building.ad, input.donem, input.kind),
    title: input.building.ad,
  });
}
