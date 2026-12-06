import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';

export type BaseMapMode =
  | 'custom-satellite'
  | 'streets'
  | 'clear-satellite'
  | 'hybrid'
  | 'satellite';

export type MapColorTheme = 'status' | 'neighborhood' | 'payment';

export const MAPTILER_API_KEY =
  process.env.NEXT_PUBLIC_MAPTILER_API_KEY?.trim() || '';
export const HAS_MAPTILER_KEY = Boolean(MAPTILER_API_KEY);

export const CUSTOM_TILES_URL =
  process.env.NEXT_PUBLIC_MAP_CUSTOM_TILES_URL?.trim() || '';
export const HAS_CUSTOM_TILES = Boolean(CUSTOM_TILES_URL);

export const CUSTOM_TILES_MIN_ZOOM =
  Number(process.env.NEXT_PUBLIC_MAP_CUSTOM_TILES_MIN_ZOOM) || 12;
export const CUSTOM_TILES_MAX_ZOOM =
  Number(process.env.NEXT_PUBLIC_MAP_CUSTOM_TILES_MAX_ZOOM) || 20;

function parseBounds(
  raw: string | undefined
): [number, number, number, number] | undefined {
  if (!raw?.trim()) return undefined;
  const parts = raw.split(',').map((v) => Number(v.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return undefined;
  }
  return [parts[0], parts[1], parts[2], parts[3]];
}

// Default QGIS bounds [west, south, east, north] for Bambil Collao
export const CUSTOM_TILES_BOUNDS: [number, number, number, number] =
  parseBounds(process.env.NEXT_PUBLIC_MAP_CUSTOM_TILES_BOUNDS) ?? [
    -80.6691, -1.9654, -80.6471, -1.9459
  ];

export const DEFAULT_MAP_CENTER = {
  latitude: Number(process.env.NEXT_PUBLIC_MAP_DEFAULT_LAT) || -1.9556,
  longitude: Number(process.env.NEXT_PUBLIC_MAP_DEFAULT_LNG) || -80.6581,
  zoom: Number(process.env.NEXT_PUBLIC_MAP_DEFAULT_ZOOM) || 16
};

const SATELLITE_TILES_URL =
  process.env.NEXT_PUBLIC_MAP_SATELLITE_TILES_URL?.trim() ||
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

// Official Esri World Imagery Wayback capture (cloud-free over Bambil Collao)
const CLEAR_SATELLITE_TILES_URL =
  'https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4383/{z}/{y}/{x}';

const LABELS_TILES_URL =
  'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

const OSM_TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export const BASE_LAYER_IDS = {
  customSatellite: 'base-custom-satellite-layer',
  clearSatellite: 'base-clear-satellite-layer',
  satellite: 'base-satellite-layer',
  labels: 'base-labels-layer',
  streets: 'base-streets-layer'
} as const;

export function getDefaultBaseMapMode(): BaseMapMode {
  if (HAS_CUSTOM_TILES) return 'custom-satellite';
  if (HAS_MAPTILER_KEY) return 'streets';
  return 'clear-satellite';
}

function buildCustomTileSource(): StyleSpecification['sources'] {
  if (!HAS_CUSTOM_TILES) return {};
  return {
    'custom-bambil-satellite': {
      type: 'raster',
      tiles: [CUSTOM_TILES_URL],
      tileSize: 256,
      minzoom: CUSTOM_TILES_MIN_ZOOM,
      maxzoom: CUSTOM_TILES_MAX_ZOOM,
      bounds: CUSTOM_TILES_BOUNDS,
      attribution: 'Satélite HD Bambil Collao'
    }
  };
}

/**
 * Single stable MapLibre style with all free raster layers mounted.
 * Switching base maps only toggles layer visibility, keeping TerraDraw and GeoJSON sources intact.
 */
export function createBaseMapStyle(
  initialMode: BaseMapMode = getDefaultBaseMapMode()
): StyleSpecification {
  const layers: LayerSpecification[] = [
    {
      id: BASE_LAYER_IDS.clearSatellite,
      type: 'raster',
      source: 'esri-clear-satellite',
      layout: {
        visibility: initialMode === 'clear-satellite' ? 'visible' : 'none'
      }
    },
    {
      id: BASE_LAYER_IDS.satellite,
      type: 'raster',
      source: 'esri-satellite',
      layout: {
        visibility:
          initialMode === 'hybrid' || initialMode === 'satellite'
            ? 'visible'
            : 'none'
      }
    },
    {
      // Keep OSM visible as fallback outside custom tile bounds when custom-satellite is active
      id: BASE_LAYER_IDS.streets,
      type: 'raster',
      source: 'osm-streets',
      layout: {
        visibility:
          initialMode === 'streets' || initialMode === 'custom-satellite'
            ? 'visible'
            : 'none'
      }
    }
  ];

  if (HAS_CUSTOM_TILES) {
    layers.push({
      id: BASE_LAYER_IDS.customSatellite,
      type: 'raster',
      source: 'custom-bambil-satellite',
      layout: {
        visibility: initialMode === 'custom-satellite' ? 'visible' : 'none'
      }
    });
  }

  layers.push({
    id: BASE_LAYER_IDS.labels,
    type: 'raster',
    source: 'esri-labels',
    layout: {
      visibility:
        initialMode === 'hybrid' || initialMode === 'clear-satellite'
          ? 'visible'
          : 'none'
    }
  });

  return {
    version: 8,
    sources: {
      'esri-clear-satellite': {
        type: 'raster',
        tiles: [CLEAR_SATELLITE_TILES_URL],
        tileSize: 256,
        maxzoom: 17,
        attribution: 'Imagery © Esri World Imagery Wayback'
      },
      'esri-satellite': {
        type: 'raster',
        tiles: [SATELLITE_TILES_URL],
        tileSize: 256,
        maxzoom: 18,
        attribution: 'Imagery © Esri, Maxar, Earthstar Geographics'
      },
      'esri-labels': {
        type: 'raster',
        tiles: [LABELS_TILES_URL],
        tileSize: 256,
        maxzoom: 16
      },
      'osm-streets': {
        type: 'raster',
        tiles: [OSM_TILES_URL],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© OpenStreetMap contributors'
      },
      ...buildCustomTileSource()
    },
    layers
  };
}

/**
 * Loads MapTiler Streets v4 vector style (includes sharp house footprints and streets at any zoom)
 * and injects custom MinIO + Esri satellite raster overlays underneath vector symbol labels so
 * toggling base maps never resets TerraDraw or GeoJSON plot layers.
 */
export async function loadMapTilerHybridStyle(
  apiKey: string,
  initialMode: BaseMapMode = getDefaultBaseMapMode()
): Promise<StyleSpecification> {
  const url = `https://api.maptiler.com/maps/streets-v4/style.json?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load MapTiler style (${response.status})`);
  }

  const style = (await response.json()) as StyleSpecification;

  const sources: StyleSpecification['sources'] = {
    ...style.sources,
    'esri-clear-satellite': {
      type: 'raster',
      tiles: [CLEAR_SATELLITE_TILES_URL],
      tileSize: 256,
      maxzoom: 17,
      attribution: 'Imagery © Esri World Imagery Wayback'
    },
    'esri-satellite': {
      type: 'raster',
      tiles: [SATELLITE_TILES_URL],
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Imagery © Esri, Maxar, Earthstar Geographics'
    },
    ...buildCustomTileSource()
  };

  const rasterLayers: LayerSpecification[] = [
    {
      id: BASE_LAYER_IDS.clearSatellite,
      type: 'raster',
      source: 'esri-clear-satellite',
      layout: {
        visibility: initialMode === 'clear-satellite' ? 'visible' : 'none'
      }
    },
    {
      id: BASE_LAYER_IDS.satellite,
      type: 'raster',
      source: 'esri-satellite',
      layout: {
        visibility:
          initialMode === 'hybrid' || initialMode === 'satellite'
            ? 'visible'
            : 'none'
      }
    }
  ];

  if (HAS_CUSTOM_TILES) {
    rasterLayers.push({
      id: BASE_LAYER_IDS.customSatellite,
      type: 'raster',
      source: 'custom-bambil-satellite',
      layout: {
        visibility: initialMode === 'custom-satellite' ? 'visible' : 'none'
      }
    });
  }

  // Insert satellite overlays right before the first symbol (label) layer so street/place names stay legible on top
  const baseLayers = [...style.layers];
  const firstSymbolIndex = baseLayers.findIndex((l) => l.type === 'symbol');
  const insertAt = firstSymbolIndex >= 0 ? firstSymbolIndex : baseLayers.length;
  baseLayers.splice(insertAt, 0, ...rasterLayers);

  return {
    ...style,
    sources,
    layers: baseLayers
  };
}
