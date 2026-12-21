'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { X, SlidersHorizontal, Search, ChevronDown } from 'lucide-react';
import { AnalyticsQuery } from '@/services/analytics';

interface FilterPanelProps {
  value: AnalyticsQuery;
  onChange: (filters: AnalyticsQuery) => void;
  onApplyFilters: (filters: AnalyticsQuery) => void;
  onClearFilters: () => void;
  neighborhoods: any[];
  requirements: any[];
  loading?: boolean;
}

export const FilterPanel = ({
  value,
  onChange,
  onApplyFilters,
  onClearFilters,
  neighborhoods,
  loading = false
}: FilterPanelProps) => {
  const ALL_VALUE = '__all__';

  const [filters, setFilters] = useState<AnalyticsQuery>(value || {});
  const [isExpanded, setIsExpanded] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setFilters(value || {});
  }, [value]);

  const handleFilterChange = (key: keyof AnalyticsQuery, val: any) => {
    const updated = { ...filters, [key]: val };
    setFilters(updated);
    onChange(updated);
  };

  const handleApplyFilters = () => {
    onApplyFilters(filters);
    setMobileOpen(false);
  };

  const handleClearFilters = () => {
    setFilters({});
    onChange({});
    onClearFilters();
    setMobileOpen(false);
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.ageFilter?.minAge !== undefined) count++;
    if (filters.ageFilter?.maxAge !== undefined) count++;
    if (filters.gender !== undefined && filters.gender !== null) count++;
    if (filters.membershipFilter?.neighborhoodId) count++;
    if (filters.membershipFilter?.status) count++;
    if (filters.disabilityFilter?.hasDisability) count++;
    if (filters.disabilityFilter?.percentageRange) count++;
    if (filters.financialFilter?.feeStatus) count++;
    if (filters.financialFilter?.minAmountDue !== undefined) count++;
    if (filters.financialFilter?.year !== undefined) count++;
    if (filters.requirementsFilter?.allApproved) count++;
    return count;
  }, [filters]);

  const renderFilterFields = (idPrefix: string) => (
    <div className='space-y-5'>
      {/* Group 1: Demografía y Membresía */}
      <div className='space-y-3'>
        <p className='text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'>
          Demografía y Membresía
        </p>
        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-1.5'>
            <Label htmlFor={`${idPrefix}min-age`} className='text-xs font-medium'>
              Rango de edad
            </Label>
            <div className='grid grid-cols-2 gap-2'>
              <Input
                id={`${idPrefix}min-age`}
                type='number'
                min={0}
                placeholder='Mín.'
                className='h-9 w-full tabular-nums'
                value={filters.ageFilter?.minAge ?? ''}
                onChange={(e) =>
                  handleFilterChange('ageFilter', {
                    ...filters.ageFilter,
                    minAge: e.target.value ? parseInt(e.target.value, 10) : undefined
                  })
                }
              />
              <Input
                id={`${idPrefix}max-age`}
                type='number'
                min={0}
                placeholder='Máx.'
                aria-label='Edad máxima'
                className='h-9 w-full tabular-nums'
                value={filters.ageFilter?.maxAge ?? ''}
                onChange={(e) =>
                  handleFilterChange('ageFilter', {
                    ...filters.ageFilter,
                    maxAge: e.target.value ? parseInt(e.target.value, 10) : undefined
                  })
                }
              />
            </div>
          </div>

          <div className='space-y-1.5'>
            <Label htmlFor={`${idPrefix}gender`} className='text-xs font-medium'>
              Género
            </Label>
            <Select
              value={
                filters.gender === undefined || filters.gender === null
                  ? ALL_VALUE
                  : filters.gender.toString()
              }
              onValueChange={(val) =>
                handleFilterChange(
                  'gender',
                  val === ALL_VALUE ? undefined : parseInt(val, 10)
                )
              }
            >
              <SelectTrigger id={`${idPrefix}gender`} className='h-9 w-full'>
                <SelectValue placeholder='Todos' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Todos</SelectItem>
                <SelectItem value='1'>Masculino</SelectItem>
                <SelectItem value='2'>Femenino</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className='space-y-1.5'>
            <Label htmlFor={`${idPrefix}neighborhood`} className='text-xs font-medium'>
              Barrio
            </Label>
            <Select
              value={
                !filters.membershipFilter?.neighborhoodId
                  ? ALL_VALUE
                  : filters.membershipFilter.neighborhoodId
              }
              onValueChange={(val) =>
                handleFilterChange('membershipFilter', {
                  ...filters.membershipFilter,
                  neighborhoodId: val === ALL_VALUE ? undefined : val
                })
              }
            >
              <SelectTrigger id={`${idPrefix}neighborhood`} className='h-9 w-full'>
                <SelectValue placeholder='Todos los barrios' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Todos los barrios</SelectItem>
                {(Array.isArray(neighborhoods) ? neighborhoods : []).map(
                  (neighborhood) => (
                    <SelectItem
                      key={neighborhood.neighborhoodId}
                      value={neighborhood.neighborhoodId}
                    >
                      {neighborhood.neighborhoodName}
                    </SelectItem>
                  )
                )}
              </SelectContent>
            </Select>
          </div>

          <div className='space-y-1.5'>
            <Label htmlFor={`${idPrefix}membership`} className='text-xs font-medium'>
              Estado de membresía
            </Label>
            <Select
              value={filters.membershipFilter?.status ?? ALL_VALUE}
              onValueChange={(val) =>
                handleFilterChange('membershipFilter', {
                  ...filters.membershipFilter,
                  status: val === ALL_VALUE ? undefined : val
                })
              }
            >
              <SelectTrigger id={`${idPrefix}membership`} className='h-9 w-full'>
                <SelectValue placeholder='Todos' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Todos</SelectItem>
                <SelectItem value='active'>Activos</SelectItem>
                <SelectItem value='inactive'>No comuneros</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Group 2: Financiero y Discapacidad */}
      <div className='space-y-3 border-t pt-4'>
        <p className='text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'>
          Financiero y Discapacidad
        </p>
        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-1.5'>
            <Label htmlFor={`${idPrefix}fee-status`} className='text-xs font-medium'>
              Estado de cuota
            </Label>
            <Select
              value={filters.financialFilter?.feeStatus ?? ALL_VALUE}
              onValueChange={(val) =>
                handleFilterChange('financialFilter', {
                  ...filters.financialFilter,
                  feeStatus: val === ALL_VALUE ? undefined : val
                })
              }
            >
              <SelectTrigger id={`${idPrefix}fee-status`} className='h-9 w-full'>
                <SelectValue placeholder='Todos' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Todos</SelectItem>
                <SelectItem value='PENDING'>Pendiente</SelectItem>
                <SelectItem value='PAID'>Pagado</SelectItem>
                <SelectItem value='PARTIAL'>Parcial</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className='space-y-1.5'>
            <Label htmlFor={`${idPrefix}min-amount`} className='text-xs font-medium'>
              Monto mínimo ($)
            </Label>
            <Input
              id={`${idPrefix}min-amount`}
              type='number'
              min={0}
              step='0.01'
              placeholder='0.00'
              className='h-9 w-full tabular-nums'
              value={filters.financialFilter?.minAmountDue ?? ''}
              onChange={(e) =>
                handleFilterChange('financialFilter', {
                  ...filters.financialFilter,
                  minAmountDue: e.target.value
                    ? parseFloat(e.target.value)
                    : undefined
                })
              }
            />
          </div>

          <div className='space-y-1.5'>
            <Label htmlFor={`${idPrefix}year`} className='text-xs font-medium'>
              Año de cuota
            </Label>
            <Input
              id={`${idPrefix}year`}
              type='number'
              placeholder='Ej. 2026'
              className='h-9 w-full tabular-nums'
              value={filters.financialFilter?.year ?? ''}
              onChange={(e) =>
                handleFilterChange('financialFilter', {
                  ...filters.financialFilter,
                  year: e.target.value ? parseInt(e.target.value, 10) : undefined
                })
              }
            />
          </div>

          <div className='space-y-1.5'>
            <Label
              htmlFor={`${idPrefix}disability-range`}
              className='text-xs font-medium'
            >
              Rango de discapacidad
            </Label>
            <Select
              value={filters.disabilityFilter?.percentageRange ?? ALL_VALUE}
              onValueChange={(val) =>
                handleFilterChange('disabilityFilter', {
                  ...filters.disabilityFilter,
                  percentageRange: val === ALL_VALUE ? undefined : val
                })
              }
            >
              <SelectTrigger id={`${idPrefix}disability-range`} className='h-9 w-full'>
                <SelectValue placeholder='Todos los rangos' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Todos los rangos</SelectItem>
                <SelectItem value='low'>Bajo (1-25%)</SelectItem>
                <SelectItem value='medium'>Medio (26-50%)</SelectItem>
                <SelectItem value='high'>Alto (51-75%)</SelectItem>
                <SelectItem value='very_high'>Muy alto (76-100%)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Group 3: Condiciones booleanas */}
      <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
            filters.disabilityFilter?.hasDisability
              ? 'border-primary/40 bg-primary/5'
              : 'bg-muted/20'
          }`}
        >
          <Label
            htmlFor={`${idPrefix}hasDisability`}
            className='cursor-pointer text-sm font-medium text-foreground'
          >
            Tiene discapacidad
          </Label>
          <Switch
            id={`${idPrefix}hasDisability`}
            checked={filters.disabilityFilter?.hasDisability || false}
            onCheckedChange={(checked) =>
              handleFilterChange('disabilityFilter', {
                ...filters.disabilityFilter,
                hasDisability: checked
              })
            }
          />
        </div>

        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
            filters.requirementsFilter?.allApproved
              ? 'border-primary/40 bg-primary/5'
              : 'bg-muted/20'
          }`}
        >
          <Label
            htmlFor={`${idPrefix}allApproved`}
            className='cursor-pointer text-sm font-medium text-foreground'
          >
            Todos los requisitos aprobados
          </Label>
          <Switch
            id={`${idPrefix}allApproved`}
            checked={filters.requirementsFilter?.allApproved || false}
            onCheckedChange={(checked) =>
              handleFilterChange('requirementsFilter', {
                ...filters.requirementsFilter,
                allApproved: checked
              })
            }
          />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Compact Trigger + Bottom Sheet */}
      <div className='mb-4 flex items-center gap-2 sm:hidden'>
        <Button
          type='button'
          variant='outline'
          onClick={() => setMobileOpen(true)}
          className='h-10 flex-1 justify-between rounded-xl px-3.5'
        >
          <span className='flex items-center gap-2 text-sm font-medium'>
            <SlidersHorizontal className='h-4 w-4 text-muted-foreground' />
            Filtros avanzados
          </span>
          {activeFiltersCount > 0 ? (
            <Badge variant='secondary' className='tabular-nums text-xs'>
              {activeFiltersCount}
            </Badge>
          ) : (
            <ChevronDown className='h-4 w-4 text-muted-foreground' />
          )}
        </Button>

        {activeFiltersCount > 0 && (
          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={handleClearFilters}
            disabled={loading}
            className='h-10 w-10 shrink-0 rounded-xl border'
            aria-label='Limpiar filtros'
          >
            <X className='h-4 w-4' />
          </Button>
        )}

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side='bottom'
            className='inset-x-0 flex h-[85dvh] max-h-[85dvh] w-full max-w-full flex-col gap-0 overflow-hidden rounded-t-2xl p-0'
          >
            <SheetHeader className='shrink-0 border-b px-4 py-3.5 text-left'>
              <div className='flex items-center gap-2 pr-8'>
                <SlidersHorizontal className='h-4 w-4 text-muted-foreground' />
                <SheetTitle className='text-base font-semibold'>
                  Filtros avanzados
                </SheetTitle>
                {activeFiltersCount > 0 && (
                  <Badge variant='secondary' className='text-xs tabular-nums'>
                    {activeFiltersCount}
                  </Badge>
                )}
              </div>
              <SheetDescription className='text-xs'>
                Combina criterios demográficos, financieros y de membresía.
              </SheetDescription>
            </SheetHeader>

            <div className='min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-4'>
              {renderFilterFields('mobile-filter-')}
            </div>

            <SheetFooter className='shrink-0 border-t bg-background px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]'>
              <div className='grid grid-cols-2 gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={handleClearFilters}
                  disabled={loading}
                  className='h-10 w-full'
                >
                  <X className='mr-1.5 h-4 w-4' />
                  Limpiar
                </Button>
                <Button
                  type='button'
                  onClick={handleApplyFilters}
                  disabled={loading}
                  className='h-10 w-full'
                >
                  <Search className='mr-1.5 h-4 w-4' />
                  Aplicar
                </Button>
              </div>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Collapsible Panel */}
      <Card className='mb-6 hidden border bg-card shadow-none sm:block'>
        <CardHeader className='px-6 py-3.5'>
          <div className='flex items-center justify-between gap-2'>
            <button
              type='button'
              onClick={() => setIsExpanded((prev) => !prev)}
              className='flex items-center gap-2.5 text-left cursor-pointer'
              aria-expanded={isExpanded}
            >
              <SlidersHorizontal className='h-4 w-4 text-muted-foreground' />
              <CardTitle className='text-base font-semibold'>
                Filtros avanzados
              </CardTitle>
              {activeFiltersCount > 0 && (
                <Badge variant='secondary' className='text-xs tabular-nums'>
                  {activeFiltersCount}{' '}
                  {activeFiltersCount === 1 ? 'activo' : 'activos'}
                </Badge>
              )}
            </button>

            <div className='flex items-center gap-1.5'>
              {activeFiltersCount > 0 && (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={handleClearFilters}
                  disabled={loading}
                  className='h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground'
                >
                  <X className='mr-1 h-3.5 w-3.5' />
                  Limpiar
                </Button>
              )}
              <Button
                type='button'
                variant='ghost'
                size='icon'
                onClick={() => setIsExpanded((prev) => !prev)}
                className='h-8 w-8'
                aria-label={isExpanded ? 'Ocultar filtros' : 'Mostrar filtros'}
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </Button>
            </div>
          </div>
        </CardHeader>

        {isExpanded && (
          <CardContent className='space-y-5 border-t px-6 pb-5 pt-4'>
            {renderFilterFields('desktop-filter-')}

            <div className='flex items-center justify-between gap-2 border-t pt-4'>
              <span className='text-xs text-muted-foreground'>
                {activeFiltersCount > 0
                  ? `${activeFiltersCount} ${
                      activeFiltersCount === 1
                        ? 'filtro seleccionado'
                        : 'filtros seleccionados'
                    }`
                  : 'Sin filtros seleccionados'}
              </span>

              <div className='flex items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={handleClearFilters}
                  disabled={loading}
                  className='h-9'
                >
                  <X className='mr-1.5 h-4 w-4' />
                  Limpiar todo
                </Button>
                <Button
                  type='button'
                  onClick={handleApplyFilters}
                  disabled={loading}
                  className='h-9'
                >
                  <Search className='mr-1.5 h-4 w-4' />
                  Aplicar filtros
                </Button>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </>
  );
};
