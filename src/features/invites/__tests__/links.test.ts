import { inviteLink } from '@/features/invites/api';
import { SITE_URL, SUPPORT_EMAIL } from '@/lib/site';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

describe('davet bağlantısı (DV-02)', () => {
  it('yayındaki davet sayfasına kodu sorgu parametresiyle götürür', () => {
    expect(inviteLink('SB8ZYBAN')).toBe(`${SITE_URL}/davet/?kod=SB8ZYBAN`);
  });

  it('henüz alınmamış alan adını kullanmaz (bağlantı açılmıyordu)', () => {
    expect(inviteLink('SB8ZYBAN')).not.toContain('binadefteri.app/');
    expect(SITE_URL).toMatch(/^https:\/\//);
  });

  it('destek adresi gerçekten var olan kutudur', () => {
    expect(SUPPORT_EMAIL).toBe('binadefteri.app@gmail.com');
  });
});
