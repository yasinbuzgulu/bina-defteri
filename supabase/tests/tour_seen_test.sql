-- Tanıtım turunun görüldü bilgisi. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_a uuid := gen_random_uuid(); v_b uuid := gen_random_uuid(); v_t text[];
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_a, v_b]) as u;
  insert into public.profiles (id, ad, soyad) values (v_a, 'A', 'A'), (v_b, 'B', 'B')
  on conflict (id) do nothing;

  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.mark_tour_seen('sakin');
  perform public.mark_tour_seen('sakin');
  perform public.mark_tour_seen('yonetim');
  begin
    perform public.mark_tour_seen('her_sey');
    raise exception 'FAIL geçersiz tur adı kabul edildi';
  exception when invalid_parameter_value then null;
  end;
  begin
    update public.profiles set gorulen_turlar = '{yonetim}' where id = v_a;
    raise exception 'FAIL istemci gorulen_turlar sütununu doğrudan yazdı';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  select gorulen_turlar into v_t from public.profiles where id = v_a;
  if v_t <> array['sakin', 'yonetim'] then raise exception 'FAIL turlar yanlış: %', v_t; end if;
  select gorulen_turlar into v_t from public.profiles where id = v_b;
  if v_t <> '{}' then raise exception 'FAIL başka kullanıcının turu değişti: %', v_t; end if;

  execute 'set local role anon';
  begin
    perform public.mark_tour_seen('sakin');
    raise exception 'FAIL girişsiz kullanıcı çağırdı';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
