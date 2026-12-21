import { getAllNews } from '@/services/page';
import type { MetadataRoute } from 'next';
import { Notice } from 'types/dashboard';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || '';
  const baseUrl = appUrl
    ? appUrl.startsWith('http')
      ? appUrl
      : `https://${appUrl}`
    : '';

  try {
    const notices = await getAllNews(100, 0);
    const noticesList = Array.isArray(notices?.data) ? notices.data : [];

    return [
      {
        url: `${baseUrl}/notices`,
        lastModified: new Date()
      },
      ...noticesList.map((notice: Notice) => ({
        url: `${baseUrl}/notices/${encodeURIComponent(notice.slug || notice.title || '')}`,
        lastModified: notice.updatedAt ? new Date(notice.updatedAt) : new Date()
      }))
    ];
  } catch {
    return [
      {
        url: `${baseUrl}/notices`,
        lastModified: new Date()
      }
    ];
  }
}

