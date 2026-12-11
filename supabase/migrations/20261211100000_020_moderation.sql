-- Apple 1.2: duyurularda uygunsuz içerik filtresi; şikâyet yöneticilere ve geliştiriciye anında bildirilir.

create or replace function private.uygunsuz_mu(p text)
returns boolean language sql immutable set search_path = '' as $$
  select exists (
    select 1
    from regexp_split_to_table(
           translate(lower(coalesce(p, '')), '0134@$', 'oieaas'),
           '[^a-zçğıöşü]+') as k(w)
    where w = any (array['amk', 'amq', 'aq', 'oç', 'sik', 'göt', 'yarak', 'pic'])
       or w ~ '^(orospu|siktir|sikeyim|sikerim|sikim|sikik|sikiş|yarrak|amcık|amına|amina|pezevenk|yavşak|şerefsiz|kahpe|kaltak|sürtük|gavat|ibne|puşt|dalyarak|götveren|piç)'
  );
$$;

create or replace function private.duyuru_icerik_kontrol()
returns trigger language plpgsql set search_path = '' as $$
begin
  if private.uygunsuz_mu(new.baslik) or private.uygunsuz_mu(new.metin) then
    raise exception 'uygunsuz_icerik' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke all on function private.uygunsuz_mu(text), private.duyuru_icerik_kontrol() from public, anon;
grant execute on function private.uygunsuz_mu(text), private.duyuru_icerik_kontrol() to authenticated;

create trigger announcements_icerik_kontrol
  before insert or update of baslik, metin on public.announcements
  for each row execute function private.duyuru_icerik_kontrol();

-- Şikâyetlerin 24 saat içinde incelenmesi için geliştirici hesapları; istemci okuyamaz.
create table private.app_admins (
  user_id uuid primary key references public.profiles (id) on delete cascade
);
revoke all on private.app_admins from public, anon, authenticated;

create or replace function private.sikayet_bildir()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_msgs jsonb;
begin
  select jsonb_agg(jsonb_build_object(
           'to', t.token,
           'title', 'Duyuru şikâyet edildi',
           'body', b.ad || ': “' || a.baslik || '” duyurusu şikâyet edildi. Lütfen 24 saat içinde inceleyin.',
           'sound', 'default',
           'data', jsonb_build_object('tur', 'duyuru', 'building_id', new.building_id)))
    into v_msgs
  from public.push_tokens t
  join public.buildings b on b.id = new.building_id
  join public.announcements a on a.id = new.announcement_id
  where t.user_id in (
    select m.user_id from public.memberships m
    where m.building_id = new.building_id and m.aktif and m.rol in ('yonetici', 'yardimci')
    union
    select user_id from private.app_admins);

  if v_msgs is not null then
    perform net.http_post('https://exp.host/--/api/v2/push/send', v_msgs,
                          headers => '{"Content-Type":"application/json"}'::jsonb);
  end if;
  return new;
end;
$$;
revoke all on function private.sikayet_bildir() from public, anon, authenticated;

create trigger reports_bildir
  after insert on public.reports
  for each row execute function private.sikayet_bildir();
