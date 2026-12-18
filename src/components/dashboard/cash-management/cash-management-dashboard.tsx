'use client';

import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import Link from 'next/link';
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Receipt,
  History
} from 'lucide-react';
import { ActiveCashRegisterWrapper } from './active-cash-register-wrapper';
import { CashRegistersHistoryTable } from './cash-registers-history-table';
import { CreateIncomeForm } from './create-income-form';
import { CreateExpenseForm } from './create-expense-form';
import { ExpensesTable } from './expenses-table';
import { IncomesTable } from './incomes-table';
import { GenerateReportDialog } from './generate-report-dialog';
import { useQuery } from '@tanstack/react-query';
import { cashRegisterService } from '@/services/cash-register';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function CashManagementDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshKey, setRefreshKey] = useState(0);
  const [incomeDialogOpen, setIncomeDialogOpen] = useState(false);
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  // Quick stats queries for active cash register
  const { data: activeRegister, isLoading: loadingRegister } = useQuery({
    queryKey: ['activeCashRegister', refreshKey],
    queryFn: cashRegisterService.getActiveRegister
  });

  const { data: incomesData, isLoading: loadingIncomes } = useQuery({
    queryKey: ['incomes-stats', refreshKey, activeRegister?.cashRegisterId],
    queryFn: () =>
      cashRegisterService.getIncomes({
        limit: 100,
        offset: 0,
        cashRegisterId: activeRegister ? Number(activeRegister.cashRegisterId) : undefined
      }),
    enabled: !!activeRegister?.cashRegisterId
  });

  const { data: expensesData, isLoading: loadingExpenses } = useQuery({
    queryKey: ['expenses-stats', refreshKey],
    queryFn: () => cashRegisterService.getExpenses({ limit: 100, offset: 0 })
  });

  const initialAmount = Number(activeRegister?.initialAmount || 0);
  const finalAmount = Number(activeRegister?.finalAmount ?? activeRegister?.initialAmount ?? 0);
  const totalIncomesAmount = (incomesData?.incomes || []).reduce(
    (acc: number, curr: any) => acc + (curr.status !== false ? Number(curr.amount) : 0),
    0
  );
  const totalExpensesAmount = (expensesData?.expenses || []).reduce(
    (acc: number, curr: any) => acc + (curr.status !== false ? Number(curr.amount) : 0),
    0
  );

  return (
    <PageContainer scrollable>
      <div className='space-y-3.5 sm:space-y-5'>
        {/* Page Header */}
        <div className='flex items-center justify-between gap-2 border-b pb-3 sm:pb-4'>
          <Heading
            title='Gestión de Caja'
            description='Control de apertura y cierre de caja, registro de cobros, ingresos extraordinarios, gastos y arqueo financiero.'
            details={[
              {
                title: 'Fondo Inicial Registrado',
                description:
                  'El monto ingresado al abrir quedará asentado como saldo base para el cuadre final en el arqueo de cierre.'
              },
              {
                title: 'Cobros y Facturación en Vivo',
                description:
                  'Todos los pagos de cuotas y servicios registrados en el sistema se vincularán automáticamente a la sesión activa.'
              },
              {
                title: 'Cierre y Arqueo Diario',
                description:
                  'Al concluir la jornada de cobros, utiliza la opción de cierre para generar el balance e imprimir el reporte PDF.'
              }
            ]}
          />
          <div className='flex shrink-0 items-center gap-2'>
            {!loadingRegister && !activeRegister && (
              <Button variant='outline' size='sm' asChild className='h-8 text-xs'>
                <Link href='/dashboard/cash-management/history'>
                  <History className='mr-1.5 h-3.5 w-3.5' />
                  <span className='hidden sm:inline'>Historial</span>
                </Link>
              </Button>
            )}
            <GenerateReportDialog />
          </div>
        </div>

        {/* Flat Typographic KPI Summary Strip */}
        <div className='grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl border overflow-hidden'>
          {/* 1. Estado de Caja */}
          <button
            type='button'
            onClick={() => setActiveTab('overview')}
            className='bg-card p-3 sm:p-4 text-left transition-colors hover:bg-muted/30 cursor-pointer min-w-0'
          >
            <span className='text-[11px] sm:text-xs font-medium text-muted-foreground block truncate'>
              Estado de Caja
            </span>
            {loadingRegister ? (
              <Skeleton className='mt-1.5 h-6 w-20' />
            ) : (
              <div className='mt-1 sm:mt-1.5 flex items-center gap-1.5'>
                <span
                  className={cn(
                    'h-2 w-2 rounded-full shrink-0',
                    activeRegister ? 'bg-emerald-500' : 'bg-zinc-400 dark:bg-zinc-600'
                  )}
                />
                <span className='text-base sm:text-xl font-bold tracking-tight text-foreground'>
                  {activeRegister ? 'Abierta' : 'Cerrada'}
                </span>
              </div>
            )}
            <p className='mt-0.5 hidden sm:block text-xs text-muted-foreground truncate'>
              {activeRegister
                ? `Iniciada con $${initialAmount.toFixed(2)}`
                : 'Requiere apertura para cobros'}
            </p>
          </button>

          {/* 2. Saldo en Caja */}
          <button
            type='button'
            onClick={() => setActiveTab('overview')}
            className='bg-card p-3 sm:p-4 text-left transition-colors hover:bg-muted/30 cursor-pointer min-w-0'
          >
            <span className='text-[11px] sm:text-xs font-medium text-muted-foreground block truncate'>
              Saldo en Caja
            </span>
            {loadingRegister ? (
              <Skeleton className='mt-1.5 h-6 w-24' />
            ) : (
              <p className='mt-1 sm:mt-1.5 text-base sm:text-xl font-bold tracking-tight tabular-nums text-foreground truncate'>
                ${finalAmount.toFixed(2)}
              </p>
            )}
            <p className='mt-0.5 hidden sm:block text-xs text-muted-foreground truncate'>
              Efectivo acumulado en sesión
            </p>
          </button>

          {/* 3. Ingresos */}
          <button
            type='button'
            onClick={() => setActiveTab('incomes')}
            className='bg-card p-3 sm:p-4 text-left transition-colors hover:bg-muted/30 cursor-pointer min-w-0'
          >
            <span className='text-[11px] sm:text-xs font-medium text-muted-foreground block truncate'>
              Ingresos Sesión
            </span>
            {loadingIncomes ? (
              <Skeleton className='mt-1.5 h-6 w-20' />
            ) : (
              <p
                className={cn(
                  'mt-1 sm:mt-1.5 text-base sm:text-xl font-bold tracking-tight tabular-nums truncate',
                  totalIncomesAmount > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-foreground'
                )}
              >
                {totalIncomesAmount > 0 ? '+' : ''}${totalIncomesAmount.toFixed(2)}
              </p>
            )}
            <p className='mt-0.5 hidden sm:block text-xs text-muted-foreground truncate'>
              {incomesData?.total ?? 0} registros de ingreso
            </p>
          </button>

          {/* 4. Gastos */}
          <button
            type='button'
            onClick={() => setActiveTab('expenses')}
            className='bg-card p-3 sm:p-4 text-left transition-colors hover:bg-muted/30 cursor-pointer min-w-0'
          >
            <span className='text-[11px] sm:text-xs font-medium text-muted-foreground block truncate'>
              Gastos Registrados
            </span>
            {loadingExpenses ? (
              <Skeleton className='mt-1.5 h-6 w-20' />
            ) : (
              <p
                className={cn(
                  'mt-1 sm:mt-1.5 text-base sm:text-xl font-bold tracking-tight tabular-nums truncate',
                  totalExpensesAmount > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-foreground'
                )}
              >
                {totalExpensesAmount > 0 ? '-' : ''}${totalExpensesAmount.toFixed(2)}
              </p>
            )}
            <p className='mt-0.5 hidden sm:block text-xs text-muted-foreground truncate'>
              {expensesData?.total ?? 0} egresos contabilizados
            </p>
          </button>
        </div>

        {/* Tabs Navigation */}
        <Tabs
          value={!activeRegister && activeTab !== 'history' ? 'overview' : activeTab}
          onValueChange={setActiveTab}
          className='w-full space-y-3'
        >
          {activeRegister && (
            <TabsList className='grid grid-cols-2 sm:inline-flex !h-auto sm:!h-9 w-full sm:w-auto items-center justify-start rounded-lg bg-muted p-1 text-muted-foreground gap-1'>
              <TabsTrigger value='overview' className='flex items-center justify-center gap-1.5 text-xs px-3 py-1.5 sm:py-1'>
                <Receipt className='h-3.5 w-3.5 shrink-0' />
                <span>Caja Activa</span>
              </TabsTrigger>
              <TabsTrigger value='incomes' className='flex items-center justify-center gap-1.5 text-xs px-3 py-1.5 sm:py-1'>
                <TrendingUp className='h-3.5 w-3.5 shrink-0' />
                <span>Ingresos</span>
              </TabsTrigger>
              <TabsTrigger value='expenses' className='flex items-center justify-center gap-1.5 text-xs px-3 py-1.5 sm:py-1'>
                <TrendingDown className='h-3.5 w-3.5 shrink-0' />
                <span>Gastos</span>
              </TabsTrigger>
              <TabsTrigger value='history' className='flex items-center justify-center gap-1.5 text-xs px-3 py-1.5 sm:py-1'>
                <History className='h-3.5 w-3.5 shrink-0' />
                <span>Historial</span>
              </TabsTrigger>
            </TabsList>
          )}

          {/* Tab 1: Overview (Active Register) */}
          <TabsContent value='overview' className='space-y-4 mt-0'>
            <ActiveCashRegisterWrapper key={refreshKey} onRefresh={handleRefresh} />
          </TabsContent>

          {/* Tab 2: Incomes */}
          <TabsContent value='incomes' className='space-y-4 mt-4'>
            <Card className='border shadow-sm'>
              <CardHeader className='pb-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0'>
                <div>
                  <div className='flex items-center gap-2'>
                    <CardTitle className='text-base font-semibold'>
                      Registro de Ingresos
                    </CardTitle>
                    <Badge variant='secondary' className='text-xs'>
                      {incomesData?.total ?? 0}
                    </Badge>
                  </div>
                  <CardDescription className='text-xs text-muted-foreground'>
                    Cobros extraordinarios y aportaciones registradas en la caja activa.
                  </CardDescription>
                </div>
                <Button
                  size='sm'
                  onClick={() => setIncomeDialogOpen(true)}
                  className='bg-emerald-600 hover:bg-emerald-700 text-white h-9 text-xs'
                >
                  <Plus className='mr-1.5 h-3.5 w-3.5' />
                  Nuevo Ingreso
                </Button>
              </CardHeader>
              <CardContent className='p-4 sm:p-6 pt-4 sm:pt-5'>
                <IncomesTable onRefresh={handleRefresh} />
              </CardContent>
            </Card>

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
                      handleRefresh();
                    }}
                    onCancel={() => setIncomeDialogOpen(false)}
                  />
                </div>
              </DialogContent>
            </Dialog>
          </TabsContent>

          {/* Tab 3: Expenses */}
          <TabsContent value='expenses' className='space-y-4 mt-4'>
            <Card className='border shadow-sm'>
              <CardHeader className='pb-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0'>
                <div>
                  <div className='flex items-center gap-2'>
                    <CardTitle className='text-base font-semibold'>
                      Registro de Gastos
                    </CardTitle>
                    <Badge variant='secondary' className='text-xs'>
                      {expensesData?.total ?? 0}
                    </Badge>
                  </div>
                  <CardDescription className='text-xs text-muted-foreground'>
                    Egresos y pagos justificados realizados con cargo a la caja activa.
                  </CardDescription>
                </div>
                <Button
                  size='sm'
                  onClick={() => setExpenseDialogOpen(true)}
                  className='bg-rose-600 hover:bg-rose-700 text-white h-9 text-xs'
                >
                  <Plus className='mr-1.5 h-3.5 w-3.5' />
                  Nuevo Gasto
                </Button>
              </CardHeader>
              <CardContent className='p-4 sm:p-6 pt-4 sm:pt-5'>
                <ExpensesTable onRefresh={handleRefresh} />
              </CardContent>
            </Card>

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
                      handleRefresh();
                    }}
                    onCancel={() => setExpenseDialogOpen(false)}
                  />
                </div>
              </DialogContent>
            </Dialog>
          </TabsContent>

          {/* Tab 4: History */}
          <TabsContent value='history' className='space-y-4 mt-4'>
            <Card className='border shadow-sm'>
              <CardHeader className='pb-4 border-b'>
                <CardTitle className='text-base font-semibold'>
                  Historial y Arqueos de Caja
                </CardTitle>
                <CardDescription className='text-xs text-muted-foreground'>
                  Consulta de aperturas, cierres anteriores y auditoría de recaudación por fecha.
                </CardDescription>
              </CardHeader>
              <CardContent className='p-4 sm:p-6 pt-4 sm:pt-5'>
                <CashRegistersHistoryTable key={refreshKey} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageContainer>
  );
}