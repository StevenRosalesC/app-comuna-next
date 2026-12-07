import axios from 'axios';
import { Notice } from 'types/dashboard';
import apiCommunity from '@/utils/communityApi';
import { NoticeCreation } from 'types/notices';

function extractApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const raw = error.response?.data?.message;
    if (Array.isArray(raw) && raw.length > 0) {
      return String(raw[0]);
    }
    if (typeof raw === 'string' && raw.trim()) {
      return raw;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const getAllNotices = async (
  limit?: number,
  offset?: number
): Promise<{ count: number; data: Notice[] }> => {
  try {
    const { data: notices } = await apiCommunity.get<{
      count: number;
      data: Notice[];
    }>('/news', {
      params: {
        limit,
        offset
      }
    });
    return notices;
  } catch (error) {
    return { count: 0, data: [] };
  }
};

export const getNotice = async (id: string): Promise<Notice | null> => {
  try {
    const { data: notice } = await apiCommunity.get<Notice>(`/news/${id}`);
    return notice;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, 'Error al obtener la noticia')
    );
  }
};

export const createNotice = async (
  notice: NoticeCreation
): Promise<Notice | null> => {
  try {
    const { data: newNotice } = await apiCommunity.post<Notice>('/news', {
      title: notice.title.trim(),
      slug: notice.slug?.trim() || undefined,
      description: notice.description.trim(),
      coverImageUrl: notice.coverImageUrl?.trim() || '/not-found-1.webp',
      content: notice.content,
      type: notice.type,
      published: notice.published ?? false
    });
    return newNotice;
  } catch (error) {
    throw new Error(extractApiErrorMessage(error, 'Error al crear la noticia'));
  }
};

export const updateNotice = async (
  id: string,
  {
    title,
    slug,
    description,
    coverImageUrl,
    content,
    type,
    published
  }: NoticeCreation
): Promise<Notice | null> => {
  try {
    const { data: updatedNotice } = await apiCommunity.patch<Notice>(
      `/news/${id}`,
      {
        title: title.trim(),
        slug: slug?.trim() || undefined,
        description: description.trim(),
        coverImageUrl: coverImageUrl?.trim() || '/not-found-1.webp',
        content,
        type,
        published: published ?? false
      }
    );
    return updatedNotice;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, 'Error al actualizar la noticia')
    );
  }
};
