import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { buildReportHtml, reportFileName, type ReportInput } from './html';

/**
 * RP-01: raporu PDF'e çevirir ve sistem paylaşım menüsünü açar (WhatsApp, Mail, Dosyalar...).
 * Web'de tarayıcının yazdır/PDF penceresi açılır.
 */
export async function shareReportPdf(input: Omit<ReportInput, 'generatedAt'>): Promise<void> {
  const html = buildReportHtml({ ...input, generatedAt: new Date() });
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  // Anlamlı bir dosya adı: "lale-apartmani-aralik-2026-rapor.pdf"
  const named = new File(Paths.cache, reportFileName(input.building.ad, input.donem, input.kind));
  if (named.exists) named.delete();
  new File(uri).move(named);
  await Sharing.shareAsync(named.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: input.building.ad,
  });
}
