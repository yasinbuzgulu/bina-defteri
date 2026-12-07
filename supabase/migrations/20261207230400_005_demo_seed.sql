-- 005: GR-03 demo hesap + demo apartman.
-- Demo e-posta: demo@binadefteri.app · kod: 246810 (Apple incelemesi için; gizli değildir).
-- private.reset_demo() demo apartmanını silip baştan kurar; tekrar çağrılabilir.

create or replace function private.reset_demo()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_demo uuid;
  v_b uuid;
  v_today date := current_date;
  v_cur text := to_char(current_date, 'YYYY-MM');
  v_units uuid[] := '{}';
  v_u uuid;
  v_occ uuid;
  v_names text[][] := array[
    ['Ayşe', 'Yılmaz', 'ev_sahibi'], ['Mehmet', 'Kaya', 'kiraci'], ['Zeynep', 'Demir', 'ev_sahibi'],
    ['Ali', 'Çelik', 'kiraci'], ['Elif', 'Şahin', 'kiraci'], ['Mustafa', 'Öztürk', 'ev_sahibi'],
    ['Fatma', 'Arslan', 'ev_sahibi'], ['Emre', 'Doğan', 'kiraci'], ['', '', ''],
    ['Hülya', 'Kılıç', 'ev_sahibi'], ['Burak', 'Aydın', 'kiraci'], ['Selin', 'Koç', 'ev_sahibi']
  ];
  i int;
  m int;
  v_p text;
  v_due date;
begin
  -- Demo kullanıcı (şifre = sabit kod)
  select id into v_demo from auth.users where email = 'demo@binadefteri.app';
  if v_demo is null then
    v_demo := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', v_demo, 'authenticated', 'authenticated',
            'demo@binadefteri.app', extensions.crypt('246810', extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider,
                                 last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_demo, v_demo::text,
            jsonb_build_object('sub', v_demo::text, 'email', 'demo@binadefteri.app',
                               'email_verified', true),
            'email', now(), now(), now());
  end if;
  update public.profiles set ad = 'Deniz', soyad = 'Yönetici', telefon = '05550000000',
         kvkk_onay_at = coalesce(kvkk_onay_at, now())
  where id = v_demo;

  -- Eski demo apartmanını kaldır (yalnız is_demo olanlar)
  delete from public.buildings where is_demo and olusturan = v_demo;

  insert into public.buildings (ad, adres, varsayilan_aidat, son_odeme_gunu, iban, iban_alici,
                                is_demo, olusturan)
  values ('Lale Apartmanı', 'Çiçek Sokak No: 12, Kadıköy / İstanbul', 150000, 10,
          'TR330006100519786457841326', 'Lale Apartmanı Yönetimi', true, v_demo)
  returning id into v_b;
  insert into public.memberships (building_id, user_id, rol) values (v_b, v_demo, 'yonetici');

  for i in 1..12 loop
    insert into public.units (building_id, ad, kat, aidat_tutari, sira)
    values (v_b, i::text,
            case when i <= 2 then 'Zemin' else ((i - 1) / 2)::text || '. kat' end,
            case when i = 12 then 200000 else null end, i)
    returning id into v_u;
    v_units := v_units || v_u;
  end loop;

  -- Sakinler: 3 ay önce başlayan oturumlar; daire 9 boş
  for i in 1..12 loop
    continue when v_names[i][1] = '';
    insert into public.occupancies (unit_id, building_id, ad, soyad, tip, baslangic)
    values (v_units[i], v_b, v_names[i][1], v_names[i][2], v_names[i][3]::public.occupancy_type,
            case when i = 5 then (date_trunc('month', v_today) - interval '1 month')::date
                 else (date_trunc('month', v_today) - interval '2 years')::date end);
  end loop;
  -- Taşınma örneği: daire 5'in eski kiracısı geçen ay başında çıktı
  insert into public.occupancies (unit_id, building_id, ad, soyad, tip, baslangic, bitis)
  values (v_units[5], v_b, 'Kerem', 'Yalçın', 'kiraci',
          (date_trunc('month', v_today) - interval '1 year')::date,
          (date_trunc('month', v_today) - interval '1 month' - interval '1 day')::date);
  -- Yöneticinin kendisi 1 numarada ev sahibi olarak oturuyor
  update public.occupancies set user_id = v_demo, ad = 'Deniz', soyad = 'Yönetici'
  where unit_id = v_units[1] and bitis is null;

  -- Son 3 ay + bu ay aidat
  for m in reverse 3..0 loop
    v_p := to_char(v_today - make_interval(months => m), 'YYYY-MM');
    v_due := make_date(split_part(v_p, '-', 1)::int, split_part(v_p, '-', 2)::int, 10);
    insert into public.charge_runs (building_id, donem, olusturan) values (v_b, v_p, v_demo);
    insert into public.charges (unit_id, building_id, donem, tip, tutar, son_odeme, olusturan)
    select u.id, v_b, v_p, 'aidat', coalesce(u.aidat_tutari, 150000), v_due, v_demo
    from public.units u where u.building_id = v_b;
  end loop;
  -- Ek borç: asansör revizyonu, geçen ay, eşit
  insert into public.charges (unit_id, building_id, donem, tip, tutar, aciklama, son_odeme, olusturan)
  select u.id, v_b, to_char(v_today - interval '1 month', 'YYYY-MM'), 'ek', 75000,
         'Asansör revizyonu', (date_trunc('month', v_today) - interval '1 month' + interval '19 days')::date, v_demo
  from public.units u where u.building_id = v_b;

  -- Ödemeler: geçmiş aylar çoğunlukla ödenmiş; 4, 8, 11 borçlu; 9 boş daire hiç ödememiş
  for m in reverse 3..1 loop
    for i in 1..12 loop
      continue when i in (9, 11) or (i = 4 and m = 1) or (i = 8 and m <= 2);
      select id into v_occ from public.occupancies
      where unit_id = v_units[i] and baslangic <= (v_today - make_interval(months => m))
        and (bitis is null or bitis >= (v_today - make_interval(months => m))::date)
      order by baslangic desc limit 1;
      insert into public.payments (unit_id, building_id, tutar, yontem, tarih, odeyen_occupancy_id,
                                   kaydeden, durum, karar_veren, karar_at)
      values (v_units[i], v_b,
              case when i = 12 then 200000 else 150000 end + case when m = 1 then 75000 else 0 end,
              case when i % 3 = 0 then 'nakit' else 'havale' end::public.payment_method,
              (date_trunc('month', v_today - make_interval(months => m)) + make_interval(days => 2 + i % 7))::date,
              v_occ, v_demo, 'onaylandi', v_demo, now());
    end loop;
  end loop;
  -- Daire 11: kısmi ödeme
  insert into public.payments (unit_id, building_id, tutar, yontem, tarih, kaydeden, durum, karar_veren, karar_at,
                               odeyen_occupancy_id)
  select v_units[11], v_b, 200000, 'havale', (v_today - interval '40 days')::date, v_demo, 'onaylandi', v_demo, now(), o.id
  from public.occupancies o where o.unit_id = v_units[11] and o.bitis is null;
  -- Bu ay ödeyenler
  for i in 1..12 loop
    continue when i not in (1, 2, 3, 6, 7, 10, 12);
    insert into public.payments (unit_id, building_id, tutar, yontem, tarih, kaydeden, durum, karar_veren, karar_at,
                                 odeyen_occupancy_id)
    select v_units[i], v_b, case when i = 12 then 200000 else 150000 end, 'havale',
           least(v_today, (date_trunc('month', v_today) + make_interval(days => i % 5))::date),
           v_demo, 'onaylandi', v_demo, now(), o.id
    from public.occupancies o where o.unit_id = v_units[i] and o.bitis is null;
  end loop;
  -- Onay bekleyen "Ödedim" bildirimleri
  insert into public.payments (unit_id, building_id, tutar, yontem, tarih, kaydeden, durum, not_metni, odeyen_occupancy_id)
  select v_units[5], v_b, 150000, 'havale', v_today - 1, null, 'onay_bekliyor', 'Aralık aidatı, EFT ile', o.id
  from public.occupancies o where o.unit_id = v_units[5] and o.bitis is null;
  insert into public.payments (unit_id, building_id, tutar, yontem, tarih, kaydeden, durum, not_metni, odeyen_occupancy_id)
  select v_units[4], v_b, 225000, 'havale', v_today, null, 'onay_bekliyor', 'Geçen ayın borcu + asansör', o.id
  from public.occupancies o where o.unit_id = v_units[4] and o.bitis is null;

  for i in 1..12 loop
    perform private.reallocate_unit(v_units[i]);
  end loop;

  -- Giderler
  for m in reverse 3..0 loop
    insert into public.expenses (building_id, tutar, kategori, tarih, aciklama, kaydeden) values
      (v_b, 400000, 'temizlik', (date_trunc('month', v_today - make_interval(months => m)) + interval '4 days')::date,
       'Merdiven temizliği (aylık)', v_demo),
      (v_b, 182550, 'elektrik', least(v_today, (date_trunc('month', v_today - make_interval(months => m)) + interval '14 days')::date),
       'Ortak alan elektriği', v_demo),
      (v_b, 64075, 'su', least(v_today, (date_trunc('month', v_today - make_interval(months => m)) + interval '16 days')::date),
       'Bahçe sulama ve ortak su', v_demo);
  end loop;
  insert into public.expenses (building_id, tutar, kategori, tarih, aciklama, kaydeden) values
    (v_b, 900000, 'asansor', (v_today - interval '25 days')::date, 'Asansör yıllık revizyon', v_demo),
    (v_b, 125000, 'tamirat', (v_today - interval '60 days')::date, 'Bina giriş kapısı menteşe değişimi', v_demo),
    (v_b, 85000, 'bahce', (v_today - interval '75 days')::date, 'Bahçe bakımı', v_demo);

  -- Duyurular
  insert into public.announcements (building_id, yazar, yazar_ad, baslik, metin, onemli, created_at) values
    (v_b, v_demo, 'Deniz Yönetici', 'Asansör revizyonu tamamlandı',
     'Merhaba komşular, asansörün yıllık revizyonu tamamlandı. Faturası Kasa bölümünde görülebilir. Pay başına 750 TL ek borç olarak yansıtıldı.',
     false, now() - interval '20 days'),
    (v_b, v_demo, 'Deniz Yönetici', 'Su kesintisi: Perşembe 10.00–14.00',
     'İSKİ duyurusuna göre Perşembe günü 10.00–14.00 arası sularımız kesik olacak. Lütfen önceden su biriktirin.',
     true, now() - interval '2 days'),
    (v_b, v_demo, 'Deniz Yönetici', 'Yılbaşı öncesi toplantı',
     'Yıllık apartman toplantımızı 20 Aralık Cumartesi saat 19.00''da zemin kattaki lobide yapacağız. Gündem: kış bakımı ve yeni yıl bütçesi.',
     false, now() - interval '5 hours');
end;
$$;

revoke all on function private.reset_demo() from public, anon, authenticated;

select private.reset_demo();
