# BKT Trade

Marketplace jual-beli barang industri untuk **CV. Bhatara Kresna Tunggal** (Cimahi, Jawa Barat).
Project ini terpisah dari web company profile (https://bhatarakresnatunggal.vercel.app/) dan
disiapkan untuk deploy sebagai project Vercel tersendiri, target subdomain `bkt-trade.vercel.app`.

Stack mengikuti project company profile yang sudah ada: **React + Vite**, satu file utama
`src/main.jsx`, styling di `src/styles.css`, ikon dari `react-icons`.

## Menjalankan di lokal

```bash
npm install
npm run dev
```

Lalu buka alamat yang ditampilkan Vite (biasanya http://localhost:5173).

Build produksi:

```bash
npm run build
npm run preview   # pratinjau hasil build
```

## Deploy ke Vercel

1. Push folder ini ke repository Git (GitHub/GitLab/Bitbucket), **atau** deploy langsung
   dengan Vercel CLI dari folder ini: `npx vercel`.
2. Di dashboard Vercel: **Add New → Project**, import repository/folder `bkt-trade`.
3. Framework preset akan terdeteksi sebagai **Vite** (build command `npm run build`,
   output directory `dist`). Tidak perlu mengubah apa pun.
4. Deploy. Nama project menentukan subdomain, mis. project bernama `bkt-trade`
   menjadi `bkt-trade.vercel.app`.
5. `vercel.json` sudah berisi rewrite SPA ke `/index.html` agar routing halaman aman.

Project ini **tidak** mengubah web company profile yang sudah tayang; keduanya project
Vercel yang berbeda.

## Mengganti data produk contoh

Katalog 16 produk saat ini adalah **data contoh** (sudah ditandai jelas di halaman).
Untuk menggantinya dengan daftar barang resmi dari CEO:

1. Buka `src/main.jsx`, cari array `PRODUCTS` di bagian atas file.
2. Ganti tiap item dengan data asli: `name`, `cat` (salah satu dari `instrumentasi`,
   `elektrikal`, `sppbe`, `mekanikal`, `safety`, `tools`), `price` (angka rupiah tanpa titik),
   `oldPrice` (harga coret, atau `null`), `cond` (`Baru`/`Bekas`), `stock`, `rating`,
   `sold`, `weight` (kg, untuk ongkir), `flash` (`true` untuk ikut flash sale),
   `variants`, `desc`, dan `specs`.
3. Visual produk saat ini placeholder SVG orisinal per kategori. Untuk memakai foto asli,
   taruh file foto di `src/assets/`, import di `main.jsx`, lalu tambahkan field
   `photo: namaImport` pada produk tersebut.
4. Hapus/perbarui banner catatan "data contoh" di halaman (cari teks `data contoh`
   di `main.jsx`) dan teks copyright di footer.
5. Nomor WhatsApp resmi sudah terpasang (konstanta `WA_NUMBER` di `src/main.jsx`); ganti di situ bila nomor berubah
   perusahaan dengan format `62xxxxxxxxxx`.

## Fitur yang sudah jalan

- Pencarian produk dengan saran langsung, 6 kategori industri.
- Flash sale dengan countdown sampai tengah malam.
- Filter kategori/kondisi/harga maksimum + sortir (terlaris, harga, rating).
- Detail produk: varian, jumlah, spesifikasi, ulasan contoh, wishlist.
- Keranjang (drawer) dengan voucher `BKTNEW10` (diskon 10%) dan `GRATISONGKIR`.
- Checkout: alamat, kurir per kg (reguler/express/kargo/ambil sendiri),
  pembayaran transfer/QRIS/COD/PO perusahaan.
- Pesanan saya dengan status pengiriman (bisa dimajukan untuk demo).
- Jual Barang: formulir pasang produk + unggah foto, langsung tampil di katalog.
- Chat admin dengan balasan otomatis sederhana + tautan WhatsApp.
- Responsif mobile dengan navigasi bawah.

## Catatan: yang masih mock (belum produksi)

Versi ini adalah **front-end saja**, belum ada backend:

- Data produk masih contoh dan tersimpan di kode (`PRODUCTS` di `src/main.jsx`).
- Keranjang, wishlist, pesanan, dan barang titipan hanya hidup di memori browser
  selama halaman dibuka; refresh halaman akan mengosongkannya.
- Checkout belum terhubung ke pembayaran asli (transfer/QRIS/COD/PO hanya pilihan tampilan),
  belum ada notifikasi pesanan ke admin, dan belum ada akun/login pembeli-penjual.
- Chat admin balasannya otomatis sederhana, bukan admin sungguhan; tautan WhatsApp
  sudah memakai nomor resmi perusahaan.
- Ulasan produk masih contoh.

Untuk versi produksi berikutnya perlu disambungkan ke database (produk, stok, pesanan),
payment gateway, dan notifikasi (mis. WhatsApp/email admin) sebelum menerima transaksi asli.

## Struktur folder

```
bkt-trade/
├── index.html          # judul + meta description
├── package.json        # react, react-dom, react-icons; vite + plugin-react
├── vite.config.js
├── vercel.json         # rewrite SPA
├── README.md
└── src/
    ├── main.jsx        # seluruh aplikasi (data contoh di array PRODUCTS)
    ├── styles.css      # semua styling
    └── assets/         # taruh foto produk asli di sini
```

## Mode admin (Jual Barang tersembunyi dari publik)

Page ini khusus pembeli/konsumen; penjualnya adalah CV. Bhatara Kresna Tunggal
sendiri. Karena itu tombol dan form **Jual Barang disembunyikan dari publik**
(header, footer, dan navigasi bawah HP — di HP diganti menu Wishlist).

CEO/admin membuka mode admin dengan cara:
1. Buka `https://bkt-trade.vercel.app/?admin=1`
2. Masukkan PIN admin (konstanta `ADMIN_PIN` di `src/main.jsx`, ganti bila perlu)
3. Tombol Jual Barang muncul selama sesi browser itu; tutup tab untuk keluar

Catatan: PIN ini penghalang tampilan, bukan keamanan sungguhan. Keamanan asli
(login + database) baru diperlukan saat backend/pembayaran tersambung.
