-- Push token RLS testleri. Başarı: 'TUM_TESTLER_GECTI' hatası (blok geri alınır).
do $test$
declare
  v_a uuid := gen_random_uuid();
  v_b uuid := gen_random_uuid();
  n int;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_a, v_b]) as u;

  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.register_push_token('ExponentPushToken[test-aaaa]', 'ios');
  select count(*) into n from public.push_tokens;
  if n <> 1 then raise exception 'FAIL kendi token''ını görmüyor: %', n; end if;
  begin
    insert into public.push_tokens (token, user_id) values ('ExponentPushToken[sahte-bbbb]', v_b);
    raise exception 'FAIL doğrudan token yazdı';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set push_token = 'x' where id = v_a;
    raise exception 'FAIL eski push_token sütununa yazdı';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  -- Aynı cihaz B hesabına geçer: token B'ye taşınır, A artık görmez
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.register_push_token('ExponentPushToken[test-aaaa]', 'ios');
  select count(*) into n from public.push_tokens;
  if n <> 1 then raise exception 'FAIL token yeni hesaba taşınmadı'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.push_tokens;
  if n <> 0 then raise exception 'FAIL başkasının token''ını görüyor'; end if;
  delete from public.push_tokens;
  execute 'reset role';
  select count(*) into n from public.push_tokens where user_id = v_b;
  if n <> 1 then raise exception 'FAIL başkasının token''ını sildi'; end if;
  -- istemci push_gonderildi_at'i işaretleyemez
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    update public.announcements set push_gonderildi_at = now() where false;
    raise exception 'FAIL istemci push işaretini güncelleyebiliyor';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
