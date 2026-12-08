-- Push bildirimleri.
-- Token'lar profiles.push_token yerine ayrı tabloda: profil satırını apartman üyeleri görebilir,
-- token yalnız sahibine görünür. Bir cihaz başka hesaba geçerse token o hesaba taşınır (RPC).
create table public.push_tokens (
  token text primary key check (char_length(token) between 10 and 200),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null default 'ios' check (platform in ('ios', 'android', 'web')),
  updated_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
create policy push_tokens_select on public.push_tokens for select to authenticated
  using (user_id = (select auth.uid()));
create policy push_tokens_delete on public.push_tokens for delete to authenticated
  using (user_id = (select auth.uid()));
grant select, delete on public.push_tokens to authenticated;

-- Eski sütun kullanılmıyor; istemci artık yazamaz.
revoke update (push_token) on public.profiles from authenticated;

create or replace function public.register_push_token(p_token text, p_platform text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  insert into public.push_tokens (token, user_id, platform)
  values (p_token, (select auth.uid()), p_platform)
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end;
$$;
revoke all on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;

-- Duyuru bildirimi yalnız bir kez gönderilir (send-push Edge Function işaretler).
alter table public.announcements add column push_gonderildi_at timestamptz;
