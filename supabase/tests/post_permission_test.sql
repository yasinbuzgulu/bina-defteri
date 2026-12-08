-- DY-04 testleri: duyuru yetkisi yalnız yönetimden, yalnız sakin üyeye. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_m uuid := gen_random_uuid(); v_s uuid := gen_random_uuid(); v_x uuid := gen_random_uuid();
  v_a uuid; v_u uuid; v_code text; n int;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_s, v_x]) as u;
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('T Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 1, '');
  select id into v_u from public.units where building_id = v_a;
  v_code := public.create_invite(v_u, 'S', 'S', 'kiraci', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  begin
    perform public.set_post_permission(v_a, v_s, true);
    raise exception 'FAIL sakin kendine duyuru yetkisi verdi';
  exception when others then if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  begin
    update public.memberships set duyuru_yetkisi = true where user_id = v_s;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL sakin üyeliğini doğrudan güncelledi'; end if;
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.create_building('X', null, 1, 10, null, null);
  begin
    perform public.set_post_permission(v_a, v_s, true);
    raise exception 'FAIL başka apartman yöneticisi yetki verdi';
  exception when others then if sqlerrm <> 'yetki_yok' then raise; end if;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.set_post_permission(v_a, v_s, true);
  select count(*) into n from public.memberships where user_id = v_s and duyuru_yetkisi;
  if n <> 1 then raise exception 'FAIL yetki verilemedi'; end if;
  begin
    perform public.set_post_permission(v_a, v_m, false);
    raise exception 'FAIL yöneticinin kendi üyeliği değişti';
  exception when others then if sqlerrm <> 'uye_bulunamadi' then raise; end if;
  end;
  perform public.set_post_permission(v_a, v_s, false);
  select count(*) into n from public.memberships where user_id = v_s and duyuru_yetkisi;
  if n <> 0 then raise exception 'FAIL yetki geri alınamadı'; end if;
  execute 'reset role';
  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
