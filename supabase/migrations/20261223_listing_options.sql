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
