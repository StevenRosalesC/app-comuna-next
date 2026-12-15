'use client';

import Link from 'next/link';
import {
  Compass,
  ExternalLink,
  LandPlot as LandPlotIcon,
  MapPin,
  MapPinOff
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useLandPlots } from '@/hooks/use-land-plots';
import {
  LAND_PLOT_STATUS_META,
  LAND_PLOT_USAGE_LABELS
} from '@/interfaces/land-plots';

interface MemberLandPlotsProps {
  memberId: string;
}

export function MemberLandPlots({ memberId }: MemberLandPlotsProps) {
  const { data, isLoading, isError } = useLandPlots({
    memberId: String(memberId),
    limit: 100,
    offset: 0
  });

  const plots = data?.data ?? [];
  const mappedCount = plots.filter((p) => Boolean(p.geometry)).length;
  const totalAreaM2 = plots.reduce(
    (sum, p) => sum + (p.areaM2 ?? p.deedAreaM2 ?? 0),
    0
  );

  return (
    <Card className='border shadow-sm'>
      <CardHeader className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div className='space-y-1'>
          <CardTitle className='flex items-center gap-2 text-base'>
            <LandPlotIcon className='h-4 w-4 shrink-0 text-primary' />
            Terrenos Asignados
            {!isLoading && (
              <Badge variant='secondary' className='ml-0.5 text-xs tabular-nums'>
                {plots.length}
              </Badge>
            )}
          </CardTitle>
          <CardDescription className='text-xs'>
            Lotes y predios registrados a nombre de este comunero en el catastro.
          </CardDescription>
        </div>

        {plots.length > 0 && (
          <Button
            variant='outline'
            size='sm'
            className='h-8 w-full gap-1.5 text-xs sm:w-auto'
            asChild
          >
            <Link href='/dashboard/land-plots'>
              <Compass className='h-3.5 w-3.5' />
              Abrir mapa catastral
            </Link>
          </Button>
        )}
      </CardHeader>

      <CardContent className='space-y-4'>
        {isLoading ? (
          <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
            {[1, 2].map((i) => (
              <Skeleton key={i} className='h-32 w-full rounded-lg' />
            ))}
          </div>
        ) : isError ? (
          <div className='rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive'>
            No se pudieron cargar los terrenos de este comunero.
          </div>
        ) : plots.length === 0 ? (
          <div className='flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/15 px-4 py-8 text-center sm:py-10'>
            <div className='mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted/60 text-muted-foreground'>
              <LandPlotIcon className='h-6 w-6' />
            </div>
            <p className='text-sm font-medium'>Sin terrenos asignados</p>
            <p className='mt-1 max-w-sm text-xs text-muted-foreground'>
              Este comunero aún no tiene lotes vinculados. Puedes asignarle uno
              o varios desde el mapa catastral.
            </p>
            <Button
              variant='outline'
              size='sm'
              className='mt-4 h-8 gap-1.5 text-xs'
              asChild
            >
              <Link href='/dashboard/land-plots'>
                <Compass className='h-3.5 w-3.5' />
                Ir al mapa catastral
                <ExternalLink className='h-3 w-3 opacity-60' />
              </Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Compact member land summary */}
            <div className='grid grid-cols-3 gap-2 rounded-lg border bg-muted/30 p-3 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-6'>
              <div className='min-w-0'>
                <span className='block text-[11px] text-muted-foreground sm:inline'>
                  Total lotes:{' '}
                </span>
                <span className='font-semibold text-foreground tabular-nums'>
                  {plots.length}
                </span>
              </div>
              <div className='min-w-0'>
                <span className='block text-[11px] text-muted-foreground sm:inline'>
                  En mapa:{' '}
                </span>
                <span className='font-semibold text-foreground tabular-nums'>
                  {mappedCount}/{plots.length}
                </span>
              </div>
              <div className='min-w-0'>
                <span className='block text-[11px] text-muted-foreground sm:inline'>
                  Superficie:{' '}
                </span>
                <span className='font-semibold text-foreground tabular-nums'>
                  {totalAreaM2.toLocaleString('es-EC', {
                    maximumFractionDigits: 2
                  })}{' '}
                  m²
                  {totalAreaM2 >= 10000
                    ? ` (${(totalAreaM2 / 10000).toLocaleString('es-EC', {
                        maximumFractionDigits: 2
                      })} ha)`
                    : ''}
                </span>
              </div>
            </div>

            {/* Plot cards */}
            <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
              {plots.map((plot) => {
                const statusMeta = LAND_PLOT_STATUS_META[plot.status];
                return (
                  <div
                    key={plot.plotId}
                    className='flex flex-col justify-between gap-3 rounded-lg border bg-card p-3.5 transition-colors hover:bg-muted/20'
                  >
                    <div className='space-y-2'>
                      <div className='flex items-start justify-between gap-2'>
                        <div className='min-w-0'>
                          <p className='truncate text-sm font-bold'>
                            {plot.code}
                          </p>
                          {plot.name && (
                            <p className='truncate text-xs text-muted-foreground'>
                              {plot.name}
                            </p>
                          )}
                        </div>
                        <Badge
                          variant='outline'
                          className={`shrink-0 text-[10px] ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </Badge>
                      </div>

                      <div className='flex flex-wrap items-center gap-1.5 text-[11px]'>
                        <Badge variant='secondary' className='text-[10px]'>
                          {LAND_PLOT_USAGE_LABELS[plot.usageType]}
                        </Badge>
                        {plot.neighborhood && (
                          <Badge variant='outline' className='text-[10px]'>
                            {plot.neighborhood.neighborhoodName}
                          </Badge>
                        )}
                        {!plot.geometry && (
                          <Badge
                            variant='outline'
                            className='gap-1 text-[10px] text-muted-foreground'
                          >
                            <MapPinOff className='h-3 w-3' />
                            Sin polígono
                          </Badge>
                        )}
                      </div>

                      <div className='grid grid-cols-2 gap-2 pt-1 text-xs'>
                        <div>
                          <span className='text-muted-foreground'>Área: </span>
                          <span className='font-medium tabular-nums'>
                            {plot.areaM2 !== null
                              ? `${plot.areaM2.toLocaleString('es-EC')} m²`
                              : plot.deedAreaM2 !== null
                                ? `${plot.deedAreaM2.toLocaleString('es-EC')} m² (acta)`
                                : '—'}
                          </span>
                        </div>
                        <div>
                          <span className='text-muted-foreground'>
                            Perímetro:{' '}
                          </span>
                          <span className='font-medium tabular-nums'>
                            {plot.perimeterM !== null
                              ? `${plot.perimeterM.toLocaleString('es-EC')} m`
                              : '—'}
                          </span>
                        </div>
                      </div>

                      {plot.addressReference && (
                        <p className='flex items-center gap-1 truncate text-xs text-muted-foreground'>
                          <MapPin className='h-3 w-3 shrink-0' />
                          <span className='truncate'>
                            {plot.addressReference}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className='flex items-center justify-end border-t pt-2.5'>
                      <Button
                        size='sm'
                        variant={plot.geometry ? 'default' : 'outline'}
                        className='h-8 w-full gap-1.5 text-xs sm:h-7 sm:w-auto'
                        asChild
                      >
                        <Link
                          href={`/dashboard/land-plots?plotId=${plot.plotId}`}
                        >
                          <Compass className='h-3.5 w-3.5' />
                          {plot.geometry ? 'Ver en mapa' : 'Ver ficha / Trazar'}
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
