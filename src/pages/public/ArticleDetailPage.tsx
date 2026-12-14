import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Check,
  MessageCircle,
  Share2,
  ThumbsUp,
} from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import type { ArticleComment } from '../../types/news';
import { formatNumber, formatRelativeTime } from '../../utils/format';

export const ArticleDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    publishedArticles,
    categories,
    bookmarkedIds,
    likedIds,
    darkMode,
    toggleBookmark,
    toggleLike,
    incrementView,
  } = useNews();
  const { profile, user } = useAuth();
  const isReader = !!profile && !profile.isGuest;
  const visibleBookmarkedIds = isReader ? bookmarkedIds : [];
  const handleBookmark = async (articleId: string) => {
    if (!isReader) {
      navigate('/profile');
      return;
    }
    await toggleBookmark(articleId);
  };
  const [copied, setCopied] = useState(false);
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const article = publishedArticles.find((a) => a.slug === slug);

  useEffect(() => {
    if (article) {
      incrementView(article.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article?.id]);

  useEffect(() => {
    if (!article || !isSupabaseConfigured || !supabase) {
      setComments([]);
      return;
    }

    let mounted = true;
    const client = supabase;
    const loadComments = async () => {
      const { data, error } = await client
        .from('article_comments')
        .select('*')
        .eq('article_id', article.id)
        .order('created_at', { ascending: true });

      if (!mounted) return;
      if (error) {
        setCommentError('Komentar belum dapat dimuat. Jalankan SQL komentar di Supabase.');
        return;
      }
      setComments((data || []) as ArticleComment[]);
    };

    loadComments();
    return () => {
      mounted = false;
    };
  }, [article?.id]);

  if (!article) {
    return (
      <div
        className={`min-h-dvh flex items-center justify-center p-6 ${
          darkMode ? 'bg-[#090D16] text-slate-100' : 'bg-[#EEF1F6] text-[#141928]'
        }`}
      >
        <div className="text-center max-w-xs">
          <p className="text-lg font-bold mb-2">Artikel tidak ditemukan</p>
          <p className="text-sm text-slate-500 mb-5">
            Berita yang Anda cari mungkin telah diarsipkan atau dipindahkan.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141928] text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  const categoryName =
    categories.find((c) => c.slug === article.category_slug)?.name || article.category_slug;
  const isSaved = visibleBookmarkedIds.includes(article.id);
  const isLiked = likedIds.includes(article.id);

  const related = publishedArticles
    .filter((a) => a.id !== article.id && a.category_slug === article.category_slug)
    .slice(0, 3);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.excerpt,
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSubmitComment = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = commentText.trim();

    if (!user) {
      navigate('/profile');
      return;
    }
    if (!content || !supabase || !isSupabaseConfigured) {
      setCommentError('Login Supabase diperlukan untuk mengirim komentar.');
      return;
    }

    setCommentLoading(true);
    setCommentError(null);
    const { data, error } = await supabase
      .from('article_comments')
      .insert({
        article_id: article.id,
        user_id: user.id,
        author_name: profile?.name || user.email?.split('@')[0] || 'Pembaca',
        content,
      })
      .select('*')
      .single();

    setCommentLoading(false);
    if (error) {
      setCommentError(error.message);
      return;
    }
    setComments((current) => [...current, data as ArticleComment]);
    setCommentText('');
  };

  const paragraphs = article.content.split(/\n\s*\n/).filter(Boolean);

  const handleBack = () => {
    const historyIdx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof historyIdx === 'number' && historyIdx > 0) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div
      className={`min-h-dvh ${
        darkMode ? 'bg-[#090D16] text-slate-100' : 'bg-[#EEF1F6] text-[#141928]'
      }`}
    >
      <div
        className={`relative mx-auto min-h-dvh max-w-[440px] shadow-[0_0_50px_rgba(15,23,42,0.08)] ${
          darkMode ? 'bg-[#101624]' : 'bg-white'
        }`}
      >
        {/* Full-bleed Hero Header */}
        <div className="relative h-[235px] w-full overflow-hidden">
          <img
            src={article.cover_image}
            alt={article.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B101D] via-[#0B101D]/55 to-black/30" />

          {/* Floating Top Bar */}
          <div className="absolute top-0 inset-x-0 flex items-center justify-between p-4">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Kembali"
              className="w-10 h-10 rounded-full bg-black/35 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/55 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleBookmark(article.id)}
                aria-label="Simpan artikel"
                className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center transition ${
                  isSaved
                    ? 'bg-[#e4c150] text-[#141928]'
                    : 'bg-black/35 text-white hover:bg-black/55'
                }`}
              >
                <Bookmark className="w-[18px] h-[18px]" fill={isSaved ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Bagikan artikel"
                className="w-10 h-10 rounded-full bg-black/35 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/55 transition"
              >
                {copied ? <Check className="w-[18px] h-[18px] text-emerald-400" /> : <Share2 className="w-[18px] h-[18px]" />}
              </button>
            </div>
          </div>

        </div>

        {/* Overlapping Editorial Sheet */}
        <div
          className={`relative -mt-5 rounded-t-[26px] px-5 pt-5 pb-24 ${
            darkMode ? 'bg-[#101624]' : 'bg-white'
          }`}
        >
          {/* Article heading */}
          <div className="mb-5">
            <span
              className={`inline-flex px-2.5 py-1 rounded-md text-[10px] font-bold mb-3 ${
                darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {categoryName}
            </span>
            <h1 className="font-editorial text-[25px] leading-[1.12] font-bold tracking-tight mb-3">
              {article.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-400">
              <div className="w-7 h-7 rounded-full bg-[#1e8ee5] text-white font-bold flex items-center justify-center shrink-0">
                {article.author_name.slice(0, 1).toUpperCase()}
              </div>
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {article.author_name}
              </span>
              <span>•</span>
              <span>{formatRelativeTime(article.published_at)}</span>
              <span>•</span>
              <span>{article.read_time_minutes} mnt baca</span>
              <span>•</span>
              <span className="font-semibold text-[#1e8ee5]">Source by: {article.source_name}</span>
            </div>
          </div>

          {/* Lead Excerpt */}
          <p
            className={`font-editorial text-[17px] leading-relaxed font-medium mb-5 ${
              darkMode ? 'text-slate-200' : 'text-slate-700'
            }`}
          >
            {article.excerpt}
          </p>

          {/* Editorial Body */}
          <div
            className={`font-editorial space-y-4 text-[16px] leading-[1.8] ${
              darkMode ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {paragraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {/* Article actions */}
          <div
            className={`sticky bottom-3 z-20 grid grid-cols-4 gap-1 mt-7 p-2 rounded-2xl border shadow-lg ${
              darkMode ? 'bg-[#151D2F]/95 border-slate-700' : 'bg-slate-50/95 border-slate-100'
            }`}
          >
            <button
              type="button"
              onClick={() => toggleLike(article.id)}
              className={`flex flex-col items-center gap-1 py-1 text-[9px] font-medium ${
                isLiked ? 'text-[#1e8ee5]' : 'text-slate-400'
              }`}
            >
              <ThumbsUp className="w-4 h-4" fill={isLiked ? 'currentColor' : 'none'} />
              {formatNumber(article.likes_count)} disukai
            </button>
            <button
              type="button"
              onClick={() => document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth' })}
              className="flex flex-col items-center gap-1 py-1 text-[9px] font-medium text-slate-400"
            >
              <MessageCircle className="w-4 h-4" />
              {comments.length} komentar
            </button>
            <button
              type="button"
              onClick={() => handleBookmark(article.id)}
              className={`flex flex-col items-center gap-1 py-1 text-[9px] font-medium ${
                isSaved ? 'text-[#e4c150]' : 'text-slate-400 hover:text-[#e4c150]'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? 'Tersimpan' : 'Simpan'}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="flex flex-col items-center gap-1 py-1 text-[9px] font-medium text-slate-400"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
              Bagikan
            </button>
          </div>

          {/* Comments */}
          <section id="comments" className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold">Komentar ({comments.length})</h2>
              <MessageCircle className="w-4 h-4 text-slate-400" />
            </div>

            {comments.length > 0 ? (
              <div className="space-y-3 mb-5">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className={`rounded-2xl p-3 ${
                      darkMode ? 'bg-[#151D2F]' : 'bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold">{comment.author_name}</span>
                      <span className="text-[10px] text-slate-400">
                        {formatRelativeTime(comment.created_at)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-300">
                      {comment.content}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 mb-4">Belum ada komentar. Jadilah yang pertama berkomentar.</p>
            )}

            <form onSubmit={handleSubmitComment} className="space-y-2.5">
              <textarea
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                maxLength={1000}
                rows={3}
                placeholder={user ? 'Tulis komentar Anda...' : 'Masuk untuk menulis komentar...'}
                className={`w-full resize-none rounded-2xl border px-3.5 py-3 text-xs outline-none focus:border-[#1e8ee5] ${
                  darkMode
                    ? 'bg-[#151D2F] border-slate-700 text-white placeholder:text-slate-500'
                    : 'bg-white border-slate-200 text-[#141928] placeholder:text-slate-400'
                }`}
              />
              {commentError && <p className="text-[11px] text-red-500">{commentError}</p>}
              <button
                type="submit"
                disabled={commentLoading || !commentText.trim()}
            className="w-full rounded-xl bg-[#1e8ee5] py-2.5 text-xs font-bold text-white transition hover:bg-[#1677c4] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {commentLoading ? 'Mengirim...' : user ? 'Kirim Komentar' : 'Masuk untuk Berkomentar'}
              </button>
            </form>
          </section>

          {/* Tags */}
          {article.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-7 pt-5 border-t border-slate-100 dark:border-slate-800">
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    darkMode
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Related Articles */}
          {related.length > 0 && (
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
                Berita Terkait
              </h3>
              <div className="space-y-3">
                {related.map((item) => (
                  <Link
                    key={item.id}
                    to={`/article/${item.slug}`}
                    className={`flex items-center gap-3 p-2.5 rounded-2xl border transition ${
                      darkMode
                        ? 'bg-[#151D2F] border-slate-800 hover:border-slate-700'
                        : 'bg-slate-50/70 border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <img
                      src={item.cover_image}
                      alt={item.title}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold line-clamp-2 leading-snug mb-1">
                        {item.title}
                      </p>
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(item.published_at)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
