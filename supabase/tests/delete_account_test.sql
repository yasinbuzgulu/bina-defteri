-- GR-02 testleri: hesap silme. Başarı: 'TUM_TESTLER_GECTI' (blok geri alınır).
-- Kapsam: devretmemiş yönetici silemez; sakin silinince adı defterde "Silinmiş kullanıcı" olur,
-- ödeme kayıtları korunur, profil/üyelik gider; tek üyeli yönetici silebilir; demo silinemez.
do $test$
declare
  v_m uuid := gen_random_uuid(); v_s uuid := gen_random_uuid(); v_y uuid := gen_random_uuid();
  v_demo uuid; v_a uuid; v_u uuid; v_code text; v_occ uuid; v_pay uuid; n int;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_s, v_y]) as u;

  -- Yönetici apartman kurar, sakini davet eder
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('T Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 1, '');
  select id into v_u from public.units where building_id = v_a;
  v_code := public.create_invite(v_u, 'Ayşe', 'Kaya', 'kiraci', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_occ := (public.accept_invite(v_code) ->> 'occupancy_id')::uuid;
  execute 'reset role';

  -- Yönetici sakin adına ödeme kaydeder
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_pay := public.record_payment(v_u, 50000, 'nakit', current_date, v_occ, null, null);
  -- Başka aktif üye varken yönetici silemez
  begin
    perform public.delete_my_account();
    raise exception 'FAIL yönetici devretmeden silindi';
  exception when others then if sqlerrm <> 'yonetici_devretmeli' then raise; end if;
  end;
  execute 'reset role';

  -- Sakin hesabını siler
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.delete_my_account();
  execute 'reset role';
  select count(*) into n from auth.users where id = v_s;
  if n <> 0 then raise exception 'FAIL auth kullanıcısı silinmedi'; end if;
  select count(*) into n from public.profiles where id = v_s;
  if n <> 0 then raise exception 'FAIL profil silinmedi'; end if;
  select count(*) into n from public.memberships where user_id = v_s;
  if n <> 0 then raise exception 'FAIL üyelik kaldı'; end if;
  select count(*) into n from public.occupancies where id = v_occ and ad = 'Silinmiş kullanıcı' and soyad = '';
  if n <> 1 then raise exception 'FAIL oturum kaydı anonimleşmedi ya da silindi'; end if;
  select count(*) into n from public.payments where id = v_pay and odeyen_ad = 'Silinmiş kullanıcı';
  if n <> 1 then raise exception 'FAIL ödeme kaydı korunmadı/anonimleşmedi'; end if;
  select count(*) into n from public.audit_log
   where (onceki::text like '%Ayşe%' or sonraki::text like '%Ayşe%') and building_id = v_a;
  if n <> 0 then raise exception 'FAIL denetim izinde eski ad kaldı'; end if;

  -- Artık tek üyeli: yönetici silebilir
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.delete_my_account();
  execute 'reset role';
  select count(*) into n from auth.users where id = v_m;
  if n <> 0 then raise exception 'FAIL tek üyeli yönetici silinemedi'; end if;

  -- Demo hesap silinemez
  select id into v_demo from auth.users where email = 'demo@binadefteri.app';
  perform set_config('request.jwt.claims', json_build_object('sub', v_demo, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.delete_my_account();
    raise exception 'FAIL demo hesap silindi';
  exception when others then if sqlerrm <> 'demo_hesap' then raise; end if;
  end;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end
$test$;
