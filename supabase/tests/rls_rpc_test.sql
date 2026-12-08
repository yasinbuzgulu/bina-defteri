-- RLS ve RPC testleri.
-- Çalıştırma: Supabase SQL editörü ya da MCP execute_sql ile tüm dosyayı çalıştırın.
-- Blok her zaman sonunda hata fırlatarak geri alınır (veri bırakmaz):
--   'TUM_TESTLER_GECTI'  → başarı
--   başka bir hata        → başarısız test (mesajda hangi kontrol olduğu yazar)

do $test$
declare
  v_m   uuid := gen_random_uuid();  -- A apartmanı yöneticisi
  v_m2  uuid := gen_random_uuid();  -- B apartmanı yöneticisi (başka apartman)
  v_t1  uuid := gen_random_uuid();  -- eski kiracı (daire 1)
  v_t2  uuid := gen_random_uuid();  -- yeni kiracı (daire 1)
  v_o   uuid := gen_random_uuid();  -- ev sahibi (daire 1)
  v_x   uuid := gen_random_uuid();  -- hiçbir yere üye olmayan kullanıcı
  v_a uuid; v_b uuid; v_u1 uuid; v_u2 uuid;
  v_code text; v_res jsonb; v_pay uuid; v_pay2 uuid; v_occ_t1 uuid;
  n int; n2 bigint; v_ok boolean;

  -- kullanıcı değiştirme yardımcıları (iç içe fonksiyon yok; tekrar eden satırlar)
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_m2, v_t1, v_t2, v_o, v_x]) as u;
  update public.profiles set ad = 'Test', soyad = 'Kişi'
  where id in (v_m, v_m2, v_t1, v_t2, v_o, v_x);

  -- === Yönetici A: apartman, daireler, davetler =========================
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  v_a := public.create_building('A Apartmanı', 'Test Sok. 1', 100000, 10, null, null);
  n := public.add_units_bulk(v_a, 1, 3, '');
  if n <> 3 then raise exception 'FAIL add_units_bulk: %', n; end if;
  n := public.add_units_bulk(v_a, 1, 4, '');
  if n <> 1 then raise exception 'FAIL add_units_bulk tekrar ekledi: %', n; end if;
  select id into v_u1 from public.units where building_id = v_a and ad = '1';
  select id into v_u2 from public.units where building_id = v_a and ad = '2';

  v_code := public.create_invite(v_u1, 'Eski', 'Kiracı', 'kiraci', null);
  if v_code !~ '^[A-HJ-NP-Z2-9]{8}$' then raise exception 'FAIL davet kodu biçimi: %', v_code; end if;
  execute 'reset role';

  -- Eski kiracı daveti kabul eder
  perform set_config('request.jwt.claims', json_build_object('sub', v_t1, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_res := public.preview_invite(v_code);
  if v_res ->> 'durum' <> 'gecerli' or v_res ->> 'daire' <> '1' then
    raise exception 'FAIL preview_invite: %', v_res;
  end if;
  v_res := public.accept_invite(v_code);
  v_occ_t1 := (v_res ->> 'occupancy_id')::uuid;
  begin
    perform public.accept_invite(v_code);
    raise exception 'FAIL davet iki kez kullanıldı';
  exception when others then
    if sqlerrm <> 'davet_kullanildi' then raise; end if;
  end;
  execute 'reset role';
  -- testin geçmiş dönemlere oturması için başlangıcı geri al
  update public.occupancies set baslangic = '2026-09-01' where id = v_occ_t1;

  -- Ev sahibi (uygulamasız kaydedilip davetle bağlanır: DV-04)
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_code := public.create_invite(v_u1, null, null, 'kiraci',
              public.add_resident(v_u1, 'Ev', 'Sahibi', 'ev_sahibi', '2020-01-01'));
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_o, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';

  -- Yönetici: Ekim ve Kasım aidatı, ödeme
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  n := public.create_monthly_charges(v_a, '2026-10');
  if n <> 4 then raise exception 'FAIL aylık aidat daire sayısı: %', n; end if;
  begin
    perform public.create_monthly_charges(v_a, '2026-10');
    raise exception 'FAIL aynı dönem iki kez oluşturuldu';
  exception when others then
    if sqlerrm <> 'donem_var' then raise; end if;
  end;
  perform public.create_monthly_charges(v_a, '2026-11');

  -- Kısmi ödeme: 1.500 TL → Ekim kapanır, Kasım'ın yarısı
  v_pay := public.record_payment(v_u1, 150000, 'havale', '2026-11-05', v_occ_t1, null, null);
  select kalan into n2 from public.charge_balances where unit_id = v_u1 and donem = '2026-10';
  if n2 <> 0 then raise exception 'FAIL Ekim kapanmadı: %', n2; end if;
  select kalan into n2 from public.charge_balances where unit_id = v_u1 and donem = '2026-11';
  if n2 <> 50000 then raise exception 'FAIL Kasım kalanı: %', n2; end if;

  -- Fazla ödeme alacak olur, yeni borç gelince ona akar
  v_pay2 := public.record_payment(v_u2, 300000, 'nakit', '2026-11-06', null, 'Komşu', null);
  select alacak into n2 from public.unit_balances where unit_id = v_u2;
  if n2 <> 100000 then raise exception 'FAIL fazla ödeme alacağı: %', n2; end if;

  -- İptal: ödeme silinmez, dağıtım geri alınır
  perform public.cancel_payment(v_pay);
  select kalan into n2 from public.charge_balances where unit_id = v_u1 and donem = '2026-10';
  if n2 <> 100000 then raise exception 'FAIL iptal sonrası Ekim borcu: %', n2; end if;
  select count(*) into n from public.payments where id = v_pay and durum = 'iptal' and iptal_eden = v_m;
  if n <> 1 then raise exception 'FAIL iptal kaydı'; end if;
  v_pay := public.record_payment(v_u1, 150000, 'havale', '2026-11-05', v_occ_t1, null, null);

  -- Taşınma: eski kiracı 30 Kasım'da çıkar
  perform public.move_out(v_occ_t1, '2026-11-30');
  execute 'reset role';

  -- Yeni kiracı Aralık'ta gelir
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_code := public.create_invite(v_u1, 'Yeni', 'Kiracı', 'kiraci', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_t2, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';
  update public.occupancies set baslangic = '2026-12-01' where user_id = v_t2;
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.create_monthly_charges(v_a, '2026-12');
  insert into public.expenses (building_id, tutar, kategori, aciklama, kaydeden)
  values (v_a, 25000, 'temizlik', 'Merdiven', v_m);
  execute 'reset role';

  -- Defter korunur: taşınmadan sonra hiçbir kayıt silinmedi
  select count(*) into n from public.charges where unit_id = v_u1;
  if n <> 3 then raise exception 'FAIL daire 1 borç kaydı sayısı: %', n; end if;

  -- === B apartmanı yöneticisi: A'yı görmemeli ===========================
  perform set_config('request.jwt.claims', json_build_object('sub', v_m2, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_b := public.create_building('B Apartmanı', null, 50000, 5, null, null);
  select count(*) into n from public.buildings where id = v_a;
  if n <> 0 then raise exception 'FAIL başka apartman: bina görünüyor'; end if;
  select count(*) into n from public.units where building_id = v_a;
  if n <> 0 then raise exception 'FAIL başka apartman: daireler görünüyor'; end if;
  select count(*) into n from public.charges where building_id = v_a;
  if n <> 0 then raise exception 'FAIL başka apartman: borçlar görünüyor'; end if;
  select count(*) into n from public.payments where building_id = v_a;
  if n <> 0 then raise exception 'FAIL başka apartman: ödemeler görünüyor'; end if;
  select count(*) into n from public.occupancies where building_id = v_a;
  if n <> 0 then raise exception 'FAIL başka apartman: sakinler görünüyor'; end if;
  select count(*) into n from public.expenses where building_id = v_a;
  if n <> 0 then raise exception 'FAIL başka apartman: giderler görünüyor'; end if;
  select count(*) into n from public.profiles where id in (v_m, v_t1, v_t2, v_o);
  if n <> 0 then raise exception 'FAIL başka apartman: profiller görünüyor'; end if;
  begin
    perform public.create_monthly_charges(v_a, '2027-01');
    raise exception 'FAIL başka apartmana aidat yazdı';
  exception when others then
    if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  begin
    perform public.record_payment(v_u1, 1000, 'nakit', current_date, null, null, null);
    raise exception 'FAIL başka apartmana ödeme yazdı';
  exception when others then
    if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  begin
    perform public.cash_summary(v_a, '2026-12');
    raise exception 'FAIL başka apartman kasa özetini gördü';
  exception when others then
    if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  execute 'reset role';

  -- === Üye olmayan kullanıcı ===========================================
  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.buildings;
  if n <> 0 then raise exception 'FAIL üye olmayan bina görüyor: %', n; end if;
  select count(*) into n from public.unit_balances;
  if n <> 0 then raise exception 'FAIL üye olmayan bakiye görüyor'; end if;
  begin
    perform public.cash_summary(v_a, '2026-12');
    raise exception 'FAIL üye olmayan kasa özetini gördü';
  exception when others then
    if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  execute 'reset role';

  -- === Eski kiracı: taşındıktan sonra apartmanı görmemeli ===============
  perform set_config('request.jwt.claims', json_build_object('sub', v_t1, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.buildings where id = v_a;
  if n <> 0 then raise exception 'FAIL eski kiracı binayı görüyor'; end if;
  select count(*) into n from public.charges where unit_id = v_u1;
  if n <> 0 then raise exception 'FAIL eski kiracı borçları görüyor: %', n; end if;
  select count(*) into n from public.payments where unit_id = v_u1;
  if n <> 0 then raise exception 'FAIL eski kiracı ödemeleri görüyor: %', n; end if;
  begin
    perform public.cash_summary(v_a, '2026-12');
    raise exception 'FAIL eski kiracı kasa özetini gördü';
  exception when others then
    if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  begin
    perform public.submit_payment(v_u1, 1000, current_date, 'havale', null, null);
    raise exception 'FAIL eski kiracı ödeme bildirdi';
  exception when others then
    if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  execute 'reset role';

  -- === Yeni kiracı: yalnız kendi dönemini görmeli ======================
  perform set_config('request.jwt.claims', json_build_object('sub', v_t2, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.charges where unit_id = v_u1;
  if n <> 1 then raise exception 'FAIL yeni kiracı borç sayısı (1 olmalı): %', n; end if;
  select count(*) into n from public.charges where unit_id = v_u1 and donem < '2026-12';
  if n <> 0 then raise exception 'FAIL yeni kiracı eski borçları görüyor'; end if;
  select count(*) into n from public.payments where unit_id = v_u1;
  if n <> 0 then raise exception 'FAIL yeni kiracı eski ödemeleri görüyor: %', n; end if;
  select count(*) into n from public.units where building_id = v_a;
  if n <> 1 then raise exception 'FAIL yeni kiracı diğer daireleri görüyor: %', n; end if;
  select count(*) into n from public.occupancies where unit_id = v_u1;
  if n <> 1 then raise exception 'FAIL yeni kiracı diğer sakinleri görüyor: %', n; end if;
  select count(*) into n from public.invites;
  if n <> 0 then raise exception 'FAIL sakin davetleri görüyor'; end if;
  select count(*) into n from public.audit_log;
  if n <> 0 then raise exception 'FAIL sakin denetim izini görüyor'; end if;
  select count(*) into n from public.expenses where building_id = v_a;
  if n <> 1 then raise exception 'FAIL sakin (kasa açık) gideri görmüyor'; end if;
  if not (public.cash_summary(v_a, to_char(current_date, 'YYYY-MM')) ? 'bakiye') then
    raise exception 'FAIL sakin (kasa açık) kasa özetini göremiyor';
  end if;
  if public.cash_summary(v_a, to_char(current_date, 'YYYY-MM')) ? 'odemeler' then
    raise exception 'FAIL kasa özeti kişi bazlı veri içeriyor';
  end if;
  -- yazma denemeleri
  begin
    insert into public.charges (unit_id, building_id, donem, tip, tutar, son_odeme)
    values (v_u1, v_a, '2026-12', 'ek', 1, current_date);
    raise exception 'FAIL sakin doğrudan borç yazdı';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.payments (unit_id, building_id, tutar, yontem, durum)
    values (v_u1, v_a, 1, 'nakit', 'onaylandi');
    raise exception 'FAIL sakin doğrudan onaylı ödeme yazdı';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_payment(v_u1, 1000, 'nakit', current_date, null, null, null);
    raise exception 'FAIL sakin record_payment çağırdı';
  exception when others then
    if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  begin
    perform public.create_invite(v_u2, 'X', 'Y', 'kiraci', null);
    raise exception 'FAIL sakin davet oluşturdu';
  exception when others then
    if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  begin
    insert into public.expenses (building_id, tutar, kategori, kaydeden) values (v_a, 1, 'diger', v_t2);
    raise exception 'FAIL sakin gider yazdı';
  exception when insufficient_privilege then null;
  end;
  update public.buildings set ad = 'Hack' where id = v_a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL sakin apartman adını değiştirdi'; end if;
  -- "Ödedim" bildirimi: onay bekler, borç kapanmaz
  v_pay2 := public.submit_payment(v_u1, 100000, current_date, 'havale', null, 'Aralık');
  select count(*) into n from public.payments where id = v_pay2 and durum = 'onay_bekliyor';
  if n <> 1 then raise exception 'FAIL sakin kendi bildirimini görmüyor'; end if;
  select kalan into n2 from public.charge_balances where unit_id = v_u1 and donem = '2026-12';
  if n2 <> 100000 then raise exception 'FAIL onaysız ödeme borcu kapattı: %', n2; end if;
  execute 'reset role';

  -- === Ev sahibi: dairesinin tüm dönemlerini görür, başka daireyi görmez ==
  perform set_config('request.jwt.claims', json_build_object('sub', v_o, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.charges where unit_id = v_u1;
  if n <> 3 then raise exception 'FAIL ev sahibi tüm dönemleri görmüyor: %', n; end if;
  select count(*) into n from public.charges where unit_id = v_u2;
  if n <> 0 then raise exception 'FAIL ev sahibi başka daireyi görüyor'; end if;
  select count(*) into n from public.payments where unit_id = v_u1 and durum = 'onaylandi';
  if n <> 1 then raise exception 'FAIL ev sahibi ödemeyi görmüyor: %', n; end if;
  execute 'reset role';

  -- === Yönetici onaylar; kasa ayarı kapatılınca sakin gideri görmez ======
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.approve_payment(v_pay2);
  select kalan into n2 from public.charge_balances where unit_id = v_u1 and donem = '2026-12';
  if n2 <> 50000 then raise exception 'FAIL onay sonrası dağıtım (Kasım kalanı önce kapanmalı): %', n2; end if;
  update public.buildings set sakin_kasa_gorur = false where id = v_a;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_t2, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.expenses where building_id = v_a;
  if n <> 0 then raise exception 'FAIL kasa kapalıyken sakin gideri görüyor'; end if;
  begin
    perform public.cash_summary(v_a, '2026-12');
    raise exception 'FAIL kasa kapalıyken sakin kasa özetini gördü';
  exception when others then
    if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  execute 'reset role';

  -- === Duyurular (DY-01) ===============================================
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.announcements (building_id, yazar, yazar_ad, baslik, hedef_unit_ids, onemli)
  values (v_a, v_m, 'Sahte İsim', 'Daire 2 için', array[v_u2], true);
  select count(*) into n from public.announcements
  where building_id = v_a and yazar_ad = 'Test Kişi' and onemli;
  if n <> 1 then raise exception 'FAIL duyuru yazar adı profilden gelmedi'; end if;
  begin
    insert into public.announcements (building_id, yazar, baslik, hedef_unit_ids)
    values (v_a, v_m, 'Yanlış hedef', array[gen_random_uuid()]);
    raise exception 'FAIL başka apartman dairesine hedefli duyuru yazıldı';
  exception when others then
    if sqlerrm <> 'gecersiz_hedef' then raise; end if;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_t2, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.announcements where building_id = v_a;
  if n <> 0 then raise exception 'FAIL başka daireye hedefli duyuruyu görüyor'; end if;
  begin
    insert into public.announcements (building_id, yazar, baslik) values (v_a, v_t2, 'Yetkisiz');
    raise exception 'FAIL yetkisiz sakin duyuru yazdı';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  update public.memberships set duyuru_yetkisi = true where user_id = v_t2 and building_id = v_a;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t2, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.announcements (building_id, yazar, baslik, onemli) values (v_a, v_t2, 'Asansör', true);
  select count(*) into n from public.announcements where building_id = v_a and yazar = v_t2 and not onemli;
  if n <> 1 then raise exception 'FAIL yetkili sakin duyurusu önemli işaretlendi ya da görünmüyor'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_m2, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.announcements where building_id = v_a;
  if n <> 0 then raise exception 'FAIL başka apartman duyuruları görüyor'; end if;
  begin
    insert into public.announcements (building_id, yazar, baslik) values (v_a, v_m2, 'Sızma');
    raise exception 'FAIL başka apartmana duyuru yazdı';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
