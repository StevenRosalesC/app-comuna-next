'use client';

import React, { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import RequirementsTable from './dashboard/admin/requirements-table';
import AnnualFeesTable from './dashboard/admin/annual-fees-table';
import DocumentTypesTable from './dashboard/admin/document-types-table';
import NeighborhoodsTable from './dashboard/admin/neighborhoods-table';
import SiteSettingsForm from './dashboard/admin/site-settings-form';
import {
  ClipboardCheck,
  CircleDollarSign,
  IdCard,
  Building2,
  Globe
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { requirementsService } from '@/services/requirements';
import { getAnnualFees } from '@/services/annual-fee';
import { documentTypesService } from '@/services/document-types';
import { neighborhoodsService } from '@/services/neighborhoods';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export default function AdminView() {
  const [activeTab, setActiveTab] = useState('requirements');

  // Quick stats queries
  const { data: reqData, isLoading: reqLoading } = useQuery({
    queryKey: ['requirements-stats'],
    queryFn: () => requirementsService.list(1, 0)
  });

  const { data: feesData, isLoading: feesLoading } = useQuery({
    queryKey: ['annual-fees-stats'],
    queryFn: () => getAnnualFees({ limit: 1, offset: 0 })
  });

  const { data: docData, isLoading: docLoading } = useQuery({
    queryKey: ['doc-types-stats'],
    queryFn: () => documentTypesService.list(1, 0)
  });

  const { data: neighData, isLoading: neighLoading } = useQuery({
    queryKey: ['neighborhoods-stats'],
    queryFn: () =>
      neighborhoodsService.getNeighborhoods({
        limit: 1,
        offset: 0
      })
  });

  return (
    <PageContainer scrollable>
      <div className='space-y-6'>
        {/* Header */}
        <div className='flex flex-col gap-2'>
          <Heading
            title='Panel de Administración'
            description='Gestión centralizada de parámetros comunales, requisitos de membresía, cuotas anuales, tipos de documentos y barrios.'
          />
        </div>
        <Separator />

        {/* Flat Typographic KPI Summary Strip */}
        <div className='grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x rounded-xl border bg-card overflow-hidden'>
          <button
            type='button'
            onClick={() => setActiveTab('requirements')}
            className={cn(
              'p-4 sm:p-5 text-left transition-colors hover:bg-muted/30 cursor-pointer',
              activeTab === 'requirements' && 'bg-muted/40'
            )}
          >
            <span className='text-xs font-medium text-muted-foreground'>
              Requisitos
            </span>
            {reqLoading ? (
              <Skeleton className='mt-2 h-7 w-16' />
            ) : (
              <p className='mt-2 text-lg sm:text-2xl font-bold tracking-tight tabular-nums text-foreground'>
                {reqData?.count ?? 0}
              </p>
            )}
            <p className='mt-1 text-xs text-muted-foreground'>
              Requisitos para ser comunero
            </p>
          </button>

          <button
            type='button'
            onClick={() => setActiveTab('annual-fees')}
            className={cn(
              'p-4 sm:p-5 border-l lg:border-l-0 text-left transition-colors hover:bg-muted/30 cursor-pointer',
              activeTab === 'annual-fees' && 'bg-muted/40'
            )}
          >
            <span className='text-xs font-medium text-muted-foreground'>
              Cuotas Anuales
            </span>
            {feesLoading ? (
              <Skeleton className='mt-2 h-7 w-16' />
            ) : (
              <p className='mt-2 text-lg sm:text-2xl font-bold tracking-tight tabular-nums text-foreground'>
                {feesData?.count ?? 0}
              </p>
            )}
            <p className='mt-1 text-xs text-muted-foreground'>
              Periodos configurados
            </p>
          </button>

          <button
            type='button'
            onClick={() => setActiveTab('document-types')}
            className={cn(
              'p-4 sm:p-5 text-left transition-colors hover:bg-muted/30 cursor-pointer',
              activeTab === 'document-types' && 'bg-muted/40'
            )}
          >
            <span className='text-xs font-medium text-muted-foreground'>
              Tipos de Documento
            </span>
            {docLoading ? (
              <Skeleton className='mt-2 h-7 w-16' />
            ) : (
              <p className='mt-2 text-lg sm:text-2xl font-bold tracking-tight tabular-nums text-foreground'>
                {docData?.count ?? 0}
              </p>
            )}
            <p className='mt-1 text-xs text-muted-foreground'>
              Documentos admitidos
            </p>
          </button>

          <button
            type='button'
            onClick={() => setActiveTab('neighborhoods')}
            className={cn(
              'p-4 sm:p-5 border-l lg:border-l-0 text-left transition-colors hover:bg-muted/30 cursor-pointer',
              activeTab === 'neighborhoods' && 'bg-muted/40'
            )}
          >
            <span className='text-xs font-medium text-muted-foreground'>
              Barrios
            </span>
            {neighLoading ? (
              <Skeleton className='mt-2 h-7 w-16' />
            ) : (
              <p className='mt-2 text-lg sm:text-2xl font-bold tracking-tight tabular-nums text-foreground'>
                {neighData?.count ?? 0}
              </p>
            )}
            <p className='mt-1 text-xs text-muted-foreground'>
              Sectores registrados
            </p>
          </button>
        </div>

        {/* Tab Navigation */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className='w-full space-y-4'
        >
          <TabsList className='grid w-full grid-cols-2 gap-1 sm:inline-flex sm:w-auto !h-auto sm:!h-10 p-1'>
            <TabsTrigger value='requirements' className='flex items-center justify-center gap-2 py-2 sm:py-1.5 text-xs sm:text-sm'>
              <ClipboardCheck className='h-4 w-4 shrink-0' />
              <span>Requisitos</span>
            </TabsTrigger>
            <TabsTrigger value='annual-fees' className='flex items-center justify-center gap-2 py-2 sm:py-1.5 text-xs sm:text-sm'>
              <CircleDollarSign className='h-4 w-4 shrink-0' />
              <span>Cuotas Anuales</span>
            </TabsTrigger>
            <TabsTrigger value='document-types' className='flex items-center justify-center gap-2 py-2 sm:py-1.5 text-xs sm:text-sm'>
              <IdCard className='h-4 w-4 shrink-0' />
              <span>Tipos de Documentos</span>
            </TabsTrigger>
            <TabsTrigger value='neighborhoods' className='flex items-center justify-center gap-2 py-2 sm:py-1.5 text-xs sm:text-sm'>
              <Building2 className='h-4 w-4 shrink-0' />
              <span>Barrios</span>
            </TabsTrigger>
            <TabsTrigger value='site-settings' className='flex items-center justify-center gap-2 py-2 sm:py-1.5 text-xs sm:text-sm col-span-2 sm:col-span-1'>
              <Globe className='h-4 w-4 shrink-0' />
              <span>Página de Inicio</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Requirements */}
          <TabsContent value='requirements' className='space-y-4'>
            <Card>
              <CardContent className='pt-6'>
                <RequirementsTable />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 2: Annual Fees */}
          <TabsContent value='annual-fees' className='space-y-4'>
            <Card>
              <CardContent className='pt-6'>
                <AnnualFeesTable />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 3: Document Types */}
          <TabsContent value='document-types' className='space-y-4'>
            <Card>
              <CardContent className='pt-6'>
                <DocumentTypesTable />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 4: Neighborhoods */}
          <TabsContent value='neighborhoods' className='space-y-4'>
            <Card>
              <CardContent className='pt-6'>
                <NeighborhoodsTable />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 5: Site Settings */}
          <TabsContent value='site-settings' className='space-y-4'>
            <SiteSettingsForm />
          </TabsContent>
        </Tabs>
      </div>
    </PageContainer>
  );
}
