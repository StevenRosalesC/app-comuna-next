'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider, Map as GoogleMap, useMap } from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Check,
  Compass,
  Download,
  Layers,
  LocateFixed,
  Palette,
  PenTool,
  Tag,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  getNeighborhoodDisplayColor,
  LAND_PLOT_PAYMENT_META,
  LAND_PLOT_STATUS_META,
  LandPlot,
  LandPlotFeature,
  LandPlotFeatureProperties,
  LandPlotStatus
} from '@/interfaces/land-plots';
import { GoogleTerraDrawController } from './google-terra-draw-controller';
import type { LandPlotsMapProps } from './land-plots-map';
import { DEFAULT_MAP_CENTER, MapColorTheme } from './map-style';

type GoogleBaseMapType = 'hybrid' | 'satellite' | 'roadmap';

function getFeatureColor(
  props: LandPlotFeatureProperties,
  theme: MapColorTheme
): string {
  if (theme === 'status') {
    return LAND_PLOT_STATUS_META[props.status]?.color ?? '#10b981';
  }
  if (theme === 'neighborhood') {
    return getNeighborhoodDisplayColor(
      props.neighborhoodId,
      props.neighborhoodColor
    );
  }
  if (props.status === 'COMMUNAL') {
    return LAND_PLOT_STATUS_META.COMMUNAL.color;
  }
  return LAND_PLOT_PAYMENT_META[props.paymentStatus]?.color ?? '#94a3b8';
}

interface GoogleMapInnerProps extends LandPlotsMapProps {
  googleMapType: GoogleBaseMapType;
  colorTheme: MapColorTheme;
  showAllLabels: boolean;
  hoveredFeature: LandPlotFeatureProperties | null;
  onHoverFeature: (feature: LandPlotFeatureProperties | null) => void;
  resetSignal: number;
  geolocateSignal: number;
}

function GoogleMapInner({
  geoJson,
  selectedPlotId,
  focusRequest,
  isVisible = true,
  drawMode,
  editingPlotId,
  editingGeometry,
  onSelectPlot,
  onDraftChange,
  onPolygonFinished,
  googleMapType,
  colorTheme,
  showAllLabels,
  hoveredFeature,
  onHoverFeature,
  resetSignal,
  geolocateSignal
}: GoogleMapInnerProps) {
  const map = useMap();
  const dataLayerRef = useRef<google.maps.Data | null>(null);
  const labelMarkersRef = useRef<google.maps.Marker[]>([]);
  const [zoom, setZoom] = useState<number>(DEFAULT_MAP_CENTER.zoom);

  const visibleFeatures = useMemo<LandPlotFeature[]>(() => {
    return (geoJson?.features ?? []).filter(
      (f) => !(drawMode === 'edit' && f.properties.plotId === editingPlotId)
    );
  }, [geoJson, drawMode, editingPlotId]);

  // Enforce top-down orthogonal view (tilt=0, heading=0) and track zoom
  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(googleMapType);
    map.setTilt(0);
    map.setHeading(0);

    const zoomListener = map.addListener('zoom_changed', () => {
      const nextZoom = map.getZoom();
      if (typeof nextZoom === 'number') setZoom(nextZoom);
      if (map.getTilt() !== 0) map.setTilt(0);
    });

    return () => {
      google.maps.event.removeListener(zoomListener);
    };
  }, [map, googleMapType]);

  // Create dedicated Google Data layer isolated from TerraDraw
  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps) return;

    const dataLayer = new google.maps.Data({ map });
    dataLayerRef.current = dataLayer;

    const clickListener = dataLayer.addListener(
      'click',
      (event: google.maps.Data.MouseEvent) => {
        const plotId = event.feature.getProperty('plotId');
        if (typeof plotId === 'string') {
          onSelectPlot(plotId);
        }
      }
    );

    const overListener = dataLayer.addListener(
      'mouseover',
      (event: google.maps.Data.MouseEvent) => {
        const raw = event.feature.getProperty('__meta') as
          | LandPlotFeatureProperties
          | undefined;
        if (raw) onHoverFeature(raw);
      }
    );

    const outListener = dataLayer.addListener('mouseout', () => {
      onHoverFeature(null);
    });

    return () => {
      google.maps.event.removeListener(clickListener);
      google.maps.event.removeListener(overListener);
      google.maps.event.removeListener(outListener);
      dataLayer.setMap(null);
      dataLayerRef.current = null;
    };
  }, [map, onSelectPlot, onHoverFeature]);

  // Sync GeoJSON features into the Data layer
  useEffect(() => {
    const dataLayer = dataLayerRef.current;
    if (!dataLayer) return;

    dataLayer.forEach((f) => dataLayer.remove(f));

    if (visibleFeatures.length === 0) return;

    const fc = {
      type: 'FeatureCollection',
      features: visibleFeatures.map((f) => ({
        ...f,
        properties: {
          ...f.properties,
          __meta: f.properties,
          displayColor: getFeatureColor(f.properties, colorTheme)
        }
      }))
    };

    try {
      dataLayer.addGeoJson(fc);
    } catch {
      // Ignore malformed geometry
    }
  }, [visibleFeatures, colorTheme]);

  // Update Data layer styling and interactivity without re-adding features
  useEffect(() => {
    const dataLayer = dataLayerRef.current;
    if (!dataLayer) return;

    const isIdle = drawMode === 'idle';
    dataLayer.setStyle((feature) => {
      const plotId = feature.getProperty('plotId') as string;
      const color = (feature.getProperty('displayColor') as string) || '#10b981';
      const isSelected = plotId === selectedPlotId;
      const isHovered = plotId === hoveredFeature?.plotId;

      return {
        fillColor: color,
        fillOpacity: isSelected ? 0.55 : isHovered ? 0.45 : 0.32,
        strokeColor: isSelected ? '#ffffff' : color,
        strokeWeight: isSelected ? 3 : 2,
        strokeOpacity: 0.95,
        clickable: isIdle,
        cursor: isIdle ? 'pointer' : 'crosshair',
        zIndex: isSelected ? 3 : isHovered ? 2 : 1
      };
    });
  }, [drawMode, selectedPlotId, hoveredFeature]);

  // Render plot code labels at centroids using lightweight non-clickable Markers (no Cloud Map ID required)
  useEffect(() => {
    labelMarkersRef.current.forEach((m) => m.setMap(null));
    labelMarkersRef.current = [];

    if (!map || typeof google === 'undefined' || !google.maps) return;

    const featuresForLabels = showAllLabels
      ? zoom >= 16 && visibleFeatures.length <= 250
        ? visibleFeatures
        : []
      : visibleFeatures.filter(
          (f) =>
            f.properties.plotId === hoveredFeature?.plotId ||
            f.properties.plotId === selectedPlotId
        );

    if (featuresForLabels.length === 0) return;

    const markers: google.maps.Marker[] = [];

    for (const feature of featuresForLabels) {
      const { plotId, code, centroidLat, centroidLng } = feature.properties;
      if (centroidLat === null || centroidLng === null) continue;
      const isSelected = plotId === selectedPlotId;

      const marker = new google.maps.Marker({
        map,
        position: { lat: centroidLat, lng: centroidLng },
        clickable: false,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 0
        },
        label: {
          text: code,
          color: '#ffffff',
          fontSize: '11px',
          fontWeight: '700',
          className: isSelected
            ? 'rounded bg-emerald-600 px-1.5 py-0.5 shadow ring-2 ring-white'
            : 'rounded bg-black/70 px-1.5 py-0.5 shadow'
        }
      });
      markers.push(marker);
    }

    labelMarkersRef.current = markers;

    return () => {
      markers.forEach((m) => m.setMap(null));
    };
  }, [
    map,
    visibleFeatures,
    zoom,
    selectedPlotId,
    showAllLabels,
    hoveredFeature?.plotId
  ]);

  // Fit bounds / pan to focused plot after ensuring container is visible
  useEffect(() => {
    if (!map || !isVisible || !focusRequest || typeof google === 'undefined') {
      return;
    }

    const focusPlot = focusRequest.plot;
    let idleListener: google.maps.MapsEventListener | null = null;

    const rafId = requestAnimationFrame(() => {
      google.maps.event.trigger(map, 'resize');

      if (
        focusPlot.bboxMinLng !== null &&
        focusPlot.bboxMinLat !== null &&
        focusPlot.bboxMaxLng !== null &&
        focusPlot.bboxMaxLat !== null
      ) {
        const bounds = new google.maps.LatLngBounds(
          { lat: focusPlot.bboxMinLat, lng: focusPlot.bboxMinLng },
          { lat: focusPlot.bboxMaxLat, lng: focusPlot.bboxMaxLng }
        );
        map.fitBounds(bounds, 90);
        idleListener = google.maps.event.addListenerOnce(map, 'idle', () => {
          if ((map.getZoom() ?? 0) > 20) map.setZoom(20);
          map.setTilt(0);
        });
      } else if (
        focusPlot.centroidLng !== null &&
        focusPlot.centroidLat !== null
      ) {
        map.panTo({ lat: focusPlot.centroidLat, lng: focusPlot.centroidLng });
        map.setZoom(19);
        map.setTilt(0);
      }
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (idleListener) google.maps.event.removeListener(idleListener);
    };
  }, [map, focusRequest, isVisible]);

  // Reset center trigger
  useEffect(() => {
    if (!map || resetSignal === 0 || typeof google === 'undefined') return;

    if (visibleFeatures.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      let hasPoints = false;
      for (const f of visibleFeatures) {
        const { centroidLat, centroidLng } = f.properties;
        if (centroidLat !== null && centroidLng !== null) {
          bounds.extend({ lat: centroidLat, lng: centroidLng });
          hasPoints = true;
        }
      }
      if (hasPoints) {
        map.fitBounds(bounds, 80);
        google.maps.event.addListenerOnce(map, 'idle', () => {
          if ((map.getZoom() ?? 0) > 19) map.setZoom(19);
          map.setTilt(0);
        });
        return;
      }
    }

    map.panTo({
      lat: DEFAULT_MAP_CENTER.latitude,
      lng: DEFAULT_MAP_CENTER.longitude
    });
    map.setZoom(DEFAULT_MAP_CENTER.zoom);
    map.setTilt(0);
  }, [map, resetSignal, visibleFeatures]);

  // Browser GPS geolocate trigger
  useEffect(() => {
    if (!map || geolocateSignal === 0) return;
    if (!navigator.geolocation) {
      toast.error('Tu navegador no soporta geolocalización.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        map.panTo({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        });
        map.setZoom(19);
        map.setTilt(0);
      },
      () => {
        toast.error('No se pudo obtener tu ubicación actual.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [map, geolocateSignal]);

  return (
    <GoogleTerraDrawController
      mode={drawMode}
      initialGeometry={editingGeometry}
      onDraftChange={onDraftChange}
      onPolygonFinished={onPolygonFinished}
    />
  );
}

export function GoogleLandPlotsMap(props: LandPlotsMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || '';
  const [googleMapType, setGoogleMapType] =
    useState<GoogleBaseMapType>('hybrid');
  const [colorTheme, setColorTheme] = useState<MapColorTheme>('status');
  const [showAllLabels, setShowAllLabels] = useState(true);
  const [hoveredFeature, setHoveredFeature] =
    useState<LandPlotFeatureProperties | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [geolocateSignal, setGeolocateSignal] = useState(0);

  const handleHoverFeature = useCallback(
    (feature: LandPlotFeatureProperties | null) => {
      if (props.drawMode !== 'idle') {
        setHoveredFeature(null);
        return;
      }
      setHoveredFeature(feature);
    },
    [props.drawMode]
  );

  return (
    <div className='relative h-[65dvh] min-h-[400px] w-full overflow-hidden rounded-xl border bg-muted sm:h-[calc(100dvh-19rem)] sm:min-h-[520px]'>
      <APIProvider apiKey={apiKey}>
        <GoogleMap
          defaultCenter={{
            lat: DEFAULT_MAP_CENTER.latitude,
            lng: DEFAULT_MAP_CENTER.longitude
          }}
          defaultZoom={DEFAULT_MAP_CENTER.zoom}
          mapTypeId={googleMapType}
          tilt={0}
          heading={0}
          maxZoom={21}
          minZoom={10}
          gestureHandling='greedy'
          disableDefaultUI
          zoomControl
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl={false}
          style={{ width: '100%', height: '100%' }}
        >
          <GoogleMapInner
            {...props}
            googleMapType={googleMapType}
            colorTheme={colorTheme}
            showAllLabels={showAllLabels}
            hoveredFeature={hoveredFeature}
            onHoverFeature={handleHoverFeature}
            resetSignal={resetSignal}
            geolocateSignal={geolocateSignal}
          />
        </GoogleMap>
      </APIProvider>

      {/* Responsive top overlay bar */}
      <div className='pointer-events-none absolute inset-x-2 top-2 z-10 flex flex-wrap items-start justify-between gap-1.5 sm:inset-x-3 sm:top-3 sm:gap-2'>
        <div className='pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2'>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant='secondary'
                size='sm'
                className='h-8 gap-1.5 bg-background/90 px-2.5 text-xs shadow-md backdrop-blur active:scale-[0.98]'
              >
                <Layers className='h-3.5 w-3.5 shrink-0' />
                <span>
                  {googleMapType === 'hybrid'
                    ? 'Híbrido'
                    : googleMapType === 'satellite'
                      ? 'Satélite'
                      : 'Mapa'}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start'>
              <DropdownMenuLabel>Mapa base (Google HD)</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={googleMapType}
                onValueChange={(v) => setGoogleMapType(v as GoogleBaseMapType)}
              >
                <DropdownMenuRadioItem value='hybrid'>
                  Híbrido (Satélite + referencias)
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value='satellite'>
                  Satélite puro
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value='roadmap'>
                  Calles / Mapa
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant='secondary'
                size='sm'
                className='h-8 gap-1.5 bg-background/90 px-2.5 text-xs shadow-md backdrop-blur active:scale-[0.98]'
              >
                <Palette className='h-3.5 w-3.5 shrink-0' />
                <span className='hidden sm:inline'>Color:</span>
                <span>
                  {colorTheme === 'status'
                    ? 'Estado'
                    : colorTheme === 'neighborhood'
                      ? 'Barrio'
                      : 'Cuotas'}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start'>
              <DropdownMenuLabel>Colorear terrenos por</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={colorTheme}
                onValueChange={(v) => setColorTheme(v as MapColorTheme)}
              >
                <DropdownMenuRadioItem value='status'>
                  Estado del terreno
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value='neighborhood'>
                  Barrio / Sector
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value='payment'>
                  Estado de cuotas del comunero
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <label
            htmlFor='google-labels-switch'
            className='inline-flex h-8 cursor-pointer select-none items-center gap-1.5 rounded-md bg-background/90 px-2 text-xs font-medium shadow-md backdrop-blur'
            title={
              showAllLabels
                ? 'Etiquetas visibles: desactiva para verlas solo al pasar el cursor'
                : 'Solo al pasar el cursor o seleccionar'
            }
          >
            <Tag className='h-3.5 w-3.5 text-muted-foreground' />
            <span className='hidden md:inline'>
              {showAllLabels ? 'Etiquetas' : 'Solo hover'}
            </span>
            <Switch
              id='google-labels-switch'
              checked={showAllLabels}
              onCheckedChange={setShowAllLabels}
              aria-label='Mostrar todas las etiquetas en el mapa'
              className='scale-75'
            />
          </label>

          <Button
            variant='secondary'
            size='sm'
            onClick={() => setResetSignal((n) => n + 1)}
            className='h-8 gap-1.5 bg-background/90 px-2.5 text-xs shadow-md backdrop-blur active:scale-[0.98]'
            title='Centrar mapa en los terrenos'
          >
            <Compass className='h-3.5 w-3.5' />
            <span className='hidden lg:inline'>Centrar</span>
          </Button>

          <Button
            variant='secondary'
            size='sm'
            onClick={() => setGeolocateSignal((n) => n + 1)}
            className='h-8 gap-1.5 bg-background/90 px-2.5 text-xs shadow-md backdrop-blur active:scale-[0.98]'
            title='Ir a mi ubicación actual (GPS)'
          >
            <LocateFixed className='h-3.5 w-3.5' />
          </Button>
        </div>

        <div className='pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2'>
          {props.drawMode === 'idle' ? (
            <>
              {props.canExport && (
                <Button
                  variant='secondary'
                  size='sm'
                  onClick={props.onExportGeoJson}
                  className='h-8 gap-1.5 bg-background/90 px-2.5 text-xs shadow-md backdrop-blur active:scale-[0.98]'
                >
                  <Download className='h-3.5 w-3.5' />
                  <span className='hidden sm:inline'>GeoJSON</span>
                </Button>
              )}
              {props.canCreate && (
                <Button
                  size='sm'
                  onClick={props.onStartDrawNew}
                  className='h-8 gap-1.5 px-2.5 text-xs shadow-md active:scale-[0.98]'
                >
                  <PenTool className='h-3.5 w-3.5' />
                  <span className='sm:hidden'>Dibujar</span>
                  <span className='hidden sm:inline'>Dibujar terreno</span>
                </Button>
              )}
            </>
          ) : (
            <div className='flex max-w-full flex-wrap items-center gap-2 rounded-lg border bg-background/95 px-2.5 py-1.5 shadow-lg backdrop-blur sm:px-3'>
              <div className='flex flex-col text-xs'>
                <span className='font-semibold'>
                  {props.drawMode === 'create'
                    ? 'Trazando nuevo terreno'
                    : 'Editando polígono'}
                </span>
                {props.draftMetrics ? (
                  <span className='text-muted-foreground'>
                    {props.draftMetrics.areaM2.toLocaleString('es-EC')} m² ·{' '}
                    {props.draftMetrics.perimeterM.toLocaleString('es-EC')} m
                  </span>
                ) : (
                  <span className='text-muted-foreground'>
                    Toca cada esquina y cierra en el punto inicial
                  </span>
                )}
              </div>

              {props.draftMetrics?.hasSelfIntersection && (
                <span className='inline-flex items-center gap-1 rounded bg-destructive/15 px-2 py-0.5 text-xs font-medium text-destructive'>
                  <AlertTriangle className='h-3 w-3' />
                  Bordes cruzados
                </span>
              )}

              {props.drawMode === 'edit' && (
                <Button
                  size='sm'
                  className='h-7 gap-1 text-xs'
                  disabled={
                    !props.hasDraftGeometry ||
                    Boolean(props.draftMetrics?.hasSelfIntersection) ||
                    props.isSavingGeometry
                  }
                  onClick={props.onConfirmDraw}
                >
                  <Check className='h-3.5 w-3.5' />
                  {props.isSavingGeometry ? 'Guardando...' : 'Guardar'}
                </Button>
              )}

              <Button
                size='sm'
                variant='ghost'
                className='h-7 gap-1 text-xs'
                onClick={props.onCancelDraw}
              >
                <X className='h-3.5 w-3.5' />
                Cancelar
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Hover card (desktop/mouse pointers only) */}
      {hoveredFeature && props.drawMode === 'idle' && (
        <div className='pointer-events-none absolute left-3 top-14 z-10 hidden max-w-xs rounded-lg border bg-background/95 p-2.5 text-xs shadow-lg backdrop-blur [@media(hover:hover)_and_(pointer:fine)]:block'>
          <div className='flex items-center justify-between gap-3'>
            <span className='font-bold'>{hoveredFeature.code}</span>
            <span
              className='inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-white'
              style={{
                backgroundColor:
                  LAND_PLOT_STATUS_META[hoveredFeature.status]?.color ?? '#10b981'
              }}
            >
              {LAND_PLOT_STATUS_META[hoveredFeature.status]?.label ??
                hoveredFeature.status}
            </span>
          </div>
          {hoveredFeature.name && (
            <p className='mt-0.5 truncate text-muted-foreground'>
              {hoveredFeature.name}
            </p>
          )}
          <div className='mt-1.5 space-y-0.5 text-[11px] text-muted-foreground'>
            <div>
              <span className='font-medium text-foreground'>Propietario:</span>{' '}
              {hoveredFeature.ownerName ||
                (hoveredFeature.status === 'COMMUNAL'
                  ? 'Bien comunal'
                  : 'Sin asignar')}
            </div>
            {hoveredFeature.neighborhoodName && (
              <div>
                <span className='font-medium text-foreground'>Barrio:</span>{' '}
                {hoveredFeature.neighborhoodName}
              </div>
            )}
            {hoveredFeature.areaM2 !== null && (
              <div>
                <span className='font-medium text-foreground'>Área:</span>{' '}
                {hoveredFeature.areaM2.toLocaleString('es-EC')} m²
              </div>
            )}
          </div>
        </div>
      )}

      {/* Legend (scrollable on mobile) */}
      <div className='absolute bottom-8 left-2 z-10 max-w-[calc(100%-4.5rem)] overflow-x-auto rounded-lg border bg-background/90 px-2.5 py-1 text-[11px] shadow-md backdrop-blur sm:left-3 sm:max-w-none sm:py-1.5'>
        {colorTheme === 'status' && (
          <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
            {(Object.keys(LAND_PLOT_STATUS_META) as LandPlotStatus[]).map(
              (status) => (
                <div key={status} className='flex items-center gap-1.5'>
                  <span
                    className='h-2.5 w-2.5 rounded-sm'
                    style={{ backgroundColor: LAND_PLOT_STATUS_META[status].color }}
                  />
                  <span>{LAND_PLOT_STATUS_META[status].label}</span>
                </div>
              )
            )}
          </div>
        )}
        {colorTheme === 'payment' && (
          <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
            <div className='flex items-center gap-1.5'>
              <span className='h-2.5 w-2.5 rounded-sm bg-emerald-500' />
              <span>Al día</span>
            </div>
            <div className='flex items-center gap-1.5'>
              <span className='h-2.5 w-2.5 rounded-sm bg-red-500' />
              <span>Cuotas pendientes</span>
            </div>
            <div className='flex items-center gap-1.5'>
              <span className='h-2.5 w-2.5 rounded-sm bg-blue-500' />
              <span>Comunal</span>
            </div>
            <div className='flex items-center gap-1.5'>
              <span className='h-2.5 w-2.5 rounded-sm bg-slate-400' />
              <span>Libre / Sin comunero</span>
            </div>
          </div>
        )}
        {colorTheme === 'neighborhood' && (
          <span className='text-muted-foreground'>
            Coloreado automáticamente por barrio asignado
          </span>
        )}
      </div>
    </div>
  );
}
