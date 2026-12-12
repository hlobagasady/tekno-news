import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, MessageCircle, PenSquare, Search, Star, Trash2 } from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import type { Article, ArticleStatus } from '../../types/news';
import { formatNumber, formatRelativeTime } from '../../utils/format';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

export const AdminArticlesPage: React.FC = () => {
  const { articles, categories, upsertArticle, deleteArticle } = useNews();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ArticleStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});

  React.useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    const loadCommentCounts = async () => {
      const { data } = await client.from('article_comments').select('article_id');
      if (!data) return;
      const counts: Record<string, number> = {};
      data.forEach((comment) => {
        counts[comment.article_id] = (counts[comment.article_id] || 0) + 1;
      });
      setCommentCounts(counts);
    };
    loadCommentCounts();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles
      .filter((a) => {
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && a.category_slug !== categoryFilter) return false;
        if (!q) return true;
        return (
          a.title.toLowerCase().includes(q) ||
          a.author_name.toLowerCase().includes(q) ||
          a.slug.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());
  }, [articles, search, statusFilter, categoryFilter]);

  const getCategoryName = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name || slug;

  const toggleFlag = async (article: Article, field: 'is_featured' | 'is_breaking') => {
    await upsertArticle({
      ...article,
      [field]: !article[field],
    });
  };

  const togglePublishStatus = async (article: Article) => {
    const nextStatus: ArticleStatus = article.status === 'published' ? 'draft' : 'published';
    await upsertArticle({
      ...article,
      status: nextStatus,
      published_at: nextStatus === 'published' ? new Date().toISOString() : article.published_at,
    });
  };

  const handleDelete = async (article: Article) => {
    if (window.confirm(`Hapus artikel "${article.title}" secara permanen?`)) {
      await deleteArticle(article.id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141928]">
            Manajemen Berita
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola seluruh artikel, sorotan utama, breaking news, dan status tayang.
          </p>
        </div>
        <Link
          to="/editorial-studio/articles/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#EF3340] hover:bg-[#dc2633] text-white text-sm font-bold shadow-sm transition"
        >
          <PenSquare className="w-4 h-4" /> Tulis Berita Baru
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-3">
        <div className="flex-1 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul artikel atau penulis..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ArticleStatus)}
          className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium outline-none"
        >
          <option value="all">Semua Status</option>
          <option value="published">Tayang (Published)</option>
          <option value="draft">Draft</option>
          <option value="archived">Arsip</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium outline-none"
        >
          <option value="all">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop Articles Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-50/70">
                <th className="py-3.5 px-6 font-semibold">Artikel</th>
                <th className="py-3.5 px-4 font-semibold">Kategori</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-center">Sorotan / Breaking</th>
                <th className="py-3.5 px-4 font-semibold text-right">Statistik</th>
                <th className="py-3.5 px-6 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Tidak ada artikel yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((article) => (
                  <tr key={article.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-4 px-6 max-w-md">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={article.cover_image}
                          alt=""
                          className="w-14 h-14 rounded-xl object-cover shrink-0 bg-slate-100"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 line-clamp-1">{article.title}</p>
                          <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                            {article.author_name} • {formatRelativeTime(article.published_at)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                        {getCategoryName(article.category_slug)}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <button
                        type="button"
                        onClick={() => togglePublishStatus(article)}
                        title="Klik untuk ubah Tayang / Draft"
                        className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                          article.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : article.status === 'draft'
                            ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {article.status === 'published'
                          ? 'Tayang'
                          : article.status === 'draft'
                          ? 'Draft'
                          : 'Arsip'}
                      </button>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleFlag(article, 'is_featured')}
                          title="Jadikan Sorotan Utama (Hero)"
                          className={`p-2 rounded-lg border transition ${
                            article.is_featured
                              ? 'bg-amber-50 border-amber-200 text-amber-500'
                              : 'border-slate-200 text-slate-300 hover:text-slate-500'
                          }`}
                        >
                          <Star className="w-4 h-4" fill={article.is_featured ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFlag(article, 'is_breaking')}
                          title="Tandai Breaking News"
                          className={`p-2 rounded-lg border transition ${
                            article.is_breaking
                              ? 'bg-rose-50 border-rose-200 text-[#EF3340]'
                              : 'border-slate-200 text-slate-300 hover:text-slate-500'
                          }`}
                        >
                          <Flame className="w-4 h-4" fill={article.is_breaking ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right text-xs text-slate-500">
                      <p className="font-bold text-slate-700">{formatNumber(article.views_count)} views</p>
                      <p>{formatNumber(article.likes_count)} suka</p>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/editorial-studio/comments?article=${article.id}`}
                          title="Lihat dan moderasi komentar"
                          className="relative p-1.5 rounded-lg text-slate-400 hover:text-[#141928] hover:bg-slate-100 transition"
                        >
                          <MessageCircle className="w-4 h-4" />
                          {commentCounts[article.id] ? (
                            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#EF3340] text-white text-[9px] font-bold flex items-center justify-center">
                              {commentCounts[article.id] > 9 ? '9+' : commentCounts[article.id]}
                            </span>
                          ) : null}
                        </Link>
                        <Link
                          to={`/editorial-studio/articles/edit/${article.id}`}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-[#141928] hover:text-white text-xs font-bold transition"
                        >
                          Sunting
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(article)}
                          aria-label="Hapus artikel"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#EF3340] hover:bg-rose-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
