import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileCheck2, FileText, Flame, PenSquare, ThumbsUp } from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import { formatNumber, formatRelativeTime } from '../../utils/format';

export const AdminDashboardPage: React.FC = () => {
  const { articles, categories } = useNews();

  const stats = useMemo(() => {
    const published = articles.filter((a) => a.status === 'published').length;
    const drafts = articles.filter((a) => a.status === 'draft').length;
    const totalViews = articles.reduce((sum, a) => sum + a.views_count, 0);
    const totalLikes = articles.reduce((sum, a) => sum + a.likes_count, 0);
    return { total: articles.length, published, drafts, totalViews, totalLikes };
  }, [articles]);

  const categoryBreakdown = useMemo(() => {
    const maxCount = Math.max(
      1,
      ...categories.map((cat) => articles.filter((a) => a.category_slug === cat.slug).length)
    );
    return categories.map((cat) => {
      const count = articles.filter((a) => a.category_slug === cat.slug).length;
      return {
        ...cat,
        count,
        percent: Math.round((count / maxCount) * 100),
      };
    });
  }, [articles, categories]);

  const recentArticles = useMemo(
    () =>
      [...articles]
        .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
        .slice(0, 6),
    [articles]
  );

  const getCategoryName = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name || slug;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141928]">
            Ringkasan Redaksi
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pantau performa berita, status publikasi, dan distribusi kategori secara real-time.
          </p>
        </div>
        <Link
          to="/editorial-studio/articles"
          className="text-xs font-bold text-[#EF3340] hover:underline"
        >
          Lihat semua artikel →
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Artikel',
            value: stats.total,
            sub: `${stats.drafts} draft menunggu`,
            icon: FileText,
            accent: 'bg-slate-900 text-white',
          },
          {
            label: 'Berita Tayang',
            value: stats.published,
            sub: 'Aktif di portal publik',
            icon: FileCheck2,
            accent: 'bg-emerald-50 text-emerald-600',
          },
          {
            label: 'Total Pembacaan',
            value: formatNumber(stats.totalViews),
            sub: 'Akumulasi tayangan artikel',
            icon: Eye,
            accent: 'bg-blue-50 text-blue-600',
          },
          {
            label: 'Total Apresiasi',
            value: formatNumber(stats.totalLikes),
            sub: 'Suka dari pembaca',
            icon: ThumbsUp,
            accent: 'bg-rose-50 text-[#EF3340]',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-[#141928]">{card.value}</p>
              <p className="text-xs text-slate-400 mt-1">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Main Desktop Grid: Recent Articles + Category Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-base">Aktivitas Artikel Terbaru</h2>
            <Link
              to="/editorial-studio/articles/new"
              className="text-xs font-bold text-[#EF3340] hover:underline flex items-center gap-1"
            >
              <PenSquare className="w-3.5 h-3.5" /> Tambah Baru
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-50/70">
                  <th className="py-3 px-6 font-semibold">Judul Berita</th>
                  <th className="py-3 px-4 font-semibold">Kategori</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Views</th>
                  <th className="py-3 px-6 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentArticles.map((article) => (
                  <tr key={article.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-6 max-w-md">
                      <div className="flex items-center gap-3">
                        <img
                          src={article.cover_image}
                          alt=""
                          className="w-11 h-11 rounded-lg object-cover shrink-0 bg-slate-100"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 line-clamp-1">{article.title}</p>
                          <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                            <span>{article.author_name}</span>
                            <span>•</span>
                            <span>{formatRelativeTime(article.updated_at)}</span>
                            {article.is_breaking && (
                              <span className="inline-flex items-center gap-0.5 text-[#EF3340] font-semibold">
                                <Flame className="w-3 h-3" /> Breaking
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-600">
                      {getCategoryName(article.category_slug)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          article.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700'
                            : article.status === 'draft'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {article.status === 'published'
                          ? 'Tayang'
                          : article.status === 'draft'
                          ? 'Draft'
                          : 'Arsip'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs font-semibold text-slate-600">
                      {formatNumber(article.views_count)}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <Link
                        to={`/editorial-studio/articles/edit/${article.id}`}
                        className="text-xs font-bold text-[#141928] hover:text-[#EF3340]"
                      >
                        Sunting
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <h2 className="font-bold text-base mb-1">Distribusi Kategori</h2>
          <p className="text-xs text-slate-400 mb-5">Jumlah artikel per kanal berita</p>

          <div className="space-y-4">
            {categoryBreakdown.map((cat) => (
              <div key={cat.id}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-slate-700">{cat.name}</span>
                  <span className="text-slate-500 font-semibold">{cat.count} artikel</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(8, cat.percent)}%`,
                      backgroundColor: cat.color || '#141928',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
