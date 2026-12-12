import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, Save, Upload } from 'lucide-react';
import { COVER_PRESETS } from '../../data/seedData';
import { useNews } from '../../context/NewsContext';
import type { ArticleStatus } from '../../types/news';
import { estimateReadTime, slugify } from '../../utils/format';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

export const AdminArticleEditorPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { articles, categories, upsertArticle } = useNews();

  const existing = id ? articles.find((a) => a.id === id) : undefined;

  const [title, setTitle] = useState(existing?.title || '');
  const [slug, setSlug] = useState(existing?.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(existing));
  const [excerpt, setExcerpt] = useState(existing?.excerpt || '');
  const [content, setContent] = useState(existing?.content || '');
  const [categorySlug, setCategorySlug] = useState(
    existing?.category_slug || categories[0]?.slug || 'ai-cloud'
  );
  const [coverImage, setCoverImage] = useState(
    existing?.cover_image || COVER_PRESETS[0].url
  );
  const [authorName, setAuthorName] = useState(existing?.author_name || 'Raka Pratama');
  const [authorRole, setAuthorRole] = useState(existing?.author_role || 'Editor Teknologi');
  const [sourceName, setSourceName] = useState(existing?.source_name || 'TeknoNews Desk');
  const [status, setStatus] = useState<ArticleStatus>(existing?.status || 'published');
  const [isFeatured, setIsFeatured] = useState(existing?.is_featured || false);
  const [isBreaking, setIsBreaking] = useState(existing?.is_breaking || false);
  const [tagsInput, setTagsInput] = useState(existing?.tags.join(', ') || 'Teknologi, Digital');
  const [saving, setSaving] = useState(false);

  const handleCoverUpload = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      window.alert('Pilih file gambar (JPG, PNG, WEBP, atau GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      window.alert('Ukuran gambar maksimal 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCoverImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!slugTouched) {
      setSlug(slugify(title));
    }
  }, [title, slugTouched]);

  const readTime = estimateReadTime(content);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const cleanSlug = slugify(slug || title) || `berita-${Date.now()}`;
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      let finalCoverImage = coverImage.trim() || COVER_PRESETS[0].url;
      if (isSupabaseConfigured && supabase && finalCoverImage.startsWith('data:image/')) {
        const imageBlob = await fetch(finalCoverImage).then((response) => response.blob());
        const extension = imageBlob.type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
        const imagePath = `article-covers/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from('article-covers')
          .upload(imagePath, imageBlob, { contentType: imageBlob.type, upsert: false });
        if (uploadError) throw uploadError;
        finalCoverImage = supabase.storage.from('article-covers').getPublicUrl(imagePath).data.publicUrl;
      }

      await upsertArticle({
        id: existing?.id,
        title: title.trim(),
        slug: cleanSlug,
        excerpt: excerpt.trim() || content.trim().slice(0, 160),
        content: content.trim(),
        category_slug: categorySlug,
        cover_image: finalCoverImage,
        author_name: authorName.trim() || 'Redaksi',
        author_role: authorRole.trim() || 'Redaksi TeknoNews',
        source_name: sourceName.trim() || 'TeknoNews Desk',
        read_time_minutes: readTime,
        views_count: existing?.views_count ?? 0,
        likes_count: existing?.likes_count ?? 0,
        is_featured: isFeatured,
        is_breaking: isBreaking,
        status,
        tags,
        published_at: existing?.published_at || new Date().toISOString(),
      });

      navigate('/editorial-studio/articles');
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Gagal menyimpan artikel.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/editorial-studio/articles"
            className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-[#141928]"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#141928]">
              {existing ? 'Sunting Artikel' : 'Tulis Berita Baru'}
            </h1>
            <p className="text-xs text-slate-500">
              Estimasi waktu baca: <span className="font-bold text-slate-700">{readTime} menit</span>
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#EF3340] hover:bg-[#dc2633] text-white text-sm font-bold shadow-sm transition disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Menyimpan...' : status === 'published' ? 'Simpan & Tayangkan' : 'Simpan Draft'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Editorial Canvas (2/3) */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Judul Berita *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Masukkan headline berita yang tajam dan profesional..."
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-base font-bold outline-none focus:border-[#EF3340] focus:bg-white transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Slug URL
              </label>
              <div className="flex items-center rounded-xl bg-slate-50 border border-slate-200 overflow-hidden focus-within:border-[#EF3340]">
                <span className="px-3 text-xs text-slate-400 font-mono">/article/</span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="slug-otomatis"
                  className="flex-1 py-2.5 pr-3 bg-transparent text-xs font-mono outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Ringkasan / Lead Paragraf *
              </label>
              <textarea
                rows={3}
                required
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Ringkasan singkat 1-2 kalimat yang muncul sebagai lead berita..."
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#EF3340] focus:bg-white transition resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Isi Berita Lengkap * (pisahkan paragraf dengan baris kosong)
              </label>
              <textarea
                rows={14}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis laporan jurnalistik lengkap di sini..."
                className="w-full px-4 py-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm leading-relaxed font-editorial outline-none focus:border-[#EF3340] focus:bg-white transition"
              />
            </div>
          </div>
        </div>

        {/* Right Publishing Sidebar (1/3) */}
        <div className="space-y-5">
          {/* Publishing Options */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="font-bold text-sm text-slate-900">Pengaturan Publikasi</h2>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ArticleStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold outline-none"
              >
                <option value="published">Tayang (Published)</option>
                <option value="draft">Draft</option>
                <option value="archived">Arsip</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Kategori</label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-slate-800">Sorotan Utama (Hero)</p>
                  <p className="text-[11px] text-slate-400">Tampilkan di kartu besar beranda</p>
                </div>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[#EF3340]"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-slate-800">Breaking News</p>
                  <p className="text-[11px] text-slate-400">Muncul di notifikasi lonceng publik</p>
                </div>
                <input
                  type="checkbox"
                  checked={isBreaking}
                  onChange={(e) => setIsBreaking(e.target.checked)}
                  className="w-4 h-4 accent-[#EF3340]"
                />
              </label>
            </div>
          </div>

          {/* Cover Image Picker */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-[#EF3340]" /> Foto Sampul
            </h2>

            <div className="aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              {coverImage ? (
                <img src={coverImage} alt="Preview" className="w-full h-full object-cover" />
              ) : null}
            </div>

            <input
              type="url"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-[#EF3340]"
            />

            <label
              htmlFor="cover-image-upload"
              className="w-full cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-600 hover:border-[#EF3340] hover:text-[#EF3340] transition flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" /> Upload gambar sendiri
              <input
                id="cover-image-upload"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handleCoverUpload(e.target.files?.[0])}
              />
            </label>
            <p className="text-[10px] text-slate-400">Maksimal 5 MB. Gambar akan disimpan bersama data artikel.</p>

            <div>
              <p className="text-[11px] font-semibold text-slate-400 mb-1.5">Preset Cepat:</p>
              <div className="grid grid-cols-3 gap-1.5">
                {COVER_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setCoverImage(preset.url)}
                    title={preset.label}
                    className={`h-12 rounded-lg overflow-hidden border-2 transition ${
                      coverImage === preset.url ? 'border-[#EF3340]' : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Attribution & Tags */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h2 className="font-bold text-sm text-slate-900">Redaksi &amp; Tag</h2>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Nama Penulis"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none"
            />
            <input
              type="text"
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              placeholder="Peran Penulis (mis. Editor AI)"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none"
            />
            <input
              type="text"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              placeholder="Desk / Sumber (mis. TeknoNews Desk)"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none"
            />
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Tag dipisah koma: AI, Cloud, Startup"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none"
            />
          </div>
        </div>
      </div>
    </form>
  );
};
