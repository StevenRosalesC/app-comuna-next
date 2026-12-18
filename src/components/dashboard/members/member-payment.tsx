'use client';

import React, { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cashRegisterService } from '@/services/cash-register';
import { invoicingService } from '@/services/invoicing';
import { receiptsService } from '@/services/receipts';
import { getMemberFeesStatus, MemberFeeStatus, waiveMemberFee } from '@/services/members';
import { useMemberQueries } from '@/hooks/use-member-queries';
import { usePermission } from '@/hooks/usePermission';
import { ValidActions, ValidModules } from '@/constants/permissions';
import { toast } from 'sonner';
import { AxiosError } from 'axios';
import { Member } from '@/interfaces/members';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Icons } from '@/components/icons';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Download, DollarSign, CheckCircle, Ban, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

interface MemberPaymentProps {
  member: Member;
}

interface FeePayment {
  memberFeeId: string;
  amountToPay: number;
}

export default function MemberPayment({ member }: MemberPaymentProps) {
  const queryClient = useQueryClient();
  const { invalidateAllMemberQueries } = useMemberQueries(member.memberId);
  const [payments, setPayments] = useState<FeePayment[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lastCreatedInvoice, setLastCreatedInvoice] = useState<{
    invoiceId: string;
  } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [waiveTarget, setWaiveTarget] = useState<MemberFeeStatus | null>(null);
  const [waiveReason, setWaiveReason] = useState('');

  const canWaiveFee = usePermission(ValidModules.MEMBERS, [
    ValidActions.WAIVE_FEE
  ]);

  const { data: activeCashRegister, isLoading: isLoadingCashRegister } =
    useQuery({
      queryKey: ['activeCashRegister'],
      queryFn: cashRegisterService.getActiveRegister,
      retry: 1
    });

  const { data: feesStatus } = useQuery({
    queryKey: ['memberFeesStatus', member.memberId],
    queryFn: () => getMemberFeesStatus(member.memberId),
    enabled: !!member.memberId
  });

  const pendingFees = useMemo(() => {
    if (!feesStatus?.fees) return [];
    return feesStatus.fees.filter(
      (fee: MemberFeeStatus) =>
        (fee.status === 'PENDING' || fee.status === 'PARTIAL') &&
        fee.amountDue > fee.amountPaid
    );
  }, [feesStatus]);

  const waivedFees = useMemo(() => {
    if (!feesStatus?.fees) return [];
    return feesStatus.fees.filter(
      (fee: MemberFeeStatus) => fee.status === 'WAIVED'
    );
  }, [feesStatus]);

  const waiveMutation = useMutation({
    mutationFn: ({
      memberFeeId,
      reason
    }: {
      memberFeeId: string;
      reason: string;
    }) => waiveMemberFee(member.memberId, memberFeeId, reason),
    onSuccess: () => {
      toast.success('Cuota exonerada correctamente.');
      if (waiveTarget) {
        setPayments((prev) =>
          prev.filter((p) => p.memberFeeId !== waiveTarget.memberFeeId)
        );
      }
      setWaiveTarget(null);
      setWaiveReason('');
      invalidateAllMemberQueries();
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(
        error.response?.data?.message || 'Error al exonerar la cuota.'
      );
    }
  });

  const createInvoiceMutation = useMutation({
    mutationFn: invoicingService.createInvoice,
    onSuccess: (data) => {
      toast.success('Pago registrado correctamente.');
      setPayments([]);
      setLastCreatedInvoice({
        invoiceId: data.invoiceId
      });

      // Invalidate all member-related queries to refresh the data
      invalidateAllMemberQueries();
      queryClient.invalidateQueries({ queryKey: ['activeCashRegister'] });

      setIsModalOpen(false);
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(
        error.response?.data?.message || 'Error al registrar el pago.'
      );
    }
  });

  const totalAmountToPay = useMemo(() => {
    return payments.reduce((acc, payment) => acc + payment.amountToPay, 0);
  }, [payments]);

  const totalPendingAmount = useMemo(() => {
    return pendingFees.reduce((acc, fee) => acc + (fee.amountDue - fee.amountPaid), 0);
  }, [pendingFees]);

  const handlePaymentInputChange = (memberFeeId: string, amount: string) => {
    const amountToPay = parseFloat(amount) || 0;
    const fee = pendingFees.find((f) => f.memberFeeId === memberFeeId);
    if (!fee) return;

    const remainingBalance = fee.amountDue - fee.amountPaid;
    if (amountToPay > remainingBalance) {
      toast.warning(
        `El monto no puede exceder el saldo de $${remainingBalance.toFixed(2)}`
      );
      return;
    }

    setPayments((prev) => {
      const existingPayment = prev.find((p) => p.memberFeeId === memberFeeId);
      if (existingPayment) {
        return prev.map((p) =>
          p.memberFeeId === memberFeeId ? { ...p, amountToPay } : p
        );
      } else {
        return [...prev, { memberFeeId, amountToPay }];
      }
    });
  };

  const handlePayFullAmount = () => {
    const fullPayments = pendingFees.map((fee) => ({
      memberFeeId: fee.memberFeeId,
      amountToPay: fee.amountDue - fee.amountPaid
    }));
    setPayments(fullPayments);
  };

  const handleClearPayments = () => {
    setPayments([]);
  };

  const handlePay = () => {
    const feesToPay = payments.filter((p) => p.amountToPay > 0);
    if (feesToPay.length === 0) {
      toast.warning('Debes ingresar un monto a pagar para al menos una cuota.');
      return;
    }
    createInvoiceMutation.mutate({
      memberId: member.memberId,
      cashRegisterId: activeCashRegister!.cashRegisterId,
      fees: feesToPay
    });
  };

  const handleDownloadReceipt = async () => {
    if (lastCreatedInvoice) {
      setIsDownloading(true);
      toast.info('Preparando la descarga del recibo...');
      try {
        const pdf = await receiptsService.downloadReceiptPdf(
          lastCreatedInvoice.invoiceId
        );
        const blob = new Blob([pdf], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
        toast.success('Recibo descargado exitosamente.');
      } catch (error) {
        toast.error('Error al descargar el recibo.');
      } finally {
        setIsDownloading(false);
      }
    }
  };

  const clearLastInvoice = () => {
    setLastCreatedInvoice(null);
  };

  const getPaymentStatus = (fee: MemberFeeStatus) => {
    const payment = payments.find((p) => p.memberFeeId === fee.memberFeeId);
    if (!payment || payment.amountToPay === 0) return 'none';
    const remainingBalance = fee.amountDue - fee.amountPaid;
    if (payment.amountToPay === remainingBalance) return 'full';
    return 'partial';
  };

  const renderWaivedFeesSection = () => {
    if (waivedFees.length === 0) return null;
    return (
      <Card className='mt-4'>
        <CardHeader className='pb-3'>
          <CardTitle className='text-sm font-semibold'>
            Cuotas exoneradas ({waivedFees.length})
          </CardTitle>
          <CardDescription className='text-xs'>
            Registro histórico de cuotas exoneradas con responsable y motivo.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-2.5'>
          {waivedFees.map((fee) => (
            <div
              key={fee.memberFeeId}
              className='flex flex-col gap-1.5 rounded-lg border bg-muted/20 p-3 text-xs sm:flex-row sm:items-center sm:justify-between'
            >
              <div className='space-y-0.5'>
                <div className='flex items-center gap-2'>
                  <span className='font-semibold text-foreground'>
                    {fee.feeName}
                  </span>
                  <Badge variant='secondary' className='text-[10px]'>
                    Exonerada
                  </Badge>
                </div>
                {fee.waivedReason && (
                  <p className='text-muted-foreground'>
                    Motivo: {fee.waivedReason}
                  </p>
                )}
              </div>
              <div className='text-muted-foreground sm:text-right'>
                {fee.waivedBy && <p>Por: {fee.waivedBy}</p>}
                {fee.waivedAt && (
                  <p className='tabular-nums'>
                    {new Date(fee.waivedAt).toLocaleDateString('es-ES')}
                  </p>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  };

  if (pendingFees.length === 0) {
    return (
      <>
        <Card>
          <CardHeader>
            <CardTitle>Pagos de Cuotas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <p>El comunero no tiene cuotas pendientes de pago.</p>
            </div>
          </CardContent>
        </Card>
        {renderWaivedFeesSection()}
      </>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Pagos de Cuotas</CardTitle>
          <CardDescription>
            El comunero tiene {pendingFees.length} cuota{pendingFees.length > 1 ? 's' : ''} pendiente{pendingFees.length > 1 ? 's' : ''} por un total de ${totalPendingAmount.toFixed(2)}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingCashRegister ? (
            <Skeleton className='h-10 w-36' />
          ) : activeCashRegister ? (
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
              <DialogTrigger asChild>
                <Button className="w-full sm:w-auto">
                  <DollarSign className="mr-2 h-4 w-4" />
                  Realizar Pago
                </Button>
              </DialogTrigger>
              <DialogContent className='max-w-2xl max-h-[90vh] overflow-y-auto'>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    Realizar Pago de Cuotas
                  </DialogTitle>
                  <p className="text-sm text-muted-foreground">
                    Selecciona los montos a pagar para cada cuota pendiente
                  </p>
                </DialogHeader>

                {/* Quick Actions */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePayFullAmount}
                    className="text-green-600 border-green-200 hover:bg-green-50"
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Pagar Todo (${totalPendingAmount.toFixed(2)})
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClearPayments}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    Limpiar Montos
                  </Button>
                </div>

                <Separator className="my-4" />

                {/* Fees List */}
                <div className='space-y-4'>
                  {pendingFees.map((fee) => {
                    const remainingBalance = fee.amountDue - fee.amountPaid;
                    const payment = payments.find((p) => p.memberFeeId === fee.memberFeeId);
                    const paymentStatus = getPaymentStatus(fee);

                    return (
                      <div
                        key={fee.memberFeeId}
                        className={`p-4 rounded-lg border-2 transition-all ${paymentStatus === 'full'
                          ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950'
                          : paymentStatus === 'partial'
                            ? 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950'
                            : 'border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950'
                          }`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <h4 className="font-medium text-sm">{fee.feeName}</h4>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-muted-foreground">
                                Saldo pendiente: ${remainingBalance.toFixed(2)}
                              </span>
                              {paymentStatus !== 'none' && (
                                <Badge
                                  variant={paymentStatus === 'full' ? 'default' : 'secondary'}
                                  className={paymentStatus === 'full' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}
                                >
                                  {paymentStatus === 'full' ? 'Pago completo' : 'Pago parcial'}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs text-muted-foreground">
                              Total: ${fee.amountDue.toFixed(2)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Pagado: ${fee.amountPaid.toFixed(2)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <Input
                              type="number"
                              placeholder="0.00"
                              value={payment?.amountToPay || ''}
                              onChange={(e) =>
                                handlePaymentInputChange(
                                  fee.memberFeeId,
                                  e.target.value
                                )
                              }
                              max={remainingBalance.toFixed(2)}
                              step="0.01"
                              className="text-right"
                            />
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePaymentInputChange(fee.memberFeeId, remainingBalance.toString())}
                            className="text-xs"
                          >
                            Máximo
                          </Button>
                          {canWaiveFee && fee.status === 'PENDING' && fee.amountPaid === 0 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setWaiveTarget(fee);
                                setWaiveReason('');
                              }}
                              className="text-xs text-muted-foreground hover:text-destructive"
                              title="Exonerar esta cuota"
                            >
                              <Ban className="h-3.5 w-3.5 mr-1" />
                              Exonerar
                            </Button>
                          )}
                        </div>

                        {payment && payment.amountToPay > 0 && (
                          <div className="mt-2 text-xs text-muted-foreground">
                            Monto a pagar: ${payment.amountToPay.toFixed(2)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <Separator className="my-4" />

                {/* Summary */}
                <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium">Total a pagar:</span>
                    <span className="text-lg font-bold text-green-600">
                      ${totalAmountToPay.toFixed(2)}
                    </span>
                  </div>
                  {totalAmountToPay > 0 && (
                    <div className="text-xs text-muted-foreground">
                      {payments.filter(p => p.amountToPay > 0).length} cuota{payments.filter(p => p.amountToPay > 0).length > 1 ? 's' : ''} seleccionada{payments.filter(p => p.amountToPay > 0).length > 1 ? 's' : ''}
                    </div>
                  )}
                </div>

                <DialogFooter className="mt-6">
                  <DialogClose asChild>
                    <Button variant='ghost'>Cancelar</Button>
                  </DialogClose>
                  <Button
                    onClick={handlePay}
                    disabled={
                      createInvoiceMutation.isPending || totalAmountToPay === 0
                    }
                    className="min-w-[140px]"
                  >
                    {createInvoiceMutation.isPending ? (
                      <>
                        <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                        Procesando...
                      </>
                    ) : (
                      <>
                        <DollarSign className="mr-2 h-4 w-4" />
                        Confirmar Pago
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          ) : (
            <Alert variant='default'>
              <Icons.warning className='h-4 w-4' />
              <AlertTitle>No hay caja activa</AlertTitle>
              <AlertDescription>
                Es necesario abrir una caja en el módulo de &quot;Gestión de
                Caja&quot; para poder registrar pagos.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Display newly created receipt */}
      {lastCreatedInvoice && (
        <Card className='mt-4 border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950'>
          <CardHeader>
            <CardTitle className='text-green-800 dark:text-green-200 flex items-center gap-2'>
              <CheckCircle className="h-5 w-5" />
              Pago Registrado Exitosamente
            </CardTitle>
            <CardDescription className='text-green-700 dark:text-green-300'>
              El recibo ha sido generado y enviado por email al comunero.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className='flex items-center gap-2'>
              <Button
                onClick={handleDownloadReceipt}
                variant='outline'
                size='sm'
                className='border-green-300 text-green-700 hover:bg-green-100 dark:border-green-700 dark:text-green-300 dark:hover:bg-green-900'
                disabled={isDownloading}
              >
                {isDownloading ? (
                  <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />
                ) : (
                  <Download className='mr-2 h-4 w-4' />
                )}
                Descargar Recibo
              </Button>
              <Button
                onClick={clearLastInvoice}
                variant='ghost'
                size='sm'
                className='text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-200'
              >
                Cerrar
              </Button>
            </div>
            <p className='mt-2 text-xs text-green-600 dark:text-green-400'>
              Factura #{lastCreatedInvoice.invoiceId} - El recibo también se
              puede descargar desde el historial de pagos.
            </p>
          </CardContent>
        </Card>
      )}

      {renderWaivedFeesSection()}

      <Dialog
        open={!!waiveTarget}
        onOpenChange={(open) => {
          if (!open) {
            setWaiveTarget(null);
            setWaiveReason('');
          }
        }}
      >
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle>Exonerar cuota anual</DialogTitle>
            <DialogDescription>
              Esta acción marcará la cuota <strong>{waiveTarget?.feeName}</strong> como exonerada y registrará tu usuario y el motivo.
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-2 py-2'>
            <Label htmlFor='waive-reason'>Motivo de exoneración *</Label>
            <Textarea
              id='waive-reason'
              placeholder='Ej. Ingreso posterior al cierre de año / Acuerdo de asamblea...'
              value={waiveReason}
              onChange={(e) => setWaiveReason(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter className='gap-2 sm:gap-0'>
            <Button
              type='button'
              variant='outline'
              onClick={() => {
                setWaiveTarget(null);
                setWaiveReason('');
              }}
              disabled={waiveMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type='button'
              variant='destructive'
              disabled={
                waiveMutation.isPending || waiveReason.trim().length < 3
              }
              onClick={() => {
                if (!waiveTarget) return;
                waiveMutation.mutate({
                  memberFeeId: waiveTarget.memberFeeId,
                  reason: waiveReason.trim()
                });
              }}
            >
              {waiveMutation.isPending && (
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              )}
              Confirmar exoneración
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
