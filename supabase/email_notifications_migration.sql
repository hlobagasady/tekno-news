-- Migration untuk mencatat pengiriman email notifikasi artikel baru
-- Jalankan di Supabase SQL Editor

CREATE TABLE IF NOT EXISTS public.email_notification_logs (
  article_id UUID PRIMARY KEY REFERENCES public.articles(id) ON DELETE CASCADE,
  recipient_count INT NOT NULL DEFAULT 0,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.email_notification_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read email_notification_logs" ON public.email_notification_logs;
CREATE POLICY "Admins can read email_notification_logs"
  ON public.email_notification_logs FOR SELECT
  USING (public.is_admin());

GRANT SELECT ON TABLE public.email_notification_logs TO authenticated;
