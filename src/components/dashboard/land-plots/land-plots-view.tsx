'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Polygon } from 'geojson';
import {
  Compass,
  LandPlot as LandPlotIcon,
  List,
  Map as MapIcon,
  MapPinOff,
  PenTool,
  Plus,
  Search,
  Trees
} from 'lucide-react';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ValidActions, ValidModules } from '@/constants/permissions';
import {
  useCreateLandPlot,
  useDeleteLandPlot,
  useLandPlot,
  useLandPlots,
  useLandPlotsGeoJson,
  useLandPlotSummary,
  useUpdateLandPlot
} from '@/hooks/use-land-plots';
import {
  CreateLandPlotPayload,
  FilterLandPlotsParams,
  LAND_PLOT_STATUS_META,
  LAND_PLOT_USAGE_LABELS,
  LandPlot,
  LandPlotGeometry,
  LandPlotPaymentStatus,
  LandPlotStatus,
  UpdateLandPlotPayload
} from '@/interfaces/land-plots';
import { NeighborhoodGeometry, neighborhoodsService } from '@/services/neighborhoods';
import { usePermissionsStore } from '@/store/permissionsStore';
import { DrawerMode, LandPlotDrawer } from './land-plot-drawer';
import type { FocusPlotRequest } from './land-plots-map';
import { LandPlotsMapDynamic } from './land-plots-map-dynamic';
import {
  DrawControllerMode,
  LiveGeometryMetrics
} from './terra-draw-controller';

export function LandPlotsView() {
  const searchParams = useSearchParams();
  const initialPlotIdFromUrl = searchParams.get('plotId');

  const { permissions } = usePermissionsStore();
  const modulePermissions = permissions?.[ValidModules.LAND_PLOTS];
  const canCreate =
    modulePermissions?.includes(ValidActions.CREATE_LAND_PLOT) ?? false;
  const canUpdate =
    modulePermissions?.includes(ValidActions.UPDATE_LAND_PLOT) ?? false;
  const canDelete =
    modulePermissions?.includes(ValidActions.DELETE_LAND_PLOT) ?? false;
  const queryClient = useQueryClient();
  const canExport =
    modulePermissions?.includes(ValidActions.EXPORT_LAND_PLOTS) ?? false;
  const adminPermissions = permissions?.[ValidModules.ADMIN];
  const canManageNeighborhoods =
    (adminPermissions?.includes(ValidActions.UPDATE_NEIGHBORHOOD) ||
      adminPermissions?.includes(ValidActions.UPDATE)) ??
    false;

  // Filters & view state
  const [viewTab, setViewTab] = useState<'map' | 'list'>('map');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [neighborhoodFilter, setNeighborhoodFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<string>('ALL');

  // Selection, drawer & drawing state
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(
    initialPlotIdFromUrl
  );
  const [drawerMode, setDrawerMode] = useState<DrawerMode>(
    initialPlotIdFromUrl ? 'view' : 'closed'
  );
  const [focusRequest, setFocusRequest] = useState<FocusPlotRequest | null>(
    null
  );

  const requestFocusPlot = useCallback((plot: LandPlot) => {
    setFocusRequest((prev) => ({ plot, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const [drawMode, setDrawMode] = useState<DrawControllerMode>('idle');
  const [editingPlotId, setEditingPlotId] = useState<string | null>(null);
  const [editingGeometry, setEditingGeometry] =
    useState<LandPlotGeometry | null>(null);
  const [draftGeometry, setDraftGeometry] = useState<Polygon | null>(null);
  const [draftMetrics, setDraftMetrics] = useState<LiveGeometryMetrics | null>(
    null
  );

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filterParams: FilterLandPlotsParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      neighborhoodId:
        neighborhoodFilter !== 'ALL' ? neighborhoodFilter : undefined,
      status:
        statusFilter !== 'ALL' ? (statusFilter as LandPlotStatus) : undefined,
      paymentStatus:
        paymentFilter !== 'ALL'
          ? (paymentFilter as LandPlotPaymentStatus)
          : undefined,
      limit: 200,
      offset: 0
    }),
    [debouncedSearch, neighborhoodFilter, statusFilter, paymentFilter]
  );

  const { data: summary } = useLandPlotSummary();
  const { data: geoJson } = useLandPlotsGeoJson(filterParams);
  const { data: listResponse, isLoading: isLoadingList } =
    useLandPlots(filterParams);
  const { data: selectedPlot, isLoading: isLoadingSelectedPlot } =
    useLandPlot(selectedPlotId);

  const { data: neighborhoodsData } = useQuery({
    queryKey: ['neighborhoods-select'],
    queryFn: () =>
      neighborhoodsService.getNeighborhoods({
        limit: 200,
        offset: 0,
        orderBy: 'neighborhoodName',
        order: 'asc'
      })
  });

  const createMutation = useCreateLandPlot();
  const updateMutation = useUpdateLandPlot();
  const deleteMutation = useDeleteLandPlot();

  // Focus plot loaded via URL ?plotId=...
  useEffect(() => {
    if (initialPlotIdFromUrl && selectedPlot?.plotId === initialPlotIdFromUrl) {
      requestFocusPlot(selectedPlot);
    }
  }, [initialPlotIdFromUrl, selectedPlot, requestFocusPlot]);

  const resetDrawState = useCallback(() => {
    setDrawMode('idle');
    setEditingPlotId(null);
    setEditingGeometry(null);
    setDraftGeometry(null);
    setDraftMetrics(null);
  }, []);

  const handleSelectPlot = useCallback((plotId: string) => {
    setSelectedPlotId(plotId);
    setDrawerMode('view');
  }, []);

  const handleStartDrawNew = useCallback(() => {
    setDrawerMode('closed');
    setSelectedPlotId(null);
    setEditingPlotId(null);
    setEditingGeometry(null);
    setDraftGeometry(null);
    setDraftMetrics(null);
    setViewTab('map');
    setDrawMode('create');
    toast.info('Modo dibujo activo', {
      description:
        'Haz clic en cada esquina del terreno y cierra haciendo clic en el punto inicial.'
    });
  }, []);

  const handleStartCreateWithoutPolygon = useCallback(() => {
    resetDrawState();
    setSelectedPlotId(null);
    setDrawerMode('create');
  }, [resetDrawState]);

  const handleStartEditPolygon = useCallback((plot: LandPlot) => {
    setDrawerMode('closed');
    setViewTab('map');
    setSelectedPlotId(plot.plotId);
    setEditingPlotId(plot.plotId);
    setEditingGeometry(plot.geometry);
    setDraftGeometry(null);
    setDraftMetrics(null);
    requestFocusPlot(plot);
    setDrawMode('edit');
    toast.info(
      plot.geometry
        ? `Editando polígono de ${plot.code}`
        : `Trazando polígono para ${plot.code}`,
      {
        description: plot.geometry
          ? 'Arrastra los vértices o puntos medios y pulsa "Guardar polígono".'
          : 'Marca las esquinas del terreno sobre el mapa y pulsa "Guardar polígono".'
      }
    );
  }, [requestFocusPlot]);

  const handleDraftChange = useCallback(
    (geometry: Polygon | null, metrics: LiveGeometryMetrics | null) => {
      setDraftGeometry(geometry);
      setDraftMetrics(metrics);
    },
    []
  );

  const handlePolygonFinished = useCallback(
    (geometry: Polygon, metrics: LiveGeometryMetrics) => {
      setDraftGeometry(geometry);
      setDraftMetrics(metrics);
      if (drawMode === 'create') {
        setDrawerMode('create');
      }
    },
    [drawMode]
  );

  const handleConfirmEditPolygon = useCallback(() => {
    if (!editingPlotId || !draftGeometry) return;
    if (draftMetrics?.hasSelfIntersection) {
      toast.error(
        'El polígono tiene bordes cruzados. Ajusta los vértices antes de guardar.'
      );
      return;
    }

    updateMutation.mutate(
      { id: editingPlotId, payload: { geometry: draftGeometry } },
      {
        onSuccess: (res) => {
          resetDrawState();
          setSelectedPlotId(res.plot.plotId);
          requestFocusPlot(res.plot);
          setDrawerMode('view');
        }
      }
    );
  }, [
    editingPlotId,
    draftGeometry,
    draftMetrics,
    updateMutation,
    resetDrawState,
    requestFocusPlot
  ]);

  const handleCreatePlot = useCallback(
    (payload: CreateLandPlotPayload) => {
      createMutation.mutate(payload, {
        onSuccess: (res) => {
          resetDrawState();
          setSelectedPlotId(res.plot.plotId);
          if (res.plot.geometry) {
            requestFocusPlot(res.plot);
          }
          setDrawerMode('view');
        }
      });
    },
    [createMutation, resetDrawState, requestFocusPlot]
  );

  const handleUpdatePlot = useCallback(
    (payload: UpdateLandPlotPayload) => {
      if (!selectedPlotId) return;
      updateMutation.mutate(
        { id: selectedPlotId, payload },
        {
          onSuccess: (res) => {
            setSelectedPlotId(res.plot.plotId);
            setDrawerMode('view');
          }
        }
      );
    },
    [selectedPlotId, updateMutation]
  );

  const handleDeletePlot = useCallback(
    (plotId: string) => {
      deleteMutation.mutate(plotId, {
        onSuccess: () => {
          setDrawerMode('closed');
          setSelectedPlotId(null);
          resetDrawState();
        }
      });
    },
    [deleteMutation, resetDrawState]
  );

  const handleCloseDrawer = useCallback(() => {
    setDrawerMode('closed');
    if (drawMode === 'create') {
      resetDrawState();
    }
  }, [drawMode, resetDrawState]);

  const handleSaveNeighborhoodGeometry = useCallback(
    async (
      neighborhoodId: string,
      geometry: NeighborhoodGeometry | null,
      color?: string | null
    ) => {
      try {
        await neighborhoodsService.updateNeighborhood(neighborhoodId, {
          geometry,
          ...(color !== undefined ? { color } : {})
        });
        await queryClient.invalidateQueries({ queryKey: ['neighborhoods-select'] });
        await queryClient.invalidateQueries({ queryKey: ['neighborhoods'] });
        toast.success(
          geometry
            ? geometry.type === 'Point'
              ? 'Ubicación del barrio guardada'
              : 'Límite del barrio guardado'
            : 'Ubicación del barrio eliminada'
        );
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message ||
            'No se pudo actualizar la ubicación del barrio'
        );
      }
    },
    [queryClient]
  );

  const handleExportGeoJson = useCallback(() => {
    if (!geoJson || geoJson.features.length === 0) {
      toast.info('No hay terrenos con polígono para exportar con los filtros actuales.');
      return;
    }
    const blob = new Blob([JSON.stringify(geoJson, null, 2)], {
      type: 'application/geo+json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `terrenos-comuna-${new Date().toISOString().slice(0, 10)}.geojson`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(`GeoJSON exportado (${geoJson.features.length} terrenos)`);
  }, [geoJson]);

  const plots = listResponse?.data ?? [];
  const neighborhoods = neighborhoodsData?.neighborhoods ?? [];

  return (
    <PageContainer scrollable>
      <div className='space-y-4'>
        {/* Header */}
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <Heading
            title='Terrenos y Mapa Catastral'
            description='Visualiza, dibuja y administra los lotes de la comuna sobre vista satelital.'
          />
          <div className='grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center'>
            {canCreate && (
              <>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={handleStartCreateWithoutPolygon}
                  className='h-9 justify-center gap-1.5 sm:h-8'
                >
                  <Plus className='h-4 w-4' />
                  Nueva ficha
                </Button>
                <Button
                  size='sm'
                  onClick={handleStartDrawNew}
                  className='h-9 justify-center gap-1.5 sm:h-8'
                >
                  <PenTool className='h-4 w-4' />
                  Dibujar en mapa
                </Button>
              </>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className='grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4'>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 p-3.5 pb-1 sm:p-6 sm:pb-1.5'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                Total terrenos
              </CardTitle>
              <LandPlotIcon className='h-4 w-4 shrink-0 text-muted-foreground' />
            </CardHeader>
            <CardContent className='p-3.5 pt-0 sm:p-6 sm:pt-0'>
              <div className='text-xl font-bold sm:text-2xl'>
                {summary?.totalPlots ?? 0}
              </div>
              <p className='text-[11px] text-muted-foreground sm:text-xs'>
                {summary?.mappedPlots ?? 0} en mapa ·{' '}
                {summary?.unmappedPlots ?? 0} sin polígono
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 p-3.5 pb-1 sm:p-6 sm:pb-1.5'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                Superficie mapeada
              </CardTitle>
              <MapIcon className='h-4 w-4 shrink-0 text-muted-foreground' />
            </CardHeader>
            <CardContent className='p-3.5 pt-0 sm:p-6 sm:pt-0'>
              <div className='text-xl font-bold sm:text-2xl'>
                {(summary?.totalAreaHectares ?? 0).toLocaleString('es-EC', {
                  maximumFractionDigits: 2
                })}{' '}
                ha
              </div>
              <p className='text-[11px] text-muted-foreground sm:text-xs'>
                {(summary?.totalAreaM2 ?? 0).toLocaleString('es-EC')} m²
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 p-3.5 pb-1 sm:p-6 sm:pb-1.5'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                Ocupados / Asignados
              </CardTitle>
              <Compass className='h-4 w-4 shrink-0 text-emerald-500' />
            </CardHeader>
            <CardContent className='p-3.5 pt-0 sm:p-6 sm:pt-0'>
              <div className='text-xl font-bold sm:text-2xl'>
                {summary?.byStatus?.OCCUPIED ?? 0}
              </div>
              <p className='text-[11px] text-muted-foreground sm:text-xs'>
                En disputa: {summary?.byStatus?.IN_DISPUTE ?? 0} · Reservados:{' '}
                {summary?.byStatus?.RESERVED ?? 0}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 p-3.5 pb-1 sm:p-6 sm:pb-1.5'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                Comunales y Libres
              </CardTitle>
              <Trees className='h-4 w-4 shrink-0 text-blue-500' />
            </CardHeader>
            <CardContent className='p-3.5 pt-0 sm:p-6 sm:pt-0'>
              <div className='text-xl font-bold sm:text-2xl'>
                {(summary?.byStatus?.COMMUNAL ?? 0) +
                  (summary?.byStatus?.VACANT ?? 0)}
              </div>
              <p className='text-[11px] text-muted-foreground sm:text-xs'>
                Comunales: {summary?.byStatus?.COMMUNAL ?? 0} · Libres:{' '}
                {summary?.byStatus?.VACANT ?? 0}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filter bar + View toggle */}
        <div className='flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between'>
          <div className='flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'>
            <div className='relative w-full sm:w-64'>
              <Search className='absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground' />
              <Input
                type='search'
                enterKeyHint='search'
                placeholder='Buscar código, lote o comunero...'
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className='h-9 pl-8'
              />
            </div>

            <div className='grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center'>
              <Select
                value={neighborhoodFilter}
                onValueChange={setNeighborhoodFilter}
              >
                <SelectTrigger className='h-9 w-full sm:w-[170px]'>
                  <SelectValue placeholder='Todos los barrios' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>Todos los barrios</SelectItem>
                  {neighborhoods.map((n) => (
                    <SelectItem key={n.neighborhoodId} value={n.neighborhoodId}>
                      {n.neighborhoodName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className='h-9 w-full sm:w-[150px]'>
                  <SelectValue placeholder='Todos los estados' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>Todos los estados</SelectItem>
                  {(Object.keys(LAND_PLOT_STATUS_META) as LandPlotStatus[]).map(
                    (status) => (
                      <SelectItem key={status} value={status}>
                        {LAND_PLOT_STATUS_META[status].label}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>

              <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                <SelectTrigger className='col-span-2 h-9 w-full sm:col-span-1 sm:w-[165px]'>
                  <SelectValue placeholder='Cuotas: Todas' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>Cuotas: Todas</SelectItem>
                  <SelectItem value='UP_TO_DATE'>Cuotas al día</SelectItem>
                  <SelectItem value='PENDING'>Cuotas pendientes</SelectItem>
                  <SelectItem value='NO_OWNER'>Sin comunero</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Tabs
            value={viewTab}
            onValueChange={(val) => setViewTab(val as 'map' | 'list')}
            className='w-full sm:w-auto'
          >
            <TabsList className='grid h-9 w-full grid-cols-2 sm:inline-flex sm:w-auto'>
              <TabsTrigger value='map' className='gap-1.5 text-xs'>
                <MapIcon className='h-3.5 w-3.5' />
                Mapa
              </TabsTrigger>
              <TabsTrigger value='list' className='gap-1.5 text-xs'>
                <List className='h-3.5 w-3.5' />
                Lista ({listResponse?.total ?? 0})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Main content: keep Map mounted across tab switches to avoid extra map loads */}
        <div className={viewTab === 'map' ? 'block' : 'hidden'}>
          <LandPlotsMapDynamic
            geoJson={geoJson}
            selectedPlotId={selectedPlotId}
            focusRequest={focusRequest}
            isVisible={viewTab === 'map'}
            drawMode={drawMode}
            editingPlotId={editingPlotId}
            editingGeometry={editingGeometry}
            canCreate={canCreate}
            canExport={canExport}
            onSelectPlot={handleSelectPlot}
            onStartDrawNew={handleStartDrawNew}
            onCancelDraw={resetDrawState}
            onDraftChange={handleDraftChange}
            onConfirmDraw={handleConfirmEditPolygon}
            onPolygonFinished={handlePolygonFinished}
            onExportGeoJson={handleExportGeoJson}
            draftMetrics={draftMetrics}
            hasDraftGeometry={Boolean(draftGeometry)}
            isSavingGeometry={updateMutation.isPending}
            neighborhoods={neighborhoodsData?.neighborhoods ?? []}
            canManageNeighborhoods={canManageNeighborhoods}
            onSaveNeighborhoodGeometry={handleSaveNeighborhoodGeometry}
          />
        </div>

        {viewTab === 'list' && (
          <>
            {/* Mobile card list (avoids sideways table scrolling on small screens) */}
            <div className='space-y-2.5 md:hidden'>
              {isLoadingList ? (
                <div className='rounded-xl border bg-card py-10 text-center text-sm text-muted-foreground'>
                  Cargando terrenos...
                </div>
              ) : plots.length === 0 ? (
                <div className='rounded-xl border bg-card py-10 text-center text-sm text-muted-foreground'>
                  No hay terrenos registrados con estos filtros.
                </div>
              ) : (
                plots.map((plot) => (
                  <div
                    key={plot.plotId}
                    className='space-y-2.5 rounded-xl border bg-card p-3.5 shadow-sm'
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-semibold'>
                          {plot.code}
                        </p>
                        <p className='truncate text-xs text-muted-foreground'>
                          {plot.name || 'Sin nombre'}
                        </p>
                      </div>
                      <Badge
                        variant='outline'
                        className={`shrink-0 ${LAND_PLOT_STATUS_META[plot.status].badgeClass}`}
                      >
                        {LAND_PLOT_STATUS_META[plot.status].label}
                      </Badge>
                    </div>

                    <div className='grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs'>
                      <div>
                        <span className='text-muted-foreground'>Barrio: </span>
                        <span className='font-medium'>
                          {plot.neighborhood?.neighborhoodName || 'Sin barrio'}
                        </span>
                      </div>
                      <div className='text-right tabular-nums'>
                        <span className='text-muted-foreground'>Área: </span>
                        <span className='font-medium'>
                          {plot.areaM2 !== null
                            ? `${plot.areaM2.toLocaleString('es-EC')} m²`
                            : plot.deedAreaM2 !== null
                              ? `${plot.deedAreaM2.toLocaleString('es-EC')} m² (acta)`
                              : '—'}
                        </span>
                      </div>
                      <div className='truncate'>
                        <span className='text-muted-foreground'>Uso: </span>
                        <span>{LAND_PLOT_USAGE_LABELS[plot.usageType]}</span>
                      </div>
                      <div className='flex justify-end'>
                        {plot.geometry ? (
                          <Badge
                            variant='secondary'
                            className='h-5 bg-emerald-500/15 px-1.5 text-[11px] text-emerald-700 dark:text-emerald-300'
                          >
                            Con polígono
                          </Badge>
                        ) : (
                          <Badge
                            variant='outline'
                            className='h-5 gap-1 px-1.5 text-[11px] text-muted-foreground'
                          >
                            <MapPinOff className='h-3 w-3' />
                            Sin polígono
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className='border-t pt-2 text-xs'>
                      {plot.status === 'COMMUNAL' ? (
                        <span className='text-blue-600 dark:text-blue-400'>
                          Bien comunal
                        </span>
                      ) : plot.ownerName ? (
                        <div className='flex flex-wrap items-center justify-between gap-1'>
                          <span className='font-medium'>{plot.ownerName}</span>
                          {plot.hasPendingFees && (
                            <span className='text-[11px] text-red-500'>
                              {plot.pendingFeesCount} cuota(s) pendiente(s)
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className='text-muted-foreground'>
                          Sin comunero asignado
                        </span>
                      )}
                    </div>

                    <div className='flex items-center gap-2 pt-0.5'>
                      <Button
                        size='sm'
                        variant='secondary'
                        className='h-9 flex-1 text-xs'
                        onClick={() => handleSelectPlot(plot.plotId)}
                      >
                        Ver ficha
                      </Button>
                      {plot.geometry ? (
                        <Button
                          size='sm'
                          variant='outline'
                          className='h-9 flex-1 gap-1.5 text-xs'
                          onClick={() => {
                            setSelectedPlotId(plot.plotId);
                            setViewTab('map');
                            requestFocusPlot(plot);
                          }}
                        >
                          <Compass className='h-3.5 w-3.5' />
                          Ubicar
                        </Button>
                      ) : (
                        canUpdate && (
                          <Button
                            size='sm'
                            variant='outline'
                            className='h-9 flex-1 gap-1.5 text-xs'
                            onClick={() => handleStartEditPolygon(plot)}
                          >
                            <PenTool className='h-3.5 w-3.5' />
                            Trazar
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop table */}
            <div className='hidden rounded-xl border bg-card md:block'>
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre / Barrio</TableHead>
                  <TableHead>Propietario</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Uso</TableHead>
                  <TableHead className='text-right'>Área (m²)</TableHead>
                  <TableHead className='text-center'>Polígono</TableHead>
                  <TableHead className='text-right'>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingList ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className='py-10 text-center text-sm text-muted-foreground'
                    >
                      Cargando terrenos...
                    </TableCell>
                  </TableRow>
                ) : plots.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className='py-10 text-center text-sm text-muted-foreground'
                    >
                      No hay terrenos registrados con estos filtros.
                    </TableCell>
                  </TableRow>
                ) : (
                  plots.map((plot) => (
                    <TableRow key={plot.plotId}>
                      <TableCell className='font-semibold'>
                        {plot.code}
                      </TableCell>
                      <TableCell>
                        <div className='flex flex-col'>
                          <span className='text-sm'>
                            {plot.name || 'Sin nombre'}
                          </span>
                          <span className='text-xs text-muted-foreground'>
                            {plot.neighborhood?.neighborhoodName || 'Sin barrio'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {plot.status === 'COMMUNAL' ? (
                          <span className='text-xs text-blue-600 dark:text-blue-400'>
                            Bien comunal
                          </span>
                        ) : plot.ownerName ? (
                          <div className='flex flex-col'>
                            <span className='text-sm'>{plot.ownerName}</span>
                            {plot.hasPendingFees && (
                              <span className='text-[11px] text-red-500'>
                                {plot.pendingFeesCount} cuota(s) pendiente(s)
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className='text-xs text-muted-foreground'>
                            Sin asignar
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant='outline'
                          className={
                            LAND_PLOT_STATUS_META[plot.status].badgeClass
                          }
                        >
                          {LAND_PLOT_STATUS_META[plot.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell className='text-xs'>
                        {LAND_PLOT_USAGE_LABELS[plot.usageType]}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {plot.areaM2 !== null
                          ? plot.areaM2.toLocaleString('es-EC')
                          : plot.deedAreaM2 !== null
                            ? `${plot.deedAreaM2.toLocaleString('es-EC')} (acta)`
                            : '—'}
                      </TableCell>
                      <TableCell className='text-center'>
                        {plot.geometry ? (
                          <Badge
                            variant='secondary'
                            className='bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          >
                            Sí
                          </Badge>
                        ) : (
                          <Badge
                            variant='outline'
                            className='gap-1 text-muted-foreground'
                          >
                            <MapPinOff className='h-3 w-3' />
                            No
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className='text-right'>
                        <div className='flex justify-end gap-1'>
                          <Button
                            size='sm'
                            variant='ghost'
                            className='h-7 text-xs'
                            onClick={() => handleSelectPlot(plot.plotId)}
                          >
                            Ver
                          </Button>
                          {plot.geometry ? (
                            <Button
                              size='sm'
                              variant='outline'
                              className='h-7 gap-1 text-xs'
                              onClick={() => {
                                setSelectedPlotId(plot.plotId);
                                setViewTab('map');
                                requestFocusPlot(plot);
                              }}
                            >
                              <Compass className='h-3 w-3' />
                              Ubicar
                            </Button>
                          ) : (
                            canUpdate && (
                              <Button
                                size='sm'
                                variant='outline'
                                className='h-7 gap-1 text-xs'
                                onClick={() => handleStartEditPolygon(plot)}
                              >
                                <PenTool className='h-3 w-3' />
                                Trazar
                              </Button>
                            )
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          </>
        )}
      </div>

      {/* Side Drawer */}
      <LandPlotDrawer
        mode={drawerMode}
        plot={selectedPlot ?? null}
        isLoadingPlot={isLoadingSelectedPlot}
        draftGeometry={draftGeometry}
        draftMetrics={draftMetrics}
        canUpdate={canUpdate}
        canDelete={canDelete}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        isDeleting={deleteMutation.isPending}
        onClose={handleCloseDrawer}
        onSwitchToEdit={() => setDrawerMode('edit')}
        onStartEditPolygon={handleStartEditPolygon}
        onFocusOnMap={(plot) => {
          setDrawerMode('closed');
          setViewTab('map');
          requestFocusPlot(plot);
        }}
        onCreate={handleCreatePlot}
        onUpdate={handleUpdatePlot}
        onDelete={handleDeletePlot}
      />
    </PageContainer>
  );
}
