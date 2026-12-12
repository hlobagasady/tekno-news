import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Cloud,
  CloudOff,
  LogOut,
  MailCheck,
  Moon,
  MoreVertical,
  X,
  RefreshCw,
  Sun,
  UserCircle2,
  AlertCircle,
  BellRing,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNews } from '../../context/NewsContext';
import { formatRelativeTime } from '../../utils/format';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

export const ProfilePage: React.FC = () => {
  const {
    profile,
    user,
    isSupabaseReady,
    signInReader,
    signUpReader,
    updateReaderProfile,
    updateReaderPassword,
    signOut,
  } = useAuth();
  const {
    bookmarkedIds,
    likedIds,
    darkMode,
    toggleDarkMode,
    syncStatus,
    syncError,
    refreshFromCloud,
    publishedArticles,
  } = useNews();
  const isReader = !!profile && !profile.isGuest;
  const profileCover = profile?.cover_url;
  const latestToday = useMemo(() => {
    const today = new Date().toDateString();
    return publishedArticles
      .filter((article) => new Date(article.published_at).toDateString() === today)
      .slice(0, 5);
  }, [publishedArticles]);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [editCover, setEditCover] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res =
        authMode === 'login'
          ? await signInReader(email, password)
          : await signUpReader(email, password, fullName);
      if (res.error) setAuthError(res.error);
    } finally {
      setSubmitting(false);
    }
  };

  const openProfileEditor = () => {
    setEditName(profile?.name || '');
    setEditAvatar(profile?.avatar_url || '');
    setAvatarFile(null);
    setEditCover(profile?.cover_url || '');
    setCoverFile(null);
    setNewPassword('');
    setConfirmPassword('');
    setEditError(null);
    setEditOpen(true);
  };

  const handleAvatarFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setEditError('Pilih file gambar yang valid.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setEditError('Ukuran foto maksimal 2 MB.');
      return;
    }
    setAvatarFile(file);
    setEditAvatar(URL.createObjectURL(file));
  };

  const handleCoverFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setEditError('Pilih file gambar sampul yang valid.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setEditError('Ukuran foto sampul maksimal 2 MB.');
      return;
    }
    setCoverFile(file);
    setEditCover(URL.createObjectURL(file));
  };

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    setEditError(null);
    if (newPassword && newPassword !== confirmPassword) {
      setSavingProfile(false);
      setEditError('Konfirmasi password tidak cocok.');
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setSavingProfile(false);
      setEditError('Password baru minimal 6 karakter.');
      return;
    }
    let avatarUrl = editAvatar;
    if (avatarFile) {
      if (!isSupabaseConfigured || !supabase || !user) {
        setSavingProfile(false);
        setEditError('Upload foto profil membutuhkan koneksi Supabase dan akun yang sudah login.');
        return;
      }
      try {
        const extension = avatarFile.name.split('.').pop()?.toLowerCase() || 'jpg';
        const avatarPath = `${user.id}/${Date.now()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(avatarPath, avatarFile, { upsert: true, contentType: avatarFile.type });
        if (uploadError) throw uploadError;
        avatarUrl = supabase.storage.from('avatars').getPublicUrl(avatarPath).data.publicUrl;
      } catch (error) {
        setSavingProfile(false);
        setEditError(`Gagal mengunggah foto profil. Pastikan bucket "avatars" sudah dibuat. ${error instanceof Error ? error.message : ''}`.trim());
        return;
      }
    }
    let coverUrl = editCover;
    if (coverFile) {
      if (!isSupabaseConfigured || !supabase || !user) {
        setSavingProfile(false);
        setEditError('Upload foto sampul membutuhkan koneksi Supabase dan akun yang sudah login.');
        return;
      }
      try {
        const extension = coverFile.name.split('.').pop()?.toLowerCase() || 'jpg';
        const coverPath = `${user.id}/cover-${Date.now()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from('profile-covers')
          .upload(coverPath, coverFile, { upsert: true, contentType: coverFile.type });
        if (uploadError) throw uploadError;
        coverUrl = supabase.storage.from('profile-covers').getPublicUrl(coverPath).data.publicUrl;
      } catch (error) {
        setSavingProfile(false);
        setEditError(`Gagal mengunggah foto sampul. Pastikan bucket "profile-covers" sudah dibuat. ${error instanceof Error ? error.message : ''}`.trim());
        return;
      }
    }
    const result = await updateReaderProfile(editName, avatarUrl, coverUrl);
    if (result.error) {
      setSavingProfile(false);
      setEditError(result.error);
      return;
    }
    if (newPassword) {
      const passwordResult = await updateReaderPassword(newPassword);
      if (passwordResult.error) {
        setSavingProfile(false);
        setEditError(passwordResult.error);
        return;
      }
    }
    setSavingProfile(false);
    setEditOpen(false);
  };

  return (
    <div className="px-5 pt-6 space-y-5 flex flex-col">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight">
          {isReader ? 'Profil Pembaca' : profile?.isGuest ? 'Mode Tamu' : 'Masuk Akun Pembaca'}
        </h1>
        <button
          type="button"
          onClick={toggleDarkMode}
          aria-label="Ganti tema"
          className={`w-10 h-10 rounded-full flex items-center justify-center border transition ${
            darkMode
              ? 'bg-[#151D2F] border-slate-800 text-amber-400'
              : 'bg-white border-slate-200 text-[#141928]'
          }`}
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Newsletter Subscriber Banner */}
      <div
        className="order-2"
      >
      <div
        className={`rounded-2xl p-4 border flex items-start gap-3 ${
          darkMode ? 'bg-[#151D2F] border-slate-800' : 'bg-white border-slate-100 shadow-xs'
        }`}
      >
        <div className="w-10 h-10 rounded-xl bg-[#1e8ee5]/10 text-[#1e8ee5] flex items-center justify-center shrink-0">
          {isReader ? (
            <MailCheck className="w-5 h-5 text-emerald-500" />
          ) : (
            <BellRing className="w-5 h-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className={`text-xs font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              {isReader ? 'Subscriber Aktif' : 'Langganan Email TeknoNews'}
            </p>
            {profile && !profile.isGuest && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-500">
                Terdaftar
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
            {isReader
              ? `Email ${profile.email} otomatis menerima ringkasan berita pilihan dan breaking news.`
              : 'Daftar sebagai pembaca untuk otomatis berlangganan buletin berita teknologi via email.'}
          </p>
        </div>
      </div>
      </div>

      {/* Sync Status Banner */}
      {isReader && <div
        className="order-4"
      ><div
        className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
          darkMode ? 'bg-[#151D2F] border-slate-800' : 'bg-white border-slate-100'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isSupabaseReady ? (
            <Cloud className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : (
            <CloudOff className="w-4 h-4 text-amber-500 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold truncate">
              {isSupabaseReady
                ? syncStatus === 'synced'
                  ? 'Sinkronisasi Cloud Aktif'
                  : syncStatus === 'syncing'
                  ? 'Menyinkronkan data...'
                  : syncStatus === 'error'
                  ? 'Gangguan Sinkronisasi'
                  : 'Terhubung ke Supabase'
                : 'Mode Offline / Lokal'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {syncError || (isSupabaseReady ? 'Bookmark tersimpan ke cloud' : 'Data tersimpan di perangkat Anda')}
            </p>
          </div>
        </div>
        {isSupabaseReady && (
          <button
            type="button"
            onClick={() => refreshFromCloud()}
            aria-label="Muat ulang"
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
          >
            <RefreshCw className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div></div>}

      {/* Account Section */}
      <div className="order-1">
      {profile ? (
        <div
          className={`rounded-[28px] border ${
            darkMode ? 'bg-[#151D2F] border-slate-800' : 'bg-white border-slate-100 shadow-xs'
          }`}
        >
            <div className="relative h-32 overflow-hidden rounded-t-[28px] bg-[#1e8ee5]">
            {profileCover ? (
              <img src={profileCover} alt="" className="w-full h-full object-cover" />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-white/10" />
            <button
              type="button"
              onClick={openProfileEditor}
              aria-label="Edit profil"
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/85 text-slate-700 flex items-center justify-center shadow-sm"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>

          <div className="px-5 pb-5">
            <div className="relative z-20 -mt-10 mb-3 flex justify-center">
              <div className={`w-20 h-20 rounded-full border-4 overflow-hidden ${
                darkMode ? 'border-[#151D2F]' : 'border-white'
              } bg-[#1e8ee5] text-white font-extrabold text-2xl flex items-center justify-center shadow-md`}>
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.name} className="w-full h-full object-cover" />
                ) : (
                  profile.name.charAt(0).toUpperCase()
                )}
              </div>
            </div>
            <div className="text-center mb-4">
              <p className="font-extrabold text-xl tracking-tight truncate">{profile.name}</p>
              <p className="text-xs text-slate-400 mt-1 truncate">{profile.email}</p>
              <p className="text-xs text-slate-400 leading-relaxed mt-2 max-w-[250px] mx-auto">
                Tetap terhubung, tetap relevan di era teknologi, AI, dan bisnis digital.
              </p>
            </div>

            <div className={`grid grid-cols-2 gap-2.5 rounded-2xl border p-3 mb-4 ${
              darkMode ? 'bg-[#101624] border-slate-700' : 'bg-slate-50 border-slate-200/80'
            }`}>
              {[
                { label: 'Tersimpan', value: bookmarkedIds.length },
                { label: 'Disukai', value: likedIds.length },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="text-lg font-extrabold">{stat.value}</p>
                  <p className="text-[11px] text-slate-400 font-medium">{stat.label}</p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={signOut}
              className={`w-full py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                darkMode
                  ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                  : 'border-slate-200 text-[#141928] hover:bg-slate-50'
              }`}
            >
              <LogOut className="w-4 h-4 text-[#1e8ee5]" /> Keluar Akun
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`rounded-3xl p-5 border ${
            darkMode ? 'bg-[#151D2F] border-slate-800' : 'bg-white border-slate-100 shadow-xs'
          }`}
        >
          <div className="flex items-center gap-2.5 mb-4">
            <UserCircle2 className="w-5 h-5 text-[#1e8ee5]" />
            <h2 className="font-bold text-base">
              {authMode === 'login' ? 'Masuk Akun Pembaca' : 'Daftar Akun Pembaca'}
            </h2>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 text-red-500 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {authMode === 'register' && (
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama lengkap"
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:border-[#1e8ee5] ${
                  darkMode
                    ? 'bg-slate-900 border-slate-800 text-white'
                    : 'bg-slate-50 border-slate-200 text-[#141928]'
                }`}
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email pembaca"
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:border-[#1e8ee5] ${
                darkMode
                  ? 'bg-slate-900 border-slate-800 text-white'
                  : 'bg-slate-50 border-slate-200 text-[#141928]'
              }`}
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kata sandi"
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:border-[#1e8ee5] ${
                darkMode
                  ? 'bg-slate-900 border-slate-800 text-white'
                  : 'bg-slate-50 border-slate-200 text-[#141928]'
              }`}
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#1e8ee5] hover:bg-[#1677c4] text-white text-sm font-bold transition disabled:opacity-60"
            >
              {submitting
                ? 'Memproses...'
                : authMode === 'login'
                ? 'Masuk'
                : 'Buat Akun'}
            </button>
          </form>

          <div className="mt-3 space-y-2">
          </div>

          <p className="text-center text-xs text-slate-400 mt-4">
            {authMode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setAuthError(null);
              }}
              className="text-[#1e8ee5] font-bold hover:underline"
            >
              {authMode === 'login' ? 'Daftar' : 'Masuk'}
            </button>
          </p>
        </div>
      )}
      </div>

      {/* Latest news published today */}
      <section className="order-3" aria-labelledby="latest-news-heading">
        <div className="flex items-center justify-between mb-3">
          <h2 id="latest-news-heading" className="text-base font-extrabold tracking-tight">
            Berita Terkini
          </h2>
          <span className="text-[11px] text-slate-400">Hari ini</span>
        </div>

        {latestToday.length > 0 ? (
          <div className="space-y-2.5">
            {latestToday.map((article) => (
              <Link
                key={article.id}
                to={`/article/${article.slug}`}
                className={`flex items-center gap-3 rounded-2xl border p-2.5 transition ${
                  darkMode
                    ? 'bg-[#151D2F] border-slate-800 hover:border-slate-700'
                    : 'bg-white border-slate-100 shadow-xs hover:shadow-sm'
                }`}
              >
                <img
                  src={article.cover_image}
                  alt=""
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-bold leading-snug line-clamp-2">{article.title}</p>
                  <p className="text-[11px] text-slate-400 mt-1 truncate">
                    {article.source_name} • {formatRelativeTime(article.published_at)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div
            className={`rounded-2xl border p-5 text-center text-xs text-slate-400 ${
              darkMode ? 'bg-[#151D2F] border-slate-800' : 'bg-white border-slate-100 shadow-xs'
            }`}
          >
            Belum ada berita yang terbit hari ini.
          </div>
        )}
      </section>

      {editOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-5">
          <form
            onSubmit={handleSaveProfile}
            className={`w-full max-w-[390px] rounded-3xl p-5 shadow-2xl ${
              darkMode ? 'bg-[#151D2F] text-white' : 'bg-white text-[#141928]'
            }`}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold">Edit Profil</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Tutup editor profil"
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-center mb-4">
              <div className="w-20 h-20 rounded-full overflow-hidden bg-[#1e8ee5] text-white flex items-center justify-center text-2xl font-bold">
                {editAvatar ? (
                  <img src={editAvatar} alt="Preview foto profil" className="w-full h-full object-cover" />
                ) : (
                  editName.charAt(0).toUpperCase() || 'P'
                )}
              </div>
            </div>

            <label className="block text-xs font-semibold mb-1.5">Nama pembaca</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:border-[#1e8ee5] mb-3 ${
                darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
              }`}
            />

            <label className="block text-xs font-semibold mb-1.5">Foto profil</label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarFile}
              className={`w-full text-xs rounded-xl border p-2 mb-1 ${
                darkMode ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-500'
              }`}
            />
            <p className="text-[10px] text-slate-400 mb-4">Format JPG, PNG, atau WebP. Maksimal 1 MB.</p>

            <label className="block text-xs font-semibold mb-1.5">Foto sampul</label>
            <div className="h-20 rounded-xl overflow-hidden bg-[#1e8ee5] mb-2">
              {editCover && <img src={editCover} alt="Preview foto sampul" className="w-full h-full object-cover" />}
            </div>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleCoverFile}
              className={`w-full text-xs rounded-xl border p-2 mb-1 ${
                darkMode ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-500'
              }`}
            />
            <p className="text-[10px] text-slate-400 mb-4">Default biru solid. Format JPG, PNG, atau WebP. Maksimal 2 MB.</p>

            <label className="block text-xs font-semibold mb-1.5">Password baru (opsional)</label>
            <input
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Kosongkan jika tidak ingin mengganti"
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:border-[#1e8ee5] mb-3 ${
                darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
              }`}
            />

            <label className="block text-xs font-semibold mb-1.5">Konfirmasi password baru</label>
            <input
              type="password"
              minLength={6}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Ulangi password baru"
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:border-[#1e8ee5] mb-4 ${
                darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
              }`}
            />

            {editError && <p className="text-xs text-red-500 mb-3">{editError}</p>}
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 rounded-xl bg-[#1e8ee5] hover:bg-[#1677c4] text-white text-sm font-bold disabled:opacity-60"
            >
              {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </form>
        </div>
      )}

      {/* Footer Info */}
      <p className="order-5 text-center text-[11px] text-slate-400 pt-2">
        TeknoNews PWA • Berita Teknologi &amp; Bisnis Digital
      </p>
    </div>
  );
};
