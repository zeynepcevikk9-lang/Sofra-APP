-- Sofra bulut yedeği: kullanıcı başına tek satır. Supabase SQL Editor'da bir kez çalıştır.
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null check (pg_column_size(state) < 1000000),
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;

-- Supabase varsayılan olarak her yetkiyi verir (TRUNCATE satır güvenliğine takılmaz): önce hepsi geri alınır.
revoke all on public.user_state from anon, authenticated;
grant select, insert, update, delete on public.user_state to authenticated;

-- Herkes yalnız kendi satırını okur, yazar, siler.
drop policy if exists "kendi yedegini oku" on public.user_state;
create policy "kendi yedegini oku" on public.user_state for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "kendi yedegini ekle" on public.user_state;
create policy "kendi yedegini ekle" on public.user_state for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "kendi yedegini guncelle" on public.user_state;
create policy "kendi yedegini guncelle" on public.user_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "kendi yedegini sil" on public.user_state;
create policy "kendi yedegini sil" on public.user_state for delete to authenticated using ((select auth.uid()) = user_id);
