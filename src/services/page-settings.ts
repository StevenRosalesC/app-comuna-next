import apiCommunity from '@/utils/communityApi';
import { SiteSettings } from 'types';

export type UpdateSiteSettingsDto = Partial<Omit<SiteSettings, 'id'>>;

class PageSettingsService {
  async getSettings(): Promise<SiteSettings> {
    const { data } = await apiCommunity.get<SiteSettings>('/page/settings');
    return data;
  }

  async updateSettings(dto: UpdateSiteSettingsDto): Promise<SiteSettings> {
    const { data } = await apiCommunity.patch<SiteSettings>('/page/settings', dto);
    return data;
  }

  async uploadImage(file: File): Promise<{ url: string; key: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiCommunity.post<{ url: string; key: string }>(
      '/page/upload-image',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      }
    );
    return data;
  }
}

export const pageSettingsService = new PageSettingsService();
