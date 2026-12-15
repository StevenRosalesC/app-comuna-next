'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  UserPlus,
  DollarSign,
  Loader2,
  Lock,
  Search,
  UserCheck,
  X
} from 'lucide-react';
import { collectionsService } from '@/services/collections';
import { personsService } from '@/services/persons';
import { Person } from '@/interfaces/persons';
import { useDebounce } from '@/components/dashboard/persons/useDebounce';

interface ExternalContributionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collectionId: string;
  isClosed?: boolean;
  onSuccess?: () => void;
}

export function ExternalContributionDialog({
  open,
  onOpenChange,
  collectionId,
  isClosed = false,
  onSuccess
}: ExternalContributionDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [entryMode, setEntryMode] = useState<'person' | 'manual'>('person');
  const [personSearch, setPersonSearch] = useState('');
  const debouncedPersonSearch = useDebounce(personSearch, 300);
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [donorName, setDonorName] = useState('');
  const [amount, setAmount] = useState<number>(1);
  const [notes, setNotes] = useState('');

  const { data: personsResponse, isLoading: isLoadingPersons } = useQuery({
    queryKey: ['non-member-persons', debouncedPersonSearch],
    queryFn: () =>
      personsService.getPersons(
        20,
        0,
        'lastName',
        'asc',
        debouncedPersonSearch || undefined,
        true
      ),
    enabled: open && entryMode === 'person' && !isClosed
  });

  const nonMemberPersons = useMemo(() => {
    const list = personsResponse?.data?.data ?? [];
    return list.filter((p) => (p.memberCount ?? 0) === 0);
  }, [personsResponse]);

  const resetForm = () => {
    setEntryMode('person');
    setPersonSearch('');
    setSelectedPerson(null);
    setDonorName('');
    setAmount(1);
    setNotes('');
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetForm();
      onOpenChange(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isClosed) {
      toast.error('Esta colecta ya se encuentra cerrada y liquidada. No se admiten nuevos aportes.');
      return;
    }

    if (!donorName.trim()) {
      toast.error('El nombre del donante es obligatorio');
      return;
    }

    if (amount <= 0) {
      toast.error('El monto debe ser mayor a $0.00');
      return;
    }

    setIsSubmitting(true);
    try {
      await collectionsService.createExternalContribution(collectionId, {
        externalDonorName: donorName.trim(),
        amount: Number(amount),
        notes: notes.trim() || undefined
      });
      toast.success('Aporte voluntario registrado exitosamente');
      handleClose();
      onSuccess?.();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Error al registrar el donante externo'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='flex max-h-[92dvh] flex-col overflow-hidden rounded-xl p-0 sm:max-w-[520px]'>
        <div className='shrink-0 border-b bg-muted/20 px-5 py-4'>
          <DialogHeader className='flex flex-row items-center gap-3 space-y-0'>
            <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-background text-foreground'>
              {isClosed ? (
                <Lock className='h-5 w-5 text-muted-foreground' />
              ) : (
                <UserPlus className='h-5 w-5 text-primary' />
              )}
            </div>
            <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
              <DialogTitle className='text-base font-semibold tracking-tight'>
                {isClosed
                  ? 'Aporte Externo (Colecta cerrada)'
                  : 'Registrar aporte sin registro / externo'}
              </DialogTitle>
              <DialogDescription className='text-xs text-muted-foreground'>
                {isClosed
                  ? 'Esta colecta ya no admite aportes'
                  : 'Elige una persona no comunero o ingresa un donante manual'}
              </DialogDescription>
            </div>
          </DialogHeader>
        </div>

        {isClosed && (
          <div className='flex shrink-0 items-center gap-2 border-b border-amber-500/20 bg-amber-500/10 px-5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300'>
            <Lock className='h-4 w-4 shrink-0' />
            <span>Colecta cerrada: no se pueden registrar nuevos aportes.</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className='flex flex-1 flex-col overflow-hidden'
        >
          <div className='flex-1 space-y-4 overflow-y-auto p-5 text-sm'>
            {!isClosed && (
              <div className='grid grid-cols-2 gap-1 rounded-lg bg-muted p-1'>
                <button
                  type='button'
                  onClick={() => {
                    setEntryMode('person');
                    setDonorName(
                      selectedPerson
                        ? `${selectedPerson.firstName} ${selectedPerson.lastName}`.trim()
                        : ''
                    );
                  }}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    entryMode === 'person'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Persona no comunero
                </button>
                <button
                  type='button'
                  onClick={() => {
                    setEntryMode('manual');
                    setSelectedPerson(null);
                    setDonorName('');
                  }}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    entryMode === 'manual'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Ingreso manual
                </button>
              </div>
            )}

            {entryMode === 'person' && !isClosed ? (
              <div className='space-y-2'>
                <Label className='text-xs font-semibold'>
                  Seleccionar persona (no comunero){' '}
                  <span className='text-destructive'>*</span>
                </Label>

                {selectedPerson ? (
                  <div className='flex items-center justify-between gap-2 rounded-lg border bg-muted/30 p-2.5'>
                    <div className='flex min-w-0 items-center gap-2.5'>
                      <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary'>
                        <UserCheck className='h-4 w-4' />
                      </div>
                      <div className='min-w-0'>
                        <p className='truncate text-xs font-semibold'>
                          {selectedPerson.firstName} {selectedPerson.lastName}
                        </p>
                        <p className='text-[11px] text-muted-foreground tabular-nums'>
                          CI: {selectedPerson.identification}
                        </p>
                      </div>
                    </div>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='h-7 gap-1 px-2 text-xs'
                      onClick={() => {
                        setSelectedPerson(null);
                        setDonorName('');
                      }}
                    >
                      <X className='h-3.5 w-3.5' />
                      Cambiar
                    </Button>
                  </div>
                ) : (
                  <div className='space-y-2'>
                    <div className='relative'>
                      <Search className='absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground' />
                      <Input
                        placeholder='Buscar por nombre o cédula...'
                        value={personSearch}
                        onChange={(e) => setPersonSearch(e.target.value)}
                        className='h-9 pl-8 text-xs'
                        disabled={isSubmitting}
                      />
                    </div>

                    <div className='max-h-36 overflow-y-auto divide-y rounded-lg border'>
                      {isLoadingPersons ? (
                        <div className='flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground'>
                          <Loader2 className='h-3.5 w-3.5 animate-spin' />
                          Buscando personas...
                        </div>
                      ) : nonMemberPersons.length === 0 ? (
                        <div className='px-3 py-4 text-center text-xs text-muted-foreground'>
                          No se encontraron personas no comuneros. Usa{' '}
                          <button
                            type='button'
                            className='font-medium text-primary underline'
                            onClick={() => {
                              setEntryMode('manual');
                              setDonorName(personSearch);
                            }}
                          >
                            Ingreso manual
                          </button>
                          .
                        </div>
                      ) : (
                        nonMemberPersons.map((p) => (
                          <button
                            key={p.personId}
                            type='button'
                            onClick={() => {
                              setSelectedPerson(p);
                              setDonorName(
                                `${p.firstName} ${p.lastName}`.trim()
                              );
                            }}
                            className='flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors hover:bg-muted/50'
                          >
                            <span className='truncate font-medium'>
                              {p.lastName} {p.firstName}
                            </span>
                            <span className='ml-2 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums'>
                              {p.identification}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className='space-y-1.5'>
                <Label htmlFor='donorName' className='text-xs font-semibold'>
                  Nombre Completo del Donante{' '}
                  <span className='text-destructive'>*</span>
                </Label>
                <Input
                  id='donorName'
                  placeholder='Ej: Cooperativa San Pedro, Familia Gómez, etc.'
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  disabled={isSubmitting || isClosed}
                  required
                  autoFocus={!isClosed}
                />
              </div>
            )}

            <div className='space-y-3 rounded-xl border bg-card p-4'>
              <Label htmlFor='extAmount' className='text-xs font-semibold'>
                Monto donado ($) <span className='text-destructive'>*</span>
              </Label>
              <div className='relative'>
                <DollarSign className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  id='extAmount'
                  type='number'
                  step='0.5'
                  min='0.5'
                  value={amount}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  className='h-11 pl-9 text-lg font-bold tabular-nums'
                  disabled={isSubmitting || isClosed}
                  required
                />
              </div>

              {!isClosed && (
                <div className='flex flex-wrap items-center gap-1.5'>
                  <span className='mr-1 text-[11px] text-muted-foreground'>
                    Sugerido:
                  </span>
                  {[0.5, 1, 5, 10].map((val) => (
                    <Button
                      key={val}
                      type='button'
                      variant={amount === val ? 'default' : 'outline'}
                      size='sm'
                      onClick={() => setAmount(val)}
                      className='h-7 px-2.5 text-xs font-medium tabular-nums'
                    >
                      ${val < 1 ? val.toFixed(2) : val}
                    </Button>
                  ))}
                </div>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='extNotes' className='text-xs font-medium'>
                Nota / Observación
              </Label>
              <Textarea
                id='extNotes'
                placeholder='Ej: Donación solidaria para gastos médicos'
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isSubmitting || isClosed}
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
                disabled={isSubmitting || !donorName.trim() || amount <= 0}
              >
                {isSubmitting ? (
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                ) : (
                  <DollarSign className='mr-1.5 h-4 w-4' />
                )}
                Registrar aporte (${amount.toFixed(2)})
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
