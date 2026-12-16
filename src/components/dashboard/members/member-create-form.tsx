'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { createMember } from '@/services/members';
import { Person } from '@/interfaces/persons';
import { Switch } from '@/components/ui/switch';
import { SelectPersonWithRequirementsDialog } from '@/components/dashboard/persons/select-person-with-requirements-dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';

interface MemberCreateFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function MemberCreateForm({
  onSuccess,
  onCancel
}: MemberCreateFormProps) {
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [houseNumber, setHouseNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasHouseNumber, setHasHouseNumber] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPerson) {
      toast.error('Selecciona una persona');
      return;
    }
    if (hasHouseNumber && !houseNumber.trim()) {
      toast.error('Ingresa el número de casa');
      return;
    }
    setLoading(true);
    try {
      await createMember({
        personId: selectedPerson.personId,
        houseNumber: hasHouseNumber ? houseNumber.trim() : undefined
      });
      toast.success('Comunero creado exitosamente');
      setSelectedPerson(null);
      setHouseNumber('');
      setHasHouseNumber(false);
      onSuccess?.();
    } catch (error) {
      toast.error('Error al crear comunero');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className='space-y-4'>
      <div className='space-y-2'>
        <Label className='text-xs font-semibold'>
          Persona <span className='text-destructive'>*</span>
        </Label>
        <SelectPersonWithRequirementsDialog
          onSelect={setSelectedPerson}
          triggerLabel={
            selectedPerson
              ? `${selectedPerson.firstName} ${selectedPerson.lastName} (${selectedPerson.identification})`
              : 'Seleccionar persona'
          }
        />

        {selectedPerson ? (
          <div className='rounded-xl border bg-muted/20 p-3'>
            <div className='grid grid-cols-1 gap-2 text-xs sm:grid-cols-3'>
              <div>
                <div className='text-muted-foreground'>Nombre</div>
                <div className='font-medium text-foreground'>
                  {selectedPerson.firstName} {selectedPerson.lastName}
                </div>
              </div>
              <div>
                <div className='text-muted-foreground'>Cédula</div>
                <div className='font-medium tabular-nums text-foreground'>
                  {selectedPerson.identification}
                </div>
              </div>
              <div>
                <div className='text-muted-foreground'>Email</div>
                <div className='font-medium text-foreground truncate'>
                  {selectedPerson.email || 'Sin email'}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p className='text-xs text-muted-foreground'>
            Selecciona una persona registrada para habilitar el registro como comunero.
          </p>
        )}
      </div>

      <div className='rounded-xl border p-3.5'>
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex items-center gap-2.5'>
            <Switch
              checked={hasHouseNumber}
              onCheckedChange={(checked) => {
                setHasHouseNumber(checked);
                if (!checked) setHouseNumber('');
              }}
            />
            <div>
              <div className='text-sm font-medium'>Número de casa</div>
              <div className='text-xs text-muted-foreground'>
                Actívalo si tiene número de casa asignado.
              </div>
            </div>
          </div>

          <div className='w-full sm:max-w-[180px]'>
            <Label className='sr-only' htmlFor='houseNumber'>
              Número de casa
            </Label>
            <Input
              id='houseNumber'
              value={houseNumber}
              onChange={(e) => setHouseNumber(e.target.value)}
              placeholder='Ej: 123'
              disabled={!hasHouseNumber}
            />
          </div>
        </div>
      </div>

      <div className='flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-4 border-t'>
        {onCancel && (
          <Button
            type='button'
            variant='outline'
            onClick={onCancel}
            disabled={loading}
          >
            Cancelar
          </Button>
        )}
        <Button type='submit' disabled={loading || !selectedPerson}>
          {loading && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
          {loading ? 'Guardando...' : 'Guardar comunero'}
        </Button>
      </div>
    </form>
  );
}
