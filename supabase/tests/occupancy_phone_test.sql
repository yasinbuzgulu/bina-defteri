-- Uygulamasız sakinin telefonu: yönetici kaydeder; başka apartman ve diğer sakinler görmez. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_m uuid := gen_random_uuid();  -- yönetici
  v_s uuid := gen_random_uuid();  -- aynı apartmanda başka dairenin sakini
  v_x uuid := gen_random_uuid();  -- başka apartmanın yöneticisi
  v_a uuid; v_u1 uuid; v_u2 uuid; v_code text; v_occ uuid; n int;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_s, v_x]) as u;

  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.create_building('X Apt', null, 100000, 10, null, null);
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('T Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 2, '');
  select id into v_u1 from public.units where building_id = v_a order by ad limit 1;
  select id into v_u2 from public.units where building_id = v_a order by ad desc limit 1;
  v_occ := public.add_resident(v_u1, 'Hasan', 'Ak', 'ev_sahibi', current_date, ' 0555 111 22 33 ');
  if (select telefon from public.occupancies where id = v_occ) <> '0555 111 22 33' then
    raise exception 'FAIL telefon kaydedilmedi';
  end if;
  if (select telefon from public.occupancies where id = public.add_resident(v_u1, 'Ece', '', 'kiraci')) is not null then
    raise exception 'FAIL telefonsuz sakinde telefon boş olmalı';
  end if;
  begin
    perform public.add_resident(v_u1, 'Uzun', '', 'kiraci', current_date, repeat('1', 21));
    raise exception 'FAIL 20 karakterden uzun telefon kaydedildi';
  exception when check_violation then null;
  end;
  v_code := public.create_invite(v_u2, 'S', 'S', 'kiraci', null);
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  select count(*) into n from public.occupancies where telefon is not null;
  if n <> 0 then raise exception 'FAIL sakin başkasının telefonunu gördü'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.occupancies where id = v_occ;
  if n <> 0 then raise exception 'FAIL başka apartmanın yöneticisi telefonu gördü'; end if;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
