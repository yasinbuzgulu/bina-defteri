// send-push: yeni duyuruyu ilgili sakinlere Expo push ile bildirir.
// Çağıran: duyuruyu yayınlayan istemci (kendi JWT'si ile). Yalnız duyurunun yazarı tetikleyebilir
// ve her duyuru en fazla bir kez gönderilir (announcements.push_gonderildi_at).
// Alıcılar: apartmanın aktif üyeleri (yazar hariç); hedefli duyuruda yalnız o dairelerin aktif sakinleri;
// yazarı engelleyenler (blocks) hariç.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const EXPO_URL = 'https://exp.host/--/api/v2/push/send';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
  if (userErr || !userData.user) return json({ error: 'giris_gerekli' }, 401);
  const uid = userData.user.id;

  let announcementId: string | undefined;
  try {
    announcementId = (await req.json())?.announcement_id;
  } catch {
    /* boş gövde */
  }
  if (!announcementId || !/^[0-9a-f-]{36}$/i.test(announcementId)) {
    return json({ error: 'gecersiz_istek' }, 400);
  }

  // Tek seferlik işaret: yalnız yazar ve yalnız henüz gönderilmemişse.
  const { data: ann, error: annErr } = await admin
    .from('announcements')
    .update({ push_gonderildi_at: new Date().toISOString() })
    .eq('id', announcementId)
    .eq('yazar', uid)
    .is('push_gonderildi_at', null)
    .is('kaldirildi_at', null)
    .select('id, building_id, baslik, metin, hedef_unit_ids, yazar')
    .maybeSingle();
  if (annErr) return json({ error: 'sunucu' }, 500);
  if (!ann) return json({ sent: 0, skipped: true });

  const { data: building } = await admin
    .from('buildings')
    .select('ad')
    .eq('id', ann.building_id)
    .single();

  let recipients: string[];
  if (ann.hedef_unit_ids?.length) {
    const { data } = await admin
      .from('occupancies')
      .select('user_id')
      .in('unit_id', ann.hedef_unit_ids)
      .is('bitis', null)
      .not('user_id', 'is', null);
    recipients = (data ?? []).map((r) => r.user_id as string);
  } else {
    const { data } = await admin
      .from('memberships')
      .select('user_id')
      .eq('building_id', ann.building_id)
      .eq('aktif', true);
    recipients = (data ?? []).map((r) => r.user_id as string);
  }
  const { data: blockers } = await admin.from('blocks').select('blocker').eq('blocked', uid);
  const blocked = new Set((blockers ?? []).map((b) => b.blocker as string));
  const ids = [...new Set(recipients)].filter((id) => id !== uid && !blocked.has(id));
  if (!ids.length) return json({ sent: 0 });

  const { data: tokens } = await admin.from('push_tokens').select('token').in('user_id', ids);
  const list = (tokens ?? []).map((t) => t.token as string);
  if (!list.length) return json({ sent: 0 });

  const title = building?.ad ? `${building.ad}: ${ann.baslik}` : ann.baslik;
  const body = (ann.metin ?? '').slice(0, 160);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const expoToken = Deno.env.get('EXPO_ACCESS_TOKEN');
  if (expoToken) headers.Authorization = `Bearer ${expoToken}`;

  let sent = 0;
  const dead: string[] = [];
  for (let i = 0; i < list.length; i += 100) {
    const chunk = list.slice(i, i + 100);
    const res = await fetch(EXPO_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(
        chunk.map((to) => ({
          to,
          title,
          body,
          sound: 'default',
          data: { tur: 'duyuru', id: ann.id, building_id: ann.building_id },
        })),
      ),
    });
    if (!res.ok) continue;
    const out = await res.json();
    (out.data ?? []).forEach((r: { status: string; details?: { error?: string } }, j: number) => {
      if (r.status === 'ok') sent++;
      else if (r.details?.error === 'DeviceNotRegistered') dead.push(chunk[j]);
    });
  }
  if (dead.length) await admin.from('push_tokens').delete().in('token', dead);
  return json({ sent });
});
