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
import { Expense, GetExpensesParams, PaginatedExpensesResponse } from '@/interfaces/cash-register';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Search, X, RotateCw, Trash2, Calendar, Tag, MoreVertical } from 'lucide-react';
import { AlertModal } from '@/components/modal/alert-modal';
import { ResponsiveDataTable } from '@/components/ui/table/responsive-data-table';
import { useDebounce } from '@/hooks/use-debounce';

interface ExpensesTableProps {
  onRefresh?: () => void;
}

export function ExpensesTable({ onRefresh }: ExpensesTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [cancelExpenseId, setCancelExpenseId] = useState<string | null>(null);

  const queryClient = useQueryClient();

  const filters: GetExpensesParams = {
    limit: pageSize,
    offset: pageIndex * pageSize
  };

  // Fetch expenses
  const {
    data: expensesData,
    isLoading,
    refetch,
    isFetching
  } = useQuery<PaginatedExpensesResponse, Error>({
    queryKey: ['expenses', filters],
    queryFn: () => cashRegisterService.getExpenses(filters),
    placeholderData: keepPreviousData
  });

  const expenses = expensesData?.expenses || [];
  const total = expensesData?.total || 0;
  const pageCount = Math.max(Math.ceil(total / pageSize), 1);

  // Filter expenses by search term
  const filteredExpenses = expenses.filter((expense: Expense) => {
    if (!debouncedSearch) return true;
    return (
      expense.description?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      expense.amount?.toString().includes(debouncedSearch)
    );
  });

  // Cancel expense mutation
  const cancelExpenseMutation = useMutation({
    mutationFn: (expenseId: string) => cashRegisterService.cancelExpense(expenseId),
    onSuccess: () => {
      toast.success('Gasto cancelado exitosamente');
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['activeCashRegister'] });
      setCancelExpenseId(null);
      onRefresh?.();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Error al cancelar el gasto');
    }
  });

  return (
    <div className='space-y-4'>
      {/* Search & Refresh Toolbar */}
      <div className='flex flex-col sm:flex-row items-center justify-between gap-3'>
        <div className='relative w-full sm:w-80'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
          <Input
            placeholder='Buscar gasto por descripción o monto...'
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

      <ResponsiveDataTable<Expense>
        data={filteredExpenses}
        getRowKey={(expense) => expense.expenseId}
        isLoading={isLoading}
        skeletonCount={pageSize}
        emptyMessage='No se encontraron gastos registrados.'
        columns={[
          {
            id: 'description',
            header: 'Descripción',
            headerClassName: 'font-semibold text-xs',
            cellClassName: 'font-medium text-xs text-foreground',
            cell: (expense) => expense.description
          },
          {
            id: 'date',
            header: 'Fecha',
            headerClassName: 'font-semibold text-xs',
            cellClassName: 'text-xs text-muted-foreground tabular-nums',
            cell: (expense) => (
              <div className='flex items-center gap-1.5'>
                <Calendar className='h-3.5 w-3.5 text-muted-foreground' />
                <span>
                  {expense.expenseDate
                    ? format(new Date(expense.expenseDate), 'dd/MM/yyyy', { locale: es })
                    : '-'}
                </span>
              </div>
            )
          },
          {
            id: 'cashRegister',
            header: 'Caja',
            headerClassName: 'font-semibold text-xs',
            cellClassName: 'text-xs',
            cell: (expense) =>
              expense.cashRegister?.cashRegisterName ? (
                <Badge variant='outline' className='text-[10px]'>
                  <Tag className='h-3 w-3 mr-1 text-muted-foreground' />
                  {expense.cashRegister.cashRegisterName}
                </Badge>
              ) : (
                <span className='text-muted-foreground text-xs'>-</span>
              )
          },
          {
            id: 'amount',
            header: 'Monto',
            headerClassName: 'font-semibold text-xs',
            cellClassName: 'font-bold text-xs tabular-nums text-rose-600 dark:text-rose-400',
            cell: (expense) => `-$${Number(expense.amount).toFixed(2)}`
          },
          {
            id: 'status',
            header: 'Estado',
            headerClassName: 'font-semibold text-xs',
            cell: (expense) => (
              <Badge
                variant={expense.status === false ? 'destructive' : 'outline'}
                className='text-[10px]'
              >
                {expense.status === false ? 'Cancelado' : 'Registrado'}
              </Badge>
            )
          },
          {
            id: 'actions',
            header: 'Acciones',
            headerClassName: 'text-right font-semibold text-xs',
            cellClassName: 'text-right',
            cell: (expense) =>
              expense.status !== false ? (
                <Button
                  variant='ghost'
                  size='icon'
                  onClick={() => setCancelExpenseId(expense.expenseId)}
                  title='Cancelar gasto'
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
        renderMobileCard={(expense) => {
          const isCancelled = expense.status === false;
          return (
            <div key={expense.expenseId} className='rounded-xl border bg-card p-4'>
              <div className='flex items-start justify-between gap-2'>
                <div className='min-w-0 flex-1'>
                  <p className='text-sm font-medium text-foreground break-words'>
                    {expense.description}
                  </p>
                  <div className='mt-1.5 flex flex-wrap items-center gap-2'>
                    <Badge
                      variant={isCancelled ? 'destructive' : 'outline'}
                      className='text-[10px]'
                    >
                      {isCancelled ? 'Cancelado' : 'Registrado'}
                    </Badge>
                    {expense.cashRegister?.cashRegisterName && (
                      <Badge variant='outline' className='text-[10px]'>
                        <Tag className='h-3 w-3 mr-1 text-muted-foreground' />
                        {expense.cashRegister.cashRegisterName}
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
                        aria-label='Acciones de gasto'
                      >
                        <MoreVertical className='h-4 w-4' />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                      <DropdownMenuItem
                        className='text-destructive focus:text-destructive'
                        onClick={() => setCancelExpenseId(expense.expenseId)}
                      >
                        <Trash2 className='mr-2 h-4 w-4' />
                        Cancelar gasto
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>

              <div className='mt-3 flex items-center justify-between border-t pt-2.5 text-xs'>
                <span className='flex items-center gap-1.5 text-muted-foreground tabular-nums'>
                  <Calendar className='h-3.5 w-3.5' />
                  {expense.expenseDate
                    ? format(new Date(expense.expenseDate), 'dd/MM/yyyy', { locale: es })
                    : '-'}
                </span>
                <span className='text-base font-bold tabular-nums text-rose-600 dark:text-rose-400'>
                  -${Number(expense.amount).toFixed(2)}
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
        isOpen={!!cancelExpenseId}
        onClose={() => setCancelExpenseId(null)}
        onConfirm={() => {
          if (cancelExpenseId) {
            cancelExpenseMutation.mutate(cancelExpenseId);
          }
        }}
        loading={cancelExpenseMutation.isPending}
        confirmText='Cancelar Gasto'
        cancelText='Volver'
        title='¿Estás seguro de cancelar este gasto?'
        description='Esta acción anulará el egreso y reintegrará el importe a la caja activa.'
      />
    </div>
  );
}