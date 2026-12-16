'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import { invoicingService } from '@/services/invoicing';
import { receiptsService } from '@/services/receipts';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import {
  Calendar,
  User,
  DollarSign,
  CreditCard,
  Download,
  Send,
  FileText,
  Receipt,
  Building
} from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';

interface InvoiceDetailsDialogProps {
  invoiceId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Skeleton component for better loading experience
function InvoiceDetailsSkeleton() {
  return (
    <div className='space-y-5'>
      {/* Header Skeleton */}
      <div className='rounded-xl border bg-muted/20 p-4'>
        <div className='mb-3 flex items-center justify-between'>
          <Skeleton className='h-6 w-36' />
          <Skeleton className='h-6 w-20 rounded-full' />
        </div>
        <Skeleton className='h-4 w-56' />
      </div>

      {/* Info Grid Skeleton */}
      <div className='grid grid-cols-1 gap-4 rounded-xl border bg-card p-4 sm:grid-cols-3'>
        {[1, 2, 3].map((i) => (
          <div key={i} className='space-y-1.5'>
            <Skeleton className='h-3 w-20' />
            <Skeleton className='h-4 w-32' />
          </div>
        ))}
      </div>

      {/* Payment Details Skeleton */}
      <div className='space-y-3'>
        <Skeleton className='h-5 w-36' />
        <div className='rounded-xl border p-4 space-y-3'>
          {[1, 2].map((row) => (
            <Skeleton key={row} className='h-10 w-full' />
          ))}
        </div>
      </div>

      {/* Financial Summary Skeleton */}
      <div className='rounded-xl border bg-muted/20 p-4 flex justify-end'>
        <div className='space-y-2 w-40'>
          <Skeleton className='h-4 w-full' />
          <Skeleton className='h-6 w-full' />
        </div>
      </div>
    </div>
  );
}

export function InvoiceDetailsDialog({
  invoiceId,
  open,
  onOpenChange
}: InvoiceDetailsDialogProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const {
    data: invoice,
    isLoading,
    isError
  } = useQuery({
    queryKey: ['invoice', invoiceId],
    queryFn: () => invoicingService.getInvoiceById(invoiceId!),
    enabled: !!invoiceId
  });

  const resendReceiptMutation = useMutation({
    mutationFn: receiptsService.resendReceipt,
    onSuccess: (response) => {
      if (response.success) {
        toast.success('Recibo reenviado exitosamente por email');
      } else {
        toast.warning(response.message);
      }
    },
    onError: () => {
      toast.error('Error al reenviar el recibo');
    }
  });

  const handleDownloadReceipt = async (invoiceId: string) => {
    setDownloadingId(invoiceId);
    toast.info('Preparando la descarga del recibo...');
    try {
      const pdf = await receiptsService.downloadReceiptPdf(invoiceId);
      const blob = new Blob([pdf], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      toast.success('Recibo descargado exitosamente.');
    } catch (error) {
      toast.error('Error al descargar el recibo.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleResendReceipt = (invoiceId: string) => {
    resendReceiptMutation.mutate(invoiceId);
  };

  const renderContent = () => {
    if (isLoading) {
      return <InvoiceDetailsSkeleton />;
    }
    if (isError || !invoice) {
      return (
        <div className='flex flex-col items-center justify-center py-8'>
          <Icons.warning className='mb-4 h-12 w-12 text-destructive' />
          <p className='text-center text-destructive'>
            No se encontró información de la factura.
          </p>
        </div>
      );
    }
    const invoiceDate = new Date(invoice.invoiceDate);
    return (
      <div className='space-y-5'>
        {/* Header Summary */}
        <div className='rounded-xl border bg-muted/20 p-3.5 sm:p-4'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-2 min-w-0'>
              <Receipt className='h-4 w-4 sm:h-5 sm:w-5 text-primary shrink-0' />
              <h3 className='text-base sm:text-lg font-semibold tabular-nums truncate'>
                Recibo #{invoice.invoiceId}
              </h3>
            </div>
            {invoice.invoiceStatus === 1 && (
              <Badge className='bg-emerald-600 hover:bg-emerald-600 text-white shrink-0'>
                Pagado
              </Badge>
            )}
            {invoice.invoiceStatus === 2 && (
              <Badge className='bg-amber-500 hover:bg-amber-500 text-white shrink-0'>
                Pendiente
              </Badge>
            )}
            {(invoice.invoiceStatus === 0 || invoice.invoiceStatus === 3) && (
              <Badge variant='destructive' className='shrink-0'>
                Anulado
              </Badge>
            )}
          </div>
          <div className='mt-2 flex items-start gap-2 text-xs sm:text-sm text-muted-foreground'>
            <Calendar className='h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 mt-0.5' />
            <span className='capitalize'>
              {invoiceDate.toLocaleDateString('es-ES', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </span>
          </div>
        </div>

        {/* Member & Transaction Metadata Grid */}
        <div className='grid grid-cols-1 gap-3 sm:gap-4 rounded-xl border bg-card p-3.5 sm:p-4 sm:grid-cols-3'>
          <div className='space-y-1'>
            <span className='flex items-center gap-1.5 text-xs font-medium text-muted-foreground'>
              <User className='h-3.5 w-3.5' />
              Comunero
            </span>
            <p className='text-sm font-semibold text-foreground'>
              {invoice.member.person.firstName} {invoice.member.person.lastName}
            </p>
          </div>

          <div className='space-y-1'>
            <span className='flex items-center gap-1.5 text-xs font-medium text-muted-foreground'>
              <Building className='h-3.5 w-3.5' />
              Caja Registradora
            </span>
            <p className='text-sm font-semibold tabular-nums text-foreground'>
              Caja #{invoice.cashRegister.cashRegisterId}
            </p>
          </div>

          {invoice.collectedByUser && (
            <div className='space-y-1'>
              <span className='flex items-center gap-1.5 text-xs font-medium text-muted-foreground'>
                <CreditCard className='h-3.5 w-3.5' />
                Cobrado por
              </span>
              <p className='text-sm font-semibold text-foreground'>
                {invoice.collectedByUser.person.firstName}{' '}
                {invoice.collectedByUser.person.lastName}
              </p>
            </div>
          )}
        </div>

        {/* Payment details */}
        <div className='space-y-3'>
          <h4 className='flex items-center gap-2 text-sm font-semibold text-foreground'>
            <FileText className='h-4 w-4 text-muted-foreground' />
            Detalles del Pago
          </h4>

          {/* Mobile Card View */}
          <div className='space-y-2.5 md:hidden'>
            {invoice.invoiceFeePayments && invoice.invoiceFeePayments.length > 0 ? (
              invoice.invoiceFeePayments.map((payment) => {
                const fee = payment.memberFee;
                const remaining = fee.amountDue - fee.amountPaid;
                return (
                  <div
                    key={payment.invoiceFeePaymentId}
                    className='rounded-xl border bg-card p-3.5 space-y-2.5'
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <div className='min-w-0 flex-1'>
                        <p className='text-sm font-semibold text-foreground'>
                          {fee.annualFee.name}{' '}
                          <span className='text-xs font-normal text-muted-foreground tabular-nums'>
                            ({fee.annualFee.year})
                          </span>
                        </p>
                        {fee.annualFee.description && (
                          <p className='text-xs text-muted-foreground mt-0.5'>
                            {fee.annualFee.description}
                          </p>
                        )}
                      </div>
                      <Badge
                        className={
                          fee.status === 'PAID'
                            ? 'bg-emerald-600 text-white'
                            : fee.status === 'PARTIAL'
                              ? 'bg-amber-500 text-white'
                              : 'bg-destructive text-white'
                        }
                      >
                        {fee.status === 'PAID'
                          ? 'Pagado'
                          : fee.status === 'PARTIAL'
                            ? 'Parcial'
                            : 'Pendiente'}
                      </Badge>
                    </div>

                    <div className='grid grid-cols-2 gap-2 border-t pt-2 text-xs'>
                      <div>
                        <span className='text-muted-foreground'>En este recibo</span>
                        <p className='font-bold tabular-nums text-foreground'>
                          ${payment.amountPaid.toFixed(2)}
                        </p>
                      </div>
                      <div className='text-right'>
                        <span className='text-muted-foreground'>Saldo pendiente</span>
                        <p className='font-semibold tabular-nums text-foreground'>
                          {remaining > 0 ? `$${remaining.toFixed(2)}` : '$0.00'}
                        </p>
                      </div>
                      <div>
                        <span className='text-muted-foreground'>Total pagado</span>
                        <p className='tabular-nums text-foreground'>
                          ${fee.amountPaid.toFixed(2)} / ${fee.amountDue.toFixed(2)}
                        </p>
                      </div>
                      <div className='text-right'>
                        <span className='text-muted-foreground'>Fecha</span>
                        <p className='tabular-nums text-foreground'>
                          {payment.paymentDate
                            ? new Date(payment.paymentDate).toLocaleDateString('es-ES')
                            : '-'}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className='rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground'>
                {invoice.invoiceStatus === 0
                  ? 'Esta factura ha sido anulada'
                  : 'No hay pagos registrados en esta factura'}
              </div>
            )}
          </div>

          {/* Desktop Table View */}
          <div className='hidden md:block overflow-x-auto rounded-xl border'>
            <Table>
              <TableHeader>
                <TableRow className='bg-muted/40'>
                  <TableHead className='text-xs font-semibold'>Cuota</TableHead>
                  <TableHead className='text-xs font-semibold'>Descripción</TableHead>
                  <TableHead className='text-xs font-semibold'>Año</TableHead>
                  <TableHead className='text-xs font-semibold text-right'>En factura</TableHead>
                  <TableHead className='text-xs font-semibold text-right'>Pagado</TableHead>
                  <TableHead className='text-xs font-semibold text-right'>Total cuota</TableHead>
                  <TableHead className='text-xs font-semibold text-right'>Pendiente</TableHead>
                  <TableHead className='text-xs font-semibold'>Estado</TableHead>
                  <TableHead className='text-xs font-semibold'>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.invoiceFeePayments &&
                  invoice.invoiceFeePayments.length > 0 ? (
                  invoice.invoiceFeePayments.map((payment) => {
                    const fee = payment.memberFee;
                    const remaining = fee.amountDue - fee.amountPaid;
                    return (
                      <TableRow key={payment.invoiceFeePaymentId}>
                        <TableCell className='font-medium text-xs'>
                          {fee.annualFee.name}
                        </TableCell>
                        <TableCell className='text-xs text-muted-foreground max-w-[200px]'>
                          {fee.annualFee.description}
                        </TableCell>
                        <TableCell className='text-xs tabular-nums'>
                          {fee.annualFee.year}
                        </TableCell>
                        <TableCell className='text-xs font-semibold tabular-nums text-right'>
                          ${payment.amountPaid.toFixed(2)}
                        </TableCell>
                        <TableCell className='text-xs tabular-nums text-right'>
                          ${fee.amountPaid.toFixed(2)}
                        </TableCell>
                        <TableCell className='text-xs tabular-nums text-right'>
                          ${fee.amountDue.toFixed(2)}
                        </TableCell>
                        <TableCell className='text-xs tabular-nums text-right'>
                          {remaining > 0 ? `$${remaining.toFixed(2)}` : '$0.00'}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              fee.status === 'PAID'
                                ? 'bg-emerald-600 text-white'
                                : fee.status === 'PARTIAL'
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-destructive text-white'
                            }
                          >
                            {fee.status === 'PAID'
                              ? 'Pagado'
                              : fee.status === 'PARTIAL'
                                ? 'Parcial'
                                : 'Pendiente'}
                          </Badge>
                        </TableCell>
                        <TableCell className='text-xs tabular-nums whitespace-nowrap'>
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
                      <TableCell colSpan={9} className='h-20 text-center text-sm text-muted-foreground'>
                        Esta factura ha sido anulada
                      </TableCell>
                    </TableRow>
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} className='h-20 text-center text-sm text-muted-foreground'>
                        No hay pagos registrados en esta factura
                      </TableCell>
                    </TableRow>
                  )
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Financial summary */}
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 rounded-xl border bg-muted/20 p-3.5 sm:p-4'>
          <div className='flex items-center gap-2 text-sm font-semibold text-foreground'>
            <DollarSign className='h-4 w-4 text-muted-foreground' />
            Resumen Financiero
          </div>
          <div className='flex items-center justify-between sm:justify-end gap-6'>
            <div className='text-left sm:text-right'>
              <p className='text-xs text-muted-foreground'>Subtotal</p>
              <p className='text-sm font-medium tabular-nums'>
                ${invoice.subtotal.toFixed(2)}
              </p>
            </div>
            <div className='text-right'>
              <p className='text-xs text-muted-foreground'>Total</p>
              <p className='text-xl font-bold tabular-nums text-foreground'>
                ${invoice.totalAmount.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className='flex flex-col gap-2 sm:flex-row'>
          <Button
            variant='outline'
            onClick={() => handleDownloadReceipt(invoice.invoiceId)}
            disabled={downloadingId !== null}
            className='w-full sm:flex-1'
          >
            {downloadingId === invoice.invoiceId ? (
              <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />
            ) : (
              <Download className='mr-2 h-4 w-4' />
            )}
            {downloadingId === invoice.invoiceId
              ? 'Descargando...'
              : 'Descargar Recibo'}
          </Button>
          <Button
            variant='outline'
            onClick={() => handleResendReceipt(invoice.invoiceId)}
            disabled={resendReceiptMutation.isPending}
            className='w-full sm:flex-1'
          >
            {resendReceiptMutation.isPending ? (
              <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />
            ) : (
              <Send className='mr-2 h-4 w-4' />
            )}
            {resendReceiptMutation.isPending
              ? 'Enviando...'
              : 'Reenviar por Email'}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-4xl max-h-[90dvh] p-0 overflow-hidden flex flex-col gap-0'>
        <DialogHeader className='border-b bg-muted/20 px-4 py-3.5 pr-10 sm:px-6 sm:py-4 text-left shrink-0'>
          <DialogTitle className='flex items-center gap-2 text-base sm:text-lg font-semibold'>
            <Receipt className='h-4 w-4 sm:h-5 sm:w-5 shrink-0' />
            Detalles del Recibo
          </DialogTitle>
          <DialogDescription className='text-xs text-muted-foreground'>
            Aquí puedes ver los detalles completos del pago realizado y realizar
            acciones adicionales.
          </DialogDescription>
        </DialogHeader>
        <div className='flex-1 min-h-0 overflow-y-auto p-4 sm:p-6'>
          {renderContent()}
        </div>
        <DialogFooter className='border-t bg-muted/20 px-4 py-3 sm:px-6 sm:py-4 mx-0 mb-0 shrink-0'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
