/* ============================================================
   Asisten Chat BKT Trade — menjawab dari data katalog AKTUAL
   yang sedang dimuat aplikasi (produk database Supabase bila
   tersambung, katalog contoh bila mode demo).

   Ini asisten berbasis aturan + pencocokan kata (BUKAN LLM /
   AI eksternal, tanpa kunci API). Jawaban harga, stok, dan
   terjual selalu diambil dari data katalog saat itu juga,
   jadi akurat sesuai nama barang dan jumlahnya. Pertanyaan
   di luar kemampuannya diarahkan ke WhatsApp resmi admin.
   ============================================================ */

export const WA_NUMBER = '6282218485849';
export const WA_DISPLAY = '+62 822-1848-5849';

const CAT_LABELS = {
  instrumentasi: 'Instrumentasi',
  elektrikal: 'Elektrikal',
  sppbe: 'SPPBE & LPG',
  mekanikal: 'Mekanikal & Valve',
  safety: 'Safety & APD',
  tools: 'Tools & Kalibrasi',
};
export const catLabel = (id) => CAT_LABELS[id] || id;

const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');

const STOPWORDS = new Set([
  'ada', 'apakah', 'apa', 'saja', 'yang', 'dan', 'atau', 'untuk', 'dengan',
  'dari', 'ini', 'itu', 'nya', 'kak', 'bang', 'min', 'admin', 'tolong',
  'mau', 'ingin', 'cari', 'lihat', 'cek', 'info', 'informasi', 'barang',
  'produk', 'jual', 'beli', 'stok', 'stock', 'harga', 'berapa', 'ready',
  'tersedia', 'masih', 'kah', 'dong', 'ya', 'nih', 'sih', 'deh', 'gan',
  'saya', 'aku', 'kami', 'kita', 'anda', 'di', 'ke', 'pada', 'bisa',
  'tidak', 'nggak', 'gak', 'belum', 'sudah', 'lagi', 'juga', 'aja',
  'semua', 'daftar', 'list', 'katalog', 'punya', 'sedia',
]);

const normalize = (text) => String(text || '')
  .toLowerCase()
  .replace(/[^a-z0-9\s]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const tokensOf = (text) => normalize(text).split(' ')
  .filter((w) => w.length >= 3 && !STOPWORDS.has(w));

const productLine = (p) =>
  `• ${p.name} — ${rp(p.price)} · stok ${p.stock} · terjual ${p.sold} (${catLabel(p.cat)}, ${p.cond})`;

const listText = (list, limit = 12) => {
  const shown = list.slice(0, limit).map(productLine).join('\n');
  const rest = list.length > limit ? `\n…dan ${list.length - limit} barang lainnya di katalog.` : '';
  return shown + rest;
};

// Skor kecocokan pertanyaan dengan nama/kategori produk.
function matchProducts(text, products) {
  const q = normalize(text);
  const tokens = tokensOf(text);
  if (!tokens.length) return [];
  const scored = products.map((p) => {
    const name = normalize(p.name);
    const nameTokens = new Set(name.split(' '));
    let score = 0;
    for (const t of tokens) {
      if (nameTokens.has(t)) score += 3;
      else if (name.includes(t)) score += 2;
      else if (normalize(catLabel(p.cat)).includes(t)) score += 1;
    }
    // Frasa persis dari nama produk = kecocokan kuat.
    if (q.length >= 5 && name.includes(q)) score += 6;
    return { p, score };
  }).filter((x) => x.score >= 3);
  scored.sort((a, b) => b.score - a.score || b.p.sold - a.p.sold);
  if (!scored.length) return [];
  const top = scored[0].score;
  return scored.filter((x) => x.score >= top - 2).slice(0, 5).map((x) => x.p);
}

const CATEGORY_KEYWORDS = [
  ['instrumentasi', ['instrumentasi', 'instrument', 'flowmeter', 'transmitter', 'gauge', 'rtd', 'sensor']],
  ['elektrikal', ['elektrikal', 'electrical', 'listrik', 'plc', 'motor', 'inverter', 'vsd', 'panel']],
  ['sppbe', ['sppbe', 'lpg', 'ufm', 'siraga', 'filling', 'evacuation']],
  ['mekanikal', ['mekanikal', 'mechanical', 'valve', 'katup', 'ball valve', 'control valve']],
  ['safety', ['safety', 'apd', 'helm', 'sepatu safety', 'gas detector', 'detektor']],
  ['tools', ['tools', 'kalibrasi', 'kalibrator', 'communicator', 'hart', 'alat']],
];

function detectCategory(text) {
  const q = ` ${normalize(text)} `;
  for (const [id, words] of CATEGORY_KEYWORDS) {
    if (words.some((w) => q.includes(` ${w}`) || q.includes(`${w} `))) return id;
  }
  return null;
}

const has = (q, ...words) => words.some((w) => q.includes(w));

/**
 * Jawab pertanyaan pembeli dari data katalog aktual.
 * @param {string} text pertanyaan bebas Bahasa Indonesia
 * @param {Array} products katalog yang sedang dimuat aplikasi
 * @returns {{text:string, productIds:Array, wa:boolean}}
 */
export function answerChat(text, products) {
  const q = normalize(text);
  const catalog = Array.isArray(products) ? products : [];
  const available = catalog.filter((p) => Number(p.stock) > 0);
  const wa = false;

  if (!q) return { text: 'Silakan tulis pertanyaannya ya, misalnya "barang apa saja yang tersedia?" atau sebut nama barangnya.', productIds: [], wa };

  // --- Sapaan ---
  if (/^(halo|hai|hello|hi|pagi|siang|sore|malam|assalamualaikum|permisi)\b/.test(q) && q.split(' ').length <= 4) {
    return {
      text: `Halo, selamat datang di BKT Trade. Saya asisten katalog CV. Bhatara Kresna Tunggal. Saat ini ada ${available.length} barang tersedia di katalog. Silakan tanya nama barang, stok, harga, atau ketik "lihat semua barang".`,
      productIds: [], wa,
    };
  }

  // --- Terima kasih ---
  if (has(q, 'terima kasih', 'makasih', 'thanks')) {
    return { text: 'Sama-sama, senang bisa membantu. Kalau butuh penawaran proyek atau barang di luar katalog, admin kami siap lewat WhatsApp resmi.', productIds: [], wa: true };
  }

  // --- Kontak / WhatsApp ---
  if (has(q, 'whatsapp', 'wa admin', 'nomor admin', 'nomor wa', 'hubungi admin', 'kontak', 'telepon', 'no hp', 'nomor hp')) {
    return {
      text: `WhatsApp resmi admin BKT Trade: ${WA_DISPLAY}. Klik tombol WhatsApp di bawah untuk langsung chat dengan admin manusia (negosiasi, penawaran proyek, komplain).`,
      productIds: [], wa: true,
    };
  }

  // --- Alamat / lokasi ---
  if (has(q, 'alamat', 'lokasi', 'dimana', 'di mana', 'workshop', 'toko nya', 'tokonya')) {
    return {
      text: 'Kami di Jl. Pasir Kumeli, Kota Cimahi, Jawa Barat 40511. Barang bisa diambil sendiri di workshop (pilih "Ambil sendiri" saat checkout) atau dikirim ke seluruh Indonesia.',
      productIds: [], wa,
    };
  }

  // --- Pembayaran ---
  if (has(q, 'bayar', 'pembayaran', 'transfer', 'qris', 'cod', 'rekening')) {
    return {
      text: 'Metode pembayaran yang tersedia saat checkout:\n• Transfer bank\n• QRIS\n• COD (bayar di tempat)\n• PO perusahaan (termin, dengan invoice resmi)\n\nSetelah checkout, kirim detail pesanan ke WhatsApp admin untuk konfirmasi pembayaran. Invoice resmi bisa diunduh/dicetak dari halaman pesanan.',
      productIds: [], wa,
    };
  }

  // --- PO perusahaan / invoice ---
  if (has(q, 'po perusahaan', 'purchase order', 'invoice', 'termin', 'faktur')) {
    return {
      text: 'Bisa PO perusahaan. Saat checkout pilih metode "PO perusahaan (termin)" dan isi nama perusahaan — invoice resmi berkop CV. Bhatara Kresna Tunggal terbit per pesanan dan bisa dicetak/disimpan PDF. Untuk verifikasi termin, admin akan menghubungi lewat WhatsApp.',
      productIds: [], wa: true,
    };
  }

  // --- Pengiriman / ongkir ---
  if (has(q, 'kirim', 'ongkir', 'pengiriman', 'luar kota', 'luar pulau', 'ekspedisi', 'kargo')) {
    return {
      text: 'Kami kirim dari Cimahi ke seluruh Indonesia. Pilihan saat checkout (ongkir per kg):\n• Reguler 2–4 hari: Rp12.000/kg\n• Express 1–2 hari: Rp24.000/kg\n• Kargo industri 3–6 hari: Rp6.500/kg (cocok barang berat)\n• Ambil sendiri di workshop Cimahi: gratis\n\nOngkir final dihitung otomatis dari berat barang saat checkout.',
      productIds: [], wa,
    };
  }

  // --- Voucher ---
  if (has(q, 'voucher', 'diskon', 'promo', 'gratis ongkir')) {
    return {
      text: 'Voucher yang sedang berlaku:\n• BKTNEW10 — diskon 10% untuk pembeli baru\n• GRATISONGKIR — gratis ongkir\n\nMasukkan kodenya di keranjang sebelum checkout. Untuk pembelian proyek/jumlah banyak, minta harga khusus ke admin WhatsApp.',
      productIds: [], wa,
    };
  }

  // --- Status pesanan ---
  if (has(q, 'status pesanan', 'pesanan saya', 'cek pesanan', 'resi', 'paket saya')) {
    return {
      text: 'Status pesanan Anda bisa dilihat di menu "Pesanan" (navigasi bawah di HP). Untuk nomor resi dan update pengiriman, admin mengabari lewat WhatsApp — sebutkan kode pesanan Anda (BKT-...) saat chat admin.',
      productIds: [], wa: true,
    };
  }

  // --- Termurah / termahal ---
  if (has(q, 'termurah', 'paling murah', 'harga terendah')) {
    if (!available.length) return { text: 'Saat ini belum ada barang tersedia di katalog. Admin bisa bantu pengadaan lewat WhatsApp.', productIds: [], wa: true };
    const sorted = [...available].sort((a, b) => a.price - b.price).slice(0, 5);
    return {
      text: `Barang tersedia dengan harga terendah saat ini:\n${listText(sorted, 5)}`,
      productIds: sorted.map((p) => p.id), wa,
    };
  }
  if (has(q, 'termahal', 'paling mahal', 'harga tertinggi')) {
    if (!available.length) return { text: 'Saat ini belum ada barang tersedia di katalog. Admin bisa bantu pengadaan lewat WhatsApp.', productIds: [], wa: true };
    const sorted = [...available].sort((a, b) => b.price - a.price).slice(0, 5);
    return {
      text: `Barang tersedia dengan harga tertinggi saat ini:\n${listText(sorted, 5)}`,
      productIds: sorted.map((p) => p.id), wa,
    };
  }

  // --- Terlaris ---
  if (has(q, 'terlaris', 'paling laku', 'best seller')) {
    const sorted = [...catalog].sort((a, b) => b.sold - a.sold).slice(0, 5);
    if (!sorted.length) return { text: 'Katalog sedang kosong. Admin bisa bantu pengadaan lewat WhatsApp.', productIds: [], wa: true };
    return {
      text: `Barang terlaris di BKT Trade:\n${listText(sorted, 5)}`,
      productIds: sorted.map((p) => p.id), wa,
    };
  }

  // --- Semua barang / katalog ---
  if (has(q, 'semua barang', 'barang apa saja', 'apa saja yang tersedia', 'lihat katalog', 'daftar barang', 'list barang', 'jual apa', 'produk apa')) {
    if (!available.length) {
      return { text: 'Saat ini belum ada barang tersedia (stok habis / katalog belum diisi). Tim kami melayani pengadaan sesuai kebutuhan proyek — hubungi admin WhatsApp ya.', productIds: [], wa: true };
    }
    return {
      text: `Saat ini ada ${available.length} barang tersedia:\n${listText(available)}`,
      productIds: available.slice(0, 5).map((p) => p.id), wa,
    };
  }

  // --- Kategori ---
  const catId = detectCategory(text);
  const asksCategory = has(q, 'kategori', 'ada apa saja', 'apa saja');
  if (catId && asksCategory) {
    const inCat = catalog.filter((p) => p.cat === catId);
    const inCatAvail = inCat.filter((p) => Number(p.stock) > 0);
    if (!inCat.length) {
      return {
        text: `Kategori ${catLabel(catId)} saat ini belum ada barangnya di katalog. Kategori yang ada isinya: ${[...new Set(available.map((p) => catLabel(p.cat)))].join(', ') || 'belum ada'}. Untuk kebutuhan ${catLabel(catId)}, admin bisa bantu pengadaan lewat WhatsApp.`,
        productIds: [], wa: true,
      };
    }
    return {
      text: `Kategori ${catLabel(catId)} ada ${inCatAvail.length} barang tersedia${inCat.length > inCatAvail.length ? ` (${inCat.length - inCatAvail.length} stok habis)` : ''}:\n${listText(inCat)}`,
      productIds: inCat.slice(0, 5).map((p) => p.id), wa,
    };
  }

  // --- Cari produk spesifik (nama / stok / harga) ---
  const matches = matchProducts(text, catalog);
  if (matches.length === 1) {
    const p = matches[0];
    const stockText = Number(p.stock) > 0
      ? `Stok tersedia ${p.stock} unit`
      : 'Stok saat ini habis';
    return {
      text: `${p.name}\nHarga: ${rp(p.price)}${p.oldPrice ? ` (coret ${rp(p.oldPrice)})` : ''}\n${stockText} · sudah terjual ${p.sold} · kondisi ${p.cond} · kategori ${catLabel(p.cat)}${p.variants?.length > 1 ? `\nVarian: ${p.variants.join(', ')}` : ''}${p.desc ? `\n${p.desc}` : ''}`,
      productIds: [p.id], wa: Number(p.stock) <= 0,
    };
  }
  if (matches.length > 1) {
    return {
      text: `Saya menemukan ${matches.length} barang yang cocok:\n${listText(matches, 5)}\n\nKlik tombol barangnya untuk lihat detail, atau sebutkan nama yang lebih spesifik.`,
      productIds: matches.map((p) => p.id), wa,
    };
  }

  // --- Sebut kategori saja (tanpa nama barang spesifik) ---
  if (catId) {
    const inCat = catalog.filter((p) => p.cat === catId);
    const inCatAvail = inCat.filter((p) => Number(p.stock) > 0);
    if (inCat.length) {
      return {
        text: `Kategori ${catLabel(catId)} ada ${inCatAvail.length} barang tersedia${inCat.length > inCatAvail.length ? ` (${inCat.length - inCatAvail.length} stok habis)` : ''}:\n${listText(inCat)}`,
        productIds: inCat.slice(0, 5).map((p) => p.id), wa,
      };
    }
  }

  // --- Tanya stok/harga tanpa nama barang yang cocok ---
  if (has(q, 'stok', 'ready', 'harga', 'tersedia')) {
    return {
      text: `Boleh sebutkan nama barangnya? Saat ini ada ${available.length} barang tersedia. Ketik "lihat semua barang" untuk daftarnya, atau sebut nama barangnya, misalnya "stok plat orifice berapa?".`,
      productIds: [], wa,
    };
  }

  // --- Di luar kemampuan: jujur + arahkan WhatsApp ---
  const cats = [...new Set(available.map((p) => catLabel(p.cat)))];
  return {
    text: `Maaf, saya belum menemukan barang atau jawaban yang cocok untuk pertanyaan itu di katalog saat ini${cats.length ? ` (kategori tersedia: ${cats.join(', ')})` : ''}. Coba sebut nama barangnya, atau ketik "lihat semua barang". Untuk pengadaan barang di luar katalog, negosiasi, dan kebutuhan proyek, admin manusia kami siap membantu lewat WhatsApp resmi ${WA_DISPLAY}.`,
    productIds: [], wa: true,
  };
}

export const CHAT_CHIPS = [
  'Lihat semua barang',
  'Barang termurah',
  'Cara pembayaran',
  'Bisa PO perusahaan?',
  'Hubungi admin',
];
