'use client';

import React, { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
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
import { invoicingService } from '@/services/invoicing';
import {
  receiptsService,
  DetailedReceiptHistoryItem
} from '@/services/receipts';
import { useMemberQueries } from '@/hooks/use-member-queries';
import { InvoiceHistoryTableRowSkeleton } from './invoice-history-table-row-skeleton';
import { DataTablePagination } from '@/components/ui/table/data-table-pagination';
import { DateRangePicker } from '@/components/date-range-picker';
import { DateRange } from 'react-day-picker';
import { subDays } from 'date-fns';
import { InvoiceDetailsDialog } from './invoice-details-dialog';
import { Icons } from '@/components/icons';
import {
  RefreshCw,
  Download,
  Mail,
  FileText,
  MoreHorizontal,
  MoreVertical,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';

interface PaymentHistoryTableProps {
  memberId: string;
}

export function PaymentHistoryTable({ memberId }: PaymentHistoryTableProps) {
  const { invalidateMemberInvoicesQueries } = useMemberQueries(memberId);
  const [pageSize, setPageSize] = useState(5);
  const [pageIndex, setPageIndex] = useState(0);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 365),
    to: new Date()
  });
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(
    null
  );
  const [resendDialogOpen, setResendDialogOpen] = useState(false);
  const [invoiceToResend, setInvoiceToResend] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  React.useEffect(() => {
    setPageIndex(0);
  }, [dateRange]);

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['memberInvoices', { memberId, pageIndex, pageSize, dateRange }],
    queryFn: () =>
      invoicingService.getInvoicesByMemberId({
        memberId,
        limit: pageSize,
        offset: pageIndex * pageSize,
        startDate: dateRange?.from?.toISOString().split('T')[0],
        endDate: dateRange?.to?.toISOString().split('T')[0],
        includeDetails: true
      })
  });

  const { data: detailedReceipts } = useQuery({
    queryKey: ['detailedReceipts', memberId, pageIndex, pageSize],
    queryFn: () =>
      receiptsService.getDetailedReceiptHistory({
        memberId,
        limit: pageSize,
        offset: pageIndex * pageSize
      }),
    enabled: !!memberId
  });

  const resendReceiptMutation = useMutation({
    mutationFn: receiptsService.resendReceipt,
    onSuccess: (response) => {
      if (response.success) {
        toast.success('Recibo reenviado exitosamente por email');
      } else {
        toast.warning(response.message);
      }
      setResendDialogOpen(false);
      setInvoiceToResend(null);

      // Invalidate invoice-related queries to refresh data
      invalidateMemberInvoicesQueries();
    },
    onError: () => {
      toast.error('Error al reenviar el recibo');
      setResendDialogOpen(false);
      setInvoiceToResend(null);
    }
  });

  const invoices = useMemo(() => data?.invoices ?? [], [data]);
  const totalCount = useMemo(() => data?.total ?? 0, [data]);
  const pageCount = useMemo(
    () => Math.ceil(totalCount / pageSize),
    [totalCount, pageSize]
  );

  const handleDownloadReceipt = async (invoiceId: string) => {
    setDownloadingId(invoiceId);
    toast.info('Preparando la descarga del recibo...');
    try {
      const pdf = await receiptsService.downloadReceiptPdf(invoiceId);
      const blob = new Blob([pdf], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      toast.success('Recibo descargado exitosamente.');

      // Invalidate invoice-related queries to refresh data
      invalidateMemberInvoicesQueries();
    } catch (error) {
      toast.error('Error al descargar el recibo.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleResendReceipt = (invoiceId: string) => {
    setInvoiceToResend(invoiceId);
    setResendDialogOpen(true);
  };

  const confirmResendReceipt = () => {
    if (invoiceToResend) {
      resendReceiptMutation.mutate(invoiceToResend);
    }
  };

  const toggleRowExpansion = (invoiceId: string) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(invoiceId)) {
      newExpandedRows.delete(invoiceId);
    } else {
      newExpandedRows.add(invoiceId);
    }
    setExpandedRows(newExpandedRows);
  };

  const getStatusBadge = (status: number) => {
    switch (status) {
      case 0:
        return <Badge className='bg-red-500'>Anulado</Badge>;
      case 1:
        return <Badge className='bg-green-500'>Pagado</Badge>;
      case 2:
        return <Badge className='bg-yellow-500'>Pendiente</Badge>;
      default:
        return <Badge variant='secondary'>Desconocido</Badge>;
    }
  };



  const getDetailedReceipt = (
    invoiceId: string
  ): DetailedReceiptHistoryItem | undefined => {
    return detailedReceipts?.find((receipt) => receipt.invoiceId === invoiceId);
  };

  const handleRowExpansion = (invoiceId: string) => {
    toggleRowExpansion(invoiceId);
  };

  if (isError) {
    toast.error('Error al cargar el historial de pagos.');
    return (
      <Card className='mt-6'>
        <CardHeader>
          <CardTitle>Historial de Pagos</CardTitle>
        </CardHeader>
        <CardContent>
          <p>No se pudo cargar el historial.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className='mt-6'>
        <CardHeader>
          <CardTitle>Historial de Pagos</CardTitle>
          <CardDescription>
            Estos son los pagos registrados para el comunero. Puedes descargar
            recibos, reenviarlos por email y ver detalles expandidos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className='mb-4 flex items-center gap-2'>
            <DateRangePicker
              date={dateRange}
              onDateChange={setDateRange}
              className='min-w-0 flex-1 sm:max-w-sm'
            />
            <Button
              variant='outline'
              size='icon'
              className='shrink-0'
              onClick={() => refetch()}
              disabled={isRefetching || isLoading}
            >
              {isRefetching || isLoading ? (
                <Icons.spinner className='h-4 w-4 animate-spin' />
              ) : (
                <RefreshCw className='h-4 w-4' />
              )}
            </Button>
          </div>

          {/* Mobile card list */}
          <div className='space-y-2.5 md:hidden'>
            {isLoading ? (
              <div className='rounded-xl border bg-card py-10 text-center text-sm text-muted-foreground'>
                Cargando recibos...
              </div>
            ) : invoices.length > 0 ? (
              invoices.map((invoice) => {
                const detailedReceipt = getDetailedReceipt(invoice.invoiceId);
                const isExpanded = expandedRows.has(invoice.invoiceId);

                return (
                  <Collapsible
                    key={invoice.invoiceId}
                    open={isExpanded}
                    onOpenChange={() => handleRowExpansion(invoice.invoiceId)}
                    className='rounded-xl border bg-card p-3.5 shadow-sm'
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-semibold tabular-nums'>
                          Factura #{invoice.invoiceId}
                        </p>
                        <p className='mt-0.5 text-xs text-muted-foreground tabular-nums'>
                          ${invoice.totalAmount.toFixed(2)} •{' '}
                          {new Date(invoice.invoiceDate).toLocaleDateString()}
                        </p>
                      </div>

                      <div className='flex shrink-0 items-center gap-1'>
                        {detailedReceipt &&
                          getStatusBadge(detailedReceipt.invoiceStatus)}

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type='button'
                              variant='ghost'
                              size='icon'
                              className='h-8 w-8'
                              aria-label='Acciones del recibo'
                            >
                              <MoreVertical className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align='end'
                            className='w-48 duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:animate-none'
                          >
                            <DropdownMenuItem
                              onClick={() =>
                                setSelectedInvoiceId(invoice.invoiceId)
                              }
                            >
                              <FileText className='mr-2 h-4 w-4' />
                              Ver detalles
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleDownloadReceipt(invoice.invoiceId)
                              }
                              disabled={downloadingId !== null}
                            >
                              {downloadingId === invoice.invoiceId ? (
                                <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />
                              ) : (
                                <Download className='mr-2 h-4 w-4' />
                              )}
                              Descargar Recibo
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleResendReceipt(invoice.invoiceId)
                              }
                            >
                              <Mail className='mr-2 h-4 w-4' />
                              Reenviar por Email
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    <div className='mt-3 border-t pt-2'>
                      <CollapsibleTrigger asChild>
                        <button
                          type='button'
                          className='flex w-full items-center justify-between text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
                        >
                          <span>
                            {isExpanded
                              ? 'Ocultar detalle de cuotas'
                              : 'Ver detalle de cuotas'}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </CollapsibleTrigger>

                      <CollapsibleContent>
                        <div className='mt-2.5 overflow-hidden rounded-lg border'>
                          <InvoiceExpandedDetails
                            invoiceId={invoice.invoiceId}
                            invoices={invoices}
                          />
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                );
              })
            ) : (
              <div className='rounded-xl border border-dashed bg-muted/15 px-4 py-8 text-center text-xs text-muted-foreground'>
                No hay pagos en el rango de fechas seleccionado.
              </div>
            )}
          </div>

          {/* Desktop table */}
          <div className='hidden overflow-x-auto rounded-md border md:block'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead></TableHead>
                  <TableHead># Factura</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Monto Pagado</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className='text-right'>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: pageSize }).map((_, i) => (
                    <InvoiceHistoryTableRowSkeleton key={i} />
                  ))
                  : invoices.length > 0
                    ? invoices.map((invoice) => {
                      const detailedReceipt = getDetailedReceipt(
                        invoice.invoiceId
                      );
                      const isExpanded = expandedRows.has(invoice.invoiceId);

                      return (
                        <React.Fragment key={invoice.invoiceId}>
                          <TableRow>
                            <TableCell>
                              {detailedReceipt && (
                                <Collapsible
                                  open={isExpanded}
                                  onOpenChange={() =>
                                    handleRowExpansion(invoice.invoiceId)
                                  }
                                >
                                  <CollapsibleTrigger asChild>
                                    <Button variant='ghost' size='sm'>
                                      {isExpanded ? (
                                        <ChevronUp className='h-4 w-4' />
                                      ) : (
                                        <ChevronDown className='h-4 w-4' />
                                      )}
                                    </Button>
                                  </CollapsibleTrigger>
                                </Collapsible>
                              )}
                            </TableCell>
                            <TableCell className='font-medium'>
                              #{invoice.invoiceId}
                            </TableCell>
                            <TableCell>
                              {new Date(
                                invoice.invoiceDate
                              ).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              ${invoice.totalAmount.toFixed(2)}
                            </TableCell>
                            <TableCell>
                              {detailedReceipt
                                ? getStatusBadge(detailedReceipt.invoiceStatus)
                                : '-'}
                            </TableCell>
                            <TableCell className='text-right'>
                              <div className='flex items-center justify-end gap-2'>
                                <Button
                                  variant='outline'
                                  size='sm'
                                  onClick={() =>
                                    setSelectedInvoiceId(invoice.invoiceId)
                                  }
                                >
                                  <FileText className='mr-1 h-4 w-4' />
                                  Detalles
                                </Button>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant='outline' size='sm'>
                                      <MoreHorizontal className='h-4 w-4' />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align='end'>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleDownloadReceipt(invoice.invoiceId)
                                      }
                                      disabled={downloadingId !== null}
                                    >
                                      {downloadingId === invoice.invoiceId ? (
                                        <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />
                                      ) : (
                                        <Download className='mr-2 h-4 w-4' />
                                      )}
                                      Descargar Recibo
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleResendReceipt(invoice.invoiceId)
                                      }
                                    >
                                      <Mail className='mr-2 h-4 w-4' />
                                      Reenviar por Email
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </TableCell>
                          </TableRow>
                          {isExpanded && (
                            <TableRow>
                              <TableCell colSpan={6} className='p-0'>
                                <Collapsible open={isExpanded}>
                                  <CollapsibleContent>
                                    <InvoiceExpandedDetails
                                      invoiceId={invoice.invoiceId}
                                      invoices={invoices}
                                    />
                                  </CollapsibleContent>
                                </Collapsible>
                              </TableCell>
                            </TableRow>
                          )}
                        </React.Fragment>
                      );
                    })
                    : !isLoading && (
                      <TableRow>
                        <TableCell colSpan={6} className='h-24 text-center'>
                          No hay pagos en el rango de fechas seleccionado.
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

      <InvoiceDetailsDialog
        invoiceId={selectedInvoiceId}
        open={selectedInvoiceId !== null}
        onOpenChange={() => setSelectedInvoiceId(null)}
      />

      <AlertDialog open={resendDialogOpen} onOpenChange={setResendDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reenviar Recibo</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que quieres reenviar el recibo por email? Esto
              enviará el PDF del recibo al email registrado del comunero.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmResendReceipt}
              disabled={resendReceiptMutation.isPending}
            >
              {resendReceiptMutation.isPending ? (
                <>
                  <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />
                  Enviando...
                </>
              ) : (
                'Reenviar'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function InvoiceExpandedDetails({
  invoiceId,
  invoices
}: {
  invoiceId: string;
  invoices: any[];
}) {
  const invoice = invoices.find((inv) => inv.invoiceId === invoiceId);

  if (!invoice || !invoice.invoiceFeePayments) {
    return (
      <div className='p-4 text-sm text-red-600'>
        No se encontraron detalles de la factura.
      </div>
    );
  }

  return (
    <div className='space-y-3 bg-muted/30 p-3 sm:p-4'>
      <div className='text-xs font-semibold sm:text-sm'>
        Pagos de esta factura:
      </div>

      {/* Mobile list for invoice fee payments */}
      <div className='space-y-2 md:hidden'>
        {invoice.invoiceFeePayments && invoice.invoiceFeePayments.length > 0 ? (
          invoice.invoiceFeePayments.map((payment: any) => {
            const fee = payment.memberFee;
            const remaining = fee.amountDue - fee.amountPaid;
            return (
              <div
                key={payment.invoiceFeePaymentId}
                className='space-y-1.5 rounded-lg border bg-card p-2.5 text-xs'
              >
                <div className='flex items-start justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='truncate font-medium'>
                      {fee.annualFee.name} ({fee.annualFee.year})
                    </p>
                    {fee.annualFee.description && (
                      <p className='truncate text-[11px] text-muted-foreground'>
                        {fee.annualFee.description}
                      </p>
                    )}
                  </div>
                  <Badge
                    className={`shrink-0 text-[10px] ${
                      fee.status === 'PAID'
                        ? 'bg-green-500'
                        : fee.status === 'PARTIAL'
                          ? 'bg-yellow-500'
                          : 'bg-red-500'
                    }`}
                  >
                    {fee.status === 'PAID'
                      ? 'Pagado'
                      : fee.status === 'PARTIAL'
                        ? 'Parcial'
                        : 'Pendiente'}
                  </Badge>
                </div>
                <div className='grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] tabular-nums'>
                  <div>
                    <span className='text-muted-foreground'>Abono: </span>
                    <span className='font-medium'>
                      ${payment.amountPaid.toFixed(2)}
                    </span>
                  </div>
                  <div className='text-right'>
                    <span className='text-muted-foreground'>Saldo: </span>
                    <span className='font-medium'>
                      {remaining > 0 ? `$${remaining.toFixed(2)}` : '$0.00'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        ) : invoice.invoiceStatus === 0 ? (
          <p className='text-center text-xs text-muted-foreground'>
            Esta factura ha sido anulada
          </p>
        ) : (
          <p className='text-center text-xs text-muted-foreground'>
            No hay pagos registrados en esta factura
          </p>
        )}
      </div>

      {/* Desktop sub-table */}
      <div className='hidden overflow-x-auto md:block'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cuota</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Año</TableHead>
              <TableHead>Pago en esta factura</TableHead>
              <TableHead>Total pagado</TableHead>
              <TableHead>Monto a pagar</TableHead>
              <TableHead>Saldo pendiente</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Fecha de pago</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoice.invoiceFeePayments &&
              invoice.invoiceFeePayments.length > 0 ? (
              invoice.invoiceFeePayments.map((payment: any) => {
                const fee = payment.memberFee;
                const remaining = fee.amountDue - fee.amountPaid;
                return (
                  <TableRow key={payment.invoiceFeePaymentId}>
                    <TableCell>{fee.annualFee.name}</TableCell>
                    <TableCell>{fee.annualFee.description}</TableCell>
                    <TableCell>{fee.annualFee.year}</TableCell>
                    <TableCell>${payment.amountPaid.toFixed(2)}</TableCell>
                    <TableCell>${fee.amountPaid.toFixed(2)}</TableCell>
                    <TableCell>${fee.amountDue.toFixed(2)}</TableCell>
                    <TableCell>
                      {remaining > 0 ? `$${remaining.toFixed(2)}` : '$0.00'}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          fee.status === 'PAID'
                            ? 'bg-green-500'
                            : fee.status === 'PARTIAL'
                              ? 'bg-yellow-500'
                              : 'bg-red-500'
                        }
                      >
                        {fee.status === 'PAID'
                          ? 'Pagado'
                          : fee.status === 'PARTIAL'
                            ? 'Parcial'
                            : 'Pendiente'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {payment.paymentDate
                        ? new Date(payment.paymentDate).toLocaleDateString(
                          'es-ES'
                        )
                        : '-'}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              invoice.invoiceStatus === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className='text-center'>
                    Esta factura ha sido anulada
                  </TableCell>
                </TableRow>
              ) : (
                <TableRow>
                  <TableCell colSpan={9} className='text-center'>
                    No hay pagos registrados en esta factura
                  </TableCell>
                </TableRow>
              )
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
