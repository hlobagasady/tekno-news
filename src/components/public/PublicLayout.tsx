import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Home, Search, Bookmark, User } from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import { useAuth } from '../../context/AuthContext';
import { InstallAppModal } from './InstallAppModal';

export const PublicLayout: React.FC = () => {
  const { darkMode, bookmarkedIds } = useNews();
  const { profile } = useAuth();

  const navItems = [
    { to: '/', label: 'Beranda', icon: Home, end: true },
    { to: '/search', label: 'Cari', icon: Search, end: false },
    { to: '/saved', label: 'Tersimpan', icon: Bookmark, end: false, badge: profile && !profile.isGuest ? bookmarkedIds.length : 0 },
    { to: '/profile', label: 'Profil', icon: User, end: false },
  ];

  return (
    <div
      className={`min-h-dvh transition-colors duration-200 ${
        darkMode ? 'bg-[#090D16] text-slate-100' : 'bg-[#EEF1F6] text-[#141928]'
      }`}
    >
      <div
        className={`relative mx-auto min-h-dvh max-w-[440px] flex flex-col shadow-[0_0_50px_rgba(15,23,42,0.08)] ${
          darkMode ? 'bg-[#101624]' : 'bg-[#FAFBFC]'
        }`}
      >
        <main className="flex-1 pb-24">
          <Outlet />
        </main>

        {/* Bottom Navigation Bar */}
        <nav
          aria-label="Navigasi Utama"
          className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] z-40 border-t backdrop-blur-xl pb-safe ${
            darkMode
              ? 'bg-[#101624]/92 border-slate-800/80'
              : 'bg-white/95 border-slate-200/80'
          }`}
        >
          <div className="grid grid-cols-4 px-3 pt-2.5 pb-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative flex flex-col items-center justify-center gap-1 py-1 rounded-xl transition-all ${
                      isActive
                        ? 'text-[#1e8ee5]'
                        : darkMode
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-400 hover:text-[#141928]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="relative">
                        <Icon
                          className="w-[22px] h-[22px]"
                          strokeWidth={isActive ? 2.4 : 1.9}
                          fill={isActive && item.to === '/' ? 'currentColor' : 'none'}
                        />
                        {item.badge && item.badge > 0 ? (
                          <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#e4c150] text-[#141928] text-[10px] font-bold flex items-center justify-center">
                            {item.badge > 9 ? '9+' : item.badge}
                          </span>
                        ) : null}
                      </div>
                      <span className={`text-[10px] font-semibold ${isActive ? 'opacity-100' : 'opacity-80'}`}>
                        {item.label}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        <InstallAppModal />
      </div>
    </div>
  );
};
