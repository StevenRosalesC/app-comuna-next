'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { dashboardService, type DashboardSummary } from '@/services/dashboard';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';

export function DashboardSummary() {
  const { data: summary, isLoading, isError } = useQuery<DashboardSummary>({
    queryKey: ['dashboard-summary'],
    queryFn: dashboardService.getSummary
  });

  if (isLoading) {
    return (
      <div className='grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 divide-y xl:divide-y-0 xl:divide-x rounded-xl border bg-card overflow-hidden'>
        {[...Array(7)].map((_, i) => (
          <div key={i} className='p-4 space-y-2'>
            <Skeleton className='h-3.5 w-20' />
            <Skeleton className='h-7 w-14' />
          </div>
        ))}
      </div>
    );
  }

  if (isError || !summary) {
    return (
      <Card>
        <CardContent className='flex items-center justify-center h-24'>
          <p className='text-sm text-muted-foreground'>Error al cargar los datos</p>
        </CardContent>
      </Card>
    );
  }

  const items = [
    {
      title: 'Miembros',
      value: summary.totalMembers.toLocaleString(),
      tone: 'default' as const
    },
    {
      title: 'Usuarios',
      value: summary.totalUsers.toLocaleString(),
      tone: 'default' as const
    },
    {
      title: 'Cuotas anuales',
      value: summary.totalAnnualFees.toLocaleString(),
      tone: 'default' as const
    },
    {
      title: 'Cuotas pagadas',
      value: summary.totalPaidFees.toLocaleString(),
      tone: 'default' as const
    },
    {
      title: 'Cuotas pendientes',
      value: summary.totalPendingFees.toLocaleString(),
      tone: 'default' as const
    },
    {
      title: 'Ingresos',
      value: `$${summary.totalIncome.toLocaleString()}`,
      tone: summary.totalIncome > 0 ? ('positive' as const) : ('default' as const)
    },
    {
      title: 'Gastos',
      value: `$${summary.totalExpense.toLocaleString()}`,
      tone: summary.totalExpense > 0 ? ('negative' as const) : ('default' as const)
    }
  ];

  return (
    <div className='grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 divide-y xl:divide-y-0 xl:divide-x rounded-xl border bg-card overflow-hidden'>
      {items.map((item, index) => (
        <div
          key={index}
          className={cn(
            'p-4 space-y-1',
            index % 2 === 1 && 'border-l sm:border-l-0',
            index % 4 !== 0 && 'sm:border-l xl:border-l-0'
          )}
        >
          <span className='text-xs font-medium text-muted-foreground block truncate'>
            {item.title}
          </span>
          <p
            className={cn(
              'text-lg sm:text-xl font-bold tracking-tight tabular-nums',
              item.tone === 'positive' && 'text-emerald-600 dark:text-emerald-400',
              item.tone === 'negative' && 'text-rose-600 dark:text-rose-400',
              item.tone === 'default' && 'text-foreground'
            )}
          >
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
} 
