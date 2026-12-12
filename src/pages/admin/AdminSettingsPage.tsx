import React from 'react';
import { Cloud, CloudOff, Download, RefreshCw, RotateCcw, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNews } from '../../context/NewsContext';

export const AdminSettingsPage: React.FC = () => {
  const { isSupabaseReady } = useAuth();
  const { articles, categories, syncStatus, syncError, refreshFromCloud, resetDemoData } =
    useNews();

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      categories,
      articles,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teknonews-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    if (window.confirm('Kembalikan data lokal ke berita demo awal?')) {
      resetDemoData();
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#141928]">
          Pengaturan Redaksi &amp; Cloud
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Status integrasi Supabase PostgreSQL, cadangan data, dan keamanan akses studio.
        </p>
      </div>

      {/* Supabase Status */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isSupabaseReady ? (
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Cloud className="w-5 h-5" />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <CloudOff className="w-5 h-5" />
              </div>
            )}
            <div>
              <h2 className="font-bold text-base">
                {isSupabaseReady ? 'Supabase Cloud Terhubung' : 'Mode Offline / localStorage'}
              </h2>
              <p className="text-xs text-slate-500">
                Status sinkronisasi: <span className="font-bold uppercase">{syncStatus}</span>
              </p>
            </div>
          </div>

          {isSupabaseReady && (
            <button
              type="button"
              onClick={() => refreshFromCloud()}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold flex items-center gap-2 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
              Sinkronkan Sekarang
            </button>
          )}
        </div>

        {syncError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            <strong>Error Sinkronisasi:</strong> {syncError}
          </div>
        )}

        {!isSupabaseReady && (
          <p className="text-xs text-slate-500 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
            Untuk mengaktifkan sinkronisasi cloud Supabase &amp; PostgreSQL RLS, salin{' '}
            <code className="font-mono font-bold text-slate-700">.env.example</code> menjadi{' '}
            <code className="font-mono font-bold text-slate-700">.env.local</code>, isi URL dan
            Anon Key proyek Supabase Anda, lalu jalankan skrip{' '}
            <code className="font-mono font-bold text-slate-700">supabase/schema.sql</code>.
          </p>
        )}
      </div>

      {/* Security & Separation */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Shield className="w-4 h-4 text-[#EF3340]" /> Isolasi Akses Publik &amp; Admin
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Portal publik sama sekali tidak menampilkan tautan, tombol, atau petunjuk menuju halaman
          Editorial Studio ini. Akses studio hanya tersedia melalui rute langsung{' '}
          <code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono font-bold text-slate-800">
            /editorial-studio
          </code>{' '}
          dan dilindungi autentikasi redaksi.
        </p>
      </div>

      {/* Data Tools */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleExportJson}
          className="px-4 py-2.5 rounded-xl bg-[#141928] hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 transition"
        >
          <Download className="w-4 h-4" /> Ekspor Cadangan JSON
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-2 transition"
        >
          <RotateCcw className="w-4 h-4" /> Reset Data Demo Lokal
        </button>
      </div>
    </div>
  );
};
