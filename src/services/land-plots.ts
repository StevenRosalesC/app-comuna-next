import {
  CreateLandPlotPayload,
  FilterLandPlotsParams,
  LandPlot,
  LandPlotFeatureCollection,
  LandPlotListResponse,
  LandPlotMutationResponse,
  LandPlotSummary,
  NextLandPlotCodeParams,
  NextLandPlotCodeResponse,
  UpdateLandPlotPayload
} from '@/interfaces/land-plots';
import apiCommunity from '@/utils/communityApi';

function buildQueryParams(params: FilterLandPlotsParams = {}): string {
  const query = new URLSearchParams();

  if (params.search?.trim()) query.append('search', params.search.trim());
  if (params.neighborhoodId) query.append('neighborhoodId', params.neighborhoodId);
  if (params.status) query.append('status', params.status);
  if (params.usageType) query.append('usageType', params.usageType);
  if (params.memberId) query.append('memberId', params.memberId);
  if (params.hasGeometry !== undefined) {
    query.append('hasGeometry', String(params.hasGeometry));
  }
  if (params.paymentStatus) query.append('paymentStatus', params.paymentStatus);
  if (params.limit !== undefined) query.append('limit', String(params.limit));
  if (params.offset !== undefined) query.append('offset', String(params.offset));

  const str = query.toString();
  return str ? `?${str}` : '';
}

class LandPlotsService {
  async getLandPlots(
    params: FilterLandPlotsParams = {}
  ): Promise<LandPlotListResponse> {
    const { data } = await apiCommunity.get<LandPlotListResponse>(
      `/land-plots${buildQueryParams(params)}`
    );
    return data;
  }

  async getGeoJson(
    params: FilterLandPlotsParams = {}
  ): Promise<LandPlotFeatureCollection> {
    const { data } = await apiCommunity.get<LandPlotFeatureCollection>(
      `/land-plots/geojson${buildQueryParams(params)}`
    );
    return data;
  }

  async getSummary(): Promise<LandPlotSummary> {
    const { data } = await apiCommunity.get<LandPlotSummary>('/land-plots/summary');
    return data;
  }

  async getNextCode(
    params: NextLandPlotCodeParams = {}
  ): Promise<NextLandPlotCodeResponse> {
    const query = new URLSearchParams();
    if (params.neighborhoodId) query.append('neighborhoodId', params.neighborhoodId);
    if (params.status) query.append('status', params.status);
    if (params.usageType) query.append('usageType', params.usageType);
    const qs = query.toString();
    const { data } = await apiCommunity.get<NextLandPlotCodeResponse>(
      `/land-plots/next-code${qs ? `?${qs}` : ''}`
    );
    return data;
  }

  async getLandPlotById(id: string): Promise<LandPlot> {
    const { data } = await apiCommunity.get<LandPlot>(`/land-plots/${id}`);
    return data;
  }

  async createLandPlot(
    payload: CreateLandPlotPayload
  ): Promise<LandPlotMutationResponse> {
    const { data } = await apiCommunity.post<LandPlotMutationResponse>(
      '/land-plots',
      payload
    );
    return data;
  }

  async updateLandPlot(
    id: string,
    payload: UpdateLandPlotPayload
  ): Promise<LandPlotMutationResponse> {
    const { data } = await apiCommunity.patch<LandPlotMutationResponse>(
      `/land-plots/${id}`,
      payload
    );
    return data;
  }

  async deleteLandPlot(id: string): Promise<{ message: string; plotId: string }> {
    const { data } = await apiCommunity.delete<{
      message: string;
      plotId: string;
    }>(`/land-plots/${id}`);
    return data;
  }
}

export const landPlotsService = new LandPlotsService();
