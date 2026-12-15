'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { MembersTablePagination } from './members-table-pagination';
import MembersTable from './members-table';
import {
  keepPreviousData,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { getMembers, updateMember } from '@/services/members';
import { Member } from '@/interfaces/members';
import { useDebounce } from '../persons/useDebounce';
import { Button } from '@/components/ui/button';
import {
  ChevronDown,
  Copy,
  Mail,
  Phone,
  RefreshCcw,
  Search,
  UserCheck,
  UserX,
  X
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useMembersTable } from './useMembersTable';
import { RowSelectionState, SortingState } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';

// Skeleton component for better loading experience
function MembersDataTableSkeleton() {
  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle>Comuneros</CardTitle>
        <Skeleton className='h-8 w-20' />
      </CardHeader>
      <CardContent>
        {/* Search Input Skeleton */}
        <div className='mb-4 flex w-full flex-row items-center justify-between gap-2'>
          <Skeleton className='h-10 w-full sm:w-80' />
        </div>

        {/* Mobile Card Skeleton */}
        <div className='space-y-2.5 md:hidden'>
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className='space-y-3 rounded-xl border bg-card p-3.5 shadow-sm'
            >
              <div className='flex items-start justify-between gap-2'>
                <div className='flex items-start gap-2.5'>
                  <Skeleton className='mt-0.5 h-4 w-4 rounded' />
                  <div className='space-y-1.5'>
                    <Skeleton className='h-4 w-36' />
                    <Skeleton className='h-3 w-28' />
                  </div>
                </div>
                <div className='flex items-center gap-1.5'>
                  <Skeleton className='h-5 w-16 rounded-full' />
                  <Skeleton className='h-8 w-8 rounded-md' />
                </div>
              </div>
              <div className='border-t pt-2'>
                <Skeleton className='h-4 w-28' />
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table Skeleton */}
        <div className='hidden overflow-x-auto rounded-md border md:block'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead><Skeleton className='h-4 w-20' /></TableHead>
                <TableHead><Skeleton className='h-4 w-24' /></TableHead>
                <TableHead><Skeleton className='h-4 w-20' /></TableHead>
                <TableHead><Skeleton className='h-4 w-24' /></TableHead>
                <TableHead><Skeleton className='h-4 w-20' /></TableHead>
                <TableHead><Skeleton className='h-4 w-16' /></TableHead>
                <TableHead><Skeleton className='h-4 w-20' /></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((row) => (
                <TableRow key={row}>
                  <TableCell><Skeleton className='h-4 w-16' /></TableCell>
                  <TableCell><Skeleton className='h-4 w-32' /></TableCell>
                  <TableCell><Skeleton className='h-4 w-28' /></TableCell>
                  <TableCell><Skeleton className='h-4 w-20' /></TableCell>
                  <TableCell><Skeleton className='h-4 w-24' /></TableCell>
                  <TableCell><Skeleton className='h-6 w-16 rounded-full' /></TableCell>
                  <TableCell>
                    <div className='flex gap-1'>
                      <Skeleton className='h-8 w-8' />
                      <Skeleton className='h-8 w-8' />
                      <Skeleton className='h-8 w-8' />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Info Skeleton */}
        <div className='mt-4'>
          <div className='mb-2 text-center text-sm text-muted-foreground sm:text-left'>
            <Skeleton className='mx-auto h-4 w-32 sm:mx-0' />
          </div>

          {/* Pagination Controls Skeleton */}
          <div className='flex flex-col items-center justify-between gap-3 sm:flex-row'>
            <div className='flex items-center gap-2'>
              <Skeleton className='h-8 w-20' />
              <Skeleton className='h-8 w-8' />
            </div>
            <div className='flex items-center gap-2'>
              <Skeleton className='h-8 w-20' />
              <Skeleton className='h-4 w-16' />
              <Skeleton className='h-8 w-20' />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function MembersDataTable() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  // State for search, pagination, sorting, and row selection
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const debouncedSearch = useDebounce(search, 400);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [bulkStatusTarget, setBulkStatusTarget] = useState<boolean | null>(
    null
  );
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [pageSize, setPageSize] = useState(
    () => Number(searchParams.get('size')) || 10
  );
  const [pageIndex, setPageIndex] = useState(() =>
    Math.max(Number(searchParams.get('page') || 1) - 1, 0)
  );
  const [sorting, setSorting] = useState<SortingState>(() => {
    const sortField = searchParams.get('sort');
    const sortDir = searchParams.get('dir');
    return sortField && sortDir
      ? [{ id: sortField, desc: sortDir === 'desc' }]
      : [];
  });

  const isInitialMount = useRef(true);

  // Fetch members data
  const { data, isLoading, refetch, isFetching } = useQuery<
    { data: Member[]; count: number },
    Error
  >({
    queryKey: [
      'members',
      { pageSize, pageIndex, search: debouncedSearch, sorting }
    ],
    queryFn: () =>
      getMembers(pageSize, pageIndex * pageSize, debouncedSearch, sorting),
    placeholderData: keepPreviousData
  });

  // Calculate total count and page count
  const totalCount = useMemo(() => data?.count ?? 0, [data?.count]);
  const pageCount = useMemo(
    () => Math.ceil(totalCount / pageSize),
    [totalCount, pageSize]
  );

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
      router.replace(`${pathname}?${params.toString()}`, {
        scroll: false
      });
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    updateUrl({
      search: debouncedSearch || null,
      page: '1'
    });
    setPageIndex(0);
    setRowSelection({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const handleSortingChange = useCallback(
    (newSorting: SortingState) => {
      setSorting(newSorting);
      if (newSorting.length > 0) {
        updateUrl({
          sort: newSorting[0].id,
          dir: newSorting[0].desc ? 'desc' : 'asc'
        });
      } else {
        updateUrl({ sort: null, dir: null });
      }
    },
    [updateUrl]
  );

  const handlePageSizeChange = useCallback(
    (newSize: number) => {
      setPageSize(newSize);
      setPageIndex(0);
      setRowSelection({});
      updateUrl({
        size: newSize.toString(),
        page: '1'
      });
    },
    [updateUrl]
  );

  const handlePageIndexChange = useCallback(
    (newIndex: number) => {
      setPageIndex(newIndex);
      setRowSelection({});
      updateUrl({ page: (newIndex + 1).toString() });
    },
    [updateUrl]
  );

  // Map API data to table data
  const mappedData = useMemo(() => {
    if (!data?.data) return [];
    return data.data.map((item: any) => ({
      memberId: item.memberId,
      personId: item.personId,
      person: item.person,
      lastName: item.person?.lastName ?? '',
      firstName: item.person?.firstName ?? '',
      houseNumber: item.houseNumber ?? '',
      joinDate: item.createdAt ?? '',
      status: (item.status === true ? 'active' : 'inactive') as
        | 'active'
        | 'inactive'
    }));
  }, [data]);

  // Action handlers for table actions
  const handleEdit = (member: any) => {
    console.log({member});
    router.push(`/dashboard/members/${member.memberId}/edit`);
  };
  const handleView = (member: any) => {
    router.push(`/dashboard/members/${member.memberId}`);
  };
  const handleDelete = (member: any) => {
    // TODO: Implement delete action
    toast.success(
      `Eliminando comunero: ${member.lastName} ${member.firstName}`
    );
  };

  // Table instance and columns
  const { table, columns, canEdit, canDelete } = useMembersTable({
    data: mappedData as any,
    sorting,
    onSortingChange: handleSortingChange,
    rowSelection,
    onRowSelectionChange: setRowSelection,
    onEdit: handleEdit,
    onView: handleView,
    onDelete: handleDelete
  });

  const selectedMembers = table
    .getSelectedRowModel()
    .rows.map((row) => row.original);
  const selectedCount = selectedMembers.length;

  const handleCopyContacts = async (type: 'phone' | 'email') => {
    const values = Array.from(
      new Set(
        selectedMembers
          .map((member) =>
            type === 'phone'
              ? member.person?.phoneNumber?.trim()
              : member.person?.email?.trim()
          )
          .filter((value): value is string => Boolean(value))
      )
    );

    if (values.length === 0) {
      toast.warning(
        type === 'phone'
          ? 'Los comuneros seleccionados no tienen teléfono registrado'
          : 'Los comuneros seleccionados no tienen correo registrado'
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(values.join(', '));
      toast.success(
        type === 'phone'
          ? `Se ${values.length === 1 ? 'copió 1 teléfono' : `copiaron ${values.length} teléfonos`}`
          : `Se ${values.length === 1 ? 'copió 1 correo' : `copiaron ${values.length} correos`}`
      );
    } catch {
      toast.error('No se pudo copiar al portapapeles');
    }
  };

  const handleConfirmBulkStatus = async () => {
    if (bulkStatusTarget === null || selectedCount === 0) return;
    setIsBulkUpdating(true);

    const results = await Promise.allSettled(
      selectedMembers.map((member) =>
        updateMember(member.memberId, { status: bulkStatusTarget })
      )
    );

    const successCount = results.filter((r) => r.status === 'fulfilled').length;
    const failedCount = results.length - successCount;

    if (successCount > 0) {
      toast.success(
        `${successCount} comunero${successCount === 1 ? '' : 's'} ${
          bulkStatusTarget ? 'activado' : 'inactivado'
        }${successCount === 1 ? '' : 's'} correctamente`
      );
      await queryClient.invalidateQueries({ queryKey: ['members'] });
      setRowSelection({});
    }

    if (failedCount > 0) {
      toast.error(
        `No se pudo actualizar ${failedCount} comunero${failedCount === 1 ? '' : 's'}`
      );
    }

    setIsBulkUpdating(false);
    setBulkStatusTarget(null);
  };

  if (isLoading && !data) {
    return <MembersDataTableSkeleton />;
  }

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <div className='flex items-center gap-2'>
          <CardTitle>Comuneros</CardTitle>
          <Badge variant='secondary'>{totalCount}</Badge>
        </div>
        <Button
          variant='outline'
          size='sm'
          className='ml-2'
          title='Recargar'
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCcw
            className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
          />
          <span className='ml-1 hidden sm:inline'>Recargar</span>
        </Button>
      </CardHeader>
      <CardContent>
        <div className='mb-4 flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
          <div className='relative w-full sm:max-w-sm'>
            <Search className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              placeholder='Buscar comunero...'
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className='pl-9'
            />
            {search && (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 p-0'
                onClick={() => setSearch('')}
                aria-label='Limpiar búsqueda'
              >
                <X className='h-4 w-4' />
              </Button>
            )}
          </div>
        </div>

        {/* Contextual bulk actions bar */}
        {selectedCount > 0 && (
          <div className='mb-3 flex flex-col gap-2 rounded-xl border bg-muted/40 p-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-3.5'>
            <div className='flex items-center justify-between gap-2 sm:justify-start'>
              <span className='text-xs font-medium text-foreground tabular-nums'>
                {selectedCount} comunero{selectedCount === 1 ? '' : 's'}{' '}
                seleccionado{selectedCount === 1 ? '' : 's'}
              </span>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground'
                onClick={() => setRowSelection({})}
              >
                <X className='h-3.5 w-3.5' />
                Limpiar
              </Button>
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 gap-1.5 text-xs'
                  >
                    <Copy className='h-3.5 w-3.5' />
                    Copiar contactos
                    <ChevronDown className='h-3.5 w-3.5 opacity-60' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align='end'
                  className='w-44 duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:animate-none'
                >
                  <DropdownMenuItem
                    onClick={() => handleCopyContacts('phone')}
                  >
                    <Phone className='mr-2 h-4 w-4' />
                    Copiar teléfonos
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleCopyContacts('email')}
                  >
                    <Mail className='mr-2 h-4 w-4' />
                    Copiar correos
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {canEdit && (
                <>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 gap-1.5 border-emerald-300 text-xs text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/40'
                    onClick={() => setBulkStatusTarget(true)}
                  >
                    <UserCheck className='h-3.5 w-3.5' />
                    Activar
                  </Button>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 gap-1.5 border-amber-300 text-xs text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-950/40'
                    onClick={() => setBulkStatusTarget(false)}
                  >
                    <UserX className='h-3.5 w-3.5' />
                    Inactivar
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
        <MembersTable
          table={table}
          columns={columns}
          isLoading={isLoading}
          onView={handleView}
          onEdit={handleEdit}
          onDelete={handleDelete}
          canEdit={canEdit}
          canDelete={canDelete}
        />
        <div className='mt-4'>
          <div className='mb-2 text-center text-sm text-muted-foreground sm:text-left'>
            {totalCount} registros en total.
          </div>
          <MembersTablePagination
            pageIndex={pageIndex}
            pageCount={pageCount}
            pageSize={pageSize}
            isLoading={isLoading}
            onPageIndexChange={handlePageIndexChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </CardContent>

      <AlertDialog
        open={bulkStatusTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isBulkUpdating) setBulkStatusTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {bulkStatusTarget
                ? '¿Activar comuneros seleccionados?'
                : '¿Inactivar comuneros seleccionados?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se {bulkStatusTarget ? 'activará' : 'inactivará'} a{' '}
              <strong>{selectedCount}</strong> comunero
              {selectedCount === 1 ? '' : 's'}. Esta acción actualizará su estado
              de membresía en la comuna.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkUpdating}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleConfirmBulkStatus();
              }}
              disabled={isBulkUpdating}
            >
              {isBulkUpdating
                ? 'Actualizando...'
                : bulkStatusTarget
                  ? 'Sí, activar'
                  : 'Sí, inactivar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
