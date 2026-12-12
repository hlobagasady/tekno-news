export type ArticleStatus = 'draft' | 'published' | 'archived';

export interface Category {
  id: string;
  user_id?: string | null;
  name: string;
  slug: string;
  color: string;
  description: string;
  created_at: string;
}

export interface Article {
  id: string;
  user_id?: string | null;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category_slug: string;
  cover_image: string;
  author_name: string;
  author_role: string;
  author_avatar?: string;
  source_name: string;
  read_time_minutes: number;
  views_count: number;
  likes_count: number;
  is_featured: boolean;
  is_breaking: boolean;
  status: ArticleStatus;
  tags: string[];
  published_at: string;
  created_at: string;
  updated_at: string;
}

export interface ArticleComment {
  id: string;
  article_id: string;
  user_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface ReaderProfile {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
  cover_url?: string;
  isGuest: boolean;
  isAdmin: boolean;
}
