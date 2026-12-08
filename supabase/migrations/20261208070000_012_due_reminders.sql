-- AD-05: Borç hatırlatma.
-- Her gün 09:10 (İstanbul) son ödemesine 3 gün kalan ve 5 gün geçen açık borçlar için,
-- apartmanda hatırlatma açıksa, borcu görebilen aktif sakinlere push gider.
-- Kişi başına ayda en fazla 2 hatırlatma (reminder_log ile sınırlanır).
-- Gönderim pg_net ile doğrudan Expo push API'sine yapılır (sırra gerek yok).
create extension if not exists pg_net with schema extensions;

create table public.reminder_log (
  id bigint generated always as identity primary key,
  building_id uuid not null references public.buildings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  charge_id uuid not null references public.charges (id) on delete cascade,
  tur text not null check (tur in ('once', 'sonra')),
  ay text not null,
  created_at timestamptz not null default now(),
  unique (charge_id, user_id, tur)
);
create index reminder_log_user_ay_idx on public.reminder_log (user_id, ay);
create index reminder_log_building_idx on public.reminder_log (building_id);
alter table public.reminder_log enable row level security;  -- politika yok: yalnız sunucu

-- 123456 kuruş → "1.234,56 ₺" (tamsayı aritmetiği)
create or replace function private.format_tl(p_kurus bigint)
returns text language sql immutable set search_path = '' as $$
  select replace(to_char(p_kurus / 100, 'FM999,999,999,990'), ',', '.')
         || ',' || lpad((p_kurus % 100)::text, 2, '0') || ' ₺';
$$;

create or replace function private.run_due_reminders()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
  v_ay text := to_char(v_today, 'YYYY-MM');
  v_msgs jsonb := '[]'::jsonb;
  v_count int := 0;
  r record;
begin
  -- Aday hatırlatmalar: (kullanıcı, borç, tür)
  create temp table _cand on commit drop as
  select distinct on (o.user_id, c.id)
         c.building_id, o.user_id, c.id as charge_id, c.unit_id, c.kalan,
         case when c.son_odeme - 3 = v_today then 'once' else 'sonra' end as tur,
         c.son_odeme
  from public.charge_balances c
  join public.buildings b on b.id = c.building_id and b.hatirlatma_acik and not b.is_demo
  join public.occupancies o on o.unit_id = c.unit_id and o.bitis is null and o.user_id is not null
  join public.memberships m on m.building_id = c.building_id and m.user_id = o.user_id and m.aktif
  where c.iptal_at is null and c.kalan > 0
    and (c.son_odeme - 3 = v_today or c.son_odeme + 5 = v_today)
    -- yeni kiracı, taşınmadan önceki dönemin borcu için hatırlatma almaz
    and (o.tip = 'ev_sahibi' or to_char(o.baslangic, 'YYYY-MM') <= c.donem);

  -- Ayda en fazla 2: kişi başına bu gün en fazla 1 bildirim ve aylık sınır
  create temp table _send on commit drop as
  select c.user_id, min(c.building_id::text)::uuid as building_id,
         sum(c.kalan)::bigint as toplam, min(c.son_odeme) as son_odeme,
         bool_or(c.tur = 'sonra') as gecikmis
  from _cand c
  where not exists (
          select 1 from public.reminder_log l
          where l.charge_id = c.charge_id and l.user_id = c.user_id and l.tur = c.tur)
    and (select count(distinct l.created_at::date) from public.reminder_log l
         where l.user_id = c.user_id and l.ay = v_ay) < 2
  group by c.user_id;

  insert into public.reminder_log (building_id, user_id, charge_id, tur, ay)
  select c.building_id, c.user_id, c.charge_id, c.tur, v_ay
  from _cand c join _send s on s.user_id = c.user_id
  on conflict do nothing;

  for r in
    select s.*, b.ad as bina, t.token
    from _send s
    join public.buildings b on b.id = s.building_id
    join public.push_tokens t on t.user_id = s.user_id
  loop
    v_msgs := v_msgs || jsonb_build_object(
      'to', r.token,
      'title', r.bina || ': aidat hatırlatması',
      'body', case when r.gecikmis
                then private.format_tl(r.toplam) || ' ödemeniz gecikti. Ödediyseniz uygulamadan “Ödedim” deyin.'
                else private.format_tl(r.toplam) || ' ödemenizin son günü ' || to_char(r.son_odeme, 'DD.MM.YYYY') || '.'
              end,
      'sound', 'default',
      'data', jsonb_build_object('tur', 'borc', 'building_id', r.building_id)
    );
    v_count := v_count + 1;
    if jsonb_array_length(v_msgs) = 100 then
      perform net.http_post('https://exp.host/--/api/v2/push/send', v_msgs,
                            headers => '{"Content-Type":"application/json"}'::jsonb);
      v_msgs := '[]'::jsonb;
    end if;
  end loop;
  if jsonb_array_length(v_msgs) > 0 then
    perform net.http_post('https://exp.host/--/api/v2/push/send', v_msgs,
                          headers => '{"Content-Type":"application/json"}'::jsonb);
  end if;
  return v_count;
end;
$$;
revoke all on function private.run_due_reminders() from public, anon, authenticated;
revoke all on function private.format_tl(bigint) from public, anon;

-- 06:10 UTC = 09:10 İstanbul
select cron.schedule('bina-defteri-borc-hatirlatma', '10 6 * * *', $$select private.run_due_reminders()$$);
