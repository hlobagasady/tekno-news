import React, { useEffect, useState } from 'react';
import { Download, Maximize2, Sparkles, X, Zap } from 'lucide-react';
import { useNews } from '../../context/NewsContext';

const STORAGE_INSTALL_DISMISSED = 'teknonews_install_prompt_dismissed_v1';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const FEATURES = [
  {
    icon: Zap,
    title: 'Baca Berita Sekali Tap',
    description:
      'Buka portal berita langsung dari homescreen tanpa perlu ketik ulang alamat web.',
  },
  {
    icon: Maximize2,
    title: 'Layar Penuh & Bebas Gangguan',
    description:
      'Nikmati pengalaman membaca artikel lebih lega, rapi, dan nyaman di mata.',
  },
  {
    icon: Sparkles,
    title: 'Kabar Terkini & Simpanan Siap',
    description:
      'Cepat pantau breaking news, topik teknologi pilihan, dan daftar bacaan tersimpan.',
  },
];

export const InstallAppModal: React.FC = () => {
  const { darkMode } = useNews();
  const [visible, setVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [manualGuide, setManualGuide] = useState<string | null>(null);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;

    if (isStandalone) return;
    if (localStorage.getItem(STORAGE_INSTALL_DISMISSED) === '1') return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      localStorage.setItem(STORAGE_INSTALL_DISMISSED, '1');
      setVisible(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    const timer = window.setTimeout(() => {
      setVisible(true);
    }, 700);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const dismiss = () => {
    localStorage.setItem(STORAGE_INSTALL_DISMISSED, '1');
    setVisible(false);
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        dismiss();
      }
      return;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    setManualGuide(
      isIos
        ? 'Di Safari iPhone/iPad: ketuk tombol Bagikan (ikon kotak panah atas), lalu pilih "Tambah ke Layar Utama".'
        : 'Buka menu browser Anda (ikon titik tiga di pojok), lalu pilih "Instal aplikasi" atau "Tambahkan ke layar utama".'
    );
  };

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={dismiss}
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-app-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[390px] rounded-[28px] px-6 pt-7 pb-6 shadow-2xl border animate-fade-in-up ${
          darkMode
            ? 'bg-[#151D2F] border-slate-800 text-slate-100'
            : 'bg-white border-slate-100 text-[#141928]'
        }`}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup"
          className={`absolute top-4 right-4 p-1.5 rounded-full transition ${
            darkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'
          }`}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Icon & Badge */}
        <div className="flex flex-col items-center text-center mb-5">
          <div
            className={`w-16 h-16 rounded-2xl overflow-hidden shadow-md border mb-3.5 flex items-center justify-center ${
              darkMode ? 'bg-[#101624] border-slate-700' : 'bg-white border-slate-100'
            }`}
          >
            <img
              src="/icons/icon-192.png"
              alt="TeknoNews"
              className="w-full h-full object-cover"
            />
          </div>

          <span
            id="install-app-title"
            className="inline-block px-4 py-1 rounded-full bg-[#e4c150] text-[#141928] text-[11px] font-extrabold tracking-wide uppercase mb-3"
          >
            APLIKASI WEB TEKNONEWS
          </span>

          <p
            className={`text-[13px] leading-relaxed max-w-[300px] ${
              darkMode ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            Simpan TeknoNews di layar utama biar makin cepat ikuti berita teknologi &amp; AI terbaru!
          </p>
        </div>

        {/* Feature Cards */}
        <div className="space-y-2.5 mb-5">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`rounded-2xl p-3.5 border flex items-start gap-3 ${
                  darkMode
                    ? 'bg-[#101624]/80 border-slate-800'
                    : 'bg-slate-50/70 border-slate-200/70'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#1e8ee5] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold leading-snug mb-0.5">{item.title}</p>
                  <p
                    className={`text-[11.5px] leading-relaxed ${
                      darkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {manualGuide && (
          <div
            className={`mb-4 rounded-xl p-3 text-[11.5px] leading-relaxed border ${
              darkMode
                ? 'bg-[#1e8ee5]/10 border-[#1e8ee5]/30 text-sky-200'
                : 'bg-sky-50 border-sky-200 text-sky-900'
            }`}
          >
            {manualGuide}
          </div>
        )}

        {/* CTA Button */}
        <button
          type="button"
          onClick={handleInstall}
          className="w-full py-3.5 px-4 rounded-2xl bg-[#1e8ee5] hover:bg-[#197fd1] active:scale-[0.99] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#1e8ee5]/25 transition"
        >
          <Download className="w-4 h-4" />
          <span>Pasang di Layar Utama (Gratis)</span>
        </button>

        <button
          type="button"
          onClick={dismiss}
          className={`w-full mt-3 py-1.5 text-xs font-semibold transition ${
            darkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          Lain Kali Saja
        </button>
      </div>
    </div>
  );
};
