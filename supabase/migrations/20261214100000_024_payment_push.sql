-- "Ödedim" bildirimi yönetim ekibine, onay/ret kararı bildiren sakine push olarak gider.
create or replace function private.odeme_bildir()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_msgs jsonb;
  v_bina text;
  v_daire text;
begin
  select b.ad, u.ad into v_bina, v_daire
  from public.buildings b join public.units u on u.id = new.unit_id
  where b.id = new.building_id;

  if tg_op = 'INSERT' then
    if new.durum <> 'onay_bekliyor' then return new; end if;
    select jsonb_agg(jsonb_build_object(
             'to', t.token,
             'title', v_bina || ': ödeme bildirimi',
             'body', 'Daire ' || v_daire || ' ' || private.format_tl(new.tutar) || ' ödediğini bildirdi'
                     || case when new.dekont_url is not null then ' (dekontlu).' else '.' end
                     || ' Onaylamak için dokunun.',
             'sound', 'default',
             'data', jsonb_build_object('tur', 'odeme', 'building_id', new.building_id, 'payment_id', new.id)))
      into v_msgs
    from public.push_tokens t
    join public.memberships m on m.user_id = t.user_id
    where m.building_id = new.building_id and m.aktif and m.rol in ('yonetici', 'yardimci')
      and t.user_id is distinct from new.kaydeden;
  elsif old.durum = 'onay_bekliyor' and new.durum in ('onaylandi', 'reddedildi') then
    select jsonb_agg(jsonb_build_object(
             'to', t.token,
             'title', v_bina || case when new.durum = 'onaylandi' then ': ödemeniz onaylandı'
                                     else ': ödemeniz reddedildi' end,
             'body', private.format_tl(new.tutar) || ' tutarındaki ödemeniz '
                     || case when new.durum = 'onaylandi' then 'onaylandı ve borcunuzdan düşüldü.'
                             else 'reddedildi. Neden: ' || coalesce(new.ret_nedeni, '-') end,
             'sound', 'default',
             'data', jsonb_build_object('tur', 'odeme', 'building_id', new.building_id, 'payment_id', new.id)))
      into v_msgs
    from public.push_tokens t
    where t.user_id = new.kaydeden and t.user_id is distinct from new.karar_veren;
  end if;

  if v_msgs is not null then
    perform net.http_post('https://exp.host/--/api/v2/push/send', v_msgs,
                          headers => '{"Content-Type":"application/json"}'::jsonb);
  end if;
  return new;
end;
$$;
revoke all on function private.odeme_bildir() from public, anon, authenticated;

create trigger payments_bildir
  after insert or update of durum on public.payments
  for each row execute function private.odeme_bildir();
