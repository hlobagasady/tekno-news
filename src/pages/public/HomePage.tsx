import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Bookmark, CheckCheck, ChevronLeft, ChevronRight, Flame, Loader2, X } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { useNews } from '../../context/NewsContext';
import { useAuth } from '../../context/AuthContext';
import { formatRelativeTime } from '../../utils/format';

const FEED_PAGE_SIZE = 6;

export const HomePage: React.FC = () => {
  const {
    publishedArticles,
    categories,
    bookmarkedIds,
    unreadNotifications,
    markNotificationRead,
    clearNotifications,
    toggleBookmark,
    darkMode,
  } = useNews();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const isReader = !!profile && !profile.isGuest;
  const visibleBookmarkedIds = isReader ? bookmarkedIds : [];
  const handleBookmark = async (articleId: string) => {
    if (!isReader) {
      navigate('/profile');
      return;
    }
    await toggleBookmark(articleId);
  };
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [heroIndex, setHeroIndex] = useState(0);
  const [showBreakingSheet, setShowBreakingSheet] = useState(false);
  const [visibleCount, setVisibleCount] = useState(FEED_PAGE_SIZE);
  const [animatedFromIndex, setAnimatedFromIndex] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(FEED_PAGE_SIZE);
    setAnimatedFromIndex(0);
  }, [selectedCategory]);

  const featuredArticles = useMemo(() => {
    const featured = publishedArticles.filter((a) => a.is_featured);
    return featured.length > 0 ? featured : publishedArticles.slice(0, 3);
  }, [publishedArticles]);

  const activeHero = featuredArticles[heroIndex % Math.max(1, featuredArticles.length)];

  const feedArticles = useMemo(() => {
    if (selectedCategory === 'all') return publishedArticles;
    return publishedArticles.filter((a) => a.category_slug === selectedCategory);
  }, [publishedArticles, selectedCategory]);

  const visibleFeedArticles = useMemo(
    () => feedArticles.slice(0, visibleCount),
    [feedArticles, visibleCount]
  );

  const remainingCount = Math.max(0, feedArticles.length - visibleFeedArticles.length);

  const handleLoadMore = useCallback(() => {
    if (isLoadingMore || remainingCount === 0) return;
    setIsLoadingMore(true);
    window.setTimeout(() => {
      setAnimatedFromIndex(visibleCount);
      setVisibleCount((prev) => prev + FEED_PAGE_SIZE);
      setIsLoadingMore(false);
    }, 350);
  }, [isLoadingMore, remainingCount, visibleCount]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || remainingCount === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: '120px 0px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [handleLoadMore, remainingCount]);

  const handleCloseNotifications = () => {
    if (unreadNotifications.length > 0) {
      clearNotifications(unreadNotifications.map((item) => item.id));
    }
    setShowBreakingSheet(false);
  };

  const getCategoryName = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name || slug;

  const handleNextHero = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHeroIndex((prev) => (prev + 1) % Math.max(1, featuredArticles.length));
  };

  const handlePrevHero = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHeroIndex(
      (prev) => (prev - 1 + Math.max(1, featuredArticles.length)) % Math.max(1, featuredArticles.length)
    );
  };

  return (
    <div className="px-5 pt-5">
      {/* Header */}
      <header className="flex items-center justify-between mb-5">
        <BrandLogo inverted={darkMode} />
        <button
          type="button"
          onClick={() => setShowBreakingSheet(true)}
          aria-label="Notifikasi Berita Baru"
          className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
            darkMode
              ? 'bg-slate-800/80 text-slate-200 hover:bg-slate-700'
              : 'bg-white text-[#141928] shadow-sm border border-slate-100 hover:bg-slate-50'
          }`}
        >
          <Bell className="w-[19px] h-[19px]" />
          {unreadNotifications.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#e4c150] text-[#141928] text-[10px] font-extrabold flex items-center justify-center ring-2 ring-white dark:ring-[#101624]">
              {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
            </span>
          )}
        </button>
      </header>

      {/* Featured Hero Card */}
      {activeHero && (
        <section className="mb-6">
          <div className="relative rounded-[26px] overflow-hidden h-[340px] shadow-xl shadow-slate-900/10 group">
            <Link to={`/article/${activeHero.slug}`} className="block w-full h-full">
              <img
                src={activeHero.cover_image}
                alt={activeHero.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B101D] via-[#0B101D]/45 to-black/15" />
            </Link>

            {/* Top Controls inside Hero */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
              {activeHero.is_breaking ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e4c150] text-[#141928] text-[11px] font-bold tracking-wide uppercase shadow-md">
                  <Flame className="w-3.5 h-3.5" /> Breaking
                </span>
              ) : (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-black/35 backdrop-blur-md text-white/95 text-[11px] font-semibold">
                  Sorotan Utama
                </span>
              )}

              <button
                type="button"
                onClick={() => handleBookmark(activeHero.id)}
                aria-label="Simpan artikel"
                className={`pointer-events-auto w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-lg ${
                  visibleBookmarkedIds.includes(activeHero.id)
                    ? 'bg-[#e4c150] text-[#141928]'
                    : 'bg-[#e4c150]/90 text-[#141928] hover:bg-[#d4b13f]'
                }`}
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={bookmarkedIds.includes(activeHero.id) ? 'currentColor' : 'none'}
                />
              </button>
            </div>

            {/* Carousel arrows when multiple featured */}
            {featuredArticles.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevHero}
                  aria-label="Sebelumnya"
                  className="absolute z-20 left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 backdrop-blur-md text-white/90 flex items-center justify-center hover:bg-black/50 transition pointer-events-auto"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextHero}
                  aria-label="Berikutnya"
                  className="absolute z-20 right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 backdrop-blur-md text-white/90 flex items-center justify-center hover:bg-black/50 transition pointer-events-auto"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {/* Bottom Content Overlay */}
            <Link
              to={`/article/${activeHero.slug}`}
              className="absolute bottom-0 inset-x-0 p-5 text-white"
            >
              <div className="flex items-center gap-2.5 mb-2.5">
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-semibold text-white">
                  {getCategoryName(activeHero.category_slug)}
                </span>
                <span className="text-[11px] text-white/80 font-medium">
                  {activeHero.read_time_minutes} mnt baca
                </span>
              </div>

              <h1 className="text-[19px] leading-[1.3] font-bold tracking-tight line-clamp-3 mb-3.5">
                {activeHero.title}
              </h1>

              <div className="flex items-center justify-between text-[11px] text-white/80 mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#1e8ee5] text-white font-bold text-[10px] flex items-center justify-center">
                    {activeHero.source_name.charAt(0)}
                  </span>
                  <span className="font-semibold text-white uppercase tracking-wide">
                    {activeHero.source_name}
                  </span>
                </div>
                <span>{formatRelativeTime(activeHero.published_at)}</span>
              </div>

              {/* Carousel progress bar */}
              {featuredArticles.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {featuredArticles.map((item, idx) => (
                    <span
                      key={item.id}
                      className={`h-1 rounded-full transition-all duration-300 ${
                        idx === heroIndex % featuredArticles.length
                          ? 'flex-1 bg-[#1e8ee5]'
                          : 'w-6 bg-white/30'
                      }`}
                    />
                  ))}
                </div>
              )}
            </Link>
          </div>
        </section>
      )}

      {/* Horizontal Category Pills */}
      <section className="mb-5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
              selectedCategory === 'all'
                ? darkMode
                  ? 'bg-white text-[#141928] shadow-sm'
                  : 'bg-[#141928] text-white shadow-sm'
                : darkMode
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-500 hover:text-[#141928]'
            }`}
          >
            Terbaru
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                  active
                    ? darkMode
                      ? 'bg-white text-[#141928] shadow-sm'
                      : 'bg-[#141928] text-white shadow-sm'
                    : darkMode
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-500 hover:text-[#141928]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Vertical News Feed List */}
      <section className="space-y-3.5">
        {feedArticles.length === 0 ? (
          <div
            className={`rounded-2xl p-8 text-center border ${
              darkMode
                ? 'bg-slate-900/60 border-slate-800 text-slate-400'
                : 'bg-white border-slate-100 text-slate-500'
            }`}
          >
            <p className="text-sm font-medium">Belum ada berita di kategori ini.</p>
          </div>
        ) : (
          visibleFeedArticles.map((article, idx) => {
                    const isSaved = visibleBookmarkedIds.includes(article.id);
                    const isNewlyLoaded = idx >= animatedFromIndex;
            return (
              <article
                key={article.id}
                style={
                  isNewlyLoaded
                    ? { animationDelay: `${(idx - animatedFromIndex) * 55}ms` }
                    : undefined
                }
                className={`group rounded-2xl p-3 flex items-center gap-3.5 transition-all border ${
                  isNewlyLoaded ? 'animate-fade-in-up' : ''
                } ${
                  darkMode
                    ? 'bg-[#151D2F] border-slate-800/80 hover:border-slate-700'
                    : 'bg-white border-slate-100 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-md'
                }`}
              >
                <Link
                  to={`/article/${article.slug}`}
                  className="shrink-0 w-[86px] h-[86px] rounded-xl overflow-hidden bg-slate-200"
                >
                  <img
                    src={article.cover_image}
                    alt={article.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium truncate">
                      <span className="text-[#1e8ee5] font-semibold">
                        {getCategoryName(article.category_slug)}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>
                        {article.read_time_minutes} mnt baca
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBookmark(article.id)}
                      aria-label="Simpan berita"
                      className={`shrink-0 p-1 rounded-lg transition-colors ${
                        isSaved
                          ? 'text-[#e4c150]'
                          : darkMode
                          ? 'text-slate-500 hover:text-slate-300'
                          : 'text-slate-300 hover:text-[#e4c150]'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <Link to={`/article/${article.slug}`}>
                    <h2
                      className={`text-[14px] leading-snug font-bold line-clamp-2 mb-1.5 transition-colors group-hover:text-[#1e8ee5] ${
                        darkMode ? 'text-slate-100' : 'text-[#141928]'
                      }`}
                    >
                      {article.title}
                    </h2>
                  </Link>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate">{article.source_name}</span>
                    <span className="shrink-0">{formatRelativeTime(article.published_at)}</span>
                  </div>
                </div>
              </article>
            );
          })
        )}

        {/* Loading Shimmer Preview during Load More */}
        {isLoadingMore && (
          <div className="space-y-3.5" aria-hidden="true">
            {[0, 1].map((skeletonIdx) => (
              <div
                key={skeletonIdx}
                className={`rounded-2xl p-3 flex items-center gap-3.5 border animate-pulse ${
                  darkMode ? 'bg-[#151D2F] border-slate-800/80' : 'bg-white border-slate-100'
                }`}
              >
                <div
                  className={`w-[86px] h-[86px] rounded-xl shrink-0 ${
                    darkMode ? 'bg-slate-800' : 'bg-slate-200'
                  }`}
                />
                <div className="flex-1 space-y-2.5">
                  <div className={`h-3 w-24 rounded ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
                  <div className={`h-4 w-full rounded ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
                  <div className={`h-3 w-1/2 rounded ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Auto Load More Sentinel */}
        {remainingCount > 0 && (
          <div ref={loadMoreRef} className="py-3 flex items-center justify-center">
            {isLoadingMore ? (
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1e8ee5]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Memuat berita lainnya...</span>
              </div>
            ) : (
              <span className="text-[11px] text-slate-400">
                Gulir ke bawah untuk memuat {remainingCount} berita lainnya
              </span>
            )}
          </div>
        )}

        {feedArticles.length > FEED_PAGE_SIZE && remainingCount === 0 && !isLoadingMore && (
          <p className="text-center text-[11px] text-slate-400 pt-1">
            Semua {feedArticles.length} berita sudah ditampilkan.
          </p>
        )}
      </section>

      {/* Breaking & New Articles Notification Sheet */}
      {showBreakingSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={handleCloseNotifications}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[400px] rounded-3xl p-5 shadow-2xl border animate-fade-in-up ${
              darkMode
                ? 'bg-[#151D2F] border-slate-800 text-slate-100'
                : 'bg-white border-slate-100 text-[#141928]'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    unreadNotifications.length > 0 ? 'bg-[#e4c150] animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <h3 className="font-bold text-base">Notifikasi Berita</h3>
              </div>
              <div className="flex items-center gap-1.5">
                {unreadNotifications.length > 0 && (
                  <button
                    type="button"
                    onClick={() => clearNotifications(unreadNotifications.map((item) => item.id))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold text-[#1e8ee5] hover:bg-[#1e8ee5]/10 transition"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Bersihkan
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCloseNotifications}
                  aria-label="Tutup notifikasi"
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {unreadNotifications.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Semua notifikasi sudah dibaca. Belum ada berita baru.
              </p>
            ) : (
              <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                {unreadNotifications.map((item) => (
                  <Link
                    key={item.id}
                    to={`/article/${item.slug}`}
                    onClick={() => {
                      markNotificationRead(item.id);
                      setShowBreakingSheet(false);
                    }}
                    className={`block p-3 rounded-2xl border transition ${
                      darkMode
                        ? 'bg-slate-900/60 border-slate-800 hover:border-[#1e8ee5]/50'
                        : 'bg-slate-50 border-slate-100 hover:border-[#1e8ee5]/30'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      {item.is_breaking ? (
                        <span className="font-bold text-[#e4c150] uppercase">Breaking</span>
                      ) : (
                        <span className="font-bold text-[#1e8ee5] uppercase">Berita Baru</span>
                      )}
                      <span className="text-slate-400">{formatRelativeTime(item.published_at)}</span>
                    </div>
                    <p className="text-sm font-bold leading-snug line-clamp-2">{item.title}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
