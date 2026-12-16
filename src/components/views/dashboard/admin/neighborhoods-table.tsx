'use client';
import React, { useState, useMemo } from 'react';
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Icons } from '@/components/icons';
import { neighborhoodsService, Neighborhood, CreateNeighborhoodDto, UpdateNeighborhoodDto } from '@/services/neighborhoods';
import { DataTablePagination } from '@/components/ui/table/data-table-pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { AxiosError } from 'axios';
import { Badge } from '@/components/ui/badge';
import { RotateCw, Plus, MapPin, Loader2, Save, Users, Pencil, Trash2, ImagePlus, Images, MoreVertical } from 'lucide-react';
import { usePermissionsStore } from '@/store/permissionsStore';
import { ValidActions, ValidModules } from '@/constants/permissions';
import { AlertModal } from '@/components/modal/alert-modal';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const formSchema = z.object({
  neighborhoodName: z.string().min(1, { message: 'Nombre del barrio es requerido' })
});

type FormValue = z.infer<typeof formSchema>;

export default function NeighborhoodsTable() {
  const queryClient = useQueryClient();
  const { permissions } = usePermissionsStore();
  const canCreateNeighborhood =
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.CREATE_NEIGHBORHOOD) ||
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.CREATE);
  const canUpdateNeighborhood =
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.UPDATE_NEIGHBORHOOD) ||
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.UPDATE);
  const canDeleteNeighborhood =
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.DELETE_NEIGHBORHOOD) ||
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.DELETE);

  const [pageSize, setPageSize] = useState(5);
  const [pageIndex, setPageIndex] = useState(0);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);

  const [modalOpen, setModalOpen] = useState(false);
  const [editNeighborhood, setEditNeighborhood] = useState<Neighborhood | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteNeighborhood, setDeleteNeighborhood] = useState<Neighborhood | null>(null);
  const [galleryNeighborhood, setGalleryNeighborhood] = useState<Neighborhood | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const form = useForm<FormValue>({
    resolver: zodResolver(formSchema),
    defaultValues: { neighborhoodName: '' }
  });

  React.useEffect(() => {
    setPageIndex(0);
  }, [debouncedSearch]);

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['neighborhoods', { pageIndex, pageSize, debouncedSearch }],
    queryFn: () =>
      neighborhoodsService.getNeighborhoods({
        limit: pageSize,
        offset: pageIndex * pageSize,
        search: debouncedSearch,
        orderBy: 'neighborhoodName',
        order: 'asc'
      }),
    placeholderData: keepPreviousData
  });

  const neighborhoods = useMemo(() => data?.neighborhoods ?? [], [data]);
  const totalCount = useMemo(() => data?.count ?? 0, [data]);
  const pageCount = useMemo(
    () => Math.max(Math.ceil(totalCount / pageSize), 1),
    [totalCount, pageSize]
  );

  const mutation = useMutation({
    mutationFn: async (values: FormValue) => {
      if (editNeighborhood) {
        return neighborhoodsService.updateNeighborhood(
          editNeighborhood.neighborhoodId,
          values
        );
      } else {
        return neighborhoodsService.createNeighborhood(values);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['neighborhoods'] });
      queryClient.invalidateQueries({ queryKey: ['neighborhoods-stats'] });
      toast.success(
        editNeighborhood
          ? 'Barrio actualizado correctamente'
          : 'Barrio creado correctamente'
      );
      setModalOpen(false);
      setEditNeighborhood(null);
      form.reset();
    },
    onError: (error: AxiosError<{ message: string }>) => {
      const errorMessage =
        error.response?.data?.message ||
        (editNeighborhood
          ? 'Error al actualizar el barrio'
          : 'Error al crear el barrio');
      toast.error(errorMessage);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => neighborhoodsService.deleteNeighborhood(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['neighborhoods'] });
      queryClient.invalidateQueries({ queryKey: ['neighborhoods-stats'] });
      toast.success('Barrio eliminado correctamente');
      setDeleteModalOpen(false);
      setDeleteNeighborhood(null);
    },
    onError: (error: AxiosError<{ message: string }>) => {
      const errorMessage =
        error.response?.data?.message || 'Error al eliminar el barrio';
      toast.error(errorMessage);
    }
  });

  const openModal = (neighborhood: Neighborhood | null = null) => {
    setEditNeighborhood(neighborhood);
    if (neighborhood) {
      form.reset({ neighborhoodName: neighborhood.neighborhoodName });
    } else {
      form.reset({ neighborhoodName: '' });
    }
    setModalOpen(true);
  };

  const onSubmit = (values: FormValue) => {
    mutation.mutate(values);
  };

  const handleDelete = (neighborhood: Neighborhood) => {
    setDeleteNeighborhood(neighborhood);
    setDeleteModalOpen(true);
  };

  const onDeleteConfirm = () => {
    if (deleteNeighborhood) {
      deleteMutation.mutate(deleteNeighborhood.neighborhoodId);
    }
  };

  if (isError) {
    return (
      <div className='p-4 text-center text-destructive'>
        Error al cargar los barrios.
      </div>
    );
  }

  return (
    <>
      <div className='mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h2 className='text-xl font-semibold tracking-tight'>Barrios</h2>
          <p className='text-sm text-muted-foreground'>
            Sectores y barrios registrados dentro de la comunidad.
          </p>
        </div>
        <div className='flex items-center gap-2'>
          {canCreateNeighborhood && (
            <Button onClick={() => openModal(null)}>
              <Plus className='mr-2 h-4 w-4' />
              Nuevo barrio
            </Button>
          )}
          <Button
            onClick={() => refetch()}
            variant='outline'
            title='Recargar barrios'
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
              <Skeleton className='h-4 w-36' />
              <div className='flex gap-2'>
                <Skeleton className='h-4 w-24' />
                <Skeleton className='h-5 w-16 rounded-full' />
              </div>
            </div>
          ))
        ) : neighborhoods.length > 0 ? (
          neighborhoods.map((neighborhood) => (
            <div
              key={neighborhood.neighborhoodId}
              className='rounded-xl border bg-card p-4'
            >
              <div className='flex items-start justify-between gap-2'>
                <div className='min-w-0 flex-1'>
                  <p className='font-semibold text-sm text-foreground break-words'>
                    {neighborhood.neighborhoodName}
                  </p>
                  <div className='mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
                    <span className='inline-flex items-center gap-1 tabular-nums'>
                      <Users className='h-3.5 w-3.5' />
                      {neighborhood._count?.persons || 0} personas
                    </span>
                    <Badge variant='secondary' className='tabular-nums text-xs'>
                      {neighborhood.images?.length ?? 0} fotos
                    </Badge>
                  </div>
                </div>

                {(canUpdateNeighborhood || canDeleteNeighborhood) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-8 w-8 shrink-0 -mr-1.5 -mt-1'
                        aria-label='Acciones de barrio'
                      >
                        <MoreVertical className='h-4 w-4' />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                      {canUpdateNeighborhood && (
                        <>
                          <DropdownMenuItem
                            onClick={() => setGalleryNeighborhood(neighborhood)}
                          >
                            <Images className='mr-2 h-4 w-4' />
                            Galería de imágenes
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openModal(neighborhood)}>
                            <Pencil className='mr-2 h-4 w-4' />
                            Editar barrio
                          </DropdownMenuItem>
                        </>
                      )}
                      {canUpdateNeighborhood && canDeleteNeighborhood && (
                        <DropdownMenuSeparator />
                      )}
                      {canDeleteNeighborhood && (
                        <DropdownMenuItem
                          className='text-destructive focus:text-destructive'
                          onClick={() => handleDelete(neighborhood)}
                        >
                          <Trash2 className='mr-2 h-4 w-4' />
                          Eliminar barrio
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
            No se encontraron barrios
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className='hidden md:block rounded-xl border overflow-hidden'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre del Barrio</TableHead>
              <TableHead>Personas Registradas</TableHead>
              <TableHead>Fotos</TableHead>
              <TableHead className='text-right'>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: pageSize }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <div className='h-4 w-32 animate-pulse rounded bg-muted'></div>
                  </TableCell>
                  <TableCell>
                    <div className='h-4 w-16 animate-pulse rounded bg-muted'></div>
                  </TableCell>
                  <TableCell>
                    <div className='h-4 w-12 animate-pulse rounded bg-muted'></div>
                  </TableCell>
                  <TableCell className='text-right'>
                    <div className='flex justify-end gap-2'>
                      <div className='h-8 w-8 animate-pulse rounded bg-muted'></div>
                      <div className='h-8 w-8 animate-pulse rounded bg-muted'></div>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : neighborhoods.length > 0 ? (
              neighborhoods.map((neighborhood) => (
                <TableRow key={neighborhood.neighborhoodId}>
                  <TableCell className='font-medium'>
                    {neighborhood.neighborhoodName}
                  </TableCell>
                  <TableCell className='text-muted-foreground'>
                    <div className='flex items-center gap-1.5'>
                      <Users className='h-3.5 w-3.5 text-muted-foreground' />
                      <span>{neighborhood._count?.persons || 0} personas</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant='secondary' className='tabular-nums text-xs'>
                      {neighborhood.images?.length ?? 0} fotos
                    </Badge>
                  </TableCell>
                  <TableCell className='text-right'>
                    <div className='flex justify-end gap-2'>
                      {canUpdateNeighborhood && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant='ghost'
                                size='icon'
                                onClick={() => setGalleryNeighborhood(neighborhood)}
                              >
                                <Images className='h-4 w-4' />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Galería de imágenes</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {canUpdateNeighborhood && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant='ghost'
                                size='icon'
                                onClick={() => openModal(neighborhood)}
                              >
                                <Pencil className='h-4 w-4' />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Editar barrio</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {canDeleteNeighborhood && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant='ghost'
                                size='icon'
                                onClick={() => handleDelete(neighborhood)}
                              >
                                <Trash2 className='h-4 w-4 text-destructive' />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Eliminar barrio</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className='py-8 text-center text-muted-foreground'>
                  No se encontraron barrios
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
          pageIndex={pageIndex}
          pageCount={pageCount}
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
              {editNeighborhood ? 'Editar Barrio' : 'Nuevo Barrio'}
            </DialogTitle>
            <DialogDescription className='text-xs text-muted-foreground'>
              {editNeighborhood
                ? 'Modifica el nombre y parámetros del sector comunal.'
                : 'Ingresa los datos para registrar un nuevo barrio en la comuna.'}
            </DialogDescription>
          </DialogHeader>

          {/* Form Body */}
          <div className='p-6 pt-4'>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-5'>
                <FormField
                  control={form.control}
                  name='neighborhoodName'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className='text-xs font-semibold'>
                        Nombre del barrio <span className='text-destructive'>*</span>
                      </FormLabel>
                      <FormControl>
                        <div className='relative'>
                          <MapPin className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
                          <Input
                            placeholder='Ej: San José, Central, etc.'
                            className='pl-9'
                            autoFocus
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <p className='text-[11px] text-muted-foreground'>
                        Identificador oficial del barrio o sector comunal.
                      </p>
                      <FormMessage />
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
                    ) : editNeighborhood ? (
                      <Save className='mr-2 size-4' />
                    ) : (
                      <Plus className='mr-2 size-4' />
                    )}
                    {editNeighborhood ? 'Guardar Cambios' : 'Crear Barrio'}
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
        onConfirm={onDeleteConfirm}
        loading={deleteMutation.isPending}
        confirmText='Eliminar'
        cancelText='Cancelar'
        title='Eliminar barrio'
        description={`¿Estás seguro de que quieres eliminar el barrio "${deleteNeighborhood?.neighborhoodName}"? Esta acción no se puede deshacer.`}
      />

      {/* Neighborhood Gallery Modal */}
      <Dialog
        open={!!galleryNeighborhood}
        onOpenChange={(open) => {
          if (!open) {
            setGalleryNeighborhood(null);
            setImageUrlInput('');
          }
        }}
      >
        <DialogContent className='sm:max-w-2xl max-h-[90dvh] p-0 overflow-hidden flex flex-col gap-0'>
          <DialogHeader className='border-b bg-muted/20 px-6 py-4 pr-10 text-left shrink-0'>
            <DialogTitle className='text-base sm:text-lg font-semibold'>
              Galería: {galleryNeighborhood?.neighborhoodName}
            </DialogTitle>
            <DialogDescription className='text-xs text-muted-foreground'>
              Sube fotografías o agrega enlaces de imágenes que se mostrarán en la sección Barrios y sectores de la página de inicio.
            </DialogDescription>
          </DialogHeader>

          <div className='flex-1 min-h-0 overflow-y-auto p-6 space-y-5'>
            {/* Add image via URL or File Upload */}
            <div className='flex flex-col gap-2 sm:flex-row'>
              <Input
                placeholder='Pegar URL de imagen (https://...)'
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                disabled={uploadingImage}
                className='text-xs'
              />
              <div className='flex gap-2 shrink-0'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  disabled={!imageUrlInput.trim() || uploadingImage}
                  onClick={async () => {
                    if (!galleryNeighborhood || !imageUrlInput.trim()) return;
                    setUploadingImage(true);
                    try {
                      const created = await neighborhoodsService.addNeighborhoodImage(
                        galleryNeighborhood.neighborhoodId,
                        { url: imageUrlInput.trim() }
                      );
                      setGalleryNeighborhood((prev) =>
                        prev
                          ? { ...prev, images: [...(prev.images || []), created] }
                          : prev
                      );
                      setImageUrlInput('');
                      queryClient.invalidateQueries({ queryKey: ['neighborhoods'] });
                      toast.success('Imagen agregada');
                    } catch (err: any) {
                      toast.error(
                        err?.response?.data?.message || 'Error al agregar la imagen'
                      );
                    } finally {
                      setUploadingImage(false);
                    }
                  }}
                >
                  Agregar URL
                </Button>

                <label className='inline-flex cursor-pointer items-center justify-center rounded-md bg-primary px-3 h-8 text-xs font-medium text-primary-foreground hover:bg-primary/90'>
                  <input
                    type='file'
                    accept='image/png,image/jpeg,image/webp'
                    className='hidden'
                    disabled={uploadingImage}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file || !galleryNeighborhood) return;
                      setUploadingImage(true);
                      try {
                        const created = await neighborhoodsService.addNeighborhoodImage(
                          galleryNeighborhood.neighborhoodId,
                          { file }
                        );
                        setGalleryNeighborhood((prev) =>
                          prev
                            ? { ...prev, images: [...(prev.images || []), created] }
                            : prev
                        );
                        queryClient.invalidateQueries({ queryKey: ['neighborhoods'] });
                        toast.success('Imagen subida correctamente');
                      } catch (err: any) {
                        toast.error(
                          err?.response?.data?.message || 'Error al subir la imagen'
                        );
                      } finally {
                        setUploadingImage(false);
                        e.target.value = '';
                      }
                    }}
                  />
                  {uploadingImage ? (
                    <Loader2 className='mr-1.5 h-3.5 w-3.5 animate-spin' />
                  ) : (
                    <ImagePlus className='mr-1.5 h-3.5 w-3.5' />
                  )}
                  Subir foto
                </label>
              </div>
            </div>

            {/* Existing Images Grid */}
            {galleryNeighborhood?.images && galleryNeighborhood.images.length > 0 ? (
              <div className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
                {galleryNeighborhood.images.map((img) => (
                  <div
                    key={img.imageId}
                    className='group relative aspect-video overflow-hidden rounded-xl border bg-muted/30'
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={galleryNeighborhood.neighborhoodName}
                      className='h-full w-full object-cover'
                    />
                    <Button
                      type='button'
                      variant='destructive'
                      size='icon'
                      className='absolute top-2 right-2 h-7 w-7 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity'
                      onClick={async () => {
                        if (!galleryNeighborhood) return;
                        try {
                          await neighborhoodsService.deleteNeighborhoodImage(
                            galleryNeighborhood.neighborhoodId,
                            img.imageId
                          );
                          setGalleryNeighborhood((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  images: (prev.images || []).filter(
                                    (i) => i.imageId !== img.imageId
                                  )
                                }
                              : prev
                          );
                          queryClient.invalidateQueries({ queryKey: ['neighborhoods'] });
                          toast.success('Imagen eliminada');
                        } catch (err: any) {
                          toast.error(
                            err?.response?.data?.message || 'Error al eliminar la imagen'
                          );
                        }
                      }}
                    >
                      <Trash2 className='h-3.5 w-3.5' />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className='rounded-xl border border-dashed p-8 text-center text-xs text-muted-foreground'>
                Este barrio aún no tiene fotografías registradas.
              </div>
            )}
          </div>

          <DialogFooter className='border-t bg-muted/20 px-6 py-4 mx-0 mb-0 shrink-0'>
            <Button
              type='button'
              variant='outline'
              onClick={() => setGalleryNeighborhood(null)}
            >
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
} 