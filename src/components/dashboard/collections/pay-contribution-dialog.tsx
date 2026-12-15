'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  DollarSign,
  Loader2,
  CheckCircle2,
  ChevronDown,
  Home,
  MapPin,
  Calculator,
  Receipt,
  Lock
} from 'lucide-react';
import { collectionsService } from '@/services/collections';
import { Contribution } from '@/interfaces/collections';

interface PayContributionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contribution: Contribution | null;
  allContributions?: Contribution[];
  baseAmount?: number;
  collectionId?: string;
  isClosed?: boolean;
  onSuccess?: () => void;
}

const COMMON_NOTES = [
  'Cobro en mesa',
  'Aporte voluntario extra',
  'Pagado por familiar',
  'Pago exacto'
];

export function PayContributionDialog({
  open,
  onOpenChange,
  contribution: initialContribution,
  allContributions = [],
  baseAmount = 5.0,
  collectionId: propCollectionId,
  isClosed = false,
  onSuccess
}: PayContributionDialogProps) {
  const params = useParams<{ id: string }>();
  const activeCollectionId =
    (params?.id as string) || propCollectionId || initialContribution?.collectionId || '';

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedContributionId, setSelectedContributionId] = useState<string>('');
  const [amount, setAmount] = useState<number>(5.0);
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [showCalculator, setShowCalculator] = useState(false);
  const [notes, setNotes] = useState('Cobro en mesa');

  // Active contribution being paid
  const activeContribution = useMemo(() => {
    if (initialContribution) return initialContribution;
    if (selectedContributionId) {
      return allContributions.find((c) => c.contributionId === selectedContributionId) || null;
    }
    return null;
  }, [initialContribution, selectedContributionId, allContributions]);

  // Filter pending comuneros for the select dropdown
  const pendingComuneros = useMemo(() => {
    return allContributions.filter(
      (c) => !c.isExternal && c.contributionStatus === 'PENDING'
    );
  }, [allContributions]);

  // Determine discounts & suggested amount
  const isSenior = activeContribution?.discountType === 'SENIOR';
  const isDisability = activeContribution?.discountType === 'DISABILITY';
  const hasDiscount =
    isSenior || isDisability || (activeContribution?.discountPercentage || 0) > 0;
  const discountPercent = hasDiscount
    ? activeContribution?.discountPercentage || 50
    : 0;
  const suggestedAmount =
    activeContribution?.suggestedAmount ??
    (hasDiscount ? baseAmount * (1 - discountPercent / 100) : baseAmount);

  // Sync state upon opening
  useEffect(() => {
    if (open) {
      if (initialContribution) {
        setSelectedContributionId(initialContribution.contributionId);
      } else if (pendingComuneros.length > 0 && !selectedContributionId) {
        setSelectedContributionId(pendingComuneros[0].contributionId);
      }
      setAmount(suggestedAmount);
      setCashGiven('');
      setNotes('Cobro en mesa');
    }
  }, [open, initialContribution, suggestedAmount, pendingComuneros, selectedContributionId]);

  useEffect(() => {
    if (activeContribution) {
      setAmount(suggestedAmount);
    }
  }, [activeContribution, suggestedAmount]);

  const handleClose = () => {
    if (!isSubmitting) {
      setSelectedContributionId('');
      setCashGiven('');
      setShowCalculator(false);
      onOpenChange(false);
    }
  };

  // Change calculation
  const changeDue = useMemo(() => {
    if (typeof cashGiven !== 'number' || isNaN(cashGiven)) return 0;
    return Math.max(0, cashGiven - (amount || 0));
  }, [cashGiven, amount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isClosed) {
      toast.error('Esta colecta ya se encuentra cerrada y liquidada. No se admiten nuevos pagos.');
      return;
    }

    if (!activeContribution) {
      toast.error('Selecciona un comunero para registrar el cobro');
      return;
    }

    if (amount <= 0) {
      toast.error('El monto a cobrar debe ser mayor a $0.00');
      return;
    }

    setIsSubmitting(true);
    try {
      const activeMemberId = activeContribution.memberId || activeContribution.member?.memberId;
      const targetCollectionId = activeCollectionId || activeContribution.collectionId;

      // Option B (Recommended: Upsert by collectionId + memberId)
      if (targetCollectionId && activeMemberId && !activeContribution.isExternal) {
        await collectionsService.payContributionByMember(
          targetCollectionId,
          activeMemberId,
          {
            amount: Number(amount),
            notes: notes.trim() || undefined
          }
        );
      } else if (activeContribution.contributionId && !activeContribution.contributionId.startsWith('temp-')) {
        // Option A (By contribution UUID)
        await collectionsService.payContribution(activeContribution.contributionId, {
          amount: Number(amount),
          notes: notes.trim() || undefined
        });
      } else {
        throw new Error('No se pudo determinar el socio o la colecta para registrar el cobro');
      }

      toast.success('Cobro registrado exitosamente en mesa');
      handleClose();
      onSuccess?.();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || error?.message || 'Error al registrar el cobro del comunero'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const person = activeContribution?.member?.person;
  const fullName = person
    ? `${person.firstName || ''} ${person.lastName || ''}`.trim() ||
      `${person.lastName || ''} ${person.firstName || ''}`.trim()
    : activeContribution?.externalDonorName || 'Comunero';

  const avatarInitials = person
    ? `${person.firstName?.[0] || ''}${person.lastName?.[0] || ''}`.toUpperCase() || 'C'
    : 'C';

  // Quick preset amounts
  const presetAmounts = useMemo(() => {
    const list = [suggestedAmount, baseAmount, 1, 2, 5, 10, 20].filter(
      (v, idx, arr) => arr.indexOf(v) === idx && v > 0
    );
    return list.sort((a, b) => a - b);
  }, [suggestedAmount, baseAmount]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='flex max-h-[92dvh] flex-col overflow-hidden rounded-xl p-0 sm:max-w-[540px]'>
        {/* Clean Header */}
        <div className='shrink-0 border-b bg-muted/20 px-5 py-4'>
          <DialogHeader className='flex flex-row items-center gap-3 space-y-0'>
            <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-background text-foreground'>
              {isClosed ? (
                <Lock className='h-5 w-5 text-muted-foreground' />
              ) : (
                <Receipt className='h-5 w-5 text-primary' />
              )}
            </div>
            <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
              <DialogTitle className='text-base font-semibold tracking-tight text-foreground'>
                {isClosed
                  ? 'Detalle de cobro (Colecta cerrada)'
                  : 'Registrar cobro en mesa'}
              </DialogTitle>
              <DialogDescription className='flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground'>
                {isClosed ? (
                  <span className='font-medium text-amber-700 dark:text-amber-400'>
                    Esta colecta ya está cerrada y liquidada
                  </span>
                ) : (
                  <>
                    <span>Mesa de recaudación</span>
                    <span>•</span>
                    <span className='font-medium text-foreground tabular-nums'>
                      Cuota base: ${Number(baseAmount).toFixed(2)}
                    </span>
                  </>
                )}
              </DialogDescription>
            </div>
          </DialogHeader>
        </div>

        {isClosed && (
          <div className='flex shrink-0 items-center gap-2 border-b border-amber-500/20 bg-amber-500/10 px-5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300'>
            <Lock className='h-4 w-4 shrink-0' />
            <span>
              Colecta cerrada: no se pueden registrar nuevos cobros.
            </span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className='flex flex-1 flex-col overflow-hidden'
        >
          <div className='flex-1 space-y-4 overflow-y-auto p-5 text-sm'>
            {/* If opened without preselected comunero */}
            {!initialContribution && (
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold text-foreground'>
                  Seleccionar comunero pendiente{' '}
                  <span className='text-destructive'>*</span>
                </Label>
                <Select
                  value={selectedContributionId}
                  onValueChange={setSelectedContributionId}
                  disabled={isSubmitting || isClosed}
                >
                  <SelectTrigger className='h-10 w-full font-medium'>
                    <SelectValue placeholder='Buscar comunero pendiente...' />
                  </SelectTrigger>
                  <SelectContent className='max-h-60'>
                    {pendingComuneros.length === 0 ? (
                      <div className='p-4 text-center text-xs text-muted-foreground'>
                        No hay comuneros pendientes de cobro en esta colecta
                      </div>
                    ) : (
                      pendingComuneros.map((c) => {
                        const p = c.member?.person;
                        return (
                          <SelectItem
                            key={c.contributionId}
                            value={c.contributionId}
                            className='py-2'
                          >
                            {p?.lastName} {p?.firstName} (CI: {p?.identification}{' '}
                            • Casa: {c.member?.houseNumber || 'S/N'})
                          </SelectItem>
                        );
                      })
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Comunero Profile Card */}
            {activeContribution && (
              <div className='space-y-3 rounded-xl border bg-muted/20 p-3.5'>
                <div className='flex items-start justify-between gap-2.5'>
                  <div className='flex min-w-0 items-center gap-3'>
                    <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-background text-xs font-semibold text-foreground'>
                      {avatarInitials}
                    </div>
                    <div className='min-w-0'>
                      <h4 className='truncate text-sm font-semibold text-foreground'>
                        {fullName}
                      </h4>
                      <p className='font-mono text-xs text-muted-foreground tabular-nums'>
                        CI: {person?.identification || 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className='shrink-0'>
                    {isSenior && (
                      <Badge
                        variant='outline'
                        className='border-amber-500/30 bg-amber-500/10 text-[11px] font-medium text-amber-800 dark:text-amber-300'
                      >
                        3ra Edad -50%
                      </Badge>
                    )}
                    {isDisability && (
                      <Badge
                        variant='outline'
                        className='border-purple-500/30 bg-purple-500/10 text-[11px] font-medium text-purple-800 dark:text-purple-300'
                      >
                        Discapacidad -50%
                      </Badge>
                    )}
                    {!hasDiscount && (
                      <Badge
                        variant='outline'
                        className='text-[11px] font-normal text-muted-foreground'
                      >
                        Tarifa regular
                      </Badge>
                    )}
                  </div>
                </div>

                <div className='grid grid-cols-2 gap-2 border-t pt-2.5 text-xs text-muted-foreground'>
                  <div className='flex items-center gap-1.5 truncate'>
                    <Home className='h-3.5 w-3.5 shrink-0' />
                    <span className='truncate tabular-nums'>
                      Casa #{activeContribution.member?.houseNumber || 'S/N'}
                    </span>
                  </div>
                  <div className='flex items-center gap-1.5 truncate'>
                    <MapPin className='h-3.5 w-3.5 shrink-0' />
                    <span className='truncate font-medium text-foreground'>
                      {person?.neighborhood?.neighborhoodName || 'Comunidad'}
                    </span>
                  </div>
                </div>

                {hasDiscount && (
                  <div className='flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-900 dark:text-amber-200 tabular-nums'>
                    <span>Base ${Number(baseAmount).toFixed(2)} (-{discountPercent}%)</span>
                    <span className='font-semibold'>
                      Sugerido: ${suggestedAmount.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Amount Box */}
            <div className='space-y-3 rounded-xl border bg-card p-4'>
              <div className='flex items-center justify-between gap-2'>
                <Label
                  htmlFor='amountInput'
                  className='text-xs font-semibold text-foreground'
                >
                  Monto recibido ($) <span className='text-destructive'>*</span>
                </Label>
                <span className='text-xs font-medium text-muted-foreground tabular-nums'>
                  Sugerido: ${suggestedAmount.toFixed(2)}
                </span>
              </div>

              <div className='relative'>
                <DollarSign className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  id='amountInput'
                  type='number'
                  step='0.25'
                  min='0.25'
                  value={amount || ''}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  className='h-11 pl-9 text-lg font-bold tabular-nums'
                  disabled={isSubmitting || isClosed}
                  autoFocus={!isClosed}
                />
              </div>

              {!isClosed && (
                <div className='space-y-1.5'>
                  <div className='flex items-center justify-between text-[11px] text-muted-foreground'>
                    <span>Montos rápidos</span>
                    {amount > suggestedAmount && (
                      <span className='font-medium text-emerald-700 dark:text-emerald-400 tabular-nums'>
                        +${(amount - suggestedAmount).toFixed(2)} adicional
                      </span>
                    )}
                  </div>
                  <div className='flex flex-wrap items-center gap-1.5'>
                    {presetAmounts.map((val) => {
                      const isSelected = amount === val;
                      return (
                        <Button
                          key={val}
                          type='button'
                          variant={isSelected ? 'default' : 'outline'}
                          size='sm'
                          onClick={() => setAmount(val)}
                          className='h-7 px-2.5 text-xs font-medium tabular-nums'
                        >
                          ${val.toFixed(2)}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Change Calculator */}
            {!isClosed && (
              <Collapsible
                open={showCalculator}
                onOpenChange={setShowCalculator}
                className='rounded-xl border bg-muted/20 px-3.5 py-2.5'
              >
                <CollapsibleTrigger asChild>
                  <button
                    type='button'
                    className='flex w-full items-center justify-between text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
                  >
                    <span className='flex items-center gap-2'>
                      <Calculator className='h-3.5 w-3.5' />
                      Calcular vuelto
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                        showCalculator ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <div className='mt-3 space-y-2.5 border-t pt-3'>
                    <div className='flex flex-wrap items-center gap-1.5'>
                      <span className='mr-1 text-xs text-muted-foreground'>
                        Billete:
                      </span>
                      {[1, 2, 5, 10, 20, 50].map((b) => (
                        <Button
                          key={b}
                          type='button'
                          variant={cashGiven === b ? 'default' : 'outline'}
                          size='sm'
                          onClick={() => setCashGiven(b)}
                          className='h-7 px-2.5 text-xs font-medium tabular-nums'
                        >
                          ${b}
                        </Button>
                      ))}
                      <Input
                        type='number'
                        placeholder='Otro $'
                        value={cashGiven}
                        onChange={(e) =>
                          setCashGiven(parseFloat(e.target.value) || '')
                        }
                        className='h-7 w-20 px-2 text-xs tabular-nums'
                      />
                    </div>

                    {typeof cashGiven === 'number' && cashGiven >= amount && (
                      <div className='flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs'>
                        <span className='font-medium text-emerald-900 dark:text-emerald-200'>
                          Vuelto a entregar:
                        </span>
                        <span className='text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums'>
                          ${changeDue.toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}

            {/* Notes & Quick Tags */}
            <div className='space-y-2'>
              <div className='flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between'>
                <Label
                  htmlFor='payNotes'
                  className='text-xs font-medium text-muted-foreground'
                >
                  Nota / Observación
                </Label>
                {!isClosed && (
                  <div className='flex flex-wrap items-center gap-1.5'>
                    {COMMON_NOTES.map((n) => (
                      <button
                        key={n}
                        type='button'
                        onClick={() => setNotes(n)}
                        className={`rounded-md border px-2 py-0.5 text-[11px] transition-colors ${
                          notes === n
                            ? 'border-foreground bg-foreground text-background'
                            : 'bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <Input
                id='payNotes'
                placeholder='Ej: Cobro en mesa, pagado por familiar...'
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isSubmitting || isClosed}
                className='h-9 text-xs'
              />
            </div>
          </div>

          <DialogFooter className='mx-0 mb-0 shrink-0 flex-row items-center justify-end gap-2 border-t bg-muted/20 px-5 py-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={handleClose}
              disabled={isSubmitting}
              className='h-9 px-4'
            >
              {isClosed ? 'Cerrar' : 'Cancelar'}
            </Button>

            {!isClosed && (
              <Button
                type='submit'
                size='sm'
                className='h-9 flex-1 px-4 font-semibold tabular-nums sm:flex-initial'
                disabled={isSubmitting || !activeContribution || amount <= 0}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    Registrando...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className='mr-1.5 h-4 w-4' />
                    Confirmar cobro (${amount.toFixed(2)})
                  </>
                )}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
