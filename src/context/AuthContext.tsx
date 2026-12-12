import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ReaderProfile } from '../types/news';

const LOCAL_ADMIN_SESSION_KEY = 'teknonews_local_admin_session';

// Local demo admin credentials when Supabase is not configured yet
export const DEMO_ADMIN_EMAIL = 'admin@teknonews.id';
export const DEMO_ADMIN_PASS = 'TeknoAdmin2026!';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: ReaderProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isGuestMode: boolean;
  isSupabaseReady: boolean;
  signInReader: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpReader: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  updateReaderProfile: (name: string, avatarUrl: string) => Promise<{ error: string | null }>;
  updateReaderPassword: (password: string) => Promise<{ error: string | null }>;
  signInAdmin: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ReaderProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkAdminRole = useCallback(async (authUser: User | null): Promise<boolean> => {
    if (!authUser || !supabase) return false;
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('role')
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (error || !data) return false;
      return data.role === 'admin' || data.role === 'editor';
    } catch {
      return false;
    }
  }, []);

  const hydrateFromLocal = useCallback(() => {
    const savedAdmin = localStorage.getItem(LOCAL_ADMIN_SESSION_KEY);
    if (savedAdmin) {
      try {
        const parsed = JSON.parse(savedAdmin) as ReaderProfile;
        setProfile(parsed);
        setIsAdmin(true);
        setIsGuestMode(true);
        return;
      } catch {
        localStorage.removeItem(LOCAL_ADMIN_SESSION_KEY);
      }
    }

    setProfile(null);
    setIsAdmin(false);
    setIsGuestMode(false);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      hydrateFromLocal();
      setLoading(false);
      return;
    }

    let mounted = true;

    const init = async () => {
      const { data } = await supabase!.auth.getSession();
      if (!mounted) return;
      const currentSession = data.session;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user) {
        const adminFlag = await checkAdminRole(currentSession.user);
        if (!mounted) return;
        setIsAdmin(adminFlag);
        setIsGuestMode(false);
        setProfile({
          id: currentSession.user.id,
          email: currentSession.user.email ?? '',
          name:
            (currentSession.user.user_metadata?.full_name as string | undefined) ||
            currentSession.user.email?.split('@')[0] ||
            'Pembaca',
          avatar_url: currentSession.user.user_metadata?.avatar_url as string | undefined,
          isGuest: false,
          isAdmin: adminFlag,
        });
      } else {
        hydrateFromLocal();
      }
      setLoading(false);
    };

    init();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);

      if (newSession?.user) {
        const adminFlag = await checkAdminRole(newSession.user);
        if (!mounted) return;
        setIsAdmin(adminFlag);
        setIsGuestMode(false);
        setProfile({
          id: newSession.user.id,
          email: newSession.user.email ?? '',
          name:
            (newSession.user.user_metadata?.full_name as string | undefined) ||
            newSession.user.email?.split('@')[0] ||
            'Pembaca',
          avatar_url: newSession.user.user_metadata?.avatar_url as string | undefined,
          isGuest: false,
          isAdmin: adminFlag,
        });
      } else {
        hydrateFromLocal();
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [checkAdminRole, hydrateFromLocal]);

  const signInReader = async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Login pembaca memerlukan koneksi Supabase.' };
    }

    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return { error: error ? error.message : null };
  };

  const signUpReader = async (email: string, password: string, fullName: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Pendaftaran pembaca memerlukan koneksi Supabase.' };
    }

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
      },
    });
    return { error: error ? error.message : null };
  };

  const updateReaderProfile = async (name: string, avatarUrl: string) => {
    if (!supabase || !user) {
      return { error: 'Anda harus login dengan akun pembaca.' };
    }

    const { data, error } = await supabase.auth.updateUser({
      data: {
        full_name: name.trim(),
        avatar_url: avatarUrl,
      },
    });
    if (error || !data.user) return { error: error?.message || 'Gagal memperbarui profil.' };

    setProfile((current) =>
      current
        ? { ...current, name: name.trim() || current.name, avatar_url: avatarUrl }
        : current
    );
    return { error: null };
  };

  const updateReaderPassword = async (password: string) => {
    if (!supabase || !user) {
      return { error: 'Anda harus login dengan akun pembaca.' };
    }
    const { error } = await supabase.auth.updateUser({ password });
    return { error: error ? error.message : null };
  };

  const signInAdmin = async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!isSupabaseConfigured || !supabase) {
      if (normalizedEmail === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASS) {
        const adminProfile: ReaderProfile = {
          id: crypto.randomUUID(),
          email: DEMO_ADMIN_EMAIL,
          name: 'Pemimpin Redaksi',
          isGuest: true,
          isAdmin: true,
        };
        localStorage.setItem(LOCAL_ADMIN_SESSION_KEY, JSON.stringify(adminProfile));
        setProfile(adminProfile);
        setIsAdmin(true);
        setIsGuestMode(true);
        return { error: null };
      }
      return {
        error: 'Kredensial redaksi lokal tidak valid. Periksa email & kata sandi admin.',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.user) {
      return { error: error?.message || 'Gagal masuk ke studio redaksi.' };
    }

    const verifiedAdmin = await checkAdminRole(data.user);
    if (!verifiedAdmin) {
      await supabase.auth.signOut();
      return {
        error:
          'Akun ini tidak memiliki hak akses redaksi. Pastikan user_id sudah terdaftar di tabel admin_users.',
      };
    }

    setIsAdmin(true);
    return { error: null };
  };

  const signOut = async () => {
    localStorage.removeItem(LOCAL_ADMIN_SESSION_KEY);
    if (supabase && session) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    setIsGuestMode(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isAdmin,
        isGuestMode,
        isSupabaseReady: isSupabaseConfigured,
        signInReader,
        signUpReader,
        updateReaderProfile,
        updateReaderPassword,
        signInAdmin,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
