import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import { slugify } from '../../utils/format';

export const AdminCategoriesPage: React.FC = () => {
  const { categories, articles, upsertCategory, deleteCategory } = useNews();
  const [name, setName] = useState('');
  const [color, setColor] = useState('#2563EB');
  const [description, setDescription] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await upsertCategory({
      name: name.trim(),
      slug: slugify(name),
      color,
      description: description.trim(),
    });
    setName('');
    setDescription('');
  };

  const handleDelete = async (id: string, catName: string) => {
    if (window.confirm(`Hapus kategori "${catName}"?`)) {
      await deleteCategory(id);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#141928]">
          Kategori &amp; Kanal Berita
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Atur kanal topik yang tampil pada navigasi tab portal pembaca.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4 h-fit"
        >
          <h2 className="font-bold text-base">Tambah Kategori Baru</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Nama Kategori *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="mis. Otomotif Listrik"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#EF3340]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Warna Aksen
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-10 h-10 rounded-lg cursor-pointer border border-slate-200"
              />
              <span className="text-xs font-mono text-slate-500">{color}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Deskripsi Singkat
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Fokus liputan kategori ini..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#EF3340] resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#141928] hover:bg-slate-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition"
          >
            <Plus className="w-4 h-4" /> Simpan Kategori
          </button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-50/70">
                <th className="py-3.5 px-6 font-semibold">Kategori</th>
                <th className="py-3.5 px-4 font-semibold">Slug</th>
                <th className="py-3.5 px-4 font-semibold text-right">Artikel</th>
                <th className="py-3.5 px-6 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {categories.map((cat) => {
                const count = articles.filter((a) => a.category_slug === cat.slug).length;
                return (
                  <tr key={cat.id} className="hover:bg-slate-50/60">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <div>
                          <p className="font-bold text-slate-900">{cat.name}</p>
                          <p className="text-xs text-slate-400 line-clamp-1">
                            {cat.description || '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-slate-500">{cat.slug}</td>
                    <td className="py-4 px-4 text-right font-bold text-slate-700">{count}</td>
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(cat.id, cat.name)}
                        className="p-2 rounded-lg text-slate-400 hover:text-[#EF3340] hover:bg-rose-50 transition"
                        title="Hapus kategori"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
