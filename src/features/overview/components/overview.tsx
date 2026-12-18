'use client';
import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { useSessionContext } from '@/components/providers/session-Provider';
import { DashboardSummary } from './dashboard-summary';
import { LatestNews } from './latest-news';
import { PendingRequirements } from './pending-requirements';
import { RecentMovements } from './recent-movements';
import { MembersByNeighborhood } from './members-by-neighborhood';
import { MembersOverdueFees } from './members-overdue-fees';
import { UsersByRole } from './users-by-role';
import { DateRangeFilter } from './date-range-filter';

export default function OverViewPage() {
  const { session } = useSessionContext();
  const [dateRange, setDateRange] = useState<string | undefined>();
  const fullName = [session?.firstName, session?.lastName]
    .filter(Boolean)
    .join(' ');

  return (
    <PageContainer scrollable>
      <div className='space-y-6'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
          <Heading
            title={fullName ? `Hola, ${fullName}` : 'Hola'}
            description='Resumen de actividad y métricas del sistema.'
          />
          <DateRangeFilter onDateRangeChange={setDateRange} />
        </div>
        <Separator />

        {/* Dashboard Summary Cards */}
        <DashboardSummary />

        {/* Main Dashboard Grid */}
        <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
          {/* Columna 1: Noticias y Requisitos */}
          <div className='space-y-6 lg:col-span-2'>
            <LatestNews limit={5} dateRange={dateRange} />
            <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
              <PendingRequirements limit={5} dateRange={dateRange} />
              <MembersOverdueFees limit={5} dateRange={dateRange} />
            </div>
            <RecentMovements limit={8} dateRange={dateRange} />
          </div>
          {/* Columna 2: Gráficos */}
          <div className='space-y-6'>
            <MembersByNeighborhood dateRange={dateRange} />
            <UsersByRole dateRange={dateRange} />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
