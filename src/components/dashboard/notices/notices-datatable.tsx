'use client';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCcw, Plus, Eye, Pencil, MoreVertical, Search, Calendar, FileText } from 'lucide-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDebounce } from '../persons/useDebounce';
import { getAllNotices } from '@/services/notices';
import { Notice } from 'types/dashboard';
import { Link } from 'next-view-transitions';
import { format } from 'date-fns';
import { usePermissionsStore } from '@/store/permissionsStore';
import { ValidActions, ValidModules } from '@/constants/permissions';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { NoticesTableRowSkeleton } from './notices-table-row-skeleton';
import { usePermission } from '@/hooks/usePermission';

interface NoticesTableToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: 'all' | 'published' | 'draft';
  onStatusFilterChange: (value: 'all' | 'published' | 'draft') => void;
  onRefresh: () => void;
  isFetching: boolean;
}

function NoticesTableToolbar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onRefresh,
  isFetching
}: NoticesTableToolbarProps) {
  const { permissions } = usePermissionsStore();
  const canCreateNotice = permissions?.[ValidModules.NOTICES]?.includes(
    ValidActions.CREATE
  );
  return (
    <div className='flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
      <div className='flex flex-col gap-2 sm:flex-row sm:items-center flex-1'>
        <div className='relative w-full sm:w-72'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
          <Input
            type='text'
            placeholder='Buscar noticia...'
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className='pl-9 w-full h-9'
          />
        </div>

        <div className='inline-flex items-center rounded-lg border bg-muted/40 p-0.5 self-start sm:self-auto'>
          {(
            [
              { value: 'all', label: 'Todas' },
              { value: 'published', label: 'Publicadas' },
              { value: 'draft', label: 'Borradores' }
            ] as const
          ).map((item) => (
            <Button
              key={item.value}
              type='button'
              size='sm'
              variant={statusFilter === item.value ? 'secondary' : 'ghost'}
              onClick={() => onStatusFilterChange(item.value)}
              className={`h-7 px-2.5 text-xs ${
                statusFilter === item.value
                  ? 'bg-background shadow-xs font-medium'
                  : 'text-muted-foreground'
              }`}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      <div className='flex items-center gap-2'>
        <Button
          variant='outline'
          size='sm'
          title='Recargar'
          onClick={onRefresh}
          disabled={isFetching}
          className='h-9 text-xs'
        >
          <RefreshCcw
            className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`}
          />
          <span className='ml-1.5 hidden sm:inline'>Recargar</span>
        </Button>

        {canCreateNotice && (
          <Button
            asChild
            variant='default'
            size='sm'
            className='flex-1 sm:flex-none h-9 whitespace-nowrap'
          >
            <Link
              href='/dashboard/notices/create'
              className='flex items-center justify-center gap-1.5'
            >
              <Plus className='h-4 w-4' /> Crear noticia
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

interface NoticesTablePaginationProps {
  pageIndex: number;
  pageCount: number;
  pageSize: number;
  isLoading: boolean;
  onPageIndexChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

function NoticesTablePagination({
  pageIndex,
  pageCount,
  pageSize,
  isLoading,
  onPageIndexChange,
  onPageSizeChange
}: NoticesTablePaginationProps) {
  return (
    <div className='mt-4 flex w-full flex-col items-center justify-between space-y-4 sm:flex-row sm:space-x-6 sm:space-y-0 lg:space-x-8'>
      <div className='flex items-center space-x-2'>
        <p className='whitespace-nowrap text-sm font-medium'>
          Registros por página
        </p>
        <Select
          value={pageSize.toString()}
          onValueChange={(value) => onPageSizeChange(Number(value))}
        >
          <SelectTrigger className='h-8 w-[70px]'>
            <SelectValue placeholder={pageSize} />
          </SelectTrigger>
          <SelectContent side='top'>
            {[6, 12, 24, 48, 96].map((size) => (
              <SelectItem key={size} value={size.toString()}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className='flex items-center justify-center gap-2'>
        <div className='hidden items-center sm:flex'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => onPageIndexChange(0)}
            disabled={pageIndex === 0 || isLoading}
            className='px-2'
          >
            {'<<'}
          </Button>
        </div>
        <Button
          variant='outline'
          size='sm'
          onClick={() => onPageIndexChange(pageIndex - 1)}
          disabled={pageIndex === 0 || isLoading}
        >
          Anterior
        </Button>
        <div className='flex min-w-[100px] items-center justify-center text-sm'>
          <span className='hidden sm:inline'>Página </span>
          {pageIndex + 1} de {pageCount}
        </div>
        <Button
          variant='outline'
          size='sm'
          onClick={() => onPageIndexChange(pageIndex + 1)}
          disabled={pageIndex >= pageCount - 1 || isLoading}
        >
          Siguiente
        </Button>
        <div className='hidden items-center sm:flex'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => onPageIndexChange(pageCount - 1)}
            disabled={pageIndex >= pageCount - 1 || isLoading}
            className='px-2'
          >
            {'>>'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function NoticesDataTable() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const canReadNotice = usePermission(ValidModules.NOTICES, [
    ValidActions.READ
  ]);
  const canUpdateNotice = usePermission(ValidModules.NOTICES, [
    ValidActions.UPDATE
  ]);

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'published' | 'draft'
  >('all');
  const debouncedSearch = useDebounce(search, 400);
  const [pageSize, setPageSize] = useState(
    () => Number(searchParams.get('size')) || 6
  );
  const [pageIndex, setPageIndex] = useState(() =>
    Math.max(Number(searchParams.get('page') || 1) - 1, 0)
  );

  const { data, isLoading, error, refetch, isFetching } = useQuery<
    { data: Notice[]; count: number },
    Error
  >({
    queryKey: ['notices', { pageSize, pageIndex, search: debouncedSearch }],
    queryFn: async () => {
      const { data, count } = await getAllNotices(
        pageSize,
        pageSize * pageIndex
      );
      return { data, count };
    },
    placeholderData: keepPreviousData
  });

  const updateUrl = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null) {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    updateUrl({ search: debouncedSearch || null, page: '1' });
    setPageIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    if (error) toast.error('Error al obtener las noticias');
  }, [error]);

  const pageItems = useMemo(() => data?.data ?? [], [data?.data]);
  const publishedInPage = useMemo(
    () => pageItems.filter((n) => n.published).length,
    [pageItems]
  );
  const draftsInPage = useMemo(
    () => pageItems.filter((n) => !n.published).length,
    [pageItems]
  );

  const notices = useMemo(() => {
    let items = pageItems;
    if (statusFilter === 'published') {
      items = items.filter((n) => n.published);
    } else if (statusFilter === 'draft') {
      items = items.filter((n) => !n.published);
    }
    if (!debouncedSearch.trim()) return items;
    const q = debouncedSearch.toLowerCase();
    return items.filter(
      (n) =>
        n.title?.toLowerCase().includes(q) ||
        n.description?.toLowerCase().includes(q)
    );
  }, [pageItems, statusFilter, debouncedSearch]);

  const totalCount = useMemo(() => data?.count ?? 0, [data?.count]);
  const pageCount = useMemo(
    () => Math.max(Math.ceil(totalCount / pageSize), 1),
    [totalCount, pageSize]
  );

  return (
    <div className='space-y-5'>
      {/* Flat Typographic KPI Strip */}
      <div className='grid grid-cols-3 divide-x rounded-xl border bg-card overflow-hidden'>
        <div className='p-3.5 sm:p-4 space-y-0.5'>
          <span className='text-xs font-medium text-muted-foreground block truncate'>
            Total noticias
          </span>
          <p className='text-lg sm:text-2xl font-bold tracking-tight tabular-nums text-foreground'>
            {totalCount}
          </p>
        </div>
        <div className='p-3.5 sm:p-4 space-y-0.5'>
          <span className='text-xs font-medium text-muted-foreground block truncate'>
            Publicadas (pág.)
          </span>
          <p className='text-lg sm:text-2xl font-bold tracking-tight tabular-nums text-emerald-600 dark:text-emerald-400'>
            {publishedInPage}
          </p>
        </div>
        <div className='p-3.5 sm:p-4 space-y-0.5'>
          <span className='text-xs font-medium text-muted-foreground block truncate'>
            Borradores (pág.)
          </span>
          <p className='text-lg sm:text-2xl font-bold tracking-tight tabular-nums text-foreground'>
            {draftsInPage}
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <NoticesTableToolbar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onRefresh={() => refetch()}
        isFetching={isFetching}
      />

      {/* Mobile Card View */}
      <div className='space-y-3 md:hidden'>
        {isLoading ? (
          Array.from({ length: Math.min(pageSize, 5) }).map((_, index) => (
            <div key={index} className='rounded-xl border bg-card p-4 space-y-2.5'>
              <div className='flex gap-3'>
                <Skeleton className='h-14 w-20 rounded-lg shrink-0' />
                <div className='flex-1 space-y-1.5'>
                  <Skeleton className='h-4 w-40' />
                  <Skeleton className='h-3 w-full' />
                </div>
              </div>
            </div>
          ))
        ) : notices.length > 0 ? (
          notices.map((notice) => (
            <div
              key={notice.newsId}
              className='rounded-xl border bg-card p-3.5 space-y-3'
            >
              <div className='flex items-start gap-3'>
                <div className='relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border bg-muted/40 flex items-center justify-center'>
                  {notice.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={notice.coverImageUrl}
                      alt={notice.title}
                      className='h-full w-full object-cover'
                    />
                  ) : (
                    <FileText className='h-5 w-5 text-muted-foreground/60' />
                  )}
                </div>

                <div className='min-w-0 flex-1'>
                  <p className='font-semibold text-sm text-foreground line-clamp-2 leading-snug'>
                    {notice.title}
                  </p>
                  <div className='mt-1.5 flex flex-wrap items-center gap-1.5'>
                    <Badge variant='outline' className='text-[10px] py-0'>
                      {notice.type || 'Noticia'}
                    </Badge>
                    <Badge
                      variant={notice.published ? 'outline' : 'secondary'}
                      className={`text-[10px] py-0 ${
                        notice.published
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : ''
                      }`}
                    >
                      {notice.published ? 'Publicada' : 'Borrador'}
                    </Badge>
                  </div>
                </div>

                {(canReadNotice || canUpdateNotice) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-8 w-8 shrink-0 -mr-1 -mt-1'
                        aria-label='Acciones de noticia'
                      >
                        <MoreVertical className='h-4 w-4' />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                      {canReadNotice && (
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/notices/${notice.newsId}/preview`}>
                            <Eye className='mr-2 h-4 w-4' />
                            Ver detalle
                          </Link>
                        </DropdownMenuItem>
                      )}
                      {canUpdateNotice && (
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/notices/${notice.newsId}`}>
                            <Pencil className='mr-2 h-4 w-4' />
                            Editar
                          </Link>
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>

              {notice.description && (
                <p className='line-clamp-2 text-xs text-muted-foreground'>
                  {notice.description}
                </p>
              )}

              <div className='flex items-center gap-1.5 border-t pt-2 text-xs text-muted-foreground tabular-nums'>
                <Calendar className='h-3.5 w-3.5' />
                <span>
                  {notice.createdAt
                    ? format(new Date(notice.createdAt), 'dd/MM/yyyy')
                    : '-'}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className='rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground'>
            No hay noticias disponibles
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className='hidden md:block rounded-xl border bg-card overflow-hidden'>
        <Table>
          <TableHeader>
            <TableRow className='bg-muted/40'>
              <TableHead>Publicación</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className='text-center'>Fecha</TableHead>
              <TableHead className='text-right'>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: pageSize }).map((_, index) => (
                <NoticesTableRowSkeleton key={index} />
              ))
            ) : notices.length > 0 ? (
              notices.map((notice) => (
                <TableRow key={notice.newsId}>
                  <TableCell className='max-w-[380px]'>
                    <div className='flex items-center gap-3'>
                      <div className='relative h-10 w-14 shrink-0 overflow-hidden rounded-md border bg-muted/40 flex items-center justify-center'>
                        {notice.coverImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={notice.coverImageUrl}
                            alt={notice.title}
                            className='h-full w-full object-cover'
                          />
                        ) : (
                          <FileText className='h-4 w-4 text-muted-foreground/60' />
                        )}
                      </div>
                      <div className='min-w-0 flex-1'>
                        <p className='truncate font-medium text-sm text-foreground'>
                          {notice.title}
                        </p>
                        {notice.description && (
                          <p className='truncate text-xs text-muted-foreground'>
                            {notice.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant='outline' className='text-xs'>
                      {notice.type || 'Noticia'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={notice.published ? 'outline' : 'secondary'}
                      className={`text-xs ${
                        notice.published
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : ''
                      }`}
                    >
                      {notice.published ? 'Publicada' : 'Borrador'}
                    </Badge>
                  </TableCell>
                  <TableCell className='text-center tabular-nums whitespace-nowrap text-xs text-muted-foreground'>
                    {notice.createdAt
                      ? format(new Date(notice.createdAt), 'dd/MM/yyyy')
                      : '-'}
                  </TableCell>
                  <TableCell className='text-right'>
                    <div className='flex justify-end gap-1'>
                      {canReadNotice && (
                        <Button
                          asChild
                          variant='ghost'
                          size='icon'
                          title='Ver detalle'
                        >
                          <Link
                            href={`/dashboard/notices/${notice.newsId}/preview`}
                          >
                            <Eye className='h-4 w-4' />
                          </Link>
                        </Button>
                      )}
                      {canUpdateNotice && (
                        <Button
                          asChild
                          variant='ghost'
                          size='icon'
                          title='Editar'
                        >
                          <Link href={`/dashboard/notices/${notice.newsId}`}>
                            <Pencil className='h-4 w-4' />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className='h-24 text-center text-muted-foreground'
                >
                  No hay noticias disponibles
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div>
        <div className='mb-2 text-center text-xs text-muted-foreground sm:text-left tabular-nums'>
          {totalCount} registros en total.
        </div>
        <NoticesTablePagination
          pageIndex={pageIndex}
          pageCount={pageCount}
          pageSize={pageSize}
          isLoading={isLoading}
          onPageIndexChange={setPageIndex}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
}
