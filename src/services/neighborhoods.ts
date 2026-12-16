import apiCommunity from '@/utils/communityApi';

export type NeighborhoodGeometry =
  | { type: 'Point'; coordinates: [number, number] }
  | { type: 'Polygon'; coordinates: number[][][] };

export interface NeighborhoodImage {
  imageId: string;
  url: string;
}

export interface Neighborhood {
  neighborhoodId: string;
  neighborhoodName: string;
  geometry?: NeighborhoodGeometry | null;
  color?: string | null;
  persons?: Person[];
  images?: NeighborhoodImage[];
  _count?: {
    persons: number;
  };
}

export interface CreateNeighborhoodDto {
  neighborhoodName: string;
  geometry?: NeighborhoodGeometry | null;
  color?: string | null;
}

export interface UpdateNeighborhoodDto {
  neighborhoodName?: string;
  geometry?: NeighborhoodGeometry | null;
  color?: string | null;
}

export interface PaginationResponse<T> {
  neighborhoods: T[];
  count: number;
}

interface Person {
  personId: string;
  firstName: string;
  lastName: string;
  identification: string;
}

class NeighborhoodsService {
  // Get all neighborhoods with pagination and search
  async getNeighborhoods(params: {
    limit?: number;
    offset?: number;
    search?: string;
    orderBy?: string;
    order?: 'asc' | 'desc';
  }): Promise<PaginationResponse<Neighborhood>> {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, value.toString());
      }
    });

    const { data } = await apiCommunity.get<PaginationResponse<Neighborhood>>(
      `/neighborhoods?${queryParams.toString()}`
    );
    return data;
  }

  // Get neighborhood by ID
  async getNeighborhood(id: string): Promise<Neighborhood> {
    const { data } = await apiCommunity.get<Neighborhood>(`/neighborhoods/${id}`);
    return data;
  }

  // Create new neighborhood
  async createNeighborhood(dto: CreateNeighborhoodDto): Promise<Neighborhood> {
    const { data } = await apiCommunity.post<Neighborhood>('/neighborhoods', dto);
    return data;
  }

  // Update neighborhood
  async updateNeighborhood(id: string, dto: UpdateNeighborhoodDto): Promise<Neighborhood> {
    const { data } = await apiCommunity.patch<Neighborhood>(`/neighborhoods/${id}`, dto);
    return data;
  }

  // Delete neighborhood
  async deleteNeighborhood(id: string): Promise<Neighborhood> {
    const { data } = await apiCommunity.delete<Neighborhood>(`/neighborhoods/${id}`);
    return data;
  }

  // Add image to neighborhood (file upload or URL)
  async addNeighborhoodImage(
    id: string,
    payload: { file?: File; url?: string }
  ): Promise<NeighborhoodImage> {
    if (payload.file) {
      const formData = new FormData();
      formData.append('file', payload.file);
      const { data } = await apiCommunity.post<NeighborhoodImage>(
        `/neighborhoods/${id}/images`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      return data;
    }

    const { data } = await apiCommunity.post<NeighborhoodImage>(
      `/neighborhoods/${id}/images`,
      { url: payload.url }
    );
    return data;
  }

  // Delete image from neighborhood
  async deleteNeighborhoodImage(
    id: string,
    imageId: string
  ): Promise<{ deleted: boolean; imageId: string }> {
    const { data } = await apiCommunity.delete<{ deleted: boolean; imageId: string }>(
      `/neighborhoods/${id}/images/${imageId}`
    );
    return data;
  }
}

export const neighborhoodsService = new NeighborhoodsService(); 