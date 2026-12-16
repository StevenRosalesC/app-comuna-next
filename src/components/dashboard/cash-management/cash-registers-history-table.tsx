'use client';

import React, { useState, useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import { cashRegisterService } from '@/services/cash-register';
import { CashRegister, PaginatedCashRegistersResponse } from '@/interfaces/cash-register';
import { CashRegistersHistoryTableRowSkeleton } from './cash-registers-history-table-row-skeleton';
import { DataTablePagination } from '@/components/ui/table/data-table-pagination';
import { DateRangePicker } from '@/components/date-range-picker';
import { DateRange } from 'react-day-picker';
import { subDays, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { RotateCw, Eye, Calendar, Receipt, MoreVertical, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

export function CashRegistersHistoryTable() {
  const [pageSize, setPageSize] = useState(10);
  const [pageIndex, setPageIndex] = useState(0);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 90),
    to: new Date()
  });

  const filters = useMemo(() => {
    return {
      limit: pageSize,
      offset: pageIndex * pageSize,
      startDate: dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined,
      endDate: dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined
    };
  }, [pageSize, pageIndex, dateRange]);

  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const toggleCard = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const { data, isLoading, refetch, isFetching } = useQuery<PaginatedCashRegistersResponse, Error>({
    queryKey: ['cashRegistersHistory', filters],
    queryFn: () => cashRegisterService.getCashRegisters(filters),
    placeholderData: keepPreviousData
  });

  const cashRegisters = data?.cashRegisters || [];
  const total = data?.total || 0;
  const pageCount = Math.max(Math.ceil(total / pageSize), 1);

  return (
    <div className='space-y-4'>
      {/* Date Filter Toolbar */}
      <div className='flex flex-col sm:flex-row items-center justify-between gap-3'>
        <div className='flex items-center gap-2 w-full sm:w-auto'>
          <DateRangePicker
            date={dateRange}
            onDateChange={(range) => {
              setDateRange(range);
              setPageIndex(0);
            }}
            className='w-full sm:w-[260px]'
          />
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

      {/* Mobile Card View */}
      <div className='space-y-3 md:hidden'>
        {isLoading ? (
          Array.from({ length: Math.min(pageSize, 5) }).map((_, i) => (
            <div key={i} className='rounded-xl border bg-card p-4 space-y-2.5'>
              <div className='flex items-center justify-between'>
                <Skeleton className='h-4 w-24' />
                <Skeleton className='h-5 w-16 rounded-full' />
              </div>
              <div className='flex items-center justify-between pt-1'>
                <Skeleton className='h-3 w-32' />
                <Skeleton className='h-5 w-20' />
              </div>
            </div>
          ))
        ) : cashRegisters.length > 0 ? (
          cashRegisters.map((register: CashRegister) => {
            const isOpen = !register.closed;
            const initial = Number(register.initialAmount || 0);
            const finalVal = register.finalAmount != null ? Number(register.finalAmount) : null;
            const isExpanded = !!expandedCards[register.cashRegisterId];

            return (
              <Collapsible
                key={register.cashRegisterId}
                open={isExpanded}
                onOpenChange={() => toggleCard(register.cashRegisterId)}
                className='rounded-xl border bg-card p-4'
              >
                <div className='flex items-start justify-between gap-2'>
                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <span className='font-semibold text-sm tabular-nums'>
                        Caja #{register.cashRegisterId}
                      </span>
                      {isOpen ? (
                        <span className='inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400'>
                          <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                          Abierta
                        </span>
                      ) : (
                        <Badge variant='secondary' className='text-[10px]'>
                          Cerrada
                        </Badge>
                      )}
                    </div>
                    <p className='mt-1 flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums'>
                      <Calendar className='h-3.5 w-3.5' />
                      {format(new Date(register.openDate), 'dd/MM/yyyy HH:mm', { locale: es })}
                    </p>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-8 w-8 shrink-0 -mr-1.5 -mt-1'
                        aria-label='Acciones de caja'
                      >
                        <MoreVertical className='h-4 w-4' />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/cash-management/history/${register.cashRegisterId}`}>
                          <Eye className='mr-2 h-4 w-4' />
                          Ver detalles
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className='mt-3 grid grid-cols-2 gap-3 border-t pt-2.5 text-xs'>
                  <div>
                    <span className='text-muted-foreground'>Inicial</span>
                    <p className='font-semibold tabular-nums text-foreground mt-0.5'>
                      ${initial.toFixed(2)}
                    </p>
                  </div>
                  <div className='text-right'>
                    <span className='text-muted-foreground'>Final</span>
                    <p className='font-bold tabular-nums text-foreground mt-0.5'>
                      {finalVal != null ? `$${finalVal.toFixed(2)}` : '-'}
                    </p>
                  </div>
                </div>

                <CollapsibleTrigger asChild>
                  <Button
                    variant='ghost'
                    size='sm'
                    className='mt-2 w-full h-7 text-xs text-muted-foreground hover:text-foreground justify-between px-2'
                  >
                    <span>{isExpanded ? 'Ocultar información' : 'Más información'}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </Button>
                </CollapsibleTrigger>

                <CollapsibleContent className='space-y-1.5 pt-2 text-xs text-muted-foreground border-t mt-1'>
                  {register.openedByUser && (
                    <div className='flex justify-between gap-2'>
                      <span>Abierta por:</span>
                      <span className='font-medium text-foreground text-right'>
                        {register.openedByUser.person.firstName}{' '}
                        {register.openedByUser.person.lastName}
                      </span>
                    </div>
                  )}
                  <div className='flex justify-between gap-2'>
                    <span>Cierre:</span>
                    <span className='font-medium text-foreground tabular-nums text-right'>
                      {register.closeDate
                        ? format(new Date(register.closeDate), 'dd/MM/yyyy HH:mm', { locale: es })
                        : 'En curso'}
                    </span>
                  </div>
                  {register.closedByUser && (
                    <div className='flex justify-between gap-2'>
                      <span>Cerrada por:</span>
                      <span className='font-medium text-foreground text-right'>
                        {register.closedByUser.person.firstName}{' '}
                        {register.closedByUser.person.lastName}
                      </span>
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>
            );
          })
        ) : (
          <div className='rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground'>
            No se encontraron cajas en el rango de fechas seleccionado.
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className='hidden md:block rounded-xl border bg-card overflow-hidden'>
        <Table>
          <TableHeader>
            <TableRow className='bg-muted/40'>
              <TableHead className='font-semibold text-xs'># Caja</TableHead>
              <TableHead className='font-semibold text-xs'>Apertura</TableHead>
              <TableHead className='font-semibold text-xs'>Cierre</TableHead>
              <TableHead className='font-semibold text-xs'>Monto Inicial</TableHead>
              <TableHead className='font-semibold text-xs'>Monto Final</TableHead>
              <TableHead className='font-semibold text-xs'>Estado</TableHead>
              <TableHead className='text-right font-semibold text-xs'>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: pageSize }).map((_, i) => (
                <CashRegistersHistoryTableRowSkeleton key={i} />
              ))
            ) : cashRegisters.length > 0 ? (
              cashRegisters.map((register: CashRegister) => {
                const isOpen = !register.closed;
                const initial = Number(register.initialAmount || 0);
                const finalVal = register.finalAmount != null ? Number(register.finalAmount) : null;

                return (
                  <TableRow key={register.cashRegisterId} className='hover:bg-muted/30'>
                    <TableCell className='font-semibold text-xs'>
                      <div className='flex items-center gap-2'>
                        <Receipt className='h-4 w-4 text-muted-foreground' />
                        <span>#{register.cashRegisterId}</span>
                      </div>
                    </TableCell>

                    <TableCell className='text-xs'>
                      <div className='space-y-0.5'>
                        <div className='flex items-center gap-1.5 text-foreground font-medium tabular-nums'>
                          <Calendar className='h-3.5 w-3.5 text-muted-foreground' />
                          <span>
                            {format(new Date(register.openDate), 'dd/MM/yyyy HH:mm', { locale: es })}
                          </span>
                        </div>
                        {register.openedByUser && (
                          <p className='text-[11px] text-muted-foreground'>
                            Por: {register.openedByUser.person.firstName} {register.openedByUser.person.lastName}
                          </p>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className='text-xs'>
                      {register.closeDate ? (
                        <div className='space-y-0.5'>
                          <div className='flex items-center gap-1.5 text-foreground font-medium tabular-nums'>
                            <Calendar className='h-3.5 w-3.5 text-muted-foreground' />
                            <span>
                              {format(new Date(register.closeDate), 'dd/MM/yyyy HH:mm', { locale: es })}
                            </span>
                          </div>
                          {register.closedByUser && (
                            <p className='text-[11px] text-muted-foreground'>
                              Por: {register.closedByUser.person.firstName} {register.closedByUser.person.lastName}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className='text-xs text-muted-foreground italic'>En curso</span>
                      )}
                    </TableCell>

                    <TableCell className='font-medium text-xs tabular-nums'>
                      ${initial.toFixed(2)}
                    </TableCell>

                    <TableCell className='font-bold text-xs tabular-nums text-foreground'>
                      {finalVal != null ? `$${finalVal.toFixed(2)}` : '-'}
                    </TableCell>

                    <TableCell>
                      {isOpen ? (
                        <span className='inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400'>
                          <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                          Abierta
                        </span>
                      ) : (
                        <Badge variant='secondary' className='text-[10px]'>
                          Cerrada
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className='text-right'>
                      <Button variant='ghost' size='sm' asChild className='h-8 text-xs'>
                        <Link href={`/dashboard/cash-management/history/${register.cashRegisterId}`}>
                          <Eye className='mr-1.5 h-3.5 w-3.5' />
                          Detalles
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} className='h-24 text-center text-xs text-muted-foreground'>
                  No se encontraron cajas en el rango de fechas seleccionado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className='pt-2'>
        <DataTablePagination
          pageIndex={pageIndex}
          pageCount={pageCount}
          pageSize={pageSize}
          isLoading={isLoading}
          onPageIndexChange={setPageIndex}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
}
