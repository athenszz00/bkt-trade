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
-- - Tabel orders (pesanan pembeli): publik HANYA boleh mengirim
--   pesanan (INSERT) saat checkout, TIDAK bisa membaca data
--   pembeli; hanya admin login yang bisa membaca/mengubah
--   status/menghapus pesanan.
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
-- 4. Tabel orders — pencatatan pesanan pembeli
-- (Isi sama persis dengan supabase/orders.sql. Untuk project
-- yang sudah jalan dan hanya mau menambah pesanan, jalankan
-- file orders.sql saja. Keamanan: publik hanya INSERT saat
-- checkout, tidak bisa membaca data pembeli; admin login yang
-- membaca/mengubah status/menghapus lewat menu Kelola Pesanan.)
-- ============================================================
-- ------------------------------------------------------------
-- 1. Tabel orders
-- ------------------------------------------------------------
create table if not exists public.orders (
  id                uuid primary key default gen_random_uuid(),
  order_code        text unique not null,          -- mis. BKT-12345678-X7K
  customer_name     text not null,
  customer_whatsapp text not null,
  customer_email    text,
  address           text not null,
  city              text,
  postal_code       text,
  note              text,                          -- catatan + perusahaan (PO) bila ada
  items             jsonb not null default '[]'::jsonb,
  -- items: [{"product_id":"...","name":"...","variant":"...","qty":1,
  --          "price":1500000,"subtotal":1500000}, ...] (snapshot saat checkout)
  subtotal          bigint not null default 0,     -- rupiah
  shipping_cost     bigint not null default 0,     -- ongkir, rupiah
  discount          bigint not null default 0,     -- diskon voucher, rupiah
  total             bigint not null default 0,     -- total bayar, rupiah
  courier           text,                          -- label kurir yang dipilih
  payment_method    text,                          -- label metode pembayaran
  voucher           text,                          -- kode voucher bila dipakai
  status            text not null default 'menunggu_pembayaran',
  -- status: menunggu_pembayaran | diproses | dikirim | selesai | dibatalkan
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Indeks untuk daftar pesanan admin (terbaru dulu) dan filter status
create index if not exists orders_created_idx
  on public.orders (created_at desc);
create index if not exists orders_status_idx
  on public.orders (status);

-- updated_at otomatis berubah setiap baris di-update
-- (fungsi yang sama dengan schema.sql; aman dibuat ulang)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- 2. Hak akses tabel + Row Level Security + policy
-- ------------------------------------------------------------
-- Grant eksplisit agar tetap jalan walau "Grant API access
-- automatically" dimatikan. RLS di bawah yang membatasi barisnya.
grant insert on public.orders to anon;
grant select, insert, update, delete on public.orders to authenticated;

alter table public.orders enable row level security;

-- Publik (pembeli tanpa login): hanya boleh mengirim pesanan.
-- Sengaja TIDAK ada policy SELECT/UPDATE/DELETE untuk anon,
-- jadi data pembeli tidak bisa dibaca/diubah/dihapus publik.
drop policy if exists "Publik bisa mengirim pesanan" on public.orders;
create policy "Publik bisa mengirim pesanan"
  on public.orders
  for insert
  to anon
  with check (true);

-- Admin yang sedang login juga boleh checkout (mis. saat tes),
-- jadi INSERT untuk authenticated diizinkan juga.
drop policy if exists "Admin bisa mengirim pesanan" on public.orders;
create policy "Admin bisa mengirim pesanan"
  on public.orders
  for insert
  to authenticated
  with check (true);

-- Admin: membaca semua pesanan (menu Kelola Pesanan)
drop policy if exists "Admin bisa membaca semua pesanan" on public.orders;
create policy "Admin bisa membaca semua pesanan"
  on public.orders
  for select
  to authenticated
  using (true);

-- Admin: mengubah pesanan (terutama status)
drop policy if exists "Admin bisa mengubah pesanan" on public.orders;
create policy "Admin bisa mengubah pesanan"
  on public.orders
  for update
  to authenticated
  using (true)
  with check (true);

-- Admin: menghapus pesanan
drop policy if exists "Admin bisa menghapus pesanan" on public.orders;
create policy "Admin bisa menghapus pesanan"
  on public.orders
  for delete
  to authenticated
  using (true);


-- ============================================================
-- 5. Stok berkurang & terjual bertambah otomatis
--    (isi yang sama dengan supabase/stock.sql)
--    Trigger orders: pesanan baru mengurangi products.stock
--    (tidak minus) dan menambah products.sold; pembatalan
--    pesanan mengembalikan stok. Pembeli (anon) tetap tidak
--    boleh mengubah products langsung — hanya lewat trigger
--    pesanan ini (security definer, search_path terkunci).
-- ============================================================

-- ------------------------------------------------------------
-- 1. Fungsi penyesuaian stok untuk satu pesanan
--    p_direction = -1 : pesanan aktif   (stok -, sold +)
--    p_direction = +1 : pesanan batal   (stok +, sold -)
-- ------------------------------------------------------------
create or replace function public.adjust_stock_for_order(
  p_items jsonb,
  p_direction integer
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  item jsonb;
  v_product_id text;
  v_qty integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    return;
  end if;

  for item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := item ->> 'product_id';
    -- qty harus angka positif; selain itu lewati item ini.
    begin
      v_qty := (item ->> 'qty')::integer;
    exception when others then
      continue;
    end;
    if v_qty is null or v_qty <= 0 then
      continue;
    end if;
    -- product_id harus berbentuk uuid (produk database).
    -- Id katalog contoh/demo (angka) atau kosong dilewati.
    if v_product_id is null
       or v_product_id !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
      continue;
    end if;

    if p_direction < 0 then
      -- Pesanan aktif: stok berkurang (tidak minus), sold bertambah.
      update public.products
         set stock = greatest(stock - v_qty, 0),
             sold  = sold + v_qty
       where id = v_product_id::uuid;
    else
      -- Pesanan dibatalkan: stok kembali, sold berkurang (tidak minus).
      update public.products
         set stock = stock + v_qty,
             sold  = greatest(sold - v_qty, 0)
       where id = v_product_id::uuid;
    end if;
    -- Produk tidak ditemukan: update tidak menyentuh baris apa pun,
    -- pesanan tetap tercatat. Itu disengaja.
  end loop;
end;
$$;

-- Fungsi ini hanya untuk trigger; jangan bisa dipanggil lewat API.
revoke all on function public.adjust_stock_for_order(jsonb, integer)
  from public, anon, authenticated;

-- ------------------------------------------------------------
-- 2. Trigger pesanan baru: stok berkurang, sold bertambah
--    (kecuali pesanan langsung berstatus dibatalkan)
-- ------------------------------------------------------------
create or replace function public.orders_apply_stock()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(new.status, '') <> 'dibatalkan' then
    perform public.adjust_stock_for_order(new.items, -1);
  end if;
  return new;
end;
$$;

revoke all on function public.orders_apply_stock()
  from public, anon, authenticated;

drop trigger if exists orders_apply_stock on public.orders;
create trigger orders_apply_stock
  after insert on public.orders
  for each row execute function public.orders_apply_stock();

-- ------------------------------------------------------------
-- 3. Trigger perubahan status: batal <-> aktif
--    Hanya transisi yang menyeberangi status 'dibatalkan'
--    yang menyesuaikan stok, jadi tidak pernah dobel.
-- ------------------------------------------------------------
create or replace function public.orders_status_stock()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(old.status, '') <> 'dibatalkan'
     and coalesce(new.status, '') = 'dibatalkan' then
    -- Baru dibatalkan: kembalikan stok, kurangi sold.
    perform public.adjust_stock_for_order(new.items, 1);
  elsif coalesce(old.status, '') = 'dibatalkan'
     and coalesce(new.status, '') <> 'dibatalkan' then
    -- Dibatalkan dikembalikan aktif: kurangi stok, tambah sold.
    perform public.adjust_stock_for_order(new.items, -1);
  end if;
  return new;
end;
$$;

revoke all on function public.orders_status_stock()
  from public, anon, authenticated;

drop trigger if exists orders_status_stock on public.orders;
create trigger orders_status_stock
  after update of status on public.orders
  for each row execute function public.orders_status_stock();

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
