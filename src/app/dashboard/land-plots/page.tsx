import { Suspense } from 'react';
import { LandPlotsView } from '@/components/dashboard/land-plots/land-plots-view';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata = {
  title: 'Bambil Collao APP : Terrenos y Mapa Catastral',
  description:
    'Mapa satelital interactivo y administración catastral de terrenos comunales.'
};

export default function LandPlotsPage() {
  return (
    <Suspense
      fallback={
        <div className='p-6'>
          <Skeleton className='h-[600px] w-full rounded-xl' />
        </div>
      }
    >
      <LandPlotsView />
    </Suspense>
  );
}
