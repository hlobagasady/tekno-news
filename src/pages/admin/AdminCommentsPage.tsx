import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessageCircle, RefreshCw, Trash2 } from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import type { ArticleComment } from '../../types/news';
import { formatRelativeTime } from '../../utils/format';

export const AdminCommentsPage: React.FC = () => {
  const { articles } = useNews();
  const [searchParams] = useSearchParams();
  const articleFilter = searchParams.get('article');
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadComments = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase belum dikonfigurasi.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from('article_comments')
      .select('*')
      .order('created_at', { ascending: false });
    if (queryError) setError(queryError.message);
    else setComments((data || []) as ArticleComment[]);
    setLoading(false);
  };

  useEffect(() => {
    loadComments();
  }, []);

  const visibleComments = articleFilter
    ? comments.filter((comment) => comment.article_id === articleFilter)
    : comments;
  const selectedArticle = articleFilter
    ? articles.find((article) => article.id === articleFilter)
    : undefined;

  const handleDelete = async (comment: ArticleComment) => {
    if (!window.confirm('Hapus komentar ini?')) return;
    if (!supabase) return;
    const { error: deleteError } = await supabase
      .from('article_comments')
      .delete()
      .eq('id', comment.id);
    if (deleteError) setError(deleteError.message);
    else setComments((current) => current.filter((item) => item.id !== comment.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141928]">Kelola Komentar</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {selectedArticle ? `Komentar untuk: ${selectedArticle.title}` : 'Moderasi komentar pembaca di seluruh artikel.'}
          </p>
        </div>
        <button
          type="button"
          onClick={loadComments}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
        </button>
        {articleFilter && (
          <Link
            to="/editorial-studio/articles"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold transition"
          >
            Kembali ke Berita
          </Link>
        )}
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">Memuat komentar...</div>
        ) : visibleComments.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-400">
            <MessageCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            Belum ada komentar.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleComments.map((comment) => {
              const article = articles.find((item) => item.id === comment.article_id);
              return (
                <div key={comment.id} className="p-5 flex items-start gap-4 hover:bg-slate-50/60 transition">
                  <div className="w-10 h-10 rounded-xl bg-[#EF3340]/10 text-[#EF3340] flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-bold text-sm text-slate-900">{comment.author_name}</span>
                      <span className="text-[11px] text-slate-400">{formatRelativeTime(comment.created_at)}</span>
                    </div>
                    <p className="text-xs text-slate-500 mb-2">Pada: {article?.title || 'Artikel tidak ditemukan'}</p>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{comment.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(comment)}
                    aria-label="Hapus komentar"
                    className="p-2 rounded-lg text-slate-400 hover:text-[#EF3340] hover:bg-rose-50 transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
