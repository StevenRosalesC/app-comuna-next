'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { Skeleton } from '@/components/ui/skeleton';
import {
  PiggyBank,
  ArrowLeft,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  RefreshCw,
  ChevronDown
} from 'lucide-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fundsService } from '@/services/funds';
import { CreateFundMovementDialog } from './create-fund-movement-dialog';
import { FundMovement } from '@/interfaces/funds';
import { usePermissionsStore } from '@/store/permissionsStore';
import { ValidModules, ValidActions } from '@/constants/permissions';
import { useDebounce } from '@/components/dashboard/persons/useDebounce';

interface FundDetailViewProps {
  fundId?: string;
}

function getSourceTypeBadge(sourceType?: string) {
  switch (sourceType) {
    case 'FROM_COLLECTION':
    case 'COLLECTION_RETENTION':
      return (
        <Badge
          variant='outline'
          className='border-primary/20 bg-primary/5 text-[11px] font-normal text-primary'
        >
          Retención de colecta
        </Badge>
      );
    case 'MANUAL_DEPOSIT':
      return (
        <Badge variant='outline' className='text-[11px] font-normal'>
          Depósito manual
        </Badge>
      );
    case 'EXPENSE_AID':
    case 'MANUAL_WITHDRAWAL':
      return (
        <Badge
          variant='outline'
          className='border-rose-500/20 text-[11px] font-normal text-rose-600 dark:text-rose-400'
        >
          Retiro / Ayuda
        </Badge>
      );
    case 'OTHER':
      return (
        <Badge variant='outline' className='text-[11px] font-normal'>
          Otro
        </Badge>
      );
    default:
      return (
        <Badge variant='outline' className='text-[11px] font-normal'>
          {sourceType || 'General'}
        </Badge>
      );
  }
}

function formatMovementDate(dateStr: string) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('es-EC', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
}

function MovementMobileCard({ movement }: { movement: FundMovement }) {
  const [isOpen, setIsOpen] = useState(false);
  const isIncome = movement.type === 'INCOME';

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className='rounded-xl border bg-card p-3.5 shadow-sm'
    >
      <div className='flex items-start justify-between gap-2.5'>
        <div className='min-w-0 flex-1'>
          <p className='text-sm font-semibold leading-snug text-foreground'>
            {movement.concept}
          </p>
          <div className='mt-1 flex items-center gap-1.5'>
            {isIncome ? (
              <Badge
                variant='outline'
                className='border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0 text-[10px] font-medium text-emerald-700 dark:text-emerald-300'
              >
                <ArrowDownLeft className='mr-0.5 h-3 w-3' />
                Ingreso
              </Badge>
            ) : (
              <Badge
                variant='outline'
                className='border-rose-500/30 bg-rose-500/10 px-1.5 py-0 text-[10px] font-medium text-rose-700 dark:text-rose-300'
              >
                <ArrowUpRight className='mr-0.5 h-3 w-3' />
                Egreso
              </Badge>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 text-sm font-bold tabular-nums ${
            isIncome
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-rose-700 dark:text-rose-400'
          }`}
        >
          {isIncome ? '+' : '-'}${Number(movement.amount).toFixed(2)}
        </span>
      </div>

      <div className='mt-3 border-t pt-2'>
        <CollapsibleTrigger asChild>
          <button
            type='button'
            className='flex w-full items-center justify-between text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
          >
            <span>{isOpen ? 'Ocultar detalles' : 'Ver detalles'}</span>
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
                Origen
              </span>
              <div className='mt-0.5'>
                {getSourceTypeBadge(movement.sourceType)}
              </div>
            </div>
            <div className='text-right'>
              <span className='block text-[11px] text-muted-foreground'>
                Fecha y hora
              </span>
              <span className='font-medium tabular-nums'>
                {formatMovementDate(movement.createdAt)}
              </span>
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export function FundDetailView({ fundId: propFundId }: FundDetailViewProps) {
  const params = useParams<{ id: string }>();
  const fundId = (params?.id as string) || propFundId || '';
  const { permissions } = usePermissionsStore();
  const canCreateMovement =
    permissions?.[ValidModules.FUNDS]?.includes(
      ValidActions.CREATE_FUND_MOVEMENT
    ) ?? true;

  const [movementDialogOpen, setMovementDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 15;

  useEffect(() => {
    setPageIndex(0);
  }, [debouncedSearch, typeFilter]);

  const {
    data: fund,
    refetch: refetchFund
  } = useQuery({
    queryKey: ['fund', fundId],
    queryFn: () => fundsService.getFundById(fundId),
    enabled: Boolean(fundId)
  });

  const {
    data: movementsData,
    isLoading: loadingMovements,
    refetch: refetchMovements,
    isFetching: isFetchingMovements
  } = useQuery({
    queryKey: ['fund-movements', fundId, typeFilter, debouncedSearch, pageIndex, pageSize],
    queryFn: () =>
      fundsService.getFundMovements(fundId, {
        limit: pageSize,
        offset: pageIndex * pageSize,
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
        search: debouncedSearch || undefined
      }),
    enabled: Boolean(fundId),
    placeholderData: keepPreviousData
  });

  const filteredMovements = useMemo(
    () => movementsData?.data || [],
    [movementsData?.data]
  );
  const totalFilteredCount = movementsData?.count ?? filteredMovements.length;
  const pageCount = Math.max(1, Math.ceil(totalFilteredCount / pageSize));

  const handleRefresh = () => {
    refetchFund();
    refetchMovements();
  };

  const stats = useMemo(() => {
    if (movementsData?.summary) {
      return {
        totalIncomes: movementsData.summary.totalIncomes,
        totalExpenses: movementsData.summary.totalExpenses,
        count: movementsData.summary.totalCount
      };
    }

    let totalIncomes = 0;
    let totalExpenses = 0;

    filteredMovements.forEach((m) => {
      const amt = Number(m.amount || 0);
      if (m.type === 'INCOME') totalIncomes += amt;
      if (m.type === 'EXPENSE') totalExpenses += amt;
    });

    return {
      totalIncomes,
      totalExpenses,
      count: totalFilteredCount
    };
  }, [movementsData?.summary, filteredMovements, totalFilteredCount]);

  const currentBalance = Number(fund?.currentBalance || 0);

  return (
    <PageContainer scrollable>
      <div className='space-y-4 pb-12 sm:space-y-5'>
        {/* Top Header */}
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex items-start gap-3 sm:items-center'>
            <Button
              variant='outline'
              size='icon'
              asChild
              className='mt-0.5 h-9 w-9 shrink-0 sm:mt-0'
              aria-label='Volver a fondos'
            >
              <Link href='/dashboard/funds'>
                <ArrowLeft className='h-4 w-4' />
              </Link>
            </Button>
            <div className='min-w-0'>
              <div className='flex flex-wrap items-center gap-2'>
                <h1 className='text-lg font-bold tracking-tight text-foreground sm:text-2xl'>
                  {fund?.name || 'Kardex del Fondo'}
                </h1>
                <Badge
                  variant='outline'
                  className='gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-xs font-medium text-emerald-700 dark:text-emerald-300'
                >
                  <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                  Activo
                </Badge>
              </div>
              <p className='mt-0.5 text-xs text-muted-foreground'>
                {fund?.description ||
                  'Control de ingresos, egresos y retenciones comunitarias.'}
              </p>
            </div>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <Button
              variant='ghost'
              size='sm'
              onClick={handleRefresh}
              disabled={isFetchingMovements}
              className='h-9 text-xs text-muted-foreground hover:text-foreground'
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${
                  isFetchingMovements ? 'animate-spin' : ''
                }`}
              />
              <span className='hidden sm:inline'>Actualizar</span>
            </Button>

            {canCreateMovement && (
              <Button
                size='sm'
                onClick={() => setMovementDialogOpen(true)}
                className='h-9 flex-1 text-xs sm:flex-initial'
              >
                <Plus className='mr-1.5 h-3.5 w-3.5' />
                Registrar movimiento
              </Button>
            )}
          </div>
        </div>

        {/* Typographic KPI Strip */}
        <div className='grid grid-cols-2 divide-y rounded-xl border bg-card lg:grid-cols-4 lg:divide-x lg:divide-y-0'>
          <div className='min-w-0 space-y-1 border-r p-3.5 sm:p-4 lg:border-r-0'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Saldo disponible
            </span>
            <p className='truncate text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              ${currentBalance.toFixed(2)}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              Balance actual
            </p>
          </div>

          <div className='min-w-0 space-y-1 p-3.5 sm:p-4'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Total ingresos
            </span>
            <p
              className={`truncate text-xl font-bold tracking-tight tabular-nums sm:text-2xl ${
                stats.totalIncomes > 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-foreground'
              }`}
            >
              {stats.totalIncomes > 0 ? '+' : ''}${stats.totalIncomes.toFixed(2)}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              Retenciones y depósitos
            </p>
          </div>

          <div className='min-w-0 space-y-1 border-r p-3.5 sm:p-4 lg:border-r-0'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Total egresos
            </span>
            <p
              className={`truncate text-xl font-bold tracking-tight tabular-nums sm:text-2xl ${
                stats.totalExpenses > 0
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-foreground'
              }`}
            >
              {stats.totalExpenses > 0 ? '-' : ''}$
              {stats.totalExpenses.toFixed(2)}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              Gastos e inversiones
            </p>
          </div>

          <div className='min-w-0 space-y-1 p-3.5 sm:p-4'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Movimientos
            </span>
            <p className='truncate text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              {stats.count}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              En Kardex histórico
            </p>
          </div>
        </div>

        {/* Filter Bar & Search */}
        <div className='rounded-xl border bg-card p-3.5 sm:p-4'>
          <div className='flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center'>
            <Tabs
              value={typeFilter}
              onValueChange={setTypeFilter}
              className='w-full sm:w-auto'
            >
              <TabsList className='grid w-full grid-cols-3 sm:w-auto'>
                <TabsTrigger value='ALL' className='text-xs tabular-nums'>
                  Todos ({stats.count})
                </TabsTrigger>
                <TabsTrigger value='INCOME' className='text-xs'>
                  Ingresos
                </TabsTrigger>
                <TabsTrigger value='EXPENSE' className='text-xs'>
                  Egresos
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className='relative w-full sm:max-w-xs'>
              <Search className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
              <Input
                placeholder='Buscar por concepto...'
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className='h-9 pl-9 text-xs'
              />
            </div>
          </div>
        </div>

        {/* Kardex Movements: Mobile Cards + Desktop Table */}
        {loadingMovements && !movementsData ? (
          <div className='space-y-2.5'>
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className='h-16 w-full rounded-xl' />
            ))}
          </div>
        ) : filteredMovements.length === 0 ? (
          <div className='space-y-2 rounded-xl border border-dashed bg-muted/15 p-10 text-center text-muted-foreground'>
            <div className='mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted/60'>
              <PiggyBank className='h-6 w-6 opacity-70' />
            </div>
            <p className='text-sm font-medium text-foreground'>
              No hay movimientos registrados
            </p>
            <p className='text-xs'>
              Los aportes de colectas o movimientos manuales aparecerán
              reflejados aquí.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className='space-y-2.5 md:hidden'>
              {filteredMovements.map((m) => (
                <MovementMobileCard key={m.movementId} movement={m} />
              ))}
            </div>

            {/* Desktop Table */}
            <div className='hidden overflow-x-auto rounded-xl border bg-card md:block'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/30 hover:bg-muted/30'>
                    <TableHead className='w-[180px] pl-4'>Fecha y hora</TableHead>
                    <TableHead className='w-[115px]'>Tipo</TableHead>
                    <TableHead>Concepto / Detalle</TableHead>
                    <TableHead>Origen</TableHead>
                    <TableHead className='pr-4 text-right'>Monto ($)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMovements.map((m) => {
                    const isIncome = m.type === 'INCOME';

                    return (
                      <TableRow key={m.movementId}>
                        <TableCell className='pl-4 text-xs font-medium text-muted-foreground tabular-nums'>
                          {formatMovementDate(m.createdAt)}
                        </TableCell>
                        <TableCell>
                          {isIncome ? (
                            <Badge
                              variant='outline'
                              className='border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300'
                            >
                              <ArrowDownLeft className='mr-1 h-3 w-3' />
                              Ingreso
                            </Badge>
                          ) : (
                            <Badge
                              variant='outline'
                              className='border-rose-500/30 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300'
                            >
                              <ArrowUpRight className='mr-1 h-3 w-3' />
                              Egreso
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className='text-sm font-medium text-foreground'>
                          {m.concept}
                        </TableCell>
                        <TableCell>{getSourceTypeBadge(m.sourceType)}</TableCell>
                        <TableCell className='pr-4 text-right'>
                          <span
                            className={`text-sm font-bold tabular-nums ${
                              isIncome
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {isIncome ? '+' : '-'}${Number(m.amount).toFixed(2)}
                          </span>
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
                {Math.min((pageIndex + 1) * pageSize, totalFilteredCount)} de{' '}
                {totalFilteredCount}
              </span>
              {pageCount > 1 && (
                <div className='flex items-center gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 px-3 text-xs'
                    onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                    disabled={pageIndex === 0 || isFetchingMovements}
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
                    disabled={pageIndex >= pageCount - 1 || isFetchingMovements}
                  >
                    Siguiente
                  </Button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Create Movement Dialog */}
        <CreateFundMovementDialog
          open={movementDialogOpen}
          onOpenChange={setMovementDialogOpen}
          fund={fund || null}
          fundId={fundId}
          onSuccess={handleRefresh}
        />
      </div>
    </PageContainer>
  );
}
