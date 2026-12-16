'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { pageSettingsService } from '@/services/page-settings';
import { getMembers } from '@/services/members';
import { Member } from '@/interfaces/members';
import { useDebounce } from '@/hooks/use-debounce';
import { SiteFaq, SiteLeader, SiteSettings } from 'types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronsUpDown,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePermissionsStore } from '@/store/permissionsStore';
import { ValidActions, ValidModules } from '@/constants/permissions';

interface MemberPickerProps {
  value?: string;
  selectedName?: string;
  disabled?: boolean;
  onSelect: (member: Member) => void;
}

function MemberPicker({
  value,
  selectedName,
  disabled,
  onSelect
}: MemberPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useQuery({
    queryKey: ['leader-members-picker', debouncedSearch],
    queryFn: () => getMembers(20, 0, debouncedSearch),
    enabled: open
  });

  const members = data?.data || [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          role='combobox'
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            'h-8 w-full justify-between text-xs font-normal bg-background px-2.5',
            !selectedName && 'text-muted-foreground'
          )}
        >
          <span className='truncate'>
            {selectedName || 'Seleccionar comunero...'}
          </span>
          <ChevronsUpDown className='ml-2 h-3.5 w-3.5 shrink-0 opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-[300px] p-0' align='start'>
        <Command shouldFilter={false}>
          <CommandInput
            placeholder='Buscar comunero por nombre o cédula...'
            value={search}
            onValueChange={setSearch}
            className='text-xs'
          />
          <CommandList>
            {isLoading ? (
              <div className='p-4 text-center text-xs text-muted-foreground'>
                Buscando comuneros...
              </div>
            ) : members.length === 0 ? (
              <CommandEmpty className='py-4 text-xs'>
                No se encontraron comuneros.
              </CommandEmpty>
            ) : (
              <CommandGroup>
                {members.map((member) => {
                  const fullName = `${member.person.firstName} ${member.person.lastName}`.trim();
                  const isSelected = value === member.memberId;
                  return (
                    <CommandItem
                      key={member.memberId}
                      value={member.memberId}
                      onSelect={() => {
                        onSelect(member);
                        setOpen(false);
                      }}
                      className='text-xs'
                    >
                      <Check
                        className={cn(
                          'mr-2 h-3.5 w-3.5 shrink-0',
                          isSelected ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      <div className='min-w-0 flex-1'>
                        <p className='font-medium truncate'>{fullName}</p>
                        <p className='text-[11px] text-muted-foreground tabular-nums'>
                          CI: {member.person.identification}
                        </p>
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export default function SiteSettingsForm() {
  const queryClient = useQueryClient();
  const { permissions } = usePermissionsStore();
  const canUpdate =
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.UPDATE) ||
    permissions?.[ValidModules.ADMIN]?.includes(ValidActions.CREATE);

  const { data: settings, isLoading } = useQuery<SiteSettings>({
    queryKey: ['site-settings'],
    queryFn: () => pageSettingsService.getSettings()
  });

  const [formState, setFormState] = useState<Omit<SiteSettings, 'id'>>({
    heroBadge: '',
    heroTitle: '',
    heroDescription: '',
    heroImageUrl: '',
    heroLocationLabel: '',
    heroLocationSublabel: '',
    authoritiesImageUrl: '',
    leaders: [],
    faqs: [],
    contactEmail: '',
    contactAddress: '',
    mapsUrl: ''
  });

  const [uploadingField, setUploadingField] = useState<
    'heroImageUrl' | 'authoritiesImageUrl' | null
  >(null);

  useEffect(() => {
    if (settings) {
      setFormState({
        heroBadge: settings.heroBadge || '',
        heroTitle: settings.heroTitle || '',
        heroDescription: settings.heroDescription || '',
        heroImageUrl: settings.heroImageUrl || '',
        heroLocationLabel: settings.heroLocationLabel || '',
        heroLocationSublabel: settings.heroLocationSublabel || '',
        authoritiesImageUrl: settings.authoritiesImageUrl || '',
        leaders: Array.isArray(settings.leaders) ? settings.leaders : [],
        faqs: Array.isArray(settings.faqs) ? settings.faqs : [],
        contactEmail: settings.contactEmail || '',
        contactAddress: settings.contactAddress || '',
        mapsUrl: settings.mapsUrl || ''
      });
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: () => pageSettingsService.updateSettings(formState),
    onSuccess: (updated) => {
      queryClient.setQueryData(['site-settings'], updated);
      toast.success('Configuración de la página de inicio guardada');
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ||
          'No se pudo guardar la configuración de la página'
      );
    }
  });

  const handleImageUpload = async (
    field: 'heroImageUrl' | 'authoritiesImageUrl',
    file?: File
  ) => {
    if (!file) return;
    setUploadingField(field);
    try {
      const res = await pageSettingsService.uploadImage(file);
      setFormState((prev) => ({ ...prev, [field]: res.url }));
      toast.success('Imagen subida correctamente');
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || 'Error al subir la imagen'
      );
    } finally {
      setUploadingField(null);
    }
  };

  const handleLeaderChange = (
    index: number,
    key: keyof SiteLeader,
    value: string
  ) => {
    setFormState((prev) => ({
      ...prev,
      leaders: prev.leaders.map((leader, idx) =>
        idx === index ? { ...leader, [key]: value } : leader
      )
    }));
  };

  const handleAddLeader = () => {
    setFormState((prev) => ({
      ...prev,
      leaders: [...prev.leaders, { memberId: '', role: '', name: '' }]
    }));
  };

  const handleSelectLeaderMember = (index: number, member: Member) => {
    const fullName = `${member.person.firstName} ${member.person.lastName}`.trim();
    setFormState((prev) => ({
      ...prev,
      leaders: prev.leaders.map((leader, idx) =>
        idx === index
          ? { ...leader, memberId: member.memberId, name: fullName }
          : leader
      )
    }));
  };

  const handleRemoveLeader = (index: number) => {
    setFormState((prev) => ({
      ...prev,
      leaders: prev.leaders.filter((_, idx) => idx !== index)
    }));
  };

  const handleMoveLeader = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= formState.leaders.length) return;
    setFormState((prev) => {
      const next = [...prev.leaders];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, leaders: next };
    });
  };

  const handleFaqChange = (
    index: number,
    key: keyof SiteFaq,
    value: string
  ) => {
    setFormState((prev) => ({
      ...prev,
      faqs: (prev.faqs || []).map((faq, idx) =>
        idx === index ? { ...faq, [key]: value } : faq
      )
    }));
  };

  const handleAddFaq = () => {
    setFormState((prev) => ({
      ...prev,
      faqs: [...(prev.faqs || []), { question: '', answer: '' }]
    }));
  };

  const handleRemoveFaq = (index: number) => {
    setFormState((prev) => ({
      ...prev,
      faqs: (prev.faqs || []).filter((_, idx) => idx !== index)
    }));
  };

  const handleMoveFaq = (index: number, direction: -1 | 1) => {
    const current = formState.faqs || [];
    const target = index + direction;
    if (target < 0 || target >= current.length) return;
    setFormState((prev) => {
      const next = [...(prev.faqs || [])];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, faqs: next };
    });
  };

  if (isLoading) {
    return (
      <div className='space-y-6'>
        <Skeleton className='h-48 w-full rounded-xl' />
        <Skeleton className='h-64 w-full rounded-xl' />
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const invalidLeader = formState.leaders.find(
          (l) => !l.role.trim() || !l.name.trim()
        );
        if (invalidLeader) {
          toast.error('Cada dirigente debe tener un cargo y un comunero seleccionado');
          return;
        }
        const invalidFaq = (formState.faqs || []).find(
          (f) => !f.question.trim() || !f.answer.trim()
        );
        if (invalidFaq) {
          toast.error('Cada pregunta frecuente debe tener pregunta y respuesta');
          return;
        }
        saveMutation.mutate();
      }}
      className='space-y-6'
    >
      {/* Hero Section */}
      <div className='rounded-xl border bg-card p-4 sm:p-6 space-y-5'>
        <div>
          <h3 className='text-base font-semibold'>Portada principal (Hero)</h3>
          <p className='text-xs text-muted-foreground mt-0.5'>
            Textos y fotografía principal que ven los visitantes al entrar en la
            página de inicio.
          </p>
        </div>

        <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
          <div className='space-y-4 lg:col-span-7'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label htmlFor='heroTitle' className='text-xs'>
                  Título principal
                </Label>
                <Input
                  id='heroTitle'
                  value={formState.heroTitle}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      heroTitle: e.target.value
                    }))
                  }
                  disabled={!canUpdate}
                />
              </div>

              <div className='space-y-1.5'>
                <Label htmlFor='heroBadge' className='text-xs'>
                  Etiqueta superior
                </Label>
                <Input
                  id='heroBadge'
                  value={formState.heroBadge}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      heroBadge: e.target.value
                    }))
                  }
                  disabled={!canUpdate}
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='heroDescription' className='text-xs'>
                Descripción
              </Label>
              <Textarea
                id='heroDescription'
                rows={3}
                value={formState.heroDescription}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    heroDescription: e.target.value
                  }))
                }
                disabled={!canUpdate}
              />
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label htmlFor='heroLocationLabel' className='text-xs'>
                  Ubicación destacada
                </Label>
                <Input
                  id='heroLocationLabel'
                  value={formState.heroLocationLabel}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      heroLocationLabel: e.target.value
                    }))
                  }
                  disabled={!canUpdate}
                />
              </div>

              <div className='space-y-1.5'>
                <Label htmlFor='heroLocationSublabel' className='text-xs'>
                  Subtítulo de ubicación
                </Label>
                <Input
                  id='heroLocationSublabel'
                  value={formState.heroLocationSublabel}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      heroLocationSublabel: e.target.value
                    }))
                  }
                  disabled={!canUpdate}
                />
              </div>
            </div>
          </div>

          {/* Hero Image Picker */}
          <div className='space-y-3 lg:col-span-5'>
            <Label className='text-xs'>Fotografía del Hero</Label>
            <div className='relative aspect-[4/3] w-full overflow-hidden rounded-xl border bg-muted/30'>
              {formState.heroImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={formState.heroImageUrl}
                  alt='Vista previa del Hero'
                  className='h-full w-full object-cover'
                />
              ) : (
                <div className='flex h-full items-center justify-center text-xs text-muted-foreground'>
                  Sin imagen seleccionada
                </div>
              )}
            </div>
            <div className='flex flex-col gap-2 sm:flex-row'>
              <Input
                placeholder='https://...'
                value={formState.heroImageUrl}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    heroImageUrl: e.target.value
                  }))
                }
                disabled={!canUpdate}
                className='text-xs'
              />
              {canUpdate && (
                <label className='inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border bg-background px-3 h-9 text-xs font-medium hover:bg-muted'>
                  <input
                    type='file'
                    accept='image/png,image/jpeg,image/webp'
                    className='hidden'
                    onChange={(e) =>
                      handleImageUpload('heroImageUrl', e.target.files?.[0])
                    }
                    disabled={uploadingField === 'heroImageUrl'}
                  />
                  {uploadingField === 'heroImageUrl' ? (
                    <Loader2 className='mr-1.5 h-3.5 w-3.5 animate-spin' />
                  ) : (
                    <ImagePlus className='mr-1.5 h-3.5 w-3.5' />
                  )}
                  Subir
                </label>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Authorities / Leaders Section */}
      <div className='rounded-xl border bg-card p-4 sm:p-6 space-y-5'>
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <h3 className='text-base font-semibold'>
              Autoridades comunales y dirigentes
            </h3>
            <p className='text-xs text-muted-foreground mt-0.5'>
              Actualiza la fotografía grupal y el listado de la directiva actual.
            </p>
          </div>
          {canUpdate && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={handleAddLeader}
              className='h-8 text-xs self-start sm:self-auto'
            >
              <Plus className='mr-1.5 h-3.5 w-3.5' />
              Agregar dirigente
            </Button>
          )}
        </div>

        <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
          {/* Authorities Photo */}
          <div className='space-y-3 lg:col-span-5'>
            <Label className='text-xs'>Fotografía de autoridades</Label>
            <div className='relative aspect-[4/3] w-full overflow-hidden rounded-xl border bg-muted/30'>
              {formState.authoritiesImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={formState.authoritiesImageUrl}
                  alt='Vista previa de autoridades'
                  className='h-full w-full object-cover'
                />
              ) : (
                <div className='flex h-full items-center justify-center text-xs text-muted-foreground'>
                  Sin imagen seleccionada
                </div>
              )}
            </div>
            <div className='flex flex-col gap-2 sm:flex-row'>
              <Input
                placeholder='/page/leaders.webp o https://...'
                value={formState.authoritiesImageUrl}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    authoritiesImageUrl: e.target.value
                  }))
                }
                disabled={!canUpdate}
                className='text-xs'
              />
              {canUpdate && (
                <label className='inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border bg-background px-3 h-9 text-xs font-medium hover:bg-muted'>
                  <input
                    type='file'
                    accept='image/png,image/jpeg,image/webp'
                    className='hidden'
                    onChange={(e) =>
                      handleImageUpload(
                        'authoritiesImageUrl',
                        e.target.files?.[0]
                      )
                    }
                    disabled={uploadingField === 'authoritiesImageUrl'}
                  />
                  {uploadingField === 'authoritiesImageUrl' ? (
                    <Loader2 className='mr-1.5 h-3.5 w-3.5 animate-spin' />
                  ) : (
                    <ImagePlus className='mr-1.5 h-3.5 w-3.5' />
                  )}
                  Subir
                </label>
              )}
            </div>
          </div>

          {/* Leaders List */}
          <div className='space-y-3 lg:col-span-7'>
            <Label className='text-xs'>Listado de dirigentes</Label>
            {formState.leaders.length === 0 ? (
              <div className='rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground'>
                No hay dirigentes registrados. Usa &quot;Agregar dirigente&quot; para añadir uno.
              </div>
            ) : (
              <div className='space-y-2.5'>
                {formState.leaders.map((leader, index) => (
                  <div
                    key={index}
                    className='flex flex-col gap-2 rounded-xl border bg-muted/20 p-3 sm:flex-row sm:items-center'
                  >
                    <div className='grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2'>
                      <Input
                        placeholder='Cargo (ej. Presidente)'
                        value={leader.role}
                        onChange={(e) =>
                          handleLeaderChange(index, 'role', e.target.value)
                        }
                        disabled={!canUpdate}
                        className='h-8 text-xs bg-background'
                      />
                      <MemberPicker
                        value={leader.memberId}
                        selectedName={leader.name}
                        disabled={!canUpdate}
                        onSelect={(member) =>
                          handleSelectLeaderMember(index, member)
                        }
                      />
                    </div>
                    {canUpdate && (
                      <div className='flex items-center justify-end gap-1 shrink-0'>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          className='h-8 w-8'
                          onClick={() => handleMoveLeader(index, -1)}
                          disabled={index === 0}
                          title='Subir'
                        >
                          <ArrowUp className='h-3.5 w-3.5' />
                        </Button>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          className='h-8 w-8'
                          onClick={() => handleMoveLeader(index, 1)}
                          disabled={index === formState.leaders.length - 1}
                          title='Bajar'
                        >
                          <ArrowDown className='h-3.5 w-3.5' />
                        </Button>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          className='h-8 w-8 text-destructive hover:text-destructive'
                          onClick={() => handleRemoveLeader(index)}
                          title='Eliminar'
                        >
                          <Trash2 className='h-3.5 w-3.5' />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FAQs Section */}
      <div className='rounded-xl border bg-card p-4 sm:p-6 space-y-4'>
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <h3 className='text-base font-semibold'>Preguntas frecuentes (FAQs)</h3>
            <p className='text-xs text-muted-foreground mt-0.5'>
              Administra las preguntas y respuestas rápidas mostradas en la página de inicio.
            </p>
          </div>
          {canUpdate && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={handleAddFaq}
              className='h-8 text-xs self-start sm:self-auto'
            >
              <Plus className='mr-1.5 h-3.5 w-3.5' />
              Agregar pregunta
            </Button>
          )}
        </div>

        {(formState.faqs || []).length === 0 ? (
          <div className='rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground'>
            No hay preguntas frecuentes registradas. Usa &quot;Agregar pregunta&quot; para añadir una.
          </div>
        ) : (
          <div className='space-y-3'>
            {(formState.faqs || []).map((faq, index) => (
              <div
                key={index}
                className='space-y-2.5 rounded-xl border bg-muted/20 p-3.5'
              >
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-xs font-medium text-muted-foreground tabular-nums'>
                    Pregunta #{index + 1}
                  </span>
                  {canUpdate && (
                    <div className='flex items-center gap-1'>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        className='h-7 w-7'
                        onClick={() => handleMoveFaq(index, -1)}
                        disabled={index === 0}
                        title='Subir'
                      >
                        <ArrowUp className='h-3.5 w-3.5' />
                      </Button>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        className='h-7 w-7'
                        onClick={() => handleMoveFaq(index, 1)}
                        disabled={index === (formState.faqs || []).length - 1}
                        title='Bajar'
                      >
                        <ArrowDown className='h-3.5 w-3.5' />
                      </Button>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        className='h-7 w-7 text-destructive hover:text-destructive'
                        onClick={() => handleRemoveFaq(index)}
                        title='Eliminar'
                      >
                        <Trash2 className='h-3.5 w-3.5' />
                      </Button>
                    </div>
                  )}
                </div>

                <Input
                  placeholder='Pregunta...'
                  value={faq.question}
                  onChange={(e) =>
                    handleFaqChange(index, 'question', e.target.value)
                  }
                  disabled={!canUpdate}
                  className='h-9 text-xs bg-background'
                />
                <Textarea
                  placeholder='Respuesta...'
                  rows={2}
                  value={faq.answer}
                  onChange={(e) =>
                    handleFaqChange(index, 'answer', e.target.value)
                  }
                  disabled={!canUpdate}
                  className='text-xs bg-background'
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Contact Info Section */}
      <div className='rounded-xl border bg-card p-4 sm:p-6 space-y-4'>
        <div>
          <h3 className='text-base font-semibold'>Contacto y ubicación</h3>
          <p className='text-xs text-muted-foreground mt-0.5'>
            Datos institucionales mostrados en la sección de contacto y mapa.
          </p>
        </div>

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <div className='space-y-1.5'>
            <Label htmlFor='contactEmail' className='text-xs'>
              Correo electrónico
            </Label>
            <Input
              id='contactEmail'
              type='email'
              value={formState.contactEmail}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  contactEmail: e.target.value
                }))
              }
              disabled={!canUpdate}
            />
          </div>

          <div className='space-y-1.5'>
            <Label htmlFor='mapsUrl' className='text-xs'>
              Enlace de Google Maps
            </Label>
            <Input
              id='mapsUrl'
              value={formState.mapsUrl}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, mapsUrl: e.target.value }))
              }
              disabled={!canUpdate}
            />
          </div>
        </div>

        <div className='space-y-1.5'>
          <Label htmlFor='contactAddress' className='text-xs'>
            Dirección física
          </Label>
          <Textarea
            id='contactAddress'
            rows={2}
            value={formState.contactAddress}
            onChange={(e) =>
              setFormState((prev) => ({
                ...prev,
                contactAddress: e.target.value
              }))
            }
            disabled={!canUpdate}
          />
        </div>
      </div>

      {canUpdate && (
        <div className='flex justify-end'>
          <Button type='submit' disabled={saveMutation.isPending}>
            {saveMutation.isPending ? (
              <Loader2 className='mr-2 h-4 w-4 animate-spin' />
            ) : (
              <Save className='mr-2 h-4 w-4' />
            )}
            Guardar configuración
          </Button>
        </div>
      )}
    </form>
  );
}
