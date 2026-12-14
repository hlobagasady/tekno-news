interface VercelReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

interface ArticlePayload {
  articleId: string;
  title: string;
  excerpt?: string;
  slug: string;
  coverImage?: string;
  categorySlug?: string;
  sourceName?: string;
}

function getHeader(headers: VercelReq['headers'], name: string): string {
  const val = headers[name.toLowerCase()] ?? headers[name];
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildEmailHtml(article: ArticlePayload, siteUrl: string): string {
  const articleUrl = `${siteUrl.replace(/\/$/, '')}/article/${encodeURIComponent(article.slug)}`;
  const title = escapeHtml(article.title);
  const excerpt = escapeHtml(article.excerpt || 'Baca berita teknologi terbaru selengkapnya di TeknoNews.');
  const source = escapeHtml(article.sourceName || 'TeknoNews Desk');
  const coverHtml = article.coverImage
    ? `<img src="${escapeHtml(article.coverImage)}" alt="${title}" style="width:100%;max-height:240px;object-fit:cover;border-radius:12px;margin-bottom:16px;" />`
    : '';

  return `
    <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#f4f6fa;padding:24px;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;padding:24px;border:1px solid #e2e8f0;">
        <div style="font-size:12px;font-weight:700;color:#1e8ee5;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px;">
          TeknoNews • Berita Terbaru
        </div>
        ${coverHtml}
        <h1 style="font-size:20px;line-height:1.35;color:#141928;margin:0 0 12px 0;">${title}</h1>
        <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 20px 0;">${excerpt}</p>
        <a href="${articleUrl}" style="display:inline-block;background:#1e8ee5;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 20px;border-radius:12px;">
          Baca Selengkapnya
        </a>
        <p style="font-size:12px;color:#94a3b8;margin:20px 0 0 0;border-top:1px solid #f1f5f9;padding-top:14px;">
          Dikirim oleh ${source}. Anda menerima email ini karena terdaftar sebagai pembaca TeknoNews.
        </p>
      </div>
    </div>
  `;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const resendApiKey = process.env.RESEND_API_KEY;
  const resendFrom = process.env.RESEND_FROM_EMAIL || 'TeknoNews <onboarding@resend.dev>';
  const siteUrl = process.env.SITE_URL || 'https://tekno-news.vercel.app';
  const webhookSecret = process.env.NOTIFY_WEBHOOK_SECRET;

  if (!supabaseUrl || !serviceRoleKey || !resendApiKey) {
    return res.status(503).json({
      skipped: true,
      error: 'Email service belum dikonfigurasi (SUPABASE_SERVICE_ROLE_KEY / RESEND_API_KEY).',
    });
  }

  const authHeader = getHeader(req.headers, 'authorization');
  const incomingSecret = getHeader(req.headers, 'x-webhook-secret');
  const isWebhookAuthorized = Boolean(webhookSecret && incomingSecret === webhookSecret);

  if (!isWebhookAuthorized) {
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const token = authHeader.slice(7);
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!userRes.ok) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    const userData = (await userRes.json()) as { id?: string };
    if (!userData?.id) {
      return res.status(401).json({ error: 'Invalid user' });
    }

    const adminCheckRes = await fetch(
      `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(userData.id)}&select=user_id`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      }
    );
    const adminRows = (await adminCheckRes.json()) as Array<{ user_id: string }>;
    if (!Array.isArray(adminRows) || adminRows.length === 0) {
      return res.status(403).json({ error: 'Forbidden: admin access required' });
    }
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as Record<string, unknown>;

  let article: ArticlePayload | null = null;
  if (body?.record && typeof body.record === 'object') {
    const record = body.record as Record<string, unknown>;
    const oldRecord = (body.old_record as Record<string, unknown> | undefined) ?? undefined;
    const isNewlyPublished =
      record.status === 'published' && (body.type === 'INSERT' || oldRecord?.status !== 'published');
    if (!isNewlyPublished) {
      return res.status(200).json({ skipped: true, reason: 'Article not newly published' });
    }
    article = {
      articleId: String(record.id || ''),
      title: String(record.title || ''),
      excerpt: String(record.excerpt || ''),
      slug: String(record.slug || ''),
      coverImage: String(record.cover_image || ''),
      categorySlug: String(record.category_slug || ''),
      sourceName: String(record.source_name || ''),
    };
  } else {
    article = {
      articleId: String(body?.articleId || ''),
      title: String(body?.title || ''),
      excerpt: String(body?.excerpt || ''),
      slug: String(body?.slug || ''),
      coverImage: String(body?.coverImage || ''),
      categorySlug: String(body?.categorySlug || ''),
      sourceName: String(body?.sourceName || ''),
    };
  }

  if (!article.articleId || !article.title || !article.slug) {
    return res.status(400).json({ error: 'Missing articleId, title, or slug' });
  }

  // Cegah pengiriman ganda untuk artikel yang sama
  const logCheckRes = await fetch(
    `${supabaseUrl}/rest/v1/email_notification_logs?article_id=eq.${encodeURIComponent(article.articleId)}&select=article_id`,
    {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    }
  );
  if (logCheckRes.ok) {
    const existingLogs = (await logCheckRes.json()) as Array<{ article_id: string }>;
    if (Array.isArray(existingLogs) && existingLogs.length > 0) {
      return res.status(200).json({ skipped: true, reason: 'Already notified' });
    }
  }

  // Ambil daftar email pembaca terdaftar dari Supabase Auth
  const emails: string[] = [];
  let page = 1;
  while (true) {
    const usersRes = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=${page}&per_page=1000`, {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    });
    if (!usersRes.ok) {
      return res.status(500).json({ error: 'Failed to fetch subscribers from Supabase Auth' });
    }
    const usersJson = (await usersRes.json()) as { users?: Array<{ email?: string }> };
    const batch = usersJson.users ?? [];
    for (const u of batch) {
      if (u.email && u.email.includes('@')) {
        emails.push(u.email);
      }
    }
    if (batch.length < 1000) break;
    page += 1;
  }

  const uniqueEmails = Array.from(new Set(emails));
  if (uniqueEmails.length === 0) {
    return res.status(200).json({ ok: true, sent: 0 });
  }

  const html = buildEmailHtml(article, siteUrl);
  const subject = `Berita Baru TeknoNews: ${article.title}`;
  let sentCount = 0;

  for (let i = 0; i < uniqueEmails.length; i += 100) {
    const chunk = uniqueEmails.slice(i, i + 100);
    const payload = chunk.map((to) => ({
      from: resendFrom,
      to: [to],
      subject,
      html,
    }));

    const resendRes = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text();
      return res.status(502).json({ error: `Resend API error: ${errText}` });
    }
    sentCount += chunk.length;
  }

  await fetch(`${supabaseUrl}/rest/v1/email_notification_logs`, {
    method: 'POST',
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates',
    },
    body: JSON.stringify({
      article_id: article.articleId,
      recipient_count: sentCount,
    }),
  });

  return res.status(200).json({ ok: true, sent: sentCount });
}
