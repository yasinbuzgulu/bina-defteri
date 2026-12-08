-- RP-02: Aylık rapor.
-- Her ayın 1'inde 09:20 (İstanbul) önceki ayın özeti, aylık raporu açık apartmanların yöneticilerine:
--   * push: "Kasım 2026 raporu hazır" (dokununca Kasa > Aylık rapor açılır, PDF oradan paylaşılır)
--   * e-posta: yalnız Vault'ta 'resend_api_key' ve 'rapor_eposta_from' sırları varsa (Resend API).
-- E-postada kişi adı yoktur (paylaşım raporuyla aynı içerik; QUESTIONS #15).
-- Anahtar repoda değil Vault'ta tutulur; yoksa e-posta adımı sessizce atlanır.

alter table public.buildings add column aylik_rapor_acik boolean not null default true;

create table public.report_log (
  building_id uuid not null references public.buildings (id) on delete cascade,
  donem text not null check (donem ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  eposta_sayisi int not null default 0,
  push_sayisi int not null default 0,
  created_at timestamptz not null default now(),
  primary key (building_id, donem)
);
alter table public.report_log enable row level security;  -- politika yok: yalnız sunucu

-- Yetki denetimi olmadan özet (yalnız sunucu içi kullanım).
create or replace function private.cash_summary_raw(p_building uuid, p_donem text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_start date := to_date(p_donem || '-01', 'YYYY-MM-DD');
  v_end date := (to_date(p_donem || '-01', 'YYYY-MM-DD') + interval '1 month')::date;
begin
  return jsonb_build_object(
    'donem', p_donem,
    'gelir', coalesce((select sum(tutar) from public.payments
                        where building_id = p_building and durum = 'onaylandi'
                          and tarih >= v_start and tarih < v_end), 0),
    'gider', coalesce((select sum(tutar) from public.expenses
                        where building_id = p_building and iptal_at is null
                          and tarih >= v_start and tarih < v_end), 0),
    'bakiye', coalesce((select sum(tutar) from public.payments
                         where building_id = p_building and durum = 'onaylandi' and tarih < v_end), 0)
            - coalesce((select sum(tutar) from public.expenses
                         where building_id = p_building and iptal_at is null and tarih < v_end), 0),
    'kategoriler', coalesce((
      select jsonb_agg(jsonb_build_object('kategori', kategori, 'tutar', t) order by t desc)
      from (select kategori, sum(tutar) t from public.expenses
            where building_id = p_building and iptal_at is null and tarih >= v_start and tarih < v_end
            group by kategori) k), '[]'::jsonb),
    'aidat_beklenen', coalesce((select sum(tutar) from public.charges
                                 where building_id = p_building and donem = p_donem
                                   and tip = 'aidat' and iptal_at is null), 0)
  );
end;
$$;
revoke all on function private.cash_summary_raw(uuid, text) from public, anon, authenticated;

-- Kullanıcıya açık özet artık iç fonksiyonu kullanır (davranış aynı).
create or replace function public.cash_summary(p_building uuid, p_donem text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  if not (
    private.is_manager(p_building)
    or (private.is_member(p_building)
        and exists (select 1 from public.buildings b where b.id = p_building and b.sakin_kasa_gorur))
  ) then
    raise exception 'yetki_yok' using errcode = '42501';
  end if;
  if p_donem !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then raise exception 'gecersiz_donem' using errcode = '22023'; end if;
  return private.cash_summary_raw(p_building, p_donem);
end;
$$;

create or replace function private.html_escape(p text)
returns text language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(coalesce(p, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;');
$$;
revoke all on function private.html_escape(text) from public, anon, authenticated;

create or replace function private.period_name(p_donem text)
returns text language sql immutable set search_path = '' as $$
  select (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])
           [substr(p_donem, 6, 2)::int] || ' ' || substr(p_donem, 1, 4);
$$;
revoke all on function private.period_name(text) from public, anon, authenticated;

create or replace function private.category_name(p text)
returns text language sql immutable set search_path = '' as $$
  select case p when 'temizlik' then 'Temizlik' when 'elektrik' then 'Elektrik' when 'su' then 'Su'
                when 'asansor' then 'Asansör' when 'bahce' then 'Bahçe' when 'tamirat' then 'Tamirat'
                else 'Diğer' end;
$$;
revoke all on function private.category_name(text) from public, anon, authenticated;

-- E-posta gövdesi (kişi adı içermez).
create or replace function private.monthly_report_html(p_building uuid, p_donem text)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  s jsonb := private.cash_summary_raw(p_building, p_donem);
  v_ad text := (select ad from public.buildings where id = p_building);
  v_units int; v_paid int; v_cats text := ''; r record;
begin
  select count(*), count(*) filter (where c.kalan <= 0) into v_units, v_paid
  from public.charge_balances c
  where c.building_id = p_building and c.donem = p_donem and c.tip = 'aidat' and c.iptal_at is null;
  for r in select * from jsonb_to_recordset(s -> 'kategoriler') as x(kategori text, tutar bigint) loop
    v_cats := v_cats || '<tr><td style="padding:6px 0;color:#4A5568">' || private.category_name(r.kategori)
           || '</td><td style="padding:6px 0;text-align:right">' || private.format_tl(r.tutar) || '</td></tr>';
  end loop;
  return '<!doctype html><html lang="tr"><body style="margin:0;background:#FAF8F4;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1A202C">'
    || '<div style="max-width:520px;margin:0 auto;padding:24px">'
    || '<p style="margin:0 0 4px;color:#718096;font-size:13px">' || private.html_escape(v_ad) || '</p>'
    || '<h1 style="margin:0 0 20px;font-size:22px;color:#1F3A5F">' || private.period_name(p_donem) || ' raporu</h1>'
    || '<div style="background:#1F3A5F;color:#fff;border-radius:14px;padding:20px;margin-bottom:16px">'
    || '<div style="font-size:12px;opacity:.75;letter-spacing:.5px">KASA BAKİYESİ</div>'
    || '<div style="font-size:28px;font-weight:700;margin-top:4px">' || private.format_tl((s ->> 'bakiye')::bigint) || '</div>'
    || '<div style="margin-top:12px;font-size:14px">Gelir ' || private.format_tl((s ->> 'gelir')::bigint)
    || ' · Gider ' || private.format_tl((s ->> 'gider')::bigint) || '</div></div>'
    || '<div style="background:#fff;border:1px solid #E8E4DC;border-radius:14px;padding:16px 20px;margin-bottom:16px">'
    || '<div style="font-weight:600;margin-bottom:6px">Aidat</div>'
    || case when v_units > 0 then '<div>' || v_paid || '/' || v_units || ' daire ödedi</div>'
            else '<div style="color:#718096">Bu ay aidat yazılmamış.</div>' end
    || '</div>'
    || '<div style="background:#fff;border:1px solid #E8E4DC;border-radius:14px;padding:16px 20px;margin-bottom:16px">'
    || '<div style="font-weight:600;margin-bottom:6px">Giderler</div>'
    || case when v_cats = '' then '<div style="color:#718096">Bu ay gider yok.</div>'
            else '<table style="width:100%;border-collapse:collapse;font-size:14px">' || v_cats || '</table>' end
    || '</div>'
    || '<p style="font-size:13px;color:#4A5568;line-height:1.5">PDF raporu uygulamada Kasa &gt; Aylık rapor ekranından oluşturup apartman grubunda paylaşabilirsiniz. '
    || 'Bu e-postayı Ayarlar &gt; Aylık rapor seçeneğinden kapatabilirsiniz.</p>'
    || '<p style="font-size:12px;color:#A0AEC0">Bina Defteri</p></div></body></html>';
end;
$$;
revoke all on function private.monthly_report_html(uuid, text) from public, anon, authenticated;

-- p_building: yalnız testler için tek apartmanla sınırlar. p_now: test için zaman.
create or replace function private.run_monthly_reports(p_building uuid default null, p_now timestamptz default now())
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_local date := (p_now at time zone 'Europe/Istanbul')::date;
  v_donem text := to_char((date_trunc('month', v_local) - interval '1 month')::date, 'YYYY-MM');
  v_key text := (select decrypted_secret from vault.decrypted_secrets where name = 'resend_api_key' limit 1);
  v_from text := (select decrypted_secret from vault.decrypted_secrets where name = 'rapor_eposta_from' limit 1);
  v_msgs jsonb; v_html text; v_subject text; v_s jsonb;
  v_count int := 0; v_push int; v_mail int;
  b record; r record;
begin
  for b in
    select id, ad from public.buildings
    where aylik_rapor_acik and not is_demo
      and (p_building is null or id = p_building)
      and not exists (select 1 from public.report_log l where l.building_id = buildings.id and l.donem = v_donem)
  loop
    v_s := private.cash_summary_raw(b.id, v_donem);
    v_msgs := '[]'::jsonb; v_push := 0; v_mail := 0;
    for r in
      select t.token from public.memberships m
      join public.push_tokens t on t.user_id = m.user_id
      where m.building_id = b.id and m.aktif and m.rol = 'yonetici'
    loop
      v_msgs := v_msgs || jsonb_build_object(
        'to', r.token,
        'title', b.ad || ': ' || private.period_name(v_donem) || ' raporu hazır',
        'body', 'Gelir ' || private.format_tl((v_s ->> 'gelir')::bigint) || ', gider '
                || private.format_tl((v_s ->> 'gider')::bigint) || '. PDF''i paylaşmak için dokunun.',
        'sound', 'default',
        'data', jsonb_build_object('tur', 'rapor', 'building_id', b.id, 'donem', v_donem));
      v_push := v_push + 1;
    end loop;
    if v_push > 0 then
      perform net.http_post('https://exp.host/--/api/v2/push/send', v_msgs,
                            headers => '{"Content-Type":"application/json"}'::jsonb);
    end if;

    if v_key is not null and v_from is not null then
      v_html := private.monthly_report_html(b.id, v_donem);
      v_subject := b.ad || ' · ' || private.period_name(v_donem) || ' raporu';
      for r in
        select u.email from public.memberships m
        join auth.users u on u.id = m.user_id
        where m.building_id = b.id and m.aktif and m.rol = 'yonetici'
          and u.email is not null and u.email not like '%@test.local'
      loop
        perform net.http_post(
          'https://api.resend.com/emails',
          jsonb_build_object('from', v_from, 'to', jsonb_build_array(r.email),
                             'subject', v_subject, 'html', v_html),
          headers => jsonb_build_object('Content-Type', 'application/json',
                                        'Authorization', 'Bearer ' || v_key));
        v_mail := v_mail + 1;
      end loop;
    end if;

    insert into public.report_log (building_id, donem, eposta_sayisi, push_sayisi)
    values (b.id, v_donem, v_mail, v_push);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function private.run_monthly_reports(uuid, timestamptz) from public, anon, authenticated;

-- 06:20 UTC = 09:20 İstanbul, her ayın 1'i
select cron.schedule('bina-defteri-aylik-rapor', '20 6 1 * *', $$select private.run_monthly_reports()$$);
