'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  ArrowLeft,
  DollarSign,
  Megaphone,
  UserPlus,
  Lock,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  User,
  MapPin,
  Volume2,
  Users,
  Star,
  Check,
  Building2,
  FileText,
  Loader2,
  MoreVertical
} from 'lucide-react';
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collectionsService } from '@/services/collections';
import { neighborhoodsService, Neighborhood } from '@/services/neighborhoods';
import { Contribution } from '@/interfaces/collections';
import { Member } from '@/interfaces/members';
import { PayContributionDialog } from './pay-contribution-dialog';
import { ExternalContributionDialog } from './external-contribution-dialog';
import { CloseCollectionDialog } from './close-collection-dialog';
import { usePermissionsStore } from '@/store/permissionsStore';
import { ValidModules, ValidActions } from '@/constants/permissions';

interface UnifiedComuneroItem {
  key: string;
  isExternal: boolean;
  memberId: string | null;
  contributionId: string; // Guaranteed UUID
  hasExistingContribution: boolean;
  member: Member | null;
  person: any;
  fullName: string;
  identification: string;
  houseNumber: string;
  neighborhoodName: string;
  neighborhoodId: string;
  isSenior: boolean;
  isDisability: boolean;
  isBeneficiary: boolean;
  suggestedAmount: number;
  paidAmount: number;
  contributionStatus: 'PENDING' | 'PAID' | 'ANNOUNCED' | 'EXONERATED';
  notes: string;
  paidAt?: string;
  announcedAt?: string;
  rawContribution: Contribution | null;
}

function isSeniorCitizen(birthDate?: string | Date): boolean {
  if (!birthDate) return false;
  try {
    const dob = new Date(birthDate);
    if (isNaN(dob.getTime())) return false;
    const diffMs = Date.now() - dob.getTime();
    const ageDate = new Date(diffMs);
    const age = Math.abs(ageDate.getUTCFullYear() - 1970);
    return age >= 65;
  } catch {
    return false;
  }
}

/**
 * Normalizes contribution object across various backend naming styles (camelCase / snake_case)
 */
function normalizeContribution(c: any, defaultCollectionId: string = ''): Contribution {
  if (!c) return c;
  const contributionId = c.contributionId || c.contribution_id || c.id || '';
  const collectionId = c.collectionId || c.collection_id || defaultCollectionId;
  const memberId =
    c.memberId ?? c.member_id ?? c.member?.memberId ?? c.member?.member_id ?? c.member?.id ?? null;
  const externalDonorName = c.externalDonorName || c.external_donor_name || null;
  const isExternal = Boolean(
    c.isExternal ?? c.is_external ?? (memberId == null || externalDonorName)
  );
  const amount = Number(c.amount ?? 0);
  const suggestedAmount = Number(c.suggestedAmount ?? c.suggested_amount ?? amount);
  const contributionStatus = c.contributionStatus || c.contribution_status || c.status || 'PENDING';
  const discountType = c.discountType || c.discount_type || 'NONE';
  const discountPercentage = Number(c.discountPercentage ?? c.discount_percentage ?? 0);
  const notes = c.notes || '';
  const paidAt = c.paidAt || c.paid_at;
  const announcedAt = c.announcedAt || c.announced_at;

  const rawMember = c.member;
  const rawPerson = rawMember?.person || c.person;

  return {
    contributionId: String(contributionId),
    collectionId: String(collectionId),
    memberId: memberId != null ? String(memberId) : null,
    isExternal,
    externalDonorName,
    amount,
    suggestedAmount,
    contributionStatus,
    discountType,
    discountPercentage,
    notes,
    paidAt,
    announcedAt,
    member: rawMember || rawPerson ? {
      memberId: String(memberId || rawMember?.memberId || rawMember?.id || ''),
      houseNumber: rawMember?.houseNumber || rawMember?.house_number || '',
      person: {
        personId: rawPerson?.personId || rawPerson?.person_id || rawPerson?.id,
        identification: String(rawPerson?.identification || rawPerson?.id_card || rawPerson?.dni || '').trim(),
        firstName: rawPerson?.firstName || rawPerson?.first_name || '',
        lastName: rawPerson?.lastName || rawPerson?.last_name || '',
        birthDate: rawPerson?.birthDate || rawPerson?.birth_date,
        hasDisability: Boolean(rawPerson?.hasDisability ?? rawPerson?.has_disability),
        disabilityPercentage: Number(rawPerson?.disabilityPercentage ?? rawPerson?.disability_percentage ?? 0),
        neighborhoodId: rawPerson?.neighborhoodId || rawPerson?.neighborhood_id || null,
        neighborhood: rawPerson?.neighborhood || undefined
      }
    } : undefined
  };
}

export function LiveCollectionPanel({ collectionId: propCollectionId }: { collectionId?: string }) {
  const params = useParams<{ id: string }>();
  const collectionId = (params?.id as string) || propCollectionId || '';

  const queryClient = useQueryClient();
  const { permissions } = usePermissionsStore();

  // Permissions
  const canPay = permissions?.[ValidModules.COLLECTIONS]?.includes(
    ValidActions.PAY_CONTRIBUTION
  ) ?? true;
  const canAnnounce = permissions?.[ValidModules.COLLECTIONS]?.includes(
    ValidActions.ANNOUNCE_CONTRIBUTION
  ) ?? true;
  const canClose = permissions?.[ValidModules.COLLECTIONS]?.includes(
    ValidActions.CLOSE_COLLECTION
  ) ?? true;

  // Local UI filters & pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 15;

  // Dialogs
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [selectedContribution, setSelectedContribution] = useState<Contribution | null>(null);
  const [externalDialogOpen, setExternalDialogOpen] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [announcingId, setAnnouncingId] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    if (!collectionId) return;
    setIsExportingPdf(true);
    try {
      await collectionsService.downloadCollectionReportPdf(
        collectionId,
        collection?.title || 'Colecta'
      );
      toast.success('¡Informe PDF descargado correctamente! 📄');
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Error al descargar el informe PDF de la colecta'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Debounce search & reset pagination on filter change
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPageIndex(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch collection details & summary
  const {
    data: collection,
    isLoading: loadingCollection,
    refetch: refetchCollection
  } = useQuery({
    queryKey: ['collection', collectionId],
    queryFn: () => collectionsService.getCollectionById(collectionId),
    enabled: Boolean(collectionId)
  });

  // Fetch neighborhoods list
  const { data: neighborhoodsData, isLoading: loadingNeighborhoods } = useQuery({
    queryKey: ['neighborhoods-list'],
    queryFn: () => neighborhoodsService.getNeighborhoods({ limit: 100 })
  });

  const neighborhoodsList: Neighborhood[] = neighborhoodsData?.neighborhoods || [];

  const isAllNeighborhoods = selectedNeighborhoodId === 'ALL';

  const activeNeighborhoodObj = useMemo(() => {
    if (isAllNeighborhoods) return null;
    return (
      neighborhoodsList.find((n) => n.neighborhoodId === selectedNeighborhoodId) ||
      null
    );
  }, [neighborhoodsList, selectedNeighborhoodId, isAllNeighborhoods]);

  const activeNeighborhoodId = isAllNeighborhoods
    ? 'ALL'
    : activeNeighborhoodObj?.neighborhoodId || selectedNeighborhoodId;
  const activeNeighborhoodName = isAllNeighborhoods
    ? 'Todos los barrios'
    : activeNeighborhoodObj?.neighborhoodName || 'Barrio seleccionado';

  // Single paginated query with backend-calculated filter counts
  const {
    data: contributionsResponse,
    isLoading: loadingContributions,
    refetch: refetchContributions,
    isFetching: isFetchingContributions
  } = useQuery({
    queryKey: [
      'collection-contributions',
      collectionId,
      activeNeighborhoodId,
      debouncedSearch,
      statusFilter,
      pageIndex,
      pageSize
    ],
    queryFn: () =>
      collectionsService.getContributions(collectionId, {
        limit: pageSize,
        offset: pageIndex * pageSize,
        search: debouncedSearch || undefined,
        neighborhoodId:
          statusFilter === 'EXTERNAL' || isAllNeighborhoods
            ? undefined
            : activeNeighborhoodId || undefined,
        contributionStatus:
          statusFilter !== 'ALL' && statusFilter !== 'EXTERNAL'
            ? (statusFilter as any)
            : undefined,
        isExternal: statusFilter === 'EXTERNAL' ? true : undefined
      }),
    enabled: Boolean(collectionId),
    placeholderData: keepPreviousData
  });

  // Strict closed check supporting all backend properties
  const isClosed =
    collection?.collectionStatus === 'CLOSED' ||
    (collection as any)?.status === 'CLOSED' ||
    (collection as any)?.collection_status === 'CLOSED';

  // Announce mutation
  const announceMutation = useMutation({
    mutationFn: (contributionId: string) =>
      collectionsService.announceContribution(contributionId),
    onMutate: (id) => setAnnouncingId(id),
    onSuccess: () => {
      toast.success('Aporte anunciado públicamente por altavoz');
      queryClient.invalidateQueries({
        queryKey: ['collection-contributions', collectionId]
      });
      queryClient.invalidateQueries({ queryKey: ['collection', collectionId] });
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || 'Error al marcar como anunciado'
      );
    },
    onSettled: () => setAnnouncingId(null)
  });

  const handleRefreshAll = () => {
    refetchCollection();
    refetchContributions();
  };

  const normalizedContributions = useMemo<Contribution[]>(() => {
    const rawList = contributionsResponse?.data || [];
    return rawList.map((raw) => normalizeContribution(raw, collectionId));
  }, [contributionsResponse?.data, collectionId]);

  const handlePayClick = (item: UnifiedComuneroItem) => {
    if (isClosed) {
      toast.error(
        'Esta colecta ya se encuentra cerrada y liquidada. No se admiten nuevos pagos.'
      );
      return;
    }

    if (item.rawContribution?.contributionId) {
      setSelectedContribution(item.rawContribution);
      setPayDialogOpen(true);
      return;
    }

    toast.error('No se encontró el registro de aporte para este socio');
  };

  const handleAnnounceClick = (contributionId: string) => {
    if (!contributionId) {
      toast.error('No se encontró el UUID del aporte para anunciar');
      return;
    }
    announceMutation.mutate(contributionId);
  };

  // Map paginated backend contributions to display items
  const filteredComuneros = useMemo<UnifiedComuneroItem[]>(() => {
    const baseAmount = Number(collection?.baseAmount || 5.0);

    return normalizedContributions.map((c) => {
      if (c.isExternal) {
        return {
          key: `ext-${c.contributionId}`,
          isExternal: true,
          memberId: null,
          contributionId: c.contributionId,
          hasExistingContribution: true,
          member: null,
          person: null,
          fullName: c.externalDonorName || 'Donante Externo',
          identification: 'Externo',
          houseNumber: '-',
          neighborhoodName: 'Donantes Externos',
          neighborhoodId: 'external',
          isSenior: false,
          isDisability: false,
          isBeneficiary: false,
          suggestedAmount: Number(c.amount || 0),
          paidAmount: Number(c.amount || 0),
          contributionStatus: (c.contributionStatus as any) || 'PAID',
          notes: c.notes || '',
          paidAt: c.paidAt,
          announcedAt: c.announcedAt,
          rawContribution: c
        };
      }

      const m = c.member as Member | undefined;
      const p = m?.person;
      const isBeneficiary = Boolean(
        collection?.beneficiaryMemberId &&
          c.memberId &&
          String(collection.beneficiaryMemberId) === String(c.memberId)
      );
      const isSenior =
        c.discountType === 'SENIOR' || isSeniorCitizen(p?.birthDate);
      const isDisability =
        c.discountType === 'DISABILITY' || Boolean(p?.hasDisability);
      const hasDiscount =
        isSenior || isDisability || (c.discountPercentage || 0) > 0;
      const suggestedAmount =
        c.suggestedAmount || (hasDiscount ? baseAmount * 0.5 : baseAmount);

      const memberNeighborhoodId = (p as any)?.neighborhoodId || '';
      const memberNeighborhoodName =
        (p as any)?.neighborhood?.neighborhoodName ||
        neighborhoodsList.find((n) => n.neighborhoodId === memberNeighborhoodId)
          ?.neighborhoodName ||
        (isAllNeighborhoods ? 'Sin barrio' : activeNeighborhoodName);

      return {
        key: `contrib-${c.contributionId}`,
        isExternal: false,
        memberId: c.memberId ? String(c.memberId) : null,
        contributionId: c.contributionId,
        hasExistingContribution: true,
        member: m || null,
        person: p || null,
        fullName:
          `${p?.lastName || ''} ${p?.firstName || ''}`.trim() ||
          'Comunero Registrado',
        identification: p?.identification || 'S/N',
        houseNumber: m?.houseNumber || 'S/N',
        neighborhoodName: memberNeighborhoodName,
        neighborhoodId: memberNeighborhoodId || activeNeighborhoodId,
        isSenior,
        isDisability,
        isBeneficiary,
        suggestedAmount,
        paidAmount: Number(c.amount ?? suggestedAmount),
        contributionStatus: (c.contributionStatus as any) || 'PENDING',
        notes: c.notes || '',
        paidAt: c.paidAt,
        announcedAt: c.announcedAt,
        rawContribution: c
      };
    });
  }, [
    normalizedContributions,
    collection,
    neighborhoodsList,
    isAllNeighborhoods,
    activeNeighborhoodName,
    activeNeighborhoodId
  ]);

  const counts = contributionsResponse?.counts ?? {
    total: 0,
    pending: 0,
    paid: 0,
    announced: 0,
    external: 0
  };
  const totalFilteredCount = contributionsResponse?.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalFilteredCount / pageSize));

  // Summary figures from the collection summary endpoint
  const summary = collection?.summary || {
    totalExpected: 0,
    totalCollected: 0,
    retainedForFund: 0,
    netForBeneficiary: 0,
    countTotal: 0,
    countPending: 0,
    countPaid: 0,
    countAnnounced: 0
  };

  const getReasonBadge = (reason: string = '') => {
    switch (reason) {
      case 'HEALTH':
        return (
          <Badge className='bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px] sm:text-xs shrink-0'>
            Salud / Enfermedad
          </Badge>
        );
      case 'DEATH':
        return (
          <Badge className='bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 text-[10px] sm:text-xs shrink-0'>
            Fallecimiento
          </Badge>
        );
      default:
        return (
          <Badge variant='outline' className='text-[10px] sm:text-xs shrink-0'>
            Solidario
          </Badge>
        );
    }
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const isLoading = loadingCollection || loadingNeighborhoods || loadingContributions;

  const retentionPct = Number(collection?.fundRetentionPercentage ?? 10);
  const collectedAmount = Number(summary.totalCollected || 0);
  const expectedAmount = Number(summary.totalExpected || 0);
  const progressPct =
    expectedAmount > 0
      ? Math.min(100, Math.round((collectedAmount / expectedAmount) * 100))
      : 0;

  return (
    <PageContainer scrollable>
      <div className='w-full max-w-full min-w-0 space-y-4 pb-12 sm:space-y-5'>
        {/* Top Header */}
        <div className='w-full min-w-0 space-y-3 rounded-xl border bg-card p-3.5 sm:p-5'>
          <div className='flex items-start justify-between gap-2.5 min-w-0'>
            <div className='flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3'>
              <Button
                variant='outline'
                size='icon'
                asChild
                className='mt-0.5 h-8 w-8 shrink-0 sm:h-9 sm:w-9'
                aria-label='Volver a colectas'
              >
                <Link href='/dashboard/collections'>
                  <ArrowLeft className='h-4 w-4' />
                </Link>
              </Button>
              <div className='min-w-0 flex-1 space-y-1.5'>
                <div className='flex flex-wrap items-center gap-2'>
                  <h1 className='break-words text-base font-bold tracking-tight text-foreground sm:text-2xl'>
                    {collection?.title || 'Panel de Recaudación'}
                  </h1>
                  {getReasonBadge(collection?.reasonType)}
                  {isClosed ? (
                    <Badge
                      variant='secondary'
                      className='shrink-0 gap-1 border text-xs font-medium'
                    >
                      <Lock className='h-3 w-3' /> Cerrada
                    </Badge>
                  ) : (
                    <Badge
                      variant='outline'
                      className='shrink-0 gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-xs font-medium text-emerald-700 dark:text-emerald-300'
                    >
                      <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                      En vivo
                    </Badge>
                  )}
                </div>
                <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground'>
                  <span>
                    Beneficiario:{' '}
                    <span className='font-medium text-foreground'>
                      {collection?.beneficiaryName}
                    </span>
                    {collection?.beneficiaryRelation
                      ? ` (${collection.beneficiaryRelation})`
                      : ''}
                  </span>
                  <span className='tabular-nums'>
                    Cuota:{' '}
                    <strong className='text-foreground'>
                      ${Number(collection?.baseAmount || 5).toFixed(2)}
                    </strong>
                  </span>
                  <span className='tabular-nums'>
                    Retención:{' '}
                    <strong className='text-foreground'>{retentionPct}%</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile actions menu */}
            <div className='flex shrink-0 items-center gap-1.5 sm:hidden'>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type='button'
                    variant='outline'
                    size='icon'
                    className='h-8 w-8'
                    aria-label='Más acciones'
                  >
                    <MoreVertical className='h-4 w-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-52'>
                  {!isClosed && canPay && (
                    <DropdownMenuItem
                      onClick={() => setExternalDialogOpen(true)}
                    >
                      <UserPlus className='mr-2 h-4 w-4' />
                      Aporte no socio / externo
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={handleRefreshAll}
                    disabled={isFetchingContributions}
                  >
                    <RefreshCw className='mr-2 h-4 w-4' />
                    Actualizar datos
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={handleExportPdf}
                    disabled={isExportingPdf}
                  >
                    <FileText className='mr-2 h-4 w-4' />
                    {isExportingPdf ? 'Descargando PDF...' : 'Descargar Acta PDF'}
                  </DropdownMenuItem>
                  {!isClosed && canClose && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => setCloseDialogOpen(true)}
                        className='text-amber-700 focus:text-amber-700 dark:text-amber-400'
                      >
                        <Lock className='mr-2 h-4 w-4' />
                        Cerrar y liquidar
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {!isClosed && canPay && (
            <div className='sm:hidden'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => setExternalDialogOpen(true)}
                className='h-8 w-full gap-1.5 text-xs'
              >
                <UserPlus className='h-3.5 w-3.5' />
                Registrar aporte no socio / externo
              </Button>
            </div>
          )}

          {/* Desktop toolbar */}
          <div className='hidden items-center justify-between gap-2 border-t pt-3 sm:flex'>
            <div className='flex items-center gap-2'>
              <Button
                variant='ghost'
                size='sm'
                onClick={handleRefreshAll}
                disabled={isFetchingContributions}
                className='h-8 text-xs text-muted-foreground hover:text-foreground'
              >
                <RefreshCw
                  className={`mr-1.5 h-3.5 w-3.5 ${
                    isFetchingContributions ? 'animate-spin' : ''
                  }`}
                />
                Actualizar
              </Button>

              <Button
                variant='outline'
                size='sm'
                onClick={handleExportPdf}
                disabled={isExportingPdf}
                className='h-8 text-xs'
              >
                {isExportingPdf ? (
                  <Loader2 className='mr-1.5 h-3.5 w-3.5 animate-spin' />
                ) : (
                  <FileText className='mr-1.5 h-3.5 w-3.5' />
                )}
                Descargar Acta PDF
              </Button>
            </div>

            <div className='flex items-center gap-2'>
              {!isClosed && canPay && (
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setExternalDialogOpen(true)}
                  className='h-8 text-xs'
                >
                  <UserPlus className='mr-1.5 h-3.5 w-3.5' />
                  Aporte no socio / externo
                </Button>
              )}

              {!isClosed && canClose && (
                <Button
                  size='sm'
                  onClick={() => setCloseDialogOpen(true)}
                  className='h-8 text-xs font-medium'
                >
                  <Lock className='mr-1.5 h-3.5 w-3.5' />
                  Cerrar y liquidar
                </Button>
              )}

              {isClosed && (
                <div className='flex items-center gap-1.5 rounded-lg border bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground'>
                  <Lock className='h-3.5 w-3.5 shrink-0' />
                  <span>Colecta cerrada • No se aceptan nuevos cobros</span>
                </div>
              )}
            </div>
          </div>

          {isClosed && (
            <div className='flex items-center gap-1.5 rounded-lg border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground sm:hidden'>
              <Lock className='h-3.5 w-3.5 shrink-0' />
              <span>Colecta cerrada • No se aceptan nuevos cobros</span>
            </div>
          )}
        </div>

        {/* Typographic KPI Strip (flat surface, 1px dividers, tabular numbers) */}
        <div className='grid w-full min-w-0 grid-cols-2 divide-y rounded-xl border bg-card lg:grid-cols-4 lg:divide-x lg:divide-y-0'>
          {/* 1. Recaudado */}
          <div className='min-w-0 space-y-1.5 border-r p-3.5 sm:p-4 lg:border-r-0'>
            <div className='flex items-center justify-between gap-2'>
              <span className='truncate text-xs font-medium text-muted-foreground'>
                Recaudado
              </span>
              <span className='text-[11px] font-medium text-emerald-600 tabular-nums dark:text-emerald-400'>
                {progressPct}%
              </span>
            </div>
            <p className='truncate text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              ${collectedAmount.toFixed(2)}
            </p>
            <div className='space-y-1'>
              <div className='h-1.5 w-full overflow-hidden rounded-full bg-muted'>
                <div
                  className='h-full rounded-full bg-emerald-600 transition-all duration-300'
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className='truncate text-[11px] text-muted-foreground tabular-nums'>
                Meta: ${expectedAmount.toFixed(2)}
              </p>
            </div>
          </div>

          {/* 2. Para la familia */}
          <div className='min-w-0 space-y-1.5 p-3.5 sm:p-4'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Para familia
            </span>
            <p className='truncate text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              ${Number(summary.netForBeneficiary || 0).toFixed(2)}
            </p>
            <p className='truncate text-[11px] text-muted-foreground tabular-nums'>
              {100 - retentionPct}% neto directo
            </p>
          </div>

          {/* 3. Fondo comunal */}
          <div className='min-w-0 space-y-1.5 border-r p-3.5 sm:p-4 lg:border-r-0'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Fondo comunal
            </span>
            <p className='truncate text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              ${Number(summary.retainedForFund || 0).toFixed(2)}
            </p>
            <p className='truncate text-[11px] text-muted-foreground tabular-nums'>
              {retentionPct}% retención
            </p>
          </div>

          {/* 4. Avance general */}
          <div className='min-w-0 space-y-1.5 p-3.5 sm:p-4'>
            <span className='block truncate text-xs font-medium text-muted-foreground'>
              Avance de socios
            </span>
            <p className='truncate text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl'>
              {Number(summary.countPaid || 0) + Number(summary.countAnnounced || 0)}
              <span className='text-sm font-medium text-muted-foreground'>
                {' '}
                / {summary.countTotal || 0}
              </span>
            </p>
            <p className='truncate text-[11px] text-muted-foreground tabular-nums'>
              {Number(summary.countPending || 0)} pendientes por cobrar
            </p>
          </div>
        </div>

        {/* Search & Barrio Selector Bar */}
        <div className='w-full min-w-0 space-y-3 overflow-hidden rounded-xl border bg-card p-3.5 sm:p-4'>
          <div className='flex w-full min-w-0 flex-col items-stretch gap-2.5 sm:flex-row sm:items-center sm:gap-3'>
            <div className='relative min-w-0 flex-1'>
              <Search className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
              <Input
                placeholder={`Buscar en ${activeNeighborhoodName}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className='h-9 w-full pl-9 text-xs sm:text-sm'
              />
            </div>

            <div className='w-full shrink-0 sm:w-60'>
              <Select
                value={activeNeighborhoodId}
                onValueChange={(value) => {
                  setSelectedNeighborhoodId(value);
                  setPageIndex(0);
                }}
              >
                <SelectTrigger className='h-9 w-full justify-between text-xs font-medium'>
                  <div className='flex min-w-0 items-center gap-2'>
                    <Building2 className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                    <SelectValue placeholder='Seleccionar Barrio' />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>Todos los barrios</SelectItem>
                  {neighborhoodsList.map((n) => (
                    <SelectItem key={n.neighborhoodId} value={n.neighborhoodId}>
                      {n.neighborhoodName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Status Filter Chips */}
          <div className='flex w-full min-w-0 flex-wrap items-center gap-1.5 border-t pt-2.5'>
            {[
              { id: 'ALL', label: `Todos (${counts.total})` },
              { id: 'PENDING', label: `Pendientes (${counts.pending})` },
              { id: 'PAID', label: `Por anunciar (${counts.paid})` },
              { id: 'ANNOUNCED', label: `Anunciados (${counts.announced})` },
              { id: 'EXTERNAL', label: `Externos (${counts.external})` }
            ].map((tab) => {
              const isSelected = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type='button'
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPageIndex(0);
                  }}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-foreground text-background'
                      : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Members List */}
        {isLoading ? (
          <div className='space-y-3 w-full min-w-0'>
            <div className='rounded-2xl border bg-card p-5 space-y-3'>
              <Skeleton className='h-6 w-48' />
              <Skeleton className='h-16 w-full rounded-xl' />
              <Skeleton className='h-16 w-full rounded-xl' />
            </div>
          </div>
        ) : filteredComuneros.length === 0 ? (
          <div className='rounded-2xl border bg-card p-8 sm:p-12 text-center text-muted-foreground space-y-2 shadow-xs w-full min-w-0'>
            <Users className='mx-auto h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground/40' />
            <h3 className='font-semibold text-foreground text-sm sm:text-base'>
              No se encontraron comuneros en {activeNeighborhoodName}
            </h3>
            <p className='text-xs max-w-sm mx-auto'>
              No hay comuneros que coincidan con la búsqueda o el estado seleccionado.
            </p>
          </div>
        ) : (
          <>
          <div className='w-full min-w-0 overflow-hidden rounded-xl border bg-card'>
            {/* List of Comuneros with Mobile Card and Desktop Row Layout */}
            <div className='w-full min-w-0 divide-y'>
              {filteredComuneros.map((item) => {
                const isPending = item.contributionStatus === 'PENDING';
                const isPaid = item.contributionStatus === 'PAID';
                const isAnnounced = item.contributionStatus === 'ANNOUNCED';
                const isExonerated = item.contributionStatus === 'EXONERATED';
                const isAnnouncingThis = announcingId === item.contributionId;

                return (
                  <div
                    key={item.key}
                    className={`w-full min-w-0 space-y-2.5 p-3.5 transition-colors sm:px-4 sm:py-3 md:flex md:items-center md:justify-between md:gap-4 md:space-y-0 ${
                      isPaid
                        ? 'bg-emerald-500/[0.03] hover:bg-emerald-500/[0.06]'
                        : 'bg-background hover:bg-muted/30'
                    }`}
                  >
                    {/* Comunero Identity & Neighborhood */}
                    <div className='min-w-0 flex-1 space-y-1'>
                      <div className='flex flex-wrap items-center gap-1.5'>
                        <span className='break-words text-sm font-semibold text-foreground'>
                          {item.fullName}
                        </span>

                        {item.isBeneficiary && (
                          <Badge
                            variant='outline'
                            className='gap-1 border-amber-500/40 bg-amber-500/10 px-1.5 py-0 text-[10px] font-medium text-amber-800 dark:text-amber-300'
                          >
                            <Star className='h-2.5 w-2.5 fill-current' />
                            Beneficiario
                          </Badge>
                        )}

                        {item.isExternal && (
                          <Badge
                            variant='outline'
                            className='px-1.5 py-0 text-[10px] font-normal text-muted-foreground'
                          >
                            Externo
                          </Badge>
                        )}
                      </div>

                      <div className='flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground'>
                        <span className='flex items-center gap-1'>
                          <MapPin className='h-3 w-3 shrink-0' />
                          {item.neighborhoodName}
                        </span>
                      </div>

                      {item.notes && (
                        <p className='truncate text-[11px] italic text-muted-foreground'>
                          &quot;{item.notes}&quot;
                        </p>
                      )}
                    </div>

                    {/* Bottom row on mobile / Right columns on desktop */}
                    <div className='flex w-full items-center justify-between gap-4 border-t border-border/50 pt-2.5 md:w-auto md:justify-end md:border-t-0 md:pt-0'>
                      {/* Column 1: Financial Amount */}
                      <div className='flex items-baseline gap-1.5 md:min-w-[90px] md:flex-col md:items-end md:gap-0'>
                        <span className='text-sm font-bold tabular-nums sm:text-base'>
                          {isExonerated ? (
                            <span className='text-xs font-semibold text-amber-700 dark:text-amber-400'>
                              $0.00
                            </span>
                          ) : isPending ? (
                            <span className='text-foreground'>
                              ${item.suggestedAmount.toFixed(2)}
                            </span>
                          ) : (
                            <span className='text-emerald-700 dark:text-emerald-400'>
                              ${Number(item.paidAmount).toFixed(2)}
                            </span>
                          )}
                        </span>
                        <span className='text-[11px] text-muted-foreground'>
                          {isExonerated
                            ? 'Exonerado'
                            : isPending
                              ? 'Cuota'
                              : 'Pagado'}
                        </span>
                      </div>

                      {/* Column 2: Single Status or Action */}
                      <div className='flex shrink-0 items-center justify-end md:min-w-[104px]'>
                        {isPending &&
                          !isExonerated &&
                          (isClosed ? (
                            <Badge
                              variant='outline'
                              className='border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300'
                            >
                              <Clock className='mr-1 h-3 w-3' />
                              Pendiente
                            </Badge>
                          ) : (
                            <Button
                              size='sm'
                              onClick={() => handlePayClick(item)}
                              disabled={!canPay}
                              className='h-8 min-w-[96px] px-3 text-xs font-semibold'
                            >
                              <DollarSign className='mr-0.5 h-3.5 w-3.5' />
                              Cobrar
                            </Button>
                          ))}

                        {isPaid && (
                          <Button
                            size='sm'
                            variant='outline'
                            onClick={() =>
                              handleAnnounceClick(item.contributionId)
                            }
                            disabled={!canAnnounce || isAnnouncingThis}
                            className='h-8 min-w-[96px] border-blue-500/40 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-500/10 dark:text-blue-300'
                          >
                            <Megaphone
                              className={`mr-1.5 h-3.5 w-3.5 ${
                                isAnnouncingThis ? 'animate-bounce' : ''
                              }`}
                            />
                            {isAnnouncingThis ? 'Enviando...' : 'Anunciar'}
                          </Button>
                        )}

                        {isAnnounced && (
                          <div className='text-right'>
                            <Badge
                              variant='outline'
                              className='border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300'
                            >
                              <Check className='mr-1 h-3 w-3' />
                              Anunciado
                            </Badge>
                            {item.announcedAt && (
                              <span className='mt-0.5 block text-[10px] text-muted-foreground tabular-nums'>
                                {formatTime(item.announcedAt)}
                              </span>
                            )}
                          </div>
                        )}

                        {isExonerated && (
                          <Badge
                            variant='outline'
                            className='px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground'
                          >
                            Exento
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {totalFilteredCount > 0 && (
            <div className='flex flex-col items-center justify-between gap-2 pt-3 text-xs text-muted-foreground sm:flex-row'>
              <span className='tabular-nums'>
                Mostrando {pageIndex * pageSize + 1}–
                {Math.min((pageIndex + 1) * pageSize, totalFilteredCount)} de{' '}
                {totalFilteredCount}
              </span>
              {pageCount > 1 && (
                <div className='flex items-center gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 px-3 text-xs'
                    onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                    disabled={pageIndex === 0 || isFetchingContributions}
                  >
                    Anterior
                  </Button>
                  <span className='min-w-[90px] text-center font-medium text-foreground tabular-nums'>
                    Página {pageIndex + 1} de {pageCount}
                  </span>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 px-3 text-xs'
                    onClick={() =>
                      setPageIndex((p) => Math.min(pageCount - 1, p + 1))
                    }
                    disabled={
                      pageIndex >= pageCount - 1 || isFetchingContributions
                    }
                  >
                    Siguiente
                  </Button>
                </div>
              )}
            </div>
          )}
        </>
        )}

        {/* Modals */}
        <PayContributionDialog
          open={payDialogOpen}
          onOpenChange={setPayDialogOpen}
          contribution={selectedContribution}
          allContributions={normalizedContributions}
          baseAmount={Number(collection?.baseAmount || 5)}
          collectionId={collectionId}
          isClosed={isClosed}
          onSuccess={handleRefreshAll}
        />

        <ExternalContributionDialog
          open={externalDialogOpen}
          onOpenChange={setExternalDialogOpen}
          collectionId={collectionId}
          isClosed={isClosed}
          onSuccess={handleRefreshAll}
        />

        <CloseCollectionDialog
          open={closeDialogOpen}
          onOpenChange={setCloseDialogOpen}
          collection={collection || null}
          onSuccess={handleRefreshAll}
        />
      </div>
    </PageContainer>
  );
}
