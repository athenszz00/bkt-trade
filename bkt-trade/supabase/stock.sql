-- ============================================================
-- BKT Trade — stok berkurang & terjual bertambah otomatis
-- CV. Bhatara Kresna Tunggal
--
-- CARA PAKAI (untuk project Supabase yang SUDAH jalan):
--   1. Buka dashboard Supabase → project bkt-trade
--   2. Menu kiri: SQL Editor → New query
--   3. Copy-paste SELURUH isi file ini, lalu klik Run
--   4. Harus muncul "Success. No rows returned"
--
-- Syarat: supabase/schema.sql dan supabase/orders.sql sudah
-- pernah dijalankan (tabel products + orders sudah ada).
-- File ini aman dijalankan ulang (idempotent).
-- Untuk instalasi baru, isi file ini juga sudah termasuk di
-- supabase/schema.sql (seksi 5), jadi cukup jalankan salah satu.
--
-- CARA KERJA:
-- - Setiap pesanan baru tercatat di tabel orders (checkout
--   pembeli), trigger mengurangi products.stock dan menambah
--   products.sold sebanyak qty tiap item pesanan.
-- - Stok tidak pernah minus (dijaga greatest(stock-qty, 0)).
-- - Bila admin mengubah status pesanan menjadi 'dibatalkan',
--   stok dikembalikan dan sold dikurangi lagi. Bila pesanan
--   yang dibatalkan dikembalikan ke status aktif, stok
--   dikurangi dan sold ditambah lagi. Transisi yang sama
--   berulang tidak dihitung dobel.
-- - Item tanpa product_id yang valid / produk sudah dihapus:
--   dilewati dengan aman, insert pesanan TIDAK gagal.
--
-- KEAMANAN:
-- - Pembeli (anon) tetap TIDAK boleh mengubah tabel products
--   langsung (RLS tidak berubah). Pengurangan stok hanya
--   terjadi lewat trigger pesanan ini: fungsi berjalan sebagai
--   pemilik tabel (security definer) dengan search_path yang
--   dikunci, dan hanya menyentuh kolom stock + sold produk
--   yang id-nya tercantum di item pesanan yang baru tercatat.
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
