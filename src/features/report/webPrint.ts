/**
 * RP-03: web'de expo-print raporu değil o anki ekranı yazdırır (window.print). Bunun yerine
 * rapor HTML'i görünmez bir çerçeveye yazılır ve yalnız o çerçeve yazdırılır (PDF olarak kaydet).
 */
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
    // Yazı tipleri ve SVG'nin yerleşmesi için kısa bekleme; ardından yalnız çerçeve yazdırılır.
    setTimeout(() => {
      win.focus();
      win.print();
      // Yazdırma penceresi kapanana kadar çerçeve kalsın; sonra temizlenir.
      setTimeout(() => frame.remove(), 60_000);
      resolve();
    }, 250);
  });
}
