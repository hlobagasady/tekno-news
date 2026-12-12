-- Migration untuk mendukung Python News Worker (tekno-news-worker)
-- Jalankan di Supabase SQL Editor jika schema.sql utama sudah pernah dijalankan sebelumnya.

-- 1. Tambah kolom source_url opsional di articles (untuk pelacakan sumber asli)
ALTER TABLE public.articles
ADD COLUMN IF NOT EXISTS source_url TEXT DEFAULT '';

-- 2. Tabel log URL sumber agar tidak di-scrape ulang
CREATE TABLE IF NOT EXISTS public.source_logs (
  url TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Aktifkan RLS pada source_logs (hanya service_role / admin yang mengakses)
ALTER TABLE public.source_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read source_logs" ON public.source_logs;
CREATE POLICY "Admins can read source_logs"
  ON public.source_logs FOR SELECT
  USING (public.is_admin());

GRANT ALL ON TABLE public.source_logs TO authenticated;
