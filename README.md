# TeknoNews — Portal Berita PWA (Mobile-First Public + Desktop-First Admin Studio)

Aplikasi portal berita profesional berbasis **React 18 + TypeScript + Tailwind CSS v4 + Vite PWA + Supabase** dengan pemisahan ketat antara tampilan pembaca publik dan ruang kendali redaksi.

## Arsitektur & Fitur Utama

### 1. Portal Publik (Mobile-First)
- **Tampilan Editorial Modern**: Shell mobile-first (`max-w-[440px]`) dengan kartu Sorotan Utama (Hero Carousel), tab kategori horizontal, daftar berita bersih, serta halaman detail artikel bergaya majalah (`Newsreader` + `Plus Jakarta Sans`).
- **Interaksi Pembaca**: Pencarian instan & topik populer, simpan artikel (Bookmark), sukai artikel, ikuti kanal/sumber, notifikasi *Breaking News*, serta mode Terang & Gelap.
- **Akun Pembaca**: Mendukung Email/Password, Google OAuth (via Supabase), dan **Mode Tamu / Lokal** agar langsung dapat dicoba tanpa konfigurasi `.env.local`.
- **Tanpa Tautan Admin**: Tidak ada tombol, menu, atau petunjuk apa pun di antarmuka publik yang mengarah ke halaman admin.

### 2. Editorial Studio / Admin Panel (Desktop-First & Tersembunyi)
- **Rute Khusus**: Hanya dapat diakses secara langsung melalui URL **`/editorial-studio`**.
- **Antarmuka Desktop Penuh**: Sidebar navigasi persisten, dashboard KPI redaksi, grafik distribusi kategori, manajemen berita lengkap (CRUD, status *Tayang/Draft/Arsip*, *Sorotan Utama*, *Breaking News*), editor artikel dua kolom dengan pratinjau sampul, manajemen kategori, serta ekspor cadangan JSON.
- **Autentikasi Redaksi**:
  - **Mode Lokal (tanpa `.env.local`)**:
    - Email: `admin@teknonews.id`
    - Kata sandi: `TeknoAdmin2026!`
  - **Mode Cloud (Supabase aktif)**: Memverifikasi akun Supabase Auth terhadap tabel `public.admin_users`.

---

## Menjalankan Secara Lokal

```powershell
# 1. Install dependensi
npm.cmd install

# 2. Jalankan development server
npm.cmd run dev

# 3. Build produksi + PWA
npm.cmd run build
```

- Portal Publik: `http://localhost:5173/`
- Editorial Studio (Admin): `http://localhost:5173/editorial-studio`

---

## Konfigurasi Supabase (Cloud Sync & RLS)

1. Buat proyek baru di [Supabase](https://supabase.com/).
2. Salin `.env.example` menjadi `.env.local` dan isi kredensial proyek Anda:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
3. Buka **SQL Editor** di dashboard Supabase, lalu jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql). Skrip ini membuat tabel `admin_users`, `categories`, `articles`, `user_bookmarks`, mengaktifkan **Row Level Security (RLS)**, dan memberikan izin `GRANT` yang dibutuhkan.
4. **Pengujian Awal Auth**: Jika belum mengonfigurasi custom SMTP, nonaktifkan sementara opsi **"Confirm email"** di *Authentication → Providers → Email* agar pendaftaran akun baru langsung aktif.
5. **Menjadikan Akun Pertama sebagai Admin**:
   Setelah mendaftar melalui aplikasi (atau membuat user di *Authentication → Users*), jalankan query berikut di SQL Editor dengan UUID user Anda:
   ```sql
   INSERT INTO public.admin_users (user_id, email, display_name, role)
   VALUES ('<UUID_USER_ANDA>', 'admin@teknonews.id', 'Pemimpin Redaksi', 'admin');
   ```

---

## Deployment ke Vercel

Proyek ini sudah dilengkapi `vercel.json` dengan SPA rewrite (`/(.*) -> /index.html`) dan cache header untuk `/sw.js` serta `/manifest.webmanifest`.

1. Push repositori ke GitHub/GitLab/Bitbucket.
2. Import proyek di [Vercel](https://vercel.com/) (Framework Preset: **Vite**).
3. Tambahkan Environment Variables (`VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`) di pengaturan proyek Vercel.
4. Deploy — PWA manifest dan service worker akan otomatis terpasang.
