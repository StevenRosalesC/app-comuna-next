'use client';

import React, { useState, useMemo } from 'react';
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { invoicingService } from '@/services/invoicing';
import { CashRegisterInvoicesTableRowSkeleton } from './cash-register-invoices-table-row-skeleton';
import { DataTablePagination } from '@/components/ui/table/data-table-pagination';
import { DateRangePicker } from '@/components/date-range-picker';
import { DateRange } from 'react-day-picker';
import { subDays } from 'date-fns';
import { InvoiceDetailsDialog } from '@/components/dashboard/members/invoice-details-dialog';
import { Icons } from '@/components/icons';
import { Eye, MoreVertical, RefreshCw, Trash } from 'lucide-react';
import { usePermission } from '@/hooks/usePermission';
import { ValidActions, ValidModules } from '@/constants/permissions';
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
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

interface CashRegisterInvoicesTableProps {
  cashRegisterId: string;
  canCancelInvoice?: boolean;
  onDeleteInvoice?: () => void;
}

export function CashRegisterInvoicesTable({
  cashRegisterId,
  canCancelInvoice = false,
  onDeleteInvoice = () => { },
}: CashRegisterInvoicesTableProps) {
  const [pageSize, setPageSize] = useState(5);
  const [pageIndex, setPageIndex] = useState(0);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date()
  });
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState('');
  const [invoiceToCancel, setInvoiceToCancel] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const hasCancelInvoicePermission = usePermission(ValidModules.CASH_MANAGEMENT, [
    ValidActions.CANCEL_INVOICE
  ]);

  React.useEffect(() => {
    setPageIndex(0);
  }, [dateRange]);

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['cashRegisterInvoices', { pageIndex, pageSize, dateRange }],
    queryFn: () =>
      invoicingService.getInvoicesByCashRegisterId({
        cashRegisterId,
        limit: pageSize,
        offset: pageIndex * pageSize,
        startDate: dateRange?.from?.toISOString().split('T')[0],
        endDate: dateRange?.to?.toISOString().split('T')[0]
      }),
    placeholderData: keepPreviousData
  });

  const cancelInvoiceMutation = useMutation({
    mutationFn: ({ invoiceId, reason }: { invoiceId: string; reason: string }) =>
      invoicingService.cancelInvoice(invoiceId, { reason }),
    onSuccess: () => {
      toast.success('Factura cancelada correctamente');
      queryClient.invalidateQueries({ queryKey: ['cashRegisterInvoices'] });
      setCancelReason('');
      setInvoiceToCancel(null);
      onDeleteInvoice();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Error al cancelar la factura');
    }
  });

  const invoices = useMemo(() => data?.invoices ?? [], [data]);
  const totalCount = useMemo(() => data?.total ?? 0, [data]);
  const pageCount = useMemo(
    () => Math.ceil(totalCount / pageSize),
    [totalCount, pageSize]
  );

  const canCancelInvoiceById = (invoice: any) => {
    if (!hasCancelInvoicePermission || !canCancelInvoice) return false;

    // Check if invoice is already cancelled
    if (invoice.invoiceStatus === 0) return false;

    // Check if invoice is within 48 hours
    const invoiceDate = new Date(invoice.invoiceDate);
    const now = new Date();
    const hoursDiff = (now.getTime() - invoiceDate.getTime()) / (1000 * 60 * 60);

    return hoursDiff <= 48;
  };

  const handleCancelInvoice = () => {
    if (invoiceToCancel) {
      cancelInvoiceMutation.mutate({
        invoiceId: invoiceToCancel,
        reason: cancelReason
      });
    }
  };

  if (isError) {
    toast.error('Error al cargar las facturas de la caja.');
    return (
      <CardContent>
        <p>No se pudo cargar el historial de facturas.</p>
      </CardContent>
    );
  }

  return (
    <>
      <Card className='mt-6'>
        <CardHeader>
          <CardTitle>Facturas de la Caja</CardTitle>
          <CardDescription>
            Estas son las facturas registradas en la caja activa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className='mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
            <div className='flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto'>
              <DateRangePicker
                date={dateRange}
                onDateChange={setDateRange}
                className='w-full sm:w-[260px]'
              />
              <Button
                variant='outline'
                size='icon'
                onClick={() => refetch()}
                disabled={isRefetching || isLoading}
                className='self-end sm:self-auto shrink-0'
                title='Recargar facturas'
              >
                {isRefetching || isLoading ? (
                  <Icons.spinner className='h-4 w-4 animate-spin' />
                ) : (
                  <RefreshCw className='h-4 w-4' />
                )}
              </Button>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className='space-y-3 md:hidden'>
            {isLoading ? (
              Array.from({ length: pageSize }).map((_, i) => (
                <div key={i} className='rounded-xl border bg-card p-4 space-y-2.5'>
                  <div className='flex items-center justify-between'>
                    <Skeleton className='h-4 w-24' />
                    <Skeleton className='h-5 w-16 rounded-full' />
                  </div>
                  <Skeleton className='h-4 w-40' />
                  <div className='flex items-center justify-between pt-1'>
                    <Skeleton className='h-5 w-16' />
                    <Skeleton className='h-3 w-20' />
                  </div>
                </div>
              ))
            ) : invoices.length > 0 ? (
              invoices.map((invoice) => {
                const isCancelled = invoice.invoiceStatus === 0;
                const allowCancel = canCancelInvoiceById(invoice);
                return (
                  <div
                    key={invoice.invoiceId}
                    className='rounded-xl border bg-card p-4 transition-colors'
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <div className='min-w-0 flex-1'>
                        <div className='flex items-center gap-2 flex-wrap'>
                          <span className='font-semibold text-sm tabular-nums'>
                            #{invoice.invoiceId}
                          </span>
                          <Badge variant={isCancelled ? 'destructive' : 'default'}>
                            {isCancelled ? 'Cancelada' : 'Activa'}
                          </Badge>
                        </div>
                        <p className='mt-1 text-sm font-medium text-foreground truncate'>
                          {invoice.member.person.firstName}{' '}
                          {invoice.member.person.lastName}
                        </p>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 shrink-0 -mr-1.5 -mt-1'
                            aria-label='Acciones de factura'
                          >
                            <MoreVertical className='h-4 w-4' />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end'>
                          <DropdownMenuItem
                            onClick={() => setSelectedInvoiceId(invoice.invoiceId)}
                          >
                            <Eye className='mr-2 h-4 w-4' />
                            Ver detalles
                          </DropdownMenuItem>
                          {allowCancel && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className='text-destructive focus:text-destructive'
                                onClick={() => setInvoiceToCancel(invoice.invoiceId)}
                              >
                                <Trash className='mr-2 h-4 w-4' />
                                Cancelar factura
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className='mt-3 flex items-center justify-between border-t pt-2.5 text-xs'>
                      <span className='text-muted-foreground tabular-nums'>
                        {new Date(invoice.invoiceDate).toLocaleDateString()}
                      </span>
                      <span className='text-base font-bold tabular-nums text-foreground'>
                        ${invoice.totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className='rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground'>
                No hay facturas en el rango de fechas seleccionado.
              </div>
            )}
          </div>

          {/* Desktop Table View */}
          <div className='hidden md:block rounded-md border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead># Factura</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Monto Pagado</TableHead>
                  <TableHead>Comunero</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className='text-right'>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: pageSize }).map((_, i) => (
                    <CashRegisterInvoicesTableRowSkeleton key={i} />
                  ))
                  : invoices.length > 0
                    ? invoices.map((invoice) => (
                      <TableRow key={invoice.invoiceId}>
                        <TableCell className='font-medium tabular-nums'>
                          #{invoice.invoiceId}
                        </TableCell>
                        <TableCell className='tabular-nums'>
                          {new Date(invoice.invoiceDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell className='tabular-nums font-medium'>
                          ${invoice.totalAmount.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {invoice.member.person.firstName}{' '}
                          {invoice.member.person.lastName}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={invoice.invoiceStatus === 0 ? 'destructive' : 'default'}
                          >
                            {invoice.invoiceStatus === 0 ? 'Cancelada' : 'Activa'}
                          </Badge>
                        </TableCell>
                        <TableCell className='text-right'>
                          <div className='flex items-center justify-end gap-2'>
                            {canCancelInvoiceById(invoice) && (
                              <Button
                                variant='destructive'
                                size='sm'
                                onClick={() => setInvoiceToCancel(invoice.invoiceId)}
                                title='Cancelar factura'
                              >
                                <Trash className='h-4 w-4' />
                              </Button>
                            )}
                            <Button
                              variant='outline'
                              size='sm'
                              onClick={() =>
                                setSelectedInvoiceId(invoice.invoiceId)
                              }
                              title='Ver detalles'
                            >
                              <Eye className='h-4 w-4' />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                    : (
                      <TableRow>
                        <TableCell colSpan={6} className='h-24 text-center'>
                          No hay facturas en el rango de fechas seleccionado.
                        </TableCell>
                      </TableRow>
                    )}
              </TableBody>
            </Table>
          </div>
          <div className='mt-4'>
            <DataTablePagination
              pageIndex={pageIndex}
              pageCount={pageCount}
              pageSize={pageSize}
              isLoading={isLoading}
              onPageIndexChange={setPageIndex}
              onPageSizeChange={setPageSize}
            />
          </div>
        </CardContent>
      </Card>

      <AlertDialog
        open={invoiceToCancel !== null}
        onOpenChange={(open) => {
          if (!open) {
            setInvoiceToCancel(null);
            setCancelReason('');
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Cancelar factura #{invoiceToCancel}?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div>
                <p>
                  Esta acción cancelará la factura y revertirá todos los pagos asociados.
                  Solo se pueden cancelar facturas dentro de las primeras 48 horas.
                </p>
                <div className='mt-4'>
                  <label className='text-sm font-medium text-foreground'>
                    Motivo de cancelación (opcional):
                  </label>
                  <Textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder='Especifica el motivo de la cancelación...'
                    className='mt-2'
                    maxLength={500}
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelInvoice}
              disabled={cancelInvoiceMutation.isPending}
            >
              {cancelInvoiceMutation.isPending ? 'Cancelando...' : 'Confirmar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <InvoiceDetailsDialog
        invoiceId={selectedInvoiceId}
        open={selectedInvoiceId !== null}
        onOpenChange={() => setSelectedInvoiceId(null)}
      />
    </>
  );
}
