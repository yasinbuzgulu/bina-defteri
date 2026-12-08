-- DK-01/DK-02 testleri: dekont yolu doğrulaması, ay seçimi, dekont değiştirme yetkisi. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_m uuid := gen_random_uuid(); v_s uuid := gen_random_uuid(); v_s2 uuid := gen_random_uuid();
  v_a uuid; v_u1 uuid; v_u2 uuid; v_code text; v_pay uuid; v_pay2 uuid; v_d text[];
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_s, v_s2]) as u;
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('T Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 2, '');
  select id into v_u1 from public.units where building_id = v_a and ad = '1';
  select id into v_u2 from public.units where building_id = v_a and ad = '2';
  v_code := public.create_invite(v_u1, 'S', 'S', 'kiraci', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_code := public.create_invite(v_u2, 'K', 'K', 'kiraci', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_s2, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';

  -- Sakin 1: ay seçimiyle bildirir (tekrar ve sıra düzelir)
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_pay := public.submit_payment(v_u1, 200000, current_date, 'havale',
    v_a::text || '/' || v_u1::text || '/1.pdf', null, array['2026-12', '2026-11', '2026-12']);
  select ilgili_donemler into v_d from public.payments where id = v_pay;
  if v_d is distinct from array['2026-11', '2026-12'] then raise exception 'FAIL dönemler: %', v_d; end if;
  -- Başka dairenin klasörü dekont olarak verilemez
  begin
    perform public.submit_payment(v_u1, 1000, current_date, 'havale', v_a::text || '/' || v_u2::text || '/x.jpg');
    raise exception 'FAIL başka daire klasörü kabul edildi';
  exception when others then if sqlerrm <> 'gecersiz_dekont' then raise; end if;
  end;
  begin
    perform public.submit_payment(v_u1, 1000, current_date, 'havale', v_a::text || '/' || v_u1::text || '/../x.jpg');
    raise exception 'FAIL .. kabul edildi';
  exception when others then if sqlerrm <> 'gecersiz_dekont' then raise; end if;
  end;
  begin
    perform public.submit_payment(v_u1, 1000, current_date, 'havale', null, null, array['2026-13']);
    raise exception 'FAIL geçersiz dönem kabul edildi';
  exception when others then if sqlerrm <> 'gecersiz_donem' then raise; end if;
  end;
  -- Kendi bildiriminin dekontunu değiştirebilir
  perform public.update_payment_receipt(v_pay, v_a::text || '/' || v_u1::text || '/2.jpg');
  if (select dekont_url from public.payments where id = v_pay) not like '%/2.jpg' then
    raise exception 'FAIL dekont değişmedi';
  end if;
  execute 'reset role';

  -- Başka sakin değiştiremez
  perform set_config('request.jwt.claims', json_build_object('sub', v_s2, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.update_payment_receipt(v_pay, v_a::text || '/' || v_u1::text || '/3.jpg');
    raise exception 'FAIL başka sakin dekontu değiştirdi';
  exception when others then if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  -- Doğrudan tablo güncellemesi de olmaz
  begin
    update public.payments set dekont_url = 'x' where id = v_pay;
    raise exception 'FAIL tablo doğrudan güncellendi';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  -- Yönetici onaylayınca artık değiştirilemez
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.approve_payment(v_pay);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.update_payment_receipt(v_pay, v_a::text || '/' || v_u1::text || '/4.jpg');
    raise exception 'FAIL onaylanmış dekont değişti';
  exception when others then if sqlerrm <> 'durum_uygun_degil' then raise; end if;
  end;
  -- Eski parametre listesiyle (ay seçimsiz) çağrı hâlâ çalışır
  v_pay2 := public.submit_payment(v_u1, 5000, current_date, 'nakit', null, 'not');
  if v_pay2 is null then raise exception 'FAIL eski çağrı'; end if;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end
$test$;
