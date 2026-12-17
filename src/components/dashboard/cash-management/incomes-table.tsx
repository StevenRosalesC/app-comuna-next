'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { cashRegisterService } from '@/services/cash-register';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Search, X, RotateCw, Trash2, Calendar, Tag, MoreVertical } from 'lucide-react';
import { AlertModal } from '@/components/modal/alert-modal';
import { ResponsiveDataTable } from '@/components/ui/table/responsive-data-table';
import { useDebounce } from '@/hooks/use-debounce';

interface IncomesTableProps {
  onRefresh?: () => void;
}

export function IncomesTable({ onRefresh }: IncomesTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [cancelIncomeId, setCancelIncomeId] = useState<string | null>(null);

  const queryClient = useQueryClient();

  // Get active cash register
  const { data: activeRegister } = useQuery({
    queryKey: ['activeCashRegister'],
    queryFn: cashRegisterService.getActiveRegister
  });

  // Get incomes with filters
  const {
    data: incomesData,
    isLoading,
    refetch,
    isFetching
  } = useQuery({
    queryKey: ['incomes', pageIndex, pageSize, debouncedSearch, activeRegister?.cashRegisterId],
    queryFn: () =>
      cashRegisterService.getIncomes({
        limit: pageSize,
        offset: pageIndex * pageSize,
        cashRegisterId: activeRegister ? Number(activeRegister.cashRegisterId) : undefined
      }),
    enabled: !!activeRegister?.cashRegisterId,
    placeholderData: keepPreviousData
  });

  const incomes = incomesData?.incomes || [];
  const total = incomesData?.total || 0;
  const pageCount = Math.max(Math.ceil(total / pageSize), 1);

  // Filter local incomes by search term if API does not filter on client
  const filteredIncomes = incomes.filter((income: any) => {
    if (!debouncedSearch) return true;
    return (
      income.description?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      income.amount?.toString().includes(debouncedSearch)
    );
  });

  // Cancel income mutation
  const cancelIncomeMutation = useMutation({
    mutationFn: (incomeId: string) => cashRegisterService.cancelIncome(incomeId),
    onSuccess: () => {
      toast.success('Ingreso anulado exitosamente');
      queryClient.invalidateQueries({ queryKey: ['incomes'] });
      queryClient.invalidateQueries({ queryKey: ['activeCashRegister'] });
      setCancelIncomeId(null);
      onRefresh?.();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Error al anular el ingreso');
    }
  });

  return (
    <div className='space-y-4'>
      {/* Search & Refresh Toolbar */}
      <div className='flex flex-col sm:flex-row items-center justify-between gap-3'>
        <div className='relative w-full sm:w-80'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
          <Input
            placeholder='Buscar ingreso por descripción o monto...'
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPageIndex(0);
            }}
            className='pl-9 pr-8 h-9 text-xs sm:text-sm'
          />
          {searchTerm && (
            <Button
              variant='ghost'
              size='icon'
              onClick={() => setSearchTerm('')}
              className='absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground'
            >
              <X className='h-3.5 w-3.5' />
            </Button>
          )}
        </div>

        <div className='flex items-center gap-2 w-full sm:w-auto justify-end'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => refetch()}
            disabled={isFetching}
            className='h-9 text-xs'
          >
            <RotateCw className={`mr-2 h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Recargar
          </Button>
        </div>
      </div>

      <ResponsiveDataTable<any>
        data={filteredIncomes}
        getRowKey={(income) => income.incomeId}
        isLoading={isLoading}
        skeletonCount={pageSize}
        emptyMessage='No se encontraron ingresos registrados en esta sesión.'
        columns={[
          {
            id: 'description',
            header: 'Descripción',
            headerClassName: 'font-semibold text-xs',
            cellClassName: 'font-medium text-xs text-foreground',
            cell: (income) => income.description
          },
          {
            id: 'date',
            header: 'Fecha',
            headerClassName: 'font-semibold text-xs',
            cellClassName: 'text-xs text-muted-foreground tabular-nums',
            cell: (income) => (
              <div className='flex items-center gap-1.5'>
                <Calendar className='h-3.5 w-3.5 text-muted-foreground' />
                <span>
                  {income.incomeDate
                    ? format(new Date(income.incomeDate), 'dd/MM/yyyy', { locale: es })
                    : '-'}
                </span>
              </div>
            )
          },
          {
            id: 'category',
            header: 'Categoría',
            headerClassName: 'font-semibold text-xs',
            cellClassName: 'text-xs',
            cell: (income) =>
              income.expense_code ? (
                <Badge variant='outline' className='text-[10px] font-mono'>
                  <Tag className='h-3 w-3 mr-1 text-muted-foreground' />
                  {income.expense_code}
                </Badge>
              ) : (
                <span className='text-muted-foreground text-xs'>-</span>
              )
          },
          {
            id: 'amount',
            header: 'Monto',
            headerClassName: 'font-semibold text-xs',
            cellClassName: 'font-bold text-xs tabular-nums text-emerald-600 dark:text-emerald-400',
            cell: (income) => `+$${Number(income.amount).toFixed(2)}`
          },
          {
            id: 'status',
            header: 'Estado',
            headerClassName: 'font-semibold text-xs',
            cell: (income) => (
              <Badge
                variant={income.status === false ? 'destructive' : 'outline'}
                className='text-[10px]'
              >
                {income.status === false ? 'Anulado' : 'Registrado'}
              </Badge>
            )
          },
          {
            id: 'actions',
            header: 'Acciones',
            headerClassName: 'text-right font-semibold text-xs',
            cellClassName: 'text-right',
            cell: (income) =>
              income.status !== false ? (
                <Button
                  variant='ghost'
                  size='icon'
                  onClick={() => setCancelIncomeId(income.incomeId)}
                  title='Anular ingreso'
                  className='h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10'
                >
                  <Trash2 className='h-4 w-4' />
                </Button>
              ) : null
          }
        ]}
        renderMobileSkeleton={(i) => (
          <div key={i} className='rounded-xl border bg-card p-4 space-y-2.5'>
            <div className='flex items-center justify-between'>
              <Skeleton className='h-4 w-40' />
              <Skeleton className='h-5 w-16 rounded-full' />
            </div>
            <div className='flex items-center justify-between pt-1'>
              <Skeleton className='h-3 w-24' />
              <Skeleton className='h-5 w-16' />
            </div>
          </div>
        )}
        renderMobileCard={(income) => {
          const isCancelled = income.status === false;
          return (
            <div key={income.incomeId} className='rounded-xl border bg-card p-4'>
              <div className='flex items-start justify-between gap-2'>
                <div className='min-w-0 flex-1'>
                  <p className='text-sm font-medium text-foreground break-words'>
                    {income.description}
                  </p>
                  <div className='mt-1.5 flex flex-wrap items-center gap-2'>
                    <Badge
                      variant={isCancelled ? 'destructive' : 'outline'}
                      className='text-[10px]'
                    >
                      {isCancelled ? 'Anulado' : 'Registrado'}
                    </Badge>
                    {income.expense_code && (
                      <Badge variant='outline' className='text-[10px] font-mono'>
                        <Tag className='h-3 w-3 mr-1 text-muted-foreground' />
                        {income.expense_code}
                      </Badge>
                    )}
                  </div>
                </div>

                {!isCancelled && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-8 w-8 shrink-0 -mr-1.5 -mt-1'
                        aria-label='Acciones de ingreso'
                      >
                        <MoreVertical className='h-4 w-4' />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                      <DropdownMenuItem
                        className='text-destructive focus:text-destructive'
                        onClick={() => setCancelIncomeId(income.incomeId)}
                      >
                        <Trash2 className='mr-2 h-4 w-4' />
                        Anular ingreso
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>

              <div className='mt-3 flex items-center justify-between border-t pt-2.5 text-xs'>
                <span className='flex items-center gap-1.5 text-muted-foreground tabular-nums'>
                  <Calendar className='h-3.5 w-3.5' />
                  {income.incomeDate
                    ? format(new Date(income.incomeDate), 'dd/MM/yyyy', { locale: es })
                    : '-'}
                </span>
                <span className='text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400'>
                  +${Number(income.amount).toFixed(2)}
                </span>
              </div>
            </div>
          );
        }}
        pagination={{
          pageIndex,
          pageCount,
          pageSize,
          onPageIndexChange: setPageIndex,
          onPageSizeChange: setPageSize
        }}
      />

      {/* Cancel Confirmation Modal */}
      <AlertModal
        isOpen={!!cancelIncomeId}
        onClose={() => setCancelIncomeId(null)}
        onConfirm={() => {
          if (cancelIncomeId) {
            cancelIncomeMutation.mutate(cancelIncomeId);
          }
        }}
        loading={cancelIncomeMutation.isPending}
        confirmText='Anular Ingreso'
        cancelText='Cancelar'
        title='¿Estás seguro de anular este ingreso?'
        description='Esta acción descontará el monto de la caja activa y quedará registrada en la auditoría.'
      />
    </div>
  );
}