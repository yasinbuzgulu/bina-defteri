import { printHtmlInFrame } from '../webPrint';

/** Tarayıcı belgesinin rapor için gereken küçük bir taklidi. */
function fakeDocument() {
  const written: string[] = [];
  const printed: number[] = [];
  const removed: unknown[] = [];
  const frame: any = {
    style: {},
    setAttribute: jest.fn(),
    contentWindow: {
      document: {
        open: jest.fn(),
        write: (h: string) => written.push(h),
        close: jest.fn(),
      },
      focus: jest.fn(),
      print: () => printed.push(1),
    },
    remove: () => removed.push(frame),
  };
  const doc: any = {
    createElement: jest.fn(() => frame),
    body: { appendChild: jest.fn() },
  };
  return { doc, frame, written, printed, removed };
}

describe("printHtmlInFrame (RP-03: web'de ekran değil rapor yazdırılır)", () => {
  it('raporu gizli bir çerçeveye yazar ve yalnız onu yazdırır', async () => {
    jest.useFakeTimers();
    const f = fakeDocument();
    const done = printHtmlInFrame('<html>rapor</html>', f.doc);
    expect(f.doc.createElement).toHaveBeenCalledWith('iframe');
    expect(f.written).toEqual(['<html>rapor</html>']);
    expect(f.frame.style.position).toBe('fixed');
    expect(f.frame.style.visibility).toBe('hidden');
    jest.advanceTimersByTime(300);
    await done;
    expect(f.printed).toHaveLength(1);
    jest.advanceTimersByTime(60_000);
    expect(f.removed).toHaveLength(1);
  });

  it('çerçeve açılamazsa hata verir', async () => {
    const f = fakeDocument();
    f.frame.contentWindow = null;
    await expect(printHtmlInFrame('<html></html>', f.doc)).rejects.toThrow();
  });
});
