-- ============================================================
-- BKT Trade — skema database Supabase
-- CV. Bhatara Kresna Tunggal
--
-- CARA PAKAI:
--   1. Buka dashboard Supabase → project kamu
--   2. Menu kiri: SQL Editor → New query
--   3. Copy-paste SELURUH isi file ini, lalu klik Run
--   4. Harus muncul "Success. No rows returned"
--
-- File ini aman dijalankan ulang (idempotent): tabel/kolom tidak
-- dibuat dobel, policy lama diganti dengan yang sama.
--
-- KEAMANAN (baca ini):
-- - Row Level Security (RLS) AKTIF di tabel products.
-- - Pengunjung publik (anon) HANYA boleh membaca (SELECT)
--   produk yang is_active = true.
-- - Tambah/ubah/hapus produk HANYA untuk user yang login
--   (admin/CEO) lewat Supabase Auth.
-- - Foto produk di bucket publik 'product-photos': publik boleh
--   membaca, hanya admin login yang boleh upload/ubah/hapus.
-- - Karena RLS yang menjaga data, anon public key aman dipakai
--   di frontend. JANGAN PERNAH memakai service_role key di
--   frontend — kunci itu melewati RLS sepenuhnya.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Tabel products
-- ------------------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  category    text not null,               -- instrumentasi | elektrikal | sppbe | mekanikal | safety | tools
  price       bigint not null,             -- rupiah, tanpa titik (mis. 1500000)
  old_price   bigint,                      -- harga coret (opsional)
  condition   text not null default 'Baru',-- Baru | Bekas
  stock       int not null default 1,
  weight      numeric not null default 1,  -- kg, untuk ongkir
  description text,
  specs       jsonb not null default '[]'::jsonb,  -- [["Kunci","Nilai"], ...]
  variants    jsonb not null default '[]'::jsonb,  -- ["DN50","DN80", ...]
  photo_url   text,                        -- URL publik foto di bucket product-photos
  rating      numeric not null default 5,
  sold        int not null default 0,
  flash       boolean not null default false,      -- ikut flash sale
  is_active   boolean not null default true,       -- false = disembunyikan dari katalog
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Indeks untuk query katalog (produk aktif, terbaru dulu)
create index if not exists products_active_created_idx
  on public.products (is_active, created_at desc);

-- updated_at otomatis berubah setiap baris di-update
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- 2. Row Level Security + policy tabel products
-- ------------------------------------------------------------
alter table public.products enable row level security;

-- Publik (pengunjung tanpa login): hanya baca produk aktif
drop policy if exists "Publik bisa membaca produk aktif" on public.products;
create policy "Publik bisa membaca produk aktif"
  on public.products
  for select
  to anon
  using (is_active = true);

-- Admin (user login): baca semua produk, termasuk yang disembunyikan
drop policy if exists "Admin bisa membaca semua produk" on public.products;
create policy "Admin bisa membaca semua produk"
  on public.products
  for select
  to authenticated
  using (true);

-- Admin: tambah produk
drop policy if exists "Admin bisa menambah produk" on public.products;
create policy "Admin bisa menambah produk"
  on public.products
  for insert
  to authenticated
  with check (true);

-- Admin: ubah produk (harga, stok, sembunyikan/tampilkan, dll.)
drop policy if exists "Admin bisa mengubah produk" on public.products;
create policy "Admin bisa mengubah produk"
  on public.products
  for update
  to authenticated
  using (true)
  with check (true);

-- Admin: hapus produk
drop policy if exists "Admin bisa menghapus produk" on public.products;
create policy "Admin bisa menghapus produk"
  on public.products
  for delete
  to authenticated
  using (true);

-- ------------------------------------------------------------
-- 3. Storage bucket foto produk: product-photos (publik baca)
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-photos', 'product-photos', true)
on conflict (id) do update set public = true;

-- Publik: boleh membaca/melihat foto
drop policy if exists "Publik bisa membaca foto produk" on storage.objects;
create policy "Publik bisa membaca foto produk"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'product-photos');

-- Admin: boleh upload foto
drop policy if exists "Admin bisa upload foto produk" on storage.objects;
create policy "Admin bisa upload foto produk"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'product-photos');

-- Admin: boleh mengganti foto
drop policy if exists "Admin bisa mengubah foto produk" on storage.objects;
create policy "Admin bisa mengubah foto produk"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'product-photos')
  with check (bucket_id = 'product-photos');

-- Admin: boleh menghapus foto
drop policy if exists "Admin bisa menghapus foto produk" on storage.objects;
create policy "Admin bisa menghapus foto produk"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'product-photos');

-- ============================================================
-- Contoh insert 1 produk (opsional, hapus tanda -- untuk pakai):
--
-- insert into public.products (name, category, price, condition, stock, weight, description)
-- values ('Pressure Gauge 0-25 Bar', 'instrumentasi', 385000, 'Baru', 10, 1,
--         'Pressure gauge industri dial 100 mm, casing stainless.');
--
-- Untuk mengisi 16 produk contoh yang sama seperti katalog demo,
-- jalankan file terpisah: supabase/seed-contoh.sql
-- (opsional — katalog resmi sebaiknya langsung dari CEO).
-- ============================================================
