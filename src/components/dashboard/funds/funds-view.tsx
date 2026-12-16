'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import {
  PiggyBank,
  Plus,
  ArrowRight,
  MoreVertical,
  RefreshCw
} from 'lucide-react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { fundsService } from '@/services/funds';
import { CreateFundDialog } from './create-fund-dialog';
import { CreateFundMovementDialog } from './create-fund-movement-dialog';
import { Fund } from '@/interfaces/funds';
import { usePermissionsStore } from '@/store/permissionsStore';
import { ValidModules, ValidActions } from '@/constants/permissions';

export function FundsView() {
  const { permissions } = usePermissionsStore();
  const canCreateFund =
    permissions?.[ValidModules.FUNDS]?.includes(ValidActions.CREATE_FUND) ??
    true;
  const canCreateMovement =
    permissions?.[ValidModules.FUNDS]?.includes(
      ValidActions.CREATE_FUND_MOVEMENT
    ) ?? true;

  const [createFundOpen, setCreateFundOpen] = useState(false);
  const [movementDialogOpen, setMovementDialogOpen] = useState(false);
  const [selectedFundForMovement, setSelectedFundForMovement] =
    useState<Fund | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 10;

  const {
    data: fundsResponse,
    isLoading,
    isFetching,
    refetch
  } = useQuery({
    queryKey: ['funds-list', pageIndex, pageSize],
    queryFn: () =>
      fundsService.getFundsPaginated({
        limit: pageSize,
        offset: pageIndex * pageSize
      }),
    placeholderData: keepPreviousData
  });

  const funds = useMemo(() => fundsResponse?.data || [], [fundsResponse?.data]);
  const totalCount = fundsResponse?.count ?? funds.length;
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));

  const stats = useMemo(() => {
    if (fundsResponse?.summary) {
      return fundsResponse.summary;
    }
    const totalBalance = funds.reduce(
      (acc, f) => acc + Number(f.currentBalance || 0),
      0
    );
    const totalMovements = funds.reduce(
      (acc, f) => acc + Number(f.movementsCount || 0),
      0
    );

    return {
      totalBalance,
      fundsCount: totalCount,
      totalMovements
    };
  }, [fundsResponse?.summary, funds, totalCount]);

  const handleOpenMovement = (fund: Fund) => {
    setSelectedFundForMovement(fund);
    setMovementDialogOpen(true);
  };

  return (
    <PageContainer scrollable>
      <div className='space-y-4 pb-12 sm:space-y-5'>
        {/* Header */}
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <Heading
            title='Fondos Comunitarios'
            description='Administración de fondos permanentes, balances y Kardex de movimientos.'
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

            {canCreateFund && (
              <Button
                size='sm'
                onClick={() => setCreateFundOpen(true)}
                className='h-9 text-xs'
              >
                <Plus className='mr-1.5 h-3.5 w-3.5' />
                Nuevo Fondo
              </Button>
            )}
          </div>
        </div>

        {/* Typographic KPI Strip */}
        <div className='grid grid-cols-1 divide-y rounded-xl border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0'>
          <div className='min-w-0 space-y-1 p-3.5 sm:p-4'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Saldo total comunitario
            </span>
            <p className='text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              ${stats.totalBalance.toFixed(2)}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              Suma de fondos activos
            </p>
          </div>

          <div className='min-w-0 space-y-1 p-3.5 sm:p-4'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Fondos activos
            </span>
            <p className='text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              {stats.fundsCount}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              Registrados en la comuna
            </p>
          </div>

          <div className='min-w-0 space-y-1 p-3.5 sm:p-4'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Operaciones en Kardex
            </span>
            <p className='text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              {stats.totalMovements}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              Ingresos y egresos totales
            </p>
          </div>
        </div>

        {/* Content: Mobile Cards + Desktop Table */}
        {isLoading && !fundsResponse ? (
          <div className='space-y-2.5'>
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className='h-20 w-full rounded-xl' />
            ))}
          </div>
        ) : funds.length === 0 ? (
          <div className='space-y-3 rounded-xl border border-dashed bg-muted/15 p-10 text-center text-muted-foreground'>
            <div className='mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted/60'>
              <PiggyBank className='h-6 w-6 opacity-70' />
            </div>
            <h3 className='text-sm font-semibold text-foreground sm:text-base'>
              No hay fondos comunitarios registrados
            </h3>
            <p className='mx-auto max-w-sm text-xs'>
              Crea el primer fondo (ej: Fondo Común) para empezar a recibir
              retenciones de colectas solidarias.
            </p>
            {canCreateFund && (
              <Button
                variant='outline'
                size='sm'
                onClick={() => setCreateFundOpen(true)}
                className='mt-2'
              >
                <Plus className='mr-1.5 h-3.5 w-3.5' />
                Crear Fondo Común
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className='space-y-2.5 md:hidden'>
              {funds.map((fund) => {
                const balance = Number(fund.currentBalance || 0);

                return (
                  <div
                    key={fund.fundId}
                    className='space-y-3 rounded-xl border bg-card p-3.5 shadow-sm'
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <div className='min-w-0 flex-1'>
                        <Link
                          href={`/dashboard/funds/${fund.fundId}`}
                          className='block truncate text-sm font-semibold text-foreground hover:underline'
                        >
                          {fund.name}
                        </Link>
                        <p className='mt-0.5 line-clamp-2 text-xs text-muted-foreground'>
                          {fund.description || 'Fondo permanente de la comuna.'}
                        </p>
                      </div>

                      <div className='flex shrink-0 items-center gap-1'>
                        <Badge
                          variant='outline'
                          className='gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-[11px] font-medium text-emerald-700 dark:text-emerald-300'
                        >
                          <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                          Activo
                        </Badge>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type='button'
                              variant='ghost'
                              size='icon'
                              className='h-8 w-8'
                              aria-label='Acciones del fondo'
                            >
                              <MoreVertical className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end' className='w-48'>
                            <DropdownMenuItem asChild>
                              <Link href={`/dashboard/funds/${fund.fundId}`}>
                                <ArrowRight className='mr-2 h-4 w-4' />
                                Ver Kardex
                              </Link>
                            </DropdownMenuItem>
                            {canCreateMovement && (
                              <DropdownMenuItem
                                onClick={() => handleOpenMovement(fund)}
                              >
                                <Plus className='mr-2 h-4 w-4' />
                                Registrar movimiento
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    <div className='flex items-center justify-between border-t pt-2.5 text-xs'>
                      <span className='text-muted-foreground tabular-nums'>
                        {fund.movementsCount || 0} movimientos
                      </span>
                      <div className='text-right'>
                        <span className='mr-1.5 text-[11px] text-muted-foreground'>
                          Saldo:
                        </span>
                        <span className='text-sm font-bold text-emerald-700 tabular-nums dark:text-emerald-400'>
                          ${balance.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className='hidden overflow-x-auto rounded-xl border bg-card md:block'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/30 hover:bg-muted/30'>
                    <TableHead>Fondo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className='text-right'>Movimientos</TableHead>
                    <TableHead className='text-right'>Saldo actual</TableHead>
                    <TableHead className='text-right'>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {funds.map((fund) => {
                    const balance = Number(fund.currentBalance || 0);

                    return (
                      <TableRow key={fund.fundId}>
                        <TableCell className='max-w-[340px]'>
                          <Link
                            href={`/dashboard/funds/${fund.fundId}`}
                            className='block truncate font-semibold text-foreground hover:underline'
                          >
                            {fund.name}
                          </Link>
                          <p className='truncate text-xs text-muted-foreground'>
                            {fund.description ||
                              'Fondo permanente de la comuna.'}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant='outline'
                            className='gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-[11px] font-medium text-emerald-700 dark:text-emerald-300'
                          >
                            <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                            Activo
                          </Badge>
                        </TableCell>
                        <TableCell className='text-right text-xs text-muted-foreground tabular-nums'>
                          {fund.movementsCount || 0}
                        </TableCell>
                        <TableCell className='text-right font-bold text-emerald-700 tabular-nums dark:text-emerald-400'>
                          ${balance.toFixed(2)}
                        </TableCell>
                        <TableCell className='text-right'>
                          <div className='flex items-center justify-end gap-1.5'>
                            <Button
                              asChild
                              variant='outline'
                              size='sm'
                              className='h-8 text-xs font-medium'
                            >
                              <Link href={`/dashboard/funds/${fund.fundId}`}>
                                Ver Kardex
                                <ArrowRight className='ml-1.5 h-3.5 w-3.5' />
                              </Link>
                            </Button>

                            {canCreateMovement && (
                              <Button
                                size='sm'
                                onClick={() => handleOpenMovement(fund)}
                                className='h-8 px-2.5 text-xs'
                                title='Registrar movimiento'
                                aria-label={`Registrar movimiento en ${fund.name}`}
                              >
                                <Plus className='h-3.5 w-3.5' />
                              </Button>
                            )}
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

        {/* Create Fund Dialog */}
        <CreateFundDialog
          open={createFundOpen}
          onOpenChange={setCreateFundOpen}
          onSuccess={() => refetch()}
        />

        {/* Create Movement Dialog */}
        <CreateFundMovementDialog
          open={movementDialogOpen}
          onOpenChange={setMovementDialogOpen}
          fund={selectedFundForMovement}
          onSuccess={() => refetch()}
        />
      </div>
    </PageContainer>
  );
}
