'use client';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Icons } from '@/components/icons';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider
} from '@/components/ui/tooltip';
import { DocumentTypesTableRowSkeleton } from './document-types-table-row-skeleton';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { AlertModal } from '@/components/modal/alert-modal';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Plus,
  MoreVertical,
  RotateCw,
  Loader2,
  Save,
  FileCheck,
  Pencil,
  Trash2
} from 'lucide-react';
import { usePermissionsStore } from '@/store/permissionsStore';
import { ValidActions, ValidModules } from '@/constants/permissions';
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { documentTypesService } from '@/services/document-types';
import { DocumentType } from '@/interfaces/document-types';
import { DataTablePagination } from '@/components/ui/table/data-table-pagination';
import { useDebounce } from '@/hooks/use-debounce';

const formSchema = z.object({
  name: z.string().min(1, { message: 'Nombre es requerido' }),
  status: z.boolean()
});

type FormValue = z.infer<typeof formSchema>;

export default function DocumentTypesTable() {
  const { permissions } = usePermissionsStore();
  const queryClient = useQueryClient();
  const canCreateDocumentType =
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.CREATE_DOCUMENT_TYPE) ||
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.CREATE);
  const canUpdateDocumentType =
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.UPDATE_DOCUMENT_TYPE) ||
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.UPDATE);
  const canDeleteDocumentType =
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.DELETE_DOCUMENT_TYPE) ||
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.DELETE);

  const [pageSize, setPageSize] = useState(5);
  const [pageIndex, setPageIndex] = useState(0);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['documentTypes', { pageSize, pageIndex, debouncedSearch }],
    queryFn: () =>
      documentTypesService.list(pageSize, pageIndex * pageSize, debouncedSearch),
    placeholderData: keepPreviousData
  });
  const documentTypes = useMemo(() => data?.data ?? [], [data]);
  const totalCount = useMemo(() => data?.count ?? 0, [data]);
  const pageCount = useMemo(
    () => Math.max(Math.ceil(totalCount / pageSize), 1),
    [totalCount, pageSize]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editDocType, setEditDocType] = useState<DocumentType | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteDocType, setDeleteDocType] = useState<DocumentType | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const form = useForm<FormValue>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', status: true }
  });

  // Reset page index when search changes
  useEffect(() => {
    setPageIndex(0);
  }, [debouncedSearch]);

  const mutation = useMutation({
    mutationFn: async (data: FormValue) => {
      if (editDocType) {
        return documentTypesService.update(editDocType.documentTypeId, data);
      } else {
        return documentTypesService.create(data);
      }
    },
    onSuccess: () => {
      toast.success(
        editDocType
          ? 'Tipo de documento actualizado correctamente'
          : 'Tipo de documento añadido correctamente'
      );
      queryClient.invalidateQueries({ queryKey: ['documentTypes'] });
      queryClient.invalidateQueries({ queryKey: ['doc-types-stats'] });
      setModalOpen(false);
      setEditDocType(null);
      form.reset();
    },
    onError: () => {
      toast.error(
        editDocType
          ? 'Error al actualizar el tipo de documento'
          : 'Error al añadir el tipo de documento'
      );
    }
  });

  const openModal = (docType: DocumentType | null = null) => {
    setEditDocType(docType);
    if (docType) {
      form.reset({
        name: docType.name,
        status: docType.status
      });
    } else {
      form.reset({
        name: '',
        status: true
      });
    }
    setModalOpen(true);
  };

  const onSubmit = (data: FormValue) => {
    mutation.mutate(data);
  };

  const handleDelete = async () => {
    if (!deleteDocType) return;
    setIsDeleting(true);
    try {
      await documentTypesService.remove(deleteDocType.documentTypeId);
      toast.success('Tipo de documento eliminado correctamente');
      queryClient.invalidateQueries({ queryKey: ['documentTypes'] });
      queryClient.invalidateQueries({ queryKey: ['doc-types-stats'] });
      setDeleteModalOpen(false);
    } catch (error: any) {
      toast.error(error.message || 'Error al eliminar el tipo de documento');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className='mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h2 className='text-xl font-semibold tracking-tight'>
            Tipos de documentos
          </h2>
          <p className='text-sm text-muted-foreground'>
            Documentos oficiales admitidos para trámites y validación de comuneros.
          </p>
        </div>
        <div className='flex items-center gap-2'>
          {canCreateDocumentType && (
            <Button onClick={() => openModal(null)}>
              <Plus className='mr-2 h-4 w-4' /> Nuevo tipo
            </Button>
          )}
          <Button
            onClick={() => refetch()}
            variant='outline'
            title='Recargar tipos de documentos'
            size='icon'
          >
            <RotateCw
              className={`h-4 w-4 ${isFetching ? 'animate-spin ' : ''}`}
            />
          </Button>
        </div>
      </div>

      <div className='mb-4'>
        <Input
          placeholder='Buscar por nombre...'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className='w-full sm:max-w-sm'
        />
      </div>

      {/* Mobile Card View */}
      <div className='space-y-3 md:hidden'>
        {isLoading ? (
          Array.from({ length: pageSize }).map((_, i) => (
            <div key={i} className='rounded-xl border bg-card p-4 space-y-2'>
              <div className='flex items-center justify-between'>
                <Skeleton className='h-4 w-36' />
                <Skeleton className='h-5 w-16 rounded-full' />
              </div>
              <Skeleton className='h-3 w-24' />
            </div>
          ))
        ) : documentTypes && documentTypes.length > 0 ? (
          documentTypes.map((docType: DocumentType) => (
            <div key={docType.documentTypeId} className='rounded-xl border bg-card p-4'>
              <div className='flex items-start justify-between gap-2'>
                <div className='min-w-0 flex-1'>
                  <p className='font-semibold text-sm text-foreground break-words'>
                    {docType.name}
                  </p>
                  <p className='mt-0.5 text-xs text-muted-foreground font-mono'>
                    {docType.alias}
                  </p>
                  <div className='mt-2'>
                    <Badge variant={docType.status ? 'default' : 'secondary'}>
                      {docType.status ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </div>
                </div>

                {(canUpdateDocumentType || canDeleteDocumentType) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-8 w-8 shrink-0 -mr-1.5 -mt-1'
                        aria-label='Acciones de tipo de documento'
                      >
                        <MoreVertical className='h-4 w-4' />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                      {canUpdateDocumentType && (
                        <DropdownMenuItem onClick={() => openModal(docType)}>
                          <Pencil className='mr-2 h-4 w-4' />
                          Editar
                        </DropdownMenuItem>
                      )}
                      {canUpdateDocumentType && canDeleteDocumentType && (
                        <DropdownMenuSeparator />
                      )}
                      {canDeleteDocumentType && (
                        <DropdownMenuItem
                          className='text-destructive focus:text-destructive'
                          onClick={() => {
                            setDeleteDocType(docType);
                            setDeleteModalOpen(true);
                          }}
                        >
                          <Trash2 className='mr-2 h-4 w-4' />
                          Eliminar
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className='rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground'>
            No se encontraron tipos de documentos
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className='hidden md:block rounded-xl border overflow-hidden'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Alias</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className='text-right'>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: pageSize }).map((_, i) => (
                <DocumentTypesTableRowSkeleton key={i} />
              ))
            ) : documentTypes && documentTypes.length > 0 ? (
              documentTypes.map((docType: DocumentType) => (
                <TableRow key={docType.documentTypeId}>
                  <TableCell className='font-medium'>{docType.name}</TableCell>
                  <TableCell className='text-muted-foreground'>
                    {docType.alias}
                  </TableCell>
                  <TableCell>
                    <Badge variant={docType.status ? 'default' : 'secondary'}>
                      {docType.status ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className='text-right'>
                    <TooltipProvider>
                      {canUpdateDocumentType && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant='ghost'
                              size='icon'
                              onClick={() => openModal(docType)}
                              title='Editar tipo de documento'
                            >
                              <Pencil className='h-4 w-4' />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Editar</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {canDeleteDocumentType && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant='ghost'
                              size='icon'
                              onClick={() => {
                                setDeleteDocType(docType);
                                setDeleteModalOpen(true);
                              }}
                              title='Eliminar tipo de documento'
                            >
                              <Trash2 className='h-4 w-4 text-destructive' />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Eliminar</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </TooltipProvider>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className='h-24 text-center text-muted-foreground'
                >
                  No se encontraron tipos de documentos
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className='mt-4'>
        <div className='mb-2 text-center text-sm text-muted-foreground sm:text-left'>
          {totalCount} registros en total.
        </div>
        <DataTablePagination
          pageCount={pageCount}
          pageIndex={pageIndex}
          pageSize={pageSize}
          isLoading={isLoading}
          onPageIndexChange={setPageIndex}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Unified Add/Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className='sm:max-w-[480px] p-0 overflow-hidden'>
          <DialogHeader className='border-b bg-muted/20 px-6 py-4 text-left'>
            <DialogTitle className='text-lg font-semibold tracking-tight'>
              {editDocType ? 'Editar Tipo de Documento' : 'Nuevo Tipo de Documento'}
            </DialogTitle>
            <DialogDescription className='text-xs text-muted-foreground'>
              {editDocType
                ? 'Actualiza el nombre y estado del documento oficial.'
                : 'Registra un nuevo tipo de documento para trámites comunales.'}
            </DialogDescription>
          </DialogHeader>

          {/* Form Body */}
          <div className='p-6 pt-4'>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-5'>
                <FormField
                  control={form.control}
                  name='name'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className='text-xs font-semibold'>
                        Nombre del documento <span className='text-destructive'>*</span>
                      </FormLabel>
                      <FormControl>
                        <div className='relative'>
                          <FileCheck className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
                          <Input
                            placeholder='Ej: Cédula de ciudadanía, Pasaporte, etc.'
                            className='pl-9'
                            autoFocus
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <p className='text-[11px] text-muted-foreground'>
                        Denominación oficial del documento aceptado.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='status'
                  render={({ field }) => (
                    <FormItem className='flex flex-row items-center justify-between rounded-xl border bg-muted/30 p-3.5'>
                      <div className='space-y-0.5'>
                        <div className='flex items-center gap-2'>
                          <FormLabel className='text-sm font-medium'>Estado del Documento</FormLabel>
                          <Badge variant={field.value ? 'default' : 'secondary'} className='text-[10px] py-0'>
                            {field.value ? 'Activo' : 'Inactivo'}
                          </Badge>
                        </div>
                        <div className='text-xs text-muted-foreground'>
                          Habilitar para recepción y carga en solicitudes
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <DialogFooter className='gap-2 pt-4 border-t mt-4 mx-0 mb-0'>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => setModalOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button type='submit' disabled={mutation.isPending}>
                    {mutation.isPending ? (
                      <Loader2 className='mr-2 size-4 animate-spin' />
                    ) : editDocType ? (
                      <Save className='mr-2 size-4' />
                    ) : (
                      <Plus className='mr-2 size-4' />
                    )}
                    {editDocType ? 'Guardar Cambios' : 'Crear Documento'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <AlertModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        loading={isDeleting}
        confirmText='Eliminar'
        cancelText='Cancelar'
        title='Eliminar tipo de documento'
        description={`¿Estás seguro de que quieres eliminar "${deleteDocType?.name}"? Esta acción no se puede deshacer.`}
      />
    </>
  );
}
