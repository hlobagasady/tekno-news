import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, LogIn, Trash2 } from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import { useAuth } from '../../context/AuthContext';
import { formatRelativeTime } from '../../utils/format';

export const SavedPage: React.FC = () => {
  const { publishedArticles, categories, bookmarkedIds, toggleBookmark, darkMode } = useNews();
  const { profile } = useAuth();

  const savedArticles = profile && !profile.isGuest
    ? publishedArticles.filter((a) => bookmarkedIds.includes(a.id))
    : [];

  const getCategoryName = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name || slug;

  return (
    <div className="px-5 pt-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Tersimpan</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Daftar bacaan pilihan Anda untuk dibaca nanti.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#e4c150]/20 text-[#8a6d00] text-xs font-bold">
          {savedArticles.length} artikel
        </span>
      </div>

      {!profile ? (
        <div
          className={`rounded-3xl p-10 text-center border mt-6 ${
            darkMode ? 'bg-[#151D2F] border-slate-800' : 'bg-white border-slate-100'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-[#e4c150]/20 text-[#8a6d00] flex items-center justify-center mx-auto mb-4">
            <LogIn className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold mb-1.5">Masuk untuk Menyimpan Berita</h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-5">
            Daftar atau masuk ke akun pembaca agar berita tersimpan tersinkronisasi di akun Anda.
          </p>
          <Link
            to="/profile"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#1e8ee5] text-white text-xs font-semibold hover:bg-[#1677c4] transition"
          >
            Masuk / Daftar Akun
          </Link>
        </div>
      ) : savedArticles.length === 0 ? (
        <div
          className={`rounded-3xl p-10 text-center border mt-6 ${
            darkMode ? 'bg-[#151D2F] border-slate-800' : 'bg-white border-slate-100'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-[#1e8ee5]/10 text-[#1e8ee5] flex items-center justify-center mx-auto mb-4">
            <Bookmark className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold mb-1.5">Belum ada berita tersimpan</h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-5">
            Ketuk ikon marka buku pada artikel mana pun untuk menyimpannya di sini.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#141928] text-white text-xs font-semibold hover:bg-slate-800 transition"
          >
            Mulai Membaca
          </Link>
        </div>
      ) : (
        <div className="space-y-3.5">
          {savedArticles.map((article) => (
            <article
              key={article.id}
              className={`rounded-2xl p-3 flex items-center gap-3.5 border ${
                darkMode
                  ? 'bg-[#151D2F] border-slate-800'
                  : 'bg-white border-slate-100 shadow-xs'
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
                    onClick={() => toggleBookmark(article.id)}
                    aria-label="Hapus dari tersimpan"
                    className="p-1 rounded-lg text-slate-400 hover:text-[#1e8ee5] transition"
                  >
                    <Trash2 className="w-4 h-4" />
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
          ))}
        </div>
      )}
    </div>
  );
};
