-- "Ödedim" bildirimi yöneticilere, onay/ret kararı bildiren sakine push olarak gider. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_m uuid := gen_random_uuid();  -- yönetici
  v_y uuid := gen_random_uuid();  -- yardımcı yönetici
  v_s uuid := gen_random_uuid();  -- sakin
  v_x uuid := gen_random_uuid();  -- başka apartmanın yöneticisi
  v_a uuid; v_a2 uuid; v_u uuid; v_code text; v_p1 uuid; v_p2 uuid; v_before int; n int;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_y, v_s, v_x]) as u;

  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a2 := public.create_building('X Apt', null, 100000, 10, null, null);
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('P Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 2, '');
  select id into v_u from public.units where building_id = v_a order by ad limit 1;
  v_code := public.create_invite(v_u, 'S', 'S', 'kiraci', null);
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';
  insert into public.memberships (building_id, user_id, rol, aktif) values (v_a, v_y, 'yardimci', true);

  insert into public.push_tokens (token, user_id) values
    ('ExponentPushToken[yonetici-0001]', v_m), ('ExponentPushToken[yardimci-0001]', v_y),
    ('ExponentPushToken[sakin-00000001]', v_s), ('ExponentPushToken[baskasi-00001]', v_x);

  -- Sakin dekontla "Ödedim" der: yönetici ve yardımcıya tek istekte, sakine ve başka apartmana gitmez.
  select count(*) into v_before from net.http_request_queue;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_p1 := public.submit_payment(v_u, 150000, current_date, 'havale', null, null);
  v_p2 := public.submit_payment(v_u, 50000, current_date, 'havale', null, null);
  execute 'reset role';
  if (select count(*) from net.http_request_queue) - v_before <> 2 then
    raise exception 'FAIL her "Ödedim" için yöneticilere bir bildirim gitmeli';
  end if;
  select count(*) into n from net.http_request_queue q
  where q.id > (select coalesce(max(id), 0) from net.http_request_queue) - 2
    and convert_from(q.body, 'UTF8') like '%yonetici-0001%'
    and convert_from(q.body, 'UTF8') like '%yardimci-0001%'
    and convert_from(q.body, 'UTF8') like '%1.500,00%'
    and convert_from(q.body, 'UTF8') not like '%sakin-00000001%'
    and convert_from(q.body, 'UTF8') not like '%baskasi-00001%';
  if n <> 1 then raise exception 'FAIL "Ödedim" bildirimi doğru kişilere gitmedi (%)', n; end if;

  -- Onay ve ret sakine gider; yöneticiye gitmez.
  select count(*) into v_before from net.http_request_queue;
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.approve_payment(v_p1);
  perform public.reject_payment(v_p2, 'Dekont okunmuyor');
  execute 'reset role';
  if (select count(*) from net.http_request_queue) - v_before <> 2 then
    raise exception 'FAIL onay ve ret sakine birer bildirim olarak gitmeli';
  end if;
  select count(*) into n from net.http_request_queue q
  where q.id > (select max(id) from net.http_request_queue) - 2
    and convert_from(q.body, 'UTF8') like '%sakin-00000001%'
    and convert_from(q.body, 'UTF8') not like '%yonetici-0001%';
  if n <> 2 then raise exception 'FAIL karar bildirimi sakine gitmedi (%)', n; end if;
  select count(*) into n from net.http_request_queue q
  where q.id = (select max(id) from net.http_request_queue)
    and convert_from(q.body, 'UTF8') like '%Dekont okunmuyor%';
  if n <> 1 then raise exception 'FAIL ret bildiriminde neden yazmalı'; end if;

  -- Yöneticinin kendi kaydettiği ödeme (onaylı) kimseye bildirim göndermez.
  select count(*) into v_before from net.http_request_queue;
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.record_payment(v_u, 10000, 'nakit');
  execute 'reset role';
  if (select count(*) from net.http_request_queue) <> v_before then
    raise exception 'FAIL yöneticinin kaydettiği ödeme bildirim göndermemeli';
  end if;

  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
