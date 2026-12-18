'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { subDays } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { DateRangePicker } from '@/components/date-range-picker';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Megaphone,
  CheckCircle2,
  Lock,
  FileText,
  Loader2,
  ChevronDown,
  MoreVertical,
  RefreshCw,
  X
} from 'lucide-react';
import { collectionsService } from '@/services/collections';
import { CreateCollectionDialog } from './create-collection-dialog';
import { Collection, CollectionReasonType } from '@/interfaces/collections';
import { usePermissionsStore } from '@/store/permissionsStore';
import { ValidModules, ValidActions } from '@/constants/permissions';
import { useDebounce } from '@/components/dashboard/persons/useDebounce';

function getReasonBadge(reason: CollectionReasonType | string) {
  switch (reason) {
    case 'HEALTH':
      return (
        <Badge className='border-amber-500/30 bg-amber-500/15 text-[11px] text-amber-700 dark:text-amber-300'>
          Salud / Enfermedad
        </Badge>
      );
    case 'DEATH':
      return (
        <Badge className='border-purple-500/30 bg-purple-500/15 text-[11px] text-purple-700 dark:text-purple-300'>
          Fallecimiento
        </Badge>
      );
    default:
      return (
        <Badge variant='outline' className='text-[11px]'>
          Solidario
        </Badge>
      );
  }
}

interface CollectionMobileCardProps {
  collection: Collection;
  isExporting: boolean;
  onExportPdf: (collectionId: string, title?: string) => void;
}

function CollectionMobileCard({
  collection,
  isExporting,
  onExportPdf
}: CollectionMobileCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const isClosed = collection.collectionStatus === 'CLOSED';
  const createdDate = collection.createdAt
    ? new Date(collection.createdAt).toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '-';

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className='rounded-xl border bg-card p-3.5 shadow-sm'
    >
      {/* Essential info + 3-dot menu */}
      <div className='flex items-start justify-between gap-2'>
        <div className='min-w-0 flex-1'>
          <Link
            href={`/dashboard/collections/${collection.collectionId}`}
            className='block truncate text-sm font-semibold text-foreground hover:underline'
          >
            {collection.title}
          </Link>
          <p className='mt-0.5 truncate text-xs text-muted-foreground'>
            {collection.beneficiaryName}
          </p>
        </div>

        <div className='flex shrink-0 items-center gap-1'>
          {isClosed ? (
            <Badge
              variant='secondary'
              className='gap-1 text-[11px] font-medium text-muted-foreground'
            >
              <Lock className='h-3 w-3' />
              Cerrada
            </Badge>
          ) : (
            <Badge
              variant='outline'
              className='gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-[11px] font-medium text-emerald-700 dark:text-emerald-300'
            >
              <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
              Activa
            </Badge>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                className='h-8 w-8'
                aria-label='Acciones de la colecta'
              >
                <MoreVertical className='h-4 w-4' />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align='end'
              className='w-48 duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:animate-none'
            >
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/collections/${collection.collectionId}`}>
                  {!isClosed ? (
                    <>
                      <Megaphone className='mr-2 h-4 w-4' />
                      Abrir mesa
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className='mr-2 h-4 w-4' />
                      Ver balance
                    </>
                  )}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  onExportPdf(collection.collectionId, collection.title)
                }
                disabled={isExporting}
              >
                <FileText className='mr-2 h-4 w-4' />
                {isExporting ? 'Descargando PDF...' : 'Descargar Acta PDF'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Collapsible details */}
      <div className='mt-3 border-t pt-2'>
        <CollapsibleTrigger asChild>
          <button
            type='button'
            className='flex w-full items-center justify-between text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
          >
            <span>{isOpen ? 'Ocultar información' : 'Más información'}</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className='mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg bg-muted/40 p-2.5 text-xs'>
            <div>
              <span className='block text-[11px] text-muted-foreground'>
                Motivo
              </span>
              <div className='mt-0.5'>{getReasonBadge(collection.reasonType)}</div>
            </div>
            <div>
              <span className='block text-[11px] text-muted-foreground'>
                Fecha
              </span>
              <span className='font-medium tabular-nums'>{createdDate}</span>
            </div>
            <div>
              <span className='block text-[11px] text-muted-foreground'>
                Cuota base
              </span>
              <span className='font-medium tabular-nums'>
                ${Number(collection.baseAmount || 5).toFixed(2)}
              </span>
            </div>
            <div>
              <span className='block text-[11px] text-muted-foreground'>
                Retención
              </span>
              <span className='font-medium tabular-nums'>
                {collection.fundRetentionPercentage || 10}%
              </span>
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export function CollectionsView() {
  const { permissions } = usePermissionsStore();
  const canCreate =
    permissions?.[ValidModules.COLLECTIONS]?.includes(
      ValidActions.CREATE_COLLECTION
    ) ?? true;

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [selectedReason, setSelectedReason] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => ({
    from: subDays(new Date(), 30),
    to: new Date()
  }));
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 10;

  const [isExportingGeneralPdf, setIsExportingGeneralPdf] = useState(false);
  const [exportingCardId, setExportingCardId] = useState<string | null>(null);

  useEffect(() => {
    setPageIndex(0);
  }, [debouncedSearch, activeTab, selectedReason, dateRange]);

  const startDateParam = dateRange?.from
    ? dateRange.from.toISOString().split('T')[0]
    : undefined;
  const endDateParam = dateRange?.to
    ? dateRange.to.toISOString().split('T')[0]
    : startDateParam;

  const {
    data: collectionsData,
    isLoading,
    isFetching,
    refetch
  } = useQuery({
    queryKey: [
      'collections-list',
      {
        pageIndex,
        pageSize,
        search: debouncedSearch,
        activeTab,
        selectedReason,
        startDateParam,
        endDateParam
      }
    ],
    queryFn: () =>
      collectionsService.getCollections({
        limit: pageSize,
        offset: pageIndex * pageSize,
        search: debouncedSearch || undefined,
        collectionStatus: activeTab !== 'ALL' ? activeTab : undefined,
        reasonType: selectedReason !== 'ALL' ? selectedReason : undefined,
        startDate: startDateParam,
        endDate: endDateParam
      }),
    placeholderData: keepPreviousData
  });

  const collections = collectionsData?.data || [];
  const totalCount = collectionsData?.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));

  const handleExportGeneralPdf = async () => {
    setIsExportingGeneralPdf(true);
    try {
      await collectionsService.downloadCollectionsGeneralReportPdf();
      toast.success('Informe General Consolidado PDF descargado');
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Error al descargar el informe consolidado en PDF'
      );
    } finally {
      setIsExportingGeneralPdf(false);
    }
  };

  const handleExportCardPdf = async (collectionId: string, title?: string) => {
    setExportingCardId(collectionId);
    try {
      await collectionsService.downloadCollectionReportPdf(collectionId, title);
      toast.success(`Informe PDF de "${title || 'Colecta'}" descargado`);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Error al descargar el informe PDF de la colecta'
      );
    } finally {
      setExportingCardId(null);
    }
  };

  return (
    <PageContainer scrollable>
      <div className='space-y-4 pb-12 sm:space-y-5'>
        {/* Header */}
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <Heading
            title='Colectas Solidarias'
            description='Gestión de colectas, mesa de recaudación en vivo y liquidación hacia fondos comunales.'
          />
          <div className='flex flex-wrap items-center gap-2'>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => refetch()}
              disabled={isFetching}
              className='h-9 text-xs text-muted-foreground hover:text-foreground'
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${
                  isFetching ? 'animate-spin' : ''
                }`}
              />
              <span className='hidden sm:inline'>Actualizar</span>
            </Button>

            <Button
              variant='outline'
              size='sm'
              onClick={handleExportGeneralPdf}
              disabled={isExportingGeneralPdf}
              className='h-9 text-xs'
            >
              {isExportingGeneralPdf ? (
                <Loader2 className='mr-1.5 h-3.5 w-3.5 animate-spin' />
              ) : (
                <FileText className='mr-1.5 h-3.5 w-3.5' />
              )}
              Informe General PDF
            </Button>

            {canCreate && (
              <Button
                size='sm'
                onClick={() => setCreateDialogOpen(true)}
                className='h-9 text-xs'
              >
                <Plus className='mr-1.5 h-3.5 w-3.5' />
                Nueva Colecta
              </Button>
            )}
          </div>
        </div>

        {/* Filters Toolbar */}
        <div className='space-y-3 rounded-xl border bg-card p-3.5 sm:p-4'>
          <div className='flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between'>
            {/* Status Tabs */}
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className='w-full lg:w-auto'
            >
              <TabsList className='grid w-full grid-cols-3 lg:w-auto'>
                <TabsTrigger value='ALL' className='text-xs'>
                  Todas
                </TabsTrigger>
                <TabsTrigger value='ACTIVE' className='text-xs'>
                  Activas
                </TabsTrigger>
                <TabsTrigger value='CLOSED' className='text-xs'>
                  Cerradas
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Search, Reason & Date Range */}
            <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end'>
              <div className='relative w-full sm:w-56'>
                <Search className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  placeholder='Buscar colecta o beneficiario...'
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className='h-9 pl-9 text-xs'
                />
              </div>

              <Select value={selectedReason} onValueChange={setSelectedReason}>
                <SelectTrigger className='h-9 w-full text-xs sm:w-44'>
                  <SelectValue placeholder='Motivo' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>Todos los motivos</SelectItem>
                  <SelectItem value='HEALTH'>Salud / Enfermedad</SelectItem>
                  <SelectItem value='DEATH'>Fallecimiento</SelectItem>
                  <SelectItem value='OTHER'>Otros motivos</SelectItem>
                </SelectContent>
              </Select>

              <div className='flex w-full items-center gap-1.5 sm:w-auto'>
                <DateRangePicker
                  date={dateRange}
                  onDateChange={setDateRange}
                  className='flex-1 sm:flex-initial'
                />
                {dateRange && (
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    className='h-9 w-9 shrink-0'
                    title='Limpiar filtro de fechas'
                    aria-label='Limpiar filtro de fechas'
                    onClick={() => setDateRange(undefined)}
                  >
                    <X className='h-4 w-4' />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Content: Mobile Cards + Desktop Table */}
        {isLoading && !collectionsData ? (
          <div className='space-y-2.5'>
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className='h-20 w-full rounded-xl' />
            ))}
          </div>
        ) : collections.length === 0 ? (
          <div className='space-y-3 rounded-xl border border-dashed bg-muted/15 p-10 text-center text-muted-foreground'>
            <div className='mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted/60'>
              <Megaphone className='h-6 w-6 opacity-70' />
            </div>
            <h3 className='text-sm font-semibold text-foreground sm:text-base'>
              No se encontraron colectas
            </h3>
            <p className='mx-auto max-w-sm text-xs'>
              No hay registros en el rango de fechas o filtros seleccionados.
            </p>
            <div className='flex flex-wrap items-center justify-center gap-2 pt-1'>
              {dateRange && (
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setDateRange(undefined)}
                >
                  Ver todas las fechas
                </Button>
              )}
              {canCreate && (
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setCreateDialogOpen(true)}
                >
                  <Plus className='mr-1.5 h-3.5 w-3.5' />
                  Nueva colecta
                </Button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className='space-y-2.5 md:hidden'>
              {collections.map((c) => (
                <CollectionMobileCard
                  key={c.collectionId}
                  collection={c}
                  isExporting={exportingCardId === c.collectionId}
                  onExportPdf={handleExportCardPdf}
                />
              ))}
            </div>

            {/* Desktop Table */}
            <div className='hidden overflow-x-auto rounded-xl border bg-card md:block'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/30 hover:bg-muted/30'>
                    <TableHead>Colecta</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className='text-right'>Cuota / Ret.</TableHead>
                    <TableHead className='text-right'>Fecha</TableHead>
                    <TableHead className='text-right'>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {collections.map((c) => {
                    const isClosed = c.collectionStatus === 'CLOSED';
                    const isExportingThis = exportingCardId === c.collectionId;
                    const createdDate = c.createdAt
                      ? new Date(c.createdAt).toLocaleDateString('es-ES', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })
                      : '-';

                    return (
                      <TableRow key={c.collectionId}>
                        <TableCell className='max-w-[280px]'>
                          <div className='min-w-0'>
                            <Link
                              href={`/dashboard/collections/${c.collectionId}`}
                              className='block truncate font-semibold text-foreground hover:underline'
                            >
                              {c.title}
                            </Link>
                            <p className='truncate text-xs text-muted-foreground'>
                              {c.beneficiaryName}
                              {c.beneficiaryRelation
                                ? ` (${c.beneficiaryRelation})`
                                : ''}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>{getReasonBadge(c.reasonType)}</TableCell>
                        <TableCell>
                          {isClosed ? (
                            <Badge
                              variant='secondary'
                              className='gap-1 text-[11px] font-medium text-muted-foreground'
                            >
                              <Lock className='h-3 w-3' />
                              Cerrada
                            </Badge>
                          ) : (
                            <Badge
                              variant='outline'
                              className='gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-[11px] font-medium text-emerald-700 dark:text-emerald-300'
                            >
                              <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                              Activa
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className='text-right tabular-nums'>
                          <span className='font-medium'>
                            ${Number(c.baseAmount || 5).toFixed(2)}
                          </span>
                          <span className='ml-1.5 text-xs text-muted-foreground'>
                            ({c.fundRetentionPercentage || 10}%)
                          </span>
                        </TableCell>
                        <TableCell className='text-right text-xs text-muted-foreground tabular-nums'>
                          {createdDate}
                        </TableCell>
                        <TableCell className='text-right'>
                          <div className='flex items-center justify-end gap-1.5'>
                            <Button
                              asChild
                              variant={isClosed ? 'outline' : 'default'}
                              size='sm'
                              className='h-8 text-xs font-medium'
                            >
                              <Link
                                href={`/dashboard/collections/${c.collectionId}`}
                              >
                                {!isClosed ? (
                                  <>
                                    <Megaphone className='mr-1.5 h-3.5 w-3.5' />
                                    Abrir mesa
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className='mr-1.5 h-3.5 w-3.5' />
                                    Ver balance
                                  </>
                                )}
                              </Link>
                            </Button>

                            <Button
                              variant='outline'
                              size='icon'
                              title='Descargar Informe PDF Oficial'
                              aria-label='Descargar Informe PDF Oficial'
                              onClick={() =>
                                handleExportCardPdf(c.collectionId, c.title)
                              }
                              disabled={isExportingThis}
                              className='h-8 w-8'
                            >
                              {isExportingThis ? (
                                <Loader2 className='h-4 w-4 animate-spin' />
                              ) : (
                                <FileText className='h-4 w-4' />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className='flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground sm:flex-row'>
              <span className='tabular-nums'>
                Mostrando {pageIndex * pageSize + 1}–
                {Math.min((pageIndex + 1) * pageSize, totalCount)} de{' '}
                {totalCount}
              </span>
              {pageCount > 1 && (
                <div className='flex items-center gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 px-3 text-xs'
                    onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                    disabled={pageIndex === 0 || isFetching}
                  >
                    Anterior
                  </Button>
                  <span className='min-w-[90px] text-center font-medium text-foreground tabular-nums'>
                    Página {pageIndex + 1} de {pageCount}
                  </span>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 px-3 text-xs'
                    onClick={() =>
                      setPageIndex((p) => Math.min(pageCount - 1, p + 1))
                    }
                    disabled={pageIndex >= pageCount - 1 || isFetching}
                  >
                    Siguiente
                  </Button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Create Dialog */}
        <CreateCollectionDialog
          open={createDialogOpen}
          onOpenChange={setCreateDialogOpen}
          onSuccess={() => refetch()}
        />
      </div>
    </PageContainer>
  );
}
