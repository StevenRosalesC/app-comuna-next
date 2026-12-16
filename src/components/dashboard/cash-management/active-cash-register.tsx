'use client';

import React, { useState } from 'react';
import {
  Card,
  CardContent
} from '@/components/ui/card';
import { CashRegister } from '@/interfaces/cash-register';
import { Button } from '@/components/ui/button';
import { CashRegisterInvoicesTable } from './cash-register-invoices-table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { CreateIncomeForm } from './create-income-form';
import { CreateExpenseForm } from './create-expense-form';
import { CloseCashRegisterDialog } from './close-cash-register-dialog';
import { useQueryClient } from '@tanstack/react-query';
import {
  TrendingUp,
  TrendingDown,
  Lock,
  FileText
} from 'lucide-react';

interface ActiveCashRegisterProps {
  activeCashRegister: CashRegister;
  canCloseCashRegister?: boolean;
  canCreateIncome?: boolean;
  canCreateExpense?: boolean;
  canReadIncome?: boolean;
  canReadExpense?: boolean;
  canDeletePayment?: boolean;
  canDeleteIncome?: boolean;
  canDeleteExpense?: boolean;
  canCancelInvoice?: boolean;
}

export default function ActiveCashRegister({
  activeCashRegister,
  canCloseCashRegister = false,
  canCreateIncome = false,
  canCreateExpense = false,
  canCancelInvoice = false
}: ActiveCashRegisterProps) {
  const [incomeDialogOpen, setIncomeDialogOpen] = useState(false);
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);

  const queryClient = useQueryClient();

  const handleRefreshData = () => {
    queryClient.invalidateQueries({ queryKey: ['activeCashRegister'] });
    queryClient.invalidateQueries({ queryKey: ['incomes'] });
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
  };

  const initialAmount = Number(activeCashRegister.initialAmount || 0);
  const currentAmount = Number(activeCashRegister.finalAmount ?? activeCashRegister.initialAmount ?? 0);

  return (
    <div className='space-y-6'>
      {/* Active Cash Register Dashboard Summary Card */}
      <Card className='border shadow-sm overflow-hidden'>
        {/* Header */}
        <div className='p-4 sm:p-6 border-b flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h3 className='text-lg font-bold tracking-tight text-foreground'>
                {activeCashRegister.cashRegisterName || `Caja #${activeCashRegister.cashRegisterId}`}
              </h3>
              <span className='inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400'>
                <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                Caja Abierta
              </span>
            </div>
            <p className='text-xs text-muted-foreground mt-1'>
              Sesión de cobros activa habilitada para emisión de facturas y transacciones.
            </p>
          </div>

          {/* Quick Actions in Header */}
          <div className='flex flex-wrap items-center gap-2'>
            {canCreateIncome && (
              <Button
                variant='outline'
                size='sm'
                onClick={() => setIncomeDialogOpen(true)}
                className='h-9 text-xs flex-1 sm:flex-none'
              >
                <TrendingUp className='mr-1.5 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
                Nuevo Ingreso
              </Button>
            )}

            {canCreateExpense && (
              <Button
                variant='outline'
                size='sm'
                onClick={() => setExpenseDialogOpen(true)}
                className='h-9 text-xs flex-1 sm:flex-none'
              >
                <TrendingDown className='mr-1.5 h-3.5 w-3.5 text-rose-600 dark:text-rose-400' />
                Nuevo Gasto
              </Button>
            )}

            {canCloseCashRegister && (
              <Button
                variant='destructive'
                size='sm'
                onClick={() => setCloseDialogOpen(true)}
                className='h-9 text-xs w-full sm:w-auto'
              >
                <Lock className='mr-1.5 h-3.5 w-3.5' />
                Cerrar Caja
              </Button>
            )}
          </div>
        </div>

        {/* Financial Metrics Strip */}
        <CardContent className='p-0'>
          <div className='grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x'>
            {/* Box 1: Responsible */}
            <div className='p-4 sm:p-5 space-y-1'>
              <span className='text-xs font-medium text-muted-foreground'>
                Responsable
              </span>
              <p className='font-semibold text-sm text-foreground truncate pt-0.5'>
                {activeCashRegister.openedByUser?.person.firstName}{' '}
                {activeCashRegister.openedByUser?.person.lastName || 'Cajero'}
              </p>
              <p className='text-[11px] text-muted-foreground'>
                Cajero asignado
              </p>
            </div>

            {/* Box 2: Opening Time */}
            <div className='p-4 sm:p-5 border-l lg:border-l-0 space-y-1'>
              <span className='text-xs font-medium text-muted-foreground'>
                Apertura
              </span>
              <p className='font-semibold text-sm text-foreground tabular-nums pt-0.5'>
                {new Date(activeCashRegister.openDate).toLocaleDateString()}
              </p>
              <p className='text-[11px] text-muted-foreground tabular-nums'>
                {new Date(activeCashRegister.openDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>

            {/* Box 3: Initial Amount */}
            <div className='p-4 sm:p-5 space-y-1'>
              <span className='text-xs font-medium text-muted-foreground'>
                Monto Inicial
              </span>
              <p className='font-bold text-lg text-foreground tabular-nums pt-0.5'>
                ${initialAmount.toFixed(2)}
              </p>
              <p className='text-[11px] text-muted-foreground'>Fondo de sencillo</p>
            </div>

            {/* Box 4: Current Balance */}
            <div className='p-4 sm:p-5 border-l lg:border-l-0 space-y-1'>
              <span className='text-xs font-medium text-muted-foreground'>
                Saldo en Caja
              </span>
              <p className='font-bold text-lg sm:text-xl text-foreground tabular-nums pt-0.5'>
                ${currentAmount.toFixed(2)}
              </p>
              <p className='text-[11px] text-muted-foreground'>Total acumulado</p>
            </div>
          </div>

          {activeCashRegister.notes && (
            <div className='border-t px-4 sm:px-6 py-3 flex items-start gap-2 bg-muted/30 text-xs text-muted-foreground'>
              <FileText className='h-4 w-4 shrink-0 mt-0.5' />
              <span>
                <b>Notas de apertura:</b> &quot;{activeCashRegister.notes}&quot;
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invoices Table for Current Session */}
      <CashRegisterInvoicesTable
        cashRegisterId={activeCashRegister.cashRegisterId}
        canCancelInvoice={canCancelInvoice}
        onDeleteInvoice={handleRefreshData}
      />

      {/* Modal Dialogs */}
      <Dialog open={incomeDialogOpen} onOpenChange={setIncomeDialogOpen}>
        <DialogContent className='sm:max-w-[480px] p-0 overflow-hidden'>
          <DialogHeader className='border-b bg-muted/20 px-6 py-4 text-left'>
            <DialogTitle className='text-lg font-semibold tracking-tight'>
              Registrar Ingreso
            </DialogTitle>
            <DialogDescription className='text-xs text-muted-foreground'>
              Registra un cobro o entrada extraordinaria en la caja activa.
            </DialogDescription>
          </DialogHeader>
          <div className='p-6 pt-4'>
            <CreateIncomeForm
              onSuccess={() => {
                setIncomeDialogOpen(false);
                handleRefreshData();
              }}
              onCancel={() => setIncomeDialogOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={expenseDialogOpen} onOpenChange={setExpenseDialogOpen}>
        <DialogContent className='sm:max-w-[480px] p-0 overflow-hidden'>
          <DialogHeader className='border-b bg-muted/20 px-6 py-4 text-left'>
            <DialogTitle className='text-lg font-semibold tracking-tight'>
              Registrar Gasto
            </DialogTitle>
            <DialogDescription className='text-xs text-muted-foreground'>
              Registra una salida de efectivo justificada en la caja activa.
            </DialogDescription>
          </DialogHeader>
          <div className='p-6 pt-4'>
            <CreateExpenseForm
              onSuccess={() => {
                setExpenseDialogOpen(false);
                handleRefreshData();
              }}
              onCancel={() => setExpenseDialogOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Close Cash Register Dialog */}
      <CloseCashRegisterDialog
        open={closeDialogOpen}
        onOpenChange={setCloseDialogOpen}
        activeCashRegister={activeCashRegister}
        onSuccess={handleRefreshData}
      />
    </div>
  );
}
