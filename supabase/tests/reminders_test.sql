-- AD-05 testleri: hatırlatma bir kez gider, ayar kapalıysa gitmez, yeni kiracıya eski borç hatırlatılmaz.
-- Başarı: 'TUM_TESTLER_GECTI' (blok geri alınır; kuyruğa giren HTTP istekleri de gönderilmez).
do $test$
declare
  v_m uuid := gen_random_uuid(); v_s uuid := gen_random_uuid();
  v_a uuid; v_u uuid; v_code text; n int;
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if private.format_tl(123456) <> '1.234,56 ₺' then raise exception 'FAIL format_tl: %', private.format_tl(123456); end if;
  if private.format_tl(5) <> '0,05 ₺' then raise exception 'FAIL format_tl küçük: %', private.format_tl(5); end if;
  insert into auth.users (id, email, aud, role, instance_id)
  select u, u::text || '@test.local', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'
  from unnest(array[v_m, v_s]) as u;
  perform set_config('request.jwt.claims', json_build_object('sub', v_m, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_a := public.create_building('H Apt', null, 100000, 10, null, null);
  perform public.add_units_bulk(v_a, 1, 1, '');
  select id into v_u from public.units where building_id = v_a;
  v_code := public.create_invite(v_u, 'S', 'S', 'kiraci', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.accept_invite(v_code);
  perform public.register_push_token('ExponentPushToken[hatirlatma-test]', 'ios');
  execute 'reset role';
  update public.occupancies set baslangic = v_today - 90 where user_id = v_s;
  insert into public.charges (unit_id, building_id, donem, tip, tutar, son_odeme)
  values (v_u, v_a, to_char(v_today, 'YYYY-MM'), 'aidat', 100000, v_today + 3);
  n := private.run_due_reminders();
  if n < 1 then raise exception 'FAIL hatırlatma gitmedi: %', n; end if;
  n := private.run_due_reminders();
  select count(*) into n from public.reminder_log where user_id = v_s;
  if n <> 1 then raise exception 'FAIL aynı hatırlatma iki kez: %', n; end if;
  update public.buildings set hatirlatma_acik = false where id = v_a;
  insert into public.charges (unit_id, building_id, donem, tip, tutar, son_odeme, aciklama)
  values (v_u, v_a, to_char(v_today, 'YYYY-MM'), 'ek', 5000, v_today - 5, 'Boya');
  perform private.run_due_reminders();
  select count(*) into n from public.reminder_log where user_id = v_s;
  if n <> 1 then raise exception 'FAIL ayar kapalıyken gitti'; end if;
  update public.buildings set hatirlatma_acik = true where id = v_a;
  update public.occupancies set baslangic = v_today + 40 where user_id = v_s;
  perform private.run_due_reminders();
  select count(*) into n from public.reminder_log where user_id = v_s;
  if n <> 1 then raise exception 'FAIL yeni kiracıya eski borç hatırlatıldı'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    select count(*) into n from public.reminder_log;
    if n <> 0 then raise exception 'FAIL sakin hatırlatma kaydını görüyor'; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    perform private.run_due_reminders();
    raise exception 'FAIL sakin hatırlatma çalıştırdı';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  raise exception 'TUM_TESTLER_GECTI';
end;
$test$;
