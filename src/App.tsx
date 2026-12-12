import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NewsProvider } from './context/NewsContext';
import { PublicLayout } from './components/public/PublicLayout';
import { HomePage } from './pages/public/HomePage';
import { SearchPage } from './pages/public/SearchPage';
import { SavedPage } from './pages/public/SavedPage';
import { ProfilePage } from './pages/public/ProfilePage';
import { ArticleDetailPage } from './pages/public/ArticleDetailPage';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminArticlesPage } from './pages/admin/AdminArticlesPage';
import { AdminArticleEditorPage } from './pages/admin/AdminArticleEditorPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminCommentsPage } from './pages/admin/AdminCommentsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';

const AdminGuard: React.FC = () => {
  const { isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B101D] text-slate-300 flex items-center justify-center text-sm font-semibold">
        Memuat Editorial Studio...
      </div>
    );
  }

  if (!isAdmin) {
    return <AdminLoginPage />;
  }

  return <AdminLayout />;
};

export function App() {
  return (
    <AuthProvider>
      <NewsProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Mobile-First News Portal */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/saved" element={<SavedPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            {/* Full-screen Public Article Detail */}
            <Route path="/article/:slug" element={<ArticleDetailPage />} />

            {/* Hidden Desktop-First Editorial Admin Studio */}
            <Route path="/editorial-studio" element={<AdminGuard />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="articles" element={<AdminArticlesPage />} />
              <Route path="articles/new" element={<AdminArticleEditorPage />} />
              <Route path="articles/edit/:id" element={<AdminArticleEditorPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="comments" element={<AdminCommentsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            {/* Unknown routes redirect cleanly to Public Home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </NewsProvider>
    </AuthProvider>
  );
}

export default App;
