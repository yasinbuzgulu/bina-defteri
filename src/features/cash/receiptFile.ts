import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { receiptUrl } from './api';

/** Depodaki yolun uzantısından içerik türü. */
export function receiptMime(path: string): { mimeType: string; UTI: string; ext: string } {
  const ext = (path.split('.').pop() ?? 'jpg').toLowerCase();
  if (ext === 'pdf') return { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', ext };
  if (ext === 'png') return { mimeType: 'image/png', UTI: 'public.png', ext };
  return { mimeType: 'image/jpeg', UTI: 'public.jpeg', ext: 'jpg' };
}

/** Paylaşılan dosyanın adı: "dekont-2026-12-05.pdf" */
export function receiptFileName(path: string, tarih: string): string {
  return `dekont-${tarih}.${receiptMime(path).ext}`;
}

/** DK-01: dekontu uygulama içi tarayıcıda gösterir (görsel ya da PDF). */
export async function openReceipt(path: string): Promise<boolean> {
  const url = await receiptUrl(path);
  if (!url) return false;
  await WebBrowser.openBrowserAsync(url);
  return true;
}

/** DK-01: dekontu cihaza indirir ve paylaşım menüsünü açar (Dosyalar'a kaydet, WhatsApp...). */
export async function shareReceipt(path: string, tarih: string): Promise<boolean> {
  const url = await receiptUrl(path);
  if (!url) return false;
  if (Platform.OS === 'web') {
    await WebBrowser.openBrowserAsync(url);
    return true;
  }
  const target = new File(Paths.cache, receiptFileName(path, tarih));
  if (target.exists) target.delete();
  const file = await File.downloadFileAsync(url, target);
  const { mimeType, UTI } = receiptMime(path);
  await Sharing.shareAsync(file.uri, { mimeType, UTI });
  return true;
}
