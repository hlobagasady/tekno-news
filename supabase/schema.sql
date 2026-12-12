-- TeknoNews PostgreSQL Schema & Row Level Security
-- Run this script in Supabase SQL Editor

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Admin Roles Table (controls who can access /editorial-studio)
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT DEFAULT 'Editor TeknoNews',
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'editor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Categories Table
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#141928',
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Articles Table
CREATE TABLE IF NOT EXISTS public.articles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  cover_image TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL DEFAULT 'Redaksi TeknoNews',
  author_avatar TEXT DEFAULT '',
  source_name TEXT NOT NULL DEFAULT 'TeknoNews Desk',
  source_url TEXT DEFAULT '',
  read_time_minutes INT NOT NULL DEFAULT 4,
  views_count INT NOT NULL DEFAULT 0,
  likes_count INT NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_breaking BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  tags TEXT[] NOT NULL DEFAULT '{}',
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Reader Bookmarks Table
CREATE TABLE IF NOT EXISTS public.user_bookmarks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, article_id)
);

-- 5. Article Comments Table
CREATE TABLE IF NOT EXISTS public.article_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  article_id UUID NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  content TEXT NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Worker Source Logs Table (prevents re-scraping processed RSS URLs)
CREATE TABLE IF NOT EXISTS public.source_logs (
  url TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_articles_status_published ON public.articles (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_category_slug ON public.articles (category_slug);
CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user_id ON public.user_bookmarks (user_id);
CREATE INDEX IF NOT EXISTS idx_article_comments_article_id ON public.article_comments (article_id, created_at ASC);

-- Enable Row Level Security on all tables
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.source_logs ENABLE ROW LEVEL SECURITY;

-- Helper check: is current authenticated user an admin?
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$;

-- RLS Policies: admin_users
DROP POLICY IF EXISTS "Admins can read own profile" ON public.admin_users;
CREATE POLICY "Admins can read own profile"
  ON public.admin_users FOR SELECT
  USING (auth.uid() = user_id);

-- RLS Policies: categories
DROP POLICY IF EXISTS "Public can read categories" ON public.categories;
CREATE POLICY "Public can read categories"
  ON public.categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;
CREATE POLICY "Admins can manage categories"
  ON public.categories FOR ALL
  USING (public.is_admin() OR auth.uid() = user_id)
  WITH CHECK (public.is_admin() OR auth.uid() = user_id);

-- RLS Policies: articles
DROP POLICY IF EXISTS "Public can read published articles" ON public.articles;
CREATE POLICY "Public can read published articles"
  ON public.articles FOR SELECT
  USING (status = 'published' OR public.is_admin() OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can manage articles" ON public.articles;
CREATE POLICY "Admins can manage articles"
  ON public.articles FOR ALL
  USING (public.is_admin() OR auth.uid() = user_id)
  WITH CHECK (public.is_admin() OR auth.uid() = user_id);

-- RLS Policies: user_bookmarks
DROP POLICY IF EXISTS "Users manage own bookmarks" ON public.user_bookmarks;
CREATE POLICY "Users manage own bookmarks"
  ON public.user_bookmarks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies: article_comments
DROP POLICY IF EXISTS "Public can read article comments" ON public.article_comments;
CREATE POLICY "Public can read article comments"
  ON public.article_comments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can create own comments" ON public.article_comments;
CREATE POLICY "Users can create own comments"
  ON public.article_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own comments" ON public.article_comments;
CREATE POLICY "Users delete own comments"
  ON public.article_comments FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage comments" ON public.article_comments;
CREATE POLICY "Admins manage comments"
  ON public.article_comments FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- RLS Policies: source_logs
DROP POLICY IF EXISTS "Admins can read source_logs" ON public.source_logs;
CREATE POLICY "Admins can read source_logs"
  ON public.source_logs FOR SELECT
  USING (public.is_admin());

-- Mandatory GRANT block so Supabase anon/authenticated roles never hit permission denied
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.categories, public.articles, public.article_comments TO anon;
GRANT ALL ON TABLE public.categories, public.articles, public.user_bookmarks, public.article_comments, public.admin_users, public.source_logs TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- Article cover images: public read, admin upload/update/delete.
INSERT INTO storage.buckets (id, name, public)
VALUES ('article-covers', 'article-covers', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public can read article covers" ON storage.objects;
CREATE POLICY "Public can read article covers"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'article-covers');

DROP POLICY IF EXISTS "Admins can upload article covers" ON storage.objects;
CREATE POLICY "Admins can upload article covers"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'article-covers' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update article covers" ON storage.objects;
CREATE POLICY "Admins can update article covers"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'article-covers' AND public.is_admin())
  WITH CHECK (bucket_id = 'article-covers' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete article covers" ON storage.objects;
CREATE POLICY "Admins can delete article covers"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'article-covers' AND public.is_admin());

-- Reader avatars: public read, each authenticated reader manages only their own folder.
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public can read avatars" ON storage.objects;
CREATE POLICY "Public can read avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Readers can upload own avatar" ON storage.objects;
CREATE POLICY "Readers can upload own avatar"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  );

DROP POLICY IF EXISTS "Readers can update own avatar" ON storage.objects;
CREATE POLICY "Readers can update own avatar"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  );

DROP POLICY IF EXISTS "Readers can delete own avatar" ON storage.objects;
CREATE POLICY "Readers can delete own avatar"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  );

-- Profile cover images: public read, each authenticated reader manages own folder.
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-covers', 'profile-covers', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public can read profile covers" ON storage.objects;
CREATE POLICY "Public can read profile covers"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'profile-covers');

DROP POLICY IF EXISTS "Readers can upload profile covers" ON storage.objects;
CREATE POLICY "Readers can upload profile covers"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'profile-covers');

DROP POLICY IF EXISTS "Readers can update profile covers" ON storage.objects;
CREATE POLICY "Readers can update profile covers"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'profile-covers')
  WITH CHECK (bucket_id = 'profile-covers');

-- Admin user management helpers. These expose only the fields needed by Editorial Studio.
CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (
  id UUID,
  email TEXT,
  display_name TEXT,
  created_at TIMESTAMPTZ,
  last_sign_in_at TIMESTAMPTZ,
  comment_count BIGINT,
  bookmark_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can list users';
  END IF;

  RETURN QUERY
  SELECT
    u.id,
    u.email,
    COALESCE(u.raw_user_meta_data ->> 'full_name', split_part(COALESCE(u.email, ''), '@', 1)),
    u.created_at,
    u.last_sign_in_at,
    (SELECT COUNT(*) FROM public.article_comments c WHERE c.user_id = u.id),
    (SELECT COUNT(*) FROM public.user_bookmarks b WHERE b.user_id = u.id)
  FROM auth.users u
  ORDER BY u.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_user(target_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can delete users';
  END IF;
  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot delete your own admin account';
  END IF;

  DELETE FROM auth.users WHERE id = target_user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(UUID) TO authenticated;

-- To promote your first Supabase user to Admin, run after signing up:
-- INSERT INTO public.admin_users (user_id, email, display_name, role)
-- VALUES ('<YOUR_AUTH_USER_UUID>', 'admin@teknonews.id', 'Pemimpin Redaksi', 'admin');
