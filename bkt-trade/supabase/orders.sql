-- ============================================================
-- BKT Trade — pencatatan pesanan pembeli (tabel orders)
-- CV. Bhatara Kresna Tunggal
--
-- CARA PAKAI (untuk project Supabase yang SUDAH jalan):
--   1. Buka dashboard Supabase → project bkt-trade
--   2. Menu kiri: SQL Editor → New query
--   3. Copy-paste SELURUH isi file ini, lalu klik Run
--   4. Harus muncul "Success. No rows returned"
--
-- File ini aman dijalankan ulang (idempotent).
-- Untuk instalasi baru, isi file ini juga sudah termasuk di
-- supabase/schema.sql, jadi cukup jalankan salah satu.
--
-- KEAMANAN (baca ini):
-- - Row Level Security (RLS) AKTIF di tabel orders.
-- - Pengunjung publik (anon, pembeli tanpa login) HANYA boleh
--   MENGIRIM pesanan (INSERT) saat checkout.
-- - Publik TIDAK bisa membaca (SELECT), mengubah (UPDATE),
--   atau menghapus (DELETE) pesanan — data nama, WhatsApp,
--   dan alamat pembeli tidak bisa diintip siapa pun.
-- - Hanya admin yang login (authenticated) yang bisa membaca,
--   mengubah status, dan menghapus pesanan (menu Kelola Pesanan).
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
