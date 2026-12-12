import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Cloud,
  CloudOff,
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  PenSquare,
  RefreshCw,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useNews } from '../../context/NewsContext';

export const AdminLayout: React.FC = () => {
  const { profile, signOut, isSupabaseReady } = useAuth();
  const { syncStatus, syncError, refreshFromCloud } = useNews();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/editorial-studio', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/editorial-studio/articles', label: 'Manajemen Berita', icon: FileText, end: false },
    { to: '/editorial-studio/categories', label: 'Kategori', icon: FolderKanban, end: false },
    { to: '/editorial-studio/users', label: 'Pengguna', icon: Users, end: false },
    { to: '/editorial-studio/settings', label: 'Pengaturan', icon: Settings, end: false },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200">
      <div className="px-6 py-6 border-b border-slate-800/80 flex items-center justify-between">
        <div>
          <BrandLogo inverted />
          <p className="text-[10px] uppercase tracking-[0.18em] text-slate-400 font-semibold mt-1">
            Editorial Studio
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4">
        <Link
          to="/editorial-studio/articles/new"
          onClick={() => setSidebarOpen(false)}
          className="w-full py-2.5 px-4 rounded-xl bg-[#1e8ee5] hover:bg-[#1677c4] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#1e8ee5]/20 transition"
        >
          <PenSquare className="w-4 h-4" /> Tulis Berita Baru
        </Link>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Status & User */}
      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isSupabaseReady ? (
              <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <CloudOff className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-slate-200 truncate">
                {isSupabaseReady
                  ? syncStatus === 'synced'
                    ? 'Cloud Tersinkron'
                    : syncStatus === 'syncing'
                    ? 'Menyinkronkan...'
                    : syncStatus === 'error'
                    ? 'Sync Error'
                    : 'Supabase Siap'
                  : 'Mode Lokal'}
              </p>
              {syncError && (
                <p className="text-[10px] text-red-400 truncate" title={syncError}>
                  {syncError}
                </p>
              )}
            </div>
          </div>
          {isSupabaseReady && (
            <button
              type="button"
              onClick={() => refreshFromCloud()}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              title="Sinkronkan ulang"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-2 px-3 rounded-xl border border-slate-700/80 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center gap-2 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Pratinjau Portal Publik
        </a>

        <div className="flex items-center justify-between pt-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{profile?.name || 'Admin'}</p>
            <p className="text-[11px] text-slate-400 truncate">{profile?.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            title="Keluar"
            className="p-2 rounded-lg text-slate-400 hover:text-[#1e8ee5] hover:bg-slate-800 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#141928] flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-xs flex"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="w-[270px] h-full" onClick={(e) => e.stopPropagation()}>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Desktop Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-bold text-slate-800">
              Meja Redaksi Digital
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Portal Aktif
            </span>
            <Link
              to="/editorial-studio/articles/new"
              className="px-4 py-2 rounded-xl bg-[#141928] hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition"
            >
              <PenSquare className="w-3.5 h-3.5" /> Artikel Baru
            </Link>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
