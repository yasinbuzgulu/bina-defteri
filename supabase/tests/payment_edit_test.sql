-- Yanlış kaydedilen/onaylanan ödemenin yönetici tarafından düzeltilmesi ve onayın geri alınması. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_m uuid := gen_random_uuid(); v_s uuid := gen_random_uuid(); v_x uuid := gen_random_uuid();
  v_a uuid; v_b uuid; v_u uuid; v_code text; v_pay uuid; v_sub uuid; n bigint; v_durum text;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_s, v_x]) as u;

  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('E Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 1, '');
  select id into v_u from public.units where building_id = v_a;
  perform public.create_monthly_charges(v_a, '2026-11');
  v_code := public.create_invite(v_u, 'S', 'S', 'kiraci', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_b := public.create_building('Başka Apt', null, 100000, 10, null, null);
  execute 'reset role';

  -- Yönetici yanlış tutar girer, sonra düzeltir
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_pay := public.record_payment(v_u, 1000000, 'nakit', current_date, null, 'S S', null);
  perform public.update_payment(v_pay, 60000, current_date - 1, 'havale', 'düzeltildi');
  execute 'reset role';
  select tutar into n from public.payments where id = v_pay;
  if n <> 60000 then raise exception 'FAIL tutar düzelmedi: %', n; end if;
  select coalesce(sum(tutar), 0) into n from public.payment_allocations where payment_id = v_pay;
  if n <> 60000 then raise exception 'FAIL borç dağıtımı yeni tutara göre yapılmadı: %', n; end if;
  if not exists (select 1 from public.audit_log where kayit_id = v_pay::text and ne = 'update'
                 and (onceki ->> 'tutar')::bigint = 1000000) then
    raise exception 'FAIL düzeltme denetim izine eski tutarla yazılmadı';
  end if;

  -- Sakin ve başka apartman yöneticisi düzeltemez
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.update_payment(v_pay, 1, current_date, 'nakit', null);
    raise exception 'FAIL sakin ödemeyi düzeltti';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.update_payment(v_pay, 1, current_date, 'nakit', null);
    raise exception 'FAIL başka apartman yöneticisi ödemeyi düzeltti';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  -- Geçersiz tutar ve iptal edilmiş ödeme düzeltilemez
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.update_payment(v_pay, 0, current_date, 'nakit', null);
    raise exception 'FAIL sıfır tutar kabul edildi';
  exception when invalid_parameter_value then null;
  end;
  -- Yöneticinin kendi kaydettiği ödemede "onayı geri al" yoktur
  begin
    perform public.revert_payment_approval(v_pay);
    raise exception 'FAIL elle kaydedilen ödemenin onayı geri alındı';
  exception when raise_exception then if sqlerrm <> 'durum_uygun_degil' then raise; end if;
  end;
  execute 'reset role';

  -- Sakin bildirir, yönetici yanlışlıkla onaylar, sonra geri alır ve reddeder
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_sub := public.submit_payment(v_u, 40000, current_date, 'havale', null, null, null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.approve_payment(v_sub);
  perform public.revert_payment_approval(v_sub);
  execute 'reset role';
  select durum::text into v_durum from public.payments where id = v_sub;
  if v_durum <> 'onay_bekliyor' then raise exception 'FAIL onay geri alınmadı: %', v_durum; end if;
  if exists (select 1 from public.payment_allocations where payment_id = v_sub) then
    raise exception 'FAIL geri alınan ödeme borçtan düşmeye devam ediyor';
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.reject_payment(v_sub, 'Hesapta yok');
  perform public.cancel_payment(v_pay);
  begin
    perform public.update_payment(v_pay, 5000, current_date, 'nakit', null);
    raise exception 'FAIL iptal edilmiş ödeme düzeltildi';
  exception when raise_exception then if sqlerrm <> 'durum_uygun_degil' then raise; end if;
  end;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
