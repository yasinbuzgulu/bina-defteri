-- Apple 1.2: uygunsuz içerik filtresi ve şikâyetin yöneticiye/geliştiriciye ulaşması. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_m uuid := gen_random_uuid();  -- yönetici
  v_s uuid := gen_random_uuid();  -- sakin
  v_d uuid := gen_random_uuid();  -- geliştirici (başka apartmanda bile değil)
  v_a uuid; v_u uuid; v_ann uuid; v_code text; n int; v_before int;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_s, v_d]) as u;

  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('M Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 1, '');
  select id into v_u from public.units where building_id = v_a;
  v_code := public.create_invite(v_u, 'S', 'S', 'kiraci', null);

  begin
    insert into public.announcements (building_id, yazar, baslik) values (v_a, v_m, 'Siktir git');
    raise exception 'FAIL küfürlü başlık kaydedildi';
  exception when check_violation then null;
  end;
  begin
    insert into public.announcements (building_id, yazar, baslik, metin)
    values (v_a, v_m, 'Toplantı', 'Komşu tam bir OROSPU çocuğu.');
    raise exception 'FAIL küfürlü metin kaydedildi';
  exception when check_violation then null;
  end;
  insert into public.announcements (building_id, yazar, baslik, metin)
  values (v_a, v_m, 'Sıkıntı yok', 'Malzemeleri götürün; asansör bakımı salı günü. Gotik kapı, amaç temizlik.')
  returning id into v_ann;
  begin
    update public.announcements set metin = 'amk' where id = v_ann;
    raise exception 'FAIL güncellemede küfür kaydedildi';
  exception when check_violation then null;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';

  insert into public.push_tokens (token, user_id) values
    ('ExponentPushToken[yonetici-0001]', v_m), ('ExponentPushToken[gelistirici-01]', v_d);
  insert into private.app_admins (user_id) values (v_d);

  select count(*) into v_before from net.http_request_queue;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.reports (building_id, announcement_id, reporter, neden) values (v_a, v_ann, v_s, 'hakaret');
  execute 'reset role';

  select count(*) into n from net.http_request_queue
  where convert_from(body, 'UTF8') like '%yonetici-0001%' and convert_from(body, 'UTF8') like '%gelistirici-01%';
  if n <> 1 then raise exception 'FAIL şikâyet yönetici ve geliştiriciye bildirim olarak gitmedi (%)', n; end if;
  if (select count(*) from net.http_request_queue) - v_before <> 1 then
    raise exception 'FAIL şikâyet bildirimi tek istekte gitmeli';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    select count(*) into n from private.app_admins;
    raise exception 'FAIL kullanıcı geliştirici listesini okudu';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
