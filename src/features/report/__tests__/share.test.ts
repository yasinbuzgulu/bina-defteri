import * as Print from 'expo-print';

import { PDF_MARGINS, shareHtmlPdf } from '../share';

jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn(async () => ({ uri: 'file:///tmp/x.pdf' })),
  printAsync: jest.fn(),
}));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => undefined) }));
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: class {
    uri = 'file:///cache/r.pdf';
    exists = false;
    delete() {}
    move() {}
  },
}));

describe('shareHtmlPdf (TF-01)', () => {
  it('iOS sayfa kenar boşluğu verir: içerik kenara yapışmaz', async () => {
    await shareHtmlPdf({ html: '<p/>', fileName: 'r.pdf', title: 'R' });
    const opts = (Print.printToFileAsync as jest.Mock).mock.calls[0][0];
    expect(opts.margins).toEqual(PDF_MARGINS);
    for (const side of ['top', 'right', 'bottom', 'left'] as const)
      expect(opts.margins[side]).toBeGreaterThanOrEqual(28);
    expect(opts).toMatchObject({ width: 595, height: 842 });
  });

  it('yatay rapor yatay A4 basılır', async () => {
    (Print.printToFileAsync as jest.Mock).mockClear();
    await shareHtmlPdf({ html: '<p/>', fileName: 'r.pdf', title: 'R', landscape: true });
    expect((Print.printToFileAsync as jest.Mock).mock.calls[0][0]).toMatchObject({
      width: 842,
      height: 595,
    });
  });
});
