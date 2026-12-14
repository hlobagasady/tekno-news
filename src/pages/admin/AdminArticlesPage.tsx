import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ChevronLeft, ChevronRight, Copy, Download, Flame, Heart, Instagram, MessageCircle, PenSquare, Search, Send, Star, Trash2, X } from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import type { Article, ArticleStatus } from '../../types/news';
import { formatNumber, formatRelativeTime } from '../../utils/format';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

const ADMIN_PAGE_SIZE = 10;

export const AdminArticlesPage: React.FC = () => {
  const { articles, categories, upsertArticle, deleteArticle } = useNews();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ArticleStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [instagramArticle, setInstagramArticle] = useState<Article | null>(null);
  const [instagramSlide, setInstagramSlide] = useState(0);
  const [copiedCaption, setCopiedCaption] = useState(false);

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

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ADMIN_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedArticles = useMemo(
    () => filtered.slice((safePage - 1) * ADMIN_PAGE_SIZE, safePage * ADMIN_PAGE_SIZE),
    [filtered, safePage]
  );

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: Array<number | 'ellipsis'> = [1];
    if (safePage > 3) pages.push('ellipsis');
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let p = start; p <= end; p++) pages.push(p);
    if (safePage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [safePage, totalPages]);

  const getCategoryName = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name || slug;

  const instagramSlides = useMemo(() => {
    if (!instagramArticle) return [];
    const paragraphs = instagramArticle.content.split(/\n\s*\n/).filter(Boolean);
    const points = paragraphs
      .flatMap((paragraph) => paragraph.split(/(?<=[.!?])\s+/))
      .map((point) => point.trim())
      .filter((point) => point.length > 30)
      .slice(0, 3);
    return [
      { label: 'TEKNONEWS', title: instagramArticle.title, body: `Source by: ${instagramArticle.source_name}`, actions: '', isCta: false },
      { label: 'RINGKASAN', title: 'Apa yang terjadi?', body: instagramArticle.excerpt, actions: '', isCta: false },
      { label: 'POIN UTAMA', title: 'Yang perlu kamu tahu', body: points[0] || instagramArticle.excerpt, actions: '', isCta: false },
      { label: 'LANJUTAN', title: 'Mengapa ini penting?', body: points[1] || points[0] || instagramArticle.excerpt, actions: '', isCta: false },
      {
        label: 'IKUTI TEKNONEWS',
        title: 'FOLLOW FOR MORE',
        body: 'Ikuti TeknoNews untuk kumpulan kabar teknologi, AI, dan bisnis digital terbaru dari sumber terpercaya.',
        actions: '',
        isCta: true,
      },
    ];
  }, [instagramArticle]);

  const instagramCaption = useMemo(() => {
    if (!instagramArticle) return '';
    const hashtags = instagramArticle.tags.slice(0, 5).map((tag) => `#${tag.replace(/\s+/g, '')}`).join(' ');
    const teaser = instagramArticle.excerpt.trim().split(/(?<=[.!?])\s+/).slice(0, 2).join(' ').slice(0, 280);
    return `${instagramArticle.title}\n\n${teaser}${teaser.endsWith('.') ? '' : '...'}\n\nApa fakta dan dampak selengkapnya? Baca artikel lengkapnya di news.teknotemu.site.\n\nSource by: ${instagramArticle.source_name}\n\n${hashtags || '#TeknoNews #Teknologi #BeritaTeknologi'}`;
  }, [instagramArticle]);

  const openInstagramGenerator = (article: Article) => {
    setInstagramArticle(article);
    setInstagramSlide(0);
    setCopiedCaption(false);
  };

  const downloadInstagramSlide = () => {
    if (!instagramArticle || !instagramSlides[instagramSlide]) return;
    const slide = instagramSlides[instagramSlide];
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext('2d');
    if (!context) return;

    const saveCanvas = () => canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `teknonews-ig-${instagramArticle.slug}-${instagramSlide + 1}.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, 'image/png');

    const drawSlide = (cover?: HTMLImageElement) => {
      if (cover) {
        const scale = Math.max(canvas.width / cover.naturalWidth, canvas.height / cover.naturalHeight);
        const width = cover.naturalWidth * scale;
        const height = cover.naturalHeight * scale;
        context.drawImage(cover, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
        context.fillStyle = 'rgba(5, 12, 25, 0.58)';
      } else {
        const gradient = context.createLinearGradient(0, 0, 1080, 1350);
        gradient.addColorStop(0, '#101624');
        gradient.addColorStop(1, '#1e8ee5');
        context.fillStyle = gradient;
      }
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#e4c150';
      context.fillRect(72, 84, 110, 12);
      context.fillStyle = '#FFFFFF';
      context.font = '700 34px Arial';
      context.fillText(slide.label, 72, 170);
      context.font = '800 68px Arial';
      const titleLines = wrapCanvasText(context, slide.title, 72, 370, 900, 82);
      context.font = '400 38px Arial';
      wrapCanvasText(context, slide.body, 72, 520 + titleLines * 92, 900, 54);
      if (slide.isCta) {
        context.fillStyle = '#e4c150';
        context.font = '700 30px Arial';
        context.fillText('♡', 120, 990);
        context.fillText('○', 350, 990);
        context.fillText('➤', 580, 990);
        context.fillText('☆', 810, 990);
        context.fillStyle = '#FFFFFF';
        context.font = '600 22px Arial';
        context.fillText('Give it a like', 72, 1050);
        context.fillText('Leave a comment', 285, 1050);
        context.fillText('Share with a friend', 530, 1050);
        context.fillText('Save for later', 805, 1050);
      }
      context.font = '600 28px Arial';
      context.fillText('news.teknotemu.site', 72, 1260);
      saveCanvas();
    };

    if (instagramSlide === 0 && instagramArticle.cover_image) {
      const cover = new Image();
      cover.crossOrigin = 'anonymous';
      cover.onload = () => drawSlide(cover);
      cover.onerror = () => drawSlide();
      cover.src = instagramArticle.cover_image;
    } else {
      drawSlide();
    }
  };

  const copyInstagramCaption = async () => {
    await navigator.clipboard.writeText(instagramCaption);
    setCopiedCaption(true);
    window.setTimeout(() => setCopiedCaption(false), 1800);
  };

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
              {paginatedArticles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Tidak ada artikel yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                paginatedArticles.map((article) => (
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
                        <button
                          type="button"
                          onClick={() => openInstagramGenerator(article)}
                          title="Generate konten Instagram"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#1e8ee5] hover:bg-sky-50 transition"
                        >
                          <Instagram className="w-4 h-4" />
                        </button>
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

        {/* Pagination Bar */}
        {filtered.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-500">
            <p>
              Menampilkan{' '}
              <span className="font-bold text-slate-700">
                {(safePage - 1) * ADMIN_PAGE_SIZE + 1}–{Math.min(safePage * ADMIN_PAGE_SIZE, filtered.length)}
              </span>{' '}
              dari <span className="font-bold text-slate-700">{filtered.length}</span> artikel
            </p>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  aria-label="Halaman sebelumnya"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>

                {pageNumbers.map((item, idx) =>
                  item === 'ellipsis' ? (
                    <span key={`ellipsis-${idx}`} className="px-1.5 text-slate-400">
                      ...
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCurrentPage(item)}
                      className={`min-w-8 h-8 px-2 rounded-lg font-bold transition ${
                        item === safePage
                          ? 'bg-[#141928] text-white shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  aria-label="Halaman berikutnya"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {instagramArticle && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-white">
              <div>
                <h2 className="text-lg font-extrabold text-[#141928]">Generate Konten Instagram</h2>
                <p className="text-xs text-slate-500 mt-0.5">Preview carousel dan caption siap dipakai.</p>
              </div>
              <button type="button" onClick={() => setInstagramArticle(null)} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid lg:grid-cols-[360px_1fr] gap-6 p-6">
              <div>
                <div className={`relative overflow-hidden aspect-[4/5] rounded-2xl p-7 flex flex-col justify-between text-white bg-gradient-to-br from-[#101624] to-[#1e8ee5]`}>
                  {instagramSlide === 0 && instagramArticle.cover_image && (
                    <>
                      <img src={instagramArticle.cover_image} alt="" className="absolute inset-0 w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-slate-950/60" />
                    </>
                  )}
                  <div className="relative z-10">
                    <div className="w-12 h-1.5 rounded-full bg-[#e4c150] mb-7" />
                    <p className="text-xs font-bold tracking-widest text-[#e4c150]">{instagramSlides[instagramSlide]?.label}</p>
                  </div>
                  <div className="relative z-10">
                    <h3 className="text-2xl font-extrabold leading-tight mb-4">{instagramSlides[instagramSlide]?.title}</h3>
                    <p className="text-sm leading-relaxed text-white/80 line-clamp-7">{instagramSlides[instagramSlide]?.body}</p>
                    {instagramSlides[instagramSlide]?.isCta && (
                      <div className="mt-8 grid grid-cols-4 gap-2 text-center text-[#e4c150]">
                        <div className="flex flex-col items-center gap-2">
                          <Heart className="w-7 h-7" strokeWidth={1.5} />
                          <span className="text-[10px] leading-tight text-white">Give it<br />a like</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                          <MessageCircle className="w-7 h-7" strokeWidth={1.5} />
                          <span className="text-[10px] leading-tight text-white">Leave a<br />comment</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                          <Send className="w-7 h-7" strokeWidth={1.5} />
                          <span className="text-[10px] leading-tight text-white">Share with<br />a friend</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                          <Bookmark className="w-7 h-7" strokeWidth={1.5} />
                          <span className="text-[10px] leading-tight text-white">Save for<br />later</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <p className="relative z-10 text-xs font-semibold">news.teknotemu.site</p>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  {instagramSlides.map((_, index) => (
                    <button key={index} type="button" onClick={() => setInstagramSlide(index)} className={`h-1.5 rounded-full flex-1 ${index === instagramSlide ? 'bg-[#1e8ee5]' : 'bg-slate-200'}`} />
                  ))}
                </div>
                <button type="button" onClick={downloadInstagramSlide} className="w-full mt-3 py-2.5 rounded-xl bg-[#1e8ee5] hover:bg-[#1677c4] text-white text-xs font-bold flex items-center justify-center gap-2">
                  <Download className="w-4 h-4" /> Download Slide {instagramSlide + 1}
                </button>
              </div>

              <div>
                <h3 className="text-sm font-bold text-[#141928] mb-2">Caption Instagram</h3>
                <textarea readOnly value={instagramCaption} rows={10} className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 outline-none" />
                <button type="button" onClick={copyInstagramCaption} className="mt-3 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold flex items-center gap-2">
                  <Copy className="w-4 h-4" /> {copiedCaption ? 'Caption Tersalin' : 'Salin Caption'}
                </button>
                <div className="mt-6 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-500 leading-relaxed">
                  Konten dibuat dari judul, ringkasan, isi, sumber, dan tag artikel. Periksa kembali sebelum dipublikasikan ke Instagram.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function wrapCanvasText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  words.forEach((word) => {
    const testLine = `${line}${word} `;
    if (context.measureText(testLine).width > maxWidth && line) {
      context.fillText(line.trim(), x, y + lines * lineHeight);
      line = `${word} `;
      lines += 1;
    } else {
      line = testLine;
    }
  });
  if (line) {
    context.fillText(line.trim(), x, y + lines * lineHeight);
    lines += 1;
  }
  return lines;
}
