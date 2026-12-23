create extension if not exists pgcrypto;

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users (id) on delete cascade,
  seller_name text not null,
  title text not null check (char_length(title) between 1 and 90),
  price integer not null check (price > 0),
  category text not null,
  kind text not null check (kind in ('market', 'studio')),
  image_url text not null,
  delivery text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.listings enable row level security;

create policy "Published listings are viewable by everyone"
  on public.listings for select
  using (is_published = true);

create policy "Sellers can view their own listings"
  on public.listings for select
  to authenticated
  using (auth.uid() = seller_id);

create policy "Sellers can create their own listings"
  on public.listings for insert
  to authenticated
  with check (auth.uid() = seller_id);

create policy "Sellers can update their own listings"
  on public.listings for update
  to authenticated
  using (auth.uid() = seller_id)
  with check (auth.uid() = seller_id);

create policy "Sellers can delete their own listings"
  on public.listings for delete
  to authenticated
  using (auth.uid() = seller_id);
