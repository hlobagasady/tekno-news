import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Lock, RefreshCw, ShieldCheck, WifiOff } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASS, useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

export const AdminLoginPage: React.FC = () => {
  const { signInAdmin, isSupabaseReady } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'checking' | 'connected' | 'offline'>('checking');

  const checkSupabaseConnection = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setConnectionStatus('offline');
      return;
    }

    setConnectionStatus('checking');
    const { error: connectionError } = await supabase
      .from('categories')
      .select('id')
      .limit(1);
    setConnectionStatus(connectionError ? 'offline' : 'connected');
  }, []);

  useEffect(() => {
    checkSupabaseConnection();
  }, [checkSupabaseConnection]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signInAdmin(email, password);
      if (res.error) setError(res.error);
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAdmin = () => {
    setEmail(DEMO_ADMIN_EMAIL);
    setPassword(DEMO_ADMIN_PASS);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#0B101D] text-white grid lg:grid-cols-2">
      {/* Left Editorial Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-[#141928] via-[#0F172A] to-[#090D16] border-r border-slate-800/80">
        <div>
          <BrandLogo inverted size="lg" />
          <p className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-400 font-semibold">
            Editorial Studio &amp; CMS
          </p>
        </div>

        <div className="max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EF3340]/15 text-[#EF3340] text-xs font-semibold mb-5">
            <ShieldCheck className="w-4 h-4" /> Akses Internal Redaksi
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight mb-4">
            Ruang Kendali Redaksi TeknoNews.
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Kelola berita utama, breaking news, kurasi kategori, serta sinkronisasi cloud Supabase
            secara real-time dari antarmuka desktop yang dirancang khusus untuk tim redaksi.
          </p>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>TeknoNews Editorial Engine</span>
          <span>Akses Terbatas • Non-Publik</span>
        </div>
      </div>

      {/* Right Login Panel */}
      <div className="flex items-center justify-center p-6 sm:p-12 bg-[#0F172A]">
        <div className="w-full max-w-md bg-[#141C2F] border border-slate-800 rounded-3xl p-8 shadow-2xl">
          <div className="lg:hidden mb-6">
            <BrandLogo inverted />
          </div>

          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-2xl bg-[#EF3340]/15 text-[#EF3340] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Masuk Studio Redaksi</h2>
              <p className="text-xs text-slate-400">
                {connectionStatus === 'connected'
                  ? 'Terhubung dengan Supabase Auth & RLS'
                  : connectionStatus === 'checking'
                  ? 'Menyiapkan koneksi Auth & RLS'
                  : isSupabaseReady
                  ? 'Koneksi Supabase bermasalah'
                  : 'Supabase belum dikonfigurasi'}
              </p>
            </div>
          </div>

          <div
            className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-xs ${
              connectionStatus === 'connected'
                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
                : connectionStatus === 'checking'
                ? 'border-slate-700 bg-slate-900/70 text-slate-300'
                : 'border-amber-500/20 bg-amber-500/10 text-amber-300'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {connectionStatus === 'connected' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : connectionStatus === 'checking' ? (
                <RefreshCw className="w-4 h-4 shrink-0 animate-spin" />
              ) : (
                <WifiOff className="w-4 h-4 shrink-0" />
              )}
              <span className="font-semibold">
                {connectionStatus === 'connected'
                  ? 'Terhubung ke Supabase'
                  : connectionStatus === 'checking'
                  ? 'Memeriksa koneksi Supabase...'
                  : isSupabaseConfigured
                  ? 'Supabase tidak terhubung'
                  : 'Supabase belum dikonfigurasi'}
              </span>
            </div>
            {connectionStatus === 'offline' && isSupabaseConfigured && (
              <button
                type="button"
                onClick={checkSupabaseConnection}
                className="shrink-0 font-bold underline underline-offset-2"
              >
                Coba lagi
              </button>
            )}
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Email Redaksi
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@teknonews.id"
                className="w-full px-4 py-3 rounded-xl bg-[#0B101D] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#EF3340] transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-4 py-3 rounded-xl bg-[#0B101D] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#EF3340] transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#EF3340] hover:bg-[#dc2633] text-white text-sm font-bold transition shadow-lg shadow-[#EF3340]/20 disabled:opacity-60"
            >
              {loading ? 'Memverifikasi...' : 'Masuk ke Editorial Studio'}
            </button>
          </form>

          {!isSupabaseReady && (
            <div className="mt-6 pt-5 border-t border-slate-800">
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" /> Kredensial Demo Lokal
                  </span>
                  <button
                    type="button"
                    onClick={fillDemoAdmin}
                    className="text-[#EF3340] font-bold hover:underline"
                  >
                    Isi Otomatis
                  </button>
                </div>
                <p className="text-slate-400 font-mono text-[11px]">
                  {DEMO_ADMIN_EMAIL} / {DEMO_ADMIN_PASS}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
