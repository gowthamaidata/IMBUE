-- Run once on an IMBUE Supabase project in SQL Editor. It is safe to rerun.
begin;
create table if not exists public.imbue_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.products (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,80}$'),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  category text not null check (char_length(btrim(category)) between 1 and 64),
  price numeric(10,2) not null check (price between 0 and 99999999),
  description text not null default '' check (char_length(description) <= 5000),
  stock integer check (stock between 0 and 999999),
  images text[] not null default '{}' check (cardinality(images) <= 5),
  revision bigint not null default 1,
  created_at timestamptz not null default now()
);

alter table public.imbue_admins enable row level security;
alter table public.products enable row level security;
revoke all on public.imbue_admins, public.products from public, anon, authenticated;
grant select on public.imbue_admins to authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

drop policy if exists "Check own IMBUE membership" on public.imbue_admins;
create policy "Check own IMBUE membership" on public.imbue_admins for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "Read IMBUE catalogue" on public.products;
create policy "Read IMBUE catalogue" on public.products for select to anon, authenticated using (true);
drop policy if exists "Manage IMBUE catalogue" on public.products;
create policy "Manage IMBUE catalogue" on public.products for all to authenticated
  using (exists (select 1 from public.imbue_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.imbue_admins where user_id = (select auth.uid())));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('imbue-photos','imbue-photos',true,4194304,array['image/webp'])
on conflict (id) do nothing;
-- Public image delivery uses Supabase's public object URL. Only admins may list, insert or delete.
drop policy if exists "Manage IMBUE photos" on storage.objects;
create policy "Manage IMBUE photos" on storage.objects for all to authenticated
  using (bucket_id = 'imbue-photos' and exists (select 1 from public.imbue_admins where user_id = (select auth.uid())))
  with check (bucket_id = 'imbue-photos' and name ~ '^[a-f0-9-]{36}\.webp$'
    and exists (select 1 from public.imbue_admins where user_id = (select auth.uid())));
commit;
