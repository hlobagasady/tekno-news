import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { createSeedArticles, createSeedCategories } from '../data/seedData';
import type { Article, Category, SyncStatus } from '../types/news';
import { useAuth } from './AuthContext';

const STORAGE_ARTICLES = 'teknonews_articles_v1';
const STORAGE_CATEGORIES = 'teknonews_categories_v1';
const STORAGE_BOOKMARKS = 'teknonews_bookmarks_v1';
const STORAGE_LIKES = 'teknonews_likes_v1';
const STORAGE_FOLLOWED = 'teknonews_followed_v1';
const STORAGE_THEME = 'teknonews_theme_v1';
const STORAGE_READ_NOTIFICATIONS = 'teknonews_read_notifications_v1';

interface NewsContextValue {
  articles: Article[];
  publishedArticles: Article[];
  categories: Category[];
  bookmarkedIds: string[];
  likedIds: string[];
  followedSources: string[];
  unreadNotifications: Article[];
  darkMode: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  toggleDarkMode: () => void;
  toggleBookmark: (articleId: string) => Promise<boolean>;
  toggleLike: (articleId: string) => Promise<void>;
  toggleFollowSource: (sourceName: string) => void;
  markNotificationRead: (articleId: string) => void;
  clearNotifications: (articleIds?: string[]) => void;
  incrementView: (articleId: string) => void;
  upsertArticle: (article: Omit<Article, 'id' | 'created_at' | 'updated_at'> & { id?: string }) => Promise<Article>;
  deleteArticle: (articleId: string) => Promise<void>;
  upsertCategory: (category: Omit<Category, 'id' | 'created_at'> & { id?: string }) => Promise<Category>;
  deleteCategory: (categoryId: string) => Promise<void>;
  refreshFromCloud: () => Promise<void>;
  resetDemoData: () => void;
}

const NewsContext = createContext<NewsContextValue | null>(null);

function loadLocal<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore corrupt cache
  }
  const initial = fallback();
  localStorage.setItem(key, JSON.stringify(initial));
  return initial;
}

export const NewsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, isAdmin } = useAuth();

  const [articles, setArticles] = useState<Article[]>(() =>
    loadLocal(STORAGE_ARTICLES, createSeedArticles)
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    loadLocal(STORAGE_CATEGORIES, createSeedCategories)
  );
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    loadLocal(STORAGE_BOOKMARKS, () => [])
  );
  const [likedIds, setLikedIds] = useState<string[]>(() =>
    loadLocal(STORAGE_LIKES, () => [])
  );
  const [followedSources, setFollowedSources] = useState<string[]>(() =>
    loadLocal(STORAGE_FOLLOWED, () => ['TeknoNews Desk'])
  );
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadLocal(STORAGE_THEME, () => false)
  );
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() =>
    loadLocal(STORAGE_READ_NOTIFICATIONS, () => [])
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_ARTICLES, JSON.stringify(articles));
  }, [articles]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CATEGORIES, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_BOOKMARKS, JSON.stringify(bookmarkedIds));
  }, [bookmarkedIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_LIKES, JSON.stringify(likedIds));
  }, [likedIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_FOLLOWED, JSON.stringify(followedSources));
  }, [followedSources]);

  useEffect(() => {
    localStorage.setItem(STORAGE_THEME, JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_READ_NOTIFICATIONS, JSON.stringify(readNotificationIds.slice(-200)));
  }, [readNotificationIds]);

  const refreshFromCloud = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setSyncStatus('idle');
      setSyncError(null);
      return;
    }

    setSyncStatus('syncing');
    setSyncError(null);

    try {
      const [catRes, artRes] = await Promise.all([
        supabase.from('categories').select('*').order('created_at', { ascending: true }),
        supabase.from('articles').select('*').order('published_at', { ascending: false }),
      ]);

      if (catRes.error) throw catRes.error;
      if (artRes.error) throw artRes.error;

      if (catRes.data && catRes.data.length > 0) {
        setCategories(catRes.data as Category[]);
      }
      if (artRes.data && artRes.data.length > 0) {
        setArticles(artRes.data as Article[]);
      }

      if (user) {
        const bmRes = await supabase
          .from('user_bookmarks')
          .select('article_id')
          .eq('user_id', user.id);

        if (bmRes.error) throw bmRes.error;
        if (bmRes.data) {
          setBookmarkedIds(bmRes.data.map((row) => row.article_id as string));
        }
      }

      setSyncStatus('synced');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal sinkronisasi ke Supabase';
      setSyncStatus('error');
      setSyncError(message);
    }
  }, [user]);

  useEffect(() => {
    refreshFromCloud();
  }, [refreshFromCloud, isAdmin]);

  // Sinkronisasi realtime & fokus tab agar berita & notifikasi baru selalu terupdate
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let lastSyncAt = Date.now();
    const syncIfStale = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastSyncAt > 20_000) {
        lastSyncAt = Date.now();
        refreshFromCloud();
      }
    };

    const channel = supabase
      .channel('public-articles-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'articles' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id?: string } | null)?.id;
            if (deletedId) {
              setArticles((prev) => prev.filter((a) => a.id !== deletedId));
            }
            return;
          }

          const incoming = payload.new as Article | null;
          if (!incoming?.id) return;

          setArticles((prev) => {
            const exists = prev.some((a) => a.id === incoming.id);
            if (exists) {
              return prev.map((a) => (a.id === incoming.id ? incoming : a));
            }
            return [incoming, ...prev];
          });
        }
      )
      .subscribe();

    window.addEventListener('focus', syncIfStale);
    document.addEventListener('visibilitychange', syncIfStale);
    const pollTimer = window.setInterval(syncIfStale, 60_000);

    return () => {
      window.removeEventListener('focus', syncIfStale);
      document.removeEventListener('visibilitychange', syncIfStale);
      window.clearInterval(pollTimer);
      supabase?.removeChannel(channel);
    };
  }, [refreshFromCloud]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const toggleBookmark = async (articleId: string) => {
    // Bookmark hanya tersedia untuk pembaca yang sudah masuk/terdaftar.
    // Guard ini tetap diperlukan meskipun UI juga mengarahkan ke halaman profil.
    if (!profile || profile.isGuest) {
      return false;
    }

    const exists = bookmarkedIds.includes(articleId);
    const next = exists
      ? bookmarkedIds.filter((id) => id !== articleId)
      : [...bookmarkedIds, articleId];
    setBookmarkedIds(next);

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        if (exists) {
          const { error } = await supabase
            .from('user_bookmarks')
            .delete()
            .eq('user_id', user.id)
            .eq('article_id', articleId);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('user_bookmarks').upsert(
            {
              id: crypto.randomUUID(),
              user_id: user.id,
              article_id: articleId,
            },
            { onConflict: 'user_id,article_id' }
          );
          if (error) throw error;
        }
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Gagal menyinkronkan bookmark');
      }
    }

    return true;
  };

  const toggleLike = async (articleId: string) => {
    const alreadyLiked = likedIds.includes(articleId);
    setLikedIds((prev) =>
      alreadyLiked ? prev.filter((id) => id !== articleId) : [...prev, articleId]
    );

    let updatedLikesCount = 0;
    setArticles((prev) =>
      prev.map((a) => {
        if (a.id !== articleId) return a;
        updatedLikesCount = Math.max(0, a.likes_count + (alreadyLiked ? -1 : 1));
        return { ...a, likes_count: updatedLikesCount };
      })
    );

    if (isSupabaseConfigured && supabase && user) {
      try {
        await supabase
          .from('articles')
          .update({ likes_count: updatedLikesCount })
          .eq('id', articleId);
      } catch {
        // Non-blocking for reader likes
      }
    }
  };

  const toggleFollowSource = (sourceName: string) => {
    setFollowedSources((prev) =>
      prev.includes(sourceName) ? prev.filter((s) => s !== sourceName) : [...prev, sourceName]
    );
  };

  const incrementView = useCallback((articleId: string) => {
    setArticles((prev) =>
      prev.map((a) => (a.id === articleId ? { ...a, views_count: a.views_count + 1 } : a))
    );
  }, []);

  const upsertArticle = async (
    payload: Omit<Article, 'id' | 'created_at' | 'updated_at'> & { id?: string }
  ): Promise<Article> => {
    const now = new Date().toISOString();
    const existing = payload.id ? articles.find((a) => a.id === payload.id) : undefined;
    const record: Article = {
      ...payload,
      id: existing ? existing.id : crypto.randomUUID(),
      user_id: user?.id ?? existing?.user_id ?? null,
      created_at: existing ? existing.created_at : now,
      updated_at: now,
    };

    setArticles((prev) => {
      const exists = prev.some((a) => a.id === record.id);
      if (exists) return prev.map((a) => (a.id === record.id ? record : a));
      return [record, ...prev];
    });

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const { error } = await supabase.from('articles').upsert(record, { onConflict: 'id' });
        if (error) throw error;
        setSyncStatus('synced');

        const isNewlyPublished =
          record.status === 'published' && (!existing || existing.status !== 'published');
        if (isNewlyPublished) {
          const { data: sessionData } = await supabase.auth.getSession();
          const accessToken = sessionData.session?.access_token;
          if (accessToken) {
            fetch('/api/notify-subscribers', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${accessToken}`,
              },
              body: JSON.stringify({
                articleId: record.id,
                title: record.title,
                excerpt: record.excerpt,
                slug: record.slug,
                coverImage: record.cover_image,
                categorySlug: record.category_slug,
                sourceName: record.source_name,
              }),
            }).catch(() => {
              // Non-blocking: kegagalan kirim email tidak menggagalkan simpan artikel
            });
          }
        }
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Gagal menyimpan artikel ke Supabase');
      }
    }

    return record;
  };

  const deleteArticle = async (articleId: string) => {
    setArticles((prev) => prev.filter((a) => a.id !== articleId));
    setBookmarkedIds((prev) => prev.filter((id) => id !== articleId));

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const { error } = await supabase.from('articles').delete().eq('id', articleId);
        if (error) throw error;
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Gagal menghapus artikel dari Supabase');
      }
    }
  };

  const upsertCategory = async (
    payload: Omit<Category, 'id' | 'created_at'> & { id?: string }
  ): Promise<Category> => {
    const now = new Date().toISOString();
    const existing = payload.id ? categories.find((c) => c.id === payload.id) : undefined;
    const record: Category = {
      ...payload,
      id: existing ? existing.id : crypto.randomUUID(),
      user_id: user?.id ?? existing?.user_id ?? null,
      created_at: existing ? existing.created_at : now,
    };

    setCategories((prev) => {
      const exists = prev.some((c) => c.id === record.id);
      if (exists) return prev.map((c) => (c.id === record.id ? record : c));
      return [...prev, record];
    });

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const { error } = await supabase.from('categories').upsert(record, { onConflict: 'id' });
        if (error) throw error;
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Gagal menyimpan kategori ke Supabase');
      }
    }

    return record;
  };

  const deleteCategory = async (categoryId: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const { error } = await supabase.from('categories').delete().eq('id', categoryId);
        if (error) throw error;
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Gagal menghapus kategori dari Supabase');
      }
    }
  };

  const resetDemoData = () => {
    const seededCats = createSeedCategories();
    const seededArts = createSeedArticles();
    setCategories(seededCats);
    setArticles(seededArts);
  };

  const publishedArticles = articles
    .filter((a) => a.status === 'published')
    .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());

  const unreadNotifications = publishedArticles
    .slice(0, 20)
    .filter((a) => !readNotificationIds.includes(a.id));

  const markNotificationRead = useCallback((articleId: string) => {
    setReadNotificationIds((prev) => (prev.includes(articleId) ? prev : [...prev, articleId]));
  }, []);

  const clearNotifications = useCallback(
    (articleIds?: string[]) => {
      const targetIds = articleIds ?? unreadNotifications.map((a) => a.id);
      if (targetIds.length === 0) return;
      setReadNotificationIds((prev) => {
        const merged = new Set([...prev, ...targetIds]);
        return Array.from(merged).slice(-200);
      });
    },
    [unreadNotifications]
  );

  return (
    <NewsContext.Provider
      value={{
        articles,
        publishedArticles,
        categories,
        bookmarkedIds,
        likedIds,
        followedSources,
        unreadNotifications,
        darkMode,
        syncStatus,
        syncError,
        toggleDarkMode,
        toggleBookmark,
        toggleLike,
        toggleFollowSource,
        markNotificationRead,
        clearNotifications,
        incrementView,
        upsertArticle,
        deleteArticle,
        upsertCategory,
        deleteCategory,
        refreshFromCloud,
        resetDemoData,
      }}
    >
      {children}
    </NewsContext.Provider>
  );
};

export function useNews() {
  const ctx = useContext(NewsContext);
  if (!ctx) throw new Error('useNews must be used inside NewsProvider');
  return ctx;
}
