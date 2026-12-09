-- Logo nesnelerini yalnız o apartmanın yöneticisi listeler. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_m uuid := gen_random_uuid(); v_x uuid := gen_random_uuid(); v_a uuid; v_n int;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_x]) as u;
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('T Apt', null, 100000, 10, null, null);
  insert into storage.objects (bucket_id, name) values ('logos', v_a::text || '/logo.jpg');
  select count(*) into v_n from storage.objects where bucket_id = 'logos';
  if v_n <> 1 then raise exception 'FAIL yönetici kendi logosunu görmüyor: %', v_n; end if;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into v_n from storage.objects where bucket_id = 'logos';
  if v_n <> 0 then raise exception 'FAIL başka apartmanın logosu görünüyor: %', v_n; end if;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end
$test$;
