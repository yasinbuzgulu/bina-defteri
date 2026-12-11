-- Yöneticilik devri, yardımcı yönetici ve yeni kiracının eskisinin yerine geçmesi. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_m uuid := gen_random_uuid(); v_y uuid := gen_random_uuid(); v_old uuid := gen_random_uuid();
  v_new uuid := gen_random_uuid(); v_x uuid := gen_random_uuid();
  v_a uuid; v_b uuid; v_u uuid; v_u2 uuid; v_code text; v_occ_old uuid; v_rol text; n int;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_y, v_old, v_new, v_x]) as u;

  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('R Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 2, '');
  select id into v_u from public.units where building_id = v_a order by sira limit 1;
  select id into v_u2 from public.units where building_id = v_a order by sira desc limit 1;
  v_code := public.create_invite(v_u, 'Eski', 'Kiracı', 'kiraci', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_old, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';
  select id into v_occ_old from public.occupancies where user_id = v_old;
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_code := public.create_invite(v_u2, 'Yardımcı', 'Kişi', 'ev_sahibi', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_y, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_b := public.create_building('Başka Apt', null, 100000, 10, null, null);
  execute 'reset role';

  -- Yardımcı yönetici atama: yalnız yönetici yapabilir
  perform set_config('request.jwt.claims', json_build_object('sub', v_y, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.set_member_role(v_a, v_old, 'yardimci');
    raise exception 'FAIL sakin rol verdi';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.set_member_role(v_a, v_y, 'yardimci');
    raise exception 'FAIL başka apartman yöneticisi rol verdi';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.set_member_role(v_a, v_y, 'yardimci');
  begin
    perform public.set_member_role(v_a, v_y, 'yonetici');
    raise exception 'FAIL yöneticilik rol değişikliğiyle verildi';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.set_member_role(v_a, v_m, 'sakin');
    raise exception 'FAIL yönetici kendi rolünü değiştirdi';
  exception when invalid_parameter_value then null;
  end;
  execute 'reset role';
  select rol into v_rol from public.memberships where building_id = v_a and user_id = v_y;
  if v_rol <> 'yardimci' then raise exception 'FAIL yardımcı atanmadı: %', v_rol; end if;

  -- Yardımcı yönetici işlerini yapar ama rol veremez, devredemez
  perform set_config('request.jwt.claims', json_build_object('sub', v_y, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.create_monthly_charges(v_a, '2026-11');
  begin
    perform public.set_member_role(v_a, v_old, 'yardimci');
    raise exception 'FAIL yardımcı rol verdi';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.transfer_management(v_a, v_y);
    raise exception 'FAIL yardımcı yöneticiliği kendine devretti';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  -- Yardımcılıktan alma: dairesi olan sakin olur
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.set_member_role(v_a, v_y, 'sakin');
  execute 'reset role';
  select rol into v_rol from public.memberships where building_id = v_a and user_id = v_y and aktif;
  if v_rol is distinct from 'sakin' then raise exception 'FAIL yardımcılıktan alınan sakin olmadı: %', v_rol; end if;

  -- Devir: başka apartmanın üyesine ya da pasif üyeye devredilemez
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.transfer_management(v_a, v_x);
    raise exception 'FAIL üye olmayana devredildi';
  exception when invalid_parameter_value then null;
  end;
  perform public.transfer_management(v_a, v_y);
  execute 'reset role';
  select rol into v_rol from public.memberships where building_id = v_a and user_id = v_y and aktif;
  if v_rol <> 'yonetici' then raise exception 'FAIL devralan yönetici olmadı: %', v_rol; end if;
  select rol into v_rol from public.memberships where building_id = v_a and user_id = v_m and aktif;
  if v_rol is distinct from 'yardimci' then raise exception 'FAIL eski yönetici yardımcı olmadı: %', v_rol; end if;

  -- Eski yönetici artık rol veremez; yeni yönetici onu çıkarabilir (dairesi yok → apartmandan ayrılır)
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.set_member_role(v_a, v_y, 'sakin');
    raise exception 'FAIL eski yönetici devirden sonra rol değiştirdi';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_y, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.set_member_role(v_a, v_m, 'sakin');
  execute 'reset role';
  if exists (select 1 from public.memberships where building_id = v_a and user_id = v_m and aktif) then
    raise exception 'FAIL dairesi olmayan eski yönetici apartmanda kaldı';
  end if;

  -- Yeni kiracı: davet eskisinin yerine; başka dairenin sakini yerine davet olmaz
  perform set_config('request.jwt.claims', json_build_object('sub', v_y, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.create_invite(v_u2, 'Yanlış', 'Daire', 'kiraci', null, v_occ_old);
    raise exception 'FAIL başka dairenin sakini yerine davet oluşturuldu';
  exception when no_data_found then null;
  end;
  v_code := public.create_invite(v_u, 'Yeni', 'Kiracı', 'kiraci', null, v_occ_old);
  execute 'reset role';
  if exists (select 1 from public.occupancies where id = v_occ_old and bitis is not null) then
    raise exception 'FAIL eski kiracı davet kabul edilmeden çıkarıldı';
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_new, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';
  if not exists (select 1 from public.occupancies where id = v_occ_old and bitis = current_date) then
    raise exception 'FAIL yeni kiracı katılınca eski kiracının oturumu kapanmadı';
  end if;
  if exists (select 1 from public.memberships where building_id = v_a and user_id = v_old and aktif) then
    raise exception 'FAIL eski kiracı apartmana erişmeye devam ediyor';
  end if;

  -- Eski kiracı apartmanı, daireyi ve borçları görmemeli
  perform set_config('request.jwt.claims', json_build_object('sub', v_old, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.buildings where id = v_a;
  if n <> 0 then raise exception 'FAIL eski kiracı apartmanı görüyor'; end if;
  select count(*) into n from public.units where id = v_u;
  if n <> 0 then raise exception 'FAIL eski kiracı daireyi görüyor'; end if;
  select count(*) into n from public.charges where unit_id = v_u;
  if n <> 0 then raise exception 'FAIL eski kiracı borçları görüyor'; end if;
  execute 'reset role';

  -- Yeni kiracı daireyi görür ama kendinden önceki dönemin borçlarını görmez
  perform set_config('request.jwt.claims', json_build_object('sub', v_new, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.units where id = v_u;
  if n <> 1 then raise exception 'FAIL yeni kiracı daireyi görmüyor'; end if;
  select count(*) into n from public.charges where unit_id = v_u;
  if n <> 0 then raise exception 'FAIL yeni kiracı eski kiracının borçlarını görüyor: %', n; end if;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
