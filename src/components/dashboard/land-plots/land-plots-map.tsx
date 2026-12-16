'use client';

import 'maplibre-gl/dist/maplibre-gl.css';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Polygon } from 'geojson';
import maplibregl from 'maplibre-gl';
import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import { Protocol as PMTilesProtocol } from 'pmtiles';
import Map, {
  GeolocateControl,
  Layer,
  MapLayerMouseEvent,
  MapRef,
  Marker,
  NavigationControl,
  ScaleControl,
  Source
} from 'react-map-gl/maplibre';
import {
  AlertTriangle,
  Check,
  Compass,
  Download,
  Layers,
  MapPin,
  Palette,
  PenTool,
  SlidersHorizontal,
  Trash2,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Neighborhood, NeighborhoodGeometry } from '@/services/neighborhoods';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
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
  LandPlotFeatureCollection,
  LandPlotFeatureProperties,
  LandPlotGeometry,
  LandPlotStatus
} from '@/interfaces/land-plots';
import {
  BASE_LAYER_IDS,
  BaseMapMode,
  createBaseMapStyle,
  DEFAULT_MAP_CENTER,
  getDefaultBaseMapMode,
  HAS_MAPTILER_KEY,
  loadMapTilerHybridStyle,
  MapColorTheme,
  MAPTILER_API_KEY
} from './map-style';
import {
  DrawControllerMode,
  LiveGeometryMetrics,
  TerraDrawController
} from './terra-draw-controller';

let pmtilesProtocolRegistered = false;

function ensurePMTilesProtocol(): void {
  if (pmtilesProtocolRegistered || typeof window === 'undefined') {
    return;
  }
  const protocol = new PMTilesProtocol();
  maplibregl.addProtocol('pmtiles', protocol.tile);
  pmtilesProtocolRegistered = true;
}

ensurePMTilesProtocol();

export interface FocusPlotRequest {
  plot: LandPlot;
  seq: number;
}

export interface LandPlotsMapProps {
  geoJson?: LandPlotFeatureCollection;
  selectedPlotId: string | null;
  focusRequest: FocusPlotRequest | null;
  isVisible?: boolean;
  drawMode: DrawControllerMode;
  editingPlotId: string | null;
  editingGeometry: LandPlotGeometry | null;
  canCreate: boolean;
  canExport: boolean;
  onSelectPlot: (plotId: string) => void;
  onStartDrawNew: () => void;
  onCancelDraw: () => void;
  onDraftChange: (
    geometry: Polygon | null,
    metrics: LiveGeometryMetrics | null
  ) => void;
  onConfirmDraw: () => void;
  onPolygonFinished: (geometry: Polygon, metrics: LiveGeometryMetrics) => void;
  onExportGeoJson: () => void;
  draftMetrics: LiveGeometryMetrics | null;
  hasDraftGeometry: boolean;
  isSavingGeometry?: boolean;
  neighborhoods?: Neighborhood[];
  canManageNeighborhoods?: boolean;
  onSaveNeighborhoodGeometry?: (
    neighborhoodId: string,
    geometry: NeighborhoodGeometry | null,
    color?: string | null
  ) => Promise<void>;
}

const NEIGHBORHOOD_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899'
];

function getNeighborhoodCenter(
  geometry?: NeighborhoodGeometry | null
): [number, number] | null {
  if (!geometry) return null;
  if (geometry.type === 'Point') {
    return geometry.coordinates;
  }
  if (geometry.type === 'Polygon' && geometry.coordinates?.[0]?.length) {
    const ring = geometry.coordinates[0];
    const count = ring.length > 1 ? ring.length - 1 : ring.length;
    if (count === 0) return null;
    let sumLng = 0;
    let sumLat = 0;
    for (let i = 0; i < count; i++) {
      sumLng += ring[i][0];
      sumLat += ring[i][1];
    }
    return [sumLng / count, sumLat / count];
  }
  return null;
}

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
  // payment theme: distinguish communal plots cleanly from vacant/no-owner plots
  if (props.status === 'COMMUNAL') {
    return LAND_PLOT_STATUS_META.COMMUNAL.color;
  }
  return LAND_PLOT_PAYMENT_META[props.paymentStatus]?.color ?? '#94a3b8';
}

export function LandPlotsMap({
  geoJson,
  selectedPlotId,
  focusRequest,
  isVisible = true,
  drawMode,
  editingPlotId,
  editingGeometry,
  canCreate,
  canExport,
  onSelectPlot,
  onStartDrawNew,
  onCancelDraw,
  onDraftChange,
  onConfirmDraw,
  onPolygonFinished,
  onExportGeoJson,
  draftMetrics,
  hasDraftGeometry,
  isSavingGeometry = false,
  neighborhoods = [],
  canManageNeighborhoods = false,
  onSaveNeighborhoodGeometry
}: LandPlotsMapProps) {
  const mapRef = useRef<MapRef | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [baseMap, setBaseMap] = useState<BaseMapMode>(() =>
    getDefaultBaseMapMode()
  );
  const [colorTheme, setColorTheme] = useState<MapColorTheme>('status');
  const [showAllLabels, setShowAllLabels] = useState(true);
  const [showNeighborhoodBoundaries, setShowNeighborhoodBoundaries] =
    useState(true);
  const [zoom, setZoom] = useState<number>(DEFAULT_MAP_CENTER.zoom);
  const [hoveredFeature, setHoveredFeature] =
    useState<LandPlotFeatureProperties | null>(null);
  const [neighborhoodToolMode, setNeighborhoodToolMode] = useState<
    'off' | 'point' | 'polygon'
  >('off');
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState<string>('');
  const [selectedNeighborhoodColor, setSelectedNeighborhoodColor] =
    useState<string>('#3b82f6');
  const [savingNeighborhood, setSavingNeighborhood] = useState(false);

  useEffect(() => {
    if (neighborhoods.length > 0 && !selectedNeighborhoodId) {
      setSelectedNeighborhoodId(neighborhoods[0].neighborhoodId);
      setSelectedNeighborhoodColor(neighborhoods[0].color || '#3b82f6');
    }
  }, [neighborhoods, selectedNeighborhoodId]);

  const activeNeighborhood = useMemo(
    () =>
      neighborhoods.find((n) => n.neighborhoodId === selectedNeighborhoodId) ||
      null,
    [neighborhoods, selectedNeighborhoodId]
  );

  const [resolvedStyle, setResolvedStyle] = useState<StyleSpecification | null>(
    () => (HAS_MAPTILER_KEY ? null : createBaseMapStyle(getDefaultBaseMapMode()))
  );
  const [usingMapTiler, setUsingMapTiler] = useState(false);

  // Load MapTiler Streets v4 vector style once when NEXT_PUBLIC_MAPTILER_API_KEY is configured
  useEffect(() => {
    if (!HAS_MAPTILER_KEY) return;
    let cancelled = false;

    loadMapTilerHybridStyle(MAPTILER_API_KEY, getDefaultBaseMapMode())
      .then((style) => {
        if (cancelled) return;
        setUsingMapTiler(true);
        setResolvedStyle(style);
      })
      .catch(() => {
        if (cancelled) return;
        setUsingMapTiler(false);
        const fallbackMode: BaseMapMode = 'custom-satellite';
        setBaseMap(fallbackMode);
        setResolvedStyle(createBaseMapStyle(fallbackMode));
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Toggle raster base layer visibility without recreating MapLibre style
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map || !mapLoaded) return;

    const setVisibility = (layerId: string, visible: boolean) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(
          layerId,
          'visibility',
          visible ? 'visible' : 'none'
        );
      }
    };

    setVisibility(
      BASE_LAYER_IDS.customSatellite,
      baseMap === 'custom-satellite'
    );
    setVisibility(BASE_LAYER_IDS.clearSatellite, baseMap === 'clear-satellite');
    setVisibility(
      BASE_LAYER_IDS.satellite,
      baseMap === 'hybrid' || baseMap === 'satellite'
    );
    if (!usingMapTiler) {
      setVisibility(
        BASE_LAYER_IDS.streets,
        baseMap === 'streets' || baseMap === 'custom-satellite'
      );
      setVisibility(
        BASE_LAYER_IDS.labels,
        baseMap === 'hybrid' || baseMap === 'clear-satellite'
      );
    }
  }, [baseMap, mapLoaded, usingMapTiler]);

  // Resize MapLibre canvas whenever the map tab becomes visible again
  useEffect(() => {
    if (!isVisible || !mapLoaded) return;
    const map = mapRef.current?.getMap();
    if (!map) return;
    const rafId = requestAnimationFrame(() => {
      map.resize();
    });
    return () => cancelAnimationFrame(rafId);
  }, [isVisible, mapLoaded]);

  // Fly/fit to focused plot after ensuring the map has its true visible dimensions
  useEffect(() => {
    if (!isVisible || !mapLoaded || !focusRequest) return;
    const map = mapRef.current?.getMap();
    if (!map) return;

    const plot = focusRequest.plot;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        map.resize();

        if (
          plot.bboxMinLng !== null &&
          plot.bboxMinLat !== null &&
          plot.bboxMaxLng !== null &&
          plot.bboxMaxLat !== null
        ) {
          map.fitBounds(
            [
              [plot.bboxMinLng, plot.bboxMinLat],
              [plot.bboxMaxLng, plot.bboxMaxLat]
            ],
            { padding: 90, maxZoom: 19, duration: 700 }
          );
        } else if (plot.centroidLng !== null && plot.centroidLat !== null) {
          map.flyTo({
            center: [plot.centroidLng, plot.centroidLat],
            zoom: 18,
            duration: 700
          });
        }
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [focusRequest, isVisible, mapLoaded]);

  const displayGeoJson = useMemo(() => {
    const features = (geoJson?.features ?? [])
      .filter((f) => !(drawMode === 'edit' && f.properties.plotId === editingPlotId))
      .map((f) => ({
        ...f,
        properties: {
          ...f.properties,
          displayColor: getFeatureColor(f.properties, colorTheme)
        }
      }));

    return {
      type: 'FeatureCollection' as const,
      features
    };
  }, [geoJson, colorTheme, drawMode, editingPlotId]);

  const neighborhoodBoundariesGeoJson = useMemo(() => {
    const features = neighborhoods
      .filter((n) => n.geometry?.type === 'Polygon')
      .map((n) => ({
        type: 'Feature' as const,
        properties: {
          neighborhoodId: n.neighborhoodId,
          name: n.neighborhoodName,
          color: n.color || '#3b82f6'
        },
        geometry: n.geometry as Polygon
      }));

    return {
      type: 'FeatureCollection' as const,
      features
    };
  }, [neighborhoods]);

  const neighborhoodLabels = useMemo(() => {
    return neighborhoods
      .map((n) => {
        const center = getNeighborhoodCenter(n.geometry);
        if (!center) return null;
        return {
          neighborhoodId: n.neighborhoodId,
          name: n.neighborhoodName,
          lng: center[0],
          lat: center[1],
          color: n.color || '#3b82f6'
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [neighborhoods]);

  const handleMapClick = useCallback(
    async (event: MapLayerMouseEvent) => {
      if (neighborhoodToolMode === 'point') {
        if (!selectedNeighborhoodId || !onSaveNeighborhoodGeometry || savingNeighborhood) {
          return;
        }
        setSavingNeighborhood(true);
        try {
          await onSaveNeighborhoodGeometry(
            selectedNeighborhoodId,
            {
              type: 'Point',
              coordinates: [event.lngLat.lng, event.lngLat.lat]
            },
            selectedNeighborhoodColor
          );
        } finally {
          setSavingNeighborhood(false);
        }
        return;
      }

      if (drawMode !== 'idle' || neighborhoodToolMode !== 'off') return;
      const feature = event.features?.[0];
      const plotId = feature?.properties?.plotId;
      if (typeof plotId === 'string') {
        onSelectPlot(plotId);
      }
    },
    [
      drawMode,
      neighborhoodToolMode,
      selectedNeighborhoodId,
      selectedNeighborhoodColor,
      onSaveNeighborhoodGeometry,
      savingNeighborhood,
      onSelectPlot
    ]
  );

  const handleMouseMove = useCallback(
    (event: MapLayerMouseEvent) => {
      if (drawMode !== 'idle' || neighborhoodToolMode !== 'off') {
        if (hoveredFeature) setHoveredFeature(null);
        return;
      }
      const feature = event.features?.[0];
      if (feature?.properties?.plotId) {
        setHoveredFeature(feature.properties as unknown as LandPlotFeatureProperties);
      } else if (hoveredFeature) {
        setHoveredFeature(null);
      }
    },
    [drawMode, neighborhoodToolMode, hoveredFeature]
  );

  const handleResetCenter = useCallback(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;

    if (displayGeoJson.features.length > 0) {
      let minLng = Infinity;
      let minLat = Infinity;
      let maxLng = -Infinity;
      let maxLat = -Infinity;

      for (const f of displayGeoJson.features) {
        const lng = f.properties.centroidLng;
        const lat = f.properties.centroidLat;
        if (typeof lng === 'number' && typeof lat === 'number') {
          minLng = Math.min(minLng, lng);
          maxLng = Math.max(maxLng, lng);
          minLat = Math.min(minLat, lat);
          maxLat = Math.max(maxLat, lat);
        }
      }

      if (Number.isFinite(minLng)) {
        if (Math.abs(maxLng - minLng) < 0.0005 && Math.abs(maxLat - minLat) < 0.0005) {
          map.flyTo({ center: [minLng, minLat], zoom: 18, duration: 600 });
        } else {
          map.fitBounds(
            [
              [minLng, minLat],
              [maxLng, maxLat]
            ],
            { padding: 80, maxZoom: 18, duration: 600 }
          );
        }
        return;
      }
    }

    map.flyTo({
      center: [DEFAULT_MAP_CENTER.longitude, DEFAULT_MAP_CENTER.latitude],
      zoom: DEFAULT_MAP_CENTER.zoom,
      duration: 600
    });
  }, [displayGeoJson.features]);

  const mapInstance: MapLibreMap | null = mapLoaded
    ? mapRef.current?.getMap() ?? null
    : null;

  const labelFeatures = useMemo(() => {
    if (showAllLabels) {
      if (zoom < 16.2 || displayGeoJson.features.length > 250) return [];
      return displayGeoJson.features;
    }
    return displayGeoJson.features.filter(
      (f) =>
        f.properties.plotId === hoveredFeature?.plotId ||
        f.properties.plotId === selectedPlotId
    );
  }, [
    showAllLabels,
    zoom,
    displayGeoJson.features,
    hoveredFeature?.plotId,
    selectedPlotId
  ]);

  return (
    <div className='relative h-[65dvh] min-h-[400px] w-full overflow-hidden rounded-xl border bg-muted sm:h-[calc(100dvh-19rem)] sm:min-h-[520px]'>
      {!resolvedStyle ? (
        <div className='flex h-full w-full items-center justify-center text-sm text-muted-foreground'>
          Cargando estilo vectorial del mapa...
        </div>
      ) : (
        <Map
          ref={mapRef}
          initialViewState={{
            latitude: DEFAULT_MAP_CENTER.latitude,
            longitude: DEFAULT_MAP_CENTER.longitude,
            zoom: DEFAULT_MAP_CENTER.zoom,
            pitch: 0,
            bearing: 0
          }}
          mapStyle={resolvedStyle}
        maxZoom={21}
        minZoom={10}
        maxPitch={0}
        dragRotate={false}
        interactiveLayerIds={
          drawMode === 'idle' && neighborhoodToolMode === 'off'
            ? ['land-plots-fill']
            : []
        }
        cursor={
          drawMode !== 'idle' || neighborhoodToolMode !== 'off'
            ? 'crosshair'
            : hoveredFeature
              ? 'pointer'
              : 'grab'
        }
        onLoad={() => setMapLoaded(true)}
        onMove={(e) => setZoom(e.viewState.zoom)}
        onClick={handleMapClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredFeature(null)}
        style={{ width: '100%', height: '100%' }}
      >
        <Source
          id='neighborhoods-boundaries-source'
          type='geojson'
          data={neighborhoodBoundariesGeoJson}
        >
          <Layer
            id='neighborhoods-fill'
            type='fill'
            layout={{
              visibility: showNeighborhoodBoundaries ? 'visible' : 'none'
            }}
            paint={{
              'fill-color': ['get', 'color'],
              'fill-opacity': 0.08
            }}
          />
          <Layer
            id='neighborhoods-outline'
            type='line'
            layout={{
              visibility: showNeighborhoodBoundaries ? 'visible' : 'none'
            }}
            paint={{
              'line-color': ['get', 'color'],
              'line-width': 2,
              'line-dasharray': [3, 2]
            }}
          />
        </Source>

        <Source id='land-plots-source' type='geojson' data={displayGeoJson}>
          <Layer
            id='land-plots-fill'
            type='fill'
            paint={{
              'fill-color': ['get', 'displayColor'],
              'fill-opacity': [
                'case',
                ['==', ['get', 'plotId'], selectedPlotId ?? ''],
                0.55,
                ['==', ['get', 'plotId'], hoveredFeature?.plotId ?? ''],
                0.45,
                0.32
              ]
            }}
          />
          <Layer
            id='land-plots-outline'
            type='line'
            paint={{
              'line-color': [
                'case',
                ['==', ['get', 'plotId'], selectedPlotId ?? ''],
                '#ffffff',
                ['get', 'displayColor']
              ],
              'line-width': [
                'case',
                ['==', ['get', 'plotId'], selectedPlotId ?? ''],
                3,
                1.8
              ]
            }}
          />
        </Source>

        {showAllLabels &&
          neighborhoodLabels.map((nb) => (
            <Marker
              key={`nb-label-${nb.neighborhoodId}`}
              longitude={nb.lng}
              latitude={nb.lat}
              anchor='center'
            >
              <div className='pointer-events-none select-none whitespace-nowrap text-xs sm:text-sm font-semibold tracking-wide text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.95),0_0_2px_rgba(0,0,0,0.95)]'>
                {nb.name}
              </div>
            </Marker>
          ))}

        {labelFeatures.map((feature) => {
          const { plotId, code, centroidLat, centroidLng } = feature.properties;
          if (centroidLat === null || centroidLng === null) return null;
          const isSelected = plotId === selectedPlotId;
          return (
            <Marker
              key={plotId}
              longitude={centroidLng}
              latitude={centroidLat}
              anchor='center'
            >
              <div
                className={`pointer-events-none select-none rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-tight shadow-sm transition-transform ${
                  isSelected
                    ? 'scale-105 bg-primary text-primary-foreground ring-2 ring-white'
                    : 'bg-black/65 text-white backdrop-blur-[2px]'
                }`}
              >
                {code}
              </div>
            </Marker>
          );
        })}

        <NavigationControl position='bottom-right' showCompass={false} />
        <GeolocateControl
          position='bottom-right'
          trackUserLocation={false}
          positionOptions={{ enableHighAccuracy: true }}
        />
        <ScaleControl position='bottom-left' unit='metric' />
      </Map>
      )}

      <TerraDrawController
        map={mapInstance}
        mapLoaded={mapLoaded}
        mode={
          neighborhoodToolMode === 'polygon' ? 'create' : drawMode
        }
        initialGeometry={
          neighborhoodToolMode === 'polygon' ? null : editingGeometry
        }
        onDraftChange={
          neighborhoodToolMode === 'polygon' ? () => {} : onDraftChange
        }
        onPolygonFinished={async (polygon, metrics) => {
          if (neighborhoodToolMode === 'polygon') {
            if (!selectedNeighborhoodId || !onSaveNeighborhoodGeometry) return;
            setSavingNeighborhood(true);
            try {
              await onSaveNeighborhoodGeometry(
                selectedNeighborhoodId,
                {
                  type: 'Polygon',
                  coordinates: polygon.coordinates
                },
                selectedNeighborhoodColor
              );
              setNeighborhoodToolMode('point');
            } finally {
              setSavingNeighborhood(false);
            }
            return;
          }
          onPolygonFinished(polygon, metrics);
        }}
      />

      {/* Responsive top overlay bar (prevents left/right overlap on mobile) */}
      <div className='pointer-events-none absolute inset-x-2 top-2 z-10 flex flex-wrap items-start justify-between gap-1.5 sm:inset-x-3 sm:top-3 sm:gap-2'>
        {/* Left controls: Base map, Color theme, Labels switch, Center */}
        <div className='pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2'>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant='secondary'
                size='sm'
                className='h-8 gap-1.5 bg-background/90 px-2.5 text-xs shadow-md backdrop-blur active:scale-[0.98]'
              >
                <Layers className='h-3.5 w-3.5 shrink-0' />
                <span className='max-w-[92px] truncate sm:max-w-none'>
                  {baseMap === 'custom-satellite'
                    ? 'Satélite HD'
                    : baseMap === 'streets'
                      ? usingMapTiler
                        ? 'Calles + Casas'
                        : 'Calles'
                      : baseMap === 'clear-satellite'
                        ? 'Sin nubes'
                        : baseMap === 'hybrid'
                          ? 'Híbrido'
                          : 'Satélite'}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start'>
              <DropdownMenuLabel>Mapa base</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={baseMap}
                onValueChange={(v) => setBaseMap(v as BaseMapMode)}
              >
                <DropdownMenuRadioItem value='custom-satellite'>
                  Satélite HD (Bambil Collao)
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value='streets'>
                  {usingMapTiler
                    ? 'Calles + Casas (MapTiler HD)'
                    : 'Calles (OpenStreetMap)'}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value='clear-satellite'>
                  Satélite sin nubes (Esri Wayback)
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value='hybrid'>
                  Híbrido reciente (Esri + referencias)
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value='satellite'>
                  Satélite reciente (Esri)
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

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant='secondary'
                size='sm'
                className='h-8 gap-1.5 bg-background/90 px-2.5 text-xs shadow-md backdrop-blur active:scale-[0.98]'
                title='Capas y acciones secundarias'
              >
                <SlidersHorizontal className='h-3.5 w-3.5 shrink-0' />
                <span className='hidden sm:inline'>Opciones</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start' className='w-56'>
              <DropdownMenuLabel>Capas visibles</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={showAllLabels}
                onCheckedChange={(checked) => setShowAllLabels(Boolean(checked))}
              >
                Mostrar etiquetas
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={showNeighborhoodBoundaries}
                onCheckedChange={(checked) =>
                  setShowNeighborhoodBoundaries(Boolean(checked))
                }
              >
                Límites de barrios
              </DropdownMenuCheckboxItem>

              <DropdownMenuSeparator />
              <DropdownMenuLabel>Acciones</DropdownMenuLabel>
              <DropdownMenuSeparator />

              <DropdownMenuItem onClick={handleResetCenter}>
                <Compass className='mr-2 h-4 w-4' />
                Centrar mapa
              </DropdownMenuItem>
              {canExport && (
                <DropdownMenuItem onClick={onExportGeoJson}>
                  <Download className='mr-2 h-4 w-4' />
                  Exportar GeoJSON
                </DropdownMenuItem>
              )}
              {canManageNeighborhoods &&
                neighborhoods.length > 0 &&
                drawMode === 'idle' && (
                  <DropdownMenuItem
                    onClick={() => setNeighborhoodToolMode('point')}
                  >
                    <MapPin className='mr-2 h-4 w-4' />
                    Ubicar / delimitar barrios
                  </DropdownMenuItem>
                )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Right controls: Primary CTA or active editing bar */}
        <div className='pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2'>
          {drawMode === 'idle' && neighborhoodToolMode === 'off' ? (
            <>
              {canCreate && (
                <Button
                  size='sm'
                  onClick={onStartDrawNew}
                  className='h-8 gap-1.5 px-2.5 text-xs shadow-md active:scale-[0.98]'
                >
                  <PenTool className='h-3.5 w-3.5' />
                  <span className='sm:hidden'>Dibujar</span>
                  <span className='hidden sm:inline'>Dibujar terreno</span>
                </Button>
              )}
            </>
          ) : neighborhoodToolMode !== 'off' ? (
            <div className='flex max-w-full flex-wrap items-center gap-2 rounded-lg border bg-background/95 px-2.5 py-2 shadow-lg backdrop-blur sm:px-3'>
              <Select
                value={selectedNeighborhoodId}
                onValueChange={(val) => {
                  setSelectedNeighborhoodId(val);
                  const found = neighborhoods.find((n) => n.neighborhoodId === val);
                  if (found?.color) setSelectedNeighborhoodColor(found.color);
                }}
              >
                <SelectTrigger className='h-7 w-[150px] sm:w-[180px] text-xs'>
                  <SelectValue placeholder='Elegir barrio...' />
                </SelectTrigger>
                <SelectContent>
                  {neighborhoods.map((n) => (
                    <SelectItem key={n.neighborhoodId} value={n.neighborhoodId} className='text-xs'>
                      {n.neighborhoodName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Preset colors */}
              <div className='flex items-center gap-1'>
                {NEIGHBORHOOD_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type='button'
                    onClick={() => setSelectedNeighborhoodColor(hex)}
                    className={`h-4 w-4 rounded-full border transition-transform cursor-pointer ${
                      selectedNeighborhoodColor === hex
                        ? 'scale-125 ring-2 ring-foreground/40'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Color ${hex}`}
                  />
                ))}
              </div>

              {/* Point vs Polygon mode */}
              <div className='inline-flex rounded-md border bg-muted p-0.5'>
                <Button
                  type='button'
                  size='sm'
                  variant={neighborhoodToolMode === 'point' ? 'secondary' : 'ghost'}
                  className='h-6 px-2 text-[11px]'
                  onClick={() => setNeighborhoodToolMode('point')}
                >
                  Solo nombre
                </Button>
                <Button
                  type='button'
                  size='sm'
                  variant={neighborhoodToolMode === 'polygon' ? 'secondary' : 'ghost'}
                  className='h-6 px-2 text-[11px]'
                  onClick={() => setNeighborhoodToolMode('polygon')}
                >
                  Dibujar límite
                </Button>
              </div>

              {activeNeighborhood?.geometry && onSaveNeighborhoodGeometry && (
                <Button
                  type='button'
                  size='sm'
                  variant='ghost'
                  disabled={savingNeighborhood}
                  onClick={async () => {
                    setSavingNeighborhood(true);
                    try {
                      await onSaveNeighborhoodGeometry(
                        activeNeighborhood.neighborhoodId,
                        null,
                        selectedNeighborhoodColor
                      );
                    } finally {
                      setSavingNeighborhood(false);
                    }
                  }}
                  className='h-7 px-2 text-xs text-destructive hover:text-destructive'
                  title='Quitar ubicación o límite de este barrio'
                >
                  <Trash2 className='h-3.5 w-3.5' />
                </Button>
              )}

              <Button
                type='button'
                size='sm'
                variant='ghost'
                className='h-7 gap-1 px-2 text-xs'
                onClick={() => setNeighborhoodToolMode('off')}
              >
                <X className='h-3.5 w-3.5' />
                Listo
              </Button>
            </div>
          ) : (
            <div className='flex max-w-full flex-wrap items-center gap-2 rounded-lg border bg-background/95 px-2.5 py-1.5 shadow-lg backdrop-blur sm:px-3'>
              <div className='flex flex-col text-xs'>
                <span className='font-semibold'>
                  {drawMode === 'create'
                    ? 'Trazando nuevo terreno'
                    : 'Editando polígono'}
                </span>
                {draftMetrics ? (
                  <span className='text-muted-foreground'>
                    {draftMetrics.areaM2.toLocaleString('es-EC')} m² ·{' '}
                    {draftMetrics.perimeterM.toLocaleString('es-EC')} m
                  </span>
                ) : (
                  <span className='text-muted-foreground'>
                    Toca cada esquina y cierra en el punto inicial
                  </span>
                )}
              </div>

              {draftMetrics?.hasSelfIntersection && (
                <span className='inline-flex items-center gap-1 rounded bg-destructive/15 px-2 py-0.5 text-xs font-medium text-destructive'>
                  <AlertTriangle className='h-3 w-3' />
                  Bordes cruzados
                </span>
              )}

              {drawMode === 'edit' && (
                <Button
                  size='sm'
                  className='h-7 gap-1 text-xs'
                  disabled={
                    !hasDraftGeometry ||
                    Boolean(draftMetrics?.hasSelfIntersection) ||
                    isSavingGeometry
                  }
                  onClick={onConfirmDraw}
                >
                  <Check className='h-3.5 w-3.5' />
                  {isSavingGeometry ? 'Guardando...' : 'Guardar'}
                </Button>
              )}

              <Button
                size='sm'
                variant='ghost'
                className='h-7 gap-1 text-xs'
                onClick={onCancelDraw}
              >
                <X className='h-3.5 w-3.5' />
                Cancelar
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Hover info card (desktop/mouse pointers only so it never sticks on touch) */}
      {hoveredFeature && drawMode === 'idle' && (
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

      {/* Compact legend (scrollable on small phones) */}
      <div className='absolute bottom-9 left-2 z-10 max-w-[calc(100%-4.5rem)] overflow-x-auto rounded-lg border bg-background/90 px-2.5 py-1 text-[11px] shadow-md backdrop-blur sm:bottom-10 sm:left-3 sm:max-w-none sm:py-1.5'>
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
