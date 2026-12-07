'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Edit3,
  ExternalLink,
  MapPin,
  PenTool,
  Trash2,
  User
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  CreateLandPlotPayload,
  LAND_PLOT_STATUS_META,
  LAND_PLOT_USAGE_LABELS,
  LandPlot,
  LandPlotGeometry,
  UpdateLandPlotPayload
} from '@/interfaces/land-plots';
import { LandPlotForm } from './land-plot-form';
import { LiveGeometryMetrics } from './terra-draw-controller';

export type DrawerMode = 'closed' | 'view' | 'create' | 'edit';

interface LandPlotDrawerProps {
  mode: DrawerMode;
  plot: LandPlot | null;
  isLoadingPlot?: boolean;
  draftGeometry: LandPlotGeometry | null;
  draftMetrics: LiveGeometryMetrics | null;
  canUpdate: boolean;
  canDelete: boolean;
  isSubmitting: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onSwitchToEdit: () => void;
  onStartEditPolygon: (plot: LandPlot) => void;
  onFocusOnMap: (plot: LandPlot) => void;
  onCreate: (payload: CreateLandPlotPayload) => void;
  onUpdate: (payload: UpdateLandPlotPayload) => void;
  onDelete: (plotId: string) => void;
}

export function LandPlotDrawer({
  mode,
  plot,
  isLoadingPlot = false,
  draftGeometry,
  draftMetrics,
  canUpdate,
  canDelete,
  isSubmitting,
  isDeleting,
  onClose,
  onSwitchToEdit,
  onStartEditPolygon,
  onFocusOnMap,
  onCreate,
  onUpdate,
  onDelete
}: LandPlotDrawerProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const open = mode !== 'closed';

  return (
    <>
      <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
        <SheetContent
          side='right'
          className='flex h-dvh w-full max-w-full flex-col p-0 sm:max-w-lg'
        >
          <SheetHeader className='border-b px-4 py-3.5 pr-10 text-left sm:px-6 sm:py-4'>
            <SheetTitle>
              {mode === 'create'
                ? 'Registrar nuevo terreno'
                : mode === 'edit'
                  ? `Editar terreno ${plot?.code ?? ''}`
                  : plot
                    ? `Terreno ${plot.code}`
                    : 'Detalle de terreno'}
            </SheetTitle>
            <SheetDescription>
              {mode === 'create'
                ? 'Completa la ficha catastral del lote y su propietario.'
                : mode === 'edit'
                  ? 'Actualiza la información del terreno, barrio o comunero asignado.'
                  : 'Información catastral, métricas y propietario del terreno.'}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className='flex-1 overscroll-contain'>
            <div className='px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:px-6'>
            {mode === 'create' && (
              <LandPlotForm
                mode='create'
                draftGeometry={draftGeometry}
                draftMetrics={draftMetrics}
                isSubmitting={isSubmitting}
                onSubmitCreate={onCreate}
                onCancel={onClose}
              />
            )}

            {mode === 'edit' && plot && (
              <LandPlotForm
                mode='edit'
                initialPlot={plot}
                isSubmitting={isSubmitting}
                onSubmitUpdate={onUpdate}
                onCancel={onClose}
              />
            )}

            {mode === 'view' && (
              <div className='space-y-5'>
                {isLoadingPlot || !plot ? (
                  <div className='space-y-3'>
                    <Skeleton className='h-8 w-40' />
                    <Skeleton className='h-24 w-full' />
                    <Skeleton className='h-32 w-full' />
                  </div>
                ) : (
                  <>
                    {/* Header badges & quick actions */}
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <Badge
                          variant='outline'
                          className={LAND_PLOT_STATUS_META[plot.status].badgeClass}
                        >
                          {LAND_PLOT_STATUS_META[plot.status].label}
                        </Badge>
                        <Badge variant='secondary'>
                          {LAND_PLOT_USAGE_LABELS[plot.usageType]}
                        </Badge>
                        {plot.neighborhood && (
                          <Badge variant='outline'>
                            {plot.neighborhood.neighborhoodName}
                          </Badge>
                        )}
                      </div>
                      {plot.geometry && (
                        <Button
                          size='sm'
                          variant='ghost'
                          className='h-7 gap-1 text-xs'
                          onClick={() => onFocusOnMap(plot)}
                        >
                          <Compass className='h-3.5 w-3.5' />
                          Centrar
                        </Button>
                      )}
                    </div>

                    {plot.name && (
                      <div>
                        <p className='text-xs text-muted-foreground'>
                          Nombre / Alias
                        </p>
                        <p className='text-sm font-medium'>{plot.name}</p>
                      </div>
                    )}

                    {/* Area & Perimeter */}
                    <div className='grid grid-cols-3 gap-2'>
                      <div className='rounded-lg border bg-muted/30 p-2 sm:p-2.5'>
                        <p className='text-[11px] text-muted-foreground'>
                          Área mapa
                        </p>
                        <p className='truncate text-xs font-semibold sm:text-sm'>
                          {plot.areaM2 !== null
                            ? `${plot.areaM2.toLocaleString('es-EC')} m²`
                            : 'Sin trazar'}
                        </p>
                      </div>
                      <div className='rounded-lg border bg-muted/30 p-2 sm:p-2.5'>
                        <p className='text-[11px] text-muted-foreground'>
                          Área acta
                        </p>
                        <p className='truncate text-xs font-semibold sm:text-sm'>
                          {plot.deedAreaM2 !== null
                            ? `${plot.deedAreaM2.toLocaleString('es-EC')} m²`
                            : '—'}
                        </p>
                      </div>
                      <div className='rounded-lg border bg-muted/30 p-2 sm:p-2.5'>
                        <p className='text-[11px] text-muted-foreground'>
                          Perímetro
                        </p>
                        <p className='truncate text-xs font-semibold sm:text-sm'>
                          {plot.perimeterM !== null
                            ? `${plot.perimeterM.toLocaleString('es-EC')} m`
                            : '—'}
                        </p>
                      </div>
                    </div>

                    <Separator />

                    {/* Owner / Member block */}
                    <div className='space-y-2'>
                      <h4 className='flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                        <User className='h-3.5 w-3.5' />
                        Propietario / Posesionario
                      </h4>

                      {plot.status === 'COMMUNAL' ? (
                        <div className='rounded-lg border bg-blue-500/10 p-3 text-sm text-blue-700 dark:text-blue-300'>
                          Bien de propiedad comunal (sin comunero individual).
                        </div>
                      ) : plot.ownerName ? (
                        <div className='rounded-lg border p-3'>
                          <div className='flex flex-wrap items-start justify-between gap-2'>
                            <div>
                              <p className='font-medium'>{plot.ownerName}</p>
                              <p className='text-xs text-muted-foreground'>
                                {plot.memberId
                                  ? `Comunero #${plot.memberId}`
                                  : 'Persona registrada'}
                                {plot.member?.person?.identification
                                  ? ` · CI ${plot.member.person.identification}`
                                  : ''}
                                {plot.member?.houseNumber
                                  ? ` · Casa ${plot.member.houseNumber}`
                                  : ''}
                              </p>
                            </div>
                            {plot.memberId && (
                              <Button
                                size='sm'
                                variant='outline'
                                className='h-7 gap-1 text-xs'
                                asChild
                              >
                                <Link href={`/dashboard/members/${plot.memberId}`}>
                                  Ver ficha
                                  <ExternalLink className='h-3 w-3' />
                                </Link>
                              </Button>
                            )}
                          </div>

                          {plot.memberId && (
                            <div className='mt-2.5 flex items-center gap-1.5 text-xs'>
                              {plot.hasPendingFees ? (
                                <>
                                  <AlertTriangle className='h-3.5 w-3.5 text-red-500' />
                                  <span className='font-medium text-red-600 dark:text-red-400'>
                                    {plot.pendingFeesCount} cuota(s) anual(es)
                                    pendiente(s)
                                  </span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className='h-3.5 w-3.5 text-emerald-500' />
                                  <span className='font-medium text-emerald-600 dark:text-emerald-400'>
                                    Cuotas anuales al día
                                  </span>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className='rounded-lg border border-dashed p-3 text-xs text-muted-foreground'>
                          Sin comunero asignado actualmente.
                        </div>
                      )}
                    </div>

                    {/* Reference & Boundaries */}
                    {(plot.addressReference ||
                      plot.boundaryNorth ||
                      plot.boundarySouth ||
                      plot.boundaryEast ||
                      plot.boundaryWest) && (
                      <>
                        <Separator />
                        <div className='space-y-2'>
                          <h4 className='flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                            <MapPin className='h-3.5 w-3.5' />
                            Ubicación y Linderos
                          </h4>
                          {plot.addressReference && (
                            <p className='text-sm'>{plot.addressReference}</p>
                          )}
                          <div className='grid grid-cols-1 gap-2 text-xs sm:grid-cols-2'>
                            {plot.boundaryNorth && (
                              <div className='rounded border p-2'>
                                <span className='font-medium text-muted-foreground'>
                                  Norte:
                                </span>{' '}
                                {plot.boundaryNorth}
                              </div>
                            )}
                            {plot.boundarySouth && (
                              <div className='rounded border p-2'>
                                <span className='font-medium text-muted-foreground'>
                                  Sur:
                                </span>{' '}
                                {plot.boundarySouth}
                              </div>
                            )}
                            {plot.boundaryEast && (
                              <div className='rounded border p-2'>
                                <span className='font-medium text-muted-foreground'>
                                  Este:
                                </span>{' '}
                                {plot.boundaryEast}
                              </div>
                            )}
                            {plot.boundaryWest && (
                              <div className='rounded border p-2'>
                                <span className='font-medium text-muted-foreground'>
                                  Oeste:
                                </span>{' '}
                                {plot.boundaryWest}
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    )}

                    {plot.notes && (
                      <>
                        <Separator />
                        <div className='space-y-1'>
                          <h4 className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                            Observaciones
                          </h4>
                          <p className='whitespace-pre-line text-sm text-muted-foreground'>
                            {plot.notes}
                          </p>
                        </div>
                      </>
                    )}

                    {/* Action footer */}
                    {(canUpdate || canDelete) && (
                      <>
                        <Separator />
                        <div className='flex flex-wrap items-center gap-2'>
                          {canUpdate && (
                            <>
                              <Button
                                size='sm'
                                variant='default'
                                className='h-9 flex-1 gap-1.5 sm:h-8 sm:flex-none'
                                onClick={() => onStartEditPolygon(plot)}
                              >
                                <PenTool className='h-3.5 w-3.5' />
                                {plot.geometry
                                  ? 'Editar polígono'
                                  : 'Trazar en mapa'}
                              </Button>
                              <Button
                                size='sm'
                                variant='outline'
                                className='h-9 flex-1 gap-1.5 sm:h-8 sm:flex-none'
                                onClick={onSwitchToEdit}
                              >
                                <Edit3 className='h-3.5 w-3.5' />
                                Editar ficha
                              </Button>
                            </>
                          )}
                          {canDelete && (
                            <Button
                              size='sm'
                              variant='destructive'
                              className='h-9 w-full gap-1.5 sm:ml-auto sm:h-8 sm:w-auto'
                              onClick={() => setConfirmDeleteOpen(true)}
                            >
                              <Trash2 className='h-3.5 w-3.5' />
                              Eliminar
                            </Button>
                          )}
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Eliminar el terreno {plot?.code}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              El terreno dejará de aparecer en el mapa y en el listado catastral.
              Esta acción realiza un borrado lógico en la base de datos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={() => {
                if (plot) {
                  onDelete(plot.plotId);
                  setConfirmDeleteOpen(false);
                }
              }}
              className='bg-destructive text-destructive-foreground hover:bg-destructive/90'
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
