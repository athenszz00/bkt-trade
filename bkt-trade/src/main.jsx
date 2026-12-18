import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  FaSearch, FaHeart, FaShoppingCart, FaStore, FaBolt, FaStar, FaMapMarkerAlt,
  FaTimes, FaPlus, FaMinus, FaTrashAlt, FaTicketAlt, FaTruck, FaComments,
  FaPaperPlane, FaHome, FaThLarge, FaClipboardList, FaUser, FaShieldAlt,
  FaTools, FaIndustry, FaFireAlt, FaCogs, FaHardHat, FaWrench, FaCheckCircle,
  FaChevronRight, FaWhatsapp, FaBoxOpen, FaTags,
  FaSignOutAlt, FaCog, FaEye, FaEyeSlash, FaLock, FaFileInvoiceDollar, FaPrint,
} from 'react-icons/fa';
import './styles.css';
import { supabase, backendReady } from './supabaseClient.js';
import bktLogo from './assets/bkt-logo.png';
import { answerChat, CHAT_CHIPS } from './chatAssistant.js';

/* ============================================================
   BKT Trade — marketplace barang industri
   CV. Bhatara Kresna Tunggal, Cimahi.
   Backend: Supabase (tabel products + bucket product-photos +
   tabel orders untuk pencatatan pesanan pembeli).
   Bila env VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY terpasang,
   katalog dimuat dari database dan admin login memakai email +
   password Supabase Auth lewat ?admin=1. Bila env belum terpasang,
   aplikasi jalan dalam mode demo/fallback: katalog contoh lokal
   (array PRODUCTS di bawah) + mode admin PIN. Lihat README.md.
   ============================================================ */

const CATEGORIES = [
  { id: 'instrumentasi', label: 'Instrumentasi', icon: FaIndustry },
  { id: 'elektrikal', label: 'Elektrikal', icon: FaBolt },
  { id: 'sppbe', label: 'SPPBE & LPG', icon: FaFireAlt },
  { id: 'mekanikal', label: 'Mekanikal & Valve', icon: FaCogs },
  { id: 'safety', label: 'Safety & APD', icon: FaHardHat },
  { id: 'tools', label: 'Tools & Kalibrasi', icon: FaWrench },
];

const catLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || id;

// Nomor WhatsApp resmi perusahaan.
const WA_NUMBER = '6282218485849';

// Mode admin untuk CEO/penjual: tombol & form "Jual Barang" disembunyikan
// dari publik; pembeli tidak pernah login. Admin membuka ?admin=1 lalu:
// - backend tersambung  -> login email + password Supabase Auth (keamanan asli,
//   dijaga Row Level Security di database);
// - backend belum tersambung (mode demo) -> PIN di bawah ini sebagai fallback.
// PIN hanya penghalang tampilan untuk mode demo, bukan keamanan sungguhan.
const ADMIN_PIN = 'bkt2026';

// Ubah baris tabel products (Supabase) menjadi bentuk produk yang dipakai UI.
function mapProductRow(row) {
  return {
    id: row.id,
    name: row.name,
    cat: row.category,
    price: Number(row.price),
    oldPrice: row.old_price == null ? null : Number(row.old_price),
    cond: row.condition || 'Baru',
    stock: row.stock ?? 0,
    rating: Number(row.rating ?? 5),
    sold: row.sold ?? 0,
    weight: Number(row.weight ?? 1),
    flash: Boolean(row.flash),
    variants: Array.isArray(row.variants) && row.variants.length ? row.variants : ['Standar'],
    desc: row.description || '',
    specs: Array.isArray(row.specs) ? row.specs : [],
    photo: row.photo_url || '',
    isActive: row.is_active !== false,
    fromDb: true,
  };
}

const PRODUCTS = [
  { id: 1, name: 'HART Communicator 475 Field Communicator (Unit + Charger)', cat: 'tools', price: 38500000, oldPrice: 45000000, cond: 'Bekas', stock: 2, rating: 4.9, sold: 7, weight: 2, flash: true, variants: ['Unit saja', 'Unit + Case', 'Unit + Case + Kabel'], desc: 'HART communicator untuk konfigurasi dan kalibrasi transmitter di lapangan. Baterai sehat, layar jernih, sudah termasuk charger dan kabel HART. Cocok untuk tim instrumentasi yang butuh unit cadangan siap pakai.', specs: [['Protokol', 'HART'], ['Kondisi', 'Bekas, fungsi normal'], ['Kelengkapan', 'Unit, charger, kabel'], ['Garansi toko', '7 hari cek fungsi']] },
  { id: 2, name: 'Control Valve Pneumatik DN50 PN16 + Positioner', cat: 'mekanikal', price: 18750000, oldPrice: 22000000, cond: 'Baru', stock: 4, rating: 4.8, sold: 12, weight: 28, flash: true, variants: ['DN40', 'DN50', 'DN80'], desc: 'Control valve pneumatik flanged untuk aplikasi proses dan utility. Sudah termasuk positioner dan filter regulator, siap dipasang dan di-loop test.', specs: [['Ukuran', 'DN50 (2 inch)'], ['Rating', 'PN16'], ['Aktuator', 'Pneumatik diafragma'], ['Sinyal', '4–20 mA via positioner']] },
  { id: 3, name: 'Turbine Flowmeter DN25 untuk LPG & Bahan Bakar', cat: 'instrumentasi', price: 9250000, oldPrice: null, cond: 'Baru', stock: 6, rating: 4.7, sold: 21, weight: 5, flash: false, variants: ['DN25', 'DN40', 'DN50'], desc: 'Turbine flowmeter untuk pengukuran aliran LPG dan bahan bakar cair. Output pulse, bodi stainless, dapat dibantu proses tera ulang oleh tim kami.', specs: [['Ukuran', 'DN25 (1 inch)'], ['Output', 'Pulse'], ['Material', 'Stainless steel'], ['Akurasi', '±0,5%']] },
  { id: 4, name: 'Sparepart UFM Siraga — Seal Kit & Bearing Set', cat: 'sppbe', price: 2750000, oldPrice: 3200000, cond: 'Baru', stock: 15, rating: 4.9, sold: 48, weight: 1, flash: true, variants: ['Seal kit', 'Bearing set', 'Paket lengkap'], desc: 'Paket seal dan bearing untuk perawatan berkala unit filling machine (UFM) Siraga di SPPBE. Material tahan LPG, pemasangan bisa dibantu teknisi kami.', specs: [['Kompatibilitas', 'UFM Siraga'], ['Isi', 'Seal set + bearing'], ['Material', 'FKM / baja'], ['Garansi toko', '30 hari']] },
  { id: 5, name: 'Pressure Gauge 0–25 Bar Dial 100 mm Koneksi Bawah', cat: 'instrumentasi', price: 385000, oldPrice: 450000, cond: 'Baru', stock: 80, rating: 4.8, sold: 230, weight: 1, flash: false, variants: ['0–10 bar', '0–16 bar', '0–25 bar', '0–40 bar'], desc: 'Pressure gauge industri dial 100 mm, casing stainless, koneksi bawah 1/2 inch NPT. Sudah termasuk sertifikat kalibrasi internal.', specs: [['Dial', '100 mm'], ['Range', '0–25 bar'], ['Koneksi', '1/2" NPT bawah'], ['Casing', 'Stainless steel']] },
  { id: 6, name: 'Modul PLC Analog Input 8 Channel 4–20 mA', cat: 'elektrikal', price: 6400000, oldPrice: null, cond: 'Bekas', stock: 3, rating: 4.6, sold: 9, weight: 1, flash: false, variants: ['8 channel', '16 channel'], desc: 'Modul analog input 8 channel untuk sistem PLC, hasil copotan proyek dengan fungsi teruji di bangku tes. Cocok untuk spare part shutdown.', specs: [['Channel', '8 AI'], ['Sinyal', '4–20 mA / 0–10 V'], ['Kondisi', 'Bekas, teruji'], ['Garansi toko', '14 hari']] },
  { id: 7, name: 'Loading Hose LPG 2 Inch x 6 Meter + Coupling', cat: 'sppbe', price: 4850000, oldPrice: 5500000, cond: 'Baru', stock: 8, rating: 4.8, sold: 17, weight: 18, flash: true, variants: ['4 meter', '6 meter', '8 meter'], desc: 'Selang loading LPG tekanan tinggi lengkap dengan coupling. Setiap unit melewati hydrotest sebelum dikirim, sertifikat tes disertakan.', specs: [['Diameter', '2 inch'], ['Panjang', '6 meter'], ['Tekanan kerja', '25 bar'], ['Tes', 'Hydrotest + sertifikat']] },
  { id: 8, name: 'Gas Detector Portable 4 Gas (LEL, O2, H2S, CO)', cat: 'safety', price: 7900000, oldPrice: 8900000, cond: 'Baru', stock: 10, rating: 4.9, sold: 33, weight: 1, flash: false, variants: ['Unit saja', 'Unit + pompa sampling'], desc: 'Detektor gas portabel 4 sensor untuk pekerjaan di area SPPBE, tangki, dan ruang terbatas. Sudah dikalibrasi dan siap pakai.', specs: [['Sensor', 'LEL, O2, H2S, CO'], ['Alarm', 'Suara, getar, LED'], ['Baterai', '±24 jam'], ['Kalibrasi', 'Termasuk sertifikat']] },
  { id: 9, name: 'Pressure Transmitter 4–20 mA Range 0–16 Bar', cat: 'instrumentasi', price: 4150000, oldPrice: null, cond: 'Baru', stock: 12, rating: 4.7, sold: 26, weight: 1, flash: false, variants: ['0–10 bar', '0–16 bar', '0–25 bar'], desc: 'Pressure transmitter industri output 4–20 mA dengan display lokal. Konfigurasi range dibantu gratis sebelum pengiriman.', specs: [['Output', '4–20 mA HART'], ['Range', '0–16 bar'], ['Koneksi proses', '1/2" NPT'], ['Display', 'LCD lokal']] },
  { id: 10, name: 'Motor Listrik 3 Phase 7,5 kW 1450 rpm B3', cat: 'elektrikal', price: 11200000, oldPrice: 12800000, cond: 'Bekas', stock: 2, rating: 4.5, sold: 5, weight: 65, flash: false, variants: ['5,5 kW', '7,5 kW', '11 kW'], desc: 'Motor listrik 3 phase hasil rewinding dan pengujian lengkap (megger, no-load test). Cocok untuk pompa dan blower utility.', specs: [['Daya', '7,5 kW'], ['Putaran', '1450 rpm'], ['Mounting', 'B3 kaki'], ['Kondisi', 'Rewinding, teruji']] },
  { id: 11, name: 'Ball Valve Flanged DN80 PN16 Full Bore', cat: 'mekanikal', price: 1980000, oldPrice: 2350000, cond: 'Baru', stock: 25, rating: 4.8, sold: 64, weight: 12, flash: true, variants: ['DN50', 'DN80', 'DN100'], desc: 'Ball valve flanged full bore untuk jalur utility dan proses. Seat PTFE, bodi cast steel, tekanan kerja PN16.', specs: [['Ukuran', 'DN80 (3 inch)'], ['Rating', 'PN16'], ['Seat', 'PTFE'], ['Bodi', 'Cast steel']] },
  { id: 12, name: 'Paket APD Lapangan: Helm, Sarung Tangan, Sepatu Safety', cat: 'safety', price: 685000, oldPrice: 820000, cond: 'Baru', stock: 60, rating: 4.7, sold: 145, weight: 3, flash: false, variants: ['Ukuran 40', 'Ukuran 41', 'Ukuran 42', 'Ukuran 43'], desc: 'Paket APD dasar untuk teknisi lapangan: helm safety, sarung tangan kulit, dan sepatu safety ujung baja. Harga khusus pembelian proyek.', specs: [['Isi', 'Helm, sarung tangan, sepatu'], ['Sepatu', 'Steel toe'], ['Standar', 'SNI'], ['Min. order proyek', '10 paket']] },
  { id: 13, name: 'Kalibrator Tekanan Portable 0–700 Bar + Pompa Tangan', cat: 'tools', price: 15750000, oldPrice: null, cond: 'Baru', stock: 3, rating: 4.9, sold: 8, weight: 4, flash: false, variants: ['0–250 bar', '0–700 bar'], desc: 'Kalibrator tekanan portabel dengan pompa tangan hidrolik untuk kalibrasi pressure gauge dan transmitter di lapangan maupun workshop.', specs: [['Range', '0–700 bar'], ['Akurasi', '±0,05% FS'], ['Kelengkapan', 'Pompa, selang, adaptor'], ['Sertifikat', 'Kalibrasi pabrik']] },
  { id: 14, name: 'Evacuation Pump SPPBE — Unit Rekondisi Siap Pakai', cat: 'sppbe', price: 24500000, oldPrice: 28000000, cond: 'Bekas', stock: 1, rating: 4.6, sold: 3, weight: 85, flash: false, variants: ['Unit rekondisi'], desc: 'Evacuation pump untuk SPPBE hasil rekondisi total: seal baru, bearing baru, uji fungsi dan kebocoran lulus. Garansi workshop 3 bulan.', specs: [['Fungsi', 'Evakuasi LPG'], ['Kondisi', 'Rekondisi total'], ['Uji', 'Fungsi + kebocoran'], ['Garansi', '3 bulan workshop']] },
  { id: 15, name: 'Inverter / VSD 11 kW 380V untuk Pompa & Blower', cat: 'elektrikal', price: 8900000, oldPrice: 9900000, cond: 'Baru', stock: 5, rating: 4.7, sold: 14, weight: 9, flash: true, variants: ['7,5 kW', '11 kW', '15 kW'], desc: 'Variable speed drive 11 kW untuk pengendalian pompa dan blower. Parameter dasar dibantu setting sesuai aplikasi sebelum dikirim.', specs: [['Daya', '11 kW'], ['Input', '380V 3 phase'], ['Kontrol', 'V/F + sensorless vector'], ['Proteksi', 'IP20']] },
  { id: 16, name: 'Thermowell + RTD PT100 Head Mounted 300 mm', cat: 'instrumentasi', price: 1250000, oldPrice: 1450000, cond: 'Baru', stock: 30, rating: 4.8, sold: 52, weight: 1, flash: false, variants: ['200 mm', '300 mm', '450 mm'], desc: 'Set thermowell stainless dan sensor RTD PT100 head mounted untuk pengukuran temperatur proses. Panjang insert bisa disesuaikan.', specs: [['Sensor', 'PT100 3-wire'], ['Insert', '300 mm'], ['Material', 'SS316'], ['Koneksi', '1/2" NPT']] },
];

const REVIEWS = [
  { name: 'Budi S. — Maintenance SPPBE', stars: 5, text: 'Barang sesuai deskripsi, packing rapi, admin fast respon. Sudah dua kali order sparepart di sini.' },
  { name: 'Rina P. — Procurement', stars: 5, text: 'Bisa PO perusahaan dan invoice lengkap. Pengiriman dari Cimahi cepat, barang teruji sebelum kirim.' },
  { name: 'Agus T. — Teknisi Instrumentasi', stars: 4, text: 'Kondisi unit bekas sesuai foto dan keterangan. Dibantu setting sebelum dikirim, mantap.' },
];

const COURIERS = [
  { id: 'reguler', label: 'Reguler (2–4 hari)', perKg: 12000 },
  { id: 'express', label: 'Express (1–2 hari)', perKg: 24000 },
  { id: 'kargo', label: 'Kargo industri (3–6 hari)', perKg: 6500 },
  { id: 'ambil', label: 'Ambil sendiri di workshop Cimahi', perKg: 0 },
];

const PAYMENTS = [
  { id: 'transfer', label: 'Transfer bank' },
  { id: 'qris', label: 'QRIS' },
  { id: 'cod', label: 'COD (bayar di tempat)' },
  { id: 'po', label: 'PO perusahaan (termin)' },
];

const VOUCHERS = {
  BKTNEW10: { label: 'Diskon 10% untuk pembeli baru', type: 'percent', value: 10 },
  GRATISONGKIR: { label: 'Gratis ongkir', type: 'shipping', value: 100 },
};

const rp = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');

// Status pesanan di database (tabel orders) + label Bahasa Indonesia.
const ORDER_STATUSES = [
  { id: 'menunggu_pembayaran', label: 'Menunggu pembayaran' },
  { id: 'diproses', label: 'Diproses' },
  { id: 'dikirim', label: 'Dikirim' },
  { id: 'selesai', label: 'Selesai' },
  { id: 'dibatalkan', label: 'Dibatalkan' },
];
const orderStatusLabel = (id) => ORDER_STATUSES.find((x) => x.id === id)?.label || id;

// Normalisasi nomor HP Indonesia menjadi format wa.me (62...).
const normalizeWa = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  return digits;
};

// Tautan WhatsApp ke admin berisi detail pesanan terformat rapi.
// order = bentuk lokal aplikasi {id, items, total, buyer, payment, courier}.
function orderWaLink(order) {
  const lines = [
    `Halo Admin BKT Trade, saya baru membuat pesanan ${order.id}.`,
    '',
    `Nama: ${order.buyer.name}`,
    ...(order.buyer.company ? [`Perusahaan: ${order.buyer.company}`] : []),
    `WhatsApp: ${order.buyer.phone}`,
    '',
    'Barang:',
    ...order.items.map((i) => `- ${i.name} (${i.variant}) x ${i.qty} = ${rp(i.price * i.qty)}`),
    '',
    `Subtotal: ${rp(order.subtotal ?? order.total)}`,
    ...(order.discount ? [`Diskon voucher: -${rp(order.discount)}`] : []),
    `Ongkir (${order.courier}): ${order.shipping === 0 ? 'Gratis' : rp(order.shipping)}`,
    `Total bayar: ${rp(order.total)}`,
    `Metode pembayaran: ${order.payment}`,
    '',
    `Alamat kirim: ${order.buyer.address}, ${order.buyer.city}${order.buyer.postal ? ' ' + order.buyer.postal : ''}`,
    ...(order.buyer.note ? [`Catatan: ${order.buyer.note}`] : []),
    '',
    'Mohon info langkah pembayaran dan proses selanjutnya. Terima kasih.',
  ];
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}
const discountPct = (p) => (p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);

/* Visual produk: placeholder SVG orisinal per kategori (tanpa gambar eksternal).
   Produk hasil unggahan penjual memakai foto dari FileReader (p.photo). */
function ProductVisual({ product, large }) {
  if (product.photo) return <img className="pvisual-img" src={product.photo} alt={product.name} />;
  const hues = { instrumentasi: 210, elektrikal: 38, sppbe: 14, mekanikal: 160, safety: 46, tools: 262 };
  const h = hues[product.cat] ?? 210;
  const initials = product.name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <svg className="pvisual" viewBox="0 0 400 300" role="img" aria-label={product.name} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`g${product.id}${large ? 'L' : ''}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={`hsl(${h} 65% 32%)`} />
          <stop offset="100%" stopColor={`hsl(${(h + 40) % 360} 70% 18%)`} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#g${product.id}${large ? 'L' : ''})`} />
      <circle cx="330" cy="52" r="90" fill="rgba(255,255,255,0.08)" />
      <circle cx="52" cy="262" r="70" fill="rgba(255,255,255,0.06)" />
      <g stroke="rgba(255,255,255,0.35)" strokeWidth="3" fill="none">
        <circle cx="200" cy="138" r="58" />
        <circle cx="200" cy="138" r="34" />
        <path d="M200 80v-26M200 222v-26M142 138h-26M284 138h-26" />
      </g>
      <text x="200" y="156" textAnchor="middle" fontSize="44" fontWeight="800" fill="#fff" fontFamily="inherit">{initials}</text>
      <text x="200" y="252" textAnchor="middle" fontSize="19" fontWeight="600" fill="rgba(255,255,255,0.85)" fontFamily="inherit">{catLabel(product.cat)}</text>
    </svg>
  );
}

function Stars({ value }) {
  return (
    <span className="stars" aria-label={`Rating ${value} dari 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <FaStar key={i} className={i <= Math.round(value) ? 'star on' : 'star'} />
      ))}
    </span>
  );
}

function useCountdown() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now); end.setHours(23, 59, 59, 999);
      setLeft(Math.max(0, Math.floor((end - now) / 1000)));
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(left / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
}

export default function App() {
  const [products, setProducts] = useState(PRODUCTS);
  const [view, setView] = useState('home'); // home | checkout | order-success | orders | invoice | sell | manage | manage-orders | admin-login
  const [query, setQuery] = useState('');
  const [showSuggest, setShowSuggest] = useState(false);
  const [cat, setCat] = useState('semua');
  const [cond, setCond] = useState('semua');
  const [maxPrice, setMaxPrice] = useState(50000000);
  const [sort, setSort] = useState('terlaris');
  const [detail, setDetail] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [showWishlist, setShowWishlist] = useState(false);
  const [cart, setCart] = useState([]); // {id, variant, qty}
  const [showCart, setShowCart] = useState(false);
  const [voucher, setVoucher] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [orders, setOrders] = useState([]);
  const [lastOrder, setLastOrder] = useState(null); // pesanan barusan, untuk layar sukses checkout
  const [invoice, setInvoice] = useState(null); // { data, back } invoice yang sedang dibuka + view tujuan tombol kembali
  const [toast, setToast] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [pinAdmin, setPinAdmin] = useState(() => {
    try { return sessionStorage.getItem('bkt-admin') === '1'; } catch { return false; }
  });
  // Sesi login admin Supabase Auth (hanya relevan bila backend tersambung).
  const [session, setSession] = useState(null);
  // Status katalog: 'contoh' (lokal/demo) | 'memuat' | 'database' |
  // 'database-kosong' (tabel kosong, tampil contoh) | 'gagal' (gagal muat, tampil contoh)
  const [catalogState, setCatalogState] = useState(backendReady ? 'memuat' : 'contoh');
  const isAdmin = backendReady ? Boolean(session) : pinAdmin;
  const countdown = useCountdown();
  const toastTimer = useRef(null);

  const notify = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  };

  const openInvoice = (data, back) => { setInvoice({ data, back }); setView('invoice'); window.scrollTo({ top: 0 }); };

  const byId = (id) => products.find((p) => p.id === id);
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartWeight = cart.reduce((s, i) => s + (byId(i.id)?.weight || 1) * i.qty, 0);
  const subtotal = cart.reduce((s, i) => s + (byId(i.id)?.price || 0) * i.qty, 0);
  const voucherDiscount = appliedVoucher?.type === 'percent' ? Math.round(subtotal * appliedVoucher.value / 100) : 0;

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products.filter((p) => p.name.toLowerCase().includes(q) || catLabel(p.cat).toLowerCase().includes(q)).slice(0, 6);
  }, [query, products]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = products.filter((p) =>
      (cat === 'semua' || p.cat === cat) &&
      (cond === 'semua' || p.cond === cond) &&
      p.price <= maxPrice &&
      (!q || p.name.toLowerCase().includes(q) || catLabel(p.cat).toLowerCase().includes(q)));
    const sorters = {
      terlaris: (a, b) => b.sold - a.sold,
      'harga-naik': (a, b) => a.price - b.price,
      'harga-turun': (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
    };
    return [...list].sort(sorters[sort]);
  }, [products, cat, cond, maxPrice, sort, query]);

  const toggleWish = (id) => {
    setWishlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));
    notify(wishlist.includes(id) ? 'Dihapus dari wishlist' : 'Ditambahkan ke wishlist');
  };

  const addToCart = (product, variant, qty, openDrawer = true) => {
    if (product.stock <= 0) { notify('Stok barang ini habis'); return; }
    setCart((c) => {
      const idx = c.findIndex((i) => i.id === product.id && i.variant === variant);
      if (idx >= 0) {
        const next = [...c];
        next[idx] = { ...next[idx], qty: Math.min(product.stock, next[idx].qty + qty) };
        return next;
      }
      return [...c, { id: product.id, variant, qty }];
    });
    notify(`${product.name.slice(0, 42)}… masuk keranjang`);
    if (openDrawer) setShowCart(true);
  };

  const buyNow = (product, variant, qty) => {
    addToCart(product, variant, qty, false);
    setDetail(null);
    setView('checkout');
    window.scrollTo({ top: 0 });
  };

  const goHome = () => { setView('home'); window.scrollTo({ top: 0 }); };

  // Kunci scroll body saat drawer/modal terbuka (penting di mobile).
  const anyOverlay = Boolean(detail || showCart || showWishlist || showChat);
  useEffect(() => {
    document.body.style.overflow = anyOverlay ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [anyOverlay]);

  // Muat katalog dari database (hanya produk aktif, terbaru dulu).
  // Tabel kosong / gagal muat -> tetap tampil katalog contoh + banner penjelasan.
  const loadProducts = async () => {
    if (!backendReady) return;
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (error) { setCatalogState('gagal'); return; }
    if (!data || data.length === 0) { setProducts(PRODUCTS); setCatalogState('database-kosong'); return; }
    setProducts(data.map(mapProductRow));
    setCatalogState('database');
  };

  useEffect(() => { loadProducts(); }, []);

  // Pantau sesi login admin Supabase Auth.
  useEffect(() => {
    if (!backendReady) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const logoutAdmin = async () => {
    if (backendReady) await supabase.auth.signOut();
    try { sessionStorage.removeItem('bkt-admin'); } catch {}
    setPinAdmin(false);
    goHome();
    notify('Sudah keluar dari mode admin');
  };

  // Aktivasi mode admin lewat ?admin=1:
  // backend tersambung -> form login email+password; belum -> PIN demo.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === '1') {
      window.history.replaceState({}, '', window.location.pathname);
      if (backendReady) {
        // Login asli Supabase Auth; bila sudah ada sesi, langsung mode admin.
        supabase.auth.getSession().then(({ data }) => {
          if (data.session) notify('Mode admin aktif — tombol Jual Barang tampil');
          else { setView('admin-login'); window.scrollTo({ top: 0 }); }
        });
      } else if (!pinAdmin) {
        const pin = window.prompt('Mode admin BKT Trade (demo, backend belum tersambung) — masukkan PIN:');
        if (pin === ADMIN_PIN) {
          try { sessionStorage.setItem('bkt-admin', '1'); } catch {}
          setPinAdmin(true);
          notify('Mode admin demo aktif — tombol Jual Barang tampil');
        } else if (pin !== null) {
          notify('PIN salah, mode admin tidak aktif');
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goCategories = () => {
    setView('home');
    setTimeout(() => document.getElementById('kategori')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <button className="logo" onClick={goHome} aria-label="BKT Trade — beranda">
            <img className="logo-img" src={bktLogo} alt="Logo resmi BKT — CV. Bhatara Kresna Tunggal" />
            <span className="logo-text">Trade<small>CV. Bhatara Kresna Tunggal</small></span>
          </button>
          <div className="search-wrap">
            <FaSearch className="search-icon" />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setShowSuggest(true); }}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
              placeholder="Cari flowmeter, control valve, sparepart UFM…"
              aria-label="Cari produk"
            />
            {showSuggest && suggestions.length > 0 && (
              <div className="suggest">
                {suggestions.map((p) => (
                  <button key={p.id} onMouseDown={() => { setDetail(p); setShowSuggest(false); }}>
                    <FaSearch /> <span>{p.name}</span> <b>{rp(p.price)}</b>
                  </button>
                ))}
              </div>
            )}
          </div>
          <nav className="header-actions">
            <button className="icon-btn" onClick={() => setShowWishlist(true)} aria-label="Wishlist">
              <FaHeart />{wishlist.length > 0 && <span className="badge">{wishlist.length}</span>}
            </button>
            <button className="icon-btn" onClick={() => setShowCart(true)} aria-label="Keranjang">
              <FaShoppingCart />{cartCount > 0 && <span className="badge">{cartCount}</span>}
            </button>
            {isAdmin && (
              <>
                <button className="btn btn-green sell-btn" onClick={() => { setView('sell'); window.scrollTo({ top: 0 }); }}>
                  <FaStore /> Jual Barang
                </button>
                <button className="btn btn-outline sell-btn" onClick={() => { setView('manage'); window.scrollTo({ top: 0 }); }}>
                  <FaCog /> Kelola Barang
                </button>
                <button className="btn btn-outline sell-btn" onClick={() => { setView('manage-orders'); window.scrollTo({ top: 0 }); }}>
                  <FaClipboardList /> Kelola Pesanan
                </button>
                <button className="icon-btn" onClick={logoutAdmin} aria-label="Keluar admin" title="Keluar admin">
                  <FaSignOutAlt />
                </button>
              </>
            )}
          </nav>
        </div>
        {isAdmin && (
          <nav className="admin-mobile-bar" aria-label="Menu admin">
            <button className={view === 'sell' ? 'active' : ''} onClick={() => { setView('sell'); window.scrollTo({ top: 0 }); }}>
              <FaStore /><span>Jual Barang</span>
            </button>
            <button className={view === 'manage' ? 'active' : ''} onClick={() => { setView('manage'); window.scrollTo({ top: 0 }); }}>
              <FaCog /><span>Kelola Barang</span>
            </button>
            <button className={view === 'manage-orders' ? 'active' : ''} onClick={() => { setView('manage-orders'); window.scrollTo({ top: 0 }); }}>
              <FaClipboardList /><span>Kelola Pesanan</span>
            </button>
          </nav>
        )}
      </header>

      {view === 'home' && (
        <main>
          <section className="hero">
            <div className="hero-inner">
              <div>
                <p className="eyebrow">Marketplace industri dari Cimahi, Jawa Barat</p>
                <h1>Jual beli barang industri, langsung dari ahlinya.</h1>
                <p className="hero-sub">
                  Instrumentasi, elektrikal, sparepart SPPBE &amp; LPG, valve, safety, dan tools kalibrasi —
                  barang baru maupun bekas teruji dari tim engineering CV. Bhatara Kresna Tunggal sejak 2016.
                </p>
                <div className="hero-points">
                  <span><FaShieldAlt /> Barang teruji sebelum kirim</span>
                  <span><FaTruck /> Kirim ke seluruh Indonesia</span>
                  <span><FaClipboardList /> Bisa PO perusahaan</span>
                </div>
              </div>
              <div className="hero-card">
                <FaIndustry />
                <b>Butuh barang yang tidak ada di katalog?</b>
                <p>Tim kami melayani pengadaan dan fabrikasi sesuai kebutuhan proyek Anda.</p>
                <button className="btn btn-green" onClick={() => setShowChat(true)}><FaComments /> Chat Admin</button>
              </div>
            </div>
          </section>

          {catalogState !== 'database' && (
            <div className="notice" role="note">
              <FaTags />{' '}
              {catalogState === 'memuat' && <>Memuat katalog dari database…</>}
              {catalogState === 'contoh' && <><b>Mode demo:</b> backend Supabase belum tersambung, katalog di bawah ini masih <b>data contoh</b>. Pasang env VITE_SUPABASE_URL &amp; VITE_SUPABASE_ANON_KEY di Vercel lalu Redeploy agar katalog resmi dari database tampil (panduan di README).</>}
              {catalogState === 'database-kosong' && <><b>Katalog resmi belum diisi:</b> database sudah tersambung tapi belum ada produk aktif, jadi yang tampil masih <b>data contoh</b>. Admin bisa memasang barang lewat mode admin (?admin=1).</>}
              {catalogState === 'gagal' && <><b>Gagal memuat katalog dari database,</b> sementara yang tampil <b>data contoh</b>. Coba refresh halaman; bila tetap gagal, periksa env Supabase di Vercel dan skema database (README).</>}
            </div>
          )}

          <section className="section" id="kategori">
            <div className="cat-grid">
              <button className={cat === 'semua' ? 'cat-card active' : 'cat-card'} onClick={() => setCat('semua')}>
                <FaThLarge /><span>Semua</span>
              </button>
              {CATEGORIES.map((c) => (
                <button key={c.id} className={cat === c.id ? 'cat-card active' : 'cat-card'} onClick={() => setCat(c.id)}>
                  <c.icon /><span>{c.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="section flash">
            <div className="flash-head">
              <h2><FaBolt /> Flash Sale Hari Ini</h2>
              <span className="countdown">Berakhir dalam <b>{countdown}</b></span>
            </div>
            <div className="flash-row">
              {products.filter((p) => p.flash).map((p) => (
                <ProductCard key={p.id} p={p} wished={wishlist.includes(p.id)}
                  onOpen={() => setDetail(p)} onWish={() => toggleWish(p.id)}
                  onAdd={() => addToCart(p, p.variants[0], 1)} compact />
              ))}
            </div>
          </section>

          <section className="section">
            <div className="catalog-head">
              <h2>{cat === 'semua' ? 'Semua Produk' : catLabel(cat)} <small>({visible.length} barang)</small></h2>
              <div className="filters">
                <label>Kondisi
                  <select value={cond} onChange={(e) => setCond(e.target.value)}>
                    <option value="semua">Semua</option><option>Baru</option><option>Bekas</option>
                  </select>
                </label>
                <label>Harga maks. <b>{rp(maxPrice)}</b>
                  <input type="range" min="500000" max="50000000" step="500000" value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))} />
                </label>
                <label>Urutkan
                  <select value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="terlaris">Terlaris</option>
                    <option value="harga-naik">Harga terendah</option>
                    <option value="harga-turun">Harga tertinggi</option>
                    <option value="rating">Rating tertinggi</option>
                  </select>
                </label>
              </div>
            </div>
            {visible.length === 0 ? (
              <div className="empty"><FaBoxOpen /><p>Tidak ada barang yang cocok dengan filter. Coba longgarkan filter atau kata kunci lain.</p></div>
            ) : (
              <div className="grid">
                {visible.map((p) => (
                  <ProductCard key={p.id} p={p} wished={wishlist.includes(p.id)}
                    onOpen={() => setDetail(p)} onWish={() => toggleWish(p.id)}
                    onAdd={() => addToCart(p, p.variants[0], 1)} />
                ))}
              </div>
            )}
          </section>
        </main>
      )}

      {view === 'checkout' && (
        <Checkout cart={cart} byId={byId} subtotal={subtotal} weight={cartWeight}
          voucherDiscount={voucherDiscount} appliedVoucher={appliedVoucher}
          onBack={goHome}
          onDone={(order) => {
            setOrders((o) => [order, ...o]); setLastOrder(order); setCart([]); setAppliedVoucher(null); setVoucher(''); setView('order-success'); window.scrollTo({ top: 0 });
            if (backendReady) {
              // Trigger database sudah mengurangi stok & menambah terjual
              // saat pesanan tercatat; muat ulang katalog agar tampil terbaru.
              if (order.recorded) loadProducts();
            } else {
              // Mode demo: kurangi stok & tambah terjual katalog lokal sesi ini.
              setProducts((list) => list.map((p) => {
                const bought = order.items
                  .filter((i) => String(i.product_id) === String(p.id))
                  .reduce((sum, i) => sum + i.qty, 0);
                return bought ? { ...p, stock: Math.max(0, p.stock - bought), sold: p.sold + bought } : p;
              }));
            }
          }} />
      )}

      {view === 'order-success' && lastOrder && (
        <CheckoutSuccess order={lastOrder} onShop={goHome}
          onInvoice={() => openInvoice(localOrderToInvoice(lastOrder), 'order-success')}
          onOrders={() => { setView('orders'); window.scrollTo({ top: 0 }); }} />
      )}

      {view === 'invoice' && invoice && (
        <Invoice data={invoice.data}
          onBack={() => { setView(invoice.back); window.scrollTo({ top: 0 }); }} />
      )}

      {view === 'orders' && (
        <Orders orders={orders} setOrders={setOrders} onShop={goHome} notify={notify}
          onInvoice={(o) => openInvoice(localOrderToInvoice(o), 'orders')} />
      )}

      {view === 'admin-login' && backendReady && !session && (
        <AdminLogin onBack={goHome} onDone={() => {
          notify('Login admin berhasil — tombol Jual Barang tampil');
          goHome();
        }} />
      )}

      {view === 'sell' && isAdmin && (
        <SellForm onBack={goHome} notify={notify} onPublish={async (p) => {
          if (backendReady) {
            // Barang sudah tersimpan di database oleh SellForm; muat ulang
            // katalog agar langsung tayang untuk semua pengunjung.
            await loadProducts();
            notify('Barang berhasil dipublish dan sudah tayang di katalog untuk semua pengunjung');
          } else {
            setProducts((list) => [p, ...list]);
            notify('Mode demo: barang tampil di katalog browser ini saja (backend belum tersambung)');
          }
          goHome();
        }} />
      )}

      {view === 'manage' && isAdmin && (
        <ManageProducts onBack={goHome} notify={notify} onChanged={loadProducts}
          localProducts={products} setLocalProducts={setProducts}
          onNavigate={(v) => { setView(v); window.scrollTo({ top: 0 }); }} />
      )}

      {view === 'manage-orders' && isAdmin && (
        <ManageOrders onBack={goHome} notify={notify}
          onInvoice={(row) => openInvoice(rowToInvoice(row), 'manage-orders')}
          localOrders={orders} setLocalOrders={setOrders}
          onNavigate={(v) => { setView(v); window.scrollTo({ top: 0 }); }} />
      )}

      <footer className="footer">
        <div className="footer-inner">
          <div>
            <div className="logo footer-logo"><img className="logo-img footer-logo-img" src={bktLogo} alt="Logo resmi BKT" /><span className="logo-text">Trade</span></div>
            <p>Marketplace barang industri CV. Bhatara Kresna Tunggal — instrument, electrical, engineering &amp; service sejak 2016.</p>
          </div>
          <div>
            <h4>Alamat</h4>
            <p><FaMapMarkerAlt /> Jl. Pasir Kumeli, Kota Cimahi, Jawa Barat 40511</p>
            <p><a href="https://bhatarakresnatunggal.vercel.app/" target="_blank" rel="noreferrer">Web perusahaan <FaChevronRight /></a></p>
          </div>
          <div>
            <h4>Bantuan</h4>
            <button className="footer-link" onClick={() => setShowChat(true)}>Chat admin</button>
            <button className="footer-link" onClick={() => { setView('orders'); window.scrollTo({ top: 0 }); }}>Pesanan saya</button>
            {isAdmin && <button className="footer-link" onClick={() => { setView('sell'); window.scrollTo({ top: 0 }); }}>Jual barang (admin)</button>}
            {isAdmin && <button className="footer-link" onClick={() => { setView('manage'); window.scrollTo({ top: 0 }); }}>Kelola barang (admin)</button>}
            {isAdmin && <button className="footer-link" onClick={() => { setView('manage-orders'); window.scrollTo({ top: 0 }); }}>Kelola pesanan (admin)</button>}
            {isAdmin && <button className="footer-link" onClick={logoutAdmin}>Keluar admin</button>}
          </div>
        </div>
        <p className="copyright">© {new Date().getFullYear()} CV. Bhatara Kresna Tunggal.{catalogState !== 'database' ? ' Katalog contoh — harga & stok resmi menyusul.' : ''}</p>
      </footer>

      <nav className="bottom-nav" aria-label="Navigasi bawah">
        <button className={view === 'home' ? 'active' : ''} onClick={goHome}><FaHome /><span>Beranda</span></button>
        <button onClick={goCategories}><FaThLarge /><span>Kategori</span></button>
        {isAdmin
          ? <button className={view === 'sell' ? 'active' : ''} onClick={() => { setView('sell'); window.scrollTo({ top: 0 }); }}><FaStore /><span>Jual</span></button>
          : <button onClick={() => setShowWishlist(true)}><FaHeart /><span>Wishlist</span></button>}
        <button className={view === 'orders' ? 'active' : ''} onClick={() => { setView('orders'); window.scrollTo({ top: 0 }); }}><FaClipboardList /><span>Pesanan</span></button>
        <button onClick={() => setShowChat(true)}><FaComments /><span>Chat</span></button>
      </nav>

      {detail && (
        <ProductDetail p={detail} wished={wishlist.includes(detail.id)}
          onClose={() => setDetail(null)} onWish={() => toggleWish(detail.id)}
          onAdd={addToCart} onBuy={buyNow} />
      )}

      {showWishlist && (
        <Drawer title="Wishlist" onClose={() => setShowWishlist(false)}>
          {wishlist.length === 0 ? <p className="muted">Wishlist masih kosong. Ketuk ikon hati pada produk untuk menyimpannya.</p> :
            wishlist.map((id) => { const p = byId(id); if (!p) return null; return (
              <div className="line-item" key={id}>
                <div className="line-thumb"><ProductVisual product={p} /></div>
                <div className="line-info"><b>{p.name}</b><span>{rp(p.price)}</span></div>
                <div className="line-actions">
                  <button className="btn btn-green btn-sm" onClick={() => addToCart(p, p.variants[0], 1)}>+ Keranjang</button>
                  <button className="icon-btn danger" onClick={() => toggleWish(id)} aria-label="Hapus dari wishlist"><FaTrashAlt /></button>
                </div>
              </div>); })}
        </Drawer>
      )}

      {showCart && (
        <CartDrawer cart={cart} setCart={setCart} byId={byId} subtotal={subtotal}
          voucher={voucher} setVoucher={setVoucher}
          appliedVoucher={appliedVoucher} setAppliedVoucher={setAppliedVoucher}
          voucherDiscount={voucherDiscount} notify={notify}
          onClose={() => setShowCart(false)}
          onCheckout={() => { setShowCart(false); setView('checkout'); window.scrollTo({ top: 0 }); }} />
      )}

      {showChat && (
        <ChatDrawer products={products} onClose={() => setShowChat(false)}
          onOpenProduct={(p) => { setShowChat(false); setDetail(p); }} />
      )}

      {toast && <div className="toast"><FaCheckCircle /> {toast}</div>}
    </div>
  );
}

function ProductCard({ p, wished, onOpen, onWish, onAdd, compact }) {
  const pct = discountPct(p);
  return (
    <article className={compact ? 'card compact' : 'card'}>
      <button className="card-visual" onClick={onOpen} aria-label={`Lihat ${p.name}`}>
        <ProductVisual product={p} />
        {pct > 0 && <span className="disc-badge">-{pct}%</span>}
        <span className={p.cond === 'Baru' ? 'cond-badge baru' : 'cond-badge bekas'}>{p.cond}</span>
      </button>
      <button className={wished ? 'wish-btn wished' : 'wish-btn'} onClick={onWish} aria-label="Wishlist"><FaHeart /></button>
      <div className="card-body">
        <button className="card-name" onClick={onOpen}>{p.name}</button>
        <div className="card-price">{rp(p.price)}{p.oldPrice && <s>{rp(p.oldPrice)}</s>}</div>
        <div className="card-meta"><Stars value={p.rating} /> {p.rating.toFixed(1)} · Terjual {p.sold}</div>
        <div className="card-meta"><FaMapMarkerAlt /> Cimahi · Stok {p.stock}</div>
        <button className="btn btn-green btn-block" onClick={onAdd} disabled={p.stock === 0}>
          <FaShoppingCart /> {p.stock === 0 ? 'Stok habis' : 'Masukkan Keranjang'}
        </button>
      </div>
    </article>
  );
}

function Drawer({ title, onClose, children }) {
  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label={title}>
        <div className="drawer-head"><h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><FaTimes /></button></div>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}

function ProductDetail({ p, wished, onClose, onWish, onAdd, onBuy }) {
  const [variant, setVariant] = useState(p.variants[0]);
  const [qty, setQty] = useState(1);
  const pct = discountPct(p);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={p.name}>
        <button className="icon-btn modal-close" onClick={onClose} aria-label="Tutup"><FaTimes /></button>
        <div className="detail-grid">
          <div className="detail-visual"><ProductVisual product={p} large /></div>
          <div className="detail-info">
            <p className="eyebrow">{catLabel(p.cat)} · {p.cond}</p>
            <h2>{p.name}</h2>
            <div className="card-meta"><Stars value={p.rating} /> {p.rating.toFixed(1)} · Terjual {p.sold} · <FaMapMarkerAlt /> Cimahi</div>
            <div className="detail-price">{rp(p.price)}{p.oldPrice && <><s>{rp(p.oldPrice)}</s><span className="disc-badge inline">-{pct}%</span></>}</div>
            <p className="muted">{p.desc}</p>
            <div className="field"><label>Varian</label>
              <div className="chip-row">
                {p.variants.map((v) => (
                  <button key={v} className={variant === v ? 'chip active' : 'chip'} onClick={() => setVariant(v)}>{v}</button>
                ))}
              </div>
            </div>
            <div className="field"><label>Jumlah (stok {p.stock})</label>
              <div className="qty">
                <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Kurangi"><FaMinus /></button>
                <input type="number" min="1" max={p.stock} value={qty}
                  onChange={(e) => setQty(Math.max(1, Math.min(p.stock, Number(e.target.value) || 1)))} />
                <button onClick={() => setQty(Math.min(p.stock, qty + 1))} aria-label="Tambah"><FaPlus /></button>
              </div>
            </div>
            <div className="detail-actions">
              <button className="btn btn-outline" disabled={p.stock <= 0} onClick={() => onAdd(p, variant, qty)}><FaShoppingCart /> {p.stock <= 0 ? 'Stok habis' : 'Masukkan Keranjang'}</button>
              <button className="btn btn-green" disabled={p.stock <= 0} onClick={() => onBuy(p, variant, qty)}>{p.stock <= 0 ? 'Stok habis' : 'Beli Sekarang'}</button>
              <button className={wished ? 'icon-btn wished' : 'icon-btn'} onClick={onWish} aria-label="Wishlist"><FaHeart /></button>
            </div>
            <h4>Spesifikasi</h4>
            <table className="spec"><tbody>
              {p.specs.map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}
              <tr><th>Berat kirim</th><td>{p.weight} kg</td></tr>
            </tbody></table>
            <h4>Ulasan pembeli</h4>
            {REVIEWS.map((r) => (
              <div className="review" key={r.name}><b>{r.name}</b> <Stars value={r.stars} /><p>{r.text}</p></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CartDrawer({ cart, setCart, byId, subtotal, voucher, setVoucher, appliedVoucher, setAppliedVoucher, voucherDiscount, notify, onClose, onCheckout }) {
  const applyVoucher = () => {
    const code = voucher.trim().toUpperCase();
    if (VOUCHERS[code]) { setAppliedVoucher({ code, ...VOUCHERS[code] }); notify(`Voucher ${code} dipakai: ${VOUCHERS[code].label}`); }
    else notify('Kode voucher tidak dikenal. Coba BKTNEW10 atau GRATISONGKIR.');
  };
  const setQty = (idx, qty) => setCart((c) => c.map((i, j) => (j === idx ? { ...i, qty } : i)).filter((i) => i.qty > 0));
  return (
    <Drawer title={`Keranjang (${cart.reduce((s, i) => s + i.qty, 0)})`} onClose={onClose}>
      {cart.length === 0 ? <p className="muted">Keranjang masih kosong.</p> : (
        <>
          {cart.map((item, idx) => { const p = byId(item.id); if (!p) return null; return (
            <div className="line-item" key={`${item.id}-${item.variant}`}>
              <div className="line-thumb"><ProductVisual product={p} /></div>
              <div className="line-info">
                <b>{p.name}</b><span className="muted">{item.variant}</span><span>{rp(p.price * item.qty)}</span>
                <div className="qty small">
                  <button onClick={() => setQty(idx, item.qty - 1)} aria-label="Kurangi"><FaMinus /></button>
                  <span>{item.qty}</span>
                  <button onClick={() => setQty(idx, Math.min(p.stock, item.qty + 1))} aria-label="Tambah"><FaPlus /></button>
                </div>
              </div>
              <button className="icon-btn danger" onClick={() => setQty(idx, 0)} aria-label="Hapus"><FaTrashAlt /></button>
            </div>); })}
          <div className="voucher-row">
            <FaTicketAlt />
            <input value={voucher} onChange={(e) => setVoucher(e.target.value)} placeholder="Kode voucher (BKTNEW10 / GRATISONGKIR)" />
            <button className="btn btn-outline btn-sm" onClick={applyVoucher}>Pakai</button>
          </div>
          {appliedVoucher && <p className="voucher-ok"><FaCheckCircle /> {appliedVoucher.code}: {appliedVoucher.label}
            <button className="link-btn" onClick={() => setAppliedVoucher(null)}>batalkan</button></p>}
          <div className="summary">
            <div><span>Subtotal</span><b>{rp(subtotal)}</b></div>
            {voucherDiscount > 0 && <div><span>Diskon voucher</span><b className="green">-{rp(voucherDiscount)}</b></div>}
            <div><span>Ongkir</span><span className="muted">dihitung saat checkout</span></div>
          </div>
          <button className="btn btn-green btn-block btn-lg" onClick={onCheckout}>Checkout</button>
        </>
      )}
    </Drawer>
  );
}

function Checkout({ cart, byId, subtotal, weight, voucherDiscount, appliedVoucher, onBack, onDone }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', company: '', address: '', city: '', postal: '', note: '' });
  const [courier, setCourier] = useState(COURIERS[0].id);
  const [payment, setPayment] = useState(PAYMENTS[0].id);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const courierObj = COURIERS.find((c) => c.id === courier);
  const rawShipping = courierObj.perKg * Math.max(1, Math.ceil(weight));
  const shipping = appliedVoucher?.type === 'shipping' ? 0 : rawShipping;
  const total = subtotal - voucherDiscount + shipping;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.address || !form.city) { setError('Nama, nomor HP, alamat, dan kota wajib diisi.'); return; }
    if (cart.length === 0) { setError('Keranjang kosong.'); return; }
    const order = {
      id: 'BKT-' + Date.now().toString().slice(-8) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
      date: new Date().toLocaleString('id-ID'),
      items: cart.map((i) => ({
        product_id: String(i.id), name: byId(i.id)?.name, variant: i.variant,
        qty: i.qty, price: byId(i.id)?.price, subtotal: (byId(i.id)?.price || 0) * i.qty,
      })),
      subtotal, discount: voucherDiscount, total, shipping, courier: courierObj.label,
      payment: PAYMENTS.find((p) => p.id === payment).label,
      voucher: appliedVoucher?.code || null,
      buyer: form, status: 0, recorded: false, recordError: '',
    };
    if (backendReady) {
      // Catat pesanan ke tabel orders. Publik hanya boleh INSERT (RLS),
      // jadi tidak memakai .select() sesudahnya. Bila gagal, pesanan
      // tetap dibuat lokal dan pembeli diarahkan ke WhatsApp — tidak
      // pura-pura tercatat.
      setBusy(true);
      setError('');
      const noteParts = [
        form.company ? `Perusahaan: ${form.company}` : '',
        form.note || '',
      ].filter(Boolean);
      const { error: insErr } = await supabase.from('orders').insert({
        order_code: order.id,
        customer_name: form.name.trim(),
        customer_whatsapp: form.phone.trim(),
        customer_email: form.email.trim() || null,
        address: form.address.trim(),
        city: form.city.trim(),
        postal_code: form.postal.trim() || null,
        note: noteParts.join(' | ') || null,
        items: order.items,
        subtotal, shipping_cost: shipping, discount: voucherDiscount, total,
        courier: courierObj.label, payment_method: order.payment,
        voucher: order.voucher, status: 'menunggu_pembayaran',
      });
      setBusy(false);
      if (insErr) {
        order.recordError = insErr.message;
      } else {
        order.recorded = true;
      }
    }
    onDone(order);
  };

  if (cart.length === 0) return (
    <main className="section narrow"><div className="empty"><FaBoxOpen /><p>Keranjang kosong, belum ada yang bisa di-checkout.</p>
      <button className="btn btn-green" onClick={onBack}>Kembali belanja</button></div></main>
  );

  return (
    <main className="section narrow">
      <h2>Checkout</h2>
      <form className="checkout-grid" onSubmit={submit}>
        <div className="panel">
          <h3>Alamat pengiriman</h3>
          <label>Nama penerima *<input value={form.name} onChange={set('name')} placeholder="Nama lengkap" /></label>
          <label>Nomor HP / WhatsApp *<input value={form.phone} onChange={set('phone')} placeholder="08xxxxxxxxxx" inputMode="tel" /></label>
          <label>Perusahaan (opsional, untuk PO)<input value={form.company} onChange={set('company')} placeholder="PT / CV …" /></label>
          <label>Email (opsional, untuk invoice)<input type="email" value={form.email} onChange={set('email')} placeholder="nama@perusahaan.id" /></label>
          <label>Alamat lengkap *<textarea value={form.address} onChange={set('address')} rows="3" placeholder="Jalan, nomor, RT/RW, kelurahan, kecamatan" /></label>
          <div className="two-col">
            <label>Kota / Kabupaten *<input value={form.city} onChange={set('city')} placeholder="Kota tujuan" /></label>
            <label>Kode pos<input value={form.postal} onChange={set('postal')} placeholder="40511" inputMode="numeric" /></label>
          </div>
          <label>Catatan (opsional)<input value={form.note} onChange={set('note')} placeholder="Mis. kirim jam kerja, titip satpam" /></label>

          <h3>Pengiriman <small className="muted">(total berat {weight} kg)</small></h3>
          {COURIERS.map((c) => (
            <label key={c.id} className="radio-row">
              <input type="radio" name="courier" checked={courier === c.id} onChange={() => setCourier(c.id)} />
              <span>{c.label}</span><b>{c.perKg === 0 ? 'Gratis' : rp(c.perKg * Math.max(1, Math.ceil(weight)))}</b>
            </label>
          ))}

          <h3>Metode pembayaran</h3>
          {PAYMENTS.map((p) => (
            <label key={p.id} className="radio-row">
              <input type="radio" name="payment" checked={payment === p.id} onChange={() => setPayment(p.id)} />
              <span>{p.label}</span>
            </label>
          ))}
          {error && <p className="error">{error}</p>}
        </div>

        <div className="panel summary-panel">
          <h3>Ringkasan pesanan</h3>
          {cart.map((i) => { const p = byId(i.id); return p && (
            <div className="summary-line" key={`${i.id}-${i.variant}`}>
              <span>{p.name} <small className="muted">({i.variant}) × {i.qty}</small></span><b>{rp(p.price * i.qty)}</b>
            </div>); })}
          <div className="summary">
            <div><span>Subtotal</span><b>{rp(subtotal)}</b></div>
            {voucherDiscount > 0 && <div><span>Diskon voucher</span><b className="green">-{rp(voucherDiscount)}</b></div>}
            <div><span>Ongkir ({courierObj.label})</span><b>{shipping === 0 ? 'Gratis' : rp(shipping)}</b></div>
            <div className="grand"><span>Total bayar</span><b>{rp(total)}</b></div>
          </div>
          <button type="submit" className="btn btn-green btn-block btn-lg" disabled={busy}>{busy ? 'Mencatat pesanan…' : 'Buat Pesanan'}</button>
          <button type="button" className="btn btn-outline btn-block" onClick={onBack}>Kembali belanja</button>
          <p className="muted small">{backendReady
            ? 'Pesanan Anda tercatat di sistem kami. Setelah itu, kirim detail pesanan ke WhatsApp admin agar segera diproses. Pembayaran asli belum terhubung ke payment gateway.'
            : 'Setelah pesanan dibuat, konfirmasikan ke admin lewat WhatsApp resmi agar segera diproses. Pembayaran asli belum terhubung ke payment gateway.'}</p>
        </div>
      </form>
    </main>
  );
}

const ORDER_STEPS = ['Menunggu pembayaran', 'Diproses', 'Dikirim', 'Selesai'];

function Orders({ orders, setOrders, onShop, notify, onInvoice }) {
  const advance = (id) => {
    setOrders((list) => list.map((o) => (o.id === id ? { ...o, status: Math.min(3, o.status + 1) } : o)));
    notify('Status pesanan dimajukan (demo)');
  };
  return (
    <main className="section narrow">
      <h2>Pesanan Saya</h2>
      {orders.length === 0 ? (
        <div className="empty"><FaClipboardList /><p>Belum ada pesanan. Yuk mulai belanja kebutuhan industri Anda.</p>
          <button className="btn btn-green" onClick={onShop}>Lihat katalog</button></div>
      ) : orders.map((o) => (
        <article className="panel order" key={o.id}>
          <div className="order-head">
            <div><b>{o.id}</b><span className="muted"> · {o.date}</span></div>
            <span className="status-badge">{o.status >= 4 ? 'Dibatalkan' : ORDER_STEPS[o.status]}</span>
          </div>
          <ol className="steps">
            {ORDER_STEPS.map((s, i) => <li key={s} className={i <= o.status ? 'done' : ''}>{s}</li>)}
          </ol>
          {o.items.map((i, idx) => (
            <div className="summary-line" key={idx}><span>{i.name} <small className="muted">({i.variant}) × {i.qty}</small></span><b>{rp(i.price * i.qty)}</b></div>
          ))}
          <div className="summary">
            <div><span>Pengiriman</span><span>{o.courier} · {o.shipping === 0 ? 'Gratis' : rp(o.shipping)}</span></div>
            <div><span>Pembayaran</span><span>{o.payment}</span></div>
            <div><span>Tujuan</span><span>{o.buyer.name}, {o.buyer.city}</span></div>
            <div className="grand"><span>Total</span><b>{rp(o.total)}</b></div>
          </div>
          {o.recorded
            ? <p className="muted small"><FaCheckCircle /> Pesanan tercatat di sistem BKT Trade.</p>
            : o.recordError
              ? <p className="error small">Pesanan belum tercatat di sistem kami. Kirim detail pesanan ke WhatsApp admin agar tetap diproses.</p>
              : null}
          <div className="manage-actions">
            <a className="btn btn-green btn-sm" href={orderWaLink(o)} target="_blank" rel="noreferrer">
              <FaWhatsapp /> Kirim detail ke WhatsApp Admin
            </a>
            <button className="btn btn-outline btn-sm" onClick={() => onInvoice(o)}><FaFileInvoiceDollar /> Invoice</button>
            {o.status < 3 && <button className="btn btn-outline btn-sm" onClick={() => advance(o.id)}>Majukan status (demo)</button>}
          </div>
        </article>
      ))}
    </main>
  );
}

function AdminLogin({ onBack, onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (err) {
      setError('Login gagal. Periksa email dan password admin, lalu coba lagi. '
        + 'Akun admin dibuat di dashboard Supabase: Authentication → Users → Add user.');
      return;
    }
    onDone();
  };

  return (
    <main className="section narrow">
      <h2><FaLock /> Login Admin</h2>
      <p className="muted">Khusus CEO/admin CV. Bhatara Kresna Tunggal. Pembeli tidak perlu login.</p>
      <form className="panel form" onSubmit={submit}>
        <label>Email admin *
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@perusahaan.id" autoComplete="username" required />
        </label>
        <label>Password *
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Password admin" autoComplete="current-password" required />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-green btn-block btn-lg" disabled={busy}>
          {busy ? 'Memeriksa…' : 'Masuk sebagai Admin'}
        </button>
        <button type="button" className="btn btn-outline btn-block" onClick={onBack}>Kembali ke katalog</button>
      </form>
    </main>
  );
}

function SellForm({ onBack, onPublish, notify }) {
  const [form, setForm] = useState({
    name: '', cat: 'instrumentasi', price: '', oldPrice: '', stock: '1',
    cond: 'Baru', weight: '1', variants: '', flash: false, desc: '',
  });
  const [photo, setPhoto] = useState('');       // pratinjau lokal (data URL)
  const [photoFile, setPhotoFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const price = Number(form.price);
    const oldPrice = form.oldPrice ? Number(form.oldPrice) : null;
    const stock = Number(form.stock);
    const weight = Number(form.weight) || 1;
    if (!form.name.trim() || !(price > 0) || !(stock > 0)) {
      setError('Nama barang, harga, dan stok wajib diisi dengan benar.');
      return;
    }
    if (oldPrice != null && !(oldPrice > price)) {
      setError('Harga coret harus lebih besar dari harga jual, atau kosongkan.');
      return;
    }
    const variants = form.variants.split(',').map((v) => v.trim()).filter(Boolean);
    const desc = form.desc.trim()
      || 'Barang dari CV. Bhatara Kresna Tunggal. Hubungi admin untuk detail kondisi dan kelengkapan.';
    const specs = [['Kondisi', form.cond], ['Kategori', catLabel(form.cat)], ['Lokasi', 'Cimahi']];

    // Mode demo (backend belum tersambung): perilaku lama, tampil lokal saja.
    if (!backendReady) {
      onPublish({
        id: Date.now(), name: form.name.trim(), cat: form.cat, price, oldPrice,
        cond: form.cond, stock, rating: 5.0, sold: 0, weight, flash: form.flash,
        variants: variants.length ? variants : ['Standar'], photo, desc, specs,
      });
      return;
    }

    // Backend tersambung: upload foto (bila ada) lalu simpan ke tabel products.
    setBusy(true);
    try {
      let photoUrl = null;
      if (photoFile) {
        const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('product-photos')
          .upload(path, photoFile, { cacheControl: '3600', upsert: false });
        if (upErr) throw new Error('Upload foto gagal: ' + upErr.message);
        photoUrl = supabase.storage.from('product-photos').getPublicUrl(path).data.publicUrl;
      }
      const { data, error: insErr } = await supabase
        .from('products')
        .insert({
          name: form.name.trim(),
          category: form.cat,
          price,
          old_price: oldPrice,
          condition: form.cond,
          stock,
          weight,
          description: desc,
          specs,
          variants: variants.length ? variants : ['Standar'],
          photo_url: photoUrl,
          flash: form.flash,
          is_active: true,
        })
        .select()
        .single();
      if (insErr) throw new Error('Simpan barang gagal: ' + insErr.message);
      await onPublish(mapProductRow(data));
    } catch (err) {
      setError(err.message + ' Periksa koneksi dan pastikan Anda masih login sebagai admin, lalu coba lagi.');
      notify('Publish barang gagal, lihat pesan error di form');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="section narrow">
      <h2>Jual Barang {backendReady ? '(Admin)' : '(Mode Demo)'}</h2>
      <p className="muted">
        {backendReady
          ? 'Barang yang dipasang tersimpan di database dan langsung tayang di katalog untuk semua pengunjung.'
          : 'Backend belum tersambung: barang hanya tampil di katalog browser ini. Pasang env Supabase di Vercel agar publish beneran tayang untuk semua pengunjung (panduan di README).'}
      </p>
      <form className="panel form" onSubmit={submit}>
        <label>Nama barang *<input value={form.name} onChange={set('name')} placeholder="Mis. Pressure transmitter bekas, kondisi normal" /></label>
        <div className="two-col">
          <label>Kategori
            <select value={form.cat} onChange={set('cat')}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label>Kondisi
            <select value={form.cond} onChange={set('cond')}><option>Baru</option><option>Bekas</option></select>
          </label>
        </div>
        <div className="two-col">
          <label>Harga jual (Rp) *<input value={form.price} onChange={set('price')} inputMode="numeric" placeholder="1500000" /></label>
          <label>Harga coret (Rp, opsional)<input value={form.oldPrice} onChange={set('oldPrice')} inputMode="numeric" placeholder="Kosongkan bila tidak diskon" /></label>
        </div>
        <div className="two-col">
          <label>Stok *<input value={form.stock} onChange={set('stock')} inputMode="numeric" placeholder="1" /></label>
          <label>Berat kirim (kg)<input value={form.weight} onChange={set('weight')} inputMode="decimal" placeholder="1" /></label>
        </div>
        <label>Varian (pisahkan dengan koma, opsional)
          <input value={form.variants} onChange={set('variants')} placeholder="Mis. DN50, DN80, DN100" />
        </label>
        <label className="radio-row">
          <input type="checkbox" checked={form.flash}
            onChange={(e) => setForm({ ...form, flash: e.target.checked })} />
          <span>Tampilkan di Flash Sale Hari Ini</span>
        </label>
        <label>Deskripsi<textarea value={form.desc} onChange={set('desc')} rows="4" placeholder="Kondisi, kelengkapan, riwayat pemakaian, garansi…" /></label>
        <label>Foto barang (opsional)<input type="file" accept="image/*" onChange={onPhoto} /></label>
        {photo && <img className="photo-preview" src={photo} alt="Pratinjau foto barang" />}
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-green btn-block btn-lg" disabled={busy}>
          <FaStore /> {busy ? 'Mempublish…' : backendReady ? 'Publish Barang' : 'Pasang Barang (Demo)'}
        </button>
        <button type="button" className="btn btn-outline btn-block" onClick={onBack} disabled={busy}>Batal</button>
      </form>
    </main>
  );
}

function AdminTabs({ active, onNavigate }) {
  return (
    <div className="admin-tabs" role="tablist" aria-label="Menu admin">
      <button className={active === 'manage' ? 'chip active' : 'chip'} onClick={() => onNavigate('manage')}>
        <FaCog /> Kelola Barang
      </button>
      <button className={active === 'manage-orders' ? 'chip active' : 'chip'} onClick={() => onNavigate('manage-orders')}>
        <FaClipboardList /> Kelola Pesanan
      </button>
    </div>
  );
}

function ManageProducts({ onBack, notify, onChanged, localProducts, setLocalProducts, onNavigate }) {
  const [rows, setRows] = useState(null); // null = memuat
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [editing, setEditing] = useState(null); // {id, price, stock}

  const load = async () => {
    if (!backendReady) { setRows(localProducts); return; }
    const { data, error: err } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) { setError('Gagal memuat daftar barang: ' + err.message); setRows([]); return; }
    setRows(data.map(mapProductRow));
  };

  useEffect(() => { load(); }, []);

  const run = async (id, fn, successMsg) => {
    setBusyId(id);
    setError('');
    try {
      await fn();
      notify(successMsg);
      await load();
      if (onChanged) await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = (p) => {
    if (!backendReady) {
      setLocalProducts((list) => list.map((x) => (x.id === p.id ? { ...x, isActive: x.isActive === false } : x)));
      setRows((list) => list.map((x) => (x.id === p.id ? { ...x, isActive: x.isActive === false } : x)));
      notify(p.isActive === false ? 'Barang ditampilkan lagi (demo)' : 'Barang disembunyikan (demo)');
      return;
    }
    run(p.id, async () => {
      const { error: err } = await supabase.from('products')
        .update({ is_active: p.isActive === false }).eq('id', p.id);
      if (err) throw new Error('Gagal mengubah status barang: ' + err.message);
    }, p.isActive === false ? 'Barang ditampilkan lagi di katalog' : 'Barang disembunyikan dari katalog');
  };

  const remove = (p) => {
    if (!window.confirm(`Hapus permanen "${p.name}" dari katalog? Tindakan ini tidak bisa dibatalkan.`)) return;
    if (!backendReady) {
      setLocalProducts((list) => list.filter((x) => x.id !== p.id));
      setRows((list) => list.filter((x) => x.id !== p.id));
      notify('Barang dihapus (demo)');
      return;
    }
    run(p.id, async () => {
      const { error: err } = await supabase.from('products').delete().eq('id', p.id);
      if (err) throw new Error('Gagal menghapus barang: ' + err.message);
    }, 'Barang berhasil dihapus');
  };

  const saveEdit = (p) => {
    const price = Number(editing.price);
    const stock = Number(editing.stock);
    if (!(price > 0) || !(stock >= 0)) { setError('Harga harus lebih dari 0 dan stok tidak boleh negatif.'); return; }
    if (!backendReady) {
      setLocalProducts((list) => list.map((x) => (x.id === p.id ? { ...x, price, stock } : x)));
      setRows((list) => list.map((x) => (x.id === p.id ? { ...x, price, stock } : x)));
      setEditing(null);
      notify('Harga & stok diperbarui (demo)');
      return;
    }
    run(p.id, async () => {
      const { error: err } = await supabase.from('products')
        .update({ price, stock }).eq('id', p.id);
      if (err) throw new Error('Gagal menyimpan harga/stok: ' + err.message);
      setEditing(null);
    }, 'Harga & stok berhasil diperbarui');
  };

  return (
    <main className="section narrow">
      <h2><FaCog /> Kelola Barang</h2>
      {onNavigate && <AdminTabs active="manage" onNavigate={onNavigate} />}
      <p className="muted">
        {backendReady
          ? 'Semua barang di database, termasuk yang disembunyikan. Perubahan langsung berlaku untuk semua pengunjung.'
          : 'Mode demo: backend belum tersambung, perubahan hanya berlaku di browser ini.'}
      </p>
      {error && <p className="error">{error}</p>}
      {rows === null ? <p className="muted">Memuat daftar barang…</p>
        : rows.length === 0 ? (
          <div className="empty"><FaBoxOpen /><p>Belum ada barang di database. Pasang barang pertama lewat tombol Jual Barang.</p></div>
        ) : rows.map((p) => (
          <article className="panel manage-row" key={p.id}>
            <div className="line-item">
              <div className="line-thumb"><ProductVisual product={p} /></div>
              <div className="line-info">
                <b>{p.name}</b>
                <span>{rp(p.price)} · Stok {p.stock} · {catLabel(p.cat)} · {p.cond}</span>
                <span className={p.isActive === false ? 'status-badge hidden-badge' : 'status-badge'}>
                  {p.isActive === false ? 'Disembunyikan' : 'Tayang di katalog'}
                </span>
              </div>
            </div>
            {editing?.id === p.id ? (
              <div className="manage-edit">
                <label>Harga (Rp)
                  <input inputMode="numeric" value={editing.price}
                    onChange={(e) => setEditing({ ...editing, price: e.target.value })} />
                </label>
                <label>Stok
                  <input inputMode="numeric" value={editing.stock}
                    onChange={(e) => setEditing({ ...editing, stock: e.target.value })} />
                </label>
                <div className="manage-actions">
                  <button className="btn btn-green btn-sm" disabled={busyId === p.id} onClick={() => saveEdit(p)}>Simpan</button>
                  <button className="btn btn-outline btn-sm" onClick={() => setEditing(null)}>Batal</button>
                </div>
              </div>
            ) : (
              <div className="manage-actions">
                <button className="btn btn-outline btn-sm" disabled={busyId === p.id}
                  onClick={() => setEditing({ id: p.id, price: String(p.price), stock: String(p.stock) })}>
                  Edit harga/stok
                </button>
                <button className="btn btn-outline btn-sm" disabled={busyId === p.id} onClick={() => toggleActive(p)}>
                  {p.isActive === false ? <><FaEye /> Tampilkan</> : <><FaEyeSlash /> Sembunyikan</>}
                </button>
                <button className="btn btn-outline btn-sm danger-btn" disabled={busyId === p.id} onClick={() => remove(p)}>
                  <FaTrashAlt /> Hapus
                </button>
              </div>
            )}
          </article>
        ))}
      <button className="btn btn-outline btn-block" onClick={onBack}>Kembali ke katalog</button>
    </main>
  );
}

function CheckoutSuccess({ order, onShop, onOrders, onInvoice }) {
  return (
    <main className="section narrow">
      <div className="panel success-panel">
        <FaCheckCircle className="success-icon" />
        <h2>Pesanan berhasil dibuat</h2>
        <p>Kode pesanan Anda:</p>
        <p className="order-code">{order.id}</p>
        {order.recorded ? (
          <p className="muted">Pesanan sudah <b>tercatat di sistem BKT Trade</b> dan bisa dilihat admin.
            Langkah berikutnya: kirim detail pesanan ke WhatsApp admin agar pembayaran
            dan pengiriman segera diproses.</p>
        ) : order.recordError ? (
          <p className="error">Maaf, pesanan belum berhasil tercatat di sistem kami
            ({order.recordError}). Pesanan Anda tetap kami proses lewat WhatsApp —
            klik tombol di bawah untuk mengirim detailnya ke admin.</p>
        ) : (
          <p className="muted">Kirim detail pesanan ke WhatsApp admin agar pembayaran
            dan pengiriman segera diproses.</p>
        )}
        <div className="summary">
          {order.items.map((i, idx) => (
            <div key={idx}><span>{i.name} <small className="muted">({i.variant}) × {i.qty}</small></span><b>{rp(i.price * i.qty)}</b></div>
          ))}
          <div><span>Ongkir ({order.courier})</span><b>{order.shipping === 0 ? 'Gratis' : rp(order.shipping)}</b></div>
          <div className="grand"><span>Total bayar</span><b>{rp(order.total)}</b></div>
          <div><span>Metode pembayaran</span><span>{order.payment}</span></div>
        </div>
        <a className="btn btn-green btn-block btn-lg" href={orderWaLink(order)} target="_blank" rel="noreferrer">
          <FaWhatsapp /> Kirim detail pesanan ke WhatsApp Admin
        </a>
        <button className="btn btn-outline btn-block" onClick={onInvoice}><FaFileInvoiceDollar /> Lihat Invoice</button>
        <button className="btn btn-outline btn-block" onClick={onOrders}>Lihat Pesanan Saya</button>
        <button className="btn btn-outline btn-block" onClick={onShop}>Kembali belanja</button>
      </div>
    </main>
  );
}

// Ubah pesanan lokal (mode demo) menjadi bentuk baris tabel orders.
function localOrderToRow(o) {
  return {
    id: o.id, order_code: o.id, created_at: o.date,
    customer_name: o.buyer.name, customer_whatsapp: o.buyer.phone,
    customer_email: o.buyer.email || '', address: o.buyer.address,
    city: o.buyer.city, postal_code: o.buyer.postal,
    note: [o.buyer.company ? `Perusahaan: ${o.buyer.company}` : '', o.buyer.note || ''].filter(Boolean).join(' | '),
    items: o.items, subtotal: o.subtotal ?? o.total, shipping_cost: o.shipping,
    discount: o.discount || 0, total: o.total, courier: o.courier,
    payment_method: o.payment, voucher: o.voucher || null,
    status: o.status >= 4 ? 'dibatalkan' : ORDER_STATUSES[o.status]?.id || 'menunggu_pembayaran',
    local: true,
  };
}

function ManageOrders({ onBack, notify, localOrders, setLocalOrders, onNavigate, onInvoice }) {
  const [rows, setRows] = useState(null); // null = memuat
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [openId, setOpenId] = useState(null);

  const load = async () => {
    if (!backendReady) { setRows(localOrders.map(localOrderToRow)); return; }
    const { data, error: err } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) {
      setError('Gagal memuat daftar pesanan: ' + err.message
        + ' Bila tabel orders belum dibuat, jalankan supabase/orders.sql di SQL Editor Supabase (panduan di README).');
      setRows([]);
      return;
    }
    setRows(data);
  };

  useEffect(() => { load(); }, []);

  const changeStatus = async (row, status) => {
    if (!backendReady) {
      const idx = ORDER_STATUSES.findIndex((x) => x.id === status);
      setLocalOrders((list) => list.map((o) => (o.id === row.order_code ? { ...o, status: idx } : o)));
      setRows((list) => list.map((r) => (r.id === row.id ? { ...r, status } : r)));
      notify(`Status pesanan ${row.order_code} diubah menjadi ${orderStatusLabel(status)} (demo)`);
      return;
    }
    setBusyId(row.id);
    setError('');
    const { error: err } = await supabase.from('orders').update({ status }).eq('id', row.id);
    setBusyId(null);
    if (err) { setError('Gagal mengubah status pesanan: ' + err.message); return; }
    setRows((list) => list.map((r) => (r.id === row.id ? { ...r, status } : r)));
    notify(`Status pesanan ${row.order_code} diubah menjadi ${orderStatusLabel(status)}`);
  };

  const remove = async (row) => {
    if (!window.confirm(`Hapus permanen pesanan ${row.order_code} (${row.customer_name})? Tindakan ini tidak bisa dibatalkan.`)) return;
    if (!backendReady) {
      setLocalOrders((list) => list.filter((o) => o.id !== row.order_code));
      setRows((list) => list.filter((r) => r.id !== row.id));
      notify('Pesanan dihapus (demo)');
      return;
    }
    setBusyId(row.id);
    setError('');
    const { error: err } = await supabase.from('orders').delete().eq('id', row.id);
    setBusyId(null);
    if (err) { setError('Gagal menghapus pesanan: ' + err.message); return; }
    setRows((list) => list.filter((r) => r.id !== row.id));
    notify(`Pesanan ${row.order_code} berhasil dihapus`);
  };

  const fmtDate = (v) => {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? String(v || '') : d.toLocaleString('id-ID');
  };
  const itemSummary = (items) => (Array.isArray(items) ? items : [])
    .map((i) => `${i.name} × ${i.qty}`).join(', ');

  return (
    <main className="section narrow">
      <h2><FaClipboardList /> Kelola Pesanan</h2>
      {onNavigate && <AdminTabs active="manage-orders" onNavigate={onNavigate} />}
      <p className="muted">
        {backendReady
          ? 'Semua pesanan pembeli yang tercatat di database, terbaru dulu. Data pembeli hanya bisa dibaca admin yang login.'
          : 'Mode demo: backend belum tersambung, yang tampil hanya pesanan dari browser ini selama sesi berjalan. Pasang env Supabase + jalankan supabase/orders.sql agar pesanan pembeli beneran tercatat (panduan di README).'}
      </p>
      {error && <p className="error">{error}</p>}
      {rows === null ? <p className="muted">Memuat daftar pesanan…</p>
        : rows.length === 0 ? (
          <div className="empty"><FaClipboardList /><p>Belum ada pesanan masuk. Pesanan pembeli dari checkout akan muncul di sini.</p></div>
        ) : rows.map((row) => (
          <article className="panel manage-row" key={row.id}>
            <div className="order-head">
              <div><b>{row.order_code}</b><span className="muted"> · {fmtDate(row.created_at)}</span></div>
              <span className={row.status === 'dibatalkan' ? 'status-badge hidden-badge' : 'status-badge'}>
                {orderStatusLabel(row.status)}
              </span>
            </div>
            <div className="summary">
              <div><span>Pembeli</span><span>{row.customer_name} ·{' '}
                <a href={`https://wa.me/${normalizeWa(row.customer_whatsapp)}`} target="_blank" rel="noreferrer">
                  <FaWhatsapp /> {row.customer_whatsapp}
                </a></span></div>
              <div><span>Barang</span><span className="order-items-summary">{itemSummary(row.items)}</span></div>
              <div><span>Pembayaran / kurir</span><span>{row.payment_method || '-'} · {row.courier || '-'}</span></div>
              <div className="grand"><span>Total</span><b>{rp(Number(row.total))}</b></div>
            </div>
            {openId === row.id && (
              <div className="order-detail">
                {(Array.isArray(row.items) ? row.items : []).map((i, idx) => (
                  <div className="summary-line" key={idx}>
                    <span>{i.name} <small className="muted">({i.variant}) × {i.qty} @ {rp(Number(i.price))}</small></span>
                    <b>{rp(Number(i.subtotal ?? i.price * i.qty))}</b>
                  </div>
                ))}
                <div className="summary">
                  <div><span>Subtotal</span><b>{rp(Number(row.subtotal))}</b></div>
                  {Number(row.discount) > 0 && <div><span>Diskon{row.voucher ? ` (${row.voucher})` : ''}</span><b className="green">-{rp(Number(row.discount))}</b></div>}
                  <div><span>Ongkir</span><b>{Number(row.shipping_cost) === 0 ? 'Gratis' : rp(Number(row.shipping_cost))}</b></div>
                  <div><span>Alamat</span><span>{row.address}{row.city ? `, ${row.city}` : ''}{row.postal_code ? ` ${row.postal_code}` : ''}</span></div>
                  {row.customer_email && <div><span>Email</span><span>{row.customer_email}</span></div>}
                  {row.note && <div><span>Catatan</span><span>{row.note}</span></div>}
                </div>
              </div>
            )}
            <div className="manage-actions">
              <label className="status-select">Status
                <select value={row.status} disabled={busyId === row.id}
                  onChange={(e) => changeStatus(row, e.target.value)}
                  aria-label={`Ubah status pesanan ${row.order_code}`}>
                  {ORDER_STATUSES.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
                </select>
              </label>
              <button className="btn btn-outline btn-sm" onClick={() => setOpenId(openId === row.id ? null : row.id)}>
                {openId === row.id ? 'Tutup detail' : 'Lihat detail'}
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => onInvoice(row)}><FaFileInvoiceDollar /> Invoice</button>
              <button className="btn btn-outline btn-sm danger-btn" disabled={busyId === row.id} onClick={() => remove(row)}>
                <FaTrashAlt /> Hapus
              </button>
            </div>
          </article>
        ))}
      <button className="btn btn-outline btn-block" onClick={onBack}>Kembali ke katalog</button>
    </main>
  );
}

/* ---------- Invoice resmi per pesanan ----------
   Satu bentuk data untuk semua sumber: pesanan lokal pembeli,
   baris tabel orders Supabase (admin), dan mode demo. */
function rowToInvoice(row) {
  // Perusahaan pembeli disimpan tergabung di note: "Perusahaan: X | catatan".
  let company = '';
  let note = row.note || '';
  const m = note.match(/^Perusahaan:\s*([^|]+)(?:\|\s*(.*))?$/);
  if (m) { company = m[1].trim(); note = (m[2] || '').trim(); }
  return {
    code: row.order_code,
    date: row.created_at,
    status: orderStatusLabel(row.status),
    buyerName: row.customer_name,
    company,
    whatsapp: row.customer_whatsapp,
    email: row.customer_email || '',
    address: [row.address, row.city, row.postal_code].filter(Boolean).join(', '),
    note,
    items: (Array.isArray(row.items) ? row.items : []).map((i) => ({
      name: i.name, variant: i.variant, qty: Number(i.qty) || 0,
      price: Number(i.price) || 0,
      subtotal: Number(i.subtotal ?? (Number(i.price) || 0) * (Number(i.qty) || 0)),
    })),
    subtotal: Number(row.subtotal) || 0,
    discount: Number(row.discount) || 0,
    voucher: row.voucher || null,
    shipping: Number(row.shipping_cost) || 0,
    courier: row.courier || '-',
    total: Number(row.total) || 0,
    payment: row.payment_method || '-',
  };
}
const localOrderToInvoice = (o) => rowToInvoice(localOrderToRow(o));

function Invoice({ data, onBack }) {
  const d = new Date(data.date);
  const dateLabel = Number.isNaN(d.getTime())
    ? String(data.date || '-')
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <main className="section narrow invoice-page">
      <div className="invoice-actions no-print">
        <button className="btn btn-outline" onClick={onBack}>Kembali</button>
        <button className="btn btn-green" onClick={() => window.print()}>
          <FaPrint /> Cetak / Simpan PDF
        </button>
      </div>
      <article className="invoice-doc" aria-label={`Invoice ${data.code}`}>
        <header className="invoice-head">
          <div className="invoice-brand">
            <img className="invoice-logo" src={bktLogo} alt="Logo resmi BKT" />
            <div>
              <b>CV. Bhatara Kresna Tunggal</b>
              <span>Instrument – Electrical Engineering and Service</span>
              <span>Jl. Pasir Kumeli, Kota Cimahi, Jawa Barat 40511</span>
              <span>WhatsApp resmi: +62 822-1848-5849</span>
            </div>
          </div>
          <div className="invoice-title">
            <h2>INVOICE</h2>
            <span>No. {data.code}</span>
            <span>Tanggal: {dateLabel}</span>
            <span className="invoice-status">{data.status}</span>
          </div>
        </header>

        <section className="invoice-billto">
          <h3>Ditagihkan kepada</h3>
          <b>{data.company || data.buyerName}</b>
          {data.company && <span>a.n. {data.buyerName}</span>}
          <span>WhatsApp: {data.whatsapp}</span>
          {data.email && <span>Email: {data.email}</span>}
          <span>{data.address}</span>
          {data.note && <span>Catatan: {data.note}</span>}
        </section>

        <table className="invoice-table">
          <thead>
            <tr><th>Barang</th><th className="num">Qty</th><th className="num">Harga satuan</th><th className="num">Subtotal</th></tr>
          </thead>
          <tbody>
            {data.items.map((i, idx) => (
              <tr key={idx}>
                <td>{i.name}{i.variant ? <small> ({i.variant})</small> : null}</td>
                <td className="num">{i.qty}</td>
                <td className="num">{rp(i.price)}</td>
                <td className="num">{rp(i.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="invoice-summary">
          <div><span>Subtotal</span><b>{rp(data.subtotal)}</b></div>
          {data.discount > 0 && (
            <div><span>Diskon{data.voucher ? ` voucher ${data.voucher}` : ''}</span><b>-{rp(data.discount)}</b></div>
          )}
          <div><span>Ongkir ({data.courier})</span><b>{data.shipping === 0 ? 'Gratis' : rp(data.shipping)}</b></div>
          <div className="invoice-total"><span>TOTAL</span><b>{rp(data.total)}</b></div>
          <div><span>Metode pembayaran</span><span>{data.payment}</span></div>
          <div><span>Status pesanan</span><span>{data.status}</span></div>
        </div>

        <footer className="invoice-foot">
          <p>Konfirmasi pembayaran melalui WhatsApp resmi <b>+62 822-1848-5849</b> dengan menyebutkan
            nomor invoice <b>{data.code}</b>. Barang teruji sebelum kirim.</p>
          <p>Terima kasih atas kepercayaan Anda berbelanja di BKT Trade —
            CV. Bhatara Kresna Tunggal, Cimahi.</p>
        </footer>
      </article>
      <p className="muted small no-print">Untuk menyimpan sebagai PDF: klik "Cetak / Simpan PDF",
        lalu pilih tujuan "Save as PDF" (di HP: menu Bagikan/Cetak pada browser).</p>
    </main>
  );
}

function ChatDrawer({ products, onClose, onOpenProduct }) {
  const availableCount = products.filter((p) => p.stock > 0).length;
  const [messages, setMessages] = useState([
    { from: 'admin', text: `Halo, selamat datang di BKT Trade. Saya asisten katalog CV. Bhatara Kresna Tunggal — saya bisa cek barang, stok, dan harga yang tersedia saat ini (${availableCount} barang tersedia). Silakan tanya, misalnya "ada plat orifice?" atau ketik "lihat semua barang". Untuk negosiasi dan proyek, admin manusia siap lewat WhatsApp resmi.` },
  ]);
  const [input, setInput] = useState('');
  const bodyRef = useRef(null);

  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight }); }, [messages]);

  const ask = (raw) => {
    const text = String(raw || '').trim();
    if (!text) return;
    setMessages((m) => [...m, { from: 'me', text }]);
    setInput('');
    // Jawaban dihitung dari data katalog aktual yang sedang dimuat.
    const ans = answerChat(text, products);
    setTimeout(() => setMessages((m) => [...m, { from: 'admin', ...ans }]), 450);
  };

  const send = (e) => { e.preventDefault(); ask(input); };

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer chat" onClick={(e) => e.stopPropagation()} aria-label="Chat admin">
        <div className="drawer-head"><h3><FaComments /> Chat Admin BKT Trade</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><FaTimes /></button></div>
        <div className="chat-body" ref={bodyRef}>
          {messages.map((m, i) => (
            <div key={i} className={m.from === 'me' ? 'bubble me' : 'bubble admin'}>
              <span className="bubble-text">{m.text}</span>
              {m.productIds?.length > 0 && (
                <span className="bubble-actions">
                  {m.productIds.map((id) => {
                    const p = products.find((x) => x.id === id);
                    if (!p) return null;
                    return (
                      <button key={id} className="bubble-product-btn" onClick={() => onOpenProduct(p)}>
                        Lihat: {p.name.length > 44 ? p.name.slice(0, 44) + '…' : p.name}
                      </button>
                    );
                  })}
                </span>
              )}
              {m.wa && (
                <span className="bubble-actions">
                  <a className="bubble-wa-btn" href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Halo BKT Trade, saya ingin bertanya tentang barang di katalog.')}`}
                    target="_blank" rel="noreferrer">
                    <FaWhatsapp /> Chat WhatsApp Admin
                  </a>
                </span>
              )}
            </div>
          ))}
        </div>
        <div className="chat-chips" aria-label="Pertanyaan cepat">
          {CHAT_CHIPS.map((chip) => (
            <button key={chip} onClick={() => ask(chip)}>{chip}</button>
          ))}
        </div>
        <a className="wa-link" href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Halo BKT Trade, saya ingin bertanya tentang barang di katalog.')}`}
          target="_blank" rel="noreferrer">
          <FaWhatsapp /> Lanjut ke WhatsApp resmi
        </a>
        <form className="chat-input" onSubmit={send}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Tanya barang, stok, harga…" aria-label="Tulis pesan" />
          <button className="btn btn-green" type="submit" aria-label="Kirim"><FaPaperPlane /></button>
        </form>
      </aside>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
