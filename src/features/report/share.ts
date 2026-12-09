import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { buildReportHtml, reportFileName, type ReportInput } from './html';
import { printHtmlInFrame } from './webPrint';

// iOS, PDF'te CSS @page kenar boşluğunu yok sayıyor.
export const PDF_MARGINS = { top: 36, right: 34, bottom: 36, left: 34 };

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
  const size = o.landscape ? { width: 842, height: 595 } : { width: 595, height: 842 };
  const { uri } = await Print.printToFileAsync({
    html: o.html,
    base64: false,
    margins: PDF_MARGINS,
    ...size,
  });
  const named = new File(Paths.cache, o.fileName);
  if (named.exists) named.delete();
  new File(uri).move(named);
  await Sharing.shareAsync(named.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: o.title,
  });
}

export async function shareReportPdf(input: Omit<ReportInput, 'generatedAt'>): Promise<void> {
  await shareHtmlPdf({
    html: buildReportHtml({ ...input, generatedAt: new Date() }),
    fileName: reportFileName(input.building.ad, input.donem, input.kind),
    title: input.building.ad,
  });
}
