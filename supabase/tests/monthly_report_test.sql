-- RP-02 testleri: aylık rapor bir kez üretilir, kapalı apartmana gitmez, e-postada kişi adı yok,
-- apartman adı kaçışlanır, istemci çalıştıramaz. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_m uuid := gen_random_uuid(); v_s uuid := gen_random_uuid();
  v_a uuid; v_b uuid; v_u uuid; v_code text; v_html text; v_n int;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_s]) as u;
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('<b>Lale</b> & Apt', null, 100000, 10, null, null);
  v_b := public.create_building('Kapalı Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 2, '');
  select id into v_u from public.units where building_id = v_a and ad = '1';
  perform public.create_monthly_charges(v_a, '2026-11');
  v_code := public.create_invite(v_u, 'Zeynep', 'Gizli', 'kiraci', null);
  update public.buildings set aylik_rapor_acik = false where id = v_b;
  -- İstemci raporu tetikleyemez
  begin
    perform private.run_monthly_reports(v_a);
    raise exception 'FAIL istemci çalıştırdı';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  -- Sakin rapor seçeneğini değiştiremez (RLS: yalnız yönetici)
  update public.buildings set aylik_rapor_acik = false where id = v_a;
  execute 'reset role';
  if not (select aylik_rapor_acik from public.buildings where id = v_a) then
    raise exception 'FAIL sakin rapor seçeneğini kapattı';
  end if;

  v_n := private.run_monthly_reports(v_a, '2026-12-01 06:20:00+00');
  if v_n <> 1 then raise exception 'FAIL ilk çalıştırma: %', v_n; end if;
  if not exists (select 1 from public.report_log where building_id = v_a and donem = '2026-11') then
    raise exception 'FAIL log yok';
  end if;
  v_n := private.run_monthly_reports(v_a, '2026-12-01 07:00:00+00');
  if v_n <> 0 then raise exception 'FAIL ikinci kez gönderildi'; end if;
  v_n := private.run_monthly_reports(v_b, '2026-12-01 06:20:00+00');
  if v_n <> 0 then raise exception 'FAIL kapalı apartmana gönderildi'; end if;

  v_html := private.monthly_report_html(v_a, '2026-11');
  if v_html like '%Zeynep%' or v_html like '%Gizli%' then raise exception 'FAIL e-postada kişi adı'; end if;
  if v_html like '%<b>Lale%' then raise exception 'FAIL kaçışlanmadı'; end if;
  if v_html not like '%0/2 daire ödedi%' or v_html not like '%Kasım 2026 raporu%' then
    raise exception 'FAIL içerik: %', left(v_html, 300);
  end if;

  raise exception 'TUM_TESTLER_GECTI';
end
$test$;
