'use client';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { PersonsTableToolbar } from './persons-table-toolbar';
import { PersonsTablePagination } from './persons-table-pagination';
import { PersonsTable } from './persons-table';
import { Person } from '@/interfaces/persons';
import { Switch } from '@/components/ui/switch';
import { usePersonsListQuery } from '@/hooks/persons/usePersonsListQuery';
import { useUpdatePersonMutation } from '@/hooks/persons/usePersonMutations';
import { Button } from '@/components/ui/button';
import {
  ChevronDown,
  Copy,
  Mail,
  Phone,
  RefreshCcw,
  UserCheck,
  UserX,
  X
} from 'lucide-react';
import { useDebounce } from './useDebounce';
import { keepPreviousData, useQueryClient } from '@tanstack/react-query';
import { RowSelectionState } from '@tanstack/react-table';
import { personsService } from '@/services/persons';
import { personsKeys } from '@/lib/queryKeys/persons';
import { usePermission } from '@/hooks/usePermission';
import { ValidActions, ValidModules } from '@/constants/permissions';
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

export default function PersonsDataTable() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const canEdit = usePermission(ValidModules.PERSONS, [ValidActions.UPDATE]);
  const [showActive, setShowActive] = useState(true);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [bulkStatusTarget, setBulkStatusTarget] = useState<boolean | null>(
    null
  );
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const isInitialMount = useRef(true);

  const [sorting, setSorting] = useState(() => {
    const sortField = searchParams.get('sort');
    const sortDir = searchParams.get('dir');
    return sortField && sortDir
      ? [{ id: sortField, desc: sortDir === 'desc' }]
      : [];
  });
  const [pageSize, setPageSize] = useState(
    () => Number(searchParams.get('size')) || 10
  );
  const [pageIndex, setPageIndex] = useState(() =>
    Math.max(Number(searchParams.get('page') || 1) - 1, 0)
  );
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const debouncedSearch = useDebounce(search, 400);

  const orderBy = sorting.length ? sorting[0].id : 'lastName';
  const order = sorting.length && sorting[0].desc ? 'desc' : 'asc';

  const {
    data: persons,
    isLoading: personsLoading,
    error,
    refetch,
    isFetching
  } = usePersonsListQuery(
    {
      pageSize,
      pageIndex,
      orderBy,
      order,
      search: debouncedSearch,
      status: showActive
    },
    {
      placeholderData: keepPreviousData
    }
  );

  const updatePersonMutation = useUpdatePersonMutation<{ toastId: string | number }>({
    onMutate: () => {
      const toastId = toast.loading('Actualizando persona...');
      return { toastId };
    },
    onSuccess: async (response, _vars, context) => {
      toast.dismiss(context?.toastId);
      if (response.status) {
        toast.success(response.message);
        return;
      }
      toast.error(response.message);
    },
    onError: (_error, _vars, context) => {
      toast.dismiss(context?.toastId);
      toast.error('Error al actualizar la persona');
    }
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
      const nextUrl = `${pathname}?${params.toString()}`;
      const currentUrl = `${pathname}?${searchParams.toString()}`;

      if (nextUrl === currentUrl) {
        return;
      }

      router.replace(nextUrl, {
        scroll: false
      });
    },
    [pathname, router, searchParams]
  );

  const handleSortingChange = useCallback(
    (newSorting: import('@tanstack/react-table').SortingState) => {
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
        page: '0'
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

  const handleEditPerson = (person: Person) => {
    const { personId, ...data } = person;
    updatePersonMutation.mutate({ personId, data });
  };

  useEffect(() => {
    if (error) {
      toast.error('Error al obtener las personas');
    }
  }, [error]);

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

  const filteredPersons = useMemo(() => {
    return (
      persons?.data?.data.filter((p) => (showActive ? p.status : !p.status)) ||
      []
    );
  }, [persons?.data?.data, showActive]);

  const selectedPersons = useMemo(() => {
    return filteredPersons.filter((person) => Boolean(rowSelection[person.personId]));
  }, [filteredPersons, rowSelection]);

  const selectedCount = selectedPersons.length;

  const handleCopyContacts = async (type: 'phone' | 'email') => {
    const values = Array.from(
      new Set(
        selectedPersons
          .map((person) =>
            type === 'phone' ? person.phoneNumber?.trim() : person.email?.trim()
          )
          .filter((value): value is string => Boolean(value))
      )
    );

    if (values.length === 0) {
      toast.warning(
        type === 'phone'
          ? 'Las personas seleccionadas no tienen teléfono registrado'
          : 'Las personas seleccionadas no tienen correo registrado'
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
      selectedPersons.map(({ personId, ...personData }) =>
        personsService.updatePerson(personId, {
          ...personData,
          status: bulkStatusTarget
        })
      )
    );

    const successCount = results.filter((r) => r.status === 'fulfilled').length;
    const failedCount = results.length - successCount;

    if (successCount > 0) {
      toast.success(
        `${successCount} persona${successCount === 1 ? '' : 's'} ${
          bulkStatusTarget ? 'activada' : 'inactivada'
        }${successCount === 1 ? '' : 's'} correctamente`
      );
      await queryClient.invalidateQueries({ queryKey: personsKeys.all });
      setRowSelection({});
    }

    if (failedCount > 0) {
      toast.error(
        `No se pudo actualizar ${failedCount} persona${failedCount === 1 ? '' : 's'}`
      );
    }

    setIsBulkUpdating(false);
    setBulkStatusTarget(null);
  };

  const totalCount = useMemo(() => {
    return persons?.data?.count ?? 0;
  }, [persons?.data?.count]);

  return (
    <Card>
      <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2'>
        <CardTitle>Personas</CardTitle>
        <div className='flex items-center gap-2'>
          <span className='text-xs sm:text-sm'>
            {showActive ? 'Activos' : 'Inactivos'}
          </span>
          <Switch
            checked={showActive}
            onCheckedChange={(checked) => {
              setShowActive(checked);
              setRowSelection({});
            }}
          />
          <Button
            variant='outline'
            size='sm'
            className='ml-1 sm:ml-2'
            title='Recargar'
            onClick={() => {
              refetch();
            }}
            disabled={isFetching}
          >
            <RefreshCcw
              className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
            />
            <span className='ml-1 hidden sm:inline'>Recargar</span>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <PersonsTableToolbar search={search} onSearchChange={setSearch} />

        {/* Contextual bulk actions bar */}
        {selectedCount > 0 && (
          <div className='mb-3 flex flex-col gap-2 rounded-xl border bg-muted/40 p-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-3.5'>
            <div className='flex items-center justify-between gap-2 sm:justify-start'>
              <span className='text-xs font-medium text-foreground tabular-nums'>
                {selectedCount} persona{selectedCount === 1 ? '' : 's'}{' '}
                seleccionada{selectedCount === 1 ? '' : 's'}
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
                  {!showActive && (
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
                  )}
                  {showActive && (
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
                  )}
                </>
              )}
            </div>
          </div>
        )}

        <PersonsTable
          data={filteredPersons}
          isLoading={personsLoading}
          pageSize={pageSize}
          sorting={sorting}
          onSortingChange={handleSortingChange}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          updatePerson={handleEditPerson}
        />
        <div className='mt-4'>
          <div className='mb-2 text-center text-sm text-muted-foreground sm:text-left'>
            {totalCount} registros en total.
          </div>
          <PersonsTablePagination
            pageIndex={pageIndex}
            pageCount={Math.ceil(totalCount / pageSize)}
            pageSize={pageSize}
            isLoading={personsLoading}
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
                ? '¿Activar personas seleccionadas?'
                : '¿Inactivar personas seleccionadas?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se {bulkStatusTarget ? 'activará' : 'inactivará'} a{' '}
              <strong>{selectedCount}</strong> persona
              {selectedCount === 1 ? '' : 's'}.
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
