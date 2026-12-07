import { area } from '@turf/area';
import { kinks } from '@turf/kinks';
import { length } from '@turf/length';
import type { Feature, LineString, Polygon } from 'geojson';
import { LandPlotGeometry } from '@/interfaces/land-plots';

export type DrawControllerMode = 'idle' | 'create' | 'edit';

export interface LiveGeometryMetrics {
  areaM2: number;
  perimeterM: number;
  hasSelfIntersection: boolean;
}

export function measurePolygon(polygon: Polygon): LiveGeometryMetrics | null {
  const ring = polygon.coordinates?.[0];
  if (!ring || ring.length < 4) return null;

  const polyFeature: Feature<Polygon> = {
    type: 'Feature',
    properties: {},
    geometry: polygon
  };

  let computedArea = 0;
  let computedPerimeter = 0;
  let hasSelfIntersection = false;

  try {
    computedArea = area(polyFeature);
    const lineFeature: Feature<LineString> = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: ring }
    };
    computedPerimeter = length(lineFeature, { units: 'meters' });
    hasSelfIntersection = kinks(polyFeature).features.length > 0;
  } catch {
    return null;
  }

  return {
    areaM2: Math.round(computedArea * 100) / 100,
    perimeterM: Math.round(computedPerimeter * 100) / 100,
    hasSelfIntersection
  };
}

export function extractFirstPolygon(
  geometry: LandPlotGeometry | null | undefined
): Polygon | null {
  if (!geometry) return null;
  if (geometry.type === 'Polygon') return geometry;
  if (geometry.type === 'MultiPolygon' && geometry.coordinates.length > 0) {
    return { type: 'Polygon', coordinates: geometry.coordinates[0] };
  }
  return null;
}
