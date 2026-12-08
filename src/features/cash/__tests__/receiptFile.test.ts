import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';

import {
  openReceipt,
  receiptFileName,
  receiptMime,
  shareReceipt,
} from '@/features/cash/receiptFile';
import { supabase } from '@/lib/supabase';
import { setBackend } from '@/test/backend';
import { createFakeBackend } from '@/test/fakeBackend';

const mockDownloads: { url: string; name: string }[] = [];
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    mockName: string;
    exists = false;
    constructor(_dir: unknown, fileName: string) {
      this.mockName = fileName;
      this.uri = `file:///cache/${fileName}`;
    }
    delete() {}
    static async downloadFileAsync(url: string, target: { mockName: string; uri: string }) {
      mockDownloads.push({ url, name: target.mockName });
      return target;
    }
  }
  return { File, Paths: { cache: 'cache' } };
});

beforeEach(() => {
  mockDownloads.length = 0;
  jest.mocked(WebBrowser.openBrowserAsync).mockClear();
  jest.mocked(Sharing.shareAsync).mockClear();
});

describe('receiptMime / receiptFileName', () => {
  it('uzantıdan tür çıkarır; bilinmeyen uzantı JPEG sayılır', () => {
    expect(receiptMime('b/u/1.PDF')).toMatchObject({ mimeType: 'application/pdf', ext: 'pdf' });
    expect(receiptMime('b/u/1.png')).toMatchObject({ mimeType: 'image/png', UTI: 'public.png' });
    expect(receiptMime('b/u/1.heic')).toMatchObject({ mimeType: 'image/jpeg', ext: 'jpg' });
    expect(receiptMime('uzantisiz')).toMatchObject({ ext: 'jpg' });
  });

  it('paylaşılan dosya adı ödeme tarihini taşır', () => {
    expect(receiptFileName('b/u/1733.pdf', '2026-12-05')).toBe('dekont-2026-12-05.pdf');
    expect(receiptFileName('b/u/1733.jpeg', '2026-12-05')).toBe('dekont-2026-12-05.jpg');
  });
});

describe('openReceipt / shareReceipt (DK-01)', () => {
  beforeEach(() => setBackend(createFakeBackend({})));

  it('dekontu imzalı ve süreli bağlantıyla açar', async () => {
    await expect(openReceipt('bld-1/unit-1/1.pdf')).resolves.toBe(true);
    const url = jest.mocked(WebBrowser.openBrowserAsync).mock.calls[0][0];
    expect(url).toMatch(/\/storage\/v1\/object\/sign\/receipts\/bld-1\/unit-1\/1\.pdf\?token=/);
  });

  it('paylaşırken önce tarihli adla indirir, sonra doğru türle paylaşım menüsünü açar', async () => {
    await expect(shareReceipt('bld-1/unit-1/1.pdf', '2026-12-05')).resolves.toBe(true);
    expect(mockDownloads).toEqual([
      {
        url: expect.stringContaining('/receipts/bld-1/unit-1/1.pdf'),
        name: 'dekont-2026-12-05.pdf',
      },
    ]);
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///cache/dekont-2026-12-05.pdf', {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
    });
  });

  it('bağlantı alınamazsa false döner, hiçbir şey açmaz', async () => {
    jest.spyOn(supabase.storage, 'from').mockReturnValue({
      createSignedUrl: () => Promise.resolve({ data: null, error: new Error('yok') }),
    } as any);
    await expect(openReceipt('x.pdf')).resolves.toBe(false);
    await expect(shareReceipt('x.pdf', '2026-12-05')).resolves.toBe(false);
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });
});
