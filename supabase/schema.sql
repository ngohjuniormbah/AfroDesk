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

alter table public.listings
  add column if not exists description text,
  add column if not exists details text,
  add column if not exists location text,
  add column if not exists gallery_urls text[];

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

alter table public.listings add column if not exists type_label text;
create table if not exists public.listing_options (
  owner_id uuid not null references auth.users(id) on delete cascade,
  option_group text not null check (option_group in ('type','category')),
  name text not null check (char_length(trim(name)) between 1 and 50),
  kind text not null check (kind in ('market','studio'))
);
create unique index if not exists listing_options_owner_name
  on public.listing_options (owner_id, option_group, lower(trim(name)));
alter table public.listing_options enable row level security;
create policy "Read own listing options" on public.listing_options for select
  to authenticated using (auth.uid() = owner_id);
create policy "Create own listing options" on public.listing_options for insert
  to authenticated with check (auth.uid() = owner_id);
