import React, { useEffect, useState } from 'react';
import { RefreshCw, Trash2, UserRound } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatRelativeTime } from '../../utils/format';

interface AdminUser {
  id: string;
  email: string;
  display_name: string;
  created_at: string;
  last_sign_in_at: string | null;
  comment_count: number;
  bookmark_count: number;
}

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase belum dikonfigurasi.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase.rpc('admin_list_users');
    if (queryError) setError(queryError.message);
    else setUsers((data || []) as AdminUser[]);
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleDelete = async (user: AdminUser) => {
    if (!window.confirm(`Hapus akun ${user.email}? Data bookmark dan komentar akun ini juga akan terhapus.`)) return;
    if (!supabase) return;
    const { error: deleteError } = await supabase.rpc('admin_delete_user', { target_user_id: user.id });
    if (deleteError) setError(deleteError.message);
    else setUsers((current) => current.filter((item) => item.id !== user.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141928]">Kelola Pengguna</h1>
          <p className="text-sm text-slate-500 mt-0.5">Lihat akun pembaca dan aktivitas dasarnya.</p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
        </button>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">Memuat pengguna...</div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-400">
            <UserRound className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            Belum ada pengguna.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-50/70">
                  <th className="py-3.5 px-6 font-semibold">Pengguna</th>
                  <th className="py-3.5 px-4 font-semibold">Terdaftar</th>
                  <th className="py-3.5 px-4 font-semibold">Aktivitas</th>
                  <th className="py-3.5 px-6 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-4 px-6">
                      <p className="font-bold text-slate-900">{user.display_name || 'Pembaca'}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-500">
                      <p>{formatRelativeTime(user.created_at)}</p>
                      <p className="text-[11px] mt-1">Login: {user.last_sign_in_at ? formatRelativeTime(user.last_sign_in_at) : 'Belum pernah'}</p>
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-500">
                      <p>{user.comment_count} komentar</p>
                      <p>{user.bookmark_count} tersimpan</p>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(user)}
                        aria-label={`Hapus ${user.email}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-[#EF3340] hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
