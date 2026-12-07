'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import type { LandPlotsMapProps } from './land-plots-map';

const MapLoadingFallback = () => (
  <div className='relative h-[65dvh] min-h-[400px] w-full overflow-hidden rounded-xl border bg-muted sm:h-[calc(100dvh-19rem)] sm:min-h-[520px]'>
    <Skeleton className='h-full w-full' />
    <div className='absolute inset-0 flex items-center justify-center'>
      <span className='rounded-md bg-background/80 px-3 py-1.5 text-sm text-muted-foreground shadow'>
        Cargando visor satelital...
      </span>
    </div>
  </div>
);

const MapLibreLandPlotsMap = dynamic<LandPlotsMapProps>(
  () => import('./land-plots-map').then((mod) => mod.LandPlotsMap),
  { ssr: false, loading: MapLoadingFallback }
);

const GoogleLandPlotsMap = dynamic<LandPlotsMapProps>(
  () => import('./google-land-plots-map').then((mod) => mod.GoogleLandPlotsMap),
  { ssr: false, loading: MapLoadingFallback }
);

const requestedProvider = (
  process.env.NEXT_PUBLIC_MAP_PROVIDER || 'maplibre'
)
  .trim()
  .toLowerCase();

const hasGoogleKey = Boolean(
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim()
);

export const ACTIVE_MAP_PROVIDER: 'google' | 'maplibre' =
  requestedProvider === 'google' && hasGoogleKey ? 'google' : 'maplibre';

export function LandPlotsMapDynamic(props: LandPlotsMapProps) {
  if (ACTIVE_MAP_PROVIDER === 'google') {
    return <GoogleLandPlotsMap {...props} />;
  }
  return <MapLibreLandPlotsMap {...props} />;
}
