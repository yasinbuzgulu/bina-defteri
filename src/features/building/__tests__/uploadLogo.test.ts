import { supabase } from '@/lib/supabase';

import { uploadLogo } from '../api';

describe('uploadLogo (TF-02)', () => {
  it('üzerine yazma (upsert) istemez: logos kovasında SELECT izni yok, upsert 403 alır', async () => {
    const upload = jest.fn(async () => ({ data: { path: 'p' }, error: null }));
    const getPublicUrl = jest.fn(() => ({ data: { publicUrl: 'https://x/logo.jpg' } }));
    jest.spyOn(supabase.storage, 'from').mockReturnValue({ upload, getPublicUrl } as any);
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ arrayBuffer: async () => new ArrayBuffer(4) } as Response);

    const url = await uploadLogo('bld-1', 'file:///logo.jpg', 'image/jpeg');

    expect(url).toBe('https://x/logo.jpg');
    const [path, , opts] = upload.mock.calls[0] as unknown as [
      string,
      unknown,
      { upsert?: boolean },
    ];
    expect(path).toMatch(/^bld-1\/logo-\d+\.jpg$/);
    expect(opts.upsert).not.toBe(true);
  });

  it('yükleme hatasını yutmaz', async () => {
    const upload = jest.fn(async () => ({ data: null, error: new Error('rls') }));
    jest.spyOn(supabase.storage, 'from').mockReturnValue({ upload } as any);
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ arrayBuffer: async () => new ArrayBuffer(4) } as Response);
    await expect(uploadLogo('bld-1', 'file:///logo.png', 'image/png')).rejects.toThrow('rls');
  });
});
