'use client';

import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import NoticesDataTable from './notices-datatable';

export default function DashboardNoticesView() {
  return (
    <PageContainer>
      <div className='space-y-6'>
        <Heading
          title='Noticias y Comunicados'
          description='Publica y administra las noticias y novedades de la comuna.'
        />
        <Separator />
        <NoticesDataTable />
      </div>
    </PageContainer>
  );
}
