-- DY-03 testleri: şikâyet, gizleme, kaldırma. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare
  v_m uuid := gen_random_uuid();  -- yönetici
  v_s uuid := gen_random_uuid();  -- sakin (yazar değil)
  v_y uuid := gen_random_uuid();  -- duyuru yetkili sakin (yazar)
  v_x uuid := gen_random_uuid();  -- başka apartman yöneticisi
  v_a uuid; v_u uuid; v_ann uuid; v_code text; n int;
begin
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_s, v_y, v_x]) as u;

  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('T Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 2, '');
  select id into v_u from public.units where building_id = v_a and ad = '1';
  v_code := public.create_invite(v_u, 'S', 'S', 'kiraci', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_code := public.create_invite(v_u, 'Y', 'Y', 'kiraci', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_y, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  execute 'reset role';
  update public.memberships set duyuru_yetkisi = true where user_id = v_y and building_id = v_a;

  perform set_config('request.jwt.claims', json_build_object('sub', v_y, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.announcements (building_id, yazar, baslik) values (v_a, v_y, 'Kayıp kedi')
  returning id into v_ann;
  execute 'reset role';

  -- Sakin şikâyet eder ve yazarı gizler; başkasının şikâyetini/gizlemesini göremez
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.reports (building_id, announcement_id, reporter, neden) values (v_a, v_ann, v_s, 'spam');
  insert into public.blocks (blocker, blocked) values (v_s, v_y);
  begin
    insert into public.blocks (blocker, blocked) values (v_y, v_s);
    raise exception 'FAIL başkası adına gizleme yazdı';
  exception when insufficient_privilege then null;
  end;
  update public.announcements set kaldirildi_at = now() where id = v_ann;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL sakin başkasının duyurusunu kaldırdı'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', v_y, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.reports;
  if n <> 0 then raise exception 'FAIL yazar şikâyet edenleri görüyor'; end if;
  select count(*) into n from public.blocks;
  if n <> 0 then raise exception 'FAIL yazar kendisini gizleyenleri görüyor'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', v_x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.create_building('X Apt', null, 100000, 10, null, null);
  select count(*) into n from public.reports where building_id = v_a;
  if n <> 0 then raise exception 'FAIL başka apartman şikâyetleri görüyor'; end if;
  begin
    insert into public.reports (building_id, announcement_id, reporter) values (v_a, v_ann, v_x);
    raise exception 'FAIL başka apartman şikâyet yazdı';
  exception when insufficient_privilege then null;
  end;
  update public.announcements set kaldirildi_at = now() where id = v_ann;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL başka apartman duyuru kaldırdı'; end if;
  execute 'reset role';

  -- Yönetici şikâyeti görür ve kaldırır; kaldırılan duyuruyu sakin görmez
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.reports where announcement_id = v_ann;
  if n <> 1 then raise exception 'FAIL yönetici şikâyeti görmüyor'; end if;
  update public.announcements set kaldirildi_at = now() where id = v_ann;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL yönetici duyuruyu kaldıramadı'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.announcements where id = v_ann;
  if n <> 0 then raise exception 'FAIL kaldırılan duyuru sakine görünüyor'; end if;
  execute 'reset role';

  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
