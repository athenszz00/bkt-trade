import { createClient } from '@supabase/supabase-js';

/* ============================================================
   Klien Supabase untuk BKT Trade.

   Nilai dibaca dari environment variables Vite:
   - VITE_SUPABASE_URL       : Project URL dari dashboard Supabase
   - VITE_SUPABASE_ANON_KEY  : anon public key dari dashboard Supabase

   Di Vercel, kedua nilai ini dipasang di:
   Project bkt-trade → Settings → Environment Variables,
   lalu Redeploy. Untuk jalan di lokal, salin .env.example
   menjadi .env.local dan isi nilainya.

   PENTING: yang dipakai di sini HANYA anon public key.
   JANGAN PERNAH memakai service_role key di frontend atau di
   env var berawalan VITE_ — kunci itu melewati semua keamanan
   database dan akan terbaca oleh siapa pun yang membuka web.

   Bila env belum terpasang, `backendReady` = false dan aplikasi
   tetap jalan dalam mode demo/fallback (katalog contoh lokal +
   mode admin PIN), persis seperti sebelum backend tersambung.
   ============================================================ */

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const backendReady = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = backendReady
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
