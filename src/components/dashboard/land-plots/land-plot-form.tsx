'use client';

import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import {
  Check,
  ChevronsUpDown,
  Loader2,
  MapPin,
  RefreshCw,
  Sparkles,
  X
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  CreateLandPlotPayload,
  LAND_PLOT_STATUS_META,
  LAND_PLOT_USAGE_LABELS,
  LandPlot,
  LandPlotGeometry,
  LandPlotStatus,
  LandPlotUsage,
  OWNERLESS_PLOT_STATUSES,
  UpdateLandPlotPayload
} from '@/interfaces/land-plots';
import { useNextLandPlotCode } from '@/hooks/use-land-plots';
import { getMembers } from '@/services/members';
import { neighborhoodsService } from '@/services/neighborhoods';
import { cn } from '@/lib/utils';
import { LiveGeometryMetrics } from './terra-draw-controller';

const STATUS_CODE_MAP: Record<LandPlotStatus, string> = {
  OCCUPIED: 'OCU',
  VACANT: 'LIB',
  COMMUNAL: 'CMU',
  IN_DISPUTE: 'DIS',
  RESERVED: 'RSV'
};

const USAGE_CODE_MAP: Record<LandPlotUsage, string> = {
  RESIDENTIAL: 'RES',
  AGRICULTURAL: 'AGR',
  COMMERCIAL: 'COM',
  COMMUNAL: 'CMN',
  GREEN_AREA: 'AVD',
  OTHER: 'OTR'
};

const SHORT_USAGE_NAME: Record<LandPlotUsage, string> = {
  RESIDENTIAL: 'Residencial',
  AGRICULTURAL: 'Agrícola',
  COMMERCIAL: 'Comercial',
  COMMUNAL: 'Comunal',
  GREEN_AREA: 'Área verde',
  OTHER: 'Otro'
};

function buildLocalNeighborhoodToken(name?: string | null): string {
  if (!name?.trim()) return 'SIN';
  const clean = name
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 'SIN';

  const numbered = clean.match(
    /^(?:BARRIO|SECTOR|MANZANA|MZ|B)\s*(\d{1,3})$/
  );
  if (numbered) return `B${numbered[1].padStart(2, '0')}`;

  const words = clean.split(' ').filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 3).padEnd(3, 'X');
  const last = words[words.length - 1];
  if (/^\d{1,2}$/.test(last)) return `${words[0][0]}${last.padStart(2, '0')}`;
  if (words.length >= 3) {
    return (words[0][0] + words[1][0] + words[2][0]).slice(0, 3);
  }
  return (words[0][0] + words[1].slice(0, 2)).slice(0, 3);
}

const landPlotFormSchema = z.object({
  code: z
    .string()
    .trim()
    .max(50, 'Máximo 50 caracteres')
    .optional(),
  name: z.string().max(150, 'Máximo 150 caracteres').optional(),
  addressReference: z.string().max(255, 'Máximo 255 caracteres').optional(),
  neighborhoodId: z.string().optional(),
  memberId: z.string().optional(),
  status: z.enum([
    'OCCUPIED',
    'VACANT',
    'COMMUNAL',
    'IN_DISPUTE',
    'RESERVED'
  ]),
  usageType: z.enum([
    'RESIDENTIAL',
    'AGRICULTURAL',
    'COMMERCIAL',
    'COMMUNAL',
    'GREEN_AREA',
    'OTHER'
  ]),
  deedAreaM2: z.string().optional(),
  boundaryNorth: z.string().max(255).optional(),
  boundarySouth: z.string().max(255).optional(),
  boundaryEast: z.string().max(255).optional(),
  boundaryWest: z.string().max(255).optional(),
  notes: z.string().optional()
});

type LandPlotFormValues = z.infer<typeof landPlotFormSchema>;

interface LandPlotFormProps {
  mode: 'create' | 'edit';
  initialPlot?: LandPlot | null;
  draftGeometry?: LandPlotGeometry | null;
  draftMetrics?: LiveGeometryMetrics | null;
  isSubmitting?: boolean;
  onSubmitCreate?: (payload: CreateLandPlotPayload) => void;
  onSubmitUpdate?: (payload: UpdateLandPlotPayload) => void;
  onCancel: () => void;
}

export function LandPlotForm({
  mode,
  initialPlot,
  draftGeometry,
  draftMetrics,
  isSubmitting = false,
  onSubmitCreate,
  onSubmitUpdate,
  onCancel
}: LandPlotFormProps) {
  const [memberPopoverOpen, setMemberPopoverOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMemberName, setSelectedMemberName] = useState<string>(
    initialPlot?.ownerName ?? ''
  );
  const [selectedMemberLabel, setSelectedMemberLabel] = useState<string>(
    initialPlot?.ownerName
      ? `${initialPlot.ownerName}${initialPlot.member?.houseNumber ? ` · Casa ${initialPlot.member.houseNumber}` : ''}`
      : ''
  );
  const [isCodeManual, setIsCodeManual] = useState(mode === 'edit');
  const [isNameManual, setIsNameManual] = useState(mode === 'edit');

  const form = useForm<LandPlotFormValues>({
    resolver: zodResolver(landPlotFormSchema),
    defaultValues: {
      code: initialPlot?.code ?? '',
      name: initialPlot?.name ?? '',
      addressReference: initialPlot?.addressReference ?? '',
      neighborhoodId: initialPlot?.neighborhoodId ?? 'NONE',
      memberId: initialPlot?.memberId ?? '',
      status: initialPlot?.status ?? 'OCCUPIED',
      usageType: initialPlot?.usageType ?? 'RESIDENTIAL',
      deedAreaM2:
        initialPlot?.deedAreaM2 !== null &&
        initialPlot?.deedAreaM2 !== undefined
          ? String(initialPlot.deedAreaM2)
          : '',
      boundaryNorth: initialPlot?.boundaryNorth ?? '',
      boundarySouth: initialPlot?.boundarySouth ?? '',
      boundaryEast: initialPlot?.boundaryEast ?? '',
      boundaryWest: initialPlot?.boundaryWest ?? '',
      notes: initialPlot?.notes ?? ''
    }
  });

  const watchedStatus = form.watch('status');
  const watchedUsageType = form.watch('usageType');
  const watchedNeighborhoodId = form.watch('neighborhoodId');
  const isOwnerless = OWNERLESS_PLOT_STATUSES.includes(watchedStatus);

  const normalizedNeighborhoodId =
    watchedNeighborhoodId && watchedNeighborhoodId !== 'NONE'
      ? watchedNeighborhoodId
      : undefined;

  const { data: nextCodeData, isFetching: loadingNextCode } =
    useNextLandPlotCode(
      {
        neighborhoodId: normalizedNeighborhoodId,
        status: watchedStatus,
        usageType: watchedUsageType
      },
      true
    );

  const { data: neighborhoodsData } = useQuery({
    queryKey: ['neighborhoods-select'],
    queryFn: () =>
      neighborhoodsService.getNeighborhoods({
        limit: 200,
        offset: 0,
        orderBy: 'neighborhoodName',
        order: 'asc'
      })
  });

  const { data: membersData, isFetching: loadingMembers } = useQuery({
    queryKey: ['members-land-plot-select', memberSearch],
    queryFn: () => getMembers(25, 0, memberSearch),
    enabled: memberPopoverOpen
  });

  const neighborhoods = neighborhoodsData?.neighborhoods ?? [];
  const members = membersData?.data ?? [];

  const selectedNeighborhoodName =
    neighborhoods.find((n) => n.neighborhoodId === normalizedNeighborhoodId)
      ?.neighborhoodName ?? null;

  const localFallbackCode = `${buildLocalNeighborhoodToken(selectedNeighborhoodName)}-${USAGE_CODE_MAP[watchedUsageType]}-${STATUS_CODE_MAP[watchedStatus]}-001`;
  const effectiveSuggestedCode =
    nextCodeData?.suggestedCode || localFallbackCode;

  // Clear owner selection automatically if status switches to VACANT or COMMUNAL
  useEffect(() => {
    if (isOwnerless) {
      form.setValue('memberId', '');
      setSelectedMemberName('');
      setSelectedMemberLabel('');
    }
  }, [isOwnerless, form]);

  // Auto-fill standardized code immediately (local preview -> exact backend correlative)
  useEffect(() => {
    if (!isCodeManual && effectiveSuggestedCode) {
      form.setValue('code', effectiveSuggestedCode, {
        shouldValidate: true
      });
    }
  }, [isCodeManual, effectiveSuggestedCode, form]);

  // Auto-fill standardized name based on status/usage/neighborhood and selected member
  const computedSuggestedName = (() => {
    const usageLabel = SHORT_USAGE_NAME[watchedUsageType];
    if (watchedStatus === 'COMMUNAL') {
      const base =
        watchedUsageType === 'COMMUNAL'
          ? 'Terreno Comunal'
          : `Terreno Comunal · ${usageLabel}`;
      return selectedNeighborhoodName
        ? `${base} · ${selectedNeighborhoodName}`
        : base;
    }
    if (watchedStatus === 'VACANT') {
      const base = `Lote Libre · ${usageLabel}`;
      return selectedNeighborhoodName
        ? `${base} · ${selectedNeighborhoodName}`
        : base;
    }
    if (selectedMemberName.trim()) {
      return `Lote ${usageLabel} · ${selectedMemberName.trim()}`;
    }
    if (nextCodeData?.suggestedName) return nextCodeData.suggestedName;
    const base = `Lote ${usageLabel} (${LAND_PLOT_STATUS_META[watchedStatus].label})`;
    return selectedNeighborhoodName
      ? `${base} · ${selectedNeighborhoodName}`
      : base;
  })();

  useEffect(() => {
    if (!isNameManual && computedSuggestedName) {
      form.setValue('name', computedSuggestedName);
    }
  }, [isNameManual, computedSuggestedName, form]);

  const handleSubmit = (values: LandPlotFormValues) => {
    const parsedDeedArea =
      values.deedAreaM2 && values.deedAreaM2.trim() !== ''
        ? Number(values.deedAreaM2)
        : undefined;

    if (
      parsedDeedArea !== undefined &&
      (!Number.isFinite(parsedDeedArea) || parsedDeedArea < 0)
    ) {
      form.setError('deedAreaM2', {
        message: 'Ingresa un número válido mayor o igual a 0'
      });
      return;
    }

    const neighborhoodId =
      values.neighborhoodId && values.neighborhoodId !== 'NONE'
        ? values.neighborhoodId
        : undefined;

    const memberId =
      !isOwnerless && values.memberId?.trim() ? values.memberId.trim() : undefined;

    const trimmedCode = values.code?.trim().toUpperCase();

    if (mode === 'create' && onSubmitCreate) {
      onSubmitCreate({
        code: isCodeManual && trimmedCode ? trimmedCode : nextCodeData?.suggestedCode || undefined,
        name: values.name?.trim() || computedSuggestedName || undefined,
        addressReference: values.addressReference?.trim() || undefined,
        neighborhoodId,
        memberId,
        status: values.status,
        usageType: values.usageType,
        deedAreaM2: parsedDeedArea,
        boundaryNorth: values.boundaryNorth?.trim() || undefined,
        boundarySouth: values.boundarySouth?.trim() || undefined,
        boundaryEast: values.boundaryEast?.trim() || undefined,
        boundaryWest: values.boundaryWest?.trim() || undefined,
        notes: values.notes?.trim() || undefined,
        geometry: draftGeometry ?? undefined
      });
      return;
    }

    if (mode === 'edit' && onSubmitUpdate) {
      if (!trimmedCode) {
        form.setError('code', {
          message: 'El código del lote no puede quedar vacío al editar'
        });
        return;
      }
      onSubmitUpdate({
        code: trimmedCode,
        name: values.name?.trim() || '',
        addressReference: values.addressReference?.trim() || '',
        neighborhoodId: neighborhoodId ?? null,
        memberId: isOwnerless ? null : memberId ?? null,
        personId: isOwnerless || !memberId ? null : undefined,
        status: values.status,
        usageType: values.usageType,
        deedAreaM2: parsedDeedArea ?? null,
        boundaryNorth: values.boundaryNorth?.trim() || '',
        boundarySouth: values.boundarySouth?.trim() || '',
        boundaryEast: values.boundaryEast?.trim() || '',
        boundaryWest: values.boundaryWest?.trim() || '',
        notes: values.notes?.trim() || ''
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className='space-y-4'>
        {/* Geometry badge */}
        <div className='flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs'>
          <MapPin className='h-4 w-4 shrink-0 text-primary' />
          {mode === 'create' ? (
            draftGeometry && draftMetrics ? (
              <div>
                <span className='font-medium text-foreground'>
                  Polígono trazado listo
                </span>
                <p className='text-muted-foreground'>
                  Área estimada: {draftMetrics.areaM2.toLocaleString('es-EC')} m² ·
                  Perímetro: {draftMetrics.perimeterM.toLocaleString('es-EC')} m
                </p>
              </div>
            ) : (
              <span className='text-muted-foreground'>
                Sin polígono todavía. Puedes guardarlo ahora y trazarlo después en
                el mapa.
              </span>
            )
          ) : initialPlot?.geometry ? (
            <div>
              <span className='font-medium text-foreground'>
                Terreno georreferenciado
              </span>
              {initialPlot.areaM2 !== null && (
                <p className='text-muted-foreground'>
                  Área calculada: {initialPlot.areaM2.toLocaleString('es-EC')} m²
                </p>
              )}
            </div>
          ) : (
            <span className='text-muted-foreground'>
              Este terreno aún no tiene polígono en el mapa.
            </span>
          )}
        </div>

        {/* Classification first so standardized code & name auto-generate */}
        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
          <FormField
            control={form.control}
            name='status'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Estado</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder='Seleccionar estado' />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {(Object.keys(LAND_PLOT_STATUS_META) as LandPlotStatus[]).map(
                      (status) => (
                        <SelectItem key={status} value={status}>
                          {LAND_PLOT_STATUS_META[status].label}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='usageType'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tipo de uso</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder='Seleccionar uso' />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {(Object.keys(LAND_PLOT_USAGE_LABELS) as LandPlotUsage[]).map(
                      (usage) => (
                        <SelectItem key={usage} value={usage}>
                          {LAND_PLOT_USAGE_LABELS[usage]}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
          <FormField
            control={form.control}
            name='neighborhoodId'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Barrio / Sector</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder='Seleccionar barrio' />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value='NONE'>Sin barrio asignado</SelectItem>
                    {neighborhoods.map((n) => (
                      <SelectItem
                        key={n.neighborhoodId}
                        value={n.neighborhoodId}
                      >
                        {n.neighborhoodName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='deedAreaM2'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Área según acta / escritura (m²)</FormLabel>
                <FormControl>
                  <Input
                    type='number'
                    inputMode='decimal'
                    step='0.01'
                    min='0'
                    placeholder='Ej: 450'
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
          <FormField
            control={form.control}
            name='code'
            render={({ field }) => (
              <FormItem>
                <div className='flex items-center justify-between'>
                  <FormLabel>
                    {mode === 'create'
                      ? 'Código de lote (auto)'
                      : 'Código de lote *'}
                  </FormLabel>
                  <button
                    type='button'
                    onClick={() => {
                      setIsCodeManual(false);
                      form.setValue('code', effectiveSuggestedCode, {
                        shouldValidate: true
                      });
                    }}
                    className='inline-flex items-center gap-1 text-[11px] text-primary hover:underline'
                    title='Regenerar código estandarizado automáticamente'
                  >
                    {loadingNextCode ? (
                      <Loader2 className='h-3 w-3 animate-spin' />
                    ) : isCodeManual ? (
                      <RefreshCw className='h-3 w-3' />
                    ) : (
                      <Sparkles className='h-3 w-3' />
                    )}
                    {isCodeManual ? 'Regenerar' : 'Auto'}
                  </button>
                </div>
                <FormControl>
                  <Input
                    autoCapitalize='characters'
                    autoCorrect='off'
                    placeholder={effectiveSuggestedCode}
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) => {
                      const next = e.target.value.toUpperCase();
                      setIsCodeManual(next.trim().length > 0);
                      field.onChange(next);
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='name'
            render={({ field }) => (
              <FormItem>
                <div className='flex items-center justify-between'>
                  <FormLabel>Nombre / Alias</FormLabel>
                  <button
                    type='button'
                    onClick={() => {
                      setIsNameManual(false);
                      if (computedSuggestedName) {
                        form.setValue('name', computedSuggestedName);
                      }
                    }}
                    className='inline-flex items-center gap-1 text-[11px] text-primary hover:underline'
                    title='Regenerar nombre sugerido automáticamente'
                  >
                    {isNameManual ? (
                      <RefreshCw className='h-3 w-3' />
                    ) : (
                      <Sparkles className='h-3 w-3' />
                    )}
                    {isNameManual ? 'Regenerar' : 'Auto'}
                  </button>
                </div>
                <FormControl>
                  <Input
                    placeholder={
                      computedSuggestedName ||
                      'Se genera según estado, uso y barrio'
                    }
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) => {
                      const next = e.target.value;
                      setIsNameManual(next.trim().length > 0);
                      field.onChange(next);
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Member selector */}
        <FormField
          control={form.control}
          name='memberId'
          render={({ field }) => (
            <FormItem className='flex flex-col'>
              <FormLabel>Comunero propietario / posesionario</FormLabel>
              {isOwnerless ? (
                <div className='rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground'>
                  Los terrenos con estado{' '}
                  <strong>{LAND_PLOT_STATUS_META[watchedStatus].label}</strong> no
                  llevan comunero asignado.
                </div>
              ) : (
                <div className='flex items-center gap-2'>
                  <Popover
                    open={memberPopoverOpen}
                    onOpenChange={setMemberPopoverOpen}
                  >
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant='outline'
                          role='combobox'
                          className={cn(
                            'w-full justify-between font-normal',
                            !field.value && 'text-muted-foreground'
                          )}
                        >
                          <span className='truncate'>
                            {field.value
                              ? selectedMemberLabel || `Comunero #${field.value}`
                              : 'Buscar y asignar comunero (opcional)'}
                          </span>
                          <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent
                      className='w-[min(360px,calc(100vw-2rem))] p-0'
                      align='start'
                    >
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder='Buscar por nombre o cédula...'
                          value={memberSearch}
                          onValueChange={setMemberSearch}
                        />
                        <CommandList className='max-h-56 overscroll-contain'>
                          {loadingMembers ? (
                            <div className='flex items-center justify-center py-6 text-xs text-muted-foreground'>
                              <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                              Buscando comuneros...
                            </div>
                          ) : (
                            <>
                              <CommandEmpty>
                                No se encontraron comuneros.
                              </CommandEmpty>
                              <CommandGroup>
                                {members.map((member) => {
                                  const fullName = [
                                    member.person?.firstName,
                                    member.person?.lastName
                                  ]
                                    .filter(Boolean)
                                    .join(' ');
                                  const label = `${fullName || `Comunero #${member.memberId}`}${
                                    member.houseNumber
                                      ? ` · Casa ${member.houseNumber}`
                                      : ''
                                  }`;
                                  return (
                                    <CommandItem
                                      key={member.memberId}
                                      value={String(member.memberId)}
                                      onSelect={() => {
                                        field.onChange(String(member.memberId));
                                        setSelectedMemberName(
                                          fullName || `Comunero #${member.memberId}`
                                        );
                                        setSelectedMemberLabel(label);
                                        setMemberPopoverOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          'mr-2 h-4 w-4',
                                          field.value === String(member.memberId)
                                            ? 'opacity-100'
                                            : 'opacity-0'
                                        )}
                                      />
                                      <div className='flex flex-col'>
                                        <span className='text-sm font-medium'>
                                          {fullName || `Comunero #${member.memberId}`}
                                        </span>
                                        <span className='text-xs text-muted-foreground'>
                                          ID #{member.memberId}
                                          {member.person?.identification
                                            ? ` · CI ${member.person.identification}`
                                            : ''}
                                          {member.houseNumber
                                            ? ` · Casa ${member.houseNumber}`
                                            : ''}
                                        </span>
                                      </div>
                                    </CommandItem>
                                  );
                                })}
                              </CommandGroup>
                            </>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  {field.value && (
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      onClick={() => {
                        field.onChange('');
                        setSelectedMemberName('');
                        setSelectedMemberLabel('');
                      }}
                      title='Quitar comunero'
                    >
                      <X className='h-4 w-4' />
                    </Button>
                  )}
                </div>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='addressReference'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Referencia de ubicación</FormLabel>
              <FormControl>
                <Input
                  placeholder='Ej: Frente a la vía principal, junto a la cancha'
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className='space-y-2'>
          <p className='text-xs font-medium text-muted-foreground'>
            Linderos / Colindantes (opcional)
          </p>
          <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
            <FormField
              control={form.control}
              name='boundaryNorth'
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder='Norte: ...' {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='boundarySouth'
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder='Sur: ...' {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='boundaryEast'
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder='Este: ...' {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='boundaryWest'
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder='Oeste: ...' {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        </div>

        <FormField
          control={form.control}
          name='notes'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Observaciones</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  placeholder='Notas adicionales sobre el terreno, actas o linderos...'
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className='flex items-center justify-end gap-2 pt-2'>
          <Button
            type='button'
            variant='outline'
            className='h-10 flex-1 sm:h-9 sm:flex-none'
            onClick={onCancel}
          >
            Cancelar
          </Button>
          <Button
            type='submit'
            className='h-10 flex-1 sm:h-9 sm:flex-none'
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
            {mode === 'create' ? 'Guardar terreno' : 'Actualizar ficha'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
