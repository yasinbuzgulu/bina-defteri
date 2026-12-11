-- Yanlış girilen ya da yanlışlıkla onaylanan ödemeyi yönetici düzeltebilir; eski hâli audit_log'da kalır.

create or replace function public.update_payment(
  p_payment uuid, p_tutar bigint, p_tarih date, p_yontem public.payment_method, p_not text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_p public.payments%rowtype;
begin
  select * into v_p from public.payments where id = p_payment for update;
  if v_p.id is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_p.building_id);
  if v_p.durum <> 'onaylandi' then raise exception 'durum_uygun_degil' using errcode = 'P0001'; end if;
  if p_tutar is null or p_tutar <= 0 then raise exception 'gecersiz_tutar' using errcode = '22023'; end if;
  update public.payments
  set tutar = p_tutar, tarih = coalesce(p_tarih, v_p.tarih), yontem = p_yontem,
      not_metni = nullif(btrim(p_not), '')
  where id = p_payment;
  perform private.reallocate_unit(v_p.unit_id);
end;
$$;

-- Sakinin bildirdiği ödeme yanlışlıkla onaylandıysa yeniden onay bekleyene döner; sonra reddedilebilir.
create or replace function public.revert_payment_approval(p_payment uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_p public.payments%rowtype;
begin
  select * into v_p from public.payments where id = p_payment for update;
  if v_p.id is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_p.building_id);
  if v_p.durum <> 'onaylandi' or v_p.kaydeden is not distinct from v_p.karar_veren then
    raise exception 'durum_uygun_degil' using errcode = 'P0001';
  end if;
  update public.payments set durum = 'onay_bekliyor', karar_veren = null, karar_at = null
  where id = p_payment;
  perform private.reallocate_unit(v_p.unit_id);
end;
$$;

revoke all on function public.update_payment(uuid, bigint, date, public.payment_method, text),
  public.revert_payment_approval(uuid) from public, anon;
grant execute on function public.update_payment(uuid, bigint, date, public.payment_method, text),
  public.revert_payment_approval(uuid) to authenticated;
