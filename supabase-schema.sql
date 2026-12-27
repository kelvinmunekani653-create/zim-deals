-- ZIM DEALS starter database schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'buyer' check (role in ('buyer','seller','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  price numeric(12,2) not null check (price > 0),
  category text not null,
  image_url text,
  location text,
  stock integer not null default 1 check (stock >= 0),
  status text not null default 'active' check (status in ('active','paused','removed')),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id),
  total numeric(12,2) not null check (total >= 0),
  status text not null default 'pending' check (status in ('pending','confirmed','processing','shipped','delivered','cancelled')),
  delivery_name text,
  delivery_phone text,
  delivery_address text,
  payment_method text,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  seller_id uuid references public.profiles(id),
  product_title text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0)
);

create index if not exists products_status_created_idx on public.products(status, created_at desc);
create index if not exists products_category_idx on public.products(category);
create index if not exists products_seller_idx on public.products(seller_id);
create index if not exists orders_buyer_idx on public.orders(buyer_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Profiles: users can read public seller/buyer profile basics and update only their own profile.
create policy "Profiles are readable by authenticated users" on public.profiles for select to authenticated using (true);
create policy "Users create own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Public marketplace listings can be browsed; only the owning seller can manage their listings.
create policy "Active products are public" on public.products for select using (status = 'active' or auth.uid() = seller_id);
create policy "Sellers insert own products" on public.products for insert to authenticated with check (auth.uid() = seller_id and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'seller'));
create policy "Sellers update own products" on public.products for update to authenticated using (auth.uid() = seller_id) with check (auth.uid() = seller_id);
create policy "Sellers delete own products" on public.products for delete to authenticated using (auth.uid() = seller_id);

-- Orders: buyers see/create their own orders; sellers see items belonging to their listings.
create policy "Buyers view own orders" on public.orders for select to authenticated using (auth.uid() = buyer_id);
create policy "Buyers create own orders" on public.orders for insert to authenticated with check (auth.uid() = buyer_id);
create policy "Buyers view own order items" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = auth.uid()) or seller_id = auth.uid());
create policy "Buyers create order items" on public.order_items for insert to authenticated with check (exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = auth.uid()));

-- Create a buyer profile automatically on sign-up. New sellers can request seller role through an admin-reviewed flow later.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name','')) on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
