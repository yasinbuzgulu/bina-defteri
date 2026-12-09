import type { PickedImage } from '@/components/LogoPicker';

const ALLOWED = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const MAX_SHARE_BYTES = 10 * 1024 * 1024;

type SharedFile = {
  path: string;
  mimeType: string;
  fileName: string;
  size?: number | null;
};

export type SharedReceipt =
  { ok: true; receipt: PickedImage } | { ok: false; reason: 'unsupported' | 'tooLarge' };

export function toSharedReceipt(f: SharedFile): SharedReceipt {
  const type = (f.mimeType || '').toLowerCase();
  if (!ALLOWED.includes(type)) return { ok: false, reason: 'unsupported' };
  if (f.size && f.size > MAX_SHARE_BYTES) return { ok: false, reason: 'tooLarge' };
  const uri = /^[a-z]+:\/\//i.test(f.path) ? f.path : `file://${f.path}`;
  return {
    ok: true,
    receipt: { uri, mimeType: type === 'image/jpg' ? 'image/jpeg' : type, name: f.fileName },
  };
}

export function isShareIntentPath(path: string, shareKey: string): boolean {
  return path.includes(`dataUrl=${shareKey}`);
}
