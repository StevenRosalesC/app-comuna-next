'use client';

import { useEffect, useRef, useState } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import type { Feature, Polygon } from 'geojson';
import {
  TerraDraw,
  TerraDrawPolygonMode,
  TerraDrawRenderMode,
  TerraDrawSelectMode,
  ValidateNotSelfIntersecting
} from 'terra-draw';
import { TerraDrawGoogleMapsAdapter } from 'terra-draw-google-maps-adapter';
import { LandPlotGeometry } from '@/interfaces/land-plots';
import {
  DrawControllerMode,
  extractFirstPolygon,
  LiveGeometryMetrics,
  measurePolygon
} from './draw-utils';

interface GoogleTerraDrawControllerProps {
  mode: DrawControllerMode;
  initialGeometry?: LandPlotGeometry | null;
  onDraftChange: (
    geometry: Polygon | null,
    metrics: LiveGeometryMetrics | null
  ) => void;
  onPolygonFinished?: (geometry: Polygon, metrics: LiveGeometryMetrics) => void;
}

export function GoogleTerraDrawController({
  mode,
  initialGeometry,
  onDraftChange,
  onPolygonFinished
}: GoogleTerraDrawControllerProps) {
  const map = useMap();
  const drawRef = useRef<TerraDraw | null>(null);
  const [drawReady, setDrawReady] = useState(false);

  const onDraftChangeRef = useRef(onDraftChange);
  const onPolygonFinishedRef = useRef(onPolygonFinished);
  const modeRef = useRef(mode);

  onDraftChangeRef.current = onDraftChange;
  onPolygonFinishedRef.current = onPolygonFinished;
  modeRef.current = mode;

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps) return;

    let cancelled = false;
    let draw: TerraDraw | null = null;

    const initDraw = () => {
      if (cancelled || drawRef.current) return;

      const adapter = new TerraDrawGoogleMapsAdapter({
        lib: google.maps,
        map,
        isolatedData: true
      });

      draw = new TerraDraw({
        adapter,
        modes: [
          new TerraDrawRenderMode({
            modeName: 'render',
            styles: {}
          }),
          new TerraDrawPolygonMode({
            editable: true,
            showCoordinatePoints: true,
            snapping: {
              toCoordinate: true,
              toLine: true
            },
            validation: (feature, { updateType }) => {
              if (updateType === 'finish' || updateType === 'commit') {
                return ValidateNotSelfIntersecting(feature);
              }
              return { valid: true };
            },
            styles: {
              fillColor: '#2563eb',
              fillOpacity: 0.25,
              outlineColor: '#60a5fa',
              outlineWidth: 2.5,
              closingPointColor: '#22c55e',
              closingPointOutlineColor: '#ffffff',
              closingPointOutlineWidth: 2,
              closingPointWidth: 6,
              coordinatePointColor: '#ffffff',
              coordinatePointOutlineColor: '#2563eb',
              coordinatePointOutlineWidth: 2,
              coordinatePointWidth: 4
            }
          }),
          new TerraDrawSelectMode({
            flags: {
              polygon: {
                feature: {
                  draggable: true,
                  selfIntersectable: false,
                  coordinates: {
                    midpoints: true,
                    draggable: true,
                    deletable: true,
                    snappable: true
                  }
                }
              }
            },
            styles: {
              selectedPolygonColor: '#f59e0b',
              selectedPolygonFillOpacity: 0.3,
              selectedPolygonOutlineColor: '#fbbf24',
              selectedPolygonOutlineWidth: 3,
              selectionPointColor: '#ffffff',
              selectionPointOutlineColor: '#f59e0b',
              selectionPointOutlineWidth: 2,
              selectionPointWidth: 5,
              midPointColor: '#fbbf24',
              midPointOutlineColor: '#ffffff',
              midPointOutlineWidth: 1.5,
              midPointWidth: 4
            }
          })
        ]
      });

      const emitSnapshot = () => {
        if (!draw || modeRef.current === 'idle') return;
        const snapshot = draw.getSnapshot();
        const polyFeature = snapshot.find(
          (f) => f.geometry.type === 'Polygon'
        ) as Feature<Polygon> | undefined;

        if (!polyFeature) {
          onDraftChangeRef.current(null, null);
          return;
        }

        const metrics = measurePolygon(polyFeature.geometry);
        onDraftChangeRef.current(polyFeature.geometry, metrics);
      };

      const handleReady = () => {
        if (cancelled) return;
        setDrawReady(true);
      };

      const handleChange = () => {
        emitSnapshot();
      };

      const handleFinish = (id: string | number) => {
        if (!draw) return;
        const feature = draw.getSnapshotFeature(id);
        if (!feature || feature.geometry.type !== 'Polygon') return;
        const polygon = feature.geometry as Polygon;
        const metrics = measurePolygon(polygon);

        if (modeRef.current === 'create') {
          const all = draw.getSnapshot();
          const extraIds = all
            .filter((f) => f.id !== id && f.id !== undefined)
            .map((f) => f.id as string | number);
          if (extraIds.length > 0) {
            try {
              draw.removeFeatures(extraIds);
            } catch {}
          }
          try {
            draw.setMode('select');
            draw.selectFeature(id);
          } catch {}
        }

        if (metrics) {
          onDraftChangeRef.current(polygon, metrics);
          onPolygonFinishedRef.current?.(polygon, metrics);
        }
      };

      draw.on('ready', handleReady);
      draw.on('change', handleChange);
      draw.on('finish', handleFinish);
      draw.start();
      draw.setMode('render');
      drawRef.current = draw;
    };

    if (map.getProjection()) {
      initDraw();
    } else {
      const listener = google.maps.event.addListenerOnce(
        map,
        'projection_changed',
        initDraw
      );
      return () => {
        cancelled = true;
        google.maps.event.removeListener(listener);
        if (drawRef.current) {
          try {
            drawRef.current.stop();
          } catch {}
          drawRef.current = null;
        }
        setDrawReady(false);
      };
    }

    return () => {
      cancelled = true;
      if (drawRef.current) {
        try {
          drawRef.current.stop();
        } catch {}
        drawRef.current = null;
      }
      setDrawReady(false);
    };
  }, [map]);

  useEffect(() => {
    const draw = drawRef.current;
    if (!draw || !drawReady) return;

    try {
      draw.clear();
    } catch {}

    if (mode === 'idle') {
      try {
        draw.setMode('render');
      } catch {}
      onDraftChangeRef.current(null, null);
      return;
    }

    if (mode === 'create') {
      try {
        draw.setMode('polygon');
      } catch {}
      onDraftChangeRef.current(null, null);
      return;
    }

    if (mode === 'edit') {
      const poly = extractFirstPolygon(initialGeometry);
      if (poly) {
        try {
          const results = draw.addFeatures([
            {
              type: 'Feature',
              geometry: poly,
              properties: { mode: 'polygon' }
            }
          ]);
          const addedId = results[0]?.id;
          draw.setMode('select');
          if (addedId !== undefined) {
            draw.selectFeature(addedId);
          }
          onDraftChangeRef.current(poly, measurePolygon(poly));
        } catch {
          draw.setMode('polygon');
          onDraftChangeRef.current(null, null);
        }
      } else {
        try {
          draw.setMode('polygon');
        } catch {}
        onDraftChangeRef.current(null, null);
      }
    }
  }, [mode, initialGeometry, drawReady]);

  return null;
}
