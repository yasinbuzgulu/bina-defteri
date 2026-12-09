type FrameLike = {
  style: Record<string, string>;
  setAttribute: (k: string, v: string) => void;
  contentWindow: {
    document: { open: () => void; write: (h: string) => void; close: () => void };
    focus: () => void;
    print: () => void;
  } | null;
  remove: () => void;
};
type DocLike = {
  createElement: (tag: 'iframe') => FrameLike;
  body: { appendChild: (n: FrameLike) => void };
};

// expo-print web'de raporu değil o anki ekranı yazdırıyor.
export function printHtmlInFrame(
  html: string,
  doc: DocLike = globalThis.document as any,
): Promise<void> {
  const frame = doc.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, {
    position: 'fixed',
    right: '0',
    bottom: '0',
    width: '0',
    height: '0',
    border: '0',
    visibility: 'hidden',
  });
  doc.body.appendChild(frame);
  const win = frame.contentWindow;
  if (!win) {
    frame.remove();
    return Promise.reject(new Error('print_frame'));
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  return new Promise((resolve) => {
    // Yazı tipleri ve SVG yerleşmeden yazdırılırsa sayfa eksik çıkıyor.
    setTimeout(() => {
      win.focus();
      win.print();
      setTimeout(() => frame.remove(), 60_000);
      resolve();
    }, 250);
  });
}
