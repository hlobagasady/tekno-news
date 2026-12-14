import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Search as SearchIcon, TrendingUp, X } from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import { useAuth } from '../../context/AuthContext';
import { formatRelativeTime } from '../../utils/format';

const TRENDING_TOPICS = ['AI', 'Chip 2nm', 'Startup', 'Deepfake', 'Data Center', 'ESG'];

export const SearchPage: React.FC = () => {
  const { publishedArticles, categories, bookmarkedIds, toggleBookmark, darkMode } = useNews();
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
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const isDefaultView = !query.trim() && selectedCategory === 'all';

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = publishedArticles.filter((article) => {
      const matchCat = selectedCategory === 'all' || article.category_slug === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.author_name.toLowerCase().includes(q) ||
        article.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    return isDefaultView ? filtered.slice(0, 10) : filtered;
  }, [publishedArticles, query, selectedCategory, isDefaultView]);

  const getCategoryName = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name || slug;

  return (
    <div className="px-5 pt-6">
      <h1 className="text-2xl font-extrabold tracking-tight mb-4">Jelajahi Berita</h1>

      {/* Search Bar */}
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border mb-5 transition-all focus-within:ring-2 focus-within:ring-[#1e8ee5]/25 ${
          darkMode
            ? 'bg-[#151D2F] border-slate-800 text-slate-100'
            : 'bg-white border-slate-200/80 text-[#141928] shadow-xs'
        }`}
      >
        <SearchIcon className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari berita, topik, atau penulis..."
          className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Hapus pencarian"
            className="p-1 rounded-full text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Trending Topics */}
      <div className="mb-5">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
          <TrendingUp className="w-3.5 h-3.5 text-[#1e8ee5]" /> Topik Populer
        </div>
        <div className="flex flex-wrap gap-2">
          {TRENDING_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setQuery(topic)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition border ${
                query.toLowerCase() === topic.toLowerCase()
                  ? 'bg-[#1e8ee5] text-white border-[#1e8ee5]'
                  : darkMode
                  ? 'bg-[#151D2F] border-slate-800 text-slate-300 hover:border-slate-700'
                  : 'bg-white border-slate-200/80 text-slate-600 hover:border-slate-300'
              }`}
            >
              #{topic}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 mb-4">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
            selectedCategory === 'all'
              ? darkMode
                ? 'bg-white text-[#141928]'
                : 'bg-[#141928] text-white'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Semua
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              selectedCategory === cat.slug
                ? darkMode
                  ? 'bg-white text-[#141928]'
                  : 'bg-[#141928] text-white'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Results */}
      <p className="text-xs text-slate-400 mb-3">
        Menampilkan{' '}
        <span className="font-semibold text-slate-600 dark:text-slate-300">{results.length}</span>{' '}
        {isDefaultView ? 'berita terakhir' : 'berita'}
      </p>

      <div className="space-y-3">
        {results.length === 0 ? (
          <div
            className={`rounded-2xl p-8 text-center border ${
              darkMode ? 'bg-[#151D2F] border-slate-800' : 'bg-white border-slate-100'
            }`}
          >
            <p className="text-sm font-semibold mb-1">Tidak ditemukan</p>
            <p className="text-xs text-slate-400">
              Coba kata kunci lain atau ubah filter kategori.
            </p>
          </div>
        ) : (
          results.map((article) => {
            const isSaved = visibleBookmarkedIds.includes(article.id);
            return (
              <article
                key={article.id}
                className={`rounded-2xl p-3 flex items-center gap-3.5 border transition ${
                  darkMode
                    ? 'bg-[#151D2F] border-slate-800 hover:border-slate-700'
                    : 'bg-white border-slate-100 shadow-xs hover:shadow-md'
                }`}
              >
                <Link
                  to={`/article/${article.slug}`}
                  className="shrink-0 w-20 h-20 rounded-xl overflow-hidden bg-slate-200"
                >
                  <img
                    src={article.cover_image}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold text-[#1e8ee5]">
                      {getCategoryName(article.category_slug)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBookmark(article.id)}
                      className={isSaved ? 'text-[#e4c150]' : 'text-slate-300 hover:text-[#e4c150]'}
                    >
                      <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <Link to={`/article/${article.slug}`}>
                    <h2 className="text-sm font-bold line-clamp-2 leading-snug mb-1">
                      {article.title}
                    </h2>
                  </Link>
                  <p className="text-[11px] text-slate-400">
                    {article.read_time_minutes} mnt baca • {formatRelativeTime(article.published_at)}
                  </p>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
