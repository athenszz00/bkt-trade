# BKT Trade

Marketplace jual-beli barang industri untuk **CV. Bhatara Kresna Tunggal** (Cimahi, Jawa Barat),
live di https://bkt-trade.vercel.app/. Project ini terpisah dari web company profile
(https://bhatarakresnatunggal.vercel.app/) dan di-deploy sebagai project Vercel tersendiri.

Stack: **React + Vite** (satu file utama `src/main.jsx`, styling `src/styles.css`,
ikon `react-icons`) + **backend Supabase** (database produk, login admin, storage foto).

Page ini khusus **pembeli/konsumen** — penjualnya adalah perusahaan sendiri.
Tombol dan form Jual Barang **tidak pernah tampil ke publik**; hanya admin yang
login yang bisa melihatnya. Pembeli tidak perlu login sama sekali.

---

## Dua mode jalan

| Kondisi | Katalog | Mode admin |
|---|---|---|
| Env Supabase **belum** terpasang | 16 produk contoh lokal + banner "Mode demo" | `?admin=1` + PIN demo (`ADMIN_PIN` di `src/main.jsx`); barang hanya tampil di browser itu |
| Env Supabase **sudah** terpasang | Produk aktif dari tabel `products` di database | `?admin=1` + login email/password Supabase Auth; publish langsung tayang untuk semua pengunjung |

Jadi aman deploy kapan pun: sebelum env terpasang, web tetap jalan seperti sebelumnya.

**Akses admin di HP:** setelah login admin lewat `?admin=1`, di layar
HP/tablet (≤900px) muncul bilah menu admin di bawah header dengan tiga
tombol besar — **Jual Barang**, **Kelola Barang**, dan **Kelola Pesanan** —
sama seperti tombol admin di desktop. Bilah ini hanya tampil untuk admin
yang sudah login; pengunjung/pembeli tidak pernah melihatnya.

---

## Panduan menyambungkan backend Supabase (langkah demi langkah)

Ikuti urut dari atas. Total waktu ±15 menit. Semua gratis (paket Free Supabase).

### Langkah 1 — Buat akun dan project Supabase

1. Buka https://supabase.com → **Start your project** → daftar (bisa pakai akun GitHub).
2. Klik **New project**.
3. Isi: **Name** = `bkt-trade`, **Database Password** = buat password kuat lalu
   **simpan di tempat aman** (password database ini jarang dipakai, tapi jangan hilang),
   **Region** = pilih yang dekat Indonesia, mis. **Southeast Asia (Singapore)**.
4. Klik **Create new project**, tunggu ±2 menit sampai project siap.

### Langkah 2 — Buat tabel, keamanan, dan bucket foto (SQL)

1. Di dashboard Supabase, menu kiri klik **SQL Editor** → **New query**.
2. Buka file `supabase/schema.sql` dari project ini, copy **seluruh** isinya,
   paste ke SQL Editor, lalu klik **Run**.
3. Harus muncul pesan **"Success. No rows returned"**. Itu artinya tabel `products`,
   Row Level Security (RLS), dan bucket foto `product-photos` sudah jadi.

Skema ini yang menjaga keamanan data:

- Pengunjung publik hanya boleh **membaca** produk yang aktif (`is_active = true`).
- **Tambah/ubah/hapus** produk dan upload foto hanya boleh untuk user yang **login** (admin).
- Foto produk bisa dilihat publik (memang untuk katalog), tapi hanya admin yang bisa upload.

> Opsional: bila ingin katalog langsung terisi 16 produk contoh untuk tes,
> jalankan juga `supabase/seed-contoh.sql` dengan cara yang sama.
> Katalog resmi sebaiknya langsung diisi barang dari CEO lewat form admin.

### Langkah 3 — Buat akun admin (email + password untuk CEO/admin)

1. Menu kiri: **Authentication** → **Users** → **Add user** → **Create new user**.
2. Isi **Email** admin (mis. email perusahaan) dan **Password** yang kuat.
   Centang **Auto Confirm User** supaya bisa langsung login tanpa verifikasi email.
3. Klik **Create user**. Inilah akun untuk login di `bkt-trade.vercel.app/?admin=1`.

**Penting — matikan pendaftaran publik** supaya orang asing tidak bisa membuat
akun sendiri lalu ikut mengubah katalog:

1. **Authentication** → **Providers** (atau **Sign In / Providers**) → **Email**.
2. Matikan opsi **Allow new users to sign up** (nama persisnya bisa "Enable sign ups"),
   lalu **Save**.

Setelah ini, satu-satunya akun yang bisa login adalah akun admin yang kamu buat manual
di langkah 3. Pembeli tetap tidak perlu akun apa pun.

### Langkah 4 — Ambil Project URL dan anon key

1. Menu kiri bawah: **Project Settings** (ikon gerigi) → **API**
   (di tampilan baru bisa juga **Settings → API Keys**).
2. Salin dua nilai ini:
   - **Project URL** — bentuknya `https://xxxxxxxxxxxx.supabase.co`
   - **anon public** key — kunci panjang diawali `eyJ...`

> ⚠️ **JANGAN PERNAH** memakai **service_role** key di web ini, di Vercel, atau di
> env var berawalan `VITE_`. Kunci itu melewati semua keamanan database dan akan
> terbaca oleh siapa pun yang membuka web. Yang dipakai hanya **anon public** key —
> kunci ini memang dirancang aman dipublikasikan karena data dijaga oleh RLS
> (Langkah 2): publik hanya bisa membaca produk aktif, mengubah data tetap harus login admin.

### Langkah 5 — Pasang env vars di Vercel, lalu Redeploy

1. Buka dashboard Vercel → project **bkt-trade** → **Settings** → **Environment Variables**.
2. Tambahkan dua variabel (Environment: Production, sekalian Preview juga boleh):
   - `VITE_SUPABASE_URL` = Project URL dari Langkah 4
   - `VITE_SUPABASE_ANON_KEY` = anon public key dari Langkah 4
3. Simpan, lalu **Deployments** → deployment terakhir → menu **⋯** → **Redeploy**.
   (Env vars baru terbaca setelah redeploy — ini langkah yang paling sering terlewat.)
4. Tunggu deploy selesai (±1 menit), buka https://bkt-trade.vercel.app/ —
   banner "Mode demo" harus sudah hilang. Bila tabel masih kosong, banner berubah
   jadi "Katalog resmi belum diisi" dan katalog contoh tetap tampil sementara.

### Langkah 6 — Tes publish barang (wajib, biar yakin)

1. Buka `https://bkt-trade.vercel.app/?admin=1` → muncul form **Login Admin**.
2. Login dengan email + password dari Langkah 3. Tombol **Jual Barang** dan
   **Kelola** muncul di kanan atas (di HP: menu **Jual** di navigasi bawah).
3. Klik **Jual Barang**, isi nama, harga, stok, unggah foto, klik **Publish Barang**.
4. Buka katalog dari **HP lain atau mode incognito** (tanpa login): barang baru
   harus sudah tayang di sana. Kalau iya, backend beres. 🎉
5. Coba juga **Kelola**: sembunyikan barang (hilang dari katalog publik),
   tampilkan lagi, edit harga/stok, hapus barang tes.

### Ganti password admin / tambah admin

- Ganti password: Supabase → **Authentication** → **Users** → klik user admin →
  **Reset password** / kirim email reset, atau buat user baru lalu hapus yang lama.
- Tambah admin lain: ulangi Langkah 3 (Add user). Semua user yang terdaftar
  otomatis punya hak admin penuh atas katalog, jadi buat akun hanya untuk orang tepercaya.

---

## Menjalankan di lokal

```bash
npm install
npm run dev
```

Lalu buka alamat yang ditampilkan Vite (biasanya http://localhost:5173).
Tanpa file `.env.local`, aplikasi jalan dalam mode demo (katalog contoh + PIN).

Untuk tes backend dari lokal: salin `.env.example` menjadi `.env.local`,
isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`, lalu jalankan ulang `npm run dev`.
File `.env` dan `.env.local` sudah masuk `.gitignore` supaya tidak ikut ter-push.

Build produksi:

```bash
npm run build
npm run preview   # pratinjau hasil build
```

## Deploy / update ke Vercel

Project sudah terhubung: repo GitHub `athenszz00/bkt-trade` → Vercel project `bkt-trade`
(Root Directory menunjuk folder `bkt-trade/` di dalam repo). Alur update kode:

```bash
git add .
git commit -m "pesan perubahan"
git push
```

Vercel otomatis deploy ulang ±1 menit. Ingat: perubahan **env vars** tidak cukup
dengan push — harus **Redeploy** manual dari dashboard (Langkah 5 di atas).

## Cara admin mengelola katalog (setelah backend tersambung)

1. Buka `https://bkt-trade.vercel.app/?admin=1`, login email + password admin.
2. **Jual Barang**: pasang barang baru + foto → langsung tayang untuk semua pengunjung.
3. **Kelola**: lihat semua barang (termasuk yang disembunyikan), edit harga/stok,
   sembunyikan/tampilkan, hapus permanen (ada konfirmasi).
4. **Keluar admin**: ikon keluar di kanan atas, atau tautan di footer.

Foto yang diunggah tersimpan di bucket Supabase `product-photos` dan tampil
sebagai foto produk. Barang tanpa foto memakai visual SVG per kategori.

## Pencatatan pesanan (checkout tercatat di Supabase)

Pesanan pembeli sekarang tercatat di tabel `orders` Supabase. Pembeli tetap
**tanpa login**: saat checkout selesai, pesanan otomatis tersimpan, lalu
pembeli melihat kode pesanan + tombol **Kirim detail pesanan ke WhatsApp Admin**
(detail pesanan terformat rapi ke nomor resmi perusahaan). Admin membaca dan
mengelola pesanan lewat menu **Kelola Pesanan** setelah login `?admin=1`:
daftar pesanan terbaru, detail alamat/rincian barang, ubah status
(menunggu pembayaran → diproses → dikirim → selesai, atau dibatalkan),
tautan WhatsApp ke pembeli, dan hapus pesanan.

**Keamanan data pembeli (RLS tabel `orders`):** publik hanya boleh
*mengirim* pesanan (INSERT) saat checkout. Publik **tidak bisa membaca,
mengubah, atau menghapus** pesanan, jadi nama, nomor WhatsApp, dan alamat
pembeli tidak bisa diintip siapa pun. Hanya admin yang login yang bisa
membaca/mengubah status/menghapus pesanan.

### Langkah mengaktifkan (untuk project Supabase yang sudah jalan)

1. Push kode terbaru ini ke GitHub (`git add .` → commit → push), tunggu
   Vercel deploy ulang ±1 menit. Env vars tidak berubah, tidak perlu Redeploy manual.
2. Buka dashboard Supabase → project `bkt-trade` → **SQL Editor** → **New query**.
3. Copy-paste seluruh isi file **`supabase/orders.sql`**, klik **Run**.
   Harus muncul "Success. No rows returned". File ini aman dijalankan ulang.
   (Untuk instalasi baru, isi yang sama sudah termasuk di `supabase/schema.sql`,
   jadi cukup jalankan salah satu.)
4. Tes checkout: buka bkt-trade.vercel.app sebagai pembeli biasa (tanpa
   `?admin=1`), masukkan 1 barang ke keranjang, checkout sampai selesai.
   Layar sukses harus menampilkan kode pesanan dan keterangan
   "tercatat di sistem BKT Trade".
5. Verifikasi sebagai admin: buka `bkt-trade.vercel.app/?admin=1`, login,
   klik **Kelola Pesanan** — pesanan tes tadi harus muncul paling atas.
   Coba ubah statusnya dan buka detailnya.
6. Verifikasi di database: Supabase → **Table Editor** → tabel `orders` —
   pesanan tes tadi ada sebagai satu baris data. Hapus pesanan tes dari menu
   Kelola Pesanan bila tidak diperlukan.

Bila layar sukses bilang pesanan **belum tercatat**, biasanya karena
`supabase/orders.sql` belum dijalankan — pesanan tetap bisa diproses lewat
tombol WhatsApp di layar sukses, lalu jalankan SQL-nya dan tes lagi.

## Invoice resmi per pesanan

Setiap pesanan punya **invoice resmi** siap cetak: kop perusahaan (logo BKT,
CV. Bhatara Kresna Tunggal, alamat Cimahi, WhatsApp resmi), nomor invoice =
kode pesanan, tanggal, ditagihkan kepada (nama/perusahaan, WhatsApp, email,
alamat), tabel barang, ringkasan subtotal/diskon voucher/ongkir/TOTAL,
metode pembayaran yang dipilih pembeli, dan status pesanan.

Cara membuka invoice:

- **Pembeli**: tombol **Lihat Invoice** di layar sukses checkout, atau tombol
  **Invoice** pada tiap pesanan di halaman **Pesanan Saya**.
- **Admin/CEO**: login `?admin=1` → menu **Kelola Pesanan** → tombol
  **Invoice** pada pesanan yang dimaksud (untuk dicetak atau dikirim ke
  pembeli perusahaan yang butuh dokumen resmi).

Cetak / simpan PDF: klik **Cetak / Simpan PDF** di halaman invoice. Yang
tercetak hanya dokumen invoice-nya (header, footer, dan tombol-tombol web
disembunyikan), ukuran A4, aman dicetak hitam-putih. Untuk menyimpan sebagai
PDF pilih tujuan **Save as PDF** pada jendela cetak browser; di HP gunakan
menu Bagikan/Cetak pada browser lalu simpan sebagai PDF.

Invoice bekerja untuk pesanan dari database Supabase, pesanan lokal pembeli,
dan mode demo — tidak perlu SQL atau env baru, cukup push kode terbaru.

## Fitur pembeli (tanpa login)

- Pencarian produk dengan saran langsung, 6 kategori industri.
- Flash sale dengan countdown sampai tengah malam.
- Filter kategori/kondisi/harga maksimum + sortir (terlaris, harga, rating).
- Detail produk: varian, jumlah, spesifikasi, ulasan contoh, wishlist.
- Keranjang (drawer) dengan voucher `BKTNEW10` (diskon 10%) dan `GRATISONGKIR`.
- Checkout: alamat, kurir per kg (reguler/express/kargo/ambil sendiri),
  pembayaran transfer/QRIS/COD/PO perusahaan. Pesanan tercatat di tabel
  `orders` Supabase (bila backend tersambung), layar sukses menampilkan kode
  pesanan + tombol kirim detail ke WhatsApp admin.
- Pesanan saya dengan status pengiriman + tombol kirim detail ke WhatsApp admin.
- Chat admin dengan balasan otomatis sederhana + tautan WhatsApp resmi
  (+62 822-1848-5849, konstanta `WA_NUMBER` di `src/main.jsx`).
- Responsif mobile-first dengan navigasi bawah.

## Catatan: yang masih tahap berikutnya

- **Pembayaran**: pesanan sudah tercatat di tabel `orders` dan dikelola admin
  lewat menu Kelola Pesanan, tapi checkout belum terhubung ke payment gateway;
  pembayaran dikonfirmasi manual lewat WhatsApp admin. Tahap berikutnya:
  payment gateway + notifikasi otomatis ke admin.
- **Ulasan produk** masih contoh.
- **Stok** belum berkurang otomatis saat ada pesanan (admin edit manual di menu Kelola Barang).
- Katalog contoh lokal (array `PRODUCTS`) hanya tampil saat backend belum tersambung
  atau tabel masih kosong; setelah katalog resmi terisi, banner contoh hilang sendiri.

## Struktur folder

```
bkt-trade/
├── index.html              # judul + meta description
├── package.json            # react, react-dom, react-icons, @supabase/supabase-js
├── vite.config.js
├── vercel.json             # rewrite SPA
├── .env.example            # contoh env vars Supabase (salin jadi .env.local)
├── README.md               # panduan ini
├── supabase/
│   ├── schema.sql          # tabel products + orders + RLS + bucket foto (instalasi baru)
│   ├── orders.sql          # tabel orders saja (project yang sudah jalan: jalankan ini)
│   └── seed-contoh.sql     # opsional: isi 16 produk contoh ke database
└── src/
    ├── main.jsx            # seluruh aplikasi (katalog contoh fallback di array PRODUCTS)
    ├── supabaseClient.js   # klien Supabase dari env vars; fallback bila env kosong
    ├── styles.css          # semua styling (mobile-first)
    └── assets/             # foto produk lokal (opsional; foto admin masuk bucket Supabase)
```
