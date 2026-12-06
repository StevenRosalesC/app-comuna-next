'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  CreateLandPlotPayload,
  FilterLandPlotsParams,
  NextLandPlotCodeParams,
  UpdateLandPlotPayload
} from '@/interfaces/land-plots';
import { landPlotsService } from '@/services/land-plots';

export const landPlotKeys = {
  all: ['land-plots'] as const,
  lists: () => [...landPlotKeys.all, 'list'] as const,
  list: (params: FilterLandPlotsParams) =>
    [...landPlotKeys.lists(), params] as const,
  geojsons: () => [...landPlotKeys.all, 'geojson'] as const,
  geojson: (params: FilterLandPlotsParams) =>
    [...landPlotKeys.geojsons(), params] as const,
  summary: () => [...landPlotKeys.all, 'summary'] as const,
  nextCode: (params: NextLandPlotCodeParams) =>
    [...landPlotKeys.all, 'next-code', params] as const,
  details: () => [...landPlotKeys.all, 'detail'] as const,
  detail: (id: string) => [...landPlotKeys.details(), id] as const
};

function extractApiError(error: any, fallback: string): string {
  const message = error?.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string' && message.trim()) return message;
  return error?.message || fallback;
}

export function useLandPlots(params: FilterLandPlotsParams = {}) {
  return useQuery({
    queryKey: landPlotKeys.list(params),
    queryFn: () => landPlotsService.getLandPlots(params)
  });
}

export function useLandPlotsGeoJson(params: FilterLandPlotsParams = {}) {
  return useQuery({
    queryKey: landPlotKeys.geojson(params),
    queryFn: () => landPlotsService.getGeoJson(params)
  });
}

export function useLandPlotSummary() {
  return useQuery({
    queryKey: landPlotKeys.summary(),
    queryFn: () => landPlotsService.getSummary()
  });
}

export function useNextLandPlotCode(
  params: NextLandPlotCodeParams,
  enabled: boolean
) {
  return useQuery({
    queryKey: landPlotKeys.nextCode(params),
    queryFn: () => landPlotsService.getNextCode(params),
    enabled,
    staleTime: 0
  });
}

export function useLandPlot(id: string | null) {
  return useQuery({
    queryKey: landPlotKeys.detail(id || ''),
    queryFn: () => landPlotsService.getLandPlotById(id!),
    enabled: Boolean(id)
  });
}

export function useCreateLandPlot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateLandPlotPayload) =>
      landPlotsService.createLandPlot(payload),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: landPlotKeys.all });
      toast.success(`Terreno ${response.plot.code} creado correctamente`);
      if (response.warnings?.length) {
        response.warnings.forEach((warning) => {
          toast.warning('Aviso de solapamiento', {
            description: warning,
            duration: 6000
          });
        });
      }
    },
    onError: (error) => {
      toast.error(extractApiError(error, 'Error al crear el terreno'));
    }
  });
}

export function useUpdateLandPlot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload
    }: {
      id: string;
      payload: UpdateLandPlotPayload;
    }) => landPlotsService.updateLandPlot(id, payload),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: landPlotKeys.all });
      toast.success(`Terreno ${response.plot.code} actualizado`);
      if (response.warnings?.length) {
        response.warnings.forEach((warning) => {
          toast.warning('Aviso de solapamiento', {
            description: warning,
            duration: 6000
          });
        });
      }
    },
    onError: (error) => {
      toast.error(extractApiError(error, 'Error al actualizar el terreno'));
    }
  });
}

export function useDeleteLandPlot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => landPlotsService.deleteLandPlot(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: landPlotKeys.all });
      toast.success('Terreno eliminado correctamente');
    },
    onError: (error) => {
      toast.error(extractApiError(error, 'Error al eliminar el terreno'));
    }
  });
}
