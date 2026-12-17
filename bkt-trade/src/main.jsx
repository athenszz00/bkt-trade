import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  FaSearch, FaHeart, FaShoppingCart, FaStore, FaBolt, FaStar, FaMapMarkerAlt,
  FaTimes, FaPlus, FaMinus, FaTrashAlt, FaTicketAlt, FaTruck, FaComments,
  FaPaperPlane, FaHome, FaThLarge, FaClipboardList, FaUser, FaShieldAlt,
  FaTools, FaIndustry, FaFireAlt, FaCogs, FaHardHat, FaWrench, FaCheckCircle,
  FaChevronRight, FaWhatsapp, FaBoxOpen, FaTags,
} from 'react-icons/fa';
import './styles.css';

/* ============================================================
   BKT Trade — marketplace barang industri
   CV. Bhatara Kresna Tunggal, Cimahi.
   CATATAN: katalog di bawah ini masih DATA CONTOH.
   Ganti array PRODUCTS dengan daftar barang, harga, dan stok
   resmi dari CEO sebelum dipublikasikan. Lihat README.md.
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

// Mode admin rahasia untuk CEO/penjual: tombol & form "Jual Barang" disembunyikan
// dari publik. Buka https://bkt-trade.vercel.app/?admin=1 lalu masukkan PIN ini.
// Ganti PIN di sini bila perlu. Catatan: ini penghalang tampilan, bukan keamanan
// sungguhan — keamanan asli butuh backend/login saat database sudah tersambung.
const ADMIN_PIN = 'bkt2026';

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
  const [view, setView] = useState('home'); // home | checkout | orders | sell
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
  const [toast, setToast] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [isAdmin, setIsAdmin] = useState(() => {
    try { return sessionStorage.getItem('bkt-admin') === '1'; } catch { return false; }
  });
  const countdown = useCountdown();
  const toastTimer = useRef(null);

  const notify = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  };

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

  // Aktivasi mode admin lewat ?admin=1 + PIN (sekali per sesi browser).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === '1') {
      window.history.replaceState({}, '', window.location.pathname);
      if (!isAdmin) {
        const pin = window.prompt('Mode admin BKT Trade — masukkan PIN:');
        if (pin === ADMIN_PIN) {
          try { sessionStorage.setItem('bkt-admin', '1'); } catch {}
          setIsAdmin(true);
          notify('Mode admin aktif — tombol Jual Barang tampil');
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
            <span className="logo-mark">BKT</span>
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
              <button className="btn btn-green sell-btn" onClick={() => { setView('sell'); window.scrollTo({ top: 0 }); }}>
                <FaStore /> Jual Barang
              </button>
            )}
          </nav>
        </div>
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

          <div className="notice" role="note">
            <FaTags /> <b>Catatan:</b> katalog saat ini masih <b>data contoh</b> untuk keperluan review.
            Daftar barang, harga, dan stok resmi dari CEO akan menggantikannya sebelum dipublikasikan.
          </div>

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
          onDone={(order) => { setOrders((o) => [order, ...o]); setCart([]); setAppliedVoucher(null); setVoucher(''); setView('orders'); window.scrollTo({ top: 0 }); }} />
      )}

      {view === 'orders' && (
        <Orders orders={orders} setOrders={setOrders} onShop={goHome} notify={notify} />
      )}

      {view === 'sell' && isAdmin && (
        <SellForm onBack={goHome} onPublish={(p) => {
          setProducts((list) => [p, ...list]);
          notify('Barang Anda berhasil dipasang dan tampil di katalog');
          goHome();
        }} />
      )}

      <footer className="footer">
        <div className="footer-inner">
          <div>
            <div className="logo footer-logo"><span className="logo-mark">BKT</span><span className="logo-text">Trade</span></div>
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
          </div>
        </div>
        <p className="copyright">© {new Date().getFullYear()} CV. Bhatara Kresna Tunggal. Katalog contoh — harga &amp; stok resmi menyusul.</p>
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

      {showChat && <ChatDrawer onClose={() => setShowChat(false)} />}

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
              <button className="btn btn-outline" onClick={() => onAdd(p, variant, qty)}><FaShoppingCart /> Masukkan Keranjang</button>
              <button className="btn btn-green" onClick={() => onBuy(p, variant, qty)}>Beli Sekarang</button>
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
  const [form, setForm] = useState({ name: '', phone: '', company: '', address: '', city: '', postal: '', note: '' });
  const [courier, setCourier] = useState(COURIERS[0].id);
  const [payment, setPayment] = useState(PAYMENTS[0].id);
  const [error, setError] = useState('');
  const courierObj = COURIERS.find((c) => c.id === courier);
  const rawShipping = courierObj.perKg * Math.max(1, Math.ceil(weight));
  const shipping = appliedVoucher?.type === 'shipping' ? 0 : rawShipping;
  const total = subtotal - voucherDiscount + shipping;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.address || !form.city) { setError('Nama, nomor HP, alamat, dan kota wajib diisi.'); return; }
    if (cart.length === 0) { setError('Keranjang kosong.'); return; }
    onDone({
      id: 'BKT-' + Date.now().toString().slice(-8),
      date: new Date().toLocaleString('id-ID'),
      items: cart.map((i) => ({ name: byId(i.id)?.name, variant: i.variant, qty: i.qty, price: byId(i.id)?.price })),
      total, shipping, courier: courierObj.label,
      payment: PAYMENTS.find((p) => p.id === payment).label,
      buyer: form, status: 0,
    });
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
          <button type="submit" className="btn btn-green btn-block btn-lg">Buat Pesanan</button>
          <button type="button" className="btn btn-outline btn-block" onClick={onBack}>Kembali belanja</button>
          <p className="muted small">Demo: pesanan tersimpan di halaman ini saja, belum terhubung ke pembayaran asli.</p>
        </div>
      </form>
    </main>
  );
}

const ORDER_STEPS = ['Menunggu pembayaran', 'Diproses', 'Dikirim', 'Selesai'];

function Orders({ orders, setOrders, onShop, notify }) {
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
            <span className="status-badge">{ORDER_STEPS[o.status]}</span>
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
          {o.status < 3 && <button className="btn btn-outline btn-sm" onClick={() => advance(o.id)}>Majukan status (demo)</button>}
        </article>
      ))}
    </main>
  );
}

function SellForm({ onBack, onPublish }) {
  const [form, setForm] = useState({ name: '', cat: 'instrumentasi', price: '', stock: '1', cond: 'Baru', desc: '' });
  const [photo, setPhoto] = useState('');
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  const submit = (e) => {
    e.preventDefault();
    const price = Number(form.price);
    const stock = Number(form.stock);
    if (!form.name.trim() || !(price > 0) || !(stock > 0)) { setError('Nama barang, harga, dan stok wajib diisi dengan benar.'); return; }
    onPublish({
      id: Date.now(), name: form.name.trim(), cat: form.cat, price, oldPrice: null,
      cond: form.cond, stock, rating: 5.0, sold: 0, weight: 1, flash: false,
      variants: ['Standar'], photo,
      desc: form.desc.trim() || 'Barang titipan penjual di BKT Trade. Hubungi admin untuk detail kondisi dan kelengkapan.',
      specs: [['Kondisi', form.cond], ['Kategori', catLabel(form.cat)], ['Lokasi', 'Cimahi']],
    });
  };

  return (
    <main className="section narrow">
      <h2>Jual Barang</h2>
      <p className="muted">Pasang barang industri Anda di BKT Trade. Setelah dipasang, barang langsung tampil di katalog halaman ini.</p>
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
          <label>Harga (Rp) *<input value={form.price} onChange={set('price')} inputMode="numeric" placeholder="1500000" /></label>
          <label>Stok *<input value={form.stock} onChange={set('stock')} inputMode="numeric" placeholder="1" /></label>
        </div>
        <label>Deskripsi<textarea value={form.desc} onChange={set('desc')} rows="4" placeholder="Kondisi, kelengkapan, riwayat pemakaian, garansi…" /></label>
        <label>Foto barang (opsional)<input type="file" accept="image/*" onChange={onPhoto} /></label>
        {photo && <img className="photo-preview" src={photo} alt="Pratinjau foto barang" />}
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-green btn-block btn-lg"><FaStore /> Pasang Barang</button>
        <button type="button" className="btn btn-outline btn-block" onClick={onBack}>Batal</button>
      </form>
    </main>
  );
}

function ChatDrawer({ onClose }) {
  const [messages, setMessages] = useState([
    { from: 'admin', text: 'Halo, selamat datang di BKT Trade. Ada yang bisa kami bantu? Tanyakan stok, harga proyek, atau kebutuhan pengadaan.' },
  ]);
  const [input, setInput] = useState('');
  const bodyRef = useRef(null);

  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight }); }, [messages]);

  const reply = (text) => {
    const t = text.toLowerCase();
    if (t.includes('stok') || t.includes('ready')) return 'Stok yang tampil di katalog adalah stok terakhir kami. Untuk memastikan unit tertentu, sebutkan nama barangnya ya, nanti kami cek di gudang Cimahi.';
    if (t.includes('harga') || t.includes('diskon') || t.includes('proyek')) return 'Untuk pembelian proyek atau jumlah banyak ada harga khusus. Kirim daftar kebutuhannya, kami buatkan penawaran resmi.';
    if (t.includes('kirim') || t.includes('ongkir')) return 'Kami kirim dari Cimahi ke seluruh Indonesia, termasuk kargo untuk barang berat. Ongkir dihitung per kg saat checkout.';
    if (t.includes('po') || t.includes('invoice')) return 'Bisa PO perusahaan dengan invoice lengkap. Pilih metode "PO perusahaan" saat checkout, tim kami akan menghubungi untuk verifikasi.';
    return 'Terima kasih, pesan Anda kami terima. Admin akan membalas pada jam kerja. Untuk respons lebih cepat, lanjutkan lewat WhatsApp ya.';
  };

  const send = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setMessages((m) => [...m, { from: 'me', text }]);
    setInput('');
    setTimeout(() => setMessages((m) => [...m, { from: 'admin', text: reply(text) }]), 700);
  };

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer chat" onClick={(e) => e.stopPropagation()} aria-label="Chat admin">
        <div className="drawer-head"><h3><FaComments /> Chat Admin BKT Trade</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><FaTimes /></button></div>
        <div className="chat-body" ref={bodyRef}>
          {messages.map((m, i) => <div key={i} className={m.from === 'me' ? 'bubble me' : 'bubble admin'}>{m.text}</div>)}
        </div>
        <a className="wa-link" href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Halo BKT Trade, saya ingin bertanya tentang barang di katalog.')}`}
          target="_blank" rel="noreferrer">
          <FaWhatsapp /> Lanjut ke WhatsApp <small>(ganti nomor resmi di src/main.jsx)</small>
        </a>
        <form className="chat-input" onSubmit={send}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Tulis pesan…" aria-label="Tulis pesan" />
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
