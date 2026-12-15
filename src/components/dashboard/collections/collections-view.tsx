'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Megaphone,
  CheckCircle2,
  Lock,
  UserCheck,
  User,
  FileText,
  Loader2
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { collectionsService } from '@/services/collections';
import { CreateCollectionDialog } from './create-collection-dialog';
import { CollectionReasonType } from '@/interfaces/collections';
import { usePermissionsStore } from '@/store/permissionsStore';
import { ValidModules, ValidActions } from '@/constants/permissions';

export function CollectionsView() {
  const { permissions } = usePermissionsStore();
  const canCreate = permissions?.[ValidModules.COLLECTIONS]?.includes(
    ValidActions.CREATE_COLLECTION
  ) ?? true;

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReason, setSelectedReason] = useState<string>('ALL');
  const [isExportingGeneralPdf, setIsExportingGeneralPdf] = useState(false);
  const [exportingCardId, setExportingCardId] = useState<string | null>(null);

  // Fetch collections
  const {
    data: collectionsData,
    isLoading,
    refetch
  } = useQuery({
    queryKey: ['collections-list'],
    queryFn: () => collectionsService.getCollections({ limit: 100 })
  });

  const collections = collectionsData?.data || [];

  // General PDF Report Download
  const handleExportGeneralPdf = async () => {
    setIsExportingGeneralPdf(true);
    try {
      await collectionsService.downloadCollectionsGeneralReportPdf();
      toast.success('¡Informe General Consolidado PDF descargado! 📄');
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Error al descargar el informe consolidado en PDF'
      );
    } finally {
      setIsExportingGeneralPdf(false);
    }
  };

  // Specific Collection PDF Report Download
  const handleExportCardPdf = async (collectionId: string, title?: string) => {
    setExportingCardId(collectionId);
    try {
      await collectionsService.downloadCollectionReportPdf(collectionId, title);
      toast.success(`¡Informe PDF de "${title || 'Colecta'}" descargado! 📄`);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Error al descargar el informe PDF de la colecta'
      );
    } finally {
      setExportingCardId(null);
    }
  };

  // Filter collections
  const filteredCollections = useMemo(() => {
    return collections.filter((c) => {
      // Tab filter
      if (activeTab === 'ACTIVE' && c.collectionStatus !== 'ACTIVE') return false;
      if (activeTab === 'CLOSED' && c.collectionStatus !== 'CLOSED') return false;

      // Reason filter
      if (selectedReason !== 'ALL' && c.reasonType !== selectedReason) return false;

      // Search
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const titleMatch = c.title?.toLowerCase().includes(query);
        const nameMatch = c.beneficiaryName?.toLowerCase().includes(query);
        const notesMatch = c.notes?.toLowerCase().includes(query);
        if (!titleMatch && !nameMatch && !notesMatch) return false;
      }

      return true;
    });
  }, [collections, activeTab, selectedReason, searchTerm]);

  // Financial KPI totals
  const stats = useMemo(() => {
    const totalActive = collections.filter((c) => c.collectionStatus === 'ACTIVE').length;
    const totalCollected = collections.reduce(
      (acc, c) => acc + Number(c.summary?.totalCollected || 0),
      0
    );
    const totalRetained = collections.reduce(
      (acc, c) =>
        acc +
        Number(
          c.summary?.retainedForFund ||
            (Number(c.summary?.totalCollected || 0) * (c.fundRetentionPercentage || 10)) / 100
        ),
      0
    );
    const totalBeneficiaries = collections.length;

    return {
      totalActive,
      totalCollected,
      totalRetained,
      totalBeneficiaries
    };
  }, [collections]);

  const getReasonBadge = (reason: CollectionReasonType | string) => {
    switch (reason) {
      case 'HEALTH':
        return (
          <Badge className='bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[11px]'>
            Salud / Enfermedad
          </Badge>
        );
      case 'DEATH':
        return (
          <Badge className='bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 text-[11px]'>
            Fallecimiento
          </Badge>
        );
      default:
        return (
          <Badge variant='outline' className='text-[11px]'>
            Solidario
          </Badge>
        );
    }
  };

  return (
    <PageContainer scrollable>
      <div className='space-y-5 pb-12'>
        {/* Header */}
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <Heading
            title='Colectas Solidarias'
            description='Gestión de colectas, mesa de recaudación en vivo y liquidación hacia fondos comunales.'
          />
          <div className='flex flex-wrap items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              onClick={handleExportGeneralPdf}
              disabled={isExportingGeneralPdf}
              className='h-9 text-xs'
            >
              {isExportingGeneralPdf ? (
                <Loader2 className='mr-1.5 h-3.5 w-3.5 animate-spin' />
              ) : (
                <FileText className='mr-1.5 h-3.5 w-3.5' />
              )}
              Informe General PDF
            </Button>

            {canCreate && (
              <Button
                size='sm'
                onClick={() => setCreateDialogOpen(true)}
                className='h-9 text-xs'
              >
                <Plus className='mr-1.5 h-3.5 w-3.5' />
                Nueva Colecta
              </Button>
            )}
          </div>
        </div>

        {/* Typographic KPI Strip */}
        <div className='grid grid-cols-2 divide-y rounded-xl border bg-card lg:grid-cols-4 lg:divide-x lg:divide-y-0'>
          <div className='min-w-0 space-y-1 border-r p-3.5 sm:p-4 lg:border-r-0'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Colectas activas
            </span>
            <p className='text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              {stats.totalActive}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              En proceso de recaudación
            </p>
          </div>

          <div className='min-w-0 space-y-1 p-3.5 sm:p-4'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Total recaudado
            </span>
            <p className='text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              ${stats.totalCollected.toFixed(2)}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              Acumulado histórico
            </p>
          </div>

          <div className='min-w-0 space-y-1 border-r p-3.5 sm:p-4 lg:border-r-0'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Retención fondos
            </span>
            <p className='text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              ${stats.totalRetained.toFixed(2)}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              Transferido a fondos comunales
            </p>
          </div>

          <div className='min-w-0 space-y-1 p-3.5 sm:p-4'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Familias apoyadas
            </span>
            <p className='text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              {stats.totalBeneficiaries}
            </p>
            <p className='truncate text-[11px] text-muted-foreground'>
              Colectas registradas
            </p>
          </div>
        </div>

        {/* Filter Bar & Tabs */}
        <div className='rounded-xl border bg-card p-3.5 sm:p-4'>
          <div className='flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center'>
            {/* Tabs */}
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className='w-full sm:w-auto'
            >
              <TabsList className='grid w-full grid-cols-3 sm:w-auto'>
                <TabsTrigger value='ALL' className='text-xs tabular-nums'>
                  Todas ({collections.length})
                </TabsTrigger>
                <TabsTrigger value='ACTIVE' className='text-xs tabular-nums'>
                  Activas ({stats.totalActive})
                </TabsTrigger>
                <TabsTrigger value='CLOSED' className='text-xs tabular-nums'>
                  Cerradas ({collections.length - stats.totalActive})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Filter controls */}
            <div className='flex flex-1 flex-col items-stretch gap-2.5 sm:flex-row sm:items-center sm:justify-end'>
              <div className='relative w-full sm:w-64'>
                <Search className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  placeholder='Buscar por título, beneficiario...'
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className='h-9 pl-9 text-xs'
                />
              </div>

              <Select
                value={selectedReason}
                onValueChange={setSelectedReason}
              >
                <SelectTrigger className='h-9 w-full text-xs sm:w-48'>
                  <SelectValue placeholder='Motivo' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>Todos los motivos</SelectItem>
                  <SelectItem value='HEALTH'>Salud / Enfermedad</SelectItem>
                  <SelectItem value='DEATH'>Fallecimiento</SelectItem>
                  <SelectItem value='OTHER'>Otros motivos</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Collection Cards Grid */}
        {isLoading ? (
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
            {[1, 2, 3].map((i) => (
              <Card key={i} className='space-y-4 rounded-xl p-5'>
                <Skeleton className='h-6 w-3/4' />
                <Skeleton className='h-4 w-1/2' />
                <Skeleton className='h-20 w-full rounded-lg' />
                <Skeleton className='h-9 w-full rounded-lg' />
              </Card>
            ))}
          </div>
        ) : filteredCollections.length === 0 ? (
          <div className='space-y-3 rounded-xl border border-dashed bg-muted/15 p-10 text-center text-muted-foreground'>
            <div className='mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted/60'>
              <Megaphone className='h-6 w-6 opacity-70' />
            </div>
            <h3 className='text-sm font-semibold text-foreground sm:text-base'>
              No se encontraron colectas
            </h3>
            <p className='mx-auto max-w-sm text-xs'>
              No hay registros que coincidan con los filtros de búsqueda seleccionados.
            </p>
            {canCreate && (
              <Button
                variant='outline'
                size='sm'
                onClick={() => setCreateDialogOpen(true)}
                className='mt-2'
              >
                <Plus className='mr-1.5 h-3.5 w-3.5' />
                Crear primera colecta
              </Button>
            )}
          </div>
        ) : (
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
            {filteredCollections.map((c) => {
              const isClosed = c.collectionStatus === 'CLOSED';
              const totalCollected = Number(c.summary?.totalCollected || 0);
              const totalExpected = Number(c.summary?.totalExpected || 1);
              const progressPercentage = Math.min(
                100,
                Math.round((totalCollected / (totalExpected || 1)) * 100)
              );
              const isExportingThis = exportingCardId === c.collectionId;

              return (
                <Card
                  key={c.collectionId}
                  className={`flex flex-col overflow-hidden rounded-xl py-0 transition-colors ${
                    isClosed ? 'bg-card/70' : 'bg-card'
                  }`}
                >
                  <CardHeader className='space-y-2.5 p-4 pb-3'>
                    <div className='flex items-center justify-between gap-2'>
                      {getReasonBadge(c.reasonType)}
                      {isClosed ? (
                        <Badge
                          variant='secondary'
                          className='gap-1 text-[11px] font-medium text-muted-foreground'
                        >
                          <Lock className='h-3 w-3' />
                          Cerrada
                        </Badge>
                      ) : (
                        <Badge
                          variant='outline'
                          className='gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-[11px] font-medium text-emerald-700 dark:text-emerald-300'
                        >
                          <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                          Activa
                        </Badge>
                      )}
                    </div>

                    <div>
                      <CardTitle className='line-clamp-1 text-base font-semibold text-foreground'>
                        {c.title}
                      </CardTitle>
                      <CardDescription className='mt-1 flex items-center gap-1.5 text-xs text-muted-foreground'>
                        {c.beneficiaryMemberId ? (
                          <UserCheck className='h-3.5 w-3.5 shrink-0 text-primary' />
                        ) : (
                          <User className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                        )}
                        <span className='truncate font-medium text-foreground'>
                          {c.beneficiaryName}
                        </span>
                        {c.beneficiaryRelation && (
                          <span className='truncate text-[11px]'>
                            ({c.beneficiaryRelation})
                          </span>
                        )}
                      </CardDescription>
                    </div>
                  </CardHeader>

                  <CardContent className='flex-1 space-y-3.5 p-4 pt-0 text-xs'>
                    {/* Financial Progress */}
                    <div className='space-y-2 rounded-lg border bg-muted/20 p-3'>
                      <div className='flex items-center justify-between font-medium'>
                        <span className='text-muted-foreground'>Recaudado</span>
                        <span className='text-sm font-bold text-foreground tabular-nums'>
                          ${totalCollected.toFixed(2)}
                        </span>
                      </div>

                      <Progress value={progressPercentage} className='h-1.5' />

                      <div className='flex items-center justify-between text-[11px] text-muted-foreground tabular-nums'>
                        <span>
                          Cuota: ${Number(c.baseAmount || 5).toFixed(2)}
                        </span>
                        <span>
                          Retención: {c.fundRetentionPercentage || 10}%
                        </span>
                      </div>
                    </div>

                    {/* Operational counter strip */}
                    {c.summary && (
                      <div className='grid grid-cols-3 divide-x rounded-lg border bg-muted/15 py-1.5 text-center text-[11px] text-muted-foreground tabular-nums'>
                        <div className='px-1'>
                          <div className='font-semibold text-amber-700 dark:text-amber-400'>
                            {c.summary.countPending || 0}
                          </div>
                          <span>Pendientes</span>
                        </div>
                        <div className='px-1'>
                          <div className='font-semibold text-emerald-700 dark:text-emerald-400'>
                            {c.summary.countPaid || 0}
                          </div>
                          <span>Pagados</span>
                        </div>
                        <div className='px-1'>
                          <div className='font-semibold text-blue-700 dark:text-blue-400'>
                            {c.summary.countAnnounced || 0}
                          </div>
                          <span>Anunciados</span>
                        </div>
                      </div>
                    )}
                  </CardContent>

                  <div className='flex items-center gap-2 border-t bg-muted/10 p-3.5'>
                    <Button
                      asChild
                      variant={isClosed ? 'outline' : 'default'}
                      size='sm'
                      className='h-8 flex-1 text-xs font-medium'
                    >
                      <Link href={`/dashboard/collections/${c.collectionId}`}>
                        {!isClosed ? (
                          <>
                            <Megaphone className='mr-1.5 h-3.5 w-3.5' />
                            Abrir mesa
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className='mr-1.5 h-3.5 w-3.5' />
                            Ver balance
                          </>
                        )}
                      </Link>
                    </Button>

                    <Button
                      variant='outline'
                      size='icon'
                      title='Descargar Informe PDF Oficial'
                      aria-label='Descargar Informe PDF Oficial'
                      onClick={() => handleExportCardPdf(c.collectionId, c.title)}
                      disabled={isExportingThis}
                      className='h-8 w-8 shrink-0'
                    >
                      {isExportingThis ? (
                        <Loader2 className='h-4 w-4 animate-spin' />
                      ) : (
                        <FileText className='h-4 w-4' />
                      )}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Create Dialog */}
        <CreateCollectionDialog
          open={createDialogOpen}
          onOpenChange={setCreateDialogOpen}
          onSuccess={() => refetch()}
        />
      </div>
    </PageContainer>
  );
}
